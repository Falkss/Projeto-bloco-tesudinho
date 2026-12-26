import React, { useMemo, useState } from 'react';
import { Check, Link2, Plus, Tag, Trash2, X } from 'lucide-react';
import { CONSTELLATIONS, CONSTELLATION_LIST } from '../data/seedNotes';
import type { ConstellationId, NoteNode } from '../types/note';

interface NoteInspectorProps {
  note: NoteNode;
  allNotes: NoteNode[];
  theme: 'dark' | 'light';
  onClose: () => void;
  onUpdate: (updated: NoteNode) => void;
  onDelete: (id: string) => void;
  onSelectNote: (id: string) => void;
  onToggleLink: (sourceId: string, targetId: string) => void;
}

const LIGHT_DOT_COLORS: Record<ConstellationId, string> = {
  polaris: '#475569',
  orion: '#2563EB',
  vega: '#0284C7',
  lyra: '#7C3AED',
  antares: '#D97706',
};

export const NoteInspector: React.FC<NoteInspectorProps> = ({
  note,
  allNotes,
  theme,
  onClose,
  onUpdate,
  onDelete,
  onSelectNote,
  onToggleLink,
}) => {
  const [newTag, setNewTag] = useState('');
  const [showLinkPicker, setShowLinkPicker] = useState(false);

  const getDotColor = (cId: ConstellationId) =>
    theme === 'light' ? LIGHT_DOT_COLORS[cId] : CONSTELLATIONS[cId].color;

  const connectedNotes = useMemo(() => {
    return allNotes.filter(
      (other) =>
        other.id !== note.id &&
        (note.links.includes(other.id) || other.links.includes(note.id))
    );
  }, [allNotes, note]);

  const availableToLink = useMemo(() => {
    const connectedIds = new Set(connectedNotes.map((n) => n.id));
    return allNotes.filter((n) => n.id !== note.id && !connectedIds.has(n.id));
  }, [allNotes, connectedNotes, note.id]);

  const wordCount = useMemo(() => {
    const trimmed = note.content.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [note.content]);

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTag.trim().toLowerCase().replace(/^#/, '');
    if (cleaned && !note.tags.includes(cleaned)) {
      onUpdate({
        ...note,
        tags: [...note.tags, cleaned],
        updatedAt: new Date().toISOString(),
      });
    }
    setNewTag('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    onUpdate({
      ...note,
      tags: note.tags.filter((t) => t !== tagToRemove),
      updatedAt: new Date().toISOString(),
    });
  };

  const activeColor = getDotColor(note.constellation);

  return (
    <aside
      className="apple-glass-elevated animate-panel-in"
      style={{
        position: 'fixed',
        top: 78,
        right: 24,
        bottom: 24,
        width: 'min(465px, calc(100vw - 48px))',
        borderRadius: 24,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        zIndex: 30,
      }}
    >
      {/* Top Bar: Category + Close/Delete */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '14px 18px',
          borderBottom: '1px solid var(--divider)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            flexWrap: 'wrap',
            minWidth: 0,
            flex: 1,
          }}
        >
          {CONSTELLATION_LIST.map((c) => {
            const active = c.id === note.constellation;
            const dotColor = getDotColor(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() =>
                  onUpdate({
                    ...note,
                    constellation: c.id as ConstellationId,
                    updatedAt: new Date().toISOString(),
                  })
                }
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  height: 26,
                  padding: '0 8px',
                  borderRadius: 999,
                  border: active
                    ? `1px solid ${dotColor}55`
                    : '1px solid transparent',
                  background: active ? `${dotColor}18` : 'transparent',
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  fontFamily: 'var(--font-sans)',
                  fontSize: 11.5,
                  fontWeight: active ? 600 : 500,
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                  transition: 'all 0.18s ease',
                }}
              >
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    background: dotColor,
                    flexShrink: 0,
                  }}
                />
                <span>{c.name}</span>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          <button
            type="button"
            className="apple-icon-btn"
            onClick={() => onDelete(note.id)}
            title="Excluir arquivo"
            style={{ color: '#EF4444' }}
          >
            <Trash2 size={15} />
          </button>
          <button
            type="button"
            className="apple-icon-btn"
            onClick={onClose}
            title="Fechar"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Main Note Body */}
      <div
        className="sleek-scroll"
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '22px 22px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <input
          type="text"
          value={note.title}
          onChange={(e) =>
            onUpdate({
              ...note,
              title: e.target.value,
              updatedAt: new Date().toISOString(),
            })
          }
          placeholder="Título da nota..."
          style={{
            width: '100%',
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-sans)',
            fontSize: 22,
            fontWeight: 600,
            letterSpacing: '-0.025em',
          }}
        />

        {/* Tags Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 6,
          }}
        >
          <Tag size={12} style={{ color: 'var(--text-tertiary)', marginRight: 2 }} />
          {note.tags.map((tag) => (
            <span
              key={tag}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '3px 9px',
                borderRadius: 999,
                background: 'var(--tag-bg)',
                border: '1px solid var(--glass-border)',
                fontSize: 11.5,
                color: 'var(--text-secondary)',
              }}
            >
              #{tag}
              <button
                type="button"
                onClick={() => handleRemoveTag(tag)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-tertiary)',
                  cursor: 'pointer',
                  display: 'flex',
                  padding: 0,
                }}
              >
                <X size={10} />
              </button>
            </span>
          ))}
          <form onSubmit={handleAddTag} style={{ display: 'inline-flex' }}>
            <input
              type="text"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              placeholder="+ adicionar tag"
              style={{
                width: 96,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: 'var(--text-secondary)',
                fontSize: 11.5,
                fontFamily: 'var(--font-sans)',
              }}
            />
          </form>
        </div>

        {/* Clean Editor */}
        <textarea
          value={note.content}
          onChange={(e) =>
            onUpdate({
              ...note,
              content: e.target.value,
              updatedAt: new Date().toISOString(),
            })
          }
          placeholder="Comece a escrever sua nota aqui..."
          style={{
            flex: 1,
            minHeight: 220,
            width: '100%',
            resize: 'none',
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-sans)',
            fontSize: 14.5,
            lineHeight: 1.65,
            userSelect: 'text',
          }}
        />
      </div>

      {/* Connected Notes Section */}
      <div
        style={{
          padding: '16px 20px',
          borderTop: '1px solid var(--divider)',
          background: 'var(--glass-sub)',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 11.5,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              color: 'var(--text-secondary)',
            }}
          >
            <Link2 size={12} style={{ color: activeColor }} />
            Conexões ({connectedNotes.length})
          </span>

          <button
            type="button"
            className="apple-pill-btn"
            style={{ height: 28, padding: '0 10px', fontSize: 12 }}
            onClick={() => setShowLinkPicker((v) => !v)}
          >
            <Plus size={12} />
            Conectar
          </button>
        </div>

        {showLinkPicker && (
          <div
            className="sleek-scroll"
            style={{
              maxHeight: 116,
              overflowY: 'auto',
              display: 'flex',
              flexWrap: 'wrap',
              gap: 6,
              padding: 10,
              borderRadius: 12,
              background: 'var(--tag-bg)',
              border: '1px solid var(--glass-border)',
            }}
          >
            {availableToLink.length === 0 ? (
              <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>
                Todos os arquivos já estão conectados.
              </span>
            ) : (
              availableToLink.map((target) => {
                const dotColor = getDotColor(target.constellation);
                return (
                  <button
                    key={target.id}
                    type="button"
                    onClick={() => {
                      onToggleLink(note.id, target.id);
                      setShowLinkPicker(false);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '5px 10px',
                      borderRadius: 999,
                      border: '1px solid var(--glass-border)',
                      background: 'var(--glass-bg)',
                      color: 'var(--text-primary)',
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        background: dotColor,
                      }}
                    />
                    {target.title || 'Sem título'}
                  </button>
                );
              })
            )}
          </div>
        )}

        {connectedNotes.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {connectedNotes.map((target) => {
              const dotColor = getDotColor(target.constellation);
              return (
                <div
                  key={target.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '4px 8px 4px 10px',
                    borderRadius: 999,
                    background: `${dotColor}16`,
                    border: `1px solid ${dotColor}40`,
                    fontSize: 12,
                    color: 'var(--text-primary)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onSelectNote(target.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      background: 'none',
                      border: 'none',
                      color: 'inherit',
                      font: 'inherit',
                      cursor: 'pointer',
                    }}
                  >
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        background: dotColor,
                      }}
                    />
                    {target.title || 'Sem título'}
                  </button>
                  <button
                    type="button"
                    title="Remover conexão"
                    onClick={() => onToggleLink(note.id, target.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-tertiary)',
                      cursor: 'pointer',
                      display: 'flex',
                      padding: 2,
                    }}
                  >
                    <X size={11} />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 11.5,
            color: 'var(--text-tertiary)',
          }}
        >
          <span>{wordCount} palavras</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Check size={11} />
            Salvo automaticamente
          </span>
        </div>
      </div>
    </aside>
  );
};
