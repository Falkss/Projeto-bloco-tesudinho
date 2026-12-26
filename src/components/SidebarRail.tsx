import React from 'react';
import {
  FileText,
  LogOut,
  Moon,
  Orbit,
  PanelLeftClose,
  PanelLeftOpen,
  PenSquare,
  Search,
  Settings,
  Sun,
} from 'lucide-react';
import { CONSTELLATIONS } from '../data/seedNotes';
import type { ConstellationId, NoteNode } from '../types/note';

interface SidebarRailProps {
  expanded: boolean;
  notes: NoteNode[];
  selectedId: string | null;
  theme: 'dark' | 'light';
  onToggleExpand: () => void;
  onSelectNote: (id: string | null) => void;
  onCreateNote: () => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  onSignOut: () => void;
  onToggleTheme: () => void;
}

const LIGHT_DOT_COLORS: Record<ConstellationId, string> = {
  polaris: '#52525B',
  orion: '#2563EB',
  vega: '#0284C7',
  lyra: '#7C3AED',
  antares: '#D97706',
};

export const SidebarRail: React.FC<SidebarRailProps> = ({
  expanded,
  notes,
  selectedId,
  theme,
  onToggleExpand,
  onSelectNote,
  onCreateNote,
  onOpenSearch,
  onOpenSettings,
  onSignOut,
  onToggleTheme,
}) => {
  const getDotColor = (cId: ConstellationId) =>
    theme === 'light' ? LIGHT_DOT_COLORS[cId] : CONSTELLATIONS[cId].color;

  return (
    <aside
      style={{
        width: expanded ? 248 : 56,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: expanded ? '14px 12px' : '14px 10px',
        transition: 'width 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
        flexShrink: 0,
        overflow: 'hidden',
      }}
    >
      {/* Top Section */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minHeight: 0, flex: 1 }}>
        {/* Brand Emblem + Collapse Toggle */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: expanded ? 'space-between' : 'center',
            gap: 8,
            paddingLeft: expanded ? 4 : 0,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              cursor: 'pointer',
            }}
            onClick={() => onSelectNote(null)}
            title="Ir para o mapa inicial"
          >
            {/* Minimalist Apple/Spline-style Concentric Ring Emblem */}
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: 'var(--primary-btn-bg)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: 'var(--primary-btn-text)',
                }}
              />
            </div>

            {expanded && (
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  letterSpacing: '-0.02em',
                  color: 'var(--text-primary)',
                  whiteSpace: 'nowrap',
                }}
              >
                Bloco de Notas
              </span>
            )}
          </div>

          {expanded && (
            <button
              type="button"
              className="apple-icon-btn"
              style={{ width: 30, height: 30 }}
              onClick={onToggleExpand}
              title="Recolher barra lateral"
            >
              <PanelLeftClose size={16} />
            </button>
          )}
        </div>

        {!expanded && (
          <button
            type="button"
            className="apple-icon-btn"
            style={{ width: 36, height: 36, margin: '0 auto' }}
            onClick={onToggleExpand}
            title="Expandir barra lateral"
          >
            <PanelLeftOpen size={16} />
          </button>
        )}

        {/* Primary Rail Actions */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
            alignItems: expanded ? 'stretch' : 'center',
          }}
        >
          <button
            type="button"
            onClick={onCreateNote}
            title="Novo arquivo"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: expanded ? 'flex-start' : 'center',
              gap: 10,
              height: 36,
              padding: expanded ? '0 12px' : 0,
              width: expanded ? '100%' : 36,
              borderRadius: expanded ? 12 : 10,
              border: '1px solid var(--glass-border)',
              background: 'var(--surface-subtle)',
              color: 'var(--text-primary)',
              fontFamily: 'var(--font-sans)',
              fontSize: 13,
              fontWeight: 500,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            <PenSquare size={15} />
            {expanded && <span>Novo arquivo</span>}
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            title="Buscar (⌘K)"
            className={expanded ? '' : 'apple-icon-btn'}
            style={
              expanded
                ? {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    height: 34,
                    padding: '0 12px',
                    borderRadius: 10,
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text-secondary)',
                    fontFamily: 'var(--font-sans)',
                    fontSize: 13,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }
                : { width: 36, height: 36 }
            }
          >
            <Search size={15} />
            {expanded && <span>Buscar arquivos</span>}
          </button>

          <button
            type="button"
            onClick={() => onSelectNote(null)}
            title="Mapa de Constelações"
            className={
              expanded ? '' : `apple-icon-btn ${selectedId === null ? 'active' : ''}`
            }
            style={
              expanded
                ? {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    height: 34,
                    padding: '0 12px',
                    borderRadius: 10,
                    border: 'none',
                    background: selectedId === null ? 'var(--active-bg)' : 'transparent',
                    color:
                      selectedId === null
                        ? 'var(--text-primary)'
                        : 'var(--text-secondary)',
                    fontFamily: 'var(--font-sans)',
                    fontSize: 13,
                    fontWeight: selectedId === null ? 500 : 400,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }
                : { width: 36, height: 36 }
            }
          >
            <Orbit size={15} />
            {expanded && <span>Mapa inicial</span>}
          </button>
        </div>

        {/* File List (visible when expanded, just like Reference Image 3) */}
        {expanded && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              marginTop: 6,
              minHeight: 0,
              flex: 1,
            }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: 'var(--text-tertiary)',
                padding: '4px 10px',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Arquivos
            </div>
            <div
              className="sleek-scroll"
              style={{
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
                paddingRight: 2,
              }}
            >
              {notes.map((n) => {
                const active = selectedId === n.id;
                const dotColor = getDotColor(n.constellation);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onSelectNote(n.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                      height: 32,
                      padding: '0 10px',
                      borderRadius: 9,
                      border: 'none',
                      background: active ? 'var(--active-bg)' : 'transparent',
                      color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                      fontFamily: 'var(--font-sans)',
                      fontSize: 12.5,
                      fontWeight: active ? 500 : 400,
                      cursor: 'pointer',
                      textAlign: 'left',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      flexShrink: 0,
                    }}
                  >
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        background: dotColor,
                        flexShrink: 0,
                      }}
                    />
                    <span
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {n.title || 'Sem título'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Controls: Theme, Settings, Sign Out */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          alignItems: expanded ? 'stretch' : 'center',
          paddingTop: 10,
          borderTop: '1px solid var(--divider)',
        }}
      >
        <button
          type="button"
          onClick={onOpenSettings}
          title="Configurações"
          className={expanded ? '' : 'apple-icon-btn'}
          style={
            expanded
              ? {
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  height: 34,
                  padding: '0 12px',
                  borderRadius: 10,
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--text-secondary)',
                  fontFamily: 'var(--font-sans)',
                  fontSize: 13,
                  cursor: 'pointer',
                  textAlign: 'left',
                }
              : { width: 36, height: 36 }
          }
        >
          <Settings size={15} />
          {expanded && <span>Configurações</span>}
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
          className={expanded ? '' : 'apple-icon-btn'}
          style={
            expanded
              ? {
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  height: 34,
                  padding: '0 12px',
                  borderRadius: 10,
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--text-secondary)',
                  fontFamily: 'var(--font-sans)',
                  fontSize: 13,
                  cursor: 'pointer',
                  textAlign: 'left',
                }
              : { width: 36, height: 36 }
          }
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          {expanded && (
            <span>{theme === 'dark' ? 'Modo claro' : 'Modo escuro'}</span>
          )}
        </button>

        <button
          type="button"
          onClick={onSignOut}
          title="Sair da conta"
          className={expanded ? '' : 'apple-icon-btn'}
          style={
            expanded
              ? {
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  height: 34,
                  padding: '0 12px',
                  borderRadius: 10,
                  border: 'none',
                  background: 'transparent',
                  color: '#EF4444',
                  fontFamily: 'var(--font-sans)',
                  fontSize: 13,
                  cursor: 'pointer',
                  textAlign: 'left',
                }
              : { width: 36, height: 36, color: '#EF4444' }
          }
        >
          <LogOut size={15} />
          {expanded && <span>Sair da conta</span>}
        </button>

        {expanded && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 12px 2px',
              fontSize: 11.5,
              color: 'var(--text-tertiary)',
            }}
          >
            <FileText size={12} />
            <span>{notes.length} arquivos salvos</span>
          </div>
        )}
      </div>
    </aside>
  );
};
