import React, { useRef, useEffect, useCallback, useState } from 'react';
import { Worksheet, SelectionState, CellRange } from '../../types/spreadsheet';
import { colIndexToLetters, cellKey, isCellInRange } from '../../utils/coordinate';

interface CanvasGridProps {
  sheet: Worksheet;
  selection: SelectionState;
  scrollLeft: number;
  scrollTop: number;
  zoom: number;
  theme: 'light' | 'dark';
  onScroll: (x: number, y: number) => void;
  onCellMouseDown: (row: number, col: number, e: React.MouseEvent) => void;
  onCellMouseMove?: (row: number, col: number) => void;
  onCellMouseUp?: () => void;
  onHeaderMouseDown: (type: 'col' | 'row' | 'all', index: number, e: React.MouseEvent) => void;
  onResizeCol?: (col: number, newWidth: number) => void;
  onResizeRow?: (row: number, newHeight: number) => void;
  isFilterActive?: boolean;
  onOpenFilter?: (col: number, position: { x: number; y: number }) => void;
  showGridlines?: boolean;
  showHeadings?: boolean;
  onCellHover?: (row: number, col: number, rect: { x: number; y: number; width: number; height: number } | null) => void;
  onHeaderContextMenu?: (type: 'col' | 'row', index: number, position: { x: number; y: number }) => void;
  containerWidth: number;
  containerHeight: number;
}

const DEFAULT_ROW_HEIGHT = 24;
const DEFAULT_COL_WIDTH = 84;
const HEADER_ROW_HEIGHT = 26;
const HEADER_COL_WIDTH = 46;

