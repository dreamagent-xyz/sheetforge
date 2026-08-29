import React, { useState, useMemo } from 'react';
import { Worksheet } from '../../types/spreadsheet';
import { cellKey, colIndexToLetters } from '../../utils/coordinate';
import { ArrowUpAZ, ArrowDownZA, Search, X } from 'lucide-react';

interface FilterDropdownModalProps {
  sheet: Worksheet;
  colIndex: number;
  position: { x: number; y: number };
  onClose: () => void;
  onApplyFilter: (hiddenRows: number[]) => void;
  onSortColumn: (direction: 'asc' | 'desc') => void;
  onClearFilter: () => void;
}

export const FilterDropdownModal: React.FC<FilterDropdownModalProps> = ({
  sheet,
  colIndex,
  position,
  onClose,
  onApplyFilter,
  onSortColumn,
  onClearFilter,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  // Extract all distinct values and row associations in this column
  const { distinctValues, valueToRows } = useMemo(() => {
    const valMap = new Map<string, number[]>();
    const distinct: string[] = [];

    // Check up to row 1000 or max populated row
    let maxR = 1;
    for (const key of Object.keys(sheet.cells)) {
      const [r] = key.split(',').map(Number);
      if (r > maxR) maxR = r;
    }

    // Skip row 0 (assumed header row)
    for (let r = 1; r <= maxR; r++) {
      const key = cellKey(r, colIndex);
      const cell = sheet.cells[key];
      const valStr = cell && cell.displayValue ? cell.displayValue : '(Blanks)';
      if (!valMap.has(valStr)) {
        valMap.set(valStr, []);
        distinct.push(valStr);
      }
      valMap.get(valStr)!.push(r);
    }

    distinct.sort((a, b) => a.localeCompare(b));
    return { distinctValues: distinct, valueToRows: valMap };
  }, [sheet, colIndex]);

  // Selected values state (defaults to all checked)
  const [selectedValues, setSelectedValues] = useState<Set<string>>(() => new Set(distinctValues));

  const filteredItems = useMemo(() => {
    if (!searchTerm.trim()) return distinctValues;
    return distinctValues.filter((v) => v.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [distinctValues, searchTerm]);

  const toggleItem = (val: string) => {
    const next = new Set(selectedValues);
    if (next.has(val)) {
      next.delete(val);
    } else {
      next.add(val);
    }
    setSelectedValues(next);
  };

  const toggleSelectAll = () => {
    if (selectedValues.size === distinctValues.length) {
      setSelectedValues(new Set());
    } else {
      setSelectedValues(new Set(distinctValues));
    }
  };

  const handleApply = () => {
    // Find all rows where the column's value is NOT in selectedValues
    const rowsToHide: number[] = [];
    for (const [val, rows] of valueToRows.entries()) {
      if (!selectedValues.has(val)) {
        rowsToHide.push(...rows);
      }
    }
    onApplyFilter(rowsToHide);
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
        zIndex: 99999,
        backgroundColor: 'transparent',
      }}
      onClick={onClose}
    >
      <div
        style={{
          position: 'absolute',
          top: Math.min(position.y, window.innerHeight - 340),
          left: Math.min(position.x, window.innerWidth - 240),
          width: '230px',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-default)',
          borderRadius: '6px',
          boxShadow: 'var(--shadow-flyout)',
          display: 'flex',
          flexDirection: 'column',
          fontSize: '11px',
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
            padding: '6px 10px',
            backgroundColor: 'var(--bg-header)',
            borderBottom: '1px solid var(--border-subtle)',
            fontWeight: 600,
          }}
        >
          <span>Filter: Column {colIndexToLetters(colIndex)}</span>
          <button onClick={onClose} style={{ padding: '2px', borderRadius: '3px' }}>
            <X size={13} />
          </button>
        </div>

        {/* Sort Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', padding: '4px 0', borderBottom: '1px solid var(--border-subtle)' }}>
          <button
            onClick={() => {
              onSortColumn('asc');
              onClose();
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '5px 12px',
              textAlign: 'left',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <ArrowUpAZ size={14} color="#107C41" />
            <span>Sort A to Z (Ascending)</span>
          </button>

          <button
            onClick={() => {
              onSortColumn('desc');
              onClose();
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '5px 12px',
              textAlign: 'left',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <ArrowDownZA size={14} color="#107C41" />
            <span>Sort Z to A (Descending)</span>
          </button>

          <button
            onClick={() => {
              onClearFilter();
              onClose();
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '5px 12px',
              textAlign: 'left',
              color: 'var(--text-muted)',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <span>Clear Filter from Column</span>
          </button>
        </div>

        {/* Search Box */}
        <div style={{ padding: '6px 8px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '3px 8px',
              border: '1px solid var(--border-default)',
              borderRadius: '4px',
              backgroundColor: 'var(--bg-app)',
            }}
          >
            <Search size={12} color="var(--text-muted)" />
            <input
              type="text"
              placeholder="Search values..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontSize: '11px',
                width: '100%',
                color: 'var(--text-primary)',
              }}
            />
          </div>
        </div>

        {/* Checkbox List */}
        <div
          style={{
            maxHeight: '160px',
            overflowY: 'auto',
            padding: '2px 8px',
            display: 'flex',
            flexDirection: 'column',
            gap: '3px',
          }}
        >
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={selectedValues.size === distinctValues.length}
              onChange={toggleSelectAll}
            />
            <span>(Select All)</span>
          </label>

          {filteredItems.map((val) => (
            <label key={val} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={selectedValues.has(val)}
                onChange={() => toggleItem(val)}
              />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {val}
              </span>
            </label>
          ))}
        </div>

        {/* Footer Buttons */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '6px',
            padding: '8px',
            borderTop: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-header)',
          }}
        >
          <button
            onClick={onClose}
            style={{
              padding: '4px 10px',
              fontSize: '11px',
              border: '1px solid var(--border-default)',
              borderRadius: '3px',
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            style={{
              padding: '4px 12px',
              fontSize: '11px',
              backgroundColor: '#107C41',
              color: '#FFFFFF',
              borderRadius: '3px',
              fontWeight: 600,
            }}
          >
            Apply Filter
          </button>
        </div>
      </div>
    </div>
  );
};
