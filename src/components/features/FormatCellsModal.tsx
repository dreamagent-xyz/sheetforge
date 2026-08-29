import React, { useState } from 'react';
import { CellFormat, NumberFormatType, CellBorders, BorderStyle } from '../../types/spreadsheet';
import { X } from 'lucide-react';

interface FormatCellsModalProps {
  initialFormat?: CellFormat;
  onClose: () => void;
  onApply: (format: Partial<CellFormat>) => void;
}

export const FormatCellsModal: React.FC<FormatCellsModalProps> = ({
  initialFormat = {},
  onClose,
  onApply,
}) => {
  const [activeTab, setActiveTab] = useState<'number' | 'alignment' | 'font' | 'border' | 'fill'>('number');

  // Format states
  const [numberFormat, setNumberFormat] = useState<NumberFormatType>(initialFormat.numberFormat || 'General');
  const [decimals, setDecimals] = useState<number>(2);
  const [currencySymbol, setCurrencySymbol] = useState('$');

  const [align, setAlign] = useState<'left' | 'center' | 'right'>(initialFormat.align || 'left');
  const [verticalAlign, setVerticalAlign] = useState<'top' | 'middle' | 'bottom'>(initialFormat.verticalAlign || 'middle');
  const [wrapText, setWrapText] = useState(initialFormat.wrapText || false);

  const [fontFamily, setFontFamily] = useState(initialFormat.fontFamily || 'Segoe UI');
  const [fontSize, setFontSize] = useState(initialFormat.fontSize || 11);
  const [bold, setBold] = useState(initialFormat.bold || false);
  const [italic, setItalic] = useState(initialFormat.italic || false);
  const [underline, setUnderline] = useState(initialFormat.underline || false);
  const [strikethrough, setStrikethrough] = useState(initialFormat.strikethrough || false);
  const [textColor, setTextColor] = useState(initialFormat.color || '#0F172A');

  const [borders, setBorders] = useState<CellBorders>(initialFormat.borders || {});
  const [borderStyle, setBorderStyle] = useState<BorderStyle['style']>('solid');
  const [borderColor, setBorderColor] = useState('#000000');

  const [bgColor, setBgColor] = useState(initialFormat.backgroundColor || '');

  const handleApply = () => {
    const formatUpdate: Partial<CellFormat> = {
      numberFormat,
      align,
      verticalAlign,
      wrapText,
      fontFamily,
      fontSize,
      bold,
      italic,
      underline,
      strikethrough,
      color: textColor,
      backgroundColor: bgColor || undefined,
      borders: Object.keys(borders).length > 0 ? borders : undefined,
    };
    onApply(formatUpdate);
    onClose();
  };

  const toggleBorder = (side: 'top' | 'bottom' | 'left' | 'right') => {
    setBorders((prev) => {
      const next = { ...prev };
      if (next[side]) {
        delete next[side];
      } else {
        next[side] = { style: borderStyle, color: borderColor };
      }
      return next;
    });
  };

  const applyBorderPreset = (preset: 'none' | 'outline') => {
    if (preset === 'none') {
      setBorders({});
    } else {
      const b: BorderStyle = { style: borderStyle, color: borderColor };
      setBorders({ top: b, bottom: b, left: b, right: b });
    }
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
          width: '560px',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-default)',
          borderRadius: '8px',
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
            padding: '10px 14px',
            backgroundColor: 'var(--bg-header)',
            borderBottom: '1px solid var(--border-subtle)',
            fontWeight: 600,
            fontSize: '12px',
          }}
        >
          <span>Format Cells (Ctrl+1)</span>
          <button onClick={onClose} style={{ padding: '2px', borderRadius: '3px' }}>
            <X size={14} />
          </button>
        </div>

        {/* Tab Headers */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-app)' }}>
          {(['number', 'alignment', 'font', 'border', 'fill'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '8px 16px',
                fontSize: '11px',
                fontWeight: activeTab === tab ? 600 : 400,
                borderBottom: activeTab === tab ? '2px solid #107C41' : '2px solid transparent',
                backgroundColor: activeTab === tab ? 'var(--bg-surface)' : 'transparent',
                color: activeTab === tab ? '#107C41' : 'var(--text-secondary)',
                textTransform: 'capitalize',
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Body */}
        <div style={{ padding: '16px', minHeight: '260px' }}>
          {/* 1. NUMBER TAB */}
          {activeTab === 'number' && (
            <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: '16px' }}>
              <div>
                <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Category:</span>
                <div
                  style={{
                    marginTop: '6px',
                    border: '1px solid var(--border-default)',
                    borderRadius: '4px',
                    backgroundColor: 'var(--bg-app)',
                    display: 'flex',
                    flexDirection: 'column',
                    maxHeight: '180px',
                    overflowY: 'auto',
                  }}
                >
                  {(['General', 'Number', 'Currency', 'Accounting', 'Date', 'Time', 'Percentage', 'Fraction', 'Scientific', 'Text'] as NumberFormatType[]).map(
                    (cat) => (
                      <div
                        key={cat}
                        onClick={() => setNumberFormat(cat)}
                        style={{
                          padding: '5px 10px',
                          cursor: 'pointer',
                          backgroundColor: numberFormat === cat ? '#107C41' : 'transparent',
                          color: numberFormat === cat ? '#FFFFFF' : 'inherit',
                        }}
                      >
                        {cat}
                      </div>
                    )
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {(numberFormat === 'Number' || numberFormat === 'Currency' || numberFormat === 'Percentage') && (
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>Decimal places:</label>
                    <input
                      type="number"
                      min={0}
                      max={8}
                      value={decimals}
                      onChange={(e) => setDecimals(Number(e.target.value))}
                      style={{
                        width: '60px',
                        padding: '4px 6px',
                        border: '1px solid var(--border-default)',
                        borderRadius: '4px',
                      }}
                    />
                  </div>
                )}

                {numberFormat === 'Currency' && (
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>Currency Symbol:</label>
                    <select
                      value={currencySymbol}
                      onChange={(e) => setCurrencySymbol(e.target.value)}
                      style={{
                        padding: '4px 8px',
                        border: '1px solid var(--border-default)',
                        borderRadius: '4px',
                      }}
                    >
                      <option value="$">$ (USD / English)</option>
                      <option value="€">€ (EUR / Euro)</option>
                      <option value="£">£ (GBP / British Pound)</option>
                      <option value="¥">¥ (JPY / CNY)</option>
                      <option value="₹">₹ (INR / Indian Rupee)</option>
                    </select>
                  </div>
                )}

                <div
                  style={{
                    padding: '10px',
                    border: '1px solid var(--border-default)',
                    borderRadius: '4px',
                    backgroundColor: 'var(--bg-app)',
                    marginTop: 'auto',
                  }}
                >
                  <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Sample:</span>
                  <div style={{ marginTop: '4px', fontSize: '13px', fontWeight: 600 }}>
                    {numberFormat === 'Currency'
                      ? `${currencySymbol} 1,234.${'0'.repeat(decimals)}`
                      : numberFormat === 'Percentage'
                      ? `12.34%`
                      : numberFormat === 'Date'
                      ? '2026-08-29'
                      : '1234.56'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. ALIGNMENT TAB */}
          {activeTab === 'alignment' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>Horizontal:</label>
                  <select
                    value={align}
                    onChange={(e) => setAlign(e.target.value as any)}
                    style={{ width: '100%', padding: '4px 8px', border: '1px solid var(--border-default)', borderRadius: '4px' }}
                  >
                    <option value="left">Left (Indent)</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>Vertical:</label>
                  <select
                    value={verticalAlign}
                    onChange={(e) => setVerticalAlign(e.target.value as any)}
                    style={{ width: '100%', padding: '4px 8px', border: '1px solid var(--border-default)', borderRadius: '4px' }}
                  >
                    <option value="top">Top</option>
                    <option value="middle">Center</option>
                    <option value="bottom">Bottom</option>
                  </select>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px' }}>
                <span style={{ fontWeight: 600 }}>Text Control:</span>
                <div style={{ marginTop: '6px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={wrapText} onChange={(e) => setWrapText(e.target.checked)} />
                    <span>Wrap text</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* 3. FONT TAB */}
          {activeTab === 'font' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>Font:</label>
                  <select
                    value={fontFamily}
                    onChange={(e) => setFontFamily(e.target.value)}
                    style={{ width: '100%', padding: '4px 6px', border: '1px solid var(--border-default)', borderRadius: '4px' }}
                  >
                    <option value="Segoe UI">Segoe UI</option>
                    <option value="Arial">Arial</option>
                    <option value="Calibri">Calibri</option>
                    <option value="Times New Roman">Times New Roman</option>
                    <option value="Consolas">Consolas</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>Size:</label>
                  <select
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    style={{ width: '100%', padding: '4px 6px', border: '1px solid var(--border-default)', borderRadius: '4px' }}
                  >
                    {[8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>Color:</label>
                  <input
                    type="color"
                    value={textColor}
                    onChange={(e) => setTextColor(e.target.value)}
                    style={{ width: '100%', height: '26px', padding: '0', border: '1px solid var(--border-default)', borderRadius: '4px', cursor: 'pointer' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '16px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={bold} onChange={(e) => setBold(e.target.checked)} />
                  <span style={{ fontWeight: 'bold' }}>Bold</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={italic} onChange={(e) => setItalic(e.target.checked)} />
                  <span style={{ fontStyle: 'italic' }}>Italic</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={underline} onChange={(e) => setUnderline(e.target.checked)} />
                  <span style={{ textDecoration: 'underline' }}>Underline</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={strikethrough} onChange={(e) => setStrikethrough(e.target.checked)} />
                  <span style={{ textDecoration: 'line-through' }}>Strikethrough</span>
                </label>
              </div>

              {/* Preview */}
              <div
                style={{
                  padding: '12px',
                  border: '1px solid var(--border-default)',
                  borderRadius: '4px',
                  backgroundColor: 'var(--bg-app)',
                  textAlign: 'center',
                }}
              >
                <span
                  style={{
                    fontFamily,
                    fontSize: `${fontSize}px`,
                    fontWeight: bold ? 'bold' : 'normal',
                    fontStyle: italic ? 'italic' : 'normal',
                    textDecoration: underline ? 'underline' : strikethrough ? 'line-through' : 'none',
                    color: textColor,
                  }}
                >
                  AaBbCcYyZz 123
                </span>
              </div>
            </div>
          )}

          {/* 4. BORDER TAB */}
          {activeTab === 'border' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  onClick={() => applyBorderPreset('none')}
                  style={{ padding: '4px 10px', border: '1px solid var(--border-default)', borderRadius: '4px' }}
                >
                  None
                </button>
                <button
                  onClick={() => applyBorderPreset('outline')}
                  style={{ padding: '4px 10px', border: '1px solid var(--border-default)', borderRadius: '4px', fontWeight: 600 }}
                >
                  Outline
                </button>
              </div>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span>Line Style:</span>
                <select
                  value={borderStyle}
                  onChange={(e) => setBorderStyle(e.target.value as any)}
                  style={{ padding: '4px 6px', border: '1px solid var(--border-default)', borderRadius: '4px' }}
                >
                  <option value="solid">Thin Solid</option>
                  <option value="thick">Thick</option>
                  <option value="double">Double</option>
                  <option value="dashed">Dashed</option>
                  <option value="dotted">Dotted</option>
                </select>

                <span>Color:</span>
                <input
                  type="color"
                  value={borderColor}
                  onChange={(e) => setBorderColor(e.target.value)}
                  style={{ width: '40px', height: '24px', padding: '0', border: '1px solid var(--border-default)', borderRadius: '3px', cursor: 'pointer' }}
                />
              </div>

              {/* Interactive Border Cell Preview */}
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: '10px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                  <button onClick={() => toggleBorder('top')} style={{ padding: '2px 8px', fontSize: '10px' }}>
                    Top Border {borders.top ? '✓' : ''}
                  </button>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <button onClick={() => toggleBorder('left')} style={{ padding: '2px 8px', fontSize: '10px' }}>
                      Left {borders.left ? '✓' : ''}
                    </button>
                    <div
                      style={{
                        width: '100px',
                        height: '60px',
                        backgroundColor: 'var(--bg-app)',
                        borderTop: borders.top ? '2px solid' : '1px dashed #CBD5E1',
                        borderBottom: borders.bottom ? '2px solid' : '1px dashed #CBD5E1',
                        borderLeft: borders.left ? '2px solid' : '1px dashed #CBD5E1',
                        borderRight: borders.right ? '2px solid' : '1px dashed #CBD5E1',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '10px',
                        color: 'var(--text-muted)',
                      }}
                    >
                      Text
                    </div>
                    <button onClick={() => toggleBorder('right')} style={{ padding: '2px 8px', fontSize: '10px' }}>
                      Right {borders.right ? '✓' : ''}
                    </button>
                  </div>
                  <button onClick={() => toggleBorder('bottom')} style={{ padding: '2px 8px', fontSize: '10px' }}>
                    Bottom Border {borders.bottom ? '✓' : ''}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 5. FILL TAB */}
          {activeTab === 'fill' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 600 }}>Background Color:</span>
                <button
                  onClick={() => setBgColor('')}
                  style={{ padding: '3px 8px', border: '1px solid var(--border-default)', borderRadius: '3px' }}
                >
                  No Color
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: '6px' }}>
                {[
                  '#FFFFFF', '#F8FAFC', '#F1F5F9', '#E2E8F0', '#CBD5E1', '#94A3B8', '#64748B', '#0F172A',
                  '#FEF2F2', '#FEE2E2', '#FECACA', '#FCA5A5', '#F87171', '#EF4444', '#DC2626', '#B91C1C',
                  '#FFFBEB', '#FEF3C7', '#FDE68A', '#FCD34D', '#FBBF24', '#F59E0B', '#D97706', '#B45309',
                  '#F0FDF4', '#DCFCE7', '#BBF7D0', '#86EFAC', '#4ADE80', '#22C55E', '#16A34A', '#107C41',
                  '#EFF6FF', '#DBEAFE', '#BFDBFE', '#93C5FD', '#60A5FA', '#3B82F6', '#2563EB', '#1D4ED8',
                  '#FAF5FF', '#F3E8FF', '#E9D5FF', '#D8B4FE', '#C084FC', '#A855F7', '#9333EA', '#7E22CE',
                ].map((color) => (
                  <div
                    key={color}
                    onClick={() => setBgColor(color)}
                    style={{
                      height: '24px',
                      backgroundColor: color,
                      border: bgColor === color ? '2px solid #000000' : '1px solid var(--border-default)',
                      borderRadius: '3px',
                      cursor: 'pointer',
                    }}
                  />
                ))}
              </div>
            </div>
          )}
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
            OK
          </button>
        </div>
      </div>
    </div>
  );
};