export const CanvasGrid: React.FC<CanvasGridProps> = ({
  sheet,
  selection,
  scrollLeft,
  scrollTop,
  zoom,
  theme,
  onScroll,
  onCellMouseDown,
  onCellMouseMove,
  onCellMouseUp,
  onHeaderMouseDown,
  onResizeCol,
  onResizeRow,
  isFilterActive = false,
  onOpenFilter,
  showGridlines = true,
  showHeadings = true,
  onCellHover,
  onHeaderContextMenu,
  containerWidth,
  containerHeight,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Resize Drag State
  const [resizingCol, setResizingCol] = useState<{ col: number; startX: number; initialWidth: number } | null>(null);
  const [resizingRow, setResizingRow] = useState<{ row: number; startY: number; initialHeight: number } | null>(null);
  const [hoverCursor, setHoverCursor] = useState<'default' | 'cell' | 'col-resize' | 'row-resize' | 'pointer'>('cell');
  const isDraggingSelection = useRef(false);

  // Helper functions for column and row dimensions with zoom
  const getColWidth = useCallback(
    (col: number) => ((sheet.colWidths[col] || DEFAULT_COL_WIDTH) * zoom) / 100,
    [sheet.colWidths, zoom]
  );

  const getRowHeight = useCallback(
    (row: number) => ((sheet.rowHeights[row] || DEFAULT_ROW_HEIGHT) * zoom) / 100,
    [sheet.rowHeights, zoom]
  );

  const headerColWidth = showHeadings ? (HEADER_COL_WIDTH * zoom) / 100 : 0;
  const headerRowHeight = showHeadings ? (HEADER_ROW_HEIGHT * zoom) / 100 : 0;

  // Render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = containerWidth * dpr;
    canvas.height = containerHeight * dpr;
    ctx.scale(dpr, dpr);

    const isDark = theme === 'dark';
    const bgApp = isDark ? '#18181B' : '#FFFFFF';
    const bgHeader = isDark ? '#27272A' : '#F8FAFC';
    const bgHeaderActive = isDark ? '#3F3F46' : '#E2E8F0';
    const gridLineColor = isDark ? '#27272A' : '#E2E8F0';
    const headerBorderColor = isDark ? '#3F3F46' : '#CBD5E1';
    const textColor = isDark ? '#F4F4F5' : '#0F172A';
    const headerTextColor = isDark ? '#A1A1AA' : '#64748B';

    // Clear background
    ctx.fillStyle = bgApp;
    ctx.fillRect(0, 0, containerWidth, containerHeight);

    // Compute visible columns
    let startCol = 0;
    let accumulatedX = 0;

    while (accumulatedX + getColWidth(startCol) < scrollLeft && startCol < 16384) {
      accumulatedX += getColWidth(startCol);
      startCol++;
    }

    const colOffsets: { col: number; x: number; width: number }[] = [];
    let curX = headerColWidth - (scrollLeft - accumulatedX);
    let c = startCol;
    while (curX < containerWidth && c < 16384) {
      if (!sheet.hiddenCols.includes(c)) {
        const w = getColWidth(c);
        colOffsets.push({ col: c, x: curX, width: w });
        curX += w;
      }
      c++;
    }

    // Compute visible rows
    let startRow = 0;
    let accumulatedY = 0;
    while (accumulatedY + getRowHeight(startRow) < scrollTop && startRow < 1048576) {
      accumulatedY += getRowHeight(startRow);
      startRow++;
    }

    const rowOffsets: { row: number; y: number; height: number }[] = [];
    let curY = headerRowHeight - (scrollTop - accumulatedY);
    let r = startRow;
    while (curY < containerHeight && r < 1048576) {
      if (!sheet.hiddenRows.includes(r)) {
        const h = getRowHeight(r);
        rowOffsets.push({ row: r, y: curY, height: h });
        curY += h;
      }
      r++;
    }

    // 1. Draw Cell Background Fills & Conditional Formatting
    for (const rInfo of rowOffsets) {
      for (const cInfo of colOffsets) {
        const key = cellKey(rInfo.row, cInfo.col);
        const cell = sheet.cells[key];
        let bg = cell?.format?.backgroundColor;

        if (sheet.conditionalFormats) {
          for (const rule of sheet.conditionalFormats) {
            if (isCellInRange(rInfo.row, cInfo.col, rule.range)) {
              if (rule.format?.backgroundColor) {
                bg = rule.format.backgroundColor;
              }
            }
          }
        }

        if (bg) {
          ctx.fillStyle = bg;
          ctx.fillRect(cInfo.x, rInfo.y, cInfo.width, rInfo.height);
        }
      }
    }

    // 2. Draw Gridlines
    if (showGridlines) {
      ctx.strokeStyle = gridLineColor;
      ctx.lineWidth = 1;
      ctx.beginPath();

      // Vertical lines
      for (const cInfo of colOffsets) {
        const lineX = Math.round(cInfo.x + cInfo.width) - 0.5;
        ctx.moveTo(lineX, headerRowHeight);
        ctx.lineTo(lineX, containerHeight);
      }

      // Horizontal lines
      for (const rInfo of rowOffsets) {
        const lineY = Math.round(rInfo.y + rInfo.height) - 0.5;
        ctx.moveTo(headerColWidth, lineY);
        ctx.lineTo(containerWidth, lineY);
      }
      ctx.stroke();
    }

    // 3. Draw Cell Values & Borders
    ctx.textBaseline = 'middle';

    for (const rInfo of rowOffsets) {
      for (const cInfo of colOffsets) {
        const key = cellKey(rInfo.row, cInfo.col);
        const cell = sheet.cells[key];
        if (!cell) continue;

        const format = cell.format || {};

        // Custom Cell Borders
        if (format.borders) {
          ctx.save();
          if (format.borders.bottom) {
            ctx.strokeStyle = format.borders.bottom.color || '#000000';
            ctx.lineWidth = format.borders.bottom.style === 'thick' ? 2.5 : 1;
            ctx.beginPath();
            ctx.moveTo(cInfo.x, rInfo.y + rInfo.height - 0.5);
            ctx.lineTo(cInfo.x + cInfo.width, rInfo.y + rInfo.height - 0.5);
            ctx.stroke();
          }
          if (format.borders.top) {
            ctx.strokeStyle = format.borders.top.color || '#000000';
            ctx.lineWidth = format.borders.top.style === 'thick' ? 2.5 : 1;
            ctx.beginPath();
            ctx.moveTo(cInfo.x, rInfo.y + 0.5);
            ctx.lineTo(cInfo.x + cInfo.width, rInfo.y + 0.5);
            ctx.stroke();
          }
          if (format.borders.left) {
            ctx.strokeStyle = format.borders.left.color || '#000000';
            ctx.lineWidth = format.borders.left.style === 'thick' ? 2.5 : 1;
            ctx.beginPath();
            ctx.moveTo(cInfo.x + 0.5, rInfo.y);
            ctx.lineTo(cInfo.x + 0.5, rInfo.y + rInfo.height);
            ctx.stroke();
          }
          if (format.borders.right) {
            ctx.strokeStyle = format.borders.right.color || '#000000';
            ctx.lineWidth = format.borders.right.style === 'thick' ? 2.5 : 1;
            ctx.beginPath();
            ctx.moveTo(cInfo.x + cInfo.width - 0.5, rInfo.y);
            ctx.lineTo(cInfo.x + cInfo.width - 0.5, rInfo.y + rInfo.height);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Cell Text Display
        const text = cell.displayValue !== undefined ? String(cell.displayValue) : '';
        if (!text) continue;

        ctx.save();
        ctx.beginPath();
        ctx.rect(cInfo.x + 1, rInfo.y + 1, cInfo.width - 2, rInfo.height - 2);
        ctx.clip();

        const fontSize = Math.max(9, Math.round(((format.fontSize || 11) * zoom) / 100));
        const fontWeight = format.bold ? 'bold' : 'normal';
        const fontStyle = format.italic ? 'italic' : 'normal';
        const fontFamily = format.fontFamily || 'Segoe UI, sans-serif';
        const isHyperlink = Boolean(cell.hyperlink);
        ctx.font = `${fontStyle} ${fontWeight} ${fontSize}px ${fontFamily}`;
        ctx.fillStyle = isHyperlink ? '#2563EB' : format.color || textColor;

        let align = format.align || (typeof cell.value === 'number' ? 'right' : 'left');
        let textX = cInfo.x + 6;
        if (align === 'right') textX = cInfo.x + cInfo.width - 6;
        else if (align === 'center') textX = cInfo.x + cInfo.width / 2;

        ctx.textAlign = align;
        ctx.fillText(text, textX, rInfo.y + rInfo.height / 2);

        if (format.underline || format.strikethrough || isHyperlink) {
          const metrics = ctx.measureText(text);
          let lineStartX = textX;
          if (align === 'right') lineStartX = textX - metrics.width;
          else if (align === 'center') lineStartX = textX - metrics.width / 2;

          ctx.strokeStyle = isHyperlink ? '#2563EB' : format.color || textColor;
          ctx.lineWidth = 1;
          ctx.beginPath();
          if (format.underline || isHyperlink) {
            ctx.moveTo(lineStartX, rInfo.y + rInfo.height / 2 + fontSize / 2);
            ctx.lineTo(lineStartX + metrics.width, rInfo.y + rInfo.height / 2 + fontSize / 2);
          }
          if (format.strikethrough) {
            ctx.moveTo(lineStartX, rInfo.y + rInfo.height / 2);
            ctx.lineTo(lineStartX + metrics.width, rInfo.y + rInfo.height / 2);
          }
          ctx.stroke();
        }
        ctx.restore();

        // Draw Excel Red Triangle for Cell Comments/Notes
        if (cell.comment) {
          ctx.save();
          ctx.fillStyle = '#DC2626';
          ctx.beginPath();
          const trX = Math.round(cInfo.x + cInfo.width) - 0.5;
          const trY = Math.round(rInfo.y) + 0.5;
          ctx.moveTo(trX, trY);
          ctx.lineTo(trX - 6, trY);
          ctx.lineTo(trX, trY + 6);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // 4. Draw Row & Column Headers (if enabled)
    if (showHeadings) {
      // Column Headers Bar
      ctx.fillStyle = bgHeader;
      ctx.fillRect(headerColWidth, 0, containerWidth - headerColWidth, headerRowHeight);

      // Row Headers Bar
      ctx.fillRect(0, headerRowHeight, headerColWidth, containerHeight - headerRowHeight);

      // Top-Left Select-All Corner
      ctx.fillStyle = selection.isHeaderSelected === 'all' ? bgHeaderActive : bgHeader;
      ctx.fillRect(0, 0, headerColWidth, headerRowHeight);
      ctx.strokeStyle = headerBorderColor;
      ctx.strokeRect(0, 0, headerColWidth, headerRowHeight);

      // Corner Triangle
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.moveTo(headerColWidth - 4, headerRowHeight - 4);
      ctx.lineTo(headerColWidth - 12, headerRowHeight - 4);
      ctx.lineTo(headerColWidth - 4, headerRowHeight - 12);
      ctx.fill();

      // Column Header Cells
      const selMinC = Math.min(selection.selectionRange.startCol, selection.selectionRange.endCol);
      const selMaxC = Math.max(selection.selectionRange.startCol, selection.selectionRange.endCol);

      for (const cInfo of colOffsets) {
        const isColSelected = cInfo.col >= selMinC && cInfo.col <= selMaxC;
        if (isColSelected) {
          ctx.fillStyle = bgHeaderActive;
          ctx.fillRect(cInfo.x, 0, cInfo.width, headerRowHeight);
          // Green bottom highlight indicator
          ctx.fillStyle = '#107C41';
          ctx.fillRect(cInfo.x, headerRowHeight - 2, cInfo.width, 2);
        }

        ctx.strokeStyle = headerBorderColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(cInfo.x) - 0.5, 0, cInfo.width, headerRowHeight);

        ctx.font = `600 ${Math.max(10, Math.round((11 * zoom) / 100))}px Segoe UI, sans-serif`;
        ctx.fillStyle = isColSelected ? '#107C41' : headerTextColor;
        ctx.textAlign = 'center';
        ctx.fillText(colIndexToLetters(cInfo.col), cInfo.x + cInfo.width / 2, headerRowHeight / 2);

        // Filter button indicator
        if (isFilterActive) {
          ctx.fillStyle = '#107C41';
          const btnX = cInfo.x + cInfo.width - 14;
          const btnY = headerRowHeight / 2 - 3;
          ctx.beginPath();
          ctx.moveTo(btnX, btnY);
          ctx.lineTo(btnX + 8, btnY);
          ctx.lineTo(btnX + 4, btnY + 6);
          ctx.fill();
        }
      }

      // Row Header Cells
      const selMinR = Math.min(selection.selectionRange.startRow, selection.selectionRange.endRow);
      const selMaxR = Math.max(selection.selectionRange.startRow, selection.selectionRange.endRow);

      for (const rInfo of rowOffsets) {
        const isRowSelected = rInfo.row >= selMinR && rInfo.row <= selMaxR;
        if (isRowSelected) {
          ctx.fillStyle = bgHeaderActive;
          ctx.fillRect(0, rInfo.y, headerColWidth, rInfo.height);
          // Green right highlight indicator
          ctx.fillStyle = '#107C41';
          ctx.fillRect(headerColWidth - 2, rInfo.y, 2, rInfo.height);
        }

        ctx.strokeStyle = headerBorderColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(0, Math.round(rInfo.y) - 0.5, headerColWidth, rInfo.height);

        ctx.font = `600 ${Math.max(10, Math.round((11 * zoom) / 100))}px Segoe UI, sans-serif`;
        ctx.fillStyle = isRowSelected ? '#107C41' : headerTextColor;
        ctx.textAlign = 'center';
        ctx.fillText(String(rInfo.row + 1), headerColWidth / 2, rInfo.y + rInfo.height / 2);
      }

      // Header Dividing Border Lines
      ctx.strokeStyle = headerBorderColor;
      ctx.beginPath();
      ctx.moveTo(headerColWidth + 0.5, 0);
      ctx.lineTo(headerColWidth + 0.5, containerHeight);
      ctx.moveTo(0, headerRowHeight + 0.5);
      ctx.lineTo(containerWidth, headerRowHeight + 0.5);
      ctx.stroke();
    }
  }, [
    sheet,
    selection,
    scrollLeft,
    scrollTop,
    zoom,
    theme,
    containerWidth,
    containerHeight,
    getColWidth,
    getRowHeight,
    headerColWidth,
    headerRowHeight,
    showGridlines,
    showHeadings,
    isFilterActive,
  ]);

  // Coordinate Lookup from Screen Coordinates
  const getCellFromCoords = useCallback(
    (clientX: number, clientY: number) => {
      // Find col
      let x = headerColWidth;
      let c = 0;
      let accumX = 0;
      while (accumX + getColWidth(c) < scrollLeft) {
        accumX += getColWidth(c);
        c++;
      }
      x -= scrollLeft - accumX;
      let targetCol = c;
      while (c < 16384) {
        const w = getColWidth(c);
        if (clientX >= x && clientX <= x + w) {
          targetCol = c;
          break;
        }
        x += w;
        c++;
        if (x > containerWidth) break;
      }

      // Find row
      let y = headerRowHeight;
      let r = 0;
      let accumY = 0;
      while (accumY + getRowHeight(r) < scrollTop) {
        accumY += getRowHeight(r);
        r++;
      }
      y -= scrollTop - accumY;
      let targetRow = r;
      while (r < 1048576) {
        const h = getRowHeight(r);
        if (clientY >= y && clientY <= y + h) {
          targetRow = r;
          break;
        }
        y += h;
        r++;
        if (y > containerHeight) break;
      }

      return { row: targetRow, col: targetCol };
    },
    [headerColWidth, headerRowHeight, getColWidth, getRowHeight, scrollLeft, scrollTop, containerWidth, containerHeight]
  );

  // Mouse event handling on canvas
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    // 1. Check if clicked column divider for resizing
    if (showHeadings && clientY <= headerRowHeight && clientX > headerColWidth) {
      let x = headerColWidth;
      let c = 0;
      let accumX = 0;
      while (accumX + getColWidth(c) < scrollLeft) {
        accumX += getColWidth(c);
        c++;
      }
      x -= scrollLeft - accumX;

      while (c < 16384) {
        const w = getColWidth(c);
        // Near right boundary (within 5px)
        if (Math.abs(clientX - (x + w)) <= 5) {
          setResizingCol({ col: c, startX: e.clientX, initialWidth: sheet.colWidths[c] || DEFAULT_COL_WIDTH });
          return;
        }
        // Filter button click
        if (isFilterActive && clientX >= x + w - 18 && clientX <= x + w - 2) {
          onOpenFilter?.(c, { x: e.clientX, y: e.clientY });
          return;
        }
        if (clientX >= x && clientX <= x + w) {
          onHeaderMouseDown('col', c, e);
          return;
        }
        x += w;
        c++;
        if (x > containerWidth) break;
      }
      return;
    }

    // 2. Check if clicked row divider for resizing
    if (showHeadings && clientX <= headerColWidth && clientY > headerRowHeight) {
      let y = headerRowHeight;
      let r = 0;
      let accumY = 0;
      while (accumY + getRowHeight(r) < scrollTop) {
        accumY += getRowHeight(r);
        r++;
      }
      y -= scrollTop - accumY;

      while (r < 1048576) {
        const h = getRowHeight(r);
        // Near bottom boundary (within 5px)
        if (Math.abs(clientY - (y + h)) <= 5) {
          setResizingRow({ row: r, startY: e.clientY, initialHeight: sheet.rowHeights[r] || DEFAULT_ROW_HEIGHT });
          return;
        }
        if (clientY >= y && clientY <= y + h) {
          onHeaderMouseDown('row', r, e);
          return;
        }
        y += h;
        r++;
        if (y > containerHeight) break;
      }
      return;
    }

    // 3. Check if clicked Top-Left Select-All
    if (showHeadings && clientX <= headerColWidth && clientY <= headerRowHeight) {
      onHeaderMouseDown('all', 0, e);
      return;
    }

    // 4. Clicked inside Cell Grid -> Start Selection
    if (clientX > headerColWidth && clientY > headerRowHeight) {
      const { row, col } = getCellFromCoords(clientX, clientY);
      isDraggingSelection.current = true;
      onCellMouseDown(row, col, e);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    // Handle Active Column Resize Drag
    if (resizingCol && onResizeCol) {
      const delta = e.clientX - resizingCol.startX;
      const newW = Math.max(30, Math.min(600, Math.round(resizingCol.initialWidth + delta * (100 / zoom))));
      onResizeCol(resizingCol.col, newW);
      return;
    }

    // Handle Active Row Resize Drag
    if (resizingRow && onResizeRow) {
      const delta = e.clientY - resizingRow.startY;
      const newH = Math.max(16, Math.min(300, Math.round(resizingRow.initialHeight + delta * (100 / zoom))));
      onResizeRow(resizingRow.row, newH);
      return;
    }

    // Handle Active Drag Selection Expansion
    if (isDraggingSelection.current && onCellMouseMove) {
      const { row, col } = getCellFromCoords(clientX, clientY);
      onCellMouseMove(row, col);
      return;
    }

    // Hover Cursor Detection on Dividers
    if (showHeadings && clientY <= headerRowHeight && clientX > headerColWidth) {
      let x = headerColWidth;
      let c = 0;
      let accumX = 0;
      while (accumX + getColWidth(c) < scrollLeft) {
        accumX += getColWidth(c);
        c++;
      }
      x -= scrollLeft - accumX;
      let isNearColDivider = false;
      while (c < 16384) {
        const w = getColWidth(c);
        if (Math.abs(clientX - (x + w)) <= 5) {
          isNearColDivider = true;
          break;
        }
        x += w;
        c++;
        if (x > containerWidth) break;
      }
      setHoverCursor(isNearColDivider ? 'col-resize' : 'default');
      return;
    }

    if (showHeadings && clientX <= headerColWidth && clientY > headerRowHeight) {
      let y = headerRowHeight;
      let r = 0;
      let accumY = 0;
      while (accumY + getRowHeight(r) < scrollTop) {
        accumY += getRowHeight(r);
        r++;
      }
      y -= scrollTop - accumY;
      let isNearRowDivider = false;
      while (r < 1048576) {
        const h = getRowHeight(r);
        if (Math.abs(clientY - (y + h)) <= 5) {
          isNearRowDivider = true;
          break;
        }
        y += h;
        r++;
        if (y > containerHeight) break;
      }
      setHoverCursor(isNearRowDivider ? 'row-resize' : 'default');
      return;
    }

    if (clientX > headerColWidth && clientY > headerRowHeight && onCellHover) {
      const { row, col } = getCellFromCoords(clientX, clientY);
      const key = cellKey(row, col);
      if (sheet.cells[key]?.comment) {
        onCellHover(row, col, { x: clientX, y: clientY, width: getColWidth(col), height: getRowHeight(row) });
      } else {
        onCellHover(row, col, null);
      }
    }

    setHoverCursor('cell');
  };

  const handleMouseUp = () => {
    if (resizingCol) setResizingCol(null);
    if (resizingRow) setResizingRow(null);
    if (isDraggingSelection.current) {
      isDraggingSelection.current = false;
      onCellMouseUp?.();
    }
  };

  const handleContextMenu = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    // Right-click on Column Header
    if (showHeadings && clientY <= headerRowHeight && clientX > headerColWidth) {
      e.preventDefault();
      const { col } = getCellFromCoords(clientX, clientY);
      onHeaderContextMenu?.('col', col, { x: e.clientX, y: e.clientY });
      return;
    }

    // Right-click on Row Header
    if (showHeadings && clientX <= headerColWidth && clientY > headerRowHeight) {
      e.preventDefault();
      const { row } = getCellFromCoords(clientX, clientY);
      onHeaderContextMenu?.('row', row, { x: e.clientX, y: e.clientY });
      return;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const speed = 1.2;
    const deltaX = e.shiftKey ? e.deltaY * speed : e.deltaX * speed;
    const deltaY = e.shiftKey ? 0 : e.deltaY * speed;
    onScroll(Math.max(0, scrollLeft + deltaX), Math.max(0, scrollTop + deltaY));
  };

  return (
    <canvas
      ref={canvasRef}
      style={{
        display: 'block',
        width: `${containerWidth}px`,
        height: `${containerHeight}px`,
        cursor: hoverCursor,
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={() => {
        handleMouseUp();
        onCellHover?.(0, 0, null);
      }}
      onContextMenu={handleContextMenu}
      onWheel={handleWheel}
    />
  );
};
