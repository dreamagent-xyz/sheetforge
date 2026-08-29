import React, { useState } from 'react';
import { Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import { Worksheet } from '../../types/spreadsheet';

interface SheetTabsProps {
  sheets: Worksheet[];
  activeSheetId: string;
  onSelectSheet: (sheetId: string) => void;
  onAddSheet: () => void;
  onRenameSheet: (sheetId: string, newName: string) => void;
  onDeleteSheet: (sheetId: string) => void;
  onDuplicateSheet: (sheetId: string) => void;
  onChangeTabColor: (sheetId: string, color: string) => void;
  onMoveSheet?: (sheetId: string, direction: 'left' | 'right') => void;
}

export const SheetTabs: React.FC<SheetTabsProps> = ({
  sheets,
  activeSheetId,
  onSelectSheet,
  onAddSheet,
  onRenameSheet,
  onDeleteSheet,
  onDuplicateSheet,
  onChangeTabColor,
  onMoveSheet,
}) => {
  const [editingSheetId, setEditingSheetId] = useState<string | null>(null);
  const [tempName, setTempName] = useState('');
  const [tabContextMenu, setTabContextMenu] = useState<{ sheetId: string; x: number; y: number } | null>(null);

  const startRename = (sheet: Worksheet) => {
    setEditingSheetId(sheet.id);
    setTempName(sheet.name);
    setTabContextMenu(null);
  };

  const commitRename = () => {
    if (editingSheetId && tempName.trim()) {
      onRenameSheet(editingSheetId, tempName.trim());
    }
    setEditingSheetId(null);
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        height: '32px',
        backgroundColor: 'var(--bg-surface)',
        borderTop: '1px solid var(--border-default)',
        padding: '0 4px',
        userSelect: 'none',
        position: 'relative',
        zIndex: 40,
      }}
      onClick={() => setTabContextMenu(null)}
    >
      {/* Scroll left/right chevrons for many tabs */}
      <button style={{ width: '24px', height: '24px', color: 'var(--text-muted)' }} title="Scroll sheets left">
        <ChevronLeft size={16} />
      </button>
      <button style={{ width: '24px', height: '24px', color: 'var(--text-muted)' }} title="Scroll sheets right">
        <ChevronRight size={16} />
      </button>

      {/* Add new sheet button */}
      <button
        onClick={onAddSheet}
        style={{
          width: '26px',
          height: '26px',
          borderRadius: '4px',
          color: 'var(--text-primary)',
          marginRight: '8px',
        }}
        title="Add Worksheet"
      >
        <Plus size={16} />
      </button>

      {/* Sheet Tabs List */}
      <div style={{ display: 'flex', alignItems: 'flex-end', height: '100%', gap: '2px', overflowX: 'auto' }}>
        {sheets.map((sheet) => {
          const isActive = sheet.id === activeSheetId;
          const isEditingThis = editingSheetId === sheet.id;

          return (
            <div
              key={sheet.id}
              onClick={() => onSelectSheet(sheet.id)}
              onDoubleClick={() => startRename(sheet)}
              onContextMenu={(e) => {
                e.preventDefault();
                setTabContextMenu({ sheetId: sheet.id, x: e.clientX, y: e.clientY });
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                height: '28px',
                padding: '0 16px',
                fontSize: '11px',
                fontWeight: isActive ? 600 : 500,
                color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                backgroundColor: isActive ? 'var(--bg-grid)' : 'var(--bg-surface)',
                borderTop: isActive ? '2px solid #107C41' : '1px solid var(--border-subtle)',
                borderLeft: '1px solid var(--border-subtle)',
                borderRight: '1px solid var(--border-subtle)',
                borderBottom: isActive ? 'none' : '1px solid var(--border-default)',
                borderTopLeftRadius: '3px',
                borderTopRightRadius: '3px',
                cursor: 'pointer',
                borderBottomColor: sheet.tabColor || (isActive ? 'transparent' : 'var(--border-default)'),
                borderBottomWidth: sheet.tabColor ? '3px' : '1px',
                transition: 'background-color 0.1s',
              }}
            >
              {isEditingThis ? (
                <input
                  type="text"
                  value={tempName}
                  autoFocus
                  onChange={(e) => setTempName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitRename();
                    if (e.key === 'Escape') setEditingSheetId(null);
                  }}
                  onBlur={commitRename}
                  style={{
                    width: '70px',
                    height: '18px',
                    fontSize: '11px',
                    padding: '0 2px',
                    border: '1px solid #107C41',
                    borderRadius: '2px',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                  }}
                />
              ) : (
                sheet.name
              )}
            </div>
          );
        })}
      </div>

      {/* Tab Context Menu */}
      {tabContextMenu && (
        <div
          style={{
            position: 'fixed',
            left: `${tabContextMenu.x}px`,
            top: `${tabContextMenu.y - 120}px`,
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-default)',
            borderRadius: '6px',
            boxShadow: 'var(--shadow-flyout)',
            padding: '4px 0',
            zIndex: 9999,
            minWidth: '150px',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            style={{ width: '100%', padding: '6px 12px', textAlign: 'left', fontSize: '12px' }}
            onClick={() => {
              const target = sheets.find((s) => s.id === tabContextMenu.sheetId);
              if (target) startRename(target);
            }}
          >
            Rename
          </button>
          <button
            style={{ width: '100%', padding: '6px 12px', textAlign: 'left', fontSize: '12px' }}
            onClick={() => {
              onDuplicateSheet(tabContextMenu.sheetId);
              setTabContextMenu(null);
            }}
          >
            Duplicate
          </button>
          {onMoveSheet && (
            <>
              <button
                style={{ width: '100%', padding: '6px 12px', textAlign: 'left', fontSize: '12px' }}
                onClick={() => {
                  onMoveSheet(tabContextMenu.sheetId, 'left');
                  setTabContextMenu(null);
                }}
              >
                ← Move Left
              </button>
              <button
                style={{ width: '100%', padding: '6px 12px', textAlign: 'left', fontSize: '12px' }}
                onClick={() => {
                  onMoveSheet(tabContextMenu.sheetId, 'right');
                  setTabContextMenu(null);
                }}
              >
                → Move Right
              </button>
            </>
          )}
          <button
            style={{ width: '100%', padding: '6px 12px', textAlign: 'left', fontSize: '12px' }}
            onClick={() => {
              onChangeTabColor(tabContextMenu.sheetId, '#107C41');
              setTabContextMenu(null);
            }}
          >
            Green Tab Color
          </button>
          <button
            style={{ width: '100%', padding: '6px 12px', textAlign: 'left', fontSize: '12px' }}
            onClick={() => {
              onChangeTabColor(tabContextMenu.sheetId, '#2563EB');
              setTabContextMenu(null);
            }}
          >
            Blue Tab Color
          </button>
          <button
            style={{ width: '100%', padding: '6px 12px', textAlign: 'left', fontSize: '12px' }}
            onClick={() => {
              onChangeTabColor(tabContextMenu.sheetId, '#DC2626');
              setTabContextMenu(null);
            }}
          >
            Red Tab Color
          </button>
          <div style={{ height: '1px', background: 'var(--border-subtle)', margin: '4px 0' }} />
          <button
            style={{ width: '100%', padding: '6px 12px', textAlign: 'left', fontSize: '12px', color: '#DC2626' }}
            onClick={() => {
              onDeleteSheet(tabContextMenu.sheetId);
              setTabContextMenu(null);
            }}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
};
