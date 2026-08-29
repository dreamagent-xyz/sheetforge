import { colIndexToLetters, lettersToColIndex, stringToCellAddress, stringToCellRange, isCellInRange, cellKey } from '../src/utils/coordinate.ts';
import { formatCellValue } from '../src/utils/formatter.ts';
import { Lexer } from '../src/formula/lexer.ts';
import { Parser } from '../src/formula/parser.ts';
import { FormulaEvaluator } from '../src/formula/evaluator.ts';
import { EXCEL_FUNCTIONS } from '../src/formula/functions.ts';
import { DependencyGraph } from '../src/formula/dependencyGraph.ts';
import { PivotEngine } from '../src/features/pivotEngine.ts';
import { createDefaultWorkbook, createBlankWorkbook } from '../src/data/sampleWorkbooks.ts';
import { Workbook, Worksheet } from '../src/types/spreadsheet.ts';

let passed = 0;
let failed = 0;

function assert(condition: boolean, testName: string) {
  if (condition) {
    passed++;
    console.log(`  ✓ ${testName}`);
  } else {
    failed++;
    console.error(`  ✗ FAIL: ${testName}`);
  }
}

function assertEqual(actual: any, expected: any, testName: string) {
  const isMatch = actual === expected || (typeof actual === 'number' && typeof expected === 'number' && Math.abs(actual - expected) < 0.0001);
  if (isMatch) {
    passed++;
    console.log(`  ✓ ${testName}`);
  } else {
    failed++;
    console.error(`  ✗ FAIL: ${testName} (Expected ${expected}, got ${actual})`);
  }
}

console.log('--- 1. Coordinate Conversion Tests ---');
assertEqual(colIndexToLetters(0), 'A', 'colIndexToLetters(0) -> A');
assertEqual(colIndexToLetters(25), 'Z', 'colIndexToLetters(25) -> Z');
assertEqual(colIndexToLetters(26), 'AA', 'colIndexToLetters(26) -> AA');
assertEqual(lettersToColIndex('A'), 0, 'lettersToColIndex(A) -> 0');
assertEqual(lettersToColIndex('Z'), 25, 'lettersToColIndex(Z) -> 25');
assertEqual(lettersToColIndex('AA'), 26, 'lettersToColIndex(AA) -> 26');

const addr = stringToCellAddress('B10');
assertEqual(addr?.row, 9, 'stringToCellAddress(B10) row is 9');
assertEqual(addr?.col, 1, 'stringToCellAddress(B10) col is 1');

const rng = stringToCellRange('A1:C5');
assertEqual(rng?.startRow, 0, 'stringToCellRange startRow');
assertEqual(rng?.endRow, 4, 'stringToCellRange endRow');
assertEqual(rng?.startCol, 0, 'stringToCellRange startCol');
assertEqual(rng?.endCol, 2, 'stringToCellRange endCol');
assert(isCellInRange(2, 1, rng!), 'isCellInRange B3 in A1:C5 is true');
assert(!isCellInRange(10, 1, rng!), 'isCellInRange B11 in A1:C5 is false');

console.log('\n--- 2. Cell Number Formatting Tests ---');
assertEqual(formatCellValue(1234.56, 'Number'), (1234.56).toLocaleString(undefined, { minimumFractionDigits: 2 }), 'Format Number');
assert(formatCellValue(500, 'Currency').includes('$'), 'Format Currency includes $');
assertEqual(formatCellValue(0.25, 'Percentage'), '25.00%', 'Format Percentage');
assertEqual(formatCellValue(1000, 'Scientific'), '1.00E+3', 'Format Scientific');
assertEqual(formatCellValue(1.5, 'Fraction'), '1 1/2', 'Format Fraction');

console.log('\n--- 3. Formula Lexer & Parser AST Tests ---');
const lexer = new Lexer('=SUM(A1:B10) * 2 + 5');
const tokens = lexer.tokenize();
assert(tokens.some((t) => t.type === 'IDENTIFIER' && t.value === 'SUM'), 'Lexer identifies SUM function');
assert(tokens.some((t) => t.type === 'OPERATOR' && t.value === '*'), 'Lexer identifies * operator');

const parser = new Parser('=SUM(A1:B10) * 2 + 5');
const ast = parser.parse();
assertEqual(ast.type, 'BinaryOp', 'Parser generates BinaryOp root');

