import * as XLSX from 'xlsx';
import { Workbook, Worksheet, CellData } from '../types/spreadsheet';
import { cellKey, colIndexToLetters } from './coordinate';
import { formatCellValue } from './formatter';

export class FileIO {
  // Read XLSX / XLS file
  public static async importXlsx(file: File): Promise<Workbook> {
    const arrayBuffer = await file.arrayBuffer();
    const wb = XLSX.read(arrayBuffer, { type: 'array', cellFormula: true, cellStyles: true });

    const sheets: Worksheet[] = [];

    for (const sheetName of wb.SheetNames) {
      const ws = wb.Sheets[sheetName];
      const cells: Record<string, CellData> = {};
      const range = XLSX.utils.decode_range(ws['!ref'] || 'A1:A1');

      for (let R = range.s.r; R <= range.e.r; ++R) {
        for (let C = range.s.c; C <= range.e.c; ++C) {
          const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });
          const cell = ws[cellAddress];
          if (cell) {
            const key = cellKey(R, C);
            const val = cell.v !== undefined ? cell.v : null;
            const formula = cell.f ? `=${cell.f}` : undefined;
            const display = cell.w || formatCellValue(val);

            cells[key] = {
              value: val,
              formula,
              displayValue: display,
            };
          }
        }
      }

      const mergedRanges = [];
      if (ws['!merges']) {
        for (const m of ws['!merges']) {
          mergedRanges.push({
            startRow: m.s.r,
            startCol: m.s.c,
            endRow: m.e.r,
            endCol: m.e.c,
          });
        }
      }

      const colWidths: Record<number, number> = {};
      if (ws['!cols']) {
        ws['!cols'].forEach((c: any, idx: number) => {
          if (c && c.wpx) colWidths[idx] = c.wpx;
          else if (c && c.wch) colWidths[idx] = Math.max(40, Math.round(c.wch * 8));
        });
      }

