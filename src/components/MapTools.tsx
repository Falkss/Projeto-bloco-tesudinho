import { useState } from 'react';
import type { NoteNode } from '../types/note';

export interface TrashEntry { note: NoteNode; incoming: string[] }

interface Props {
  trash: TrashEntry[];
  onRestore: (entry: TrashEntry) => void;
  onEmpty: () => void;
  onImport: (title: string, content: string, pdfDataUrl?: string) => void;
}

export function MapTools({ trash, onRestore, onEmpty, onImport }: Props) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="apple-glass" style={{ position: 'absolute', bottom: 62, left: 20, zIndex: 26, borderRadius: 16, padding: 4, maxHeight: 280, overflowY: 'auto', fontSize: 13 }}>
      {open && (
        <div style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {trash.length === 0 && <span>Lixeira vazia.</span>}
          {trash.map((t) => (
            <button key={t.note.id} type="button" className="apple-pill-btn" onClick={() => onRestore(t)}>
              Restaurar “{t.note.title || 'Sem título'}”
            </button>
          ))}
          {trash.length > 0 && (
            <button type="button" className="apple-pill-btn" style={{ color: '#EF4444' }}
              onClick={() => { if (confirming) onEmpty(); setConfirming(!confirming); }}>
              {confirming ? 'Confirmar: apagar de vez' : 'Esvaziar lixeira'}
            </button>
          )}
        </div>
      )}
      <button type="button" className="apple-pill-btn" onClick={() => { setOpen(!open); setConfirming(false); }}>Lixeira ({trash.length})</button>
      <label className="apple-pill-btn">
        Importar .md/.txt/.pdf
        <input type="file" accept=".md,.txt,.pdf,application/pdf" hidden onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result === 'string') {
                onImport(file.name.replace(/\.pdf$/i, ''), '', reader.result);
              }
            };
            reader.readAsDataURL(file);
          } else {
            onImport(file.name.replace(/\.(md|txt)$/i, ''), await file.text());
          }
        }} />
      </label>
    </div>
  );
}
