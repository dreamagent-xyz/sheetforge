import React, { useState } from 'react';
import { X, Check } from 'lucide-react';
import { CellRange, ConditionalFormatRule, ConditionalFormatType } from '../../types/spreadsheet';

interface ConditionalFormatModalProps {
  selectionRange: CellRange;
  onClose: () => void;
  onApplyRule: (rule: ConditionalFormatRule) => void;
}

export const ConditionalFormatModal: React.FC<ConditionalFormatModalProps> = ({
  selectionRange,
  onClose,
  onApplyRule,
}) => {
  const [ruleType, setRuleType] = useState<ConditionalFormatType>('greaterThan');
  const [value1, setValue1] = useState('100');
  const [presetColor, setPresetColor] = useState<'lightRed' | 'lightGreen' | 'lightYellow'>('lightRed');

  const handleApply = () => {
    let backgroundColor = '#FEE2E2'; // light red
    let color = '#991B1B';

    if (presetColor === 'lightGreen') {
      backgroundColor = '#DCFCE7';
      color = '#166534';
    } else if (presetColor === 'lightYellow') {
      backgroundColor = '#FEF9C3';
      color = '#854D0E';
    }

    const rule: ConditionalFormatRule = {
      id: 'cf-' + Date.now(),
      type: ruleType,
      range: selectionRange,
      value1: value1,
      format: {
        backgroundColor,
        color,
        bold: true,
      },
    };

    onApplyRule(rule);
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
          width: '360px',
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
          <span style={{ fontWeight: 600, fontSize: '12px' }}>New Formatting Rule</span>
          <button onClick={onClose} style={{ color: 'var(--text-muted)' }}>
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Format cells that are:
            </label>
            <select
              value={ruleType}
              onChange={(e) => setRuleType(e.target.value as any)}
              style={{
                width: '100%',
                marginTop: '4px',
                padding: '6px 8px',
                border: '1px solid var(--border-default)',
                borderRadius: '4px',
                backgroundColor: 'var(--bg-app)',
              }}
            >
              <option value="greaterThan">Greater than</option>
              <option value="lessThan">Less than</option>
              <option value="equal">Equal to</option>
              <option value="textContains">Text that contains</option>
              <option value="duplicateValues">Duplicate values</option>
              <option value="blank">Blank cells</option>
            </select>
          </div>

          <div>
            <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Value or criteria:
            </label>
            <input
              type="text"
              value={value1}
              onChange={(e) => setValue1(e.target.value)}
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
            <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Format style:
            </label>
            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
              <button
                onClick={() => setPresetColor('lightRed')}
                style={{
                  flex: 1,
                  padding: '6px',
                  backgroundColor: '#FEE2E2',
                  color: '#991B1B',
                  border: presetColor === 'lightRed' ? '2px solid #991B1B' : '1px solid #FCA5A5',
                  borderRadius: '4px',
                  fontSize: '10px',
                  fontWeight: 600,
                }}
              >
                Light Red Fill
              </button>
              <button
                onClick={() => setPresetColor('lightGreen')}
                style={{
                  flex: 1,
                  padding: '6px',
                  backgroundColor: '#DCFCE7',
                  color: '#166534',
                  border: presetColor === 'lightGreen' ? '2px solid #166534' : '1px solid #86EFAC',
                  borderRadius: '4px',
                  fontSize: '10px',
                  fontWeight: 600,
                }}
              >
                Light Green Fill
              </button>
              <button
                onClick={() => setPresetColor('lightYellow')}
                style={{
                  flex: 1,
                  padding: '6px',
                  backgroundColor: '#FEF9C3',
                  color: '#854D0E',
                  border: presetColor === 'lightYellow' ? '2px solid #854D0E' : '1px solid #FDE047',
                  borderRadius: '4px',
                  fontSize: '10px',
                  fontWeight: 600,
                }}
              >
                Light Yellow Fill
              </button>
            </div>
          </div>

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
              Apply Rule
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
