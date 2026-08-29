import { ASTNode, FunctionCallNode, Token, RangeRefNode, CellRefNode } from './ast';
import { Lexer } from './lexer';
import { lettersToColIndex } from '../utils/coordinate';

export class Parser {
  private tokens: Token[];
  private current = 0;

  constructor(formula: string) {
    const lexer = new Lexer(formula);
    this.tokens = lexer.tokenize();
  }

  public parse(): ASTNode {
    if (this.peek().type === 'EOF') {
      return { type: 'StringLiteral', value: '' };
    }
    const node = this.parseExpression();
    return node;
  }

  private peek(offset = 0): Token {
    const idx = this.current + offset;
    return idx < this.tokens.length ? this.tokens[idx] : this.tokens[this.tokens.length - 1];
  }

  private advance(): Token {
    const token = this.peek();
    this.current++;
    return token;
  }

  private match(type: string, value?: string): boolean {
    const tok = this.peek();
    if (tok.type !== type) return false;
    if (value !== undefined && tok.value.toUpperCase() !== value.toUpperCase()) return false;
    this.advance();
    return true;
  }

  // Precedence levels:
  // 1: Comparisons (=, <>, <, <=, >, >=)
  // 2: String concatenation (&)
  // 3: Addition & Subtraction (+, -)
  // 4: Multiplication & Division (*, /)
  // 5: Exponentiation (^)
  // 6: Unary (+, -)
  // 7: Range (:)
  // 8: Primary (Literals, CellRefs, FunctionCalls, Parentheses)

  private parseExpression(): ASTNode {
    return this.parseComparison();
  }

  private parseComparison(): ASTNode {
    let left = this.parseConcat();
    while (
      this.peek().type === 'OPERATOR' &&
      ['=', '<>', '<', '<=', '>', '>='].includes(this.peek().value)
    ) {
      const op = this.advance().value as any;
      const right = this.parseConcat();
      left = { type: 'BinaryOp', operator: op, left, right };
    }
    return left;
  }

  private parseConcat(): ASTNode {
    let left = this.parseAddSub();
    while (this.peek().type === 'OPERATOR' && this.peek().value === '&') {
      this.advance();
      const right = this.parseAddSub();
      left = { type: 'BinaryOp', operator: '&', left, right };
    }
    return left;
  }

  private parseAddSub(): ASTNode {
    let left = this.parseMulDiv();
    while (
      this.peek().type === 'OPERATOR' &&
      (this.peek().value === '+' || this.peek().value === '-')
    ) {
      const op = this.advance().value as '+' | '-';
      const right = this.parseMulDiv();
      left = { type: 'BinaryOp', operator: op, left, right };
    }
    return left;
  }

  private parseMulDiv(): ASTNode {
    let left = this.parseExponent();
    while (
      this.peek().type === 'OPERATOR' &&
      (this.peek().value === '*' || this.peek().value === '/')
    ) {
      const op = this.advance().value as '*' | '/';
      const right = this.parseExponent();
      left = { type: 'BinaryOp', operator: op, left, right };
    }
    return left;
  }

  private parseExponent(): ASTNode {
    let left = this.parseUnary();
    while (this.peek().type === 'OPERATOR' && this.peek().value === '^') {
      this.advance();
      const right = this.parseUnary();
      left = { type: 'BinaryOp', operator: '^', left, right };
    }
    return left;
  }

  private parseUnary(): ASTNode {
    if (this.peek().type === 'OPERATOR' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.advance().value as '+' | '-';
      const arg = this.parseUnary();
      return { type: 'UnaryOp', operator: op, argument: arg };
    }
    return this.parseRange();
  }

  private parseRange(): ASTNode {
    const left = this.parsePrimary();

    // Check for range operator `:`
    if (this.peek().type === 'COLON' || (this.peek().type === 'OPERATOR' && this.peek().value === ':')) {
      this.advance();
      const right = this.parsePrimary();

      if (left.type === 'CellRef' && right.type === 'CellRef') {
        return this.createRangeRef(left, right);
      }
    }

    return left;
  }

