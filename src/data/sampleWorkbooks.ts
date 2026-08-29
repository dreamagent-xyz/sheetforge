import { Workbook, Worksheet } from '../types/spreadsheet';
import { cellKey } from '../utils/coordinate';
import { formatCellValue } from '../utils/formatter';

export function createBlankWorkbook(name: string = 'Book1'): Workbook {
  const emptySheet: Worksheet = {
    id: 'sheet-' + Date.now(),
    name: 'Sheet1',
    cells: {},
    colWidths: {},
    rowHeights: {},
    hiddenRows: [],
    hiddenCols: [],
    freezePanes: { rows: 0, cols: 0 },
    mergedRanges: [],
    conditionalFormats: [],
    tables: [],
    charts: [],
    pivotTables: [],
  };

  return {
    name,
    activeSheetId: emptySheet.id,
    sheets: [emptySheet],
    namedRanges: {},
    calculationMode: 'Automatic',
    isDirty: false,
  };
}

export function createDefaultWorkbook(): Workbook {
  const salesSheet = createSalesSheet();
  const summarySheet = createSummarySheet();
  const inventorySheet = createInventorySheet();

  return {
    name: 'Financial_Model_2026',
    activeSheetId: salesSheet.id,
    sheets: [salesSheet, summarySheet, inventorySheet],
    namedRanges: {
      TotalRevenue: 'Sales!D12',
      TaxRate: 'Summary!B2',
    },
    calculationMode: 'Automatic',
    isDirty: false,
  };
}

function createSalesSheet(): Worksheet {
  const cells: any = {};

  const headers = ['Region', 'Product', 'Units Sold', 'Unit Price', 'Revenue', 'Status'];
  headers.forEach((h, c) => {
    cells[cellKey(0, c)] = {
      value: h,
      displayValue: h,
      format: { bold: true, backgroundColor: '#E2E8F0', align: c >= 2 && c <= 4 ? 'right' : 'left' },
    };
  });

  const sampleRows = [
    ['North', 'Laptops', 150, 899.99, '=C2*D2', 'Completed'],
    ['South', 'Monitors', 320, 249.50, '=C3*D3', 'Completed'],
    ['East', 'Keyboards', 450, 49.99, '=C4*D4', 'Completed'],
    ['West', 'Mice', 600, 25.00, '=C5*D5', 'Pending'],
    ['North', 'Printers', 80, 199.99, '=C6*D6', 'Completed'],
    ['South', 'Laptops', 110, 899.99, '=C7*D7', 'Completed'],
    ['East', 'Monitors', 210, 249.50, '=C8*D8', 'Pending'],
    ['West', 'Keyboards', 380, 49.99, '=C9*D9', 'Completed'],
    ['North', 'Desk Chairs', 95, 149.00, '=C10*D10', 'Processing'],
    ['South', 'Webcams', 520, 39.99, '=C11*D11', 'Completed'],
  ];

  sampleRows.forEach((row, rIdx) => {
    const r = rIdx + 1;
    row.forEach((val, c) => {
      const isFormula = typeof val === 'string' && val.startsWith('=');
      cells[cellKey(r, c)] = {
        value: isFormula ? 0 : val,
        formula: isFormula ? val : undefined,
        displayValue: String(val),
        format: {
          numberFormat: c === 3 || c === 4 ? 'Currency' : c === 2 ? 'Number' : 'General',
          align: c >= 2 && c <= 4 ? 'right' : 'left',
        },
      };
    });
  });

  // Total Summary Row
  cells[cellKey(11, 1)] = { value: 'Total Revenue:', displayValue: 'Total Revenue:', format: { bold: true } };
  cells[cellKey(11, 4)] = {
    value: 0,
    formula: '=SUM(E2:E11)',
    displayValue: '$0.00',
    format: { bold: true, numberFormat: 'Currency', align: 'right', backgroundColor: '#FEF9C3' },
  };

  // Average Sale Row
  cells[cellKey(12, 1)] = { value: 'Average Revenue:', displayValue: 'Average Revenue:', format: { bold: true } };
  cells[cellKey(12, 4)] = {
    value: 0,
    formula: '=AVERAGE(E2:E11)',
    displayValue: '$0.00',
    format: { bold: true, numberFormat: 'Currency', align: 'right' },
  };

  return {
    id: 'sheet-sales',
    name: 'Sales',
    cells,
    rowHeights: { 0: 28 },
    colWidths: { 0: 100, 1: 120, 2: 90, 3: 95, 4: 120, 5: 100 },
    hiddenRows: [],
    hiddenCols: [],
    mergedRanges: [],
    freezePanes: { rows: 1, cols: 0 },
    tabColor: '#107C41',
    tables: [
      {
        id: 'table-sales',
        name: 'SalesTable',
        range: { startRow: 0, startCol: 0, endRow: 10, endCol: 5 },
        hasHeader: true,
        hasTotalRow: true,
        styleName: 'TableStyleLight1',
      },
    ],
    charts: [
      {
        id: 'chart-sales-col',
        title: 'Quarterly Sales by Product Category',
        type: 'column',
        dataRange: { startRow: 0, startCol: 1, endRow: 10, endCol: 4 },
        x: 680,
        y: 40,
        width: 440,
        height: 280,
        hasLegend: true,
      },
    ],
    conditionalFormats: [
      {
        id: 'cf-high-revenue',
        type: 'greaterThan',
        range: { startRow: 1, startCol: 4, endRow: 10, endCol: 4 },
        value1: '50000',
        format: { backgroundColor: '#DCFCE7', color: '#166534', bold: true },
      },
    ],
    pivotTables: [],
  };
}