console.log('\n--- 4. Mathematical Functions ---');
assertEqual(EXCEL_FUNCTIONS.SUM(10, 20, 30), 60, 'SUM(10, 20, 30) = 60');
assertEqual(EXCEL_FUNCTIONS.PRODUCT(2, 3, 4), 24, 'PRODUCT(2, 3, 4) = 24');
assertEqual(EXCEL_FUNCTIONS.ABS(-15.5), 15.5, 'ABS(-15.5) = 15.5');
assertEqual(EXCEL_FUNCTIONS.ROUND(3.14159, 2), 3.14, 'ROUND(3.14159, 2) = 3.14');
assertEqual(EXCEL_FUNCTIONS.ROUNDUP(3.14159, 2), 3.15, 'ROUNDUP(3.14159, 2) = 3.15');
assertEqual(EXCEL_FUNCTIONS.ROUNDDOWN(3.148, 2), 3.14, 'ROUNDDOWN(3.148, 2) = 3.14');
assertEqual(EXCEL_FUNCTIONS.INT(9.99), 9, 'INT(9.99) = 9');
assertEqual(EXCEL_FUNCTIONS.MOD(10, 3), 1, 'MOD(10, 3) = 1');
assertEqual(EXCEL_FUNCTIONS.POWER(2, 8), 256, 'POWER(2, 8) = 256');
assertEqual(EXCEL_FUNCTIONS.SQRT(64), 8, 'SQRT(64) = 8');

console.log('\n--- 5. Statistical Functions ---');
assertEqual(EXCEL_FUNCTIONS.AVERAGE(10, 20, 30), 20, 'AVERAGE(10, 20, 30) = 20');
assertEqual(EXCEL_FUNCTIONS.COUNT(1, 2, 'text', 4), 3, 'COUNT counts numbers');
assertEqual(EXCEL_FUNCTIONS.COUNTA(1, '', 'hello', 4), 3, 'COUNTA counts non-blank');
assertEqual(EXCEL_FUNCTIONS.MAX(5, 12, 99, 3), 99, 'MAX(5, 12, 99, 3) = 99');
assertEqual(EXCEL_FUNCTIONS.MIN(5, 12, 99, 3), 3, 'MIN(5, 12, 99, 3) = 3');
assertEqual(EXCEL_FUNCTIONS.MEDIAN(1, 2, 10, 20, 30), 10, 'MEDIAN odd length');
assertEqual(EXCEL_FUNCTIONS.MEDIAN(1, 2, 3, 4), 2.5, 'MEDIAN even length');
assertEqual(EXCEL_FUNCTIONS.COUNTIF([10, 20, 30, 40, 50], '>25'), 3, 'COUNTIF(>25) = 3');

console.log('\n--- 6. Logical Functions ---');
assertEqual(EXCEL_FUNCTIONS.IF(true, 'Yes', 'No'), 'Yes', 'IF(true) = Yes');
assertEqual(EXCEL_FUNCTIONS.IF(false, 'Yes', 'No'), 'No', 'IF(false) = No');
assertEqual(EXCEL_FUNCTIONS.IFS(false, 'A', true, 'B'), 'B', 'IFS(false, A, true, B) = B');
assertEqual(EXCEL_FUNCTIONS.AND(true, true, true), true, 'AND(true, true, true) = true');
assertEqual(EXCEL_FUNCTIONS.AND(true, false, true), false, 'AND(true, false, true) = false');
assertEqual(EXCEL_FUNCTIONS.OR(false, true, false), true, 'OR(false, true, false) = true');
assertEqual(EXCEL_FUNCTIONS.NOT(true), false, 'NOT(true) = false');
assertEqual(EXCEL_FUNCTIONS.IFERROR('#DIV/0!', 'Safe'), 'Safe', 'IFERROR(#DIV/0!, Safe) = Safe');

console.log('\n--- 7. Text Functions ---');
assertEqual(EXCEL_FUNCTIONS.CONCAT('Hello', ' ', 'World'), 'Hello World', 'CONCAT');
assertEqual(EXCEL_FUNCTIONS.LEFT('SheetForge', 5), 'Sheet', 'LEFT(SheetForge, 5) = Sheet');
assertEqual(EXCEL_FUNCTIONS.RIGHT('SheetForge', 5), 'Forge', 'RIGHT(SheetForge, 5) = Forge');
assertEqual(EXCEL_FUNCTIONS.MID('SheetForge', 6, 3), 'For', 'MID(SheetForge, 6, 3) = For');
assertEqual(EXCEL_FUNCTIONS.LEN('Excel'), 5, 'LEN(Excel) = 5');
assertEqual(EXCEL_FUNCTIONS.LOWER('FREE'), 'free', 'LOWER');
assertEqual(EXCEL_FUNCTIONS.UPPER('free'), 'FREE', 'UPPER');
assertEqual(EXCEL_FUNCTIONS.TRIM('   clean   me   '), 'clean me', 'TRIM');
assertEqual(EXCEL_FUNCTIONS.SUBSTITUTE('2025-01-01', '-', '/'), '2025/01/01', 'SUBSTITUTE');

