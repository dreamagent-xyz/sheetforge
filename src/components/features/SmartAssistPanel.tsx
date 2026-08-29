import React, { useState } from 'react';
import { X, Sparkles, Wand2, Eraser, Bot, CheckCircle } from 'lucide-react';
import { Worksheet } from '../../types/spreadsheet';
import { Parser } from '../../formula/parser';
import { ASTNode } from '../../formula/ast';

interface SmartAssistPanelProps {
  sheet: Worksheet;
  activeFormula: string;
  onClose: () => void;
  onApplyCleanedData: () => void;
}

export const SmartAssistPanel: React.FC<SmartAssistPanelProps> = ({
  sheet,
  activeFormula,
  onClose,
  onApplyCleanedData,
}) => {
  const [activeTab, setActiveTab] = useState<'explain' | 'clean' | 'localAi'>('explain');
  const [formulaExplanation, setFormulaExplanation] = useState<string>('');
  const [cleanStats, setCleanStats] = useState<{ trailingSpaces: number; blanks: number } | null>(null);
  const [ollamaStatus, setOllamaStatus] = useState<string>('Not tested');

  // Explain Formula using AST
  const handleExplainFormula = (formula: string) => {
    if (!formula.trim()) {
      setFormulaExplanation('Select a cell with a formula or type a formula above to see its step-by-step breakdown.');
      return;
    }

    try {
      const parser = new Parser(formula);
      const ast = parser.parse();
      const explanation = describeAST(ast);
      setFormulaExplanation(explanation);
    } catch {
      setFormulaExplanation('Unable to parse formula syntax.');
    }
  };

  React.useEffect(() => {
    handleExplainFormula(activeFormula);
  }, [activeFormula]);

  const handleScanData = () => {
    let trailingSpaces = 0;
    let blanks = 0;

    for (const cell of Object.values(sheet.cells)) {
      if (typeof cell.value === 'string' && (cell.value.startsWith(' ') || cell.value.endsWith(' '))) {
        trailingSpaces++;
      }
      if (cell.value === '' || cell.value === null) {
        blanks++;
      }
    }

    setCleanStats({ trailingSpaces, blanks });
  };

  const handleTestOllama = async () => {
    setOllamaStatus('Testing http://localhost:11434/api/tags...');
    try {
      const res = await fetch('http://localhost:11434/api/tags', { method: 'GET' });
      if (res.ok) {
        setOllamaStatus('Connected to Local Ollama! 100% offline & private.');
      } else {
        setOllamaStatus('Ollama returned status ' + res.status);
      }
    } catch {
      setOllamaStatus('Local Ollama not detected on port 11434. Normal spreadsheet functionality is 100% functional without it.');
    }
  };

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        width: '320px',
        height: '100%',
        backgroundColor: 'var(--bg-surface)',
        borderLeft: '1px solid var(--border-default)',
        boxShadow: 'var(--shadow-flyout)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 80,
      }}
    >
      {/* Header */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Sparkles size={16} color="#107C41" />
          <span style={{ fontWeight: 600, fontSize: '12px' }}>Smart Assistant (Offline)</span>
        </div>
        <button onClick={onClose} style={{ color: 'var(--text-muted)' }}>
          <X size={15} />
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-app)' }}>
        <button
          onClick={() => setActiveTab('explain')}
          style={{
            flex: 1,
            padding: '6px',
            fontSize: '11px',
            fontWeight: activeTab === 'explain' ? 600 : 400,
            borderBottom: activeTab === 'explain' ? '2px solid #107C41' : 'none',
            color: activeTab === 'explain' ? '#107C41' : 'inherit',
          }}
        >
          Explain
        </button>
        <button
          onClick={() => { setActiveTab('clean'); handleScanData(); }}
          style={{
            flex: 1,
            padding: '6px',
            fontSize: '11px',
            fontWeight: activeTab === 'clean' ? 600 : 400,
            borderBottom: activeTab === 'clean' ? '2px solid #107C41' : 'none',
            color: activeTab === 'clean' ? '#107C41' : 'inherit',
          }}
        >
          Data Cleanup
        </button>
        <button
          onClick={() => setActiveTab('localAi')}
          style={{
            flex: 1,
            padding: '6px',
            fontSize: '11px',
            fontWeight: activeTab === 'localAi' ? 600 : 400,
            borderBottom: activeTab === 'localAi' ? '2px solid #107C41' : 'none',
            color: activeTab === 'localAi' ? '#107C41' : 'inherit',
          }}
        >
          Local Ollama
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* TAB 1: FORMULA EXPLAINER */}
        {activeTab === 'explain' && (
          <div>
            <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              AST Formula Breakdown:
            </span>
            <div
              style={{
                marginTop: '6px',
                padding: '10px',
                backgroundColor: 'var(--bg-app)',
                border: '1px solid var(--border-default)',
                borderRadius: '6px',
                fontSize: '12px',
                lineHeight: 1.5,
              }}
            >
              {formulaExplanation}
            </div>
          </div>
        )}

        {/* TAB 2: DATA CLEANUP */}
        {activeTab === 'clean' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Data Quality Scan:
            </span>
            {cleanStats && (
              <div
                style={{
                  padding: '10px',
                  backgroundColor: 'var(--bg-app)',
                  border: '1px solid var(--border-default)',
                  borderRadius: '6px',
                  fontSize: '11px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <div>Leading/Trailing Whitespaces: <b>{cleanStats.trailingSpaces}</b> cells</div>
                <div>Blank / Empty Entries: <b>{cleanStats.blanks}</b> cells</div>
              </div>
            )}
            <button
              onClick={onApplyCleanedData}
              style={{
                padding: '8px 12px',
                backgroundColor: '#107C41',
                color: '#FFFFFF',
                borderRadius: '4px',
                fontWeight: 600,
                fontSize: '11px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <Eraser size={14} />
              <span>Trim Whitespaces in Sheet</span>
            </button>
          </div>
        )}

        {/* TAB 3: LOCAL OLLAMA */}
        {activeTab === 'localAi' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Optional Local LLM (Zero Cloud APIs):
            </span>
            <p style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: 1.4 }}>
              SheetForge respects your privacy. No data ever leaves your device. If you have Ollama or LM Studio running locally on your computer, SheetForge can connect to it on localhost.
            </p>
            <button
              onClick={handleTestOllama}
              style={{
                padding: '6px 12px',
                border: '1px solid var(--border-default)',
                borderRadius: '4px',
                fontSize: '11px',
                fontWeight: 600,
              }}
            >
              Test Localhost Connection
            </button>
            <div style={{ fontSize: '11px', color: '#107C41', padding: '6px', backgroundColor: 'var(--bg-app)', borderRadius: '4px' }}>
              {ollamaStatus}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Helper: Traverses the AST to create a plain English explanation
function describeAST(node: ASTNode): string {
  switch (node.type) {
    case 'NumberLiteral':
      return `${node.value}`;
    case 'StringLiteral':
      return `"${node.value}"`;
    case 'BooleanLiteral':
      return node.value ? 'TRUE' : 'FALSE';
    case 'CellRef':
      return `cell ${node.raw}`;
    case 'RangeRef':
      return `cells ${node.raw}`;
    case 'UnaryOp':
      return `${node.operator} (${describeAST(node.argument)})`;
    case 'BinaryOp':
      return `${describeAST(node.left)} ${node.operator} ${describeAST(node.right)}`;
    case 'FunctionCall': {
      const argsDesc = node.args.map((a) => describeAST(a)).join(', ');
      switch (node.name) {
        case 'SUM':
          return `Calculates the total sum of ${argsDesc}.`;
        case 'AVERAGE':
          return `Calculates the arithmetic average of ${argsDesc}.`;
        case 'IF':
          return `Checks if (${describeAST(node.args[0])}) is TRUE. If so, evaluates to (${describeAST(node.args[1])}), otherwise evaluates to (${describeAST(node.args[2])}).`;
        case 'VLOOKUP':
          return `Looks up (${describeAST(node.args[0])}) in table (${describeAST(node.args[1])}) and returns column ${describeAST(node.args[2])}.`;
        case 'XLOOKUP':
          return `Searches (${describeAST(node.args[1])}) for (${describeAST(node.args[0])}) and returns the matching item from (${describeAST(node.args[2])}).`;
        default:
          return `Applies function ${node.name} on ${argsDesc}.`;
      }
    }
  }
}
