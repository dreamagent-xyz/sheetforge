export type TokenType =
  | 'NUMBER'
  | 'STRING'
  | 'BOOLEAN'
  | 'IDENTIFIER' // Function names or named ranges
  | 'CELL_REF'    // e.g. A1, $A$1, Sheet1!A1
  | 'RANGE_REF'   // e.g. A1:B10, Sheet1!$A$1:$B$10
  | 'OPERATOR'    // +, -, *, /, ^, &, =, <>, <, <=, >, >=
  | 'COMMA'
  | 'COLON'
  | 'LPAREN'
  | 'RPAREN'
  | 'EOF';

export interface Token {
  type: TokenType;
  value: string;
  pos: number;
}

export type ASTNode =
  | NumberLiteralNode
  | StringLiteralNode
  | BooleanLiteralNode
  | CellRefNode
  | RangeRefNode
  | UnaryOpNode
  | BinaryOpNode
  | FunctionCallNode;

export interface NumberLiteralNode {
  type: 'NumberLiteral';
  value: number;
}

export interface StringLiteralNode {
  type: 'StringLiteral';
  value: string;
}

export interface BooleanLiteralNode {
  type: 'BooleanLiteral';
  value: boolean;
}

export interface CellRefNode {
  type: 'CellRef';
  sheetName?: string;
  col: number;
  row: number;
  isColAbs: boolean;
  isRowAbs: boolean;
  raw: string;
}

export interface RangeRefNode {
  type: 'RangeRef';
  sheetName?: string;
  startCol: number;
  startRow: number;
  endCol: number;
  endRow: number;
  isStartColAbs: boolean;
  isStartRowAbs: boolean;
  isEndColAbs: boolean;
  isEndRowAbs: boolean;
  raw: string;
}

export interface UnaryOpNode {
  type: 'UnaryOp';
  operator: '+' | '-';
  argument: ASTNode;
}

export interface BinaryOpNode {
  type: 'BinaryOp';
  operator: '+' | '-' | '*' | '/' | '^' | '&' | '=' | '<>' | '<' | '<=' | '>' | '>=';
  left: ASTNode;
  right: ASTNode;
}

export interface FunctionCallNode {
  type: 'FunctionCall';
  name: string;
  args: ASTNode[];
}

export type FormulaErrorCode =
  | '#DIV/0!'
  | '#VALUE!'
  | '#REF!'
  | '#NAME?'
  | '#N/A'
  | '#NUM!'
  | '#NULL!'
  | '#CYCLE!';
