import React, { useState, useMemo } from 'react';
import { Worksheet, CellRange } from '../../types/spreadsheet';
import { cellKey, colIndexToLetters } from '../../utils/coordinate';
import { X, CopyCheck } from 'lucide-react';

interface RemoveDuplicatesModalProps {
  sheet: Worksheet;
  selectionRange: CellRange;
  onClose: () => void;
  onApplyRemove: (rowsToDelete: number[], reportMessage: string) => void;
}

export const RemoveDuplicatesModal: React.FC<RemoveDuplicatesModalProps> = ({
  sheet,
  selectionRange,
  onClose,
  onApplyRemove,
}) => {
  const minC = Math.min(selectionRange.startCol, selectionRange.endCol);
  const maxC = Math.max(selectionRange.startCol, selectionRange.endCol);
  const minR = Math.min(selectionRange.startRow, selectionRange.endRow);
  const maxR = Math.max(selectionRange.startRow, selectionRange.endRow);

  // Available columns
  const columns = useMemo(() => {
    const cols: { col: number; name: string }[] = [];
    for (let c = minC; c <= maxC; c++) {
      const headerCell = sheet.cells[cellKey(minR, c)];
      const name = headerCell && headerCell.displayValue ? headerCell.displayValue : `Column ${colIndexToLetters(c)}`;
      cols.push({ col: c, name });
    }
    return cols;
  }, [sheet, minC, maxC, minR]);

  const [selectedCols, setSelectedCols] = useState<Set<number>>(() => new Set(columns.map((c) => c.col)));

  const toggleCol = (col: number) => {
    const next = new Set(selectedCols);
    if (next.has(col)) {
      next.delete(col);
    } else {
      next.add(col);
    }
    setSelectedCols(next);
  };

  const handleApply = () => {
    const seen = new Set<string>();
    const rowsToDelete: number[] = [];

    // Check from row minR + 1 (data rows, assuming minR is header)
    const startDataRow = minR + 1 <= maxR ? minR + 1 : minR;

    for (let r = startDataRow; r <= maxR; r++) {
      const keyParts: string[] = [];
      for (const col of selectedCols) {
        const cell = sheet.cells[cellKey(r, col)];
        keyParts.push(cell ? String(cell.value ?? '') : '');
      }
      const compositeKey = keyParts.join('|||');
      if (seen.has(compositeKey)) {
        rowsToDelete.push(r);
      } else {
        seen.add(compositeKey);
      }
    }

    const report = `${rowsToDelete.length} duplicate value(s) found and removed; ${maxR - minR + 1 - rowsToDelete.length} unique value(s) remain.`;
    onApplyRemove(rowsToDelete, report);
    onClose();
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 99999,
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '380px',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-default)',
          borderRadius: '8px',
          boxShadow: 'var(--shadow-flyout)',
          display: 'flex',
          flexDirection: 'column',
          fontSize: '12px',
          color: 'var(--text-primary)',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
            backgroundColor: 'var(--bg-header)',
            borderBottom: '1px solid var(--border-subtle)',
            fontWeight: 600,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CopyCheck size={16} color="#107C41" />
            <span>Remove Duplicates</span>
          </div>
          <button onClick={onClose} style={{ padding: '2px', borderRadius: '3px' }}>
            <X size={14} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
            Select one or more columns that contain duplicates:
          </span>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setSelectedCols(new Set(columns.map((c) => c.col)))}
              style={{ fontSize: '11px', padding: '3px 8px', border: '1px solid var(--border-default)', borderRadius: '3px' }}
            >
              Select All
            </button>
            <button
              onClick={() => setSelectedCols(new Set())}
              style={{ fontSize: '11px', padding: '3px 8px', border: '1px solid var(--border-default)', borderRadius: '3px' }}
            >
              Unselect All
            </button>
          </div>

          <div
            style={{
              maxHeight: '160px',
              overflowY: 'auto',
              border: '1px solid var(--border-default)',
              borderRadius: '4px',
              padding: '6px 10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            {columns.map((c) => (
              <label key={c.col} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={selectedCols.has(c.col)}
                  onChange={() => toggleCol(c.col)}
                />
                <span>{c.name}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '8px',
            padding: '10px 14px',
            backgroundColor: 'var(--bg-header)',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <button
            onClick={onClose}
            style={{
              padding: '5px 12px',
              border: '1px solid var(--border-default)',
              borderRadius: '4px',
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            disabled={selectedCols.size === 0}
            style={{
              padding: '5px 16px',
              backgroundColor: '#107C41',
              color: '#FFFFFF',
              borderRadius: '4px',
              fontWeight: 600,
            }}
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
};