  private parsePrimary(): ASTNode {
    const tok = this.peek();

    // 1. Number
    if (tok.type === 'NUMBER') {
      this.advance();
      return { type: 'NumberLiteral', value: parseFloat(tok.value) };
    }

    // 2. String
    if (tok.type === 'STRING') {
      this.advance();
      return { type: 'StringLiteral', value: tok.value };
    }

    // 3. Boolean
    if (tok.type === 'BOOLEAN') {
      this.advance();
      return { type: 'BooleanLiteral', value: tok.value.toUpperCase() === 'TRUE' };
    }

    // 4. Parenthesized expression
    if (tok.type === 'LPAREN') {
      this.advance();
      const expr = this.parseExpression();
      if (this.peek().type === 'RPAREN') {
        this.advance();
      }
      return expr;
    }

    // 5. Function Call or Named Range / Identifier
    if (tok.type === 'IDENTIFIER') {
      const idToken = this.advance();
      if (this.peek().type === 'LPAREN') {
        return this.parseFunctionCall(idToken.value);
      }
      // Check if it's a cell reference formatted as identifier
      const parsedCell = this.parseCellRefString(idToken.value);
      if (parsedCell) return parsedCell;

      // Otherwise treat as named reference or error identifier
      return { type: 'FunctionCall', name: idToken.value.toUpperCase(), args: [] };
    }

    // 6. Cell Reference
    if (tok.type === 'CELL_REF') {
      this.advance();
      const cellRef = this.parseCellRefString(tok.value);
      if (cellRef) return cellRef;
      return { type: 'StringLiteral', value: tok.value };
    }

    // Fallback: advance and return string
    this.advance();
    return { type: 'StringLiteral', value: tok.value };
  }

  private parseFunctionCall(name: string): FunctionCallNode {
    this.advance(); // consume LPAREN '('
    const args: ASTNode[] = [];

    if (this.peek().type !== 'RPAREN' && this.peek().type !== 'EOF') {
      while (true) {
        args.push(this.parseExpression());
        if (this.peek().type === 'COMMA') {
          this.advance();
        } else {
          break;
        }
      }
    }

    if (this.peek().type === 'RPAREN') {
      this.advance();
    }

    return {
      type: 'FunctionCall',
      name: name.toUpperCase(),
      args,
    };
  }

  private parseCellRefString(raw: string): CellRefNode | null {
    // Matches: Sheet1!A1, 'Sales 2026'!$B$10, $C$4, A1
    const match = raw.match(/^(?:([A-Za-z0-9_]+)!|\'([^\']+)\'!)?(\$?)([A-Za-z]+)(\$?)([0-9]+)$/);
    if (!match) return null;

    const sheetName = match[1] || match[2] || undefined;
    const isColAbs = match[3] === '$';
    const colStr = match[4];
    const isRowAbs = match[5] === '$';
    const rowStr = match[6];

    const col = lettersToColIndex(colStr);
    const row = parseInt(rowStr, 10) - 1;

    return {
      type: 'CellRef',
      sheetName,
      col,
      row,
      isColAbs,
      isRowAbs,
      raw,
    };
  }

  private createRangeRef(start: CellRefNode, end: CellRefNode): RangeRefNode {
    return {
      type: 'RangeRef',
      sheetName: start.sheetName || end.sheetName,
      startCol: Math.min(start.col, end.col),
      startRow: Math.min(start.row, end.row),
      endCol: Math.max(start.col, end.col),
      endRow: Math.max(start.row, end.row),
      isStartColAbs: start.isColAbs,
      isStartRowAbs: start.isRowAbs,
      isEndColAbs: end.isColAbs,
      isEndRowAbs: end.isRowAbs,
      raw: `${start.raw}:${end.raw}`,
    };
  }
}
