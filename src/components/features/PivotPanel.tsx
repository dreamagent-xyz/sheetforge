import React, { useState } from 'react';
import { X, RefreshCw, Plus, Check } from 'lucide-react';
import { Worksheet, PivotTableConfig, CellRange } from '../../types/spreadsheet';
import { cellKey, colIndexToLetters } from '../../utils/coordinate';
import { PivotEngine } from '../../features/pivotEngine';

interface PivotPanelProps {
  sheet: Worksheet;
  sourceRange: CellRange;
  onClose: () => void;
  onGeneratePivot: (pivotData: { headers: string[]; rows: (string | number)[][] }) => void;
}

export const PivotPanel: React.FC<PivotPanelProps> = ({
  sheet,
  sourceRange,
  onClose,
  onGeneratePivot,
}) => {
  // Extract field names from top row of sourceRange
  const fields: string[] = [];
  for (let c = sourceRange.startCol; c <= sourceRange.endCol; c++) {
    const cell = sheet.cells[cellKey(sourceRange.startRow, c)];
    fields.push(cell?.displayValue || colIndexToLetters(c));
  }

  const [rowFields, setRowFields] = useState<string[]>([fields[0] || 'Field 1']);
  const [valueFields, setValueFields] = useState<{ field: string; aggregation: 'SUM' | 'COUNT' | 'AVERAGE' | 'MIN' | 'MAX' }[]>([
    { field: fields[1] || fields[0] || 'Field 2', aggregation: 'SUM' },
  ]);

  const handleRefresh = () => {
    const config: PivotTableConfig = {
      id: 'pivot-1',
      name: 'PivotTable1',
      sourceRange,
      targetSheetId: sheet.id,
      targetStartRow: 0,
      targetStartCol: 0,
      rowFields,
      colFields: [],
      valueFields,
      filterFields: [],
    };
    const result = PivotEngine.compute(sheet, config);
    onGeneratePivot(result);
  };

  const toggleRowField = (f: string) => {
    if (rowFields.includes(f)) {
      setRowFields(rowFields.filter((r) => r !== f));
    } else {
      setRowFields([...rowFields, f]);
    }
  };

  const toggleValueField = (f: string) => {
    const exists = valueFields.some((v) => v.field === f);
    if (exists) {
      setValueFields(valueFields.filter((v) => v.field !== f));
    } else {
      setValueFields([...valueFields, { field: f, aggregation: 'SUM' }]);
    }
  };

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        width: '280px',
        height: '100%',
        backgroundColor: 'var(--bg-surface)',
        borderLeft: '1px solid var(--border-default)',
        boxShadow: 'var(--shadow-flyout)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 80,
      }}
    >
      {/* Panel Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 12px',
          borderBottom: '1px solid var(--border-subtle)',
          backgroundColor: 'var(--bg-header)',
        }}
      >
        <span style={{ fontWeight: 600, fontSize: '12px' }}>PivotTable Fields</span>
        <button onClick={onClose} style={{ color: 'var(--text-muted)' }}>
          <X size={15} />
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* 1. Field Selection List */}
        <div>
          <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Choose fields to add to report:
          </span>
          <div
            style={{
              marginTop: '6px',
              border: '1px solid var(--border-default)',
              borderRadius: '4px',
              maxHeight: '120px',
              overflowY: 'auto',
              backgroundColor: 'var(--bg-app)',
            }}
          >
            {fields.map((f) => (
              <label
                key={f}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '6px 8px',
                  fontSize: '11px',
                  cursor: 'pointer',
                  borderBottom: '1px solid var(--border-subtle)',
                }}
              >
                <input
                  type="checkbox"
                  checked={rowFields.includes(f) || valueFields.some((v) => v.field === f)}
                  onChange={() => toggleRowField(f)}
                />
                <span>{f}</span>
              </label>
            ))}
          </div>
        </div>

        {/* 2. Drag & Drop 4-Zone Layout */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          {/* Rows Drop Zone */}
          <div
            style={{
              border: '1px solid var(--border-default)',
              borderRadius: '4px',
              padding: '6px',
              backgroundColor: 'var(--bg-app)',
              minHeight: '80px',
            }}
          >
            <span style={{ fontSize: '10px', fontWeight: 700, color: '#107C41' }}>ROWS</span>
            <div style={{ marginTop: '4px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {rowFields.map((rf) => (
                <div
                  key={rf}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '3px',
                    padding: '3px 6px',
                    fontSize: '10px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span>{rf}</span>
                  <button onClick={() => toggleRowField(rf)} style={{ color: '#DC2626' }}>
                    <X size={10} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Values Drop Zone */}
          <div
            style={{
              border: '1px solid var(--border-default)',
              borderRadius: '4px',
              padding: '6px',
              backgroundColor: 'var(--bg-app)',
              minHeight: '80px',
            }}
          >
            <span style={{ fontSize: '10px', fontWeight: 700, color: '#2563EB' }}>VALUES</span>
            <div style={{ marginTop: '4px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {valueFields.map((vf, idx) => (
                <div
                  key={vf.field}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '3px',
                    padding: '3px 6px',
                    fontSize: '10px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{vf.field}</span>
                    <button onClick={() => toggleValueField(vf.field)} style={{ color: '#DC2626' }}>
                      <X size={10} />
                    </button>
                  </div>
                  <select
                    value={vf.aggregation}
                    onChange={(e) => {
                      const updated = [...valueFields];
                      updated[idx].aggregation = e.target.value as any;
                      setValueFields(updated);
                    }}
                    style={{ fontSize: '9px', padding: '1px' }}
                  >
                    <option value="SUM">Sum</option>
                    <option value="COUNT">Count</option>
                    <option value="AVERAGE">Average</option>
                    <option value="MIN">Min</option>
                    <option value="MAX">Max</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Refresh & Generate Button */}
        <button
          onClick={handleRefresh}
          style={{
            marginTop: 'auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            padding: '8px 14px',
            backgroundColor: '#107C41',
            color: '#FFFFFF',
            borderRadius: '4px',
            fontWeight: 600,
            fontSize: '12px',
          }}
        >
          <RefreshCw size={14} />
          <span>Refresh & Generate Table</span>
        </button>
      </div>
    </div>
  );
};
