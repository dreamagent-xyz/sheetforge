import { Worksheet, PivotTableConfig } from '../types/spreadsheet';
import { cellKey, colIndexToLetters } from '../utils/coordinate';
import { toNumber } from '../formula/functions';

export interface PivotResult {
  headers: string[];
  rows: (string | number)[][];
}

export class PivotEngine {
  public static compute(sheet: Worksheet, config: PivotTableConfig): PivotResult {
    const { sourceRange, rowFields, colFields, valueFields, filterFields } = config;

    // 1. Extract headers from row 0 of sourceRange
    const headers: string[] = [];
    for (let c = sourceRange.startCol; c <= sourceRange.endCol; c++) {
      const cell = sheet.cells[cellKey(sourceRange.startRow, c)];
      headers.push(cell?.displayValue || colIndexToLetters(c));
    }

    // 2. Extract records from remaining rows
    const records: Record<string, any>[] = [];
    for (let r = sourceRange.startRow + 1; r <= sourceRange.endRow; r++) {
      const rec: Record<string, any> = {};
      let hasData = false;
      for (let c = sourceRange.startCol; c <= sourceRange.endCol; c++) {
        const header = headers[c - sourceRange.startCol];
        const cell = sheet.cells[cellKey(r, c)];
        const val = cell?.value !== undefined && cell?.value !== null ? cell.value : '';
        rec[header] = val;
        if (val !== '') hasData = true;
      }
      if (hasData) {
        records.push(rec);
      }
    }

    // 3. Multi-dimensional grouping
    // Group records by row fields
    const grouped = new Map<string, Record<string, any>[]>();
    for (const rec of records) {
      const rowKey = rowFields.map((f) => String(rec[f] ?? '(blank)')).join(' | ') || 'All';
      if (!grouped.has(rowKey)) {
        grouped.set(rowKey, []);
      }
      grouped.get(rowKey)!.push(rec);
    }

    // 4. Build column headers
    const resultHeaders: string[] = [...rowFields];
    for (const vf of valueFields) {
      resultHeaders.push(`${vf.aggregation} of ${vf.field}`);
    }

    // 5. Aggregate values
    const resultRows: (string | number)[][] = [];
    let grandTotals: number[] = valueFields.map(() => 0);
    let grandCounts: number[] = valueFields.map(() => 0);

    for (const [rKey, recs] of grouped.entries()) {
      const rowParts: (string | number)[] = rowFields.length > 0 ? rKey.split(' | ') : ['Total'];

      valueFields.forEach((vf, idx) => {
        let aggVal = 0;
        const vals = recs.map((r) => {
          try {
            return toNumber(r[vf.field]);
          } catch {
            return 0;
          }
        });

        switch (vf.aggregation) {
          case 'SUM':
            aggVal = vals.reduce((a, b) => a + b, 0);
            grandTotals[idx] += aggVal;
            break;
          case 'COUNT':
            aggVal = vals.length;
            grandTotals[idx] += aggVal;
            break;
          case 'AVERAGE':
            aggVal = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
            grandTotals[idx] += vals.reduce((a, b) => a + b, 0);
            grandCounts[idx] += vals.length;
            break;
          case 'MIN':
            aggVal = vals.length > 0 ? Math.min(...vals) : 0;
            break;
          case 'MAX':
            aggVal = vals.length > 0 ? Math.max(...vals) : 0;
            break;
        }

        rowParts.push(Number(aggVal.toFixed(2)));
      });

      resultRows.push(rowParts);
    }

    // Grand total row
    const totalRow: (string | number)[] = rowFields.length > 0 ? ['Grand Total', ...Array(rowFields.length - 1).fill('')] : ['Grand Total'];
    valueFields.forEach((vf, idx) => {
      if (vf.aggregation === 'AVERAGE') {
        const avg = grandCounts[idx] > 0 ? grandTotals[idx] / grandCounts[idx] : 0;
        totalRow.push(Number(avg.toFixed(2)));
      } else {
        totalRow.push(Number(grandTotals[idx].toFixed(2)));
      }
    });
    resultRows.push(totalRow);

    return {
      headers: resultHeaders,
      rows: resultRows,
    };
  }
}
