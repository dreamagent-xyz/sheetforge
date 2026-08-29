import React, { useState } from 'react';
import { X } from 'lucide-react';

interface DimensionModalProps {
  type: 'col' | 'row';
  targetIndex: number;
  initialValue: number;
  onClose: () => void;
  onApply: (newDimension: number) => void;
}

export const DimensionModal: React.FC<DimensionModalProps> = ({
  type,
  targetIndex,
  initialValue,
  onClose,
  onApply,
}) => {
  const [value, setValue] = useState(initialValue);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.max(type === 'col' ? 30 : 16, Math.min(800, Number(value)));
    onApply(num);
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
          width: '300px',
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
          <span>{type === 'col' ? 'Column Width' : 'Row Height'}</span>
          <button onClick={onClose} style={{ padding: '2px', borderRadius: '3px' }}>
            <X size={14} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>
              {type === 'col' ? 'Column width:' : 'Row height:'}
            </label>
            <input
              type="number"
              autoFocus
              min={type === 'col' ? 30 : 16}
              max={800}
              value={value}
              onChange={(e) => setValue(Number(e.target.value))}
              style={{
                width: '100%',
                padding: '6px 10px',
                border: '1px solid var(--border-default)',
                borderRadius: '4px',
                backgroundColor: 'var(--bg-app)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button
              type="button"
              onClick={onClose}
              style={{ padding: '5px 12px', border: '1px solid var(--border-default)', borderRadius: '4px' }}
            >
              Cancel
            </button>
            <button
              type="submit"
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
        </form>
      </div>
    </div>
  );
};
