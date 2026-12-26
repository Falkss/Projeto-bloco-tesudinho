import React from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  CheckSquare,
  Highlighter,
  Italic,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Table,
  Underline,
  Undo2,
} from 'lucide-react';

interface WordToolbarProps {
  onExec: (command: string, value?: string) => void;
  onInsertChecklist: () => void;
  onInsertTable: () => void;
}

const FONT_OPTIONS = [
  { label: 'Padrão (Inter)', value: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif' },
  { label: 'Roboto', value: 'Roboto, sans-serif' },
  { label: 'Open Sans', value: '"Open Sans", sans-serif' },
  { label: 'Poppins', value: 'Poppins, sans-serif' },
  { label: 'Montserrat', value: 'Montserrat, sans-serif' },
  { label: 'Lato', value: 'Lato, sans-serif' },
  { label: 'Nunito', value: 'Nunito, sans-serif' },
  { label: 'Plus Jakarta Sans', value: '"Plus Jakarta Sans", sans-serif' },
  { label: 'DM Sans', value: '"DM Sans", sans-serif' },
  { label: 'Merriweather (Serif)', value: 'Merriweather, Georgia, serif' },
  { label: 'Playfair Display', value: '"Playfair Display", Georgia, serif' },
  { label: 'Lora (Serif)', value: 'Lora, Georgia, serif' },
  { label: 'JetBrains Mono', value: '"JetBrains Mono", monospace' },
  { label: 'Fira Code', value: '"Fira Code", monospace' },
  { label: 'Source Code Pro', value: '"Source Code Pro", monospace' },
];

const BLOCK_OPTIONS = [
  { label: 'Texto normal', value: 'P' },
  { label: 'Título 1', value: 'H1' },
  { label: 'Título 2', value: 'H2' },
  { label: 'Título 3', value: 'H3' },
  { label: 'Citação', value: 'BLOCKQUOTE' },
];

const SIZE_OPTIONS = [
  { label: '12', value: '2' },
  { label: '14', value: '3' },
  { label: '16', value: '4' },
  { label: '20', value: '5' },
  { label: '26', value: '6' },
  { label: '34', value: '7' },
];

export const WordToolbar: React.FC<WordToolbarProps> = ({
  onExec,
  onInsertChecklist,
  onInsertTable,
}) => {
  const selectStyle: React.CSSProperties = {
    height: 30,
    padding: '0 8px',
    borderRadius: 8,
    border: '1px solid var(--glass-border)',
    background: 'var(--glass-sub)',
    color: 'var(--text-primary)',
    fontFamily: 'var(--font-sans)',
    fontSize: 12,
    outline: 'none',
    cursor: 'pointer',
  };

  const divider = (
    <div
      style={{
        width: 1,
        height: 18,
        background: 'var(--divider)',
        margin: '0 4px',
        flexShrink: 0,
      }}
    />
  );

  return (
    <div
      className="apple-glass no-scrollbar"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 3,
        padding: '6px 12px',
        borderRadius: 14,
        overflowX: 'auto',
        maxWidth: '100%',
      }}
      onMouseDown={(e) => {
        // Prevent losing editor text selection when clicking toolbar buttons
        const tag = (e.target as HTMLElement).tagName;
        if (tag !== 'SELECT' && tag !== 'INPUT') {
          e.preventDefault();
        }
      }}
    >
      {/* Undo / Redo */}
      <button
        type="button"
        className="apple-icon-btn"
        style={{ width: 30, height: 30 }}
        title="Desfazer (Ctrl+Z)"
        onClick={() => onExec('undo')}
      >
        <Undo2 size={14} />
      </button>
      <button
        type="button"
        className="apple-icon-btn"
        style={{ width: 30, height: 30 }}
        title="Refazer (Ctrl+Y)"
        onClick={() => onExec('redo')}
      >
        <Redo2 size={14} />
      </button>

      {divider}

      {/* Block Style */}
      <select
        style={selectStyle}
        defaultValue="P"
        title="Estilo do parágrafo"
        onChange={(e) => onExec('formatBlock', e.target.value)}
      >
        {BLOCK_OPTIONS.map((opt) => (
          <option
            key={opt.value}
            value={opt.value}
            style={{ background: '#1c1f2b', color: '#f5f5f7' }}
          >
            {opt.label}
          </option>
        ))}
      </select>

      {/* Font Family */}
      <select
        style={selectStyle}
        defaultValue={FONT_OPTIONS[0].value}
        title="Fonte"
        onChange={(e) => onExec('fontName', e.target.value)}
      >
        {FONT_OPTIONS.map((opt) => (
          <option
            key={opt.label}
            value={opt.value}
            style={{ background: '#1c1f2b', color: '#f5f5f7' }}
          >
            {opt.label}
          </option>
        ))}
      </select>

      {/* Font Size */}
      <select
        style={{ ...selectStyle, width: 58 }}
        defaultValue="3"
        title="Tamanho da fonte"
        onChange={(e) => onExec('fontSize', e.target.value)}
      >
        {SIZE_OPTIONS.map((opt) => (
          <option
            key={opt.value}
            value={opt.value}
            style={{ background: '#1c1f2b', color: '#f5f5f7' }}
          >
            {opt.label}
          </option>
        ))}
      </select>

      {divider}

      {/* Inline Formatting */}
      <button
        type="button"
        className="apple-icon-btn"
        style={{ width: 30, height: 30 }}
        title="Negrito (Ctrl+B)"
        onClick={() => onExec('bold')}
      >
        <Bold size={14} />
      </button>
      <button
        type="button"
        className="apple-icon-btn"
        style={{ width: 30, height: 30 }}
        title="Itálico (Ctrl+I)"
        onClick={() => onExec('italic')}
      >
        <Italic size={14} />
      </button>
      <button
        type="button"
        className="apple-icon-btn"
        style={{ width: 30, height: 30 }}
        title="Sublinhado (Ctrl+U)"
        onClick={() => onExec('underline')}
      >
        <Underline size={14} />
      </button>
      <button
        type="button"
        className="apple-icon-btn"
        style={{ width: 30, height: 30 }}
        title="Tachado"
        onClick={() => onExec('strikeThrough')}
      >
        <Strikethrough size={14} />
      </button>

      {/* Text Color & Highlight */}
      <label
        className="apple-icon-btn"
        style={{ width: 30, height: 30, position: 'relative', cursor: 'pointer' }}
        title="Cor do texto"
      >
        <span style={{ fontSize: 13, fontWeight: 700, borderBottom: '2px solid #3B82F6' }}>
          A
        </span>
        <input
          type="color"
          defaultValue="#3B82F6"
          onChange={(e) => onExec('foreColor', e.target.value)}
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0,
            cursor: 'pointer',
          }}
        />
      </label>

      <label
        className="apple-icon-btn"
        style={{ width: 30, height: 30, position: 'relative', cursor: 'pointer' }}
        title="Marca-texto"
      >
        <Highlighter size={14} />
        <input
          type="color"
          defaultValue="#FDE047"
          onChange={(e) => onExec('hiliteColor', e.target.value)}
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0,
            cursor: 'pointer',
          }}
        />
      </label>

      {divider}

      {/* Alignment */}
      <button
        type="button"
        className="apple-icon-btn"
        style={{ width: 30, height: 30 }}
        title="Alinhar à esquerda"
        onClick={() => onExec('justifyLeft')}
      >
        <AlignLeft size={14} />
      </button>
      <button
        type="button"
        className="apple-icon-btn"
        style={{ width: 30, height: 30 }}
        title="Centralizar"
        onClick={() => onExec('justifyCenter')}
      >
        <AlignCenter size={14} />
      </button>
      <button
        type="button"
        className="apple-icon-btn"
        style={{ width: 30, height: 30 }}
        title="Alinhar à direita"
        onClick={() => onExec('justifyRight')}
      >
        <AlignRight size={14} />
      </button>
      <button
        type="button"
        className="apple-icon-btn"
        style={{ width: 30, height: 30 }}
        title="Justificar"
        onClick={() => onExec('justifyFull')}
      >
        <AlignJustify size={14} />
      </button>

      {divider}

      {/* Lists & Inserts */}
      <button
        type="button"
        className="apple-icon-btn"
        style={{ width: 30, height: 30 }}
        title="Lista com marcadores"
        onClick={() => onExec('insertUnorderedList')}
      >
        <List size={14} />
      </button>
      <button
        type="button"
        className="apple-icon-btn"
        style={{ width: 30, height: 30 }}
        title="Lista numerada"
        onClick={() => onExec('insertOrderedList')}
      >
        <ListOrdered size={14} />
      </button>
      <button
        type="button"
        className="apple-icon-btn"
        style={{ width: 30, height: 30 }}
        title="Inserir tarefa (Checklist)"
        onClick={onInsertChecklist}
      >
        <CheckSquare size={14} />
      </button>
      <button
        type="button"
        className="apple-icon-btn"
        style={{ width: 30, height: 30 }}
        title="Citação"
        onClick={() => onExec('formatBlock', 'BLOCKQUOTE')}
      >
        <Quote size={14} />
      </button>
      <button
        type="button"
        className="apple-icon-btn"
        style={{ width: 30, height: 30 }}
        title="Inserir tabela 2×2"
        onClick={onInsertTable}
      >
        <Table size={14} />
      </button>
      <button
        type="button"
        className="apple-icon-btn"
        style={{ width: 30, height: 30 }}
        title="Linha divisória"
        onClick={() => onExec('insertHorizontalRule')}
      >
        <Minus size={14} />
      </button>
    </div>
  );
};
