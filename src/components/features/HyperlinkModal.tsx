import React, { useState } from 'react';
import { X, Link2 } from 'lucide-react';

interface HyperlinkModalProps {
  initialText: string;
  initialUrl: string;
  onClose: () => void;
  onApply: (text: string, url: string) => void;
  onRemove?: () => void;
}

export const HyperlinkModal: React.FC<HyperlinkModalProps> = ({
  initialText,
  initialUrl,
  onClose,
  onApply,
  onRemove,
}) => {
  const [displayText, setDisplayText] = useState(initialText);
  const [url, setUrl] = useState(initialUrl);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    onApply(displayText || url, url);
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
          width: '380px',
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Link2 size={16} color="#107C41" />
            <span>Insert Hyperlink (Ctrl+K)</span>
          </div>
          <button onClick={onClose} style={{ padding: '2px', borderRadius: '3px' }}>
            <X size={14} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>Text to display:</label>
            <input
              type="text"
              value={displayText}
              onChange={(e) => setDisplayText(e.target.value)}
              placeholder="e.g. Documentation"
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

          <div>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>Address / URL:</label>
            <input
              type="text"
              autoFocus
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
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

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
            {onRemove && initialUrl ? (
              <button
                type="button"
                onClick={() => {
                  onRemove();
                  onClose();
                }}
                style={{
                  padding: '5px 10px',
                  color: '#DC2626',
                  fontSize: '11px',
                }}
              >
                Remove Link
              </button>
            ) : (
              <div />
            )}

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={onClose}
                style={{ padding: '5px 12px', border: '1px solid var(--border-default)', borderRadius: '4px' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!url.trim()}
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
        </form>
      </div>
    </div>
  );
};