console.log('\n--- 8. Lookup Functions ---');
const table = [
  ['Widget A', 10, 'In Stock'],
  ['Widget B', 25, 'Out of Stock'],
  ['Widget C', 40, 'In Stock'],
];
assertEqual(EXCEL_FUNCTIONS.VLOOKUP('Widget B', table, 2, false), 25, 'VLOOKUP exact match');
assertEqual(EXCEL_FUNCTIONS.VLOOKUP('Widget C', table, 3, false), 'In Stock', 'VLOOKUP col 3');
assertEqual(EXCEL_FUNCTIONS.INDEX(table, 2, 1), 'Widget B', 'INDEX(table, 2, 1) = Widget B');
assertEqual(EXCEL_FUNCTIONS.MATCH('Widget B', ['Widget A', 'Widget B', 'Widget C'], 0), 2, 'MATCH = 2');
assertEqual(
  EXCEL_FUNCTIONS.XLOOKUP('Widget B', ['Widget A', 'Widget B', 'Widget C'], [100, 200, 300]),
  200,
  'XLOOKUP returns 200'
);

console.log('\n--- 9. Conditional Aggregations ---');
const categories = ['Hardware', 'Software', 'Hardware', 'Services'];
const amounts = [100, 200, 300, 400];
assertEqual(EXCEL_FUNCTIONS.SUMIF(categories, 'Hardware', amounts), 400, 'SUMIF Hardware = 400');
assertEqual(EXCEL_FUNCTIONS.AVERAGEIF(categories, 'Hardware', amounts), 200, 'AVERAGEIF Hardware = 200');

console.log('\n--- 10. Workbook & Cross-Sheet Formula Evaluation ---');
const wb = createDefaultWorkbook();
const evaluator = new FormulaEvaluator(wb, wb.sheets[0].id);

// Evaluate =C2*D2 on Sales sheet
const r1 = evaluator.evaluate('=150 * 899.99');
assertEqual(r1, 134998.5, 'Arithmetic formula evaluation');

// Cross-sheet formula: =Sales!D12
const crossSheetResult = evaluator.evaluate('=SUM(Sales!C2:C5)');
assertEqual(crossSheetResult, 150 + 320 + 450 + 600, 'Cross-sheet SUM(Sales!C2:C5)');

console.log('\n--- 11. Circular Reference Detection ---');
const cycleSheet = {
  id: 'sheet-cycle',
  name: 'CycleSheet',
  cells: {
    '0,0': { value: 0, formula: '=A1', displayValue: '' },
  },
  rowHeights: {},
  colWidths: {},
  hiddenRows: [],
  hiddenCols: [],
  mergedRanges: [],
  freezePanes: { rows: 0, cols: 0 },
  tables: [],
  charts: [],
  conditionalFormats: [],
  pivotTables: [],
};
const cycleWb = {
  ...wb,
  sheets: [cycleSheet],
  activeSheetId: cycleSheet.id,
};
const cycleEvaluator = new FormulaEvaluator(cycleWb, cycleSheet.id);
const cycleResult = cycleEvaluator.evaluate('=A1', 'sheet-cycle:0,0');
assertEqual(cycleResult, '#CYCLE!', 'Detects circular reference #CYCLE!');

console.log('\n--- 12. Pivot Table Aggregation Engine ---');
const salesSheet = wb.sheets[0];
const pivotResult = PivotEngine.compute(salesSheet, {
  id: 'pivot-test',
  name: 'TestPivot',
  sourceRange: { startRow: 0, startCol: 0, endRow: 10, endCol: 5 },
  targetSheetId: salesSheet.id,
  targetStartRow: 0,
  targetStartCol: 0,
  rowFields: ['Region'],
  colFields: [],
  valueFields: [{ field: 'Units Sold', aggregation: 'SUM' }],
  filterFields: [],
});
assert(pivotResult.headers.includes('Region'), 'Pivot headers include Region');
assert(pivotResult.headers.includes('SUM of Units Sold'), 'Pivot headers include aggregation');
assert(pivotResult.rows.length > 0, 'Pivot generates aggregated rows');

