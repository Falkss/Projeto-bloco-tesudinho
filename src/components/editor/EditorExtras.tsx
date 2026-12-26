import React, { useEffect, useRef, useState } from 'react';

const ALLOWED = /^(P|BR|H[1-3]|UL|OL|LI|STRONG|B|EM|I|U|S|STRIKE|BLOCKQUOTE|A|PRE|CODE|TABLE|THEAD|TBODY|TR|TH|TD|HR|DIV)$/;

// Colagem limpa: mantém só a estrutura, sem estilos nem scripts
export function sanitize(html: string): string {
  const walk = (from: Node, to: Node) => {
    from.childNodes.forEach((n) => {
      if (n.nodeType === 3) return void to.appendChild(document.createTextNode(n.textContent ?? ''));
      if (!(n instanceof Element) || /^(SCRIPT|STYLE|TITLE|META)$/.test(n.tagName)) return;
      if (!ALLOWED.test(n.tagName)) return walk(n, to);
      const el = document.createElement(n.tagName);
      const href = n.getAttribute('href');
      if (href && /^(https?:|mailto:)/i.test(href)) el.setAttribute('href', href);
      walk(n, el);
      to.appendChild(el);
    });
  };
  const out = document.createElement('div');
  walk(new DOMParser().parseFromString(html, 'text/html').body, out);
  return out.innerHTML;
}

const SHORTCUTS: Record<string, [string, string?]> = {
  '#': ['formatBlock', 'H1'], '##': ['formatBlock', 'H2'], '###': ['formatBlock', 'H3'],
  '>': ['formatBlock', 'BLOCKQUOTE'], '-': ['insertUnorderedList'], '1.': ['insertOrderedList'],
  '[]': ['insertHTML', '<div style="display:flex;align-items:center;gap:8px"><input type="checkbox"> <span><br></span></div>'],
};

const caretAt = (el: Node) => window.getSelection()?.collapse(el, 0);

// Atalhos de Markdown e checklist contínuo
export function handleEditorKey(e: React.KeyboardEvent, changed: () => void) {
  const sel = window.getSelection();
  const node = sel?.anchorNode;
  if (!sel?.isCollapsed || !node) return;
  if (e.key === ' ' && node.nodeType === 3 && !node.previousSibling) {
    const cmd = SHORTCUTS[(node.textContent ?? '').slice(0, sel.anchorOffset)];
    if (!cmd) return;
    e.preventDefault();
    const range = document.createRange();
    range.setStart(node, 0);
    range.setEnd(node, sel.anchorOffset);
    sel.removeAllRanges();
    sel.addRange(range);
    document.execCommand('delete');
    document.execCommand(cmd[0], false, cmd[1]);
    changed();
  } else if (e.key === 'Enter' && !e.shiftKey) {
    const from = node instanceof Element ? node : node.parentElement;
    const item = from?.closest('.word-editor-surface div');
    if (!item?.querySelector(':scope > input[type=checkbox]')) return;
    e.preventDefault();
    if (!item.textContent?.trim()) {
      const p = document.createElement('p');
      p.innerHTML = '<br>';
      item.replaceWith(p);
      caretAt(p);
    } else {
      const next = item.cloneNode(false) as HTMLElement;
      next.innerHTML = '<input type="checkbox"> <span><br></span>';
      item.after(next);
      caretAt(next.querySelector('span')!);
    }
    changed();
  }
}

export function toMarkdown(node: Node): string {
  if (node.nodeType === 3) return node.textContent ?? '';
  const el = node as HTMLElement;
  const inner = Array.from(el.childNodes).map(toMarkdown).join('');
  switch (el.tagName) {
    case 'H1': case 'H2': case 'H3': return `${'#'.repeat(+el.tagName[1])} ${inner}\n`;
    case 'STRONG': case 'B': return `**${inner}**`;
    case 'EM': case 'I': return `*${inner}*`;
    case 'S': case 'STRIKE': return `~~${inner}~~`;
    case 'A': return `[${inner}](${el.getAttribute('href')})`;
    case 'LI': return `${el.parentElement?.tagName === 'OL' ? '1.' : '-'} ${inner}\n`;
    case 'BLOCKQUOTE': return `> ${inner}\n`;
    case 'INPUT': return el.hasAttribute('checked') ? '- [x]' : '- [ ]';
    case 'HR': return '\n---\n';
    case 'BR': return el.nextSibling ? '\n' : '';
    case 'TR': return `| ${Array.from(el.children).map(toMarkdown).join(' | ')} |\n`;
    case 'P': case 'DIV': return `${inner}\n`;
    default: return inner;
  }
}

