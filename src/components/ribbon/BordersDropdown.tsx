import React, { useState } from 'react';
import { Grid, ChevronDown } from 'lucide-react';
import { CellBorders, BorderStyle } from '../../types/spreadsheet';

interface BordersDropdownProps {
  onApplyBorders: (borders: CellBorders | null) => void;
}

export const BordersDropdown: React.FC<BordersDropdownProps> = ({ onApplyBorders }) => {
  const [isOpen, setIsOpen] = useState(false);

  const applyBorderType = (type: string) => {
    const thin: BorderStyle = { style: 'thin', color: '#000000' };
    const thick: BorderStyle = { style: 'thick', color: '#000000' };
    const double: BorderStyle = { style: 'double', color: '#000000' };

    switch (type) {
      case 'bottom':
        onApplyBorders({ bottom: thin });
        break;
      case 'top':
        onApplyBorders({ top: thin });
        break;
      case 'left':
        onApplyBorders({ left: thin });
        break;
      case 'right':
        onApplyBorders({ right: thin });
        break;
      case 'none':
        onApplyBorders(null);
        break;
      case 'all':
        onApplyBorders({ top: thin, bottom: thin, left: thin, right: thin });
        break;
      case 'outside':
        onApplyBorders({ top: thin, bottom: thin, left: thin, right: thin });
        break;
      case 'thick-outside':
        onApplyBorders({ top: thick, bottom: thick, left: thick, right: thick });
        break;
      case 'double-bottom':
        onApplyBorders({ bottom: double });
        break;
      case 'top-bottom':
        onApplyBorders({ top: thin, bottom: thin });
        break;
      case 'top-thick-bottom':
        onApplyBorders({ top: thin, bottom: thick });
        break;
      case 'top-double-bottom':
        onApplyBorders({ top: thin, bottom: double });
        break;
    }
    setIsOpen(false);
  };

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '2px',
          padding: '3px 5px',
          borderRadius: '3px',
          border: '1px solid var(--border-default)',
          backgroundColor: 'transparent',
        }}
        title="Borders"
      >
        <Grid size={14} />
        <ChevronDown size={10} />
      </button>

      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: '26px',
            left: 0,
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-default)',
            borderRadius: '6px',
            boxShadow: 'var(--shadow-flyout)',
            padding: '4px 0',
            zIndex: 9999,
            minWidth: '190px',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {[
            { id: 'bottom', label: 'Bottom Border' },
            { id: 'top', label: 'Top Border' },
            { id: 'left', label: 'Left Border' },
            { id: 'right', label: 'Right Border' },
            { divider: true },
            { id: 'none', label: 'No Border' },
            { id: 'all', label: 'All Borders' },
            { id: 'outside', label: 'Outside Borders' },
            { id: 'thick-outside', label: 'Thick Box Border' },
            { divider: true },
            { id: 'double-bottom', label: 'Bottom Double Border' },
            { id: 'top-thick-bottom', label: 'Top and Thick Bottom Border' },
            { id: 'top-double-bottom', label: 'Top and Double Bottom Border' },
          ].map((item, idx) =>
            item.divider ? (
              <div key={idx} style={{ height: '1px', background: 'var(--border-subtle)', margin: '4px 0' }} />
            ) : (
              <button
                key={item.id}
                onClick={() => applyBorderType(item.id!)}
                style={{
                  width: '100%',
                  padding: '5px 12px',
                  fontSize: '11px',
                  textAlign: 'left',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  color: 'var(--text-primary)',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                {item.label}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
};
