import { ASTNode } from './ast';
import { Parser } from './parser';
import { Workbook, Worksheet } from '../types/spreadsheet';
import { cellKey, parseCellKey } from '../utils/coordinate';
import { FormulaEvaluator } from './evaluator';
import { formatCellValue } from '../utils/formatter';

export class DependencyGraph {
  // Map of cell -> Set of cells that depend on it
  // Key format: "sheetId:row,col"
  private dependents: Map<string, Set<string>> = new Map();
  // Map of cell -> Set of cells it references
  private precedents: Map<string, Set<string>> = new Map();

  public registerCellFormula(
    sheetId: string,
    row: number,
    col: number,
    formula: string,
    workbook: Workbook
  ) {
    const targetKey = `${sheetId}:${cellKey(row, col)}`;

    // Clear old precedents
    const oldPrecedents = this.precedents.get(targetKey);
    if (oldPrecedents) {
      for (const prec of oldPrecedents) {
        this.dependents.get(prec)?.delete(targetKey);
      }
    }

    if (!formula.trim()) {
      this.precedents.delete(targetKey);
      return;
    }

    try {
      const parser = new Parser(formula);
      const ast = parser.parse();
      const referencedCells = this.extractReferences(ast, sheetId, workbook);

      this.precedents.set(targetKey, referencedCells);
      for (const prec of referencedCells) {
        if (!this.dependents.has(prec)) {
          this.dependents.set(prec, new Set());
        }
        this.dependents.get(prec)!.add(targetKey);
      }
    } catch {
      // Syntax error in formula, no dependencies extracted
      this.precedents.delete(targetKey);
    }
  }

  public getDependentsInOrder(sheetId: string, row: number, col: number): string[] {
    const startKey = `${sheetId}:${cellKey(row, col)}`;
    const visited = new Set<string>();
    const order: string[] = [];
    const visiting = new Set<string>(); // Cycle detection

    const dfs = (key: string): boolean => {
      if (visiting.has(key)) return false; // Cycle detected
      if (visited.has(key)) return true;

      visiting.add(key);
      const deps = this.dependents.get(key);
      if (deps) {
        for (const dep of deps) {
          if (!dfs(dep)) {
            // cycle branch
          }
        }
      }
      visiting.delete(key);
      visited.add(key);
      if (key !== startKey) {
        order.push(key);
      }
      return true;
    };

    dfs(startKey);
    return order.reverse(); // Topological order
  }

  public recalculateWorkbook(workbook: Workbook, modifiedCell?: { sheetId: string; row: number; col: number }) {
    if (workbook.calculationMode === 'Manual' && modifiedCell) {
      return;
    }

    if (modifiedCell) {
      const downstream = this.getDependentsInOrder(modifiedCell.sheetId, modifiedCell.row, modifiedCell.col);
      for (const qKey of downstream) {
        this.recalcSingleCell(qKey, workbook);
      }
    } else {
      // Full recalculation of all formulas in workbook
      for (const sheet of workbook.sheets) {
        for (const [key, cell] of Object.entries(sheet.cells)) {
          if (cell.formula) {
            const { row, col } = parseCellKey(key);
            this.registerCellFormula(sheet.id, row, col, cell.formula, workbook);
          }
        }
      }
      // Evaluate all sheets
      for (const sheet of workbook.sheets) {
        const evaluator = new FormulaEvaluator(workbook, sheet.id);
        for (const [key, cell] of Object.entries(sheet.cells)) {
          if (cell.formula) {
            const computed = evaluator.evaluate(cell.formula, `${sheet.id}:${key}`);
            cell.value = computed;
            cell.displayValue = formatCellValue(computed, cell.format?.numberFormat, cell.format?.customFormatString);
          }
        }
      }
    }
  }

  private recalcSingleCell(qualifiedKey: string, workbook: Workbook) {
    const [sheetId, cellPos] = qualifiedKey.split(':');
    const sheet = workbook.sheets.find((s) => s.id === sheetId);
    if (!sheet) return;

    const cell = sheet.cells[cellPos];
    if (!cell || !cell.formula) return;

    const evaluator = new FormulaEvaluator(workbook, sheetId);
    const computed = evaluator.evaluate(cell.formula, qualifiedKey);
    cell.value = computed;
    cell.displayValue = formatCellValue(computed, cell.format?.numberFormat, cell.format?.customFormatString);
  }

  private extractReferences(node: ASTNode, currentSheetId: string, workbook: Workbook): Set<string> {
    const refs = new Set<string>();

    const traverse = (n: ASTNode) => {
      if (!n) return;
      if (n.type === 'CellRef') {
        const sheet = this.resolveSheet(n.sheetName, currentSheetId, workbook);
        if (sheet) {
          refs.add(`${sheet.id}:${cellKey(n.row, n.col)}`);
        }
      } else if (n.type === 'RangeRef') {
        const sheet = this.resolveSheet(n.sheetName, currentSheetId, workbook);
        if (sheet) {
          for (let r = n.startRow; r <= n.endRow; r++) {
            for (let c = n.startCol; c <= n.endCol; c++) {
              refs.add(`${sheet.id}:${cellKey(r, c)}`);
            }
          }
        }
      } else if (n.type === 'UnaryOp') {
        traverse(n.argument);
      } else if (n.type === 'BinaryOp') {
        traverse(n.left);
        traverse(n.right);
      } else if (n.type === 'FunctionCall') {
        for (const arg of n.args) {
          traverse(arg);
        }
      }
    };

    traverse(node);
    return refs;
  }

  private resolveSheet(sheetName: string | undefined, currentSheetId: string, workbook: Workbook): Worksheet | undefined {
    if (!sheetName) {
      return workbook.sheets.find((s) => s.id === currentSheetId);
    }
    const clean = sheetName.replace(/^'|'$/g, '');
    return workbook.sheets.find((s) => s.name.toLowerCase() === clean.toLowerCase() || s.id === clean);
  }
}
