import React from 'react';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { Worksheet, SelectionState } from '../../types/spreadsheet';
import { cellKey } from '../../utils/coordinate';

interface StatusBarProps {
  sheet: Worksheet;
  selection: SelectionState;
  isEditing: boolean;
  zoom: number;
  onZoomChange: (newZoom: number) => void;
  isDirty?: boolean;
  saveMessage?: string;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  sheet,
  selection,
  isEditing,
  zoom,
  onZoomChange,
  isDirty,
  saveMessage,
}) => {
  // Compute statistics for selected range
  const { startRow, startCol, endRow, endCol } = selection.selectionRange;
  let count = 0;
  let numCount = 0;
  let sum = 0;
  let min = Infinity;
  let max = -Infinity;

  const minR = Math.min(startRow, endRow);
  const maxR = Math.max(startRow, endRow);
  const minC = Math.min(startCol, endCol);
  const maxC = Math.max(startCol, endCol);

  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      const cell = sheet.cells[cellKey(r, c)];
      if (cell && cell.value !== null && cell.value !== undefined && cell.value !== '') {
        count++;
        if (typeof cell.value === 'number') {
          numCount++;
          sum += cell.value;
          if (cell.value < min) min = cell.value;
          if (cell.value > max) max = cell.value;
        } else if (typeof cell.value === 'string' && !isNaN(Number(cell.value))) {
          const n = Number(cell.value);
          numCount++;
          sum += n;
          if (n < min) min = n;
          if (n > max) max = n;
        }
      }
    }
  }

  const average = numCount > 0 ? sum / numCount : 0;
  const isMultiCell = minR !== maxR || minC !== maxC;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: '24px',
        backgroundColor: '#107C41',
        color: '#FFFFFF',
        padding: '0 12px',
        fontSize: '11px',
        userSelect: 'none',
        zIndex: 50,
      }}
    >
      {/* Left: Mode & Save Status */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <span style={{ fontWeight: 600 }}>{isEditing ? 'Edit' : 'Ready'}</span>
        {saveMessage ? (
          <span style={{ opacity: 0.95, fontSize: '10.5px', color: '#BBF7D0' }}>✓ {saveMessage}</span>
        ) : isDirty ? (
          <span style={{ opacity: 0.95, fontSize: '10.5px', color: '#FEF08A' }}>● Unsaved changes (Ctrl+S to save)</span>
        ) : (
          <span style={{ opacity: 0.85, fontSize: '10.5px' }}>✓ Saved</span>
        )}
        {isMultiCell && count > 0 && (
          <div style={{ display: 'flex', gap: '14px', opacity: 0.95 }}>
            {numCount > 0 && <span>Average: {average.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>}
            <span>Count: {count}</span>
            {numCount > 0 && <span>Sum: {sum.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>}
            {numCount > 1 && <span>Min: {min}</span>}
            {numCount > 1 && <span>Max: {max}</span>}
          </div>
        )}
      </div>

      {/* Right: Zoom Control */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <button
          onClick={() => onZoomChange(Math.max(10, zoom - 10))}
          style={{ width: '16px', height: '16px', color: '#FFFFFF' }}
          title="Zoom Out"
        >
          <ZoomOut size={13} />
        </button>

        <input
          type="range"
          min={10}
          max={400}
          step={5}
          value={zoom}
          onChange={(e) => onZoomChange(parseInt(e.target.value, 10))}
          style={{ width: '80px', height: '4px', cursor: 'pointer', accentColor: '#FFFFFF' }}
          title={`Zoom: ${zoom}%`}
        />

        <button
          onClick={() => onZoomChange(Math.min(400, zoom + 10))}
          style={{ width: '16px', height: '16px', color: '#FFFFFF' }}
          title="Zoom In"
        >
          <ZoomIn size={13} />
        </button>

        <select
          value={zoom}
          onChange={(e) => onZoomChange(Number(e.target.value))}
          style={{
            backgroundColor: 'rgba(255,255,255,0.2)',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '2px',
            fontSize: '11px',
            fontWeight: 600,
            padding: '1px 2px',
            cursor: 'pointer',
          }}
          title="Zoom Presets"
        >
          <option value={50} style={{ color: '#000' }}>50%</option>
          <option value={75} style={{ color: '#000' }}>75%</option>
          <option value={100} style={{ color: '#000' }}>100%</option>
          <option value={125} style={{ color: '#000' }}>125%</option>
          <option value={150} style={{ color: '#000' }}>150%</option>
          <option value={200} style={{ color: '#000' }}>200%</option>
        </select>
      </div>
    </div>
  );
};
