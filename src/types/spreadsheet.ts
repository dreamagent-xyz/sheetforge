export type CellValue = string | number | boolean | null;

export type NumberFormatType =
  | 'General'
  | 'Number'
  | 'Currency'
  | 'Accounting'
  | 'Percentage'
  | 'Date'
  | 'Time'
  | 'Date+Time'
  | 'Scientific'
  | 'Fraction'
  | 'Text'
  | 'Custom';

export interface BorderStyle {
  style: 'solid' | 'dashed' | 'dotted' | 'double' | 'thick' | 'thin';
  color: string;
}

export interface CellBorders {
  top?: BorderStyle;
  bottom?: BorderStyle;
  left?: BorderStyle;
  right?: BorderStyle;
}

export interface CellFormat {
  fontFamily?: string;
  fontSize?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  color?: string;
  backgroundColor?: string;
  align?: 'left' | 'center' | 'right';
  verticalAlign?: 'top' | 'middle' | 'bottom';
  wrapText?: boolean;
  textRotation?: number;
  numberFormat?: NumberFormatType;
  customFormatString?: string;
  borders?: CellBorders;
}

export interface DataValidationRule {
  type: 'list' | 'wholeNumber' | 'decimal' | 'date' | 'textLength' | 'custom';
  operator?: 'between' | 'notBetween' | 'equal' | 'notEqual' | 'greaterThan' | 'lessThan';
  formula1?: string;
  formula2?: string;
  listValues?: string[];
  allowBlank?: boolean;
  inputMessage?: { title: string; message: string };
  errorMessage?: { title: string; message: string };
}

export interface CellComment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface CellData {
  value: CellValue;
  formula?: string;
  displayValue: string;
  format?: CellFormat;
  comment?: string | CellComment;
  hyperlink?: string;
  validation?: DataValidationRule;
}

export interface MergedRange {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
}

export interface TableDefinition {
  id: string;
  name: string;
  range: CellRange;
  hasHeader: boolean;
  hasTotalRow: boolean;
  styleName: string;
}

export type ChartType =
  | 'column'
  | 'bar'
  | 'line'
  | 'area'
  | 'pie'
  | 'doughnut'
  | 'scatter'
  | 'bubble'
  | 'radar';

export interface ChartDefinition {
  id: string;
  title: string;
  type: ChartType;
  dataRange: CellRange;
  x: number;
  y: number;
  width: number;
  height: number;
  hasLegend: boolean;
  xAxisTitle?: string;
  yAxisTitle?: string;
}

export type ConditionalFormatType =
  | 'greaterThan'
  | 'lessThan'
  | 'between'
  | 'equal'
  | 'textContains'
  | 'duplicateValues'
  | 'blank'
  | 'dataBars'
  | 'colorScale';

export interface ConditionalFormatRule {
  id: string;
  type: ConditionalFormatType;
  range: CellRange;
  value1?: string | number;
  value2?: string | number;
  format?: Partial<CellFormat>;
  colorScaleColors?: string[];
}

export interface PivotTableConfig {
  id: string;
  name: string;
  sourceRange: CellRange;
  targetSheetId: string;
  targetStartRow: number;
  targetStartCol: number;
  rowFields: string[];
  colFields: string[];
  valueFields: { field: string; aggregation: 'SUM' | 'COUNT' | 'AVERAGE' | 'MIN' | 'MAX' }[];
  filterFields: string[];
}

export interface Worksheet {
  id: string;
  name: string;
  cells: Record<string, CellData>; // key: "${row},${col}"
  rowHeights: Record<number, number>;
  colWidths: Record<number, number>;
  hiddenRows: number[];
  hiddenCols: number[];
  mergedRanges: MergedRange[];
  freezePanes: { rows: number; cols: number };
  tabColor?: string;
  isProtected?: boolean;
  tables: TableDefinition[];
  charts: ChartDefinition[];
  conditionalFormats: ConditionalFormatRule[];
  pivotTables: PivotTableConfig[];
}

export interface Workbook {
  name: string;
  activeSheetId: string;
  sheets: Worksheet[];
  namedRanges: Record<string, string>; // name -> range string
  calculationMode: 'Automatic' | 'Manual';
  isDirty: boolean;
  filePath?: string;
}

export interface CellAddress {
  row: number;
  col: number;
}

export interface CellRange {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
}

export interface SelectionState {
  activeCell: CellAddress;
  selectionRange: CellRange;
  isSelecting: boolean;
  selectedRanges: CellRange[];
  isHeaderSelected?: 'row' | 'col' | 'all' | null;
}

export interface UndoableAction {
  description: string;
  undo: () => void;
  redo: () => void;
}
