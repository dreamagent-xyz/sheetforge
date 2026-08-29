import React, { useState, useEffect } from 'react';
import { Check, X, FunctionSquare } from 'lucide-react';
import { cellAddressToString, stringToCellAddress } from '../../utils/coordinate';
import { CellAddress } from '../../types/spreadsheet';

interface FormulaBarProps {
  activeCell: CellAddress;
  formulaValue: string;
  onFormulaChange: (val: string) => void;
  onFormulaCommit: () => void;
  onFormulaCancel: () => void;
  onJumpToCell: (addr: CellAddress) => void;
  namedRanges: Record<string, string>;
}

const FUNCTION_HINTS: Record<string, { syntax: string; desc: string }> = {
  SUM: { syntax: 'SUM(number1, [number2], ...)', desc: 'Adds all the numbers in a range of cells.' },
  AVERAGE: { syntax: 'AVERAGE(number1, [number2], ...)', desc: 'Returns the average (arithmetic mean) of arguments.' },
  COUNT: { syntax: 'COUNT(value1, [value2], ...)', desc: 'Counts how many numbers are in the list of arguments.' },
  COUNTA: { syntax: 'COUNTA(value1, [value2], ...)', desc: 'Counts how many values are in the list of arguments.' },
  IF: { syntax: 'IF(logical_test, [value_if_true], [value_if_false])', desc: 'Checks whether condition is met and returns one value if TRUE, another if FALSE.' },
  IFS: { syntax: 'IFS(logical_test1, value_if_true1, ...)', desc: 'Evaluates multiple conditions and returns first TRUE result.' },
  VLOOKUP: { syntax: 'VLOOKUP(lookup_value, table_array, col_index_num, [range_lookup])', desc: 'Looks for a value in leftmost column of a table and returns value in same row.' },
  XLOOKUP: { syntax: 'XLOOKUP(lookup_value, lookup_array, return_array, [if_not_found], [match_mode])', desc: 'Modern search engine across rows or columns returning matched item.' },
  INDEX: { syntax: 'INDEX(array, row_num, [column_num])', desc: 'Returns a value or reference of cell at intersection of row and column.' },
  MATCH: { syntax: 'MATCH(lookup_value, lookup_array, [match_type])', desc: 'Returns relative position of an item in an array.' },
  SUMIF: { syntax: 'SUMIF(range, criteria, [sum_range])', desc: 'Adds cells specified by a given condition or criteria.' },
  COUNTIF: { syntax: 'COUNTIF(range, criteria)', desc: 'Counts number of cells within a range that meet given condition.' },
};

export const FormulaBar: React.FC<FormulaBarProps> = ({
  activeCell,
  formulaValue,
  onFormulaChange,
  onFormulaCommit,
  onFormulaCancel,
  onJumpToCell,
  namedRanges,
}) => {
  const [nameBoxText, setNameBoxText] = useState(cellAddressToString(activeCell));
  const [activeHint, setActiveHint] = useState<{ syntax: string; desc: string } | null>(null);

  useEffect(() => {
    setNameBoxText(cellAddressToString(activeCell));
  }, [activeCell]);

  // Real-time formula helper hint detection
  useEffect(() => {
    if (formulaValue.startsWith('=')) {
      const match = formulaValue.toUpperCase().match(/([A-Z]+)\($/);
      if (match && FUNCTION_HINTS[match[1]]) {
        setActiveHint(FUNCTION_HINTS[match[1]]);
        return;
      }
    }
    setActiveHint(null);
  }, [formulaValue]);

  const handleNameBoxSubmit = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      const addr = stringToCellAddress(nameBoxText);
      if (addr) {
        onJumpToCell(addr);
      } else if (namedRanges[nameBoxText]) {
        // Jump to named range
        const rStr = namedRanges[nameBoxText];
        const parsed = stringToCellAddress(rStr.split(':')[0]);
        if (parsed) onJumpToCell(parsed);
      }
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        height: '30px',
        backgroundColor: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border-default)',
        padding: '0 8px',
        gap: '4px',
        position: 'relative',
        zIndex: 50,
      }}
    >
      {/* Name Box */}
      <input
        type="text"
        value={nameBoxText}
        onChange={(e) => setNameBoxText(e.target.value.toUpperCase())}
        onKeyDown={handleNameBoxSubmit}
        style={{
          width: '72px',
          height: '22px',
          padding: '0 6px',
          fontSize: '11px',
          fontWeight: 600,
          textAlign: 'center',
          backgroundColor: 'var(--bg-app)',
          border: '1px solid var(--border-default)',
          borderRadius: '3px',
          color: 'var(--text-primary)',
        }}
        title="Name Box (Enter cell e.g. A1, Z50 or Named Range)"
      />

      <div style={{ width: '1px', height: '18px', backgroundColor: 'var(--border-subtle)', margin: '0 2px' }} />

      {/* Cancel button */}
      <button
        onClick={onFormulaCancel}
        style={{ width: '22px', height: '22px', borderRadius: '3px', color: '#DC2626' }}
        title="Cancel (Esc)"
      >
        <X size={14} />
      </button>

      {/* Accept button */}
      <button
        onClick={onFormulaCommit}
        style={{ width: '22px', height: '22px', borderRadius: '3px', color: '#107C41' }}
        title="Accept (Enter)"
      >
        <Check size={14} />
      </button>

      {/* fx Function helper button */}
      <button
        onClick={() => onFormulaChange(formulaValue.startsWith('=') ? formulaValue : '=' + formulaValue)}
        style={{
          width: '24px',
          height: '22px',
          borderRadius: '3px',
          color: 'var(--text-muted)',
          fontWeight: 700,
          fontStyle: 'italic',
        }}
        title="Insert Function"
      >
        fx
      </button>

      <div style={{ width: '1px', height: '18px', backgroundColor: 'var(--border-subtle)', margin: '0 2px' }} />

      {/* Main Formula Input */}
      <input
        type="text"
        value={formulaValue}
        onChange={(e) => onFormulaChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onFormulaCommit();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            onFormulaCancel();
          }
        }}
        placeholder="Enter a value or formula (e.g. =SUM(A1:B10))"
        style={{
          flex: 1,
          height: '22px',
          padding: '0 8px',
          fontSize: '12px',
          backgroundColor: 'transparent',
          border: 'none',
          color: 'var(--text-primary)',
          fontFamily: formulaValue.startsWith('=') ? 'var(--font-mono)' : 'inherit',
        }}
      />

      {/* Function syntax hint tooltip */}
      {activeHint && (
        <div
          style={{
            position: 'absolute',
            left: '120px',
            top: '32px',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-default)',
            borderRadius: '6px',
            padding: '8px 12px',
            boxShadow: 'var(--shadow-flyout)',
            zIndex: 100,
            maxWidth: '360px',
          }}
        >
          <div style={{ fontWeight: 600, color: '#107C41', fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
            {activeHint.syntax}
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '11px', marginTop: '3px' }}>
            {activeHint.desc}
          </div>
        </div>
      )}
    </div>
  );
};
