import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Workbook, Worksheet, SelectionState, CellAddress, CellRange, CellFormat, CellBorders, CellData } from './types/spreadsheet';
import { createBlankWorkbook, createDefaultWorkbook } from './data/sampleWorkbooks';
import { CanvasGrid } from './components/grid/CanvasGrid';
import { DOMOverlay } from './components/grid/DOMOverlay';
import { FormulaBar } from './components/grid/FormulaBar';
import { SheetTabs } from './components/grid/SheetTabs';
import { StatusBar } from './components/grid/StatusBar';
import { Ribbon } from './components/ribbon/Ribbon';
import { ChartsOverlay } from './components/features/ChartsOverlay';
import { PivotPanel } from './components/features/PivotPanel';
import { FindReplaceModal } from './components/features/FindReplaceModal';
import { ConditionalFormatModal } from './components/features/ConditionalFormatModal';
import { DataValidationModal } from './components/features/DataValidationModal';
import { SmartAssistPanel } from './components/features/SmartAssistPanel';
import { PrintPreviewModal } from './components/features/PrintPreviewModal';
import { FilterDropdownModal } from './components/features/FilterDropdownModal';
import { TextToColumnsModal } from './components/features/TextToColumnsModal';
import { RemoveDuplicatesModal } from './components/features/RemoveDuplicatesModal';
import { FormatCellsModal } from './components/features/FormatCellsModal';
import { DimensionModal } from './components/features/DimensionModal';
import { HyperlinkModal } from './components/features/HyperlinkModal';
import { CommentModal } from './components/features/CommentModal';
import { DependencyGraph } from './formula/dependencyGraph';
import { cellKey, cellAddressToString, isCellInRange } from './utils/coordinate';
import { FileIO } from './utils/fileIo';
import { formatCellValue } from './utils/formatter';