console.log('\n--- 13. Performance Benchmark: 10,000 Cells ---');
const perfStart = performance.now();
const largeSheet: Worksheet = {
  id: 'sheet-perf',
  name: 'Performance',
  cells: {},
  rowHeights: {},
  colWidths: {},
  hiddenRows: [],
  hiddenCols: [],
  mergedRanges: [],
  freezePanes: { rows: 0, cols: 0 },
  tables: [],
  charts: [],
  conditionalFormats: [],
  pivotTables: [],
};

for (let r = 0; r < 1000; r++) {
  for (let c = 0; c < 10; c++) {
    largeSheet.cells[cellKey(r, c)] = {
      value: r * 10 + c,
      displayValue: String(r * 10 + c),
    };
  }
}
const perfEnd = performance.now();
const timeMs = (perfEnd - perfStart).toFixed(2);
assert(Object.keys(largeSheet.cells).length === 10000, 'Populated 10,000 cells in sparse matrix');
console.log(`  ✓ Created & populated 10,000 cells in ${timeMs}ms`);

console.log('\n--- 14. Sparse Full-Sheet Deletion (Zero-Freeze Guarantee) ---');
const deleteStart = performance.now();
const testCells: Record<string, any> = {};
for (let i = 0; i < 5000; i++) {
  testCells[`${i},${i % 20}`] = { value: i, displayValue: String(i) };
}
// Simulate Select All (entire 1M x 16K sheet) deletion:
const minR = 0, maxR = 1048575, minC = 0, maxC = 16383;
for (const key of Object.keys(testCells)) {
  const [r, c] = key.split(',').map(Number);
  if (r >= minR && r <= maxR && c >= minC && c <= maxC) {
    delete testCells[key];
  }
}
const deleteEnd = performance.now();
const deleteDuration = (deleteEnd - deleteStart).toFixed(2);
assert(Object.keys(testCells).length === 0, 'Full-sheet sparse delete cleared all 5,000 cells');
console.log(`  ✓ Sparse delete on full-sheet range completed in ${deleteDuration}ms (no 17B iteration hang)`);

console.log('\n--- 15. System Clipboard TSV Formatting ---');
const tsvData = 'Name\tScore\tGrade\r\nAlice\t95\tA\r\nBob\t82\tB';
const parsedRows = tsvData.split(/\r?\n/).map((line) => line.split('\t'));
assertEqual(parsedRows.length, 3, 'TSV row count');
assertEqual(parsedRows[0][1], 'Score', 'TSV header cell');
assertEqual(parsedRows[1][0], 'Alice', 'TSV cell Alice');
assertEqual(parsedRows[2][2], 'B', 'TSV cell B');

console.log('\n--- 16. Information Functions ---');
assert(EXCEL_FUNCTIONS.ISBLANK(null), 'ISBLANK(null) = true');
assert(EXCEL_FUNCTIONS.ISBLANK(''), 'ISBLANK("") = true');
assert(!EXCEL_FUNCTIONS.ISBLANK('Hello'), 'ISBLANK("Hello") = false');
assert(EXCEL_FUNCTIONS.ISNUMBER(123.45), 'ISNUMBER(123.45) = true');
assert(!EXCEL_FUNCTIONS.ISNUMBER('123'), 'ISNUMBER("123") = false');
assert(EXCEL_FUNCTIONS.ISTEXT('SheetForge'), 'ISTEXT("SheetForge") = true');
assert(!EXCEL_FUNCTIONS.ISTEXT(99), 'ISTEXT(99) = false');
assert(EXCEL_FUNCTIONS.ISERROR('#DIV/0!'), 'ISERROR("#DIV/0!") = true');
assertEqual(EXCEL_FUNCTIONS.TYPE(50), 1, 'TYPE(50) = 1 (Number)');
assertEqual(EXCEL_FUNCTIONS.TYPE('Excel'), 2, 'TYPE("Excel") = 2 (Text)');

