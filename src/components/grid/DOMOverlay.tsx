import React, { useRef, useEffect, useState } from 'react';
import { Worksheet, SelectionState, CellRange } from '../../types/spreadsheet';
import { cellKey, isCellInRange, stringToCellRange } from '../../utils/coordinate';

interface DOMOverlayProps {
  sheet: Worksheet;
  selection: SelectionState;
  scrollLeft: number;
  scrollTop: number;
  zoom: number;
  containerWidth: number;
  containerHeight: number;
  isEditing: boolean;
  editValue: string;
  onEditChange: (val: string) => void;
  onEditCommit: (val: string, moveToNext?: boolean) => void;
  onEditCancel: () => void;
  onAutofillDragEnd: (targetRange: CellRange) => void;
  onContextMenuAction: (action: string) => void;
  hoveredComment?: { row: number; col: number; text: string; author?: string; rect: { x: number; y: number } } | null;
}

const DEFAULT_ROW_HEIGHT = 24;
const DEFAULT_COL_WIDTH = 84;
const HEADER_ROW_HEIGHT = 26;
const HEADER_COL_WIDTH = 46;

export const DOMOverlay: React.FC<DOMOverlayProps> = ({
  sheet,
  selection,
  scrollLeft,
  scrollTop,
  zoom,
  containerWidth,
  containerHeight,
  isEditing,
  editValue,
  onEditChange,
  onEditCommit,
  onEditCancel,
  onAutofillDragEnd,
  onContextMenuAction,
  hoveredComment,
}) => {
  const editorRef = useRef<HTMLInputElement | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [autofillRange, setAutofillRange] = useState<CellRange | null>(null);
  const isDraggingFill = useRef(false);

  const getColWidth = (col: number) => ((sheet.colWidths[col] || DEFAULT_COL_WIDTH) * zoom) / 100;
  const getRowHeight = (row: number) => ((sheet.rowHeights[row] || DEFAULT_ROW_HEIGHT) * zoom) / 100;

  const headerColWidth = (HEADER_COL_WIDTH * zoom) / 100;
  const headerRowHeight = (HEADER_ROW_HEIGHT * zoom) / 100;

  // Calculate pixel bounds of any cell
  const getCellRect = (row: number, col: number) => {
    let x = headerColWidth;
    for (let c = 0; c < col; c++) {
      if (!sheet.hiddenCols.includes(c)) x += getColWidth(c);
    }
    x -= scrollLeft;

    let y = headerRowHeight;
    for (let r = 0; r < row; r++) {
      if (!sheet.hiddenRows.includes(r)) y += getRowHeight(r);
    }
    y -= scrollTop;

    const w = getColWidth(col);
    const h = getRowHeight(row);

    return { x, y, width: w, height: h };
  };

  // Calculate pixel bounds of a range
  const getRangeRect = (range: CellRange) => {
    const minRow = Math.min(range.startRow, range.endRow);
    const maxRow = Math.max(range.startRow, range.endRow);
    const minCol = Math.min(range.startCol, range.endCol);
    const maxCol = Math.max(range.startCol, range.endCol);

    const topLeft = getCellRect(minRow, minCol);
    const bottomRight = getCellRect(maxRow, maxCol);

    return {
      x: topLeft.x,
      y: topLeft.y,
      width: bottomRight.x + bottomRight.width - topLeft.x,
      height: bottomRight.y + bottomRight.height - topLeft.y,
    };
  };

  const activeCellRect = getCellRect(selection.activeCell.row, selection.activeCell.col);
  const selectionRect = getRangeRect(selection.selectionRange);

  // Auto-focus editor when isEditing becomes true
  useEffect(() => {
    if (isEditing && editorRef.current) {
      editorRef.current.focus();
      editorRef.current.select();
    }
  }, [isEditing]);

  // Global mouseup to cancel dragging fill or context menu
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      if (isDraggingFill.current && autofillRange) {
        onAutofillDragEnd(autofillRange);
        setAutofillRange(null);
      }
      isDraggingFill.current = false;
    };

    const handleGlobalClick = () => {
      setContextMenu(null);
    };

    window.addEventListener('mouseup', handleGlobalMouseUp);
    window.addEventListener('click', handleGlobalClick);
    return () => {
      window.removeEventListener('mouseup', handleGlobalMouseUp);
      window.removeEventListener('click', handleGlobalClick);
    };
  }, [autofillRange, onAutofillDragEnd]);

  // Handle Fill Handle Mouse Down
  const handleFillMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    isDraggingFill.current = true;
  };

  // Extract cell reference ranges when editing a formula
  const referenceColors = ['#2563EB', '#107C41', '#7C3AED', '#D97706', '#DC2626', '#0891B2'];
  const extractedRanges = React.useMemo(() => {
    if (!isEditing || !editValue.startsWith('=')) return [];
    const regex = /([A-Za-z]+[0-9]+(?::[A-Za-z]+[0-9]+)?)/g;
    const matches = [...new Set(editValue.match(regex) || [])];
    const ranges: { text: string; range: CellRange; color: string }[] = [];
    matches.forEach((m, idx) => {
      const rng = stringToCellRange(m);
      if (rng) {
        ranges.push({
          text: m,
          range: rng,
          color: referenceColors[idx % referenceColors.length],
        });
      }
    });
    return ranges;
  }, [isEditing, editValue]);

  // Handle Right Click for Context Menu
  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY });
  };

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: `${containerWidth}px`,
        height: `${containerHeight}px`,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
      onContextMenu={handleContextMenu}
    >
      {/* Formula Reference Highlight Boxes */}
      {extractedRanges.map((ref, idx) => {
        const rect = getRangeRect(ref.range);
        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: `${rect.x}px`,
              top: `${rect.y}px`,
              width: `${rect.width}px`,
              height: `${rect.height}px`,
              border: `2px dashed ${ref.color}`,
              backgroundColor: `${ref.color}18`,
              boxSizing: 'border-box',
              pointerEvents: 'none',
              zIndex: 5,
            }}
          />
        );
      })}

      {/* 1. Selection Range Bounding Box */}
      {selectionRect.width > 0 && selectionRect.height > 0 && (
        <div
          style={{
            position: 'absolute',
            left: `${selectionRect.x}px`,
            top: `${selectionRect.y}px`,
            width: `${selectionRect.width}px`,
            height: `${selectionRect.height}px`,
            border: '2px solid #107C41',
            boxSizing: 'border-box',
            pointerEvents: 'none',
          }}
        >
          {/* Fill Handle (Corner drag handle) */}
          {!isEditing && (
            <div
              style={{
                position: 'absolute',
                right: '-4px',
                bottom: '-4px',
                width: '7px',
                height: '7px',
                backgroundColor: '#107C41',
                border: '1px solid #FFFFFF',
                cursor: 'crosshair',
                pointerEvents: 'auto',
                zIndex: 10,
              }}
              onMouseDown={handleFillMouseDown}
              title="Drag to auto-fill"
            />
          )}
        </div>
      )}

      {/* 2. In-Cell Active Editor */}
      {isEditing && (
        <input
          ref={editorRef}
          type="text"
          value={editValue}
          onChange={(e) => onEditChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onEditCommit(editValue, true);
            } else if (e.key === 'Escape') {
              e.preventDefault();
              onEditCancel();
            } else if (e.key === 'Tab') {
              e.preventDefault();
              onEditCommit(editValue, false);
            }
          }}
          onBlur={() => onEditCommit(editValue, false)}
          style={{
            position: 'absolute',
            left: `${Math.max(headerColWidth, activeCellRect.x)}px`,
            top: `${Math.max(headerRowHeight, activeCellRect.y)}px`,
            minWidth: `${Math.max(activeCellRect.width, 100)}px`,
            height: `${activeCellRect.height}px`,
            padding: '2px 6px',
            fontSize: `${Math.max(11, Math.round((11 * zoom) / 100))}px`,
            fontFamily: sheet.cells[cellKey(selection.activeCell.row, selection.activeCell.col)]?.format?.fontFamily || 'Segoe UI',
            border: '2px solid #107C41',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            boxShadow: '0 4px 10px rgba(0, 0, 0, 0.2)',
            zIndex: 20,
            pointerEvents: 'auto',
            outline: 'none',
          }}
        />
      )}

      {/* 3. Context Menu */}
      {contextMenu && (
        <div
          style={{
            position: 'fixed',
            left: `${contextMenu.x}px`,
            top: `${contextMenu.y}px`,
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-default)',
            borderRadius: '6px',
            boxShadow: 'var(--shadow-flyout)',
            padding: '4px 0',
            zIndex: 9999,
            pointerEvents: 'auto',
            minWidth: '180px',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {[
            { id: 'cut', label: 'Cut (Ctrl+X)' },
            { id: 'copy', label: 'Copy (Ctrl+C)' },
            { id: 'paste', label: 'Paste (Ctrl+V)' },
            { id: 'paste-values', label: 'Paste Values' },
            { divider: true },
            { id: 'insert-row', label: 'Insert Row Above' },
            { id: 'delete-row', label: 'Delete Row' },
            { id: 'insert-col', label: 'Insert Column Left' },
            { id: 'delete-col', label: 'Delete Column' },
            { divider: true },
            { id: 'comment', label: 'Insert / Edit Note' },
            { id: 'hyperlink', label: 'Hyperlink... (Ctrl+K)' },
            { id: 'format-cells', label: 'Format Cells... (Ctrl+1)' },
            { divider: true },
            { id: 'merge', label: 'Merge Cells' },
            { id: 'clear', label: 'Clear Contents (Del)' },
          ].map((item, i) =>
            item.divider ? (
              <div key={i} style={{ height: '1px', background: 'var(--border-subtle)', margin: '4px 0' }} />
            ) : (
              <button
                key={item.id}
                style={{
                  width: '100%',
                  padding: '6px 14px',
                  textAlign: 'left',
                  fontSize: '12px',
                  color: 'var(--text-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                onClick={() => {
                  if (item.id) onContextMenuAction(item.id);
                  setContextMenu(null);
                }}
              >
                {item.label}
              </button>
            )
          )}
        </div>
      )}

      {/* 4. Cell Note Sticky Tooltip Preview */}
      {hoveredComment && (
        <div
          style={{
            position: 'absolute',
            left: `${hoveredComment.rect.x + 14}px`,
            top: `${hoveredComment.rect.y + 14}px`,
            backgroundColor: '#FEF9C3',
            border: '1px solid #CA8A04',
            borderRadius: '4px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.18)',
            padding: '8px 12px',
            maxWidth: '240px',
            fontSize: '11px',
            color: '#713F12',
            zIndex: 9999,
            pointerEvents: 'none',
          }}
        >
          <div style={{ fontWeight: 600, borderBottom: '1px solid #FDE047', paddingBottom: '3px', marginBottom: '4px' }}>
            {hoveredComment.author || 'Author'}:
          </div>
          <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.4' }}>{hoveredComment.text}</div>
        </div>
      )}
    </div>
  );
};
