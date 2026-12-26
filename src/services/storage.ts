import { SEED_NOTES } from '../data/seedNotes';
import type { NoteNode } from '../types/note';

const STORAGE_KEY = 'bloco_de_notas_v1';

/**
 * Storage abstraction layer.
 * Replace these functions with REST/WebSocket calls when integrating the backend.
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
        // Lista vazia é válida: o usuário apagou tudo
        if (Array.isArray(parsed)) return parsed as NoteNode[];
      } catch {
        // JSON corrompido: tratado abaixo
      }
      // Guarda uma cópia antes que o próximo salvamento sobrescreva os dados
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
      return false; // cota cheia ou armazenamento bloqueado
    }
  },

  resetToSeed(): NoteNode[] {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_NOTES));
    return SEED_NOTES;
  },
};
