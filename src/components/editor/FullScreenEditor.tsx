import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Circle,
  Download,
  Image as ImageIcon,
  Link2,
  Maximize2,
  Minimize2,
  Moon,
  MousePointer2,
  Plus,
  Square,
  StickyNote,
  Sun,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { CONSTELLATIONS, CONSTELLATION_LIST } from '../../data/seedNotes';
import type {
  CanvasItem,
  CanvasItemType,
  ConstellationId,
  NoteNode,
} from '../../types/note';
import { FigmaCanvasLayer } from './FigmaCanvasLayer';
import { WordToolbar } from './WordToolbar';
import { EditorExtras, handleEditorKey, sanitize } from './EditorExtras';

interface FullScreenEditorProps {
  note: NoteNode;
  allNotes: NoteNode[];
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onBack: () => void;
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

function markdownishToHtml(text: string): string {
  if (!text.trim()) return '<p><br></p>';
  const escape = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return text
    .split('\n')
    .map((line) => {
      const l = escape(line)
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>');
      if (l.startsWith('### ')) return `<h3>${l.slice(4)}</h3>`;
      if (l.startsWith('## ')) return `<h2>${l.slice(3)}</h2>`;
      if (l.startsWith('# ')) return `<h1>${l.slice(2)}</h1>`;
      if (/^[-*]\s+/.test(l)) return `<li>${l.replace(/^[-*]\s+/, '')}</li>`;
      if (l.trim() === '') return '<p><br></p>';
      return `<p>${l}</p>`;
    })
    .join('');
}

export const FullScreenEditor: React.FC<FullScreenEditorProps> = ({
  note,
  allNotes,
  theme,
  onToggleTheme,
  onBack,
  onUpdate,
  onDelete,
  onSelectNote,
  onToggleLink,
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [pointerMode, setPointerMode] = useState<'text' | 'select'>('text');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [showConnections, setShowConnections] = useState(false);
  const [fullWidthPage, setFullWidthPage] = useState(false);

  const getDotColor = (cId: ConstellationId) =>
    theme === 'light' ? LIGHT_DOT_COLORS[cId] : CONSTELLATIONS[cId].color;

  // Sync HTML into contentEditable when switching to a different note
  useEffect(() => {
    if (!editorRef.current) return;
    const initialHtml = note.htmlContent ?? markdownishToHtml(note.content);
    if (editorRef.current.innerHTML !== initialHtml) {
      editorRef.current.innerHTML = initialHtml;
    }
  }, [note.id]);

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

  const stats = useMemo(() => {
    const trimmed = note.content.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = note.content.length;
    return { words, chars };
  }, [note.content]);

  const syncFromEditor = () => {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    const plain = editorRef.current.innerText || '';
    // [[Nome da nota]]: conecta assim que o "]]" é digitado
    const s = window.getSelection();
    const before = s?.anchorNode?.textContent?.slice(0, s.anchorOffset) ?? '';
    const name = before.match(/\[\[([^\[\]]+)\]\]$/)?.[1].replace(/\s+/g, ' ').trim().toLowerCase();
    const target = name ? allNotes.find((n) => n.id !== note.id && n.title.trim().toLowerCase() === name) : undefined;
    onUpdate({
      ...note,
      links: target && !note.links.includes(target.id) ? [...note.links, target.id] : note.links,
      htmlContent: html,
      content: plain,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleExec = (command: string, value?: string) => {
    setPointerMode('text');
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    syncFromEditor();
  };

  const handleInsertChecklist = () => {
    handleExec(
      'insertHTML',
      '<div style="display:flex;align-items:center;gap:8px;margin:4px 0;"><input type="checkbox" style="width:15px;height:15px;accent-color:#0071e3;" /> <span>Nova tarefa</span></div>'
    );
  };

  const handleInsertTable = () => {
    handleExec(
      'insertHTML',
      `<table style="width:100%;border-collapse:collapse;margin:12px 0;">
        <tr>
          <th style="border:1px solid var(--divider);padding:8px 12px;text-align:left;">Coluna 1</th>
          <th style="border:1px solid var(--divider);padding:8px 12px;text-align:left;">Coluna 2</th>
        </tr>
        <tr>
          <td style="border:1px solid var(--divider);padding:8px 12px;">Item A</td>
          <td style="border:1px solid var(--divider);padding:8px 12px;">Item B</td>
        </tr>
      </table><p><br></p>`
    );
  };

  const addCanvasItem = (type: CanvasItemType, src?: string) => {
    const existing = note.items ?? [];
    const maxZ = existing.reduce((m, i) => Math.max(m, i.zIndex), 1);
    const defaults: Record<
      CanvasItemType,
      { w: number; h: number; color: string; text?: string }
    > = {
      sticky: { w: 200, h: 160, color: '#FDE68A', text: 'Lembrete rápido...' },
      rect: { w: 220, h: 130, color: '#BFDBFE', text: 'Bloco' },
      circle: { w: 140, h: 140, color: '#DDD6FE', text: 'Ideia' },
      textbox: { w: 220, h: 70, color: 'transparent', text: 'Caixa de texto' },
      image: { w: 280, h: 200, color: 'transparent' },
      pdf: { w: 420, h: 520, color: 'transparent', text: 'Documento PDF' },
    };
    const cfg = defaults[type];
    const offset = (existing.length % 5) * 28;
    const newItem: CanvasItem = {
      id: `item-${Date.now().toString(36)}`,
      type,
      x: 40 + offset,
      y: 40 + offset,
      width: cfg.w,
      height: cfg.h,
      color: cfg.color,
      text: cfg.text,
      src,
      zIndex: maxZ + 1,
    };
    onUpdate({
      ...note,
      items: [...existing, newItem],
      updatedAt: new Date().toISOString(),
    });
    setPointerMode('select');
    setSelectedItemId(newItem.id);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        addCanvasItem(isPdf ? 'pdf' : 'image', reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleExport = () => {
    const title = note.title
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const htmlDoc = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>${title}</title></head><body style="font-family:system-ui,sans-serif;max-width:800px;margin:40px auto;line-height:1.6;"><h1>${title}</h1>${note.htmlContent ?? markdownishToHtml(note.content)}</body></html>`;
    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(note.title || 'nota').toLowerCase().replace(/[\\/:*?"<>|\s]+/g, '-')}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: 'var(--surface-bg)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* Top Workspace Header */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '12px 24px',
          borderBottom: '1px solid var(--divider)',
          background: 'var(--glass-bg)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          zIndex: 30,
        }}
      >
        {/* Left: Back to Constellation + Document Title */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            minWidth: 0,
            flex: 1,
          }}
        >
          <button
            type="button"
            className="apple-glass apple-pill-btn"
            style={{ height: 36, padding: '0 14px', color: 'var(--text-primary)' }}
            onClick={onBack}
          >
            <ArrowLeft size={15} />
            Constelações
          </button>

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
            placeholder="Título do documento..."
            style={{
              minWidth: 160,
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--text-primary)',
              fontFamily: 'var(--font-sans)',
              fontSize: 17,
              fontWeight: 600,
              letterSpacing: '-0.02em',
            }}
          />
        </div>

        {/* Center: Category Selector */}
        <div
          className="apple-glass no-scrollbar"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            height: 36,
            padding: '0 4px',
            borderRadius: 999,
            flexShrink: 0,
          }}
        >
          {CONSTELLATION_LIST.map((c) => {
            const active = c.id === note.constellation;
            const dotColor = getDotColor(c.id);
            return (
              <button
                key={c.id}
                type="button"
                className={`apple-pill-btn ${active ? 'active' : ''}`}
                style={{ height: 28, padding: '0 10px', fontSize: 12 }}
                onClick={() =>
                  onUpdate({
                    ...note,
                    constellation: c.id as ConstellationId,
                    updatedAt: new Date().toISOString(),
                  })
                }
              >
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    background: dotColor,
                  }}
                />
                {c.name}
              </button>
            );
          })}
        </div>

        {/* Right: Connections, Page Width, Theme, Export, Delete */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            flexShrink: 0,
            position: 'relative',
          }}
        >
          <button
            type="button"
            className={`apple-glass apple-pill-btn ${showConnections ? 'active' : ''}`}
            style={{ height: 36, padding: '0 12px', color: 'var(--text-primary)' }}
            onClick={() => setShowConnections((v) => !v)}
          >
            <Link2 size={14} style={{ color: getDotColor(note.constellation) }} />
            <span>Conexões ({connectedNotes.length})</span>
          </button>

          <button
            type="button"
            className="apple-glass apple-icon-btn"
            style={{ width: 36, height: 36 }}
            onClick={() => setFullWidthPage((v) => !v)}
            title={fullWidthPage ? 'Modo página centralizada' : 'Expandir largura total'}
          >
            {fullWidthPage ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>

          <button
            type="button"
            className="apple-glass apple-icon-btn"
            style={{ width: 36, height: 36 }}
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <button
            type="button"
            className="apple-glass apple-icon-btn"
            style={{ width: 36, height: 36 }}
            onClick={handleExport}
            title="Exportar documento (.html)"
          >
            <Download size={15} />
          </button>

          <button
            type="button"
            className="apple-glass apple-icon-btn"
            style={{ width: 36, height: 36, color: '#EF4444' }}
            onClick={() => onDelete(note.id)}
            title="Excluir arquivo"
          >
            <Trash2 size={15} />
          </button>

          {/* Connections Popover */}
          {showConnections && (
            <div
              className="apple-glass-elevated animate-modal-in"
              style={{
                position: 'absolute',
                top: 44,
                right: 0,
                width: 320,
                padding: 16,
                borderRadius: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                zIndex: 60,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 600 }}>
                  Arquivos conectados
                </span>
                <button
                  type="button"
                  className="apple-icon-btn"
                  style={{ width: 26, height: 26 }}
                  onClick={() => setShowConnections(false)}
                >
                  <X size={14} />
                </button>
              </div>

              {connectedNotes.length === 0 ? (
                <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>
                  Nenhuma conexão ainda.
                </span>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {connectedNotes.map((t) => (
                    <div
                      key={t.id}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '4px 10px',
                        borderRadius: 999,
                        background: 'var(--tag-bg)',
                        border: '1px solid var(--glass-border)',
                        fontSize: 12,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectNote(t.id);
                          setShowConnections(false);
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-primary)',
                          cursor: 'pointer',
                          font: 'inherit',
                        }}
                      >
                        {t.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleLink(note.id, t.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-tertiary)',
                          cursor: 'pointer',
                          display: 'flex',
                        }}
                      >
                        <X size={11} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {availableToLink.length > 0 && (
                <>
                  <div
                    style={{
                      fontSize: 11.5,
                      color: 'var(--text-secondary)',
                      borderTop: '1px solid var(--divider)',
                      paddingTop: 10,
                    }}
                  >
                    Adicionar conexão:
                  </div>
                  <div
                    className="sleek-scroll"
                    style={{
                      maxHeight: 130,
                      overflowY: 'auto',
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 6,
                    }}
                  >
                    {availableToLink.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onToggleLink(note.id, t.id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '4px 10px',
                          borderRadius: 999,
                          border: '1px solid var(--glass-border)',
                          background: 'var(--glass-sub)',
                          color: 'var(--text-primary)',
                          fontSize: 12,
                          cursor: 'pointer',
                        }}
                      >
                        <Plus size={11} />
                        {t.title}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Word-Style Formatting Toolbar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          padding: '10px 24px',
          borderBottom: '1px solid var(--divider)',
          gap: 8,
          position: 'relative',
          zIndex: 40,
        }}
      >
        <WordToolbar
          onExec={handleExec}
          onInsertChecklist={handleInsertChecklist}
          onInsertTable={handleInsertTable}
        />
        <EditorExtras editorRef={editorRef} title={note.title} onChange={syncFromEditor} />
      </div>

      {/* Full-Screen Document + Figma Canvas Workspace */}
      <main
        className="sleek-scroll"
        style={{
          flex: 1,
          overflowY: 'auto',
          position: 'relative',
          padding: '28px 24px 100px',
          display: 'flex',
          justifyContent: 'center',
        }}
        onClick={() => {
          if (pointerMode === 'select') {
            setSelectedItemId(null);
          }
        }}
      >
        <div
          className="apple-glass"
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: fullWidthPage ? '100%' : 940,
            minHeight: 'calc(100vh - 230px)',
            borderRadius: 22,
            padding: '44px 56px 120px',
            transition: 'max-width 0.25s ease',
          }}
        >
          {/* Word-grade Rich Text Area */}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            className="word-editor-surface"
            onInput={syncFromEditor}
            onKeyDown={(e) => handleEditorKey(e, syncFromEditor)}
            onPaste={(e) => {
              const html = e.clipboardData.getData('text/html');
              if (!html) return;
              e.preventDefault();
              document.execCommand('insertHTML', false, sanitize(html));
              syncFromEditor();
            }}
            onClick={(e) => {
              // innerHTML não guarda o estado do checkbox: grava como atributo
              const el = e.target as HTMLInputElement;
              const link = (e.target as HTMLElement).closest('a');
              if (link && (e.ctrlKey || e.metaKey)) window.open(link.href, '_blank', 'noopener');
              if (el.type === 'checkbox') {
                el.toggleAttribute('checked', el.checked);
                syncFromEditor();
              }
            }}
            onFocus={() => {
              setPointerMode('text');
              setSelectedItemId(null);
            }}
            style={{
              minHeight: 'calc(100vh - 340px)',
              outline: 'none',
              userSelect: 'text',
              position: 'relative',
              zIndex: 5,
            }}
          />

          {/* Figma-style Interactive Items Layer */}
          <FigmaCanvasLayer
            items={note.items ?? []}
            selectedItemId={selectedItemId}
            pointerMode={pointerMode}
            onSelectItem={(id) => {
              setSelectedItemId(id);
              if (id) setPointerMode('select');
            }}
            onChangeItems={(items) =>
              onUpdate({
                ...note,
                items,
                updatedAt: new Date().toISOString(),
              })
            }
          />
        </div>
      </main>

      {/* Bottom Bar: Word Stats + Figma-style Tool Dock (never overlaps) */}
      <div
        style={{
          position: 'absolute',
          bottom: 16,
          left: 20,
          right: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          pointerEvents: 'none',
          zIndex: 35,
        }}
      >
        <div
          className="apple-glass"
          style={{
            pointerEvents: 'auto',
            height: 36,
            padding: '0 14px',
            borderRadius: 999,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 12,
            color: 'var(--text-secondary)',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          <span>
            <strong style={{ color: 'var(--text-primary)' }}>{stats.words}</strong>{' '}
            palavras ·{' '}
            <strong style={{ color: 'var(--text-primary)' }}>{stats.chars}</strong>{' '}
            caracteres
          </span>
        </div>

        <div
          className="apple-glass-elevated no-scrollbar"
          style={{
            pointerEvents: 'auto',
            height: 44,
            padding: '0 6px',
            borderRadius: 999,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            overflowX: 'auto',
            maxWidth: '100%',
          }}
        >
          <button
            type="button"
            className={`apple-pill-btn ${pointerMode === 'text' ? 'active' : ''}`}
            style={{ height: 34, padding: '0 12px' }}
            onClick={() => {
              setPointerMode('text');
              setSelectedItemId(null);
              editorRef.current?.focus();
            }}
            title="Modo Texto (digitar no documento)"
          >
            <Type size={14} />
            Texto
          </button>

          <button
            type="button"
            className={`apple-pill-btn ${pointerMode === 'select' ? 'active' : ''}`}
            style={{ height: 34, padding: '0 12px' }}
            onClick={() => setPointerMode('select')}
            title="Modo Selecionar / Mover itens"
          >
            <MousePointer2 size={14} />
            Mover
          </button>

          <div
            style={{
              width: 1,
              height: 18,
              background: 'var(--divider)',
              margin: '0 4px',
              flexShrink: 0,
            }}
          />

          <button
            type="button"
            className="apple-pill-btn"
            style={{ height: 34, padding: '0 11px' }}
            onClick={() => addCanvasItem('sticky')}
            title="Adicionar Post-it"
          >
            <StickyNote size={14} style={{ color: '#F59E0B' }} />
            Post-it
          </button>

          <button
            type="button"
            className="apple-pill-btn"
            style={{ height: 34, padding: '0 11px' }}
            onClick={() => addCanvasItem('textbox')}
            title="Adicionar Caixa de Texto livre"
          >
            <Type size={14} style={{ color: '#3B82F6' }} />
            Caixa
          </button>

          <button
            type="button"
            className="apple-pill-btn"
            style={{ height: 34, padding: '0 11px' }}
            onClick={() => addCanvasItem('rect')}
            title="Adicionar Retângulo"
          >
            <Square size={14} style={{ color: '#60A5FA' }} />
            Forma
          </button>

          <button
            type="button"
            className="apple-pill-btn"
            style={{ height: 34, padding: '0 11px' }}
            onClick={() => addCanvasItem('circle')}
            title="Adicionar Círculo"
          >
            <Circle size={14} style={{ color: '#A78BFA' }} />
            Círculo
          </button>

          <button
            type="button"
            className="apple-pill-btn"
            style={{ height: 34, padding: '0 11px' }}
            onClick={() => fileInputRef.current?.click()}
            title="Inserir Imagem ou PDF"
          >
            <ImageIcon size={14} style={{ color: '#10B981' }} />
            Mídia / PDF
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,application/pdf,.pdf"
            onChange={handleImageUpload}
            style={{ display: 'none' }}
          />
        </div>

        <div style={{ width: 1, flexShrink: 0 }} />
      </div>
    </div>
  );
};