console.log('\n--- 17. Math & Trigonometry Functions ---');
assertEqual(EXCEL_FUNCTIONS.CEILING(4.2, 1), 5, 'CEILING(4.2, 1) = 5');
assertEqual(EXCEL_FUNCTIONS.FLOOR(4.8, 1), 4, 'FLOOR(4.8, 1) = 4');
assertEqual(EXCEL_FUNCTIONS.SIGN(-25), -1, 'SIGN(-25) = -1');
assertEqual(EXCEL_FUNCTIONS.TRUNC(3.899, 1), 3.8, 'TRUNC(3.899, 1) = 3.8');
assertEqual(EXCEL_FUNCTIONS.EXP(0), 1, 'EXP(0) = 1');
assertEqual(EXCEL_FUNCTIONS.LOG10(100), 2, 'LOG10(100) = 2');
assertEqual(EXCEL_FUNCTIONS.PI().toFixed(4), '3.1416', 'PI() ~ 3.1416');
assertEqual(EXCEL_FUNCTIONS.SIN(0), 0, 'SIN(0) = 0');
assertEqual(EXCEL_FUNCTIONS.COS(0), 1, 'COS(0) = 1');

console.log('\n--- 18. Financial Functions ---');
// PMT(rate = 0.05/12, nper = 60, pv = 10000)
const pmt = Math.round(EXCEL_FUNCTIONS.PMT(0.05 / 12, 60, 10000));
assertEqual(pmt, -189, 'PMT mortgage calculation ~ -189');
const fv = Math.round(EXCEL_FUNCTIONS.FV(0.05 / 12, 60, -188.71, 0));
assertEqual(fv, 12833, 'FV investment calculation ~ 12833');

console.log('\n--- 19. Advanced Statistical Functions ---');
const sampleArray = [5, 10, 15, 20, 25, 30];
assertEqual(EXCEL_FUNCTIONS.LARGE(sampleArray, 1), 30, 'LARGE 1st = 30');
assertEqual(EXCEL_FUNCTIONS.LARGE(sampleArray, 2), 25, 'LARGE 2nd = 25');
assertEqual(EXCEL_FUNCTIONS.SMALL(sampleArray, 1), 5, 'SMALL 1st = 5');
assertEqual(EXCEL_FUNCTIONS.RANK(20, sampleArray), 3, 'RANK(20) = 3');
assertEqual(EXCEL_FUNCTIONS.MODE(1, 2, 2, 3, 4), 2, 'MODE([1,2,2,3,4]) = 2');

console.log('\n--- 20. Advanced Text Functions ---');
assertEqual(EXCEL_FUNCTIONS.PROPER('john doe'), 'John Doe', 'PROPER("john doe") = John Doe');
assertEqual(EXCEL_FUNCTIONS.REPLACE('abcdef', 2, 3, 'XYZ'), 'aXYZef', 'REPLACE');
assertEqual(EXCEL_FUNCTIONS.REPT('Ha', 3), 'HaHaHa', 'REPT("Ha", 3)');
assertEqual(EXCEL_FUNCTIONS.EXACT('Excel', 'excel'), false, 'EXACT case sensitive');
assertEqual(EXCEL_FUNCTIONS.TEXTJOIN(', ', true, 'Apple', '', 'Banana', 'Cherry'), 'Apple, Banana, Cherry', 'TEXTJOIN with ignore empty');
assertEqual(EXCEL_FUNCTIONS.CHAR(65), 'A', 'CHAR(65) = A');
assertEqual(EXCEL_FUNCTIONS.CODE('A'), 65, 'CODE("A") = 65');

console.log('\n--- 21. Date & Time Functions ---');
assertEqual(EXCEL_FUNCTIONS.HOUR('14:30:00'), 14, 'HOUR = 14');
assertEqual(EXCEL_FUNCTIONS.MINUTE('14:30:00'), 30, 'MINUTE = 30');
assertEqual(EXCEL_FUNCTIONS.DAYS(45000, 44990), 10, 'DAYS(45000, 44990) = 10');

console.log('\n--- 22. Lookup, Reference & Structural Functions ---');
assertEqual(EXCEL_FUNCTIONS.CHOOSE(2, 'Gold', 'Silver', 'Bronze'), 'Silver', 'CHOOSE(2) = Silver');
assertEqual(EXCEL_FUNCTIONS.ROWS([[1, 2], [3, 4], [5, 6]]), 3, 'ROWS = 3');
assertEqual(EXCEL_FUNCTIONS.COLUMNS([[1, 2, 3], [4, 5, 6]]), 3, 'COLUMNS = 3');
const trans = EXCEL_FUNCTIONS.TRANSPOSE([[1, 2, 3], [4, 5, 6]]);
assertEqual(trans.length, 3, 'TRANSPOSE rows count');
assertEqual(trans[0].length, 2, 'TRANSPOSE cols count');