function createSummarySheet(): Worksheet {
  const cells: any = {};

  cells[cellKey(0, 0)] = { value: 'Executive KPI Summary', displayValue: 'Executive KPI Summary', format: { bold: true, fontSize: 14 } };
  cells[cellKey(1, 0)] = { value: 'Corporate Tax Rate:', displayValue: 'Corporate Tax Rate:', format: { bold: true } };
  cells[cellKey(1, 1)] = { value: 0.21, displayValue: '21.00%', format: { numberFormat: 'Percentage' } };

  cells[cellKey(3, 0)] = { value: 'Metric', displayValue: 'Metric', format: { bold: true, backgroundColor: '#E2E8F0' } };
  cells[cellKey(3, 1)] = { value: 'Amount', displayValue: 'Amount', format: { bold: true, backgroundColor: '#E2E8F0', align: 'right' } };

  // Cross-sheet formulas
  cells[cellKey(4, 0)] = { value: 'Gross Sales Revenue', displayValue: 'Gross Sales Revenue' };
  cells[cellKey(4, 1)] = { value: 0, formula: '=Sales!E12', displayValue: '$0.00', format: { numberFormat: 'Currency', align: 'right' } };

  cells[cellKey(5, 0)] = { value: 'Estimated Tax', displayValue: 'Estimated Tax' };
  cells[cellKey(5, 1)] = { value: 0, formula: '=B5*B2', displayValue: '$0.00', format: { numberFormat: 'Currency', align: 'right' } };

  cells[cellKey(6, 0)] = { value: 'Net Profit', displayValue: 'Net Profit', format: { bold: true } };
  cells[cellKey(6, 1)] = { value: 0, formula: '=B5-B6', displayValue: '$0.00', format: { bold: true, numberFormat: 'Currency', align: 'right', backgroundColor: '#DCFCE7' } };

  return {
    id: 'sheet-summary',
    name: 'Summary',
    cells,
    rowHeights: { 0: 32 },
    colWidths: { 0: 180, 1: 140 },
    hiddenRows: [],
    hiddenCols: [],
    mergedRanges: [],
    freezePanes: { rows: 0, cols: 0 },
    tabColor: '#2563EB',
    tables: [],
    charts: [],
    conditionalFormats: [],
    pivotTables: [],
  };
}

function createInventorySheet(): Worksheet {
  const cells: any = {};
  const items = [
    ['SKU-001', 'High-speed Router', 45, 120.00, '=C2*D2'],
    ['SKU-002', 'Ethernet Cable 10m', 200, 8.50, '=C3*D3'],
    ['SKU-003', 'USB-C Docking Station', 85, 89.99, '=C4*D4'],
    ['SKU-004', '4K UltraHD Monitor', 30, 349.00, '=C5*D5'],
  ];

  ['SKU', 'Item Description', 'In Stock', 'Cost Price', 'Total Valuation'].forEach((h, c) => {
    cells[cellKey(0, c)] = { value: h, displayValue: h, format: { bold: true, backgroundColor: '#E2E8F0' } };
  });

  items.forEach((item, rIdx) => {
    const r = rIdx + 1;
    item.forEach((v, c) => {
      const isF = typeof v === 'string' && v.startsWith('=');
      cells[cellKey(r, c)] = {
        value: isF ? 0 : v,
        formula: isF ? v : undefined,
        displayValue: String(v),
        format: { numberFormat: c === 3 || c === 4 ? 'Currency' : c === 2 ? 'Number' : 'General' },
      };
    });
  });

  return {
    id: 'sheet-inventory',
    name: 'Inventory',
    cells,
    rowHeights: {},
    colWidths: { 0: 100, 1: 180, 2: 90, 3: 100, 4: 120 },
    hiddenRows: [],
    hiddenCols: [],
    mergedRanges: [],
    freezePanes: { rows: 1, cols: 0 },
    tabColor: '#D97706',
    tables: [],
    charts: [],
    conditionalFormats: [],
    pivotTables: [],
  };
}