      sheets.push({
        id: 'sheet-' + Math.random().toString(36).substring(2, 9),
        name: sheetName,
        cells,
        rowHeights: {},
        colWidths,
        hiddenRows: [],
        hiddenCols: [],
        mergedRanges,
        freezePanes: { rows: 0, cols: 0 },
        tables: [],
        charts: [],
        conditionalFormats: [],
        pivotTables: [],
      });
    }

    return {
      name: file.name.replace(/\.[^/.]+$/, ''),
      activeSheetId: sheets[0]?.id || 'sheet-1',
      sheets: sheets.length > 0 ? sheets : [FileIO.createEmptySheet('Sheet1')],
      namedRanges: {},
      calculationMode: 'Automatic',
      isDirty: false,
    };
  }

  // Export XLSX file
  public static exportXlsx(workbook: Workbook, filename = 'Workbook.xlsx') {
    const wb = XLSX.utils.book_new();

    for (const sheet of workbook.sheets) {
      const data: any[][] = [];
      let maxR = 0;
      let maxC = 0;

      for (const key of Object.keys(sheet.cells)) {
        const [r, c] = key.split(',').map((n) => parseInt(n, 10));
        if (r > maxR) maxR = r;
        if (c > maxC) maxC = c;
      }

      for (let r = 0; r <= maxR; r++) {
        const rowData: any[] = [];
        for (let c = 0; c <= maxC; c++) {
          const cell = sheet.cells[cellKey(r, c)];
          if (cell) {
            rowData.push(cell.formula ? { f: cell.formula.replace(/^=/, ''), v: cell.value } : cell.value);
          } else {
            rowData.push(null);
          }
        }
        data.push(rowData);
      }

      const ws = XLSX.utils.aoa_to_sheet(data);
      XLSX.utils.book_append_sheet(wb, ws, sheet.name);
    }

    XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
  }

  // Save workbook in-place directly to a file path on disk (no duplicate downloads)
  public static async saveWorkbookToDisk(workbook: Workbook, targetPath: string): Promise<void> {
    const wb = XLSX.utils.book_new();

    for (const sheet of workbook.sheets) {
      const data: any[][] = [];
      let maxR = 0;
      let maxC = 0;

      for (const key of Object.keys(sheet.cells)) {
        const [r, c] = key.split(',').map((n) => parseInt(n, 10));
        if (r > maxR) maxR = r;
        if (c > maxC) maxC = c;
      }

      for (let r = 0; r <= maxR; r++) {
        const rowData: any[] = [];
        for (let c = 0; c <= maxC; c++) {
          const cell = sheet.cells[cellKey(r, c)];
          if (cell) {
            rowData.push(cell.formula ? { f: cell.formula.replace(/^=/, ''), v: cell.value } : cell.value);
          } else {
            rowData.push(null);
          }
        }
        data.push(rowData);
      }

      const ws = XLSX.utils.aoa_to_sheet(data);
      XLSX.utils.book_append_sheet(wb, ws, sheet.name);
    }

    const u8 = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });

    // Check if running in Tauri desktop
    const tauri = (window as any).__TAURI_INTERNALS__;
    if (tauri) {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('save_file_binary', {
        path: targetPath,
        bytes: Array.from(new Uint8Array(u8)),
      });
    } else {
      XLSX.writeFile(wb, targetPath);
    }
  }

  // Prompt native Windows Save File Dialog
  public static async promptSaveDialog(defaultName: string, ext = 'xlsx'): Promise<string | null> {
    const tauri = (window as any).__TAURI_INTERNALS__;
    if (tauri) {
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        const res = await invoke<string | null>('show_save_dialog', {
          defaultName,
          extension: ext,
        });
        return res || null;
      } catch {
        return null;
      }
    }
    return null;
  }

  // Prompt native Windows Open File Dialog
  public static async promptOpenDialog(): Promise<string | null> {
    const tauri = (window as any).__TAURI_INTERNALS__;
    if (tauri) {
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        const res = await invoke<string | null>('show_open_dialog');
        return res || null;
      } catch {
        return null;
      }
    }
    return null;
  }

  // Read workbook directly from a disk path via Tauri
  public static async readWorkbookFromDisk(filePath: string): Promise<Workbook> {
    const { invoke } = await import('@tauri-apps/api/core');
    const bytes = await invoke<number[]>('read_file_binary', { path: filePath });
    const u8 = new Uint8Array(bytes);
    const wb = XLSX.read(u8, { type: 'array', cellFormula: true, cellStyles: true });

    const sheets: Worksheet[] = [];
    for (const sheetName of wb.SheetNames) {
      const ws = wb.Sheets[sheetName];
      const cells: Record<string, CellData> = {};
      const range = XLSX.utils.decode_range(ws['!ref'] || 'A1:A1');

      for (let R = range.s.r; R <= range.e.r; ++R) {
        for (let C = range.s.c; C <= range.e.c; ++C) {
          const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });
          const cell = ws[cellAddress];
          if (cell) {
            const key = cellKey(R, C);
            const val = cell.v !== undefined ? cell.v : null;
            const formula = cell.f ? `=${cell.f}` : undefined;
            const display = cell.w || formatCellValue(val);
            cells[key] = { value: val, formula, displayValue: display };
          }
        }
      }

      sheets.push({
        id: 'sheet-' + Math.random().toString(36).substring(2, 9),
        name: sheetName,
        cells,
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
      });
    }

    const fileName = filePath.split(/[/\\]/).pop() || 'Workbook';
    return {
      name: fileName.replace(/\.[^/.]+$/, ''),
      filePath,
      activeSheetId: sheets[0]?.id || 'sheet-1',
      sheets: sheets.length > 0 ? sheets : [FileIO.createEmptySheet('Sheet1')],
      namedRanges: {},
      calculationMode: 'Automatic',
      isDirty: false,
    };
  }

  // Import CSV / TSV with auto-delimiter detection
  public static async importCsv(file: File): Promise<Worksheet> {
    const text = await file.text();
    // Auto-detect delimiter
    const firstLine = text.split('\n')[0] || '';
    let delimiter = ',';
    if (firstLine.split('\t').length > firstLine.split(',').length) delimiter = '\t';
    else if (firstLine.split(';').length > firstLine.split(',').length) delimiter = ';';

    const rows = parseCsvString(text, delimiter);
    const cells: Record<string, CellData> = {};

    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < rows[r].length; c++) {
        const raw = rows[r][c];
        const num = Number(raw);
        const val = raw !== '' && !isNaN(num) ? num : raw;
        cells[cellKey(r, c)] = {
          value: val,
          displayValue: String(val),
        };
      }
    }

    return {
      id: 'sheet-' + Math.random().toString(36).substring(2, 9),
      name: file.name.replace(/\.[^/.]+$/, ''),
      cells,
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
  }

  // Export CSV
  public static exportCsv(sheet: Worksheet, filename = 'Sheet.csv', delimiter = ',') {
    let maxR = 0;
    let maxC = 0;
    for (const key of Object.keys(sheet.cells)) {
      const [r, c] = key.split(',').map((n) => parseInt(n, 10));
      if (r > maxR) maxR = r;
      if (c > maxC) maxC = c;
    }

    const lines: string[] = [];
    for (let r = 0; r <= maxR; r++) {
      const lineCells: string[] = [];
      for (let c = 0; c <= maxC; c++) {
        const cell = sheet.cells[cellKey(r, c)];
        let valStr = cell ? String(cell.value ?? '') : '';
        // Quote if contains delimiter, quote, or newline
        if (valStr.includes(delimiter) || valStr.includes('"') || valStr.includes('\n')) {
          valStr = `"${valStr.replace(/"/g, '""')}"`;
        }
        lineCells.push(valStr);
      }
      lines.push(lineCells.join(delimiter));
    }

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + encodeURIComponent(lines.join('\n'));
    const link = document.createElement('a');
    link.setAttribute('href', csvContent);
    link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // Native .sheetforge Save & Load
  public static exportSheetForge(workbook: Workbook) {
    const json = JSON.stringify(workbook, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${workbook.name || 'Workbook'}.sheetforge`;
    link.click();
    URL.revokeObjectURL(url);
  }

  public static async importSheetForge(file: File): Promise<Workbook> {
    const text = await file.text();
    const parsed = JSON.parse(text) as Workbook;
    parsed.isDirty = false;
    return parsed;
  }

  public static createEmptySheet(name = 'Sheet1'): Worksheet {
    return {
      id: 'sheet-' + Math.random().toString(36).substring(2, 9),
      name,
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
  }
}

// RFC 4180 Compliant CSV parser
function parseCsvString(text: string, delimiter = ','): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentVal = '';
  let insideQuote = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (ch === '"') {
      if (insideQuote && next === '"') {
        currentVal += '"';
        i++; // skip escaped quote
      } else {
        insideQuote = !insideQuote;
      }
    } else if (ch === delimiter && !insideQuote) {
      currentRow.push(currentVal);
      currentVal = '';
    } else if ((ch === '\r' || ch === '\n') && !insideQuote) {
      if (ch === '\r' && next === '\n') i++;
      currentRow.push(currentVal);
      rows.push(currentRow);
      currentRow = [];
      currentVal = '';
    } else {
      currentVal += ch;
    }
  }

  if (currentVal !== '' || currentRow.length > 0) {
    currentRow.push(currentVal);
    rows.push(currentRow);
  }

  return rows;
}
