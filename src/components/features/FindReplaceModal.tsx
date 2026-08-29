import React, { useState } from 'react';
import { X, Search, Replace } from 'lucide-react';
import { Worksheet, CellAddress } from '../../types/spreadsheet';
import { parseCellKey } from '../../utils/coordinate';

interface FindReplaceModalProps {
  sheet: Worksheet;
  onClose: () => void;
  onSelectCell: (addr: CellAddress) => void;
  onReplaceCell: (addr: CellAddress, newVal: string) => void;
}

export const FindReplaceModal: React.FC<FindReplaceModalProps> = ({
  sheet,
  onClose,
  onSelectCell,
  onReplaceCell,
}) => {
  const [activeTab, setActiveTab] = useState<'find' | 'replace'>('find');
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [matchEntireCell, setMatchEntireCell] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const findMatches = (): { row: number; col: number; text: string }[] => {
    if (!findText) return [];
    const matches: { row: number; col: number; text: string }[] = [];

    for (const [key, cell] of Object.entries(sheet.cells)) {
      const text = cell.formula || cell.displayValue || String(cell.value || '');
      let isMatch = false;

      if (matchEntireCell) {
        isMatch = matchCase ? text === findText : text.toLowerCase() === findText.toLowerCase();
      } else {
        isMatch = matchCase
          ? text.includes(findText)
          : text.toLowerCase().includes(findText.toLowerCase());
      }

      if (isMatch) {
        const { row, col } = parseCellKey(key);
        matches.push({ row, col, text });
      }
    }
    return matches;
  };

  const handleFindNext = () => {
    const matches = findMatches();
    if (matches.length === 0) {
      setStatusMessage('No matches found.');
      return;
    }
    const first = matches[0];
    onSelectCell({ row: first.row, col: first.col });
    setStatusMessage(`Found ${matches.length} matching cell(s).`);
  };

  const handleReplace = () => {
    const matches = findMatches();
    if (matches.length === 0) {
      setStatusMessage('No match to replace.');
      return;
    }
    const target = matches[0];
    const newText = target.text.replace(
      matchCase ? new RegExp(findText) : new RegExp(findText, 'i'),
      replaceText
    );
    onReplaceCell({ row: target.row, col: target.col }, newText);
    setStatusMessage('Replaced 1 occurrence.');
  };

  const handleReplaceAll = () => {
    const matches = findMatches();
    if (matches.length === 0) {
      setStatusMessage('No matches found.');
      return;
    }
    for (const m of matches) {
      const newText = m.text.replace(
        matchCase ? new RegExp(findText, 'g') : new RegExp(findText, 'gi'),
        replaceText
      );
      onReplaceCell({ row: m.row, col: m.col }, newText);
    }
    setStatusMessage(`Replaced all ${matches.length} occurrence(s).`);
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
        {/* Header */}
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
          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              onClick={() => setActiveTab('find')}
              style={{
                fontWeight: activeTab === 'find' ? 700 : 500,
                color: activeTab === 'find' ? '#107C41' : 'var(--text-secondary)',
                borderBottom: activeTab === 'find' ? '2px solid #107C41' : 'none',
                paddingBottom: '2px',
              }}
            >
              Find
            </button>
            <button
              onClick={() => setActiveTab('replace')}
              style={{
                fontWeight: activeTab === 'replace' ? 700 : 500,
                color: activeTab === 'replace' ? '#107C41' : 'var(--text-secondary)',
                borderBottom: activeTab === 'replace' ? '2px solid #107C41' : 'none',
                paddingBottom: '2px',
              }}
            >
              Replace
            </button>
          </div>
          <button onClick={onClose} style={{ color: 'var(--text-muted)' }}>
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div>
            <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>Find what:</label>
            <input
              type="text"
              value={findText}
              autoFocus
              onChange={(e) => setFindText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleFindNext()}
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

          {activeTab === 'replace' && (
            <div>
              <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>Replace with:</label>
              <input
                type="text"
                value={replaceText}
                onChange={(e) => setReplaceText(e.target.value)}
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

          {/* Options */}
          <div style={{ display: 'flex', gap: '16px', marginTop: '4px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={matchCase}
                onChange={(e) => setMatchCase(e.target.checked)}
              />
              <span>Match case</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={matchEntireCell}
                onChange={(e) => setMatchEntireCell(e.target.checked)}
              />
              <span>Match entire cell</span>
            </label>
          </div>

          {statusMessage && (
            <div style={{ fontSize: '11px', color: '#107C41', fontWeight: 600 }}>
              {statusMessage}
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
            {activeTab === 'replace' && (
              <>
                <button
                  onClick={handleReplaceAll}
                  style={{
                    padding: '6px 12px',
                    border: '1px solid var(--border-default)',
                    borderRadius: '4px',
                    fontSize: '11px',
                  }}
                >
                  Replace All
                </button>
                <button
                  onClick={handleReplace}
                  style={{
                    padding: '6px 12px',
                    border: '1px solid var(--border-default)',
                    borderRadius: '4px',
                    fontSize: '11px',
                  }}
                >
                  Replace
                </button>
              </>
            )}
            <button
              onClick={handleFindNext}
              style={{
                padding: '6px 16px',
                backgroundColor: '#107C41',
                color: '#FFFFFF',
                borderRadius: '4px',
                fontWeight: 600,
                fontSize: '11px',
              }}
            >
              Find Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