export const App: React.FC = () => {
  // Workbook counter for pristine new books
  const newWorkbookCount = useRef(1);

  // 1. Core Spreadsheet State (Defaults to clean pristine Book1)
  const [workbook, setWorkbook] = useState<Workbook>(() => {
    const saved = localStorage.getItem('sheetforge_recovery_autosave');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.sheets && parsed.sheets.length > 0) return parsed;
      } catch {}
    }
    return createBlankWorkbook('Book1');
  });

  const [activeSheetId, setActiveSheetId] = useState<string>(() => workbook.activeSheetId || workbook.sheets[0].id);
  const activeSheet = workbook.sheets.find((s) => s.id === activeSheetId) || workbook.sheets[0];

  // Selection State
  const [selection, setSelection] = useState<SelectionState>({
    activeCell: { row: 0, col: 0 },
    selectionRange: { startRow: 0, startCol: 0, endRow: 0, endCol: 0 },
    isSelecting: false,
    selectedRanges: [],
  });

  // Cell Editing
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState('');
  const [formulaBarValue, setFormulaBarValue] = useState('');

  // Format Painter State
  const [formatPainterSource, setFormatPainterSource] = useState<CellFormat | null>(null);

  // Filter State
  const [isFilterActive, setIsFilterActive] = useState(false);
  const [activeFilterCol, setActiveFilterCol] = useState<{ col: number; position: { x: number; y: number } } | null>(null);

  // View Options State
  const [showGridlines, setShowGridlines] = useState(true);
  const [showFormulaBar, setShowFormulaBar] = useState(true);
  const [showHeadings, setShowHeadings] = useState(true);

  // Viewport & Zoom
  const [scrollLeft, setScrollLeft] = useState(0);
  const [scrollTop, setScrollTop] = useState(0);
  const [zoom, setZoom] = useState(100);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [isCompactRibbon, setIsCompactRibbon] = useState(false);
  const [currentRibbonTab, setCurrentRibbonTab] = useState('Home');

  // Save Status Message Indicator
  const [saveMessage, setSaveMessage] = useState<string>('');

  // Container dimensions
  const gridContainerRef = useRef<HTMLDivElement | null>(null);
  const [containerSize, setContainerSize] = useState({ width: 1200, height: 700 });

  // Undo / Redo History Stack
  const undoStack = useRef<string[]>([]);
  const redoStack = useRef<string[]>([]);

  // Dependency graph
  const depGraph = useRef(new DependencyGraph());

  // Modals & Panels
  const [isFindReplaceOpen, setIsFindReplaceOpen] = useState(false);
  const [isPivotPanelOpen, setIsPivotPanelOpen] = useState(false);
  const [isConditionalFormatOpen, setIsConditionalFormatOpen] = useState(false);
  const [isDataValidationOpen, setIsDataValidationOpen] = useState(false);
  const [isSmartAssistOpen, setIsSmartAssistOpen] = useState(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [isTextToColumnsOpen, setIsTextToColumnsOpen] = useState(false);
  const [isRemoveDuplicatesOpen, setIsRemoveDuplicatesOpen] = useState(false);
  const [isFormatCellsOpen, setIsFormatCellsOpen] = useState(false);
  const [isHyperlinkOpen, setIsHyperlinkOpen] = useState(false);
  const [isCommentOpen, setIsCommentOpen] = useState(false);
  const [dimensionModal, setDimensionModal] = useState<{ type: 'col' | 'row'; index: number; initialValue: number } | null>(null);
  const [hoveredComment, setHoveredComment] = useState<{ row: number; col: number; text: string; author?: string; rect: { x: number; y: number } } | null>(null);
  const [headerContextMenu, setHeaderContextMenu] = useState<{ type: 'col' | 'row'; index: number; position: { x: number; y: number } } | null>(null);

  // Measure container dimensions
  useEffect(() => {
    const updateSize = () => {
      if (gridContainerRef.current) {
        setContainerSize({
          width: gridContainerRef.current.clientWidth,
          height: gridContainerRef.current.clientHeight,
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Sync theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Initial Workbook Calculation
  useEffect(() => {
    depGraph.current.recalculateWorkbook(workbook);
    setWorkbook({ ...workbook });
  }, []);

  // Check CLI arguments on Tauri startup (e.g. double clicking a .xlsx file in Windows)
  useEffect(() => {
    const checkCliFile = async () => {
      const tauri = (window as any).__TAURI_INTERNALS__;
      if (tauri) {
        try {
          const { invoke } = await import('@tauri-apps/api/core');
          const cliPath = await invoke<string | null>('get_cli_open_file');
          if (cliPath) {
            const wb = await FileIO.readWorkbookFromDisk(cliPath);
            setWorkbook(wb);
            setActiveSheetId(wb.activeSheetId || wb.sheets[0]?.id || 'sheet-1');
            depGraph.current.recalculateWorkbook(wb);
            document.title = `${wb.name}.xlsx — SheetForge`;
            setSaveMessage(`Opened ${wb.name}.xlsx`);
            setTimeout(() => setSaveMessage(''), 4000);
          }
        } catch {}
      }
    };
    checkCliFile();
  }, []);

  // Autosave timer (every 60s)
  useEffect(() => {
    const timer = setInterval(() => {
      localStorage.setItem('sheetforge_recovery_autosave', JSON.stringify(workbook));
    }, 60000);
    return () => clearInterval(timer);
  }, [workbook]);

  // Handle Clean New Blank Workbook
  const handleNewWorkbook = useCallback(() => {
    newWorkbookCount.current++;
    const newWb = createBlankWorkbook(`Book${newWorkbookCount.current}`);
    setWorkbook(newWb);
    setActiveSheetId(newWb.sheets[0].id);
    setSelection({
      activeCell: { row: 0, col: 0 },
      selectionRange: { startRow: 0, startCol: 0, endRow: 0, endCol: 0 },
      isSelecting: false,
      selectedRanges: [],
    });
    setScrollLeft(0);
    setScrollTop(0);
    undoStack.current = [];
    redoStack.current = [];
    localStorage.removeItem('sheetforge_recovery_autosave');
    depGraph.current.recalculateWorkbook(newWb);
    document.title = `${newWb.name} — SheetForge`;
    setSaveMessage('');
  }, []);

  // Handle Open Sample Financial Template
  const handleOpenSampleTemplate = useCallback(() => {
    const sampleWb = createDefaultWorkbook();
    setWorkbook(sampleWb);
    setActiveSheetId(sampleWb.sheets[0].id);
    setSelection({
      activeCell: { row: 0, col: 0 },
      selectionRange: { startRow: 0, startCol: 0, endRow: 0, endCol: 0 },
      isSelecting: false,
      selectedRanges: [],
    });
    setScrollLeft(0);
    setScrollTop(0);
    undoStack.current = [];
    redoStack.current = [];
    localStorage.removeItem('sheetforge_recovery_autosave');
    depGraph.current.recalculateWorkbook(sampleWb);
    document.title = `${sampleWb.name} — SheetForge`;
    setSaveMessage('');
  }, []);

  // True In-Place File Save Handler (Ctrl+S / Ribbon Save)
  const handleSave = useCallback(async () => {
    if (workbook.filePath) {
      // In-place save directly to the existing file path (no new file, no duplicates!)
      try {
        await FileIO.saveWorkbookToDisk(workbook, workbook.filePath);
        setWorkbook((prev) => ({ ...prev, isDirty: false }));
        setSaveMessage(`Saved to ${workbook.name}.xlsx`);
        setTimeout(() => setSaveMessage(''), 4000);
      } catch (err: any) {
        alert(`Save failed: ${err?.message || err}`);
      }
    } else {
      // Unsaved brand new file: prompt native Windows Save File Dialog once
      try {
        const chosenPath = await FileIO.promptSaveDialog(`${workbook.name}.xlsx`, 'xlsx');
        if (chosenPath) {
          const fileName = chosenPath.split(/[/\\]/).pop()?.replace(/\.[^/.]+$/, '') || workbook.name;
          const updatedWb: Workbook = {
            ...workbook,
            filePath: chosenPath,
            name: fileName,
            isDirty: false,
          };
          await FileIO.saveWorkbookToDisk(updatedWb, chosenPath);
          setWorkbook(updatedWb);
          document.title = `${fileName}.xlsx — SheetForge`;
          setSaveMessage(`Saved to ${fileName}.xlsx`);
          setTimeout(() => setSaveMessage(''), 4000);
        } else if (!(window as any).__TAURI_INTERNALS__) {
          // Browser fallback if outside Tauri
          FileIO.exportXlsx(workbook, `${workbook.name}.xlsx`);
          setWorkbook((prev) => ({ ...prev, isDirty: false }));
        }
      } catch (err: any) {
        alert(`Save failed: ${err?.message || err}`);
      }
    }
  }, [workbook]);

  // Save As (prompt to pick a new destination path)
  const handleSaveAs = useCallback(async () => {
    try {
      const chosenPath = await FileIO.promptSaveDialog(`${workbook.name}.xlsx`, 'xlsx');
      if (chosenPath) {
        const fileName = chosenPath.split(/[/\\]/).pop()?.replace(/\.[^/.]+$/, '') || workbook.name;
        const updatedWb: Workbook = {
          ...workbook,
          filePath: chosenPath,
          name: fileName,
          isDirty: false,
        };
        await FileIO.saveWorkbookToDisk(updatedWb, chosenPath);
        setWorkbook(updatedWb);
        document.title = `${fileName}.xlsx — SheetForge`;
        setSaveMessage(`Saved as ${fileName}.xlsx`);
        setTimeout(() => setSaveMessage(''), 4000);
      } else if (!(window as any).__TAURI_INTERNALS__) {
        FileIO.exportXlsx(workbook, `${workbook.name}_copy.xlsx`);
      }
    } catch (err: any) {
      alert(`Save As failed: ${err?.message || err}`);
    }
  }, [workbook]);

  // Clean File Open Handler
  const loadWorkbookFromFile = useCallback(async (file: File) => {
    try {
      let wb: Workbook;
      if (file.name.endsWith('.sheetforge')) {
        wb = await FileIO.importSheetForge(file);
      } else if (file.name.endsWith('.csv') || file.name.endsWith('.tsv')) {
        const ws = await FileIO.importCsv(file);
        wb = {
          name: file.name.replace(/\.[^/.]+$/, ''),
          activeSheetId: ws.id,
          sheets: [ws],
          namedRanges: {},
          calculationMode: 'Automatic',
          isDirty: false,
        };
      } else {
        wb = await FileIO.importXlsx(file);
      }

      // Preserve native file path if available
      if ((file as any).path) {
        wb.filePath = (file as any).path;
      }

      setWorkbook(wb);
      const firstSheetId = wb.activeSheetId || wb.sheets[0]?.id || 'sheet-1';
      setActiveSheetId(firstSheetId);
      setSelection({
        activeCell: { row: 0, col: 0 },
        selectionRange: { startRow: 0, startCol: 0, endRow: 0, endCol: 0 },
        isSelecting: false,
        selectedRanges: [],
      });
      setScrollLeft(0);
      setScrollTop(0);
      undoStack.current = [];
      redoStack.current = [];
      localStorage.removeItem('sheetforge_recovery_autosave');
      depGraph.current.recalculateWorkbook(wb);
      document.title = `${file.name} — SheetForge`;
      setSaveMessage(`Opened ${file.name}`);
      setTimeout(() => setSaveMessage(''), 4000);
    } catch (err: any) {
      alert(`Could not open spreadsheet: ${err?.message || err}`);
    }
  }, []);

  // Native Open Dialog Handler
  const handleOpen = useCallback(async () => {
    const tauri = (window as any).__TAURI_INTERNALS__;
    if (tauri) {
      const chosenPath = await FileIO.promptOpenDialog();
      if (chosenPath) {
        try {
          const wb = await FileIO.readWorkbookFromDisk(chosenPath);
          setWorkbook(wb);
          const firstSheetId = wb.activeSheetId || wb.sheets[0]?.id || 'sheet-1';
          setActiveSheetId(firstSheetId);
          setSelection({
            activeCell: { row: 0, col: 0 },
            selectionRange: { startRow: 0, startCol: 0, endRow: 0, endCol: 0 },
            isSelecting: false,
            selectedRanges: [],
          });
          setScrollLeft(0);
          setScrollTop(0);
          undoStack.current = [];
          redoStack.current = [];
          localStorage.removeItem('sheetforge_recovery_autosave');
          depGraph.current.recalculateWorkbook(wb);
          document.title = `${wb.name}.xlsx — SheetForge`;
          setSaveMessage(`Opened ${wb.name}.xlsx`);
          setTimeout(() => setSaveMessage(''), 4000);
          return;
        } catch (err: any) {
          alert(`Could not open file: ${err?.message || err}`);
        }
      }
    }

    // Fallback: browser file input
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.xlsx,.xls,.csv,.tsv,.sheetforge';
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      if (file) loadWorkbookFromFile(file);
    };
    input.click();
  }, [loadWorkbookFromFile]);

  // Drag and Drop File Loading anywhere on the window
  useEffect(() => {
    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };
    const handleDrop = async (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const file = e.dataTransfer?.files?.[0];
      if (file) {
        await loadWorkbookFromFile(file);
      }
    };
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('drop', handleDrop);
    return () => {
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('drop', handleDrop);
    };
  }, [loadWorkbookFromFile]);

  // Move Sheet Tab Left / Right
  const handleMoveSheet = useCallback(
    (sheetId: string, direction: 'left' | 'right') => {
      const idx = workbook.sheets.findIndex((s) => s.id === sheetId);
      if (idx === -1) return;
      const targetIdx = direction === 'left' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= workbook.sheets.length) return;

      const newSheets = [...workbook.sheets];
      const [moved] = newSheets.splice(idx, 1);
      newSheets.splice(targetIdx, 0, moved);

      setWorkbook({
        ...workbook,
        sheets: newSheets,
      });
    },
    [workbook]
  );

  // Record undo state before mutations
  const pushUndoState = useCallback(() => {
    undoStack.current.push(JSON.stringify(workbook));
    if (undoStack.current.length > 50) undoStack.current.shift();
    redoStack.current = [];
  }, [workbook]);

  const handleUndo = useCallback(() => {
    if (undoStack.current.length === 0) return;
    const prev = undoStack.current.pop()!;
    redoStack.current.push(JSON.stringify(workbook));
    const restored = JSON.parse(prev);
    setWorkbook(restored);
  }, [workbook]);

  const handleRedo = useCallback(() => {
    if (redoStack.current.length === 0) return;
    const next = redoStack.current.pop()!;
    undoStack.current.push(JSON.stringify(workbook));
    const restored = JSON.parse(next);
    setWorkbook(restored);
  }, [workbook]);

  // Sync active cell with formula bar
  useEffect(() => {
    const activeKey = cellKey(selection.activeCell.row, selection.activeCell.col);
    const cell = activeSheet.cells[activeKey];
    const val = cell ? cell.formula || cell.displayValue || String(cell.value ?? '') : '';
    setFormulaBarValue(val);
    setEditValue(val);
  }, [selection.activeCell, activeSheet]);

  // Commit Cell Edit
  const commitCellEdit = useCallback(
    (newVal: string, moveDown = false) => {
      pushUndoState();
      const { row, col } = selection.activeCell;
      const key = cellKey(row, col);
      const isFormula = newVal.startsWith('=');

      const numVal = Number(newVal);
      const parsedVal = !isFormula && !isNaN(numVal) && newVal.trim() !== '' ? numVal : newVal;

      const updatedCells = { ...activeSheet.cells };
      const currentCell = updatedCells[key] || { value: null, displayValue: '' };

      updatedCells[key] = {
        ...currentCell,
        value: isFormula ? 0 : parsedVal,
        formula: isFormula ? newVal : undefined,
        displayValue: isFormula ? '...' : formatCellValue(parsedVal, currentCell.format?.numberFormat, currentCell.format?.customFormatString),
      };

      const updatedSheet = { ...activeSheet, cells: updatedCells };
      const updatedWorkbook = {
        ...workbook,
        sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? updatedSheet : s)),
        isDirty: true,
      };

      depGraph.current.registerCellFormula(activeSheet.id, row, col, isFormula ? newVal : '', updatedWorkbook);
      depGraph.current.recalculateWorkbook(updatedWorkbook, { sheetId: activeSheet.id, row, col });

      setWorkbook(updatedWorkbook);
      setIsEditing(false);

      if (moveDown) {
        setSelection((prev) => ({
          ...prev,
          activeCell: { row: row + 1, col },
          selectionRange: { startRow: row + 1, startCol: col, endRow: row + 1, endCol: col },
        }));
      }
    },
    [activeSheet, selection.activeCell, workbook, pushUndoState]
  );

  // Apply Cell Format
  const handleApplyFormat = useCallback(
    (formatUpdate: Partial<CellFormat>) => {
      pushUndoState();
      const { startRow, startCol, endRow, endCol } = selection.selectionRange;
      const updatedCells = { ...activeSheet.cells };

      const minR = Math.min(startRow, endRow);
      const maxR = Math.max(startRow, endRow);
      const minC = Math.min(startCol, endCol);
      const maxC = Math.max(startCol, endCol);

      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          const key = cellKey(r, c);
          const cell = updatedCells[key] || { value: null, displayValue: '' };
          const newFormat = { ...(cell.format || {}), ...formatUpdate };

          updatedCells[key] = {
            ...cell,
            format: newFormat,
            displayValue: formatCellValue(cell.value, newFormat.numberFormat, newFormat.customFormatString),
          };
        }
      }

      setWorkbook({
        ...workbook,
        sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, cells: updatedCells } : s)),
        isDirty: true,
      });
    },
    [activeSheet, selection.selectionRange, workbook, pushUndoState]
  );

  // Apply Cell Borders
  const handleApplyBorders = useCallback(
    (borders: CellBorders | null) => {
      pushUndoState();
      const { startRow, startCol, endRow, endCol } = selection.selectionRange;
      const updatedCells = { ...activeSheet.cells };

      const minR = Math.min(startRow, endRow);
      const maxR = Math.max(startRow, endRow);
      const minC = Math.min(startCol, endCol);
      const maxC = Math.max(startCol, endCol);

      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          const key = cellKey(r, c);
          const cell = updatedCells[key] || { value: null, displayValue: '' };
          updatedCells[key] = {
            ...cell,
            format: {
              ...(cell.format || {}),
              borders: borders || undefined,
            },
          };
        }
      }

      setWorkbook({
        ...workbook,
        sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, cells: updatedCells } : s)),
        isDirty: true,
      });
    },
    [activeSheet, selection.selectionRange, workbook, pushUndoState]
  );

  // Decimal Stepper (.0 -> .00 or .00 -> .0)
  const handleAdjustDecimals = useCallback(
    (delta: number) => {
      handleApplyFormat({ numberFormat: 'Number' });
    },
    [handleApplyFormat]
  );

  // Clear dropdown actions (All, Formats, Contents)
  const handleClear = useCallback(
    (mode: 'all' | 'formats' | 'contents') => {
      pushUndoState();
      const { startRow, startCol, endRow, endCol } = selection.selectionRange;
      const minR = Math.min(startRow, endRow);
      const maxR = Math.max(startRow, endRow);
      const minC = Math.min(startCol, endCol);
      const maxC = Math.max(startCol, endCol);

      const updatedCells = { ...activeSheet.cells };

      for (const key of Object.keys(updatedCells)) {
        const [r, c] = key.split(',').map(Number);
        if (r >= minR && r <= maxR && c >= minC && c <= maxC) {
          if (mode === 'all') {
            delete updatedCells[key];
          } else if (mode === 'contents') {
            updatedCells[key] = {
              ...updatedCells[key],
              value: null,
              formula: undefined,
              displayValue: '',
            };
          } else if (mode === 'formats') {
            updatedCells[key] = {
              ...updatedCells[key],
              format: undefined,
              displayValue: formatCellValue(updatedCells[key].value),
            };
          }
        }
      }

      setWorkbook({
        ...workbook,
        sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, cells: updatedCells } : s)),
        isDirty: true,
      });
    },
    [activeSheet, selection.selectionRange, workbook, pushUndoState]
  );

  // Row & Column Structural Operations (Insert / Delete)
  const handleInsertRow = useCallback(() => {
    pushUndoState();
    const rIdx = selection.activeCell.row;
    const updatedCells: Record<string, CellData> = {};

    for (const [k, cell] of Object.entries(activeSheet.cells)) {
      const [r, c] = k.split(',').map(Number);
      if (r >= rIdx) {
        updatedCells[cellKey(r + 1, c)] = cell;
      } else {
        updatedCells[k] = cell;
      }
    }
    setWorkbook({
      ...workbook,
      sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, cells: updatedCells } : s)),
      isDirty: true,
    });
  }, [activeSheet, selection.activeCell, workbook, pushUndoState]);

  const handleDeleteRow = useCallback(() => {
    pushUndoState();
    const rIdx = selection.activeCell.row;
    const updatedCells: Record<string, CellData> = {};

    for (const [k, cell] of Object.entries(activeSheet.cells)) {
      const [r, c] = k.split(',').map(Number);
      if (r > rIdx) {
        updatedCells[cellKey(r - 1, c)] = cell;
      } else if (r < rIdx) {
        updatedCells[k] = cell;
      }
    }
    setWorkbook({
      ...workbook,
      sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, cells: updatedCells } : s)),
      isDirty: true,
    });
  }, [activeSheet, selection.activeCell, workbook, pushUndoState]);

  const handleInsertCol = useCallback(() => {
    pushUndoState();
    const cIdx = selection.activeCell.col;
    const updatedCells: Record<string, CellData> = {};

    for (const [k, cell] of Object.entries(activeSheet.cells)) {
      const [r, c] = k.split(',').map(Number);
      if (c >= cIdx) {
        updatedCells[cellKey(r, c + 1)] = cell;
      } else {
        updatedCells[k] = cell;
      }
    }
    setWorkbook({
      ...workbook,
      sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, cells: updatedCells } : s)),
      isDirty: true,
    });
  }, [activeSheet, selection.activeCell, workbook, pushUndoState]);

  const handleDeleteCol = useCallback(() => {
    pushUndoState();
    const cIdx = selection.activeCell.col;
    const updatedCells: Record<string, CellData> = {};

    for (const [k, cell] of Object.entries(activeSheet.cells)) {
      const [r, c] = k.split(',').map(Number);
      if (c > cIdx) {
        updatedCells[cellKey(r, c - 1)] = cell;
      } else if (c < cIdx) {
        updatedCells[k] = cell;
      }
    }
    setWorkbook({
      ...workbook,
      sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, cells: updatedCells } : s)),
      isDirty: true,
    });
  }, [activeSheet, selection.activeCell, workbook, pushUndoState]);

  // Hide & Unhide Rows / Cols
  const handleHideColumn = useCallback((colIdx: number) => {
    setWorkbook({
      ...workbook,
      sheets: workbook.sheets.map((s) =>
        s.id === activeSheet.id ? { ...activeSheet, hiddenCols: [...new Set([...activeSheet.hiddenCols, colIdx])] } : s
      ),
    });
  }, [activeSheet, workbook]);

  const handleUnhideColumns = useCallback(() => {
    setWorkbook({
      ...workbook,
      sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, hiddenCols: [] } : s)),
    });
  }, [activeSheet, workbook]);

  const handleHideRow = useCallback((rowIdx: number) => {
    setWorkbook({
      ...workbook,
      sheets: workbook.sheets.map((s) =>
        s.id === activeSheet.id ? { ...activeSheet, hiddenRows: [...new Set([...activeSheet.hiddenRows, rowIdx])] } : s
      ),
    });
  }, [activeSheet, workbook]);

  const handleUnhideRows = useCallback(() => {
    setWorkbook({
      ...workbook,
      sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, hiddenRows: [] } : s)),
    });
  }, [activeSheet, workbook]);

  // AutoFit Column Width (double clicking header divider)
  const handleAutoFitColumn = useCallback(
    (col: number) => {
      let maxLen = 4;
      for (const [key, cell] of Object.entries(activeSheet.cells)) {
        const [, c] = key.split(',').map(Number);
        if (c === col && cell.displayValue) {
          maxLen = Math.max(maxLen, cell.displayValue.length);
        }
      }
      const calculatedWidth = Math.min(300, Math.max(60, maxLen * 9 + 20));
      setWorkbook({
        ...workbook,
        sheets: workbook.sheets.map((s) =>
          s.id === activeSheet.id ? { ...activeSheet, colWidths: { ...activeSheet.colWidths, [col]: calculatedWidth } } : s
        ),
      });
    },
    [activeSheet, workbook]
  );

  // Copy to System Clipboard (TSV)
  const handleCopy = useCallback(() => {
    const { startRow, startCol, endRow, endCol } = selection.selectionRange;
    const minR = Math.min(startRow, endRow);
    const maxR = Math.max(startRow, endRow);
    const minC = Math.min(startCol, endCol);
    const maxC = Math.max(startCol, endCol);

    const tsvLines: string[] = [];
    for (let r = minR; r <= maxR; r++) {
      const line: string[] = [];
      for (let c = minC; c <= maxC; c++) {
        const cell = activeSheet.cells[cellKey(r, c)];
        line.push(cell ? (cell.formula || cell.displayValue || String(cell.value ?? '')) : '');
      }
      tsvLines.push(line.join('\t'));
    }
    navigator.clipboard.writeText(tsvLines.join('\r\n'));
  }, [activeSheet, selection.selectionRange]);

  // Cut
  const handleCut = useCallback(() => {
    handleCopy();
    handleClear('contents');
  }, [handleCopy, handleClear]);

  // Paste from System Clipboard (TSV)
  const handlePaste = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) return;
      pushUndoState();

      const rows = text.split(/\r?\n/);
      const updatedCells = { ...activeSheet.cells };
      const startR = selection.activeCell.row;
      const startC = selection.activeCell.col;

      let maxPastedR = startR;
      let maxPastedC = startC;

      for (let rIdx = 0; rIdx < rows.length; rIdx++) {
        if (rows[rIdx].trim() === '' && rIdx === rows.length - 1) continue;
        const cols = rows[rIdx].split('\t');
        for (let cIdx = 0; cIdx < cols.length; cIdx++) {
          const val = cols[cIdx];
          const targetR = startR + rIdx;
          const targetC = startC + cIdx;
          if (targetR > maxPastedR) maxPastedR = targetR;
          if (targetC > maxPastedC) maxPastedC = targetC;

          const isFormula = val.startsWith('=');
          const num = Number(val);
          const parsed = !isFormula && !isNaN(num) && val.trim() !== '' ? num : val;

          updatedCells[cellKey(targetR, targetC)] = {
            value: isFormula ? 0 : parsed,
            formula: isFormula ? val : undefined,
            displayValue: formatCellValue(parsed),
          };
        }
      }

      setSelection((prev) => ({
        ...prev,
        selectionRange: { startRow: startR, startCol: startC, endRow: maxPastedR, endCol: maxPastedC },
      }));

      const updatedWb = {
        ...workbook,
        sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, cells: updatedCells } : s)),
        isDirty: true,
      };
      depGraph.current.recalculateWorkbook(updatedWb);
      setWorkbook(updatedWb);
    } catch {}
  }, [activeSheet, selection.activeCell, workbook, pushUndoState]);

  // Auto-Fill range logic
  const handleAutofillDragEnd = useCallback(
    (targetRange: CellRange) => {
      pushUndoState();
      const src = selection.selectionRange;
      const updatedCells = { ...activeSheet.cells };

      for (let r = targetRange.startRow; r <= targetRange.endRow; r++) {
        for (let c = targetRange.startCol; c <= targetRange.endCol; c++) {
          if (!isCellInRange(r, c, src)) {
            const srcR = src.startRow + ((r - targetRange.startRow) % (src.endRow - src.startRow + 1));
            const srcC = src.startCol + ((c - targetRange.startCol) % (src.endCol - src.startCol + 1));
            const srcCell = updatedCells[cellKey(srcR, srcC)];

            if (srcCell) {
              updatedCells[cellKey(r, c)] = { ...srcCell };
            }
          }
        }
      }

      setWorkbook({
        ...workbook,
        sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, cells: updatedCells } : s)),
        isDirty: true,
      });
    },
    [activeSheet, selection.selectionRange, workbook, pushUndoState]
  );

  // Sorting
  const handleSort = useCallback(
    (direction: 'asc' | 'desc') => {
      pushUndoState();
      const { startRow, startCol, endRow, endCol } = selection.selectionRange;
      const minR = Math.min(startRow, endRow);
      const maxR = Math.max(startRow, endRow);
      const minC = Math.min(startCol, endCol);
      const maxC = Math.max(startCol, endCol);

      const rowList: { rowIdx: number; keyVal: any; cells: Record<number, any> }[] = [];
      for (let r = minR; r <= maxR; r++) {
        const rowCells: Record<number, any> = {};
        for (let c = minC; c <= maxC; c++) {
          rowCells[c] = activeSheet.cells[cellKey(r, c)];
        }
        rowList.push({
          rowIdx: r,
          keyVal: activeSheet.cells[cellKey(r, minC)]?.value,
          cells: rowCells,
        });
      }

      rowList.sort((a, b) => {
        const valA = a.keyVal ?? '';
        const valB = b.keyVal ?? '';
        if (typeof valA === 'number' && typeof valB === 'number') {
          return direction === 'asc' ? valA - valB : valB - valA;
        }
        const cmp = String(valA).localeCompare(String(valB));
        return direction === 'asc' ? cmp : -cmp;
      });

      const updatedCells = { ...activeSheet.cells };
      rowList.forEach((sortedRow, idx) => {
        const targetR = minR + idx;
        for (let c = minC; c <= maxC; c++) {
          if (sortedRow.cells[c]) {
            updatedCells[cellKey(targetR, c)] = sortedRow.cells[c];
          } else {
            delete updatedCells[cellKey(targetR, c)];
          }
        }
      });

      setWorkbook({
        ...workbook,
        sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, cells: updatedCells } : s)),
        isDirty: true,
      });
    },
    [activeSheet, selection.selectionRange, workbook, pushUndoState]
  );

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditing) return;

      // Ctrl + 1 (Format Cells Dialog)
      if (e.ctrlKey && e.key === '1') {
        e.preventDefault();
        setIsFormatCellsOpen(true);
        return;
      }

      // Ctrl + K (Hyperlink Dialog)
      if (e.ctrlKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsHyperlinkOpen(true);
        return;
      }

      // Ctrl + A (Select All)
      if (e.ctrlKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        let maxR = 0;
        let maxC = 0;
        for (const key of Object.keys(activeSheet.cells)) {
          const [r, c] = key.split(',').map(Number);
          if (r > maxR) maxR = r;
          if (c > maxC) maxC = c;
        }
        setSelection({
          activeCell: selection.activeCell,
          selectionRange: {
            startRow: 0,
            startCol: 0,
            endRow: Math.max(maxR, 25),
            endCol: Math.max(maxC, 10),
          },
          isSelecting: false,
          selectedRanges: [],
          isHeaderSelected: 'all',
        });
        return;
      }

      // Ctrl + C (Copy TSV)
      if (e.ctrlKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        handleCopy();
        return;
      }

      // Ctrl + X (Cut)
      if (e.ctrlKey && e.key.toLowerCase() === 'x') {
        e.preventDefault();
        handleCut();
        return;
      }

      // Ctrl + V (Paste TSV)
      if (e.ctrlKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        handlePaste();
        return;
      }

      // Ctrl + Z (Undo)
      if (e.ctrlKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
        return;
      }
      // Ctrl + Y (Redo)
      if (e.ctrlKey && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      // Ctrl + S (Save - In-Place Atomic Overwrite)
      if (e.ctrlKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
        return;
      }
      // Ctrl + O (Open - Native Windows Dialog)
      if (e.ctrlKey && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        handleOpen();
        return;
      }
      // Ctrl + N (New Blank Workbook)
      if (e.ctrlKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        handleNewWorkbook();
        return;
      }
      // Ctrl + F (Find)
      if (e.ctrlKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setIsFindReplaceOpen(true);
        return;
      }
      // Ctrl + P (Print Preview)
      if (e.ctrlKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setIsPrintPreviewOpen(true);
        return;
      }
      // Ctrl + B (Bold)
      if (e.ctrlKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        const activeKey = cellKey(selection.activeCell.row, selection.activeCell.col);
        const cell = activeSheet.cells[activeKey];
        handleApplyFormat({ bold: !cell?.format?.bold });
        return;
      }
      // Ctrl + I (Italic)
      if (e.ctrlKey && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        const activeKey = cellKey(selection.activeCell.row, selection.activeCell.col);
        const cell = activeSheet.cells[activeKey];
        handleApplyFormat({ italic: !cell?.format?.italic });
        return;
      }
      // Ctrl + U (Underline)
      if (e.ctrlKey && e.key.toLowerCase() === 'u') {
        e.preventDefault();
        const activeKey = cellKey(selection.activeCell.row, selection.activeCell.col);
        const cell = activeSheet.cells[activeKey];
        handleApplyFormat({ underline: !cell?.format?.underline });
        return;
      }
      // F2 (Enter Edit Mode)
      if (e.key === 'F2') {
        e.preventDefault();
        setIsEditing(true);
        return;
      }

      // Delete / Backspace (Sparse Deletion)
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleClear('contents');
        return;
      }

      // Home & Ctrl+Home
      if (e.key === 'Home') {
        e.preventDefault();
        const targetR = e.ctrlKey ? 0 : selection.activeCell.row;
        setSelection({
          activeCell: { row: targetR, col: 0 },
          selectionRange: { startRow: targetR, startCol: 0, endRow: targetR, endCol: 0 },
          isSelecting: false,
          selectedRanges: [],
        });
        return;
      }

      // Navigation (Arrows, Tab, Enter)
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter'].includes(e.key)) {
        e.preventDefault();
        let dr = 0;
        let dc = 0;

        if (e.key === 'ArrowUp') dr = -1;
        if (e.key === 'ArrowDown') dr = 1;
        if (e.key === 'ArrowLeft') dc = -1;
        if (e.key === 'ArrowRight') dc = 1;
        if (e.key === 'Tab') dc = e.shiftKey ? -1 : 1;
        if (e.key === 'Enter') dr = e.shiftKey ? -1 : 1;

        const newR = Math.max(0, selection.activeCell.row + dr);
        const newC = Math.max(0, selection.activeCell.col + dc);

        if (e.shiftKey && !['Tab', 'Enter'].includes(e.key)) {
          setSelection((prev) => ({
            ...prev,
            selectionRange: { ...prev.selectionRange, endRow: newR, endCol: newC },
          }));
        } else {
          setSelection({
            activeCell: { row: newR, col: newC },
            selectionRange: { startRow: newR, startCol: newC, endRow: newR, endCol: newC },
            isSelecting: false,
            selectedRanges: [],
          });
        }
        return;
      }

      // Typing directly into cell starts edit mode
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        setIsEditing(true);
        setEditValue(e.key);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isEditing, selection, activeSheet, workbook, handleUndo, handleRedo, handleApplyFormat, handleClear, handleCopy, handleCut, handlePaste, loadWorkbookFromFile, handleNewWorkbook, handleSave, handleOpen]);

  // Cell Click Handler (supporting Format Painter & Hyperlink Click)
  const handleCellClick = useCallback(
    (row: number, col: number, e: React.MouseEvent) => {
      const key = cellKey(row, col);
      const cell = activeSheet.cells[key];

      // Handle Hyperlink Click (with Ctrl key or directly)
      if (cell?.hyperlink && (e.ctrlKey || e.metaKey)) {
        const url = cell.hyperlink;
        if (url.startsWith('http://') || url.startsWith('https://')) {
          window.open(url, '_blank');
          return;
        }
      }

      if (formatPainterSource) {
        pushUndoState();
        const updatedCells = { ...activeSheet.cells };
        const curCell = updatedCells[key] || { value: null, displayValue: '' };
        updatedCells[key] = {
          ...curCell,
          format: { ...formatPainterSource },
          displayValue: formatCellValue(curCell.value, formatPainterSource.numberFormat, formatPainterSource.customFormatString),
        };
        setWorkbook({
          ...workbook,
          sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, cells: updatedCells } : s)),
        });
        setFormatPainterSource(null);
        return;
      }

      if (e.detail === 2) {
        setIsEditing(true);
        return;
      }

      setSelection({
        activeCell: { row, col },
        selectionRange: { startRow: row, startCol: col, endRow: row, endCol: col },
        isSelecting: true,
        selectedRanges: [],
      });
    },
    [formatPainterSource, activeSheet, workbook, pushUndoState]
  );

  const activeCellKey = cellKey(selection.activeCell.row, selection.activeCell.col);
  const activeCell = activeSheet.cells[activeCellKey];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100vw', height: '100vh', overflow: 'hidden' }}>
      {/* 1. Ribbon */}
      <Ribbon
        currentTab={currentRibbonTab}
        onTabChange={setCurrentRibbonTab}
        isCompact={isCompactRibbon}
        onToggleCompact={() => setIsCompactRibbon(!isCompactRibbon)}
        theme={theme}
        onToggleTheme={() => setTheme(theme === 'light' ? 'dark' : 'light')}
        onNew={handleNewWorkbook}
        onOpenSampleTemplate={handleOpenSampleTemplate}
        onOpenFormatCells={() => setIsFormatCellsOpen(true)}
        onOpenHyperlink={() => setIsHyperlinkOpen(true)}
        onOpenComment={() => setIsCommentOpen(true)}
        onOpen={handleOpen}
        onSave={handleSave}
        onSaveAs={handleSaveAs}
        onImportCsv={() => {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = '.csv,.tsv';
          input.onchange = (e: any) => {
            const file = e.target.files[0];
            if (file) loadWorkbookFromFile(file);
          };
          input.click();
        }}
        onExportPdf={() => setIsPrintPreviewOpen(true)}
        onPrint={() => setIsPrintPreviewOpen(true)}
        onCopy={handleCopy}
        onCut={handleCut}
        onPaste={handlePaste}
        isFormatPainterActive={Boolean(formatPainterSource)}
        onToggleFormatPainter={() => {
          if (formatPainterSource) {
            setFormatPainterSource(null);
          } else {
            const activeKey = cellKey(selection.activeCell.row, selection.activeCell.col);
            const fmt = activeSheet.cells[activeKey]?.format || {};
            setFormatPainterSource(fmt);
          }
        }}
        activeFormat={activeSheet.cells[cellKey(selection.activeCell.row, selection.activeCell.col)]?.format}
        onApplyFormat={handleApplyFormat}
        onApplyBorders={handleApplyBorders}
        onAdjustDecimals={handleAdjustDecimals}
        onMergeCells={() => {
          pushUndoState();
          const updated = {
            ...activeSheet,
            mergedRanges: [...activeSheet.mergedRanges, selection.selectionRange],
          };
          setWorkbook({
            ...workbook,
            sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? updated : s)),
          });
        }}
        onUnmergeCells={() => {
          pushUndoState();
          const updated = {
            ...activeSheet,
            mergedRanges: activeSheet.mergedRanges.filter(
              (m) =>
                !(
                  m.startRow === selection.selectionRange.startRow &&
                  m.startCol === selection.selectionRange.startCol &&
                  m.endRow === selection.selectionRange.endRow &&
                  m.endCol === selection.selectionRange.endCol
                )
            ),
          };
          setWorkbook({
            ...workbook,
            sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? updated : s)),
          });
        }}
        onClear={handleClear}
        onInsertRow={handleInsertRow}
        onDeleteRow={handleDeleteRow}
        onInsertCol={handleInsertCol}
        onDeleteCol={handleDeleteCol}
        onOpenTextToColumns={() => setIsTextToColumnsOpen(true)}
        onOpenRemoveDuplicates={() => setIsRemoveDuplicatesOpen(true)}
        isFilterActive={isFilterActive}
        showGridlines={showGridlines}
        onToggleGridlines={() => setShowGridlines(!showGridlines)}
        showFormulaBar={showFormulaBar}
        onToggleFormulaBar={() => setShowFormulaBar(!showFormulaBar)}
        showHeadings={showHeadings}
        onToggleHeadings={() => setShowHeadings(!showHeadings)}
        onOpenFindReplace={() => setIsFindReplaceOpen(true)}
        onOpenPivotPanel={() => setIsPivotPanelOpen(true)}
        onOpenChartModal={() => {
          const newChart = {
            id: 'chart-' + Date.now(),
            title: 'SheetForge Visualizer',
            type: 'column' as const,
            dataRange: selection.selectionRange,
            x: 200,
            y: 80,
            width: 440,
            height: 280,
            hasLegend: true,
          };
          const updated = { ...activeSheet, charts: [...activeSheet.charts, newChart] };
          setWorkbook({
            ...workbook,
            sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? updated : s)),
          });
        }}
        onOpenConditionalFormat={() => setIsConditionalFormatOpen(true)}
        onOpenDataValidation={() => setIsDataValidationOpen(true)}
        onOpenSmartAssist={() => setIsSmartAssistOpen(true)}
        onInsertTable={() => {
          pushUndoState();
          const newTable = {
            id: 'tbl-' + Date.now(),
            name: 'Table' + (activeSheet.tables.length + 1),
            range: selection.selectionRange,
            hasHeader: true,
            hasTotalRow: false,
            styleName: 'TableStyleLight1',
          };
          const updated = { ...activeSheet, tables: [...activeSheet.tables, newTable] };
          setWorkbook({
            ...workbook,
            sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? updated : s)),
          });
        }}
        onToggleFilter={() => {
          if (isFilterActive) {
            setIsFilterActive(false);
            setWorkbook({
              ...workbook,
              sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, hiddenRows: [] } : s)),
            });
          } else {
            setIsFilterActive(true);
          }
        }}
        onSort={handleSort}
        onAutoSum={(fn) => {
          const { startRow, startCol, endRow } = selection.selectionRange;
          const formula = `=${fn}(${cellAddressToString({ row: startRow, col: startCol })}:${cellAddressToString({ row: endRow, col: startCol })})`;
          commitCellEdit(formula);
        }}
        onFreezePanes={(type) => {
          let freeze = { rows: 0, cols: 0 };
          if (type === 'topRow') freeze = { rows: 1, cols: 0 };
          else if (type === 'firstCol') freeze = { rows: 0, cols: 1 };
          const updated = { ...activeSheet, freezePanes: freeze };
          setWorkbook({
            ...workbook,
            sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? updated : s)),
          });
        }}
      />

      {/* 2. Formula Bar */}
      {showFormulaBar && (
        <FormulaBar
          activeCell={selection.activeCell}
          formulaValue={formulaBarValue}
          onFormulaChange={(v) => {
            setFormulaBarValue(v);
            setEditValue(v);
          }}
          onFormulaCommit={() => commitCellEdit(formulaBarValue)}
          onFormulaCancel={() => {
            const activeKey = cellKey(selection.activeCell.row, selection.activeCell.col);
            const cell = activeSheet.cells[activeKey];
            setFormulaBarValue(cell?.formula || cell?.displayValue || '');
            setIsEditing(false);
          }}
          onJumpToCell={(addr) => {
            setSelection({
              activeCell: addr,
              selectionRange: { startRow: addr.row, startCol: addr.col, endRow: addr.row, endCol: addr.col },
              isSelecting: false,
              selectedRanges: [],
            });
          }}
          namedRanges={workbook.namedRanges}
        />
      )}

      {/* 3. Main Grid Viewport */}
      <div
        ref={gridContainerRef}
        style={{
          flex: 1,
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: 'var(--bg-app)',
          cursor: formatPainterSource ? 'copy' : 'default',
        }}
      >
        <CanvasGrid
          sheet={activeSheet}
          selection={selection}
          scrollLeft={scrollLeft}
          scrollTop={scrollTop}
          zoom={zoom}
          theme={theme}
          containerWidth={containerSize.width}
          containerHeight={containerSize.height}
          showGridlines={showGridlines}
          showHeadings={showHeadings}
          isFilterActive={isFilterActive}
          onOpenFilter={(col, pos) => setActiveFilterCol({ col, position: pos })}
          onScroll={(x, y) => {
            setScrollLeft(x);
            setScrollTop(y);
          }}
          onCellMouseDown={handleCellClick}
          onCellMouseMove={(r, c) => {
            setSelection((prev) => ({
              ...prev,
              selectionRange: { ...prev.selectionRange, endRow: r, endCol: c },
            }));
          }}
          onCellMouseUp={() => {
            setSelection((prev) => ({ ...prev, isSelecting: false }));
          }}
          onCellHover={(r, c, rect) => {
            if (!rect) {
              setHoveredComment(null);
            } else {
              const k = cellKey(r, c);
              const cell = activeSheet.cells[k];
              if (cell?.comment) {
                setHoveredComment({
                  row: r,
                  col: c,
                  text: typeof cell.comment === 'string' ? cell.comment : (cell.comment as any)?.text || '',
                  author: typeof cell.comment === 'object' && cell.comment ? (cell.comment as any).author || 'Author' : 'Author',
                  rect: { x: rect.x, y: rect.y },
                });
              } else {
                setHoveredComment(null);
              }
            }
          }}
          onHeaderContextMenu={(type, index, pos) => {
            setHeaderContextMenu({ type, index, position: pos });
          }}
          onResizeCol={(col, w) => {
            setWorkbook({
              ...workbook,
              sheets: workbook.sheets.map((s) =>
                s.id === activeSheet.id ? { ...activeSheet, colWidths: { ...activeSheet.colWidths, [col]: w } } : s
              ),
            });
          }}
          onResizeRow={(row, h) => {
            setWorkbook({
              ...workbook,
              sheets: workbook.sheets.map((s) =>
                s.id === activeSheet.id ? { ...activeSheet, rowHeights: { ...activeSheet.rowHeights, [row]: h } } : s
              ),
            });
          }}
          onHeaderMouseDown={(type, index, e) => {
            if (type === 'col') {
              if (e.detail === 2) {
                handleAutoFitColumn(index);
                return;
              }
              setSelection({
                activeCell: { row: 0, col: index },
                selectionRange: { startRow: 0, startCol: index, endRow: 1048575, endCol: index },
                isSelecting: false,
                selectedRanges: [],
              });
            } else if (type === 'row') {
              setSelection({
                activeCell: { row: index, col: 0 },
                selectionRange: { startRow: index, startCol: 0, endRow: index, endCol: 16383 },
                isSelecting: false,
                selectedRanges: [],
              });
            } else {
              let maxR = 0;
              let maxC = 0;
              for (const key of Object.keys(activeSheet.cells)) {
                const [r, c] = key.split(',').map(Number);
                if (r > maxR) maxR = r;
                if (c > maxC) maxC = c;
              }
              setSelection({
                activeCell: { row: 0, col: 0 },
                selectionRange: { startRow: 0, startCol: 0, endRow: Math.max(maxR, 25), endCol: Math.max(maxC, 10) },
                isSelecting: false,
                selectedRanges: [],
                isHeaderSelected: 'all',
              });
            }
          }}
        />

        <DOMOverlay
          sheet={activeSheet}
          selection={selection}
          scrollLeft={scrollLeft}
          scrollTop={scrollTop}
          zoom={zoom}
          containerWidth={containerSize.width}
          containerHeight={containerSize.height}
          isEditing={isEditing}
          editValue={editValue}
          hoveredComment={hoveredComment}
          onEditChange={setEditValue}
          onEditCommit={commitCellEdit}
          onEditCancel={() => setIsEditing(false)}
          onAutofillDragEnd={handleAutofillDragEnd}
          onContextMenuAction={(action) => {
            switch (action) {
              case 'copy':
                handleCopy();
                break;
              case 'cut':
                handleCut();
                break;
              case 'paste':
                handlePaste();
                break;
              case 'clear':
                handleClear('contents');
                break;
              case 'insert-row':
                handleInsertRow();
                break;
              case 'delete-row':
                handleDeleteRow();
                break;
              case 'insert-col':
                handleInsertCol();
                break;
              case 'delete-col':
                handleDeleteCol();
                break;
              case 'merge':
                handleApplyFormat({});
                break;
              case 'comment':
                setIsCommentOpen(true);
                break;
              case 'hyperlink':
                setIsHyperlinkOpen(true);
                break;
              case 'format-cells':
                setIsFormatCellsOpen(true);
                break;
            }
          }}
        />

        <ChartsOverlay
          sheet={activeSheet}
          charts={activeSheet.charts}
          onUpdateChart={(updated) => {
            const charts = activeSheet.charts.map((c) => (c.id === updated.id ? updated : c));
            setWorkbook({
              ...workbook,
              sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, charts } : s)),
            });
          }}
          onDeleteChart={(id) => {
            const charts = activeSheet.charts.filter((c) => c.id !== id);
            setWorkbook({
              ...workbook,
              sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, charts } : s)),
            });
          }}
        />

        {/* AutoFilter Dropdown Modal */}
        {activeFilterCol && (
          <FilterDropdownModal
            sheet={activeSheet}
            colIndex={activeFilterCol.col}
            position={activeFilterCol.position}
            onClose={() => setActiveFilterCol(null)}
            onApplyFilter={(hiddenRows) => {
              setWorkbook({
                ...workbook,
                sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, hiddenRows } : s)),
              });
            }}
            onSortColumn={(dir) => {
              handleSort(dir);
            }}
            onClearFilter={() => {
              setWorkbook({
                ...workbook,
                sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, hiddenRows: [] } : s)),
              });
            }}
          />
        )}

        {/* Header Right-Click Context Menu (Column / Row) */}
        {headerContextMenu && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100vw',
              height: '100vh',
              zIndex: 99999,
            }}
            onClick={() => setHeaderContextMenu(null)}
          >
            <div
              style={{
                position: 'absolute',
                left: `${headerContextMenu.position.x}px`,
                top: `${headerContextMenu.position.y}px`,
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-default)',
                borderRadius: '6px',
                boxShadow: 'var(--shadow-flyout)',
                padding: '4px 0',
                minWidth: '170px',
                fontSize: '12px',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {headerContextMenu.type === 'col' ? (
                <>
                  <button
                    onClick={() => {
                      handleInsertCol();
                      setHeaderContextMenu(null);
                    }}
                    style={{ width: '100%', padding: '6px 14px', textAlign: 'left' }}
                  >
                    Insert Column
                  </button>
                  <button
                    onClick={() => {
                      handleDeleteCol();
                      setHeaderContextMenu(null);
                    }}
                    style={{ width: '100%', padding: '6px 14px', textAlign: 'left', color: '#DC2626' }}
                  >
                    Delete Column
                  </button>
                  <button
                    onClick={() => {
                      handleAutoFitColumn(headerContextMenu.index);
                      setHeaderContextMenu(null);
                    }}
                    style={{ width: '100%', padding: '6px 14px', textAlign: 'left' }}
                  >
                    AutoFit Column Width
                  </button>
                  <button
                    onClick={() => {
                      setDimensionModal({
                        type: 'col',
                        index: headerContextMenu.index,
                        initialValue: activeSheet.colWidths[headerContextMenu.index] || 84,
                      });
                      setHeaderContextMenu(null);
                    }}
                    style={{ width: '100%', padding: '6px 14px', textAlign: 'left' }}
                  >
                    Column Width...
                  </button>
                  <div style={{ height: '1px', background: 'var(--border-subtle)', margin: '4px 0' }} />
                  <button
                    onClick={() => {
                      handleHideColumn(headerContextMenu.index);
                      setHeaderContextMenu(null);
                    }}
                    style={{ width: '100%', padding: '6px 14px', textAlign: 'left' }}
                  >
                    Hide
                  </button>
                  <button
                    onClick={() => {
                      handleUnhideColumns();
                      setHeaderContextMenu(null);
                    }}
                    style={{ width: '100%', padding: '6px 14px', textAlign: 'left' }}
                  >
                    Unhide
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      handleInsertRow();
                      setHeaderContextMenu(null);
                    }}
                    style={{ width: '100%', padding: '6px 14px', textAlign: 'left' }}
                  >
                    Insert Row
                  </button>
                  <button
                    onClick={() => {
                      handleDeleteRow();
                      setHeaderContextMenu(null);
                    }}
                    style={{ width: '100%', padding: '6px 14px', textAlign: 'left', color: '#DC2626' }}
                  >
                    Delete Row
                  </button>
                  <button
                    onClick={() => {
                      setDimensionModal({
                        type: 'row',
                        index: headerContextMenu.index,
                        initialValue: activeSheet.rowHeights[headerContextMenu.index] || 24,
                      });
                      setHeaderContextMenu(null);
                    }}
                    style={{ width: '100%', padding: '6px 14px', textAlign: 'left' }}
                  >
                    Row Height...
                  </button>
                  <div style={{ height: '1px', background: 'var(--border-subtle)', margin: '4px 0' }} />
                  <button
                    onClick={() => {
                      handleHideRow(headerContextMenu.index);
                      setHeaderContextMenu(null);
                    }}
                    style={{ width: '100%', padding: '6px 14px', textAlign: 'left' }}
                  >
                    Hide
                  </button>
                  <button
                    onClick={() => {
                      handleUnhideRows();
                      setHeaderContextMenu(null);
                    }}
                    style={{ width: '100%', padding: '6px 14px', textAlign: 'left' }}
                  >
                    Unhide
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {isPivotPanelOpen && (
          <PivotPanel
            sheet={activeSheet}
            sourceRange={selection.selectionRange}
            onClose={() => setIsPivotPanelOpen(false)}
            onGeneratePivot={(pivotData) => {
              const newSheet = FileIO.createEmptySheet(`Pivot_${Date.now().toString().slice(-4)}`);
              pivotData.headers.forEach((h, c) => {
                newSheet.cells[cellKey(0, c)] = { value: h, displayValue: h, format: { bold: true, backgroundColor: '#E2E8F0' } };
              });
              pivotData.rows.forEach((row, rIdx) => {
                row.forEach((val, c) => {
                  newSheet.cells[cellKey(rIdx + 1, c)] = { value: val, displayValue: String(val) };
                });
              });
              setWorkbook({
                ...workbook,
                sheets: [...workbook.sheets, newSheet],
                activeSheetId: newSheet.id,
              });
              setIsPivotPanelOpen(false);
            }}
          />
        )}

        {isSmartAssistOpen && (
          <SmartAssistPanel
            sheet={activeSheet}
            activeFormula={formulaBarValue}
            onClose={() => setIsSmartAssistOpen(false)}
            onApplyCleanedData={() => {
              pushUndoState();
              const updatedCells = { ...activeSheet.cells };
              for (const [k, cell] of Object.entries(updatedCells)) {
                if (typeof cell.value === 'string') {
                  cell.value = cell.value.trim();
                  cell.displayValue = cell.displayValue.trim();
                }
              }
              setWorkbook({
                ...workbook,
                sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, cells: updatedCells } : s)),
              });
            }}
          />
        )}
      </div>

      {/* 4. Sheet Tabs Bar */}
      <SheetTabs
        sheets={workbook.sheets}
        activeSheetId={activeSheet.id}
        onSelectSheet={setActiveSheetId}
        onAddSheet={() => {
          const newSheet = FileIO.createEmptySheet(`Sheet${workbook.sheets.length + 1}`);
          setWorkbook({
            ...workbook,
            sheets: [...workbook.sheets, newSheet],
            activeSheetId: newSheet.id,
          });
        }}
        onRenameSheet={(sheetId, name) => {
          setWorkbook({
            ...workbook,
            sheets: workbook.sheets.map((s) => (s.id === sheetId ? { ...s, name } : s)),
          });
        }}
        onDeleteSheet={(sheetId) => {
          if (workbook.sheets.length <= 1) return;
          const remaining = workbook.sheets.filter((s) => s.id !== sheetId);
          setWorkbook({
            ...workbook,
            sheets: remaining,
            activeSheetId: remaining[0].id,
          });
        }}
        onDuplicateSheet={(sheetId) => {
          const target = workbook.sheets.find((s) => s.id === sheetId);
          if (!target) return;
          const cloned: Worksheet = {
            ...target,
            id: 'sheet-' + Date.now(),
            name: `${target.name} (Copy)`,
            cells: { ...target.cells },
          };
          setWorkbook({
            ...workbook,
            sheets: [...workbook.sheets, cloned],
            activeSheetId: cloned.id,
          });
        }}
        onChangeTabColor={(sheetId, color) => {
          setWorkbook({
            ...workbook,
            sheets: workbook.sheets.map((s) => (s.id === sheetId ? { ...s, tabColor: color } : s)),
          });
        }}
        onMoveSheet={handleMoveSheet}
      />

      {/* 5. Status Bar */}
      <StatusBar
        sheet={activeSheet}
        selection={selection}
        isEditing={isEditing}
        zoom={zoom}
        onZoomChange={setZoom}
        isDirty={workbook.isDirty}
        saveMessage={saveMessage}
      />

      {/* Modals */}
      {isFormatCellsOpen && (
        <FormatCellsModal
          initialFormat={activeCell?.format}
          onClose={() => setIsFormatCellsOpen(false)}
          onApply={handleApplyFormat}
        />
      )}

      {dimensionModal && (
        <DimensionModal
          type={dimensionModal.type}
          targetIndex={dimensionModal.index}
          initialValue={dimensionModal.initialValue}
          onClose={() => setDimensionModal(null)}
          onApply={(newDim) => {
            if (dimensionModal.type === 'col') {
              setWorkbook({
                ...workbook,
                sheets: workbook.sheets.map((s) =>
                  s.id === activeSheet.id
                    ? { ...activeSheet, colWidths: { ...activeSheet.colWidths, [dimensionModal.index]: newDim } }
                    : s
                ),
              });
            } else {
              setWorkbook({
                ...workbook,
                sheets: workbook.sheets.map((s) =>
                  s.id === activeSheet.id
                    ? { ...activeSheet, rowHeights: { ...activeSheet.rowHeights, [dimensionModal.index]: newDim } }
                    : s
                ),
              });
            }
          }}
        />
      )}

      {isHyperlinkOpen && (
        <HyperlinkModal
          initialText={activeCell?.displayValue || ''}
          initialUrl={typeof activeCell?.hyperlink === 'string' ? activeCell.hyperlink : ''}
          onClose={() => setIsHyperlinkOpen(false)}
          onApply={(text, url) => {
            pushUndoState();
            const updatedCells = { ...activeSheet.cells };
            const current = updatedCells[activeCellKey] || { value: null, displayValue: '' };
            updatedCells[activeCellKey] = {
              ...current,
              value: text,
              displayValue: text,
              hyperlink: url,
            };
            setWorkbook({
              ...workbook,
              sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, cells: updatedCells } : s)),
              isDirty: true,
            });
          }}
          onRemove={() => {
            pushUndoState();
            const updatedCells = { ...activeSheet.cells };
            if (updatedCells[activeCellKey]) {
              delete updatedCells[activeCellKey].hyperlink;
            }
            setWorkbook({
              ...workbook,
              sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, cells: updatedCells } : s)),
              isDirty: true,
            });
          }}
        />
      )}

      {isCommentOpen && (
        <CommentModal
          initialText={
            typeof activeCell?.comment === 'string'
              ? activeCell.comment
              : (activeCell?.comment as any)?.text || ''
          }
          author={
            typeof activeCell?.comment === 'object' && (activeCell?.comment as any)?.author
              ? (activeCell.comment as any).author
              : 'User'
          }
          onClose={() => setIsCommentOpen(false)}
          onSave={(text) => {
            pushUndoState();
            const updatedCells = { ...activeSheet.cells };
            const current = updatedCells[activeCellKey] || { value: null, displayValue: '' };
            if (!text) {
              delete current.comment;
            } else {
              current.comment = {
                id: 'comm-' + Date.now(),
                author: 'User',
                text,
                createdAt: new Date().toLocaleDateString(),
              };
            }
            updatedCells[activeCellKey] = current;
            setWorkbook({
              ...workbook,
              sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, cells: updatedCells } : s)),
              isDirty: true,
            });
          }}
          onDelete={() => {
            pushUndoState();
            const updatedCells = { ...activeSheet.cells };
            if (updatedCells[activeCellKey]) {
              delete updatedCells[activeCellKey].comment;
            }
            setWorkbook({
              ...workbook,
              sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, cells: updatedCells } : s)),
              isDirty: true,
            });
          }}
        />
      )}

      {isFindReplaceOpen && (
        <FindReplaceModal
          sheet={activeSheet}
          onClose={() => setIsFindReplaceOpen(false)}
          onSelectCell={(addr) => {
            setSelection({
              activeCell: addr,
              selectionRange: { startRow: addr.row, startCol: addr.col, endRow: addr.row, endCol: addr.col },
              isSelecting: false,
              selectedRanges: [],
            });
          }}
          onReplaceCell={(addr, newVal) => {
            const key = cellKey(addr.row, addr.col);
            const updated = { ...activeSheet.cells, [key]: { value: newVal, displayValue: newVal } };
            setWorkbook({
              ...workbook,
              sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, cells: updated } : s)),
              isDirty: true,
            });
          }}
        />
      )}

      {isConditionalFormatOpen && (
        <ConditionalFormatModal
          selectionRange={selection.selectionRange}
          onClose={() => setIsConditionalFormatOpen(false)}
          onApplyRule={(rule) => {
            const updated = { ...activeSheet, conditionalFormats: [...activeSheet.conditionalFormats, rule] };
            setWorkbook({
              ...workbook,
              sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? updated : s)),
              isDirty: true,
            });
          }}
        />
      )}

      {isDataValidationOpen && (
        <DataValidationModal
          selectionRange={selection.selectionRange}
          onClose={() => setIsDataValidationOpen(false)}
          onApplyValidation={(rule) => {
            const { startRow, startCol, endRow, endCol } = selection.selectionRange;
            const updatedCells = { ...activeSheet.cells };
            for (let r = startRow; r <= endRow; r++) {
              for (let c = startCol; c <= endCol; c++) {
                const k = cellKey(r, c);
                if (updatedCells[k]) {
                  updatedCells[k].validation = rule;
                }
              }
            }
            setWorkbook({
              ...workbook,
              sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, cells: updatedCells } : s)),
              isDirty: true,
            });
          }}
        />
      )}

      {isTextToColumnsOpen && (
        <TextToColumnsModal
          sheet={activeSheet}
          selectionRange={selection.selectionRange}
          onClose={() => setIsTextToColumnsOpen(false)}
          onApplySplit={(newCells) => {
            pushUndoState();
            const updated = { ...activeSheet.cells, ...newCells };
            setWorkbook({
              ...workbook,
              sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, cells: updated } : s)),
              isDirty: true,
            });
          }}
        />
      )}

      {isRemoveDuplicatesOpen && (
        <RemoveDuplicatesModal
          sheet={activeSheet}
          selectionRange={selection.selectionRange}
          onClose={() => setIsRemoveDuplicatesOpen(false)}
          onApplyRemove={(rowsToDelete, report) => {
            pushUndoState();
            const updatedCells: Record<string, CellData> = {};
            const delSet = new Set(rowsToDelete);

            let shift = 0;
            const maxR = Math.max(...Object.keys(activeSheet.cells).map((k) => Number(k.split(',')[0])), 0);

            for (let r = 0; r <= maxR; r++) {
              if (delSet.has(r)) {
                shift++;
              } else {
                for (let c = 0; c < 100; c++) {
                  const srcKey = cellKey(r, c);
                  if (activeSheet.cells[srcKey]) {
                    updatedCells[cellKey(r - shift, c)] = activeSheet.cells[srcKey];
                  }
                }
              }
            }

            setWorkbook({
              ...workbook,
              sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? { ...activeSheet, cells: updatedCells } : s)),
              isDirty: true,
            });
            alert(report);
          }}
        />
      )}

      {isPrintPreviewOpen && (
        <PrintPreviewModal
          sheet={activeSheet}
          onClose={() => setIsPrintPreviewOpen(false)}
        />
      )}
    </div>
  );
};
export default App;
