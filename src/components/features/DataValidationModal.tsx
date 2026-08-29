import React, { useState } from 'react';
import { X, Check } from 'lucide-react';
import { CellRange, DataValidationRule } from '../../types/spreadsheet';

interface DataValidationModalProps {
  selectionRange: CellRange;
  onClose: () => void;
  onApplyValidation: (rule: DataValidationRule) => void;
}

export const DataValidationModal: React.FC<DataValidationModalProps> = ({
  selectionRange,
  onClose,
  onApplyValidation,
}) => {
  const [valType, setValType] = useState<DataValidationRule['type']>('list');
  const [listInput, setListInput] = useState('Pending, Processing, Completed, Cancelled');
  const [minVal, setMinVal] = useState('0');
  const [maxVal, setMaxVal] = useState('100');

  const handleApply = () => {
    const rule: DataValidationRule = {
      type: valType,
      listValues: valType === 'list' ? listInput.split(',').map((s) => s.trim()) : undefined,
      formula1: minVal,
      formula2: maxVal,
      errorMessage: {
        title: 'Invalid Entry',
        message: 'The value you entered does not meet data validation criteria.',
      },
    };
    onApplyValidation(rule);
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
        backgroundColor: 'rgba(0, 0, 0, 0.25)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000,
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
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-header)',
          }}
        >
          <span style={{ fontWeight: 600, fontSize: '12px' }}>Data Validation</span>
          <button onClick={onClose} style={{ color: 'var(--text-muted)' }}>
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>Allow:</label>
            <select
              value={valType}
              onChange={(e) => setValType(e.target.value as any)}
              style={{
                width: '100%',
                marginTop: '4px',
                padding: '6px 8px',
                border: '1px solid var(--border-default)',
                borderRadius: '4px',
                backgroundColor: 'var(--bg-app)',
              }}
            >
              <option value="list">List (Dropdown)</option>
              <option value="wholeNumber">Whole number</option>
              <option value="decimal">Decimal number</option>
              <option value="textLength">Text length</option>
            </select>
          </div>

          {valType === 'list' && (
            <div>
              <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Source (comma-separated items):
              </label>
              <input
                type="text"
                value={listInput}
                onChange={(e) => setListInput(e.target.value)}
                placeholder="e.g. Low, Medium, High"
                style={{
                  width: '100%',
                  marginTop: '4px',
                  padding: '6px 8px',
                  border: '1px solid var(--border-default)',
                  borderRadius: '4px',
                  backgroundColor: 'var(--bg-app)',
                }}
              />
            </div>
          )}

          {(valType === 'wholeNumber' || valType === 'decimal' || valType === 'textLength') && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>Minimum:</label>
                <input
                  type="text"
                  value={minVal}
                  onChange={(e) => setMinVal(e.target.value)}
                  style={{
                    width: '100%',
                    marginTop: '4px',
                    padding: '6px 8px',
                    border: '1px solid var(--border-default)',
                    borderRadius: '4px',
                    backgroundColor: 'var(--bg-app)',
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>Maximum:</label>
                <input
                  type="text"
                  value={maxVal}
                  onChange={(e) => setMaxVal(e.target.value)}
                  style={{
                    width: '100%',
                    marginTop: '4px',
                    padding: '6px 8px',
                    border: '1px solid var(--border-default)',
                    borderRadius: '4px',
                    backgroundColor: 'var(--bg-app)',
                  }}
                />
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
            <button
              onClick={onClose}
              style={{
                padding: '6px 12px',
                border: '1px solid var(--border-default)',
                borderRadius: '4px',
                fontSize: '11px',
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleApply}
              style={{
                padding: '6px 16px',
                backgroundColor: '#107C41',
                color: '#FFFFFF',
                borderRadius: '4px',
                fontWeight: 600,
                fontSize: '11px',
              }}
            >
              Apply Validation
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
