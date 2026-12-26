import { SEED_NOTES } from '../data/seedNotes';
import type { CanvasItem, ConstellationId, NoteNode } from '../types/note';
import { isSupabaseConfigured, supabase } from './supabase';

const STORAGE_KEY = 'bloco_de_notas_v1';

interface SupabaseNoteRow {
  id: string;
  title: string;
  content: string;
  html_content: string | null;
  items: CanvasItem[] | null;
  constellation: string;
  tags: string[] | null;
  links: string[] | null;
  x: number | null;
  y: number | null;
  pinned: boolean | null;
  created_at: string;
  updated_at: string;
}

function rowToNote(row: SupabaseNoteRow): NoteNode {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    htmlContent: row.html_content ?? undefined,
    items: Array.isArray(row.items) ? row.items : [],
    constellation: (row.constellation as ConstellationId) || 'polaris',
    tags: Array.isArray(row.tags) ? row.tags : [],
    links: Array.isArray(row.links) ? row.links : [],
    x: row.x ?? undefined,
    y: row.y ?? undefined,
    pinned: row.pinned ?? false,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function noteToRow(note: NoteNode): SupabaseNoteRow {
  return {
    id: note.id,
    title: note.title,
    content: note.content,
    html_content: note.htmlContent ?? null,
    items: note.items ?? [],
    constellation: note.constellation,
    tags: note.tags ?? [],
    links: note.links ?? [],
    x: note.x ?? null,
    y: note.y ?? null,
    pinned: note.pinned ?? false,
    created_at: note.createdAt,
    updated_at: note.updatedAt,
  };
}

/**
 * Storage abstraction layer (localStorage cache + Supabase sync).
 */
export const noteStorage = {
  loadAll(): NoteNode[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_NOTES));
        return SEED_NOTES;
      }
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed as NoteNode[];
      } catch {
        // JSON corrompido: tratado abaixo
      }
      localStorage.setItem(`${STORAGE_KEY}_backup`, raw);
      return SEED_NOTES;
    } catch {
      return SEED_NOTES;
    }
  },

  saveAll(notes: NoteNode[]): boolean {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
      return true;
    } catch {
      return false;
    }
  },

  resetToSeed(): NoteNode[] {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_NOTES));
    return SEED_NOTES;
  },

  async fetchFromSupabase(): Promise<NoteNode[] | null> {
    if (!isSupabaseConfigured || !supabase) return null;
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Erro ao buscar notas no Supabase:', error.message);
      return null;
    }

    if (!data || data.length === 0) {
      // Popula o banco vazio com as notas iniciais na primeira execução
      const rows = SEED_NOTES.map(noteToRow);
      await supabase.from('notes').upsert(rows);
      return SEED_NOTES;
    }

    const mapped = (data as SupabaseNoteRow[]).map(rowToNote);
    this.saveAll(mapped);
    return mapped;
  },

  async upsertToSupabase(note: NoteNode): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    const { error } = await supabase.from('notes').upsert(noteToRow(note));
    if (error) {
      console.error('Erro ao salvar nota no Supabase:', error.message);
    }
  },

  async deleteFromSupabase(id: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    const { error } = await supabase.from('notes').delete().eq('id', id);
    if (error) {
      console.error('Erro ao excluir nota no Supabase:', error.message);
    }
  },
};
