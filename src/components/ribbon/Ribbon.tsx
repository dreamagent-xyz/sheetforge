import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Save,
  FolderOpen,
  FilePlus,
  Printer,
  FileDown,
  Scissors,
  Copy,
  Clipboard,
  Paintbrush,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  WrapText,
  Table as TableIcon,
  PieChart as ChartIcon,
  Sigma,
  ArrowUpDown,
  Filter,
  Search,
  ChevronDown,
  Sparkles,
  Sun,
  Moon,
  Maximize2,
  Minimize2,
  Columns,
  Grid,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import { CellFormat, NumberFormatType, CellBorders } from '../../types/spreadsheet';
import { BordersDropdown } from './BordersDropdown';

interface RibbonProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  isCompact: boolean;
  onToggleCompact: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;

  // Actions
  onNew: () => void;
  onOpen: () => void;
  onSave: () => void;
  onSaveAs: () => void;
  onImportCsv: () => void;
  onExportPdf: () => void;
  onPrint: () => void;

  // Clipboard actions
  onCopy?: () => void;
  onCut?: () => void;
  onPaste?: () => void;
  isFormatPainterActive?: boolean;
  onToggleFormatPainter?: () => void;

  // Formatting actions
  activeFormat?: CellFormat;
  onApplyFormat: (format: Partial<CellFormat>) => void;
  onApplyBorders?: (borders: CellBorders | null) => void;
  onAdjustDecimals?: (delta: number) => void;
  onMergeCells: () => void;
  onUnmergeCells?: () => void;
  onClear?: (mode: 'all' | 'formats' | 'contents') => void;

  // Row & Column operations
  onInsertRow?: () => void;
  onDeleteRow?: () => void;
  onInsertCol?: () => void;
  onDeleteCol?: () => void;

  // Data tools
  onOpenTextToColumns?: () => void;
  onOpenRemoveDuplicates?: () => void;
  isFilterActive?: boolean;

  // View toggles
  showGridlines?: boolean;
  onToggleGridlines?: () => void;
  showFormulaBar?: boolean;
  onToggleFormulaBar?: () => void;
  showHeadings?: boolean;
  onToggleHeadings?: () => void;

  // Template & Power Modals
  onOpenSampleTemplate?: () => void;
  onOpenFormatCells?: () => void;
  onOpenHyperlink?: () => void;
  onOpenComment?: () => void;

  // Feature triggers
  onOpenFindReplace: () => void;
  onOpenPivotPanel: () => void;
  onOpenChartModal: () => void;
  onOpenConditionalFormat: () => void;
  onOpenDataValidation: () => void;
  onOpenSmartAssist: () => void;
  onInsertTable: () => void;
  onToggleFilter: () => void;
  onSort: (direction: 'asc' | 'desc') => void;
  onAutoSum: (fnName: string) => void;
  onFreezePanes: (type: 'topRow' | 'firstCol' | 'none') => void;
}

