import React, { useState, useMemo } from 'react';
import { Worksheet, CellRange } from '../../types/spreadsheet';
import { cellKey, colIndexToLetters } from '../../utils/coordinate';
import { X, Split } from 'lucide-react';

interface TextToColumnsModalProps {
  sheet: Worksheet;
  selectionRange: CellRange;
  onClose: () => void;
  onApplySplit: (newCells: Record<string, any>) => void;
}

export const TextToColumnsModal: React.FC<TextToColumnsModalProps> = ({
  sheet,
  selectionRange,
  onClose,
  onApplySplit,
}) => {
  const [delimiter, setDelimiter] = useState<',' | ';' | '\t' | ' ' | 'other'>(',');
  const [customDelim, setCustomDelim] = useState('');

  const activeDelim = delimiter === 'other' ? customDelim || ',' : delimiter;

  // Preview the first 5 rows of split
  const previewRows = useMemo(() => {
    const minR = Math.min(selectionRange.startRow, selectionRange.endRow);
    const maxR = Math.min(minR + 5, Math.max(selectionRange.startRow, selectionRange.endRow));
    const srcCol = selectionRange.startCol;

    const rows: { original: string; parts: string[] }[] = [];
    for (let r = minR; r <= maxR; r++) {
      const key = cellKey(r, srcCol);
      const cell = sheet.cells[key];
      const orig = cell ? String(cell.value ?? '') : '';
      const parts = orig ? orig.split(activeDelim) : [''];
      rows.push({ original: orig, parts });
    }
    return rows;
  }, [sheet, selectionRange, activeDelim]);

  const handleApply = () => {
    const minR = Math.min(selectionRange.startRow, selectionRange.endRow);
    const maxR = Math.max(selectionRange.startRow, selectionRange.endRow);
    const srcCol = selectionRange.startCol;

    const newCells: Record<string, any> = {};

    for (let r = minR; r <= maxR; r++) {
      const key = cellKey(r, srcCol);
      const cell = sheet.cells[key];
      const orig = cell ? String(cell.value ?? '') : '';
      const parts = orig ? orig.split(activeDelim) : [''];

      parts.forEach((part, cIdx) => {
        const targetCol = srcCol + cIdx;
        const trimmed = part.trim();
        const num = Number(trimmed);
        const val = !isNaN(num) && trimmed !== '' ? num : trimmed;
        newCells[cellKey(r, targetCol)] = {
          value: val,
          displayValue: String(val),
        };
      });
    }

    onApplySplit(newCells);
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
          width: '460px',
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
            <Split size={16} color="#107C41" />
            <span>Convert Text to Columns</span>
          </div>
          <button onClick={onClose} style={{ padding: '2px', borderRadius: '3px' }}>
            <X size={14} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <span style={{ fontWeight: 600 }}>Select Delimiter:</span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '6px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="delimiter"
                  checked={delimiter === ','}
                  onChange={() => setDelimiter(',')}
                />
                <span>Comma ( , )</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="delimiter"
                  checked={delimiter === ';'}
                  onChange={() => setDelimiter(';')}
                />
                <span>Semicolon ( ; )</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="delimiter"
                  checked={delimiter === '\t'}
                  onChange={() => setDelimiter('\t')}
                />
                <span>Tab</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="delimiter"
                  checked={delimiter === ' '}
                  onChange={() => setDelimiter(' ')}
                />
                <span>Space</span>
              </label>
            </div>
          </div>

          {/* Preview */}
          <div>
            <span style={{ fontWeight: 600 }}>Data Preview (First 5 Rows):</span>
            <div
              style={{
                marginTop: '6px',
                border: '1px solid var(--border-default)',
                borderRadius: '4px',
                maxHeight: '130px',
                overflowY: 'auto',
                backgroundColor: 'var(--bg-app)',
              }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--bg-header)', borderBottom: '1px solid var(--border-subtle)' }}>
                    <th style={{ padding: '4px 8px', textAlign: 'left', borderRight: '1px solid var(--border-subtle)' }}>Original</th>
                    <th style={{ padding: '4px 8px', textAlign: 'left' }}>Result Columns</th>
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((r, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '4px 8px', borderRight: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                        {r.original || '(empty)'}
                      </td>
                      <td style={{ padding: '4px 8px' }}>
                        {r.parts.map((p, pi) => (
                          <span
                            key={pi}
                            style={{
                              display: 'inline-block',
                              padding: '1px 5px',
                              marginRight: '4px',
                              backgroundColor: 'var(--bg-surface)',
                              border: '1px solid var(--border-default)',
                              borderRadius: '3px',
                            }}
                          >
                            {p || '""'}
                          </span>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
            style={{
              padding: '5px 16px',
              backgroundColor: '#107C41',
              color: '#FFFFFF',
              borderRadius: '4px',
              fontWeight: 600,
            }}
          >
            Finish & Split
          </button>
        </div>
      </div>
    </div>
  );
};
