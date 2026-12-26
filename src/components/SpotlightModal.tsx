import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Plus, Search } from 'lucide-react';
import { CONSTELLATIONS } from '../data/seedNotes';
import type { ConstellationId, NoteNode } from '../types/note';

interface SpotlightModalProps {
  isOpen: boolean;
  notes: NoteNode[];
  theme: 'dark' | 'light';
  onClose: () => void;
  onSelectNote: (id: string) => void;
  onCreateNote: (title: string) => void;
}

const LIGHT_DOT_COLORS: Record<ConstellationId, string> = {
  polaris: '#475569',
  orion: '#2563EB',
  vega: '#0284C7',
  lyra: '#7C3AED',
  antares: '#D97706',
};

export const SpotlightModal: React.FC<SpotlightModalProps> = ({
  isOpen,
  notes,
  theme,
  onClose,
  onSelectNote,
  onCreateNote,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return notes.slice(0, 8);
    return notes
      .filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q)) ||
          CONSTELLATIONS[n.constellation].name.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [notes, query]);

  if (!isOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (results[activeIndex]) {
        onSelectNote(results[activeIndex].id);
        onClose();
      } else if (query.trim()) {
        onCreateNote(query.trim());
        onClose();
      }
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'var(--overlay-scrim)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '14vh',
        zIndex: 60,
      }}
    >
      <div
        className="apple-glass-elevated animate-modal-in"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        style={{
          width: 'min(540px, calc(100vw - 32px))',
          borderRadius: 20,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '16px 20px',
            borderBottom: '1px solid var(--divider)',
          }}
        >
          <Search size={18} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Buscar arquivos, categorias ou #tags..."
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--text-primary)',
              fontFamily: 'var(--font-sans)',
              fontSize: 15.5,
              letterSpacing: '-0.01em',
            }}
          />
          <kbd
            style={{
              fontSize: 11,
              padding: '3px 8px',
              borderRadius: 6,
              background: 'var(--tag-bg)',
              color: 'var(--text-secondary)',
              fontFamily: 'var(--font-mono)',
            }}
          >
            ESC
          </kbd>
        </div>

        <div
          className="sleek-scroll"
          style={{
            maxHeight: 340,
            overflowY: 'auto',
            padding: 8,
          }}
        >
          {results.length === 0 ? (
            <button
              type="button"
              onClick={() => {
                if (query.trim()) {
                  onCreateNote(query.trim());
                  onClose();
                }
              }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 14px',
                borderRadius: 12,
                border: 'none',
                background: 'rgba(0, 113, 227, 0.12)',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-sans)',
                fontSize: 14,
                cursor: 'pointer',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Plus size={16} style={{ color: 'var(--accent-blue)' }} />
                Criar novo arquivo: <strong>{query}</strong>
              </span>
              <CornerDownLeft size={14} style={{ color: 'var(--text-secondary)' }} />
            </button>
          ) : (
            results.map((item, idx) => {
              const meta = CONSTELLATIONS[item.constellation];
              const dotColor =
                theme === 'light' ? LIGHT_DOT_COLORS[item.constellation] : meta.color;
              const isActive = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onSelectNote(item.id);
                    onClose();
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderRadius: 12,
                    border: 'none',
                    background: isActive ? 'var(--hover-bg)' : 'transparent',
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-sans)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'background 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: dotColor,
                        flexShrink: 0,
                      }}
                    />
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 500 }}>
                        {item.title || 'Sem título'}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                        {meta.name}
                        {item.tags.length > 0 &&
                          ` · ${item.tags.map((t) => `#${t}`).join(' ')}`}
                      </div>
                    </div>
                  </div>
                  {isActive && (
                    <CornerDownLeft
                      size={14}
                      style={{ color: 'var(--text-secondary)' }}
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
