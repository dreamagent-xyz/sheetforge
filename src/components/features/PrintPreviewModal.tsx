import React, { useState, useRef } from 'react';
import { X, Printer, FileDown } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { Worksheet } from '../../types/spreadsheet';
import { cellKey, colIndexToLetters } from '../../utils/coordinate';

interface PrintPreviewModalProps {
  sheet: Worksheet;
  onClose: () => void;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  sheet,
  onClose,
}) => {
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [paperSize, setPaperSize] = useState<'a4' | 'letter'>('a4');
  const [includeGridlines, setIncludeGridlines] = useState(true);

  // Compute table bounding box for print
  let maxR = 0;
  let maxC = 0;
  for (const [key, cell] of Object.entries(sheet.cells)) {
    if (cell.value !== null && cell.value !== undefined && cell.value !== '') {
      const [r, c] = key.split(',').map((n) => parseInt(n, 10));
      if (r > maxR) maxR = r;
      if (c > maxC) maxC = c;
    }
  }

  maxR = Math.max(maxR, 15);
  maxC = Math.max(maxC, 6);

  const handleExportPdf = () => {
    const doc = new jsPDF({
      orientation: orientation,
      unit: 'pt',
      format: paperSize,
    });

    doc.setFontSize(14);
    doc.text(`SheetForge - ${sheet.name}`, 40, 40);

    const startX = 40;
    let startY = 60;
    const colWidth = orientation === 'landscape' ? 70 : 55;
    const rowHeight = 18;

    // Headers
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    for (let c = 0; c <= maxC; c++) {
      const x = startX + c * colWidth;
      if (includeGridlines) {
        doc.rect(x, startY, colWidth, rowHeight);
      }
      doc.text(colIndexToLetters(c), x + colWidth / 2, startY + 12, { align: 'center' });
    }
    startY += rowHeight;

    // Rows
    doc.setFont('helvetica', 'normal');
    for (let r = 0; r <= maxR; r++) {
      for (let c = 0; c <= maxC; c++) {
        const x = startX + c * colWidth;
        const cell = sheet.cells[cellKey(r, c)];
        const text = cell ? cell.displayValue || String(cell.value || '') : '';

        if (includeGridlines) {
          doc.rect(x, startY, colWidth, rowHeight);
        }
        if (text) {
          doc.text(text.substring(0, 12), x + 4, startY + 12);
        }
      }
      startY += rowHeight;
      if (startY > (orientation === 'portrait' ? 750 : 500)) break; // page boundary
    }

    doc.save(`${sheet.name || 'Workbook'}.pdf`);
  };

  const handleNativePrint = () => {
    window.print();
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000,
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '780px',
          height: '85vh',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-default)',
          borderRadius: '8px',
          boxShadow: 'var(--shadow-flyout)',
          display: 'flex',
          flexDirection: 'column',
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
            padding: '10px 16px',
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-header)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
            <Printer size={16} />
            <span>Print & PDF Export Preview</span>
          </div>
          <button onClick={onClose} style={{ color: 'var(--text-muted)' }}>
            <X size={16} />
          </button>
        </div>

        {/* Toolbar Settings */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            padding: '8px 16px',
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-app)',
            fontSize: '11px',
          }}
        >
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>Orientation:</span>
            <select
              value={orientation}
              onChange={(e) => setOrientation(e.target.value as any)}
              style={{ padding: '3px 6px', borderRadius: '3px', border: '1px solid var(--border-default)' }}
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>Paper Size:</span>
            <select
              value={paperSize}
              onChange={(e) => setPaperSize(e.target.value as any)}
              style={{ padding: '3px 6px', borderRadius: '3px', border: '1px solid var(--border-default)' }}
            >
              <option value="a4">A4 (210 x 297 mm)</option>
              <option value="letter">Letter (8.5 x 11 in)</option>
            </select>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={includeGridlines}
              onChange={(e) => setIncludeGridlines(e.target.checked)}
            />
            <span>Print Gridlines</span>
          </label>

          <div style={{ marginLeft: 'auto', display: 'flex', gap: '8px' }}>
            <button
              onClick={handleExportPdf}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                backgroundColor: '#2563EB',
                color: '#FFFFFF',
                borderRadius: '4px',
                fontWeight: 600,
              }}
            >
              <FileDown size={14} />
              <span>Export PDF</span>
            </button>

            <button
              onClick={handleNativePrint}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                backgroundColor: '#107C41',
                color: '#FFFFFF',
                borderRadius: '4px',
                fontWeight: 600,
              }}
            >
              <Printer size={14} />
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* Paper Sheet Preview */}
        <div
          style={{
            flex: 1,
            backgroundColor: '#808080',
            padding: '24px',
            overflow: 'auto',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: orientation === 'portrait' ? '540px' : '700px',
              minHeight: orientation === 'portrait' ? '760px' : '500px',
              backgroundColor: '#FFFFFF',
              color: '#000000',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.35)',
              padding: '36px',
              display: 'flex',
              flexDirection: 'column',
              boxSizing: 'border-box',
            }}
          >
            <div style={{ fontSize: '14px', fontWeight: 700, marginBottom: '12px' }}>
              SheetForge — {sheet.name}
            </div>

            <table
              style={{
                borderCollapse: 'collapse',
                width: '100%',
                fontSize: '10px',
              }}
            >
              <thead>
                <tr>
                  <th style={{ width: '24px', border: includeGridlines ? '1px solid #CCC' : 'none', background: '#F0F0F0' }}></th>
                  {Array.from({ length: maxC + 1 }).map((_, c) => (
                    <th
                      key={c}
                      style={{
                        border: includeGridlines ? '1px solid #CCC' : 'none',
                        padding: '4px',
                        background: '#F0F0F0',
                        fontWeight: 600,
                      }}
                    >
                      {colIndexToLetters(c)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: maxR + 1 }).map((_, r) => (
                  <tr key={r}>
                    <td
                      style={{
                        border: includeGridlines ? '1px solid #CCC' : 'none',
                        padding: '2px 4px',
                        background: '#F0F0F0',
                        textAlign: 'center',
                        fontWeight: 600,
                        color: '#666',
                      }}
                    >
                      {r + 1}
                    </td>
                    {Array.from({ length: maxC + 1 }).map((_, c) => {
                      const cell = sheet.cells[cellKey(r, c)];
                      return (
                        <td
                          key={c}
                          style={{
                            border: includeGridlines ? '1px solid #CCC' : 'none',
                            padding: '3px 6px',
                            textAlign: typeof cell?.value === 'number' ? 'right' : 'left',
                          }}
                        >
                          {cell?.displayValue || ''}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