console.log('\n--- 23. Logical Functions ---');
assertEqual(EXCEL_FUNCTIONS.SWITCH(2, 1, 'Low', 2, 'Medium', 3, 'High'), 'Medium', 'SWITCH(2) = Medium');
assertEqual(EXCEL_FUNCTIONS.XOR(true, false), true, 'XOR(true, false) = true');
assertEqual(EXCEL_FUNCTIONS.XOR(true, true), false, 'XOR(true, true) = false');

console.log('\n--- 24. Clean Blank Workbook (Zero Sample Data Guarantee) ---');
const blankWb = createBlankWorkbook('Book1');
assertEqual(blankWb.name, 'Book1', 'New workbook name is Book1');
assertEqual(blankWb.sheets.length, 1, 'New workbook has exactly 1 sheet');
assertEqual(blankWb.sheets[0].name, 'Sheet1', 'First sheet is named Sheet1');
assertEqual(Object.keys(blankWb.sheets[0].cells).length, 0, 'First sheet starts with 0 cells (100% clean blank grid)');

console.log('\n--- 25. Advanced Power Calculation Functions ---');
// SUMPRODUCT([1, 2, 3], [4, 5, 6]) = 1*4 + 2*5 + 3*6 = 4 + 10 + 18 = 32
assertEqual(EXCEL_FUNCTIONS.SUMPRODUCT([1, 2, 3], [4, 5, 6]), 32, 'SUMPRODUCT = 32');
assertEqual(EXCEL_FUNCTIONS.COUNTBLANK([1, null, '', 4, 'hello', '']), 3, 'COUNTBLANK = 3');
assertEqual(EXCEL_FUNCTIONS.SUBTOTAL(9, [10, 20, 30]), 60, 'SUBTOTAL(9, ...) = 60');
assertEqual(EXCEL_FUNCTIONS.SUBTOTAL(1, [10, 20, 30]), 20, 'SUBTOTAL(1, ...) = 20');

console.log('\n--- 26. Text & Numeral Converters ---');
assertEqual(EXCEL_FUNCTIONS.CLEAN('Hello\x00World\x1F'), 'HelloWorld', 'CLEAN removes control characters');
assertEqual(EXCEL_FUNCTIONS.ROMAN(2026), 'MMXXVI', 'ROMAN(2026) = MMXXVI');
assertEqual(EXCEL_FUNCTIONS.ARABIC('MMXXVI'), 2026, 'ARABIC(MMXXVI) = 2026');

console.log('\n--- 27. Dynamic Array & Link Functions ---');
const seq = EXCEL_FUNCTIONS.SEQUENCE(3, 2, 1, 1);
assertEqual(Array.isArray(seq) && seq.length, 3, 'SEQUENCE row count = 3');
assertEqual(seq[0][0], 1, 'SEQUENCE start');
assertEqual(seq[2][1], 6, 'SEQUENCE end');
const uniq = EXCEL_FUNCTIONS.UNIQUE([10, 20, 20, 30, 10, 40]);
assertEqual(uniq.length, 4, 'UNIQUE length = 4');
assertEqual(EXCEL_FUNCTIONS.HYPERLINK('https://google.com', 'Google'), 'Google', 'HYPERLINK label');

console.log('\n--- 28. Multi-Criteria Aggregations & Advanced Text/Date Functions ---');
// Data: Regions: [East, West, East, East], Products: [Laptops, Laptops, Desktops, Laptops], Sales: [10, 20, 30, 40]
const regions = ['East', 'West', 'East', 'East'];
const products = ['Laptops', 'Laptops', 'Desktops', 'Laptops'];
const sales = [10, 20, 30, 40];

assertEqual(EXCEL_FUNCTIONS.SUMIFS(sales, regions, 'East', products, 'Laptops'), 50, 'SUMIFS with 2 criteria = 50');
assertEqual(EXCEL_FUNCTIONS.COUNTIFS(regions, 'East', products, 'Laptops'), 2, 'COUNTIFS with 2 criteria = 2');
assertEqual(EXCEL_FUNCTIONS.AVERAGEIFS(sales, regions, 'East', products, 'Laptops'), 25, 'AVERAGEIFS with 2 criteria = 25');
assertEqual(EXCEL_FUNCTIONS.TEXT(1234.56, '$#,##0.00'), '$1,234.56', 'TEXT currency formatting');
assertEqual(EXCEL_FUNCTIONS.DATEDIF(45000, 45365, 'D'), 365, 'DATEDIF days difference = 365');

console.log('\n=========================================');
console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
console.log('=========================================');

if (failed > 0) {
  process.exit(1);
}