export const Ribbon: React.FC<RibbonProps> = ({
  currentTab,
  onTabChange,
  isCompact,
  onToggleCompact,
  theme,
  onToggleTheme,
  onNew,
  onOpen,
  onSave,
  onSaveAs,
  onImportCsv,
  onExportPdf,
  onPrint,
  onCopy,
  onCut,
  onPaste,
  isFormatPainterActive,
  onToggleFormatPainter,
  activeFormat,
  onApplyFormat,
  onApplyBorders,
  onAdjustDecimals,
  onMergeCells,
  onUnmergeCells,
  onClear,
  onInsertRow,
  onDeleteRow,
  onInsertCol,
  onDeleteCol,
  onOpenTextToColumns,
  onOpenRemoveDuplicates,
  isFilterActive,
  showGridlines = true,
  onToggleGridlines,
  showFormulaBar = true,
  onToggleFormulaBar,
  showHeadings = true,
  onToggleHeadings,
  onOpenSampleTemplate,
  onOpenFormatCells,
  onOpenHyperlink,
  onOpenComment,
  onOpenFindReplace,
  onOpenPivotPanel,
  onOpenChartModal,
  onOpenConditionalFormat,
  onOpenDataValidation,
  onOpenSmartAssist,
  onInsertTable,
  onToggleFilter,
  onSort,
  onAutoSum,
  onFreezePanes,
}) => {
  const [showFileMenu, setShowFileMenu] = useState(false);
  const [showClearMenu, setShowClearMenu] = useState(false);
  const [showMergeMenu, setShowMergeMenu] = useState(false);
  const [showAutoSumMenu, setShowAutoSumMenu] = useState(false);
  const [showFreezeMenu, setShowFreezeMenu] = useState(false);

  const tabs = ['Home', 'Insert', 'Page Layout', 'Formulas', 'Data', 'Review', 'View'];

  const numberFormats: NumberFormatType[] = [
    'General',
    'Number',
    'Currency',
    'Accounting',
    'Percentage',
    'Date',
    'Time',
    'Date+Time',
    'Scientific',
    'Fraction',
    'Text',
  ];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border-default)',
        userSelect: 'none',
        zIndex: 60,
      }}
      onClick={() => {
        setShowClearMenu(false);
        setShowMergeMenu(false);
        setShowAutoSumMenu(false);
        setShowFreezeMenu(false);
      }}
    >
      {/* 1. Title Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '32px',
          padding: '0 10px',
          backgroundColor: '#107C41',
          color: '#FFFFFF',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FileSpreadsheet size={18} />
          <span style={{ fontWeight: 700, fontSize: '13px', letterSpacing: '0.3px' }}>SheetForge</span>
          <span style={{ fontSize: '11px', opacity: 0.85 }}>— Professional Spreadsheet</span>
        </div>

        {/* Quick Access Toolbar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <button
            onClick={onNew}
            style={{ width: '26px', height: '26px', borderRadius: '4px', color: '#FFFFFF' }}
            title="New Workbook (Ctrl+N)"
          >
            <FilePlus size={15} />
          </button>
          <button
            onClick={onOpen}
            style={{ width: '26px', height: '26px', borderRadius: '4px', color: '#FFFFFF' }}
            title="Open Workbook (Ctrl+O)"
          >
            <FolderOpen size={15} />
          </button>
          <button
            onClick={onSave}
            style={{ width: '26px', height: '26px', borderRadius: '4px', color: '#FFFFFF' }}
            title="Save Workbook (Ctrl+S)"
          >
            <Save size={15} />
          </button>
          <div style={{ width: '1px', height: '18px', backgroundColor: 'rgba(255,255,255,0.3)', margin: '0 4px' }} />
          <button
            onClick={onToggleTheme}
            style={{ width: '26px', height: '26px', borderRadius: '4px', color: '#FFFFFF' }}
            title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
          >
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
          </button>
          <button
            onClick={onToggleCompact}
            style={{ width: '26px', height: '26px', borderRadius: '4px', color: '#FFFFFF' }}
            title={isCompact ? 'Expand Ribbon' : 'Compact Ribbon'}
          >
            {isCompact ? <Maximize2 size={14} /> : <Minimize2 size={14} />}
          </button>
        </div>
      </div>

      {/* 2. Ribbon Tabs Navigation */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          height: '28px',
          backgroundColor: 'var(--bg-header)',
          borderBottom: isCompact ? 'none' : '1px solid var(--border-subtle)',
          paddingLeft: '6px',
          gap: '2px',
        }}
      >
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowFileMenu(!showFileMenu);
          }}
          style={{
            height: '24px',
            padding: '0 14px',
            backgroundColor: '#107C41',
            color: '#FFFFFF',
            fontWeight: 600,
            fontSize: '11px',
            borderRadius: '3px',
            marginRight: '6px',
          }}
        >
          File
        </button>

        {tabs.map((tab) => {
          const isActive = currentTab === tab;
          return (
            <button
              key={tab}
              onClick={() => {
                onTabChange(tab);
                setShowFileMenu(false);
              }}
              style={{
                height: '24px',
                padding: '0 12px',
                fontSize: '11px',
                fontWeight: isActive ? 600 : 500,
                color: isActive ? '#107C41' : 'var(--text-primary)',
                borderBottom: isActive ? '2px solid #107C41' : 'none',
                backgroundColor: 'transparent',
              }}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* 3. Ribbon Content Area */}
      {!isCompact && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            height: '66px',
            padding: '2px 10px',
            backgroundColor: 'var(--bg-surface)',
            gap: '12px',
            overflowX: 'auto',
          }}
        >
          {/* HOME TAB */}
          {currentTab === 'Home' && (
            <>
              {/* Clipboard Group */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                <div style={{ display: 'flex', gap: '2px', alignItems: 'center' }}>
                  <button
                    onClick={onPaste}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      padding: '3px 8px',
                      borderRadius: '3px',
                    }}
                    title="Paste (Ctrl+V)"
                  >
                    <Clipboard size={16} color="#107C41" />
                    <span style={{ fontSize: '9px', marginTop: '1px' }}>Paste</span>
                  </button>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <button
                      onClick={onCut}
                      style={{ padding: '2px 5px', borderRadius: '3px' }}
                      title="Cut (Ctrl+X)"
                    >
                      <Scissors size={13} />
                    </button>
                    <button
                      onClick={onCopy}
                      style={{ padding: '2px 5px', borderRadius: '3px' }}
                      title="Copy (Ctrl+C)"
                    >
                      <Copy size={13} />
                    </button>
                    <button
                      onClick={onToggleFormatPainter}
                      style={{
                        padding: '2px 5px',
                        borderRadius: '3px',
                        backgroundColor: isFormatPainterActive ? '#FEF08A' : 'transparent',
                        color: isFormatPainterActive ? '#854D0E' : 'inherit',
                      }}
                      title="Format Painter"
                    >
                      <Paintbrush size={13} />
                    </button>
                  </div>
                </div>
                <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>Clipboard</span>
              </div>

              <div style={{ width: '1px', height: '44px', backgroundColor: 'var(--border-subtle)' }} />

              {/* Font Group */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                  <select
                    value={activeFormat?.fontFamily || 'Segoe UI'}
                    onChange={(e) => onApplyFormat({ fontFamily: e.target.value })}
                    style={{
                      height: '22px',
                      fontSize: '11px',
                      border: '1px solid var(--border-default)',
                      borderRadius: '3px',
                      backgroundColor: 'var(--bg-surface)',
                      width: '110px',
                    }}
                  >
                    <option value="Segoe UI">Segoe UI</option>
                    <option value="Calibri">Calibri</option>
                    <option value="Arial">Arial</option>
                    <option value="Times New Roman">Times New Roman</option>
                    <option value="Cascadia Code">Cascadia Code</option>
                    <option value="Verdana">Verdana</option>
                  </select>

                  <select
                    value={activeFormat?.fontSize || 11}
                    onChange={(e) => onApplyFormat({ fontSize: parseInt(e.target.value, 10) })}
                    style={{
                      height: '22px',
                      fontSize: '11px',
                      border: '1px solid var(--border-default)',
                      borderRadius: '3px',
                      backgroundColor: 'var(--bg-surface)',
                      width: '45px',
                    }}
                  >
                    {[8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36].map((sz) => (
                      <option key={sz} value={sz}>{sz}</option>
                    ))}
                  </select>

                  {/* Increase / Decrease Font Size */}
                  <button
                    onClick={() => onApplyFormat({ fontSize: Math.min(72, (activeFormat?.fontSize || 11) + 1) })}
                    style={{ padding: '2px 5px', fontSize: '11px', fontWeight: 600, border: '1px solid var(--border-default)', borderRadius: '3px' }}
                    title="Increase Font Size"
                  >
                    A↑
                  </button>
                  <button
                    onClick={() => onApplyFormat({ fontSize: Math.max(8, (activeFormat?.fontSize || 11) - 1) })}
                    style={{ padding: '2px 5px', fontSize: '10px', border: '1px solid var(--border-default)', borderRadius: '3px' }}
                    title="Decrease Font Size"
                  >
                    A↓
                  </button>
                </div>

                <div style={{ display: 'flex', gap: '3px', alignItems: 'center' }}>
                  <button
                    onClick={() => onApplyFormat({ bold: !activeFormat?.bold })}
                    style={{
                      padding: '3px 6px',
                      borderRadius: '3px',
                      backgroundColor: activeFormat?.bold ? 'var(--header-selected)' : 'transparent',
                    }}
                    title="Bold (Ctrl+B)"
                  >
                    <Bold size={13} />
                  </button>
                  <button
                    onClick={() => onApplyFormat({ italic: !activeFormat?.italic })}
                    style={{
                      padding: '3px 6px',
                      borderRadius: '3px',
                      backgroundColor: activeFormat?.italic ? 'var(--header-selected)' : 'transparent',
                    }}
                    title="Italic (Ctrl+I)"
                  >
                    <Italic size={13} />
                  </button>
                  <button
                    onClick={() => onApplyFormat({ underline: !activeFormat?.underline })}
                    style={{
                      padding: '3px 6px',
                      borderRadius: '3px',
                      backgroundColor: activeFormat?.underline ? 'var(--header-selected)' : 'transparent',
                    }}
                    title="Underline (Ctrl+U)"
                  >
                    <Underline size={13} />
                  </button>
                  <button
                    onClick={() => onApplyFormat({ strikethrough: !activeFormat?.strikethrough })}
                    style={{
                      padding: '3px 6px',
                      borderRadius: '3px',
                      backgroundColor: activeFormat?.strikethrough ? 'var(--header-selected)' : 'transparent',
                    }}
                    title="Strikethrough"
                  >
                    <Strikethrough size={13} />
                  </button>

                  {/* Borders Dropdown */}
                  {onApplyBorders && <BordersDropdown onApplyBorders={onApplyBorders} />}

                  {/* Fill Color */}
                  <label title="Fill Color" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}>
                    <input
                      type="color"
                      value={activeFormat?.backgroundColor || '#FFFFFF'}
                      onChange={(e) => onApplyFormat({ backgroundColor: e.target.value })}
                      style={{ width: '22px', height: '22px', border: 'none', cursor: 'pointer', background: 'none' }}
                    />
                  </label>

                  {/* Font Color */}
                  <label title="Font Color" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}>
                    <input
                      type="color"
                      value={activeFormat?.color || '#000000'}
                      onChange={(e) => onApplyFormat({ color: e.target.value })}
                      style={{ width: '22px', height: '22px', border: 'none', cursor: 'pointer', background: 'none' }}
                    />
                  </label>
                </div>
              </div>

              <div style={{ width: '1px', height: '44px', backgroundColor: 'var(--border-subtle)' }} />

              {/* Alignment Group */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                <div style={{ display: 'flex', gap: '2px' }}>
                  <button
                    onClick={() => onApplyFormat({ align: 'left' })}
                    style={{
                      padding: '3px 6px',
                      borderRadius: '3px',
                      backgroundColor: activeFormat?.align === 'left' ? 'var(--header-selected)' : 'transparent',
                    }}
                    title="Align Left"
                  >
                    <AlignLeft size={14} />
                  </button>
                  <button
                    onClick={() => onApplyFormat({ align: 'center' })}
                    style={{
                      padding: '3px 6px',
                      borderRadius: '3px',
                      backgroundColor: activeFormat?.align === 'center' ? 'var(--header-selected)' : 'transparent',
                    }}
                    title="Align Center"
                  >
                    <AlignCenter size={14} />
                  </button>
                  <button
                    onClick={() => onApplyFormat({ align: 'right' })}
                    style={{
                      padding: '3px 6px',
                      borderRadius: '3px',
                      backgroundColor: activeFormat?.align === 'right' ? 'var(--header-selected)' : 'transparent',
                    }}
                    title="Align Right"
                  >
                    <AlignRight size={14} />
                  </button>
                  <button
                    onClick={() => onApplyFormat({ wrapText: !activeFormat?.wrapText })}
                    style={{
                      padding: '3px 6px',
                      borderRadius: '3px',
                      backgroundColor: activeFormat?.wrapText ? 'var(--header-selected)' : 'transparent',
                    }}
                    title="Wrap Text"
                  >
                    <WrapText size={14} />
                  </button>
                </div>

                {/* Merge & Center with dropdown */}
                <div style={{ position: 'relative' }}>
                  <div style={{ display: 'flex', border: '1px solid var(--border-default)', borderRadius: '3px' }}>
                    <button
                      onClick={onMergeCells}
                      style={{
                        height: '20px',
                        padding: '0 6px',
                        fontSize: '10px',
                        fontWeight: 600,
                      }}
                    >
                      Merge & Center
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowMergeMenu(!showMergeMenu);
                      }}
                      style={{ padding: '0 3px', borderLeft: '1px solid var(--border-default)' }}
                    >
                      <ChevronDown size={10} />
                    </button>
                  </div>

                  {showMergeMenu && (
                    <div
                      style={{
                        position: 'absolute',
                        top: '24px',
                        left: 0,
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-default)',
                        borderRadius: '4px',
                        boxShadow: 'var(--shadow-flyout)',
                        zIndex: 9999,
                        minWidth: '130px',
                        padding: '4px 0',
                      }}
                    >
                      <button
                        onClick={() => { onMergeCells(); setShowMergeMenu(false); }}
                        style={{ width: '100%', padding: '4px 10px', fontSize: '11px', textAlign: 'left' }}
                      >
                        Merge & Center
                      </button>
                      {onUnmergeCells && (
                        <button
                          onClick={() => { onUnmergeCells(); setShowMergeMenu(false); }}
                          style={{ width: '100%', padding: '4px 10px', fontSize: '11px', textAlign: 'left' }}
                        >
                          Unmerge Cells
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div style={{ width: '1px', height: '44px', backgroundColor: 'var(--border-subtle)' }} />

              {/* Number Format Group */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                <select
                  value={activeFormat?.numberFormat || 'General'}
                  onChange={(e) => onApplyFormat({ numberFormat: e.target.value as NumberFormatType })}
                  style={{
                    height: '22px',
                    fontSize: '11px',
                    border: '1px solid var(--border-default)',
                    borderRadius: '3px',
                    backgroundColor: 'var(--bg-surface)',
                    width: '115px',
                  }}
                >
                  {numberFormats.map((fmt) => (
                    <option key={fmt} value={fmt}>{fmt}</option>
                  ))}
                </select>

                <div style={{ display: 'flex', gap: '3px', alignItems: 'center' }}>
                  <button
                    onClick={() => onApplyFormat({ numberFormat: 'Currency' })}
                    style={{ padding: '2px 6px', border: '1px solid var(--border-default)', borderRadius: '3px', fontWeight: 600 }}
                    title="Accounting Number Format ($)"
                  >
                    $
                  </button>
                  <button
                    onClick={() => onApplyFormat({ numberFormat: 'Percentage' })}
                    style={{ padding: '2px 6px', border: '1px solid var(--border-default)', borderRadius: '3px', fontWeight: 600 }}
                    title="Percent Style (%)"
                  >
                    %
                  </button>
                  <button
                    onClick={() => onApplyFormat({ numberFormat: 'Number' })}
                    style={{ padding: '2px 6px', border: '1px solid var(--border-default)', borderRadius: '3px', fontWeight: 600 }}
                    title="Comma Style (,)"
                  >
                    ,
                  </button>
                  {onAdjustDecimals && (
                    <>
                      <button
                        onClick={() => onAdjustDecimals(1)}
                        style={{ padding: '2px 5px', border: '1px solid var(--border-default)', borderRadius: '3px', fontSize: '10px' }}
                        title="Increase Decimal"
                      >
                        .00→
                      </button>
                      <button
                        onClick={() => onAdjustDecimals(-1)}
                        style={{ padding: '2px 5px', border: '1px solid var(--border-default)', borderRadius: '3px', fontSize: '10px' }}
                        title="Decrease Decimal"
                      >
                        ←.0
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div style={{ width: '1px', height: '44px', backgroundColor: 'var(--border-subtle)' }} />

              {/* Editing & Clear Group */}
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                <button
                  onClick={onOpenConditionalFormat}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    padding: '4px 8px',
                    borderRadius: '4px',
                  }}
                >
                  <Grid size={16} />
                  <span style={{ fontSize: '9px', marginTop: '2px' }}>Conditional</span>
                </button>

                {/* AutoSum dropdown */}
                <div style={{ position: 'relative' }}>
                  <button
                    onClick={() => onAutoSum('SUM')}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      padding: '4px 8px',
                      borderRadius: '4px',
                    }}
                    title="AutoSum (SUM)"
                  >
                    <Sigma size={16} />
                    <span style={{ fontSize: '9px', marginTop: '2px' }}>AutoSum</span>
                  </button>
                </div>

                {/* Sort A-Z & Z-A */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <button
                    onClick={() => onSort('asc')}
                    style={{ padding: '2px 5px', fontSize: '10px', border: '1px solid var(--border-default)', borderRadius: '3px' }}
                    title="Sort A to Z"
                  >
                    A→Z
                  </button>
                  <button
                    onClick={() => onSort('desc')}
                    style={{ padding: '2px 5px', fontSize: '10px', border: '1px solid var(--border-default)', borderRadius: '3px' }}
                    title="Sort Z to A"
                  >
                    Z→A
                  </button>
                </div>

                <button
                  onClick={onToggleFilter}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    padding: '4px 6px',
                    borderRadius: '4px',
                  }}
                  title="AutoFilter"
                >
                  <Filter size={15} />
                  <span style={{ fontSize: '9px', marginTop: '2px' }}>Filter</span>
                </button>

                {/* Clear Menu */}
                {onClear && (
                  <div style={{ position: 'relative' }}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowClearMenu(!showClearMenu);
                      }}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        padding: '4px 6px',
                        borderRadius: '4px',
                      }}
                      title="Clear"
                    >
                      <Trash2 size={15} />
                      <span style={{ fontSize: '9px', marginTop: '2px' }}>Clear</span>
                    </button>

                    {showClearMenu && (
                      <div
                        style={{
                          position: 'absolute',
                          top: '40px',
                          right: 0,
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-default)',
                          borderRadius: '4px',
                          boxShadow: 'var(--shadow-flyout)',
                          zIndex: 9999,
                          minWidth: '130px',
                          padding: '4px 0',
                        }}
                      >
                        <button
                          onClick={() => { onClear('all'); setShowClearMenu(false); }}
                          style={{ width: '100%', padding: '5px 12px', fontSize: '11px', textAlign: 'left' }}
                        >
                          Clear All
                        </button>
                        <button
                          onClick={() => { onClear('formats'); setShowClearMenu(false); }}
                          style={{ width: '100%', padding: '5px 12px', fontSize: '11px', textAlign: 'left' }}
                        >
                          Clear Formats
                        </button>
                        <button
                          onClick={() => { onClear('contents'); setShowClearMenu(false); }}
                          style={{ width: '100%', padding: '5px 12px', fontSize: '11px', textAlign: 'left' }}
                        >
                          Clear Contents (Del)
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Cells Group (Insert & Delete Rows/Cols) */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <button
                    onClick={onInsertRow}
                    style={{ padding: '2px 6px', fontSize: '10px', border: '1px solid var(--border-default)', borderRadius: '3px' }}
                    title="Insert Row Above"
                  >
                    + Row
                  </button>
                  <button
                    onClick={onDeleteRow}
                    style={{ padding: '2px 6px', fontSize: '10px', border: '1px solid var(--border-default)', borderRadius: '3px', color: '#DC2626' }}
                    title="Delete Row"
                  >
                    - Row
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <button
                    onClick={onInsertCol}
                    style={{ padding: '2px 6px', fontSize: '10px', border: '1px solid var(--border-default)', borderRadius: '3px' }}
                    title="Insert Column Left"
                  >
                    + Col
                  </button>
                  <button
                    onClick={onDeleteCol}
                    style={{ padding: '2px 6px', fontSize: '10px', border: '1px solid var(--border-default)', borderRadius: '3px', color: '#DC2626' }}
                    title="Delete Column"
                  >
                    - Col
                  </button>
                </div>

                <div style={{ width: '1px', height: '44px', backgroundColor: 'var(--border-subtle)' }} />

                <button
                  onClick={onOpenFindReplace}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    padding: '4px 6px',
                    borderRadius: '4px',
                  }}
                  title="Find & Select (Ctrl+F)"
                >
                  <Search size={15} />
                  <span style={{ fontSize: '9px', marginTop: '2px' }}>Find</span>
                </button>
              </div>
            </>
          )}

          {/* INSERT TAB */}
          {currentTab === 'Insert' && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button
                onClick={onInsertTable}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '6px 14px',
                  border: '1px solid var(--border-default)',
                  borderRadius: '4px',
                }}
              >
                <TableIcon size={20} color="#107C41" />
                <span style={{ fontSize: '11px', marginTop: '4px' }}>Table</span>
              </button>

              <button
                onClick={onOpenPivotPanel}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '6px 14px',
                  border: '1px solid var(--border-default)',
                  borderRadius: '4px',
                }}
              >
                <Columns size={20} color="#2563EB" />
                <span style={{ fontSize: '11px', marginTop: '4px' }}>PivotTable</span>
              </button>

              <button
                onClick={onOpenChartModal}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '6px 14px',
                  border: '1px solid var(--border-default)',
                  borderRadius: '4px',
                }}
              >
                <ChartIcon size={20} color="#DC2626" />
                <span style={{ fontSize: '11px', marginTop: '4px' }}>Charts (9 Types)</span>
              </button>

              <div style={{ width: '1px', height: '36px', backgroundColor: 'var(--border-subtle)' }} />

              {onOpenHyperlink && (
                <button
                  onClick={onOpenHyperlink}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    padding: '6px 14px',
                    border: '1px solid var(--border-default)',
                    borderRadius: '4px',
                  }}
                  title="Insert Hyperlink (Ctrl+K)"
                >
                  <span style={{ fontSize: '16px' }}>🔗</span>
                  <span style={{ fontSize: '11px', marginTop: '4px' }}>Link</span>
                </button>
              )}

              {onOpenComment && (
                <button
                  onClick={onOpenComment}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    padding: '6px 14px',
                    border: '1px solid var(--border-default)',
                    borderRadius: '4px',
                  }}
                  title="Insert Cell Note / Comment"
                >
                  <span style={{ fontSize: '16px' }}>📝</span>
                  <span style={{ fontSize: '11px', marginTop: '4px' }}>New Note</span>
                </button>
              )}
            </div>
          )}

          {/* PAGE LAYOUT TAB */}
          {currentTab === 'Page Layout' && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button
                onClick={onPrint}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '6px 14px',
                  border: '1px solid var(--border-default)',
                  borderRadius: '4px',
                }}
              >
                <Printer size={18} />
                <span style={{ fontSize: '11px', marginTop: '4px' }}>Print Area</span>
              </button>
              <button
                onClick={onExportPdf}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '6px 14px',
                  border: '1px solid var(--border-default)',
                  borderRadius: '4px',
                }}
              >
                <FileDown size={18} />
                <span style={{ fontSize: '11px', marginTop: '4px' }}>Export PDF</span>
              </button>
            </div>
          )}

          {/* FORMULAS TAB */}
          {currentTab === 'Formulas' && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button
                onClick={() => onAutoSum('SUM')}
                style={{ padding: '6px 12px', border: '1px solid var(--border-default)', borderRadius: '4px', fontSize: '11px' }}
              >
                AutoSum
              </button>
              <button
                onClick={() => onAutoSum('AVERAGE')}
                style={{ padding: '6px 12px', border: '1px solid var(--border-default)', borderRadius: '4px', fontSize: '11px' }}
              >
                Average
              </button>
              <button
                onClick={() => onAutoSum('COUNT')}
                style={{ padding: '6px 12px', border: '1px solid var(--border-default)', borderRadius: '4px', fontSize: '11px' }}
              >
                Count Numbers
              </button>
              <button
                onClick={() => onAutoSum('MAX')}
                style={{ padding: '6px 12px', border: '1px solid var(--border-default)', borderRadius: '4px', fontSize: '11px' }}
              >
                Max
              </button>
              <button
                onClick={() => onAutoSum('MIN')}
                style={{ padding: '6px 12px', border: '1px solid var(--border-default)', borderRadius: '4px', fontSize: '11px' }}
              >
                Min
              </button>
            </div>
          )}

          {/* DATA TAB */}
          {currentTab === 'Data' && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button
                onClick={() => onSort('asc')}
                style={{ padding: '6px 12px', border: '1px solid var(--border-default)', borderRadius: '4px', fontSize: '11px' }}
              >
                Sort A → Z
              </button>
              <button
                onClick={() => onSort('desc')}
                style={{ padding: '6px 12px', border: '1px solid var(--border-default)', borderRadius: '4px', fontSize: '11px' }}
              >
                Sort Z → A
              </button>
              <button
                onClick={onToggleFilter}
                style={{
                  padding: '6px 12px',
                  border: '1px solid var(--border-default)',
                  borderRadius: '4px',
                  fontSize: '11px',
                  backgroundColor: isFilterActive ? '#107C41' : 'transparent',
                  color: isFilterActive ? '#FFFFFF' : 'inherit',
                  fontWeight: isFilterActive ? 600 : 400,
                }}
              >
                AutoFilter {isFilterActive ? '(On)' : ''}
              </button>
              <div style={{ width: '1px', height: '36px', backgroundColor: 'var(--border-subtle)' }} />
              {onOpenTextToColumns && (
                <button
                  onClick={onOpenTextToColumns}
                  style={{ padding: '6px 12px', border: '1px solid var(--border-default)', borderRadius: '4px', fontSize: '11px' }}
                >
                  Text to Columns
                </button>
              )}
              {onOpenRemoveDuplicates && (
                <button
                  onClick={onOpenRemoveDuplicates}
                  style={{ padding: '6px 12px', border: '1px solid var(--border-default)', borderRadius: '4px', fontSize: '11px' }}
                >
                  Remove Duplicates
                </button>
              )}
              <button
                onClick={onOpenDataValidation}
                style={{ padding: '6px 12px', border: '1px solid var(--border-default)', borderRadius: '4px', fontSize: '11px' }}
              >
                Data Validation
              </button>
            </div>
          )}

          {/* REVIEW TAB */}
          {currentTab === 'Review' && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button
                onClick={onOpenSmartAssist}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 14px',
                  backgroundColor: '#107C41',
                  color: '#FFFFFF',
                  borderRadius: '4px',
                  fontWeight: 600,
                  fontSize: '11px',
                }}
              >
                <Sparkles size={16} />
                <span>Smart Assistant & Formula Explainer</span>
              </button>
            </div>
          )}

          {/* VIEW TAB */}
          {currentTab === 'View' && (
            <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
              <div style={{ position: 'relative' }}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowFreezeMenu(!showFreezeMenu);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '6px 12px',
                    border: '1px solid var(--border-default)',
                    borderRadius: '4px',
                    fontSize: '11px',
                  }}
                >
                  <span>Freeze Panes</span>
                  <ChevronDown size={12} />
                </button>

                {showFreezeMenu && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '32px',
                      left: 0,
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-default)',
                      borderRadius: '4px',
                      boxShadow: 'var(--shadow-flyout)',
                      zIndex: 9999,
                      minWidth: '160px',
                      padding: '4px 0',
                    }}
                  >
                    <button
                      onClick={() => { onFreezePanes('topRow'); setShowFreezeMenu(false); }}
                      style={{ width: '100%', padding: '5px 12px', fontSize: '11px', textAlign: 'left' }}
                    >
                      Freeze Top Row
                    </button>
                    <button
                      onClick={() => { onFreezePanes('firstCol'); setShowFreezeMenu(false); }}
                      style={{ width: '100%', padding: '5px 12px', fontSize: '11px', textAlign: 'left' }}
                    >
                      Freeze First Column
                    </button>
                    <button
                      onClick={() => { onFreezePanes('none'); setShowFreezeMenu(false); }}
                      style={{ width: '100%', padding: '5px 12px', fontSize: '11px', textAlign: 'left' }}
                    >
                      Unfreeze Panes
                    </button>
                  </div>
                )}
              </div>

              <div style={{ width: '1px', height: '36px', backgroundColor: 'var(--border-subtle)' }} />

              {/* View Checkbox Toggles (Show group) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={showGridlines}
                    onChange={onToggleGridlines}
                  />
                  <span>Gridlines</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={showFormulaBar}
                    onChange={onToggleFormulaBar}
                  />
                  <span>Formula Bar</span>
                </label>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={showHeadings}
                    onChange={onToggleHeadings}
                  />
                  <span>Headings</span>
                </label>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. File Backstage Dropdown Menu */}
      {showFileMenu && (
        <div
          style={{
            position: 'absolute',
            top: '60px',
            left: '8px',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-default)',
            borderRadius: '6px',
            boxShadow: 'var(--shadow-flyout)',
            padding: '6px 0',
            zIndex: 9999,
            minWidth: '220px',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => { onNew(); setShowFileMenu(false); }}
            style={{ width: '100%', padding: '8px 16px', textAlign: 'left', gap: '8px', display: 'flex', alignItems: 'center', fontWeight: 600 }}
          >
            <FilePlus size={16} /> New Blank Workbook (Ctrl+N)
          </button>
          {onOpenSampleTemplate && (
            <button
              onClick={() => { onOpenSampleTemplate(); setShowFileMenu(false); }}
              style={{ width: '100%', padding: '8px 16px', textAlign: 'left', gap: '8px', display: 'flex', alignItems: 'center', color: '#107C41' }}
            >
              <FileSpreadsheet size={16} /> Open Sample Financial Model
            </button>
          )}
          <button
            onClick={() => { onOpen(); setShowFileMenu(false); }}
            style={{ width: '100%', padding: '8px 16px', textAlign: 'left', gap: '8px', display: 'flex', alignItems: 'center' }}
          >
            <FolderOpen size={16} /> Open (.xlsx, .csv, .sheetforge) (Ctrl+O)
          </button>
          <button
            onClick={() => { onSave(); setShowFileMenu(false); }}
            style={{ width: '100%', padding: '8px 16px', textAlign: 'left', gap: '8px', display: 'flex', alignItems: 'center' }}
          >
            <Save size={16} /> Save Workbook (Ctrl+S)
          </button>
          <button
            onClick={() => { onSaveAs(); setShowFileMenu(false); }}
            style={{ width: '100%', padding: '8px 16px', textAlign: 'left', gap: '8px', display: 'flex', alignItems: 'center' }}
          >
            <Save size={16} /> Save As (.sheetforge)
          </button>
          <div style={{ height: '1px', background: 'var(--border-subtle)', margin: '4px 0' }} />
          <button
            onClick={() => { onImportCsv(); setShowFileMenu(false); }}
            style={{ width: '100%', padding: '8px 16px', textAlign: 'left', gap: '8px', display: 'flex', alignItems: 'center' }}
          >
            <FileSpreadsheet size={16} /> Import CSV / TSV
          </button>
          <button
            onClick={() => { onExportPdf(); setShowFileMenu(false); }}
            style={{ width: '100%', padding: '8px 16px', textAlign: 'left', gap: '8px', display: 'flex', alignItems: 'center' }}
          >
            <FileDown size={16} /> Export to PDF
          </button>
          <button
            onClick={() => { onPrint(); setShowFileMenu(false); }}
            style={{ width: '100%', padding: '8px 16px', textAlign: 'left', gap: '8px', display: 'flex', alignItems: 'center' }}
          >
            <Printer size={16} /> Print Preview (Ctrl+P)
          </button>
        </div>
      )}
    </div>
  );
};
