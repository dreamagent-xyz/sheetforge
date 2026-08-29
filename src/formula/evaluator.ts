import { ASTNode } from './ast';
import { EXCEL_FUNCTIONS, toNumber, toString } from './functions';
import { Workbook, Worksheet, CellValue } from '../types/spreadsheet';
import { cellKey, stringToCellRange } from '../utils/coordinate';
import { Parser } from './parser';

export class FormulaEvaluator {
  private workbook: Workbook;
  private currentSheetId: string;
  private evalStack: Set<string> = new Set(); // For circular reference detection in immediate eval
  private memo: Map<string, CellValue> = new Map();

  constructor(workbook: Workbook, currentSheetId: string) {
    this.workbook = workbook;
    this.currentSheetId = currentSheetId;
  }

  public evaluate(formula: string, originCellKey?: string): CellValue {
    try {
      if (originCellKey) {
        if (this.evalStack.has(originCellKey)) {
          return '#CYCLE!';
        }
        this.evalStack.add(originCellKey);
      }

      const parser = new Parser(formula);
      const ast = parser.parse();
      const result = this.evalNode(ast);

      if (originCellKey) {
        this.evalStack.delete(originCellKey);
      }
      return result;
    } catch (err: any) {
      if (originCellKey) {
        this.evalStack.delete(originCellKey);
      }
      const msg = err?.message || '';
      if (msg.startsWith('#')) return msg;
      return '#VALUE!';
    }
  }

  private evalNode(node: ASTNode): any {
    switch (node.type) {
      case 'NumberLiteral':
        return node.value;

      case 'StringLiteral':
        return node.value;

      case 'BooleanLiteral':
        return node.value;

      case 'CellRef': {
        const sheet = this.resolveSheet(node.sheetName);
        if (!sheet) return '#REF!';
        const key = cellKey(node.row, node.col);
        const cell = sheet.cells[key];
        if (!cell) return 0; // Empty cells evaluate to 0 in arithmetic

        // If the referenced cell has a formula, evaluate it recursively if not evaluated
        if (cell.formula) {
          const qualifiedKey = `${sheet.id}:${key}`;
          if (this.memo.has(qualifiedKey)) {
            return this.memo.get(qualifiedKey);
          }
          if (this.evalStack.has(qualifiedKey)) {
            return '#CYCLE!';
          }
          this.evalStack.add(qualifiedKey);
          const computed = this.evaluate(cell.formula);
          this.evalStack.delete(qualifiedKey);
          this.memo.set(qualifiedKey, computed);
          return computed;
        }

        return cell.value !== null && cell.value !== undefined ? cell.value : 0;
      }

      case 'RangeRef': {
        const sheet = this.resolveSheet(node.sheetName);
        if (!sheet) return '#REF!';

        const rows: any[][] = [];
        for (let r = node.startRow; r <= node.endRow; r++) {
          const rowVals: any[] = [];
          for (let c = node.startCol; c <= node.endCol; c++) {
            const key = cellKey(r, c);
            const cell = sheet.cells[key];
            if (!cell) {
              rowVals.push(null);
            } else if (cell.formula) {
              const qKey = `${sheet.id}:${key}`;
              if (this.memo.has(qKey)) {
                rowVals.push(this.memo.get(qKey));
              } else {
                const comp = this.evaluate(cell.formula, qKey);
                this.memo.set(qKey, comp);
                rowVals.push(comp);
              }
            } else {
              rowVals.push(cell.value);
            }
          }
          rows.push(rowVals);
        }

        // If 1x1, return single value; if 1 row, return 1D array; otherwise 2D matrix
        if (rows.length === 1 && rows[0].length === 1) return rows[0][0];
        if (rows.length === 1) return rows[0];
        return rows;
      }

      case 'UnaryOp': {
        const arg = this.evalNode(node.argument);
        const num = toNumber(arg);
        return node.operator === '-' ? -num : num;
      }

      case 'BinaryOp': {
        const left = this.evalNode(node.left);
        const right = this.evalNode(node.right);

        // String concatenation
        if (node.operator === '&') {
          return toString(left) + toString(right);
        }

        // Comparisons
        if (['=', '<>', '<', '<=', '>', '>='].includes(node.operator)) {
          return this.evalComparison(left, right, node.operator);
        }

        // Arithmetic
        const lNum = toNumber(left);
        const rNum = toNumber(right);

        switch (node.operator) {
          case '+':
            return lNum + rNum;
          case '-':
            return lNum - rNum;
          case '*':
            return lNum * rNum;
          case '/':
            if (rNum === 0) throw new Error('#DIV/0!');
            return lNum / rNum;
          case '^':
            return Math.pow(lNum, rNum);
          default:
            throw new Error('#VALUE!');
        }
      }

      case 'FunctionCall': {
        const fnName = node.name.toUpperCase();

        // Check if it's actually a Named Range (which parser emits as FunctionCall with 0 args)
        if (node.args.length === 0 && this.workbook.namedRanges[node.name]) {
          const target = this.workbook.namedRanges[node.name];
          const rng = stringToCellRange(target);
          if (rng) {
            return this.evalNode({
              type: 'RangeRef',
              startCol: rng.startCol,
              startRow: rng.startRow,
              endCol: rng.endCol,
              endRow: rng.endRow,
              isStartColAbs: true,
              isStartRowAbs: true,
              isEndColAbs: true,
              isEndRowAbs: true,
              raw: target,
            });
          }
        }

        const fn = EXCEL_FUNCTIONS[fnName];
        if (!fn) throw new Error('#NAME?');

        // Lazy/special evaluation for IF & IFS to avoid evaluating unselected branches
        if (fnName === 'IF') {
          if (node.args.length < 2) throw new Error('#VALUE!');
          const cond = Boolean(this.evalNode(node.args[0]));
          if (cond) {
            return this.evalNode(node.args[1]);
          } else {
            return node.args.length > 2 ? this.evalNode(node.args[2]) : false;
          }
        }

        if (fnName === 'IFERROR') {
          if (node.args.length < 2) throw new Error('#VALUE!');
          try {
            const val = this.evalNode(node.args[0]);
            if (typeof val === 'string' && val.startsWith('#')) {
              return this.evalNode(node.args[1]);
            }
            return val;
          } catch {
            return this.evalNode(node.args[1]);
          }
        }

        const evaluatedArgs = node.args.map((a) => this.evalNode(a));
        return fn(...evaluatedArgs);
      }
    }
  }

  private evalComparison(left: any, right: any, op: string): boolean {
    const lNum = Number(left);
    const rNum = Number(right);
    const numeric = !isNaN(lNum) && !isNaN(rNum);

    const l = numeric ? lNum : String(left).toLowerCase();
    const r = numeric ? rNum : String(right).toLowerCase();

    switch (op) {
      case '=':
        return l === r;
      case '<>':
        return l !== r;
      case '<':
        return l < r;
      case '<=':
        return l <= r;
      case '>':
        return l > r;
      case '>=':
        return l >= r;
      default:
        return false;
    }
  }

  private resolveSheet(sheetName?: string): Worksheet | undefined {
    if (!sheetName) {
      return this.workbook.sheets.find((s) => s.id === this.currentSheetId);
    }
    const cleanName = sheetName.replace(/^'|'$/g, '');
    return this.workbook.sheets.find(
      (s) => s.name.toLowerCase() === cleanName.toLowerCase() || s.id === cleanName
    );
  }
}
