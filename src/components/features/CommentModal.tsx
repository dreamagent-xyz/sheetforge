import React, { useState } from 'react';
import { X, MessageSquareQuote } from 'lucide-react';

interface CommentModalProps {
  initialText: string;
  author?: string;
  onClose: () => void;
  onSave: (text: string) => void;
  onDelete?: () => void;
}

export const CommentModal: React.FC<CommentModalProps> = ({
  initialText,
  author = 'Author',
  onClose,
  onSave,
  onDelete,
}) => {
  const [text, setText] = useState(initialText);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(text.trim());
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
          width: '360px',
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
            <MessageSquareQuote size={16} color="#107C41" />
            <span>Cell Note / Comment</span>
          </div>
          <button onClick={onClose} style={{ padding: '2px', borderRadius: '3px' }}>
            <X size={14} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Author: {author}</span>
            <textarea
              autoFocus
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type note content here..."
              style={{
                width: '100%',
                marginTop: '6px',
                padding: '8px',
                border: '1px solid var(--border-default)',
                borderRadius: '4px',
                backgroundColor: 'var(--bg-app)',
                color: 'var(--text-primary)',
                fontFamily: 'Segoe UI, sans-serif',
                fontSize: '12px',
                resize: 'vertical',
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {onDelete && initialText ? (
              <button
                type="button"
                onClick={() => {
                  onDelete();
                  onClose();
                }}
                style={{ color: '#DC2626', fontSize: '11px' }}
              >
                Delete Note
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
                style={{
                  padding: '5px 16px',
                  backgroundColor: '#107C41',
                  color: '#FFFFFF',
                  borderRadius: '4px',
                  fontWeight: 600,
                }}
              >
                Save Note
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
