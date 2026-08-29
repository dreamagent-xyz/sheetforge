import { CellAddress, CellRange } from '../types/spreadsheet';

export function colIndexToLetters(colIndex: number): string {
  let temp = colIndex;
  let letter = '';
  while (temp >= 0) {
    letter = String.fromCharCode((temp % 26) + 65) + letter;
    temp = Math.floor(temp / 26) - 1;
  }
  return letter;
}

export function lettersToColIndex(letters: string): number {
  const clean = letters.toUpperCase().replace(/[^A-Z]/g, '');
  let col = 0;
  for (let i = 0; i < clean.length; i++) {
    col = col * 26 + (clean.charCodeAt(i) - 64);
  }
  return col - 1;
}

export function cellAddressToString(addr: CellAddress, absoluteRow = false, absoluteCol = false): string {
  const colStr = (absoluteCol ? '$' : '') + colIndexToLetters(addr.col);
  const rowStr = (absoluteRow ? '$' : '') + (addr.row + 1);
  return `${colStr}${rowStr}`;
}

export function stringToCellAddress(str: string): CellAddress | null {
  const match = str.trim().match(/^\$?([A-Za-z]+)\$?([0-9]+)$/);
  if (!match) return null;
  const col = lettersToColIndex(match[1]);
  const row = parseInt(match[2], 10) - 1;
  if (isNaN(row) || isNaN(col) || row < 0 || col < 0) return null;
  return { row, col };
}

export function cellRangeToString(range: CellRange): string {
  const start = cellAddressToString({ row: range.startRow, col: range.startCol });
  const end = cellAddressToString({ row: range.endRow, col: range.endCol });
  if (start === end) return start;
  return `${start}:${end}`;
}

export function stringToCellRange(str: string): CellRange | null {
  const parts = str.trim().split(':');
  if (parts.length === 1) {
    const addr = stringToCellAddress(parts[0]);
    if (!addr) return null;
    return { startRow: addr.row, startCol: addr.col, endRow: addr.row, endCol: addr.col };
  }
  if (parts.length === 2) {
    const start = stringToCellAddress(parts[0]);
    const end = stringToCellAddress(parts[1]);
    if (!start || !end) return null;
    return {
      startRow: Math.min(start.row, end.row),
      startCol: Math.min(start.col, end.col),
      endRow: Math.max(start.row, end.row),
      endCol: Math.max(start.col, end.col),
    };
  }
  return null;
}

export function isCellInRange(row: number, col: number, range: CellRange): boolean {
  const minRow = Math.min(range.startRow, range.endRow);
  const maxRow = Math.max(range.startRow, range.endRow);
  const minCol = Math.min(range.startCol, range.endCol);
  const maxCol = Math.max(range.startCol, range.endCol);
  return row >= minRow && row <= maxRow && col >= minCol && col <= maxCol;
}

export function normalizeRange(range: CellRange): CellRange {
  return {
    startRow: Math.min(range.startRow, range.endRow),
    startCol: Math.min(range.startCol, range.endCol),
    endRow: Math.max(range.startRow, range.endRow),
    endCol: Math.max(range.startCol, range.endCol),
  };
}

export function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function parseCellKey(key: string): CellAddress {
  const [r, c] = key.split(',').map((s) => parseInt(s, 10));
  return { row: r, col: c };
}