function download(name: string, text: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  a.download = name.replace(/[\\/:*?"<>|]+/g, '-');
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

interface Props {
  editorRef: React.RefObject<HTMLDivElement | null>;
  title: string;
  onChange: () => void;
}

export function EditorExtras({ editorRef, title, onChange }: Props) {
  const [panel, setPanel] = useState<'find' | 'link' | 'toc' | null>(null);
  const [term, setTerm] = useState('');
  const [value, setValue] = useState('');
  const [msg, setMsg] = useState('');
  const saved = useRef<Range | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setPanel('find');
      } else if (e.key === 'Escape') setPanel(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const open = (p: 'find' | 'link' | 'toc') => {
    const s = window.getSelection();
    saved.current = s?.rangeCount && editorRef.current?.contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : null;
    setValue('');
    setMsg('');
    setPanel((c) => (c === p ? null : p));
  };

  const matches = () => {
    const found: Range[] = [];
    const q = term.toLowerCase();
    if (!q || !editorRef.current) return found;
    const walker = document.createTreeWalker(editorRef.current, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = (n.textContent ?? '').toLowerCase();
      for (let i = text.indexOf(q); i >= 0; i = text.indexOf(q, i + q.length)) {
        const r = document.createRange();
        r.setStart(n, i);
        r.setEnd(n, i + q.length);
        found.push(r);
      }
    }
    return found;
  };

  const select = (r: Range) => {
    editorRef.current?.focus();
    const s = window.getSelection()!;
    s.removeAllRanges();
    s.addRange(r);
  };

  const next = () => {
    const all = matches();
    const s = window.getSelection();
    const cur = s?.rangeCount && editorRef.current?.contains(s.anchorNode) ? s.getRangeAt(0) : null;
    const r = (cur && all.find((m) => m.compareBoundaryPoints(Range.START_TO_START, cur) > 0)) || all[0];
    setMsg(`${all.length} ocorrência(s)`);
    if (r) {
      select(r);
      r.startContainer.parentElement?.scrollIntoView({ block: 'center' });
    }
  };

  const replace = (everything: boolean) => {
    const s = window.getSelection();
    if (!everything && s?.toString().toLowerCase() !== term.toLowerCase()) return next();
    // de trás para frente, para as posições continuarem válidas
    const targets = everything ? matches().reverse() : [s!.getRangeAt(0)];
    targets.forEach((r) => {
      select(r);
      document.execCommand(value ? 'insertText' : 'delete', false, value);
    });
    setMsg(`${targets.length} substituída(s)`);
    onChange();
  };

  const addLink = () => {
    const url = /^(https?:|mailto:)/i.test(value) ? value : `https://${value}`;
    if (!value || !saved.current) return setMsg('Posicione o cursor no texto e informe o endereço');
    select(saved.current);
    if (saved.current.collapsed) {
      const a = document.createElement('a');
      a.href = url;
      a.textContent = url;
      document.execCommand('insertHTML', false, a.outerHTML);
    } else document.execCommand('createLink', false, url);
    onChange();
    setPanel(null);
  };

  const headings = panel === 'toc' ? Array.from(editorRef.current?.querySelectorAll('h1,h2,h3') ?? []) : [];
  const btn = (label: string, fn: () => void) => (
    <button type="button" className="apple-pill-btn" onMouseDown={(e) => e.preventDefault()} onClick={fn}>{label}</button>
  );
  const field = (val: string, set: (v: string) => void, hint: string, enter: () => void) => (
    <input autoFocus={hint !== 'Substituir por'} value={val} placeholder={hint} onChange={(e) => set(e.target.value)}
      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), enter())}
      style={{ padding: 8, borderRadius: 8, border: '1px solid var(--glass-border-strong)', background: 'transparent', color: 'inherit' }} />
  );

  return (
    <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
      {btn('Localizar', () => open('find'))}
      {btn('Link', () => open('link'))}
      {btn('Sumário', () => open('toc'))}
      {btn('.md', () => download(`${title || 'nota'}.md`, toMarkdown(editorRef.current!)))}
      {btn('.txt', () => download(`${title || 'nota'}.txt`, editorRef.current!.innerText))}
      {panel && (
        <div className="apple-glass-elevated" style={{ position: 'absolute', top: '100%', right: 24, width: 300, padding: 12, borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12.5 }}>
          {panel === 'find' && (
            <>
              {field(term, setTerm, 'Localizar', next)}
              {field(value, setValue, 'Substituir por', () => replace(false))}
              <div>{btn('Próximo', next)}{btn('Substituir', () => replace(false))}{btn('Todas', () => replace(true))}</div>
            </>
          )}
          {panel === 'link' && (<>{field(value, setValue, 'https://...', addLink)}{btn('Inserir link', addLink)}<span>Ctrl+clique abre o link.</span></>)}
          {panel === 'toc' && (headings.length ? headings.map((h, i) => (
            <div key={i} style={{ paddingLeft: (+h.tagName[1] - 1) * 12, cursor: 'pointer' }} onClick={() => h.scrollIntoView({ behavior: 'smooth' })}>{h.textContent}</div>
          )) : <span>Nenhum título na nota.</span>)}
          {msg && <span>{msg}</span>}
        </div>
      )}
    </div>
  );
}
