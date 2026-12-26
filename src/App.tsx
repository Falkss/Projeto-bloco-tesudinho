import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import {
  Maximize2,
  Minus,
  Plus,
  Search,
} from 'lucide-react';
import { ConstellationCanvas } from './components/ConstellationCanvas';
import { FullScreenEditor } from './components/editor/FullScreenEditor';
import { SettingsModal } from './components/SettingsModal';
import { SidebarRail } from './components/SidebarRail';
import { SpotlightModal } from './components/SpotlightModal';
import { CONSTELLATION_LIST } from './data/seedNotes';
import { MapTools, type TrashEntry } from './components/MapTools';
import { noteStorage } from './services/storage';
import { supabase } from './services/supabase';
import type { ConstellationId, NoteNode } from './types/note';

const THEME_KEY = 'bloco_de_notas_theme';

const LIGHT_DOT_COLORS: Record<ConstellationId, string> = {
  polaris: '#18181B',
  orion: '#2563EB',
  vega: '#0284C7',
  lyra: '#7C3AED',
  antares: '#D97706',
};

export function App() {
  const [notes, setNotes] = useState<NoteNode[]>(() => noteStorage.loadAll());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<ConstellationId | 'all'>('all');
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [zoomTrigger, setZoomTrigger] = useState<{ delta: number; seq: number } | null>(
    null
  );
  const [fitTrigger, setFitTrigger] = useState(0);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  // Aplica o tema antes da pintura (evita piscar escuro no tema claro)
  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const [saveFailed, setSaveFailed] = useState(false);

  const [trash, setTrash] = useState<TrashEntry[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('bloco_de_notas_trash') ?? '[]');
    } catch {
      return [];
    }
  });
  const [trashFailed, setTrashFailed] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('bloco_de_notas_trash', JSON.stringify(trash));
      setTrashFailed(false);
    } catch {
      setTrashFailed(true);
    }
  }, [trash]);

  useEffect(() => {
    setSaveFailed(!noteStorage.saveAll(notes));
  }, [notes]);

  useEffect(() => {
    let active = true;
    noteStorage.fetchFromSupabase().then((remoteNotes) => {
      if (active && remoteNotes) {
        setNotes(remoteNotes);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSpotlightOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedId) ?? null,
    [notes, selectedId]
  );

  // O mapa é remontado ao sair do editor: descarta o último comando de zoom
  // para ele não ser aplicado de novo
  useEffect(() => {
    if (!selectedId) return;
    setZoomTrigger(null);
    setZoomLevel(1); // o mapa remonta com zoom 100%
  }, [selectedId]);

  const totalEdges = useMemo(() => {
    const set = new Set<string>();
    const ids = new Set(notes.map((n) => n.id));
    notes.forEach((n) => {
      n.links.forEach((t) => {
        if (ids.has(t) && t !== n.id) {
          set.add(n.id < t ? `${n.id}::${t}` : `${t}::${n.id}`);
        }
      });
    });
    return set.size;
  }, [notes]);

  const createNote = useCallback(
    (title = 'Novo arquivo', x?: number, y?: number) => {
      const id = `note-${Date.now().toString(36)}`;
      const now = new Date().toISOString();
      const targetConstellation: ConstellationId =
        activeFilter === 'all' ? 'polaris' : activeFilter;

      const newNote: NoteNode = {
        id,
        title,
        content: '',
        constellation: targetConstellation,
        tags: [],
        links: [],
        x: x ?? (Math.random() - 0.5) * 180,
        y: y ?? (Math.random() - 0.5) * 180,
        createdAt: now,
        updatedAt: now,
      };

      // Só conecta se a nota de destino existir
      const parentId = selectedId ?? 'index';
      setNotes((prev) => {
        const finalNote = {
          ...newNote,
          links: prev.some((n) => n.id === parentId) ? [parentId] : [],
        };
        void noteStorage.upsertToSupabase(finalNote);
        return [...prev, finalNote];
      });
      setSelectedId(id);
    },
    [activeFilter, selectedId]
  );

  const handleUpdateNote = useCallback((updated: NoteNode) => {
    setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    void noteStorage.upsertToSupabase(updated);
  }, []);

  const handleDeleteNote = useCallback((id: string) => {
    const note = notes.find((n) => n.id === id);
    if (note) {
      const incoming = notes.filter((n) => n.links.includes(id)).map((n) => n.id);
      setTrash((t) => [{ note, incoming }, ...t.filter((x) => x.note.id !== id)]);
    }
    setNotes((prev) =>
      prev
        .filter((n) => n.id !== id)
        .map((n) => ({
          ...n,
          links: n.links.filter((linkId) => linkId !== id),
        }))
    );
    setSelectedId((current) => (current === id ? null : current));
    void noteStorage.deleteFromSupabase(id);
  }, [notes]);

  const restoreNote = ({ note, incoming }: TrashEntry) => {
    setNotes((prev) => [
      ...prev.map((n) => (incoming.includes(n.id) ? { ...n, links: [...n.links, note.id] } : n)),
      note,
    ]);
    setTrash((t) => t.filter((x) => x.note.id !== note.id));
  };

  const importNote = (title: string, content: string) => {
    const now = new Date().toISOString();
    const id = `note-${Date.now().toString(36)}`;
    setNotes((prev) => [
      ...prev,
      { id, title, content, constellation: 'vega', tags: [], links: [], createdAt: now, updatedAt: now },
    ]);
    setSelectedId(id);
  };

  const handleToggleLink = useCallback((sourceId: string, targetId: string) => {
    setNotes((prev) => {
      const src = prev.find((n) => n.id === sourceId);
      const tgt = prev.find((n) => n.id === targetId);
      if (!src || !tgt) return prev;

      const alreadyLinked =
        src.links.includes(targetId) || tgt.links.includes(sourceId);

      return prev.map((n) => {
        if (n.id === sourceId) {
          return {
            ...n,
            links: alreadyLinked
              ? n.links.filter((id) => id !== targetId)
              : [...n.links, targetId],
          };
        }
        if (n.id === targetId && alreadyLinked) {
          return {
            ...n,
            links: n.links.filter((id) => id !== sourceId),
          };
        }
        return n;
      });
    });
  }, []);

  const handleUpdatePosition = useCallback((id: string, x: number, y: number) => {
    setNotes((prev) =>
      prev.map((n) => {
        if (n.id !== id) return n;
        const updated = { ...n, x, y };
        void noteStorage.upsertToSupabase(updated);
        return updated;
      })
    );
  }, []);

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        background: 'var(--shell-bg)',
        padding: '10px 10px 10px 0',
        overflow: 'hidden',
      }}
    >
      {(saveFailed || trashFailed) && (
        <div
          role="alert"
          style={{
            position: 'fixed',
            top: 8,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 100,
            padding: '8px 14px',
            borderRadius: 10,
            background: '#B91C1C',
            color: '#FFFFFF',
            fontSize: 13,
          }}
        >
          Não foi possível salvar: armazenamento cheio ou bloqueado. Remova imagens grandes antes de fechar.
        </div>
      )}

      {/* Left Collapsible macOS/Apple Sidebar Rail */}
      <SidebarRail
        expanded={sidebarExpanded}
        notes={notes}
        selectedId={selectedId}
        theme={theme}
        onToggleExpand={() => setSidebarExpanded((v) => !v)}
        onSelectNote={setSelectedId}
        onCreateNote={() => createNote('Novo arquivo')}
        onOpenSearch={() => setSpotlightOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onSignOut={async () => {
          if (supabase) await supabase.auth.signOut();
          window.location.reload();
        }}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />

      {/* Rounded Inner Workspace Surface */}
      <div
        className="apple-surface"
        style={{
          flex: 1,
          height: '100%',
          borderRadius: 18,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {selectedNote ? (
          <FullScreenEditor
            // Um editor por nota: não leva o estado de uma nota para outra
            key={selectedNote.id}
            note={selectedNote}
            allNotes={notes}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            onBack={() => setSelectedId(null)}
            onUpdate={handleUpdateNote}
            onDelete={handleDeleteNote}
            onSelectNote={setSelectedId}
            onToggleLink={handleToggleLink}
          />
        ) : (
          <>
            {/* Interactive Constellation Map */}
            <ConstellationCanvas
              notes={notes}
              selectedId={selectedId}
              activeFilter={activeFilter}
              theme={theme}
              zoomTrigger={zoomTrigger}
              fitTrigger={fitTrigger}
              onSelectNote={setSelectedId}
              onCreateAtPosition={(x, y) => createNote('Novo arquivo', x, y)}
              onUpdatePosition={handleUpdatePosition}
              onZoomChange={setZoomLevel}
            />

            {/* Top Floating Bar inside the Rounded Workspace */}
            <header
              style={{
                position: 'absolute',
                top: 16,
                left: 20,
                right: 20,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                pointerEvents: 'none',
                zIndex: 25,
              }}
            >
              {/* Left Category Filter Pills */}
              <nav
                className="apple-glass no-scrollbar"
                style={{
                  pointerEvents: 'auto',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  height: 38,
                  padding: '0 4px',
                  borderRadius: 999,
                  overflowX: 'auto',
                }}
              >
                <button
                  type="button"
                  className={`apple-pill-btn ${activeFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setActiveFilter('all')}
                >
                  Todas
                </button>
                {CONSTELLATION_LIST.map((c) => {
                  const dotColor = theme === 'light' ? LIGHT_DOT_COLORS[c.id] : c.color;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className={`apple-pill-btn ${activeFilter === c.id ? 'active' : ''}`}
                      onClick={() => setActiveFilter(c.id)}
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
                      {c.name}
                    </button>
                  );
                })}
              </nav>

              {/* Right Monochrome Pill Actions */}
              <div
                style={{
                  pointerEvents: 'auto',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  flexShrink: 0,
                }}
              >
                <button
                  type="button"
                  className="apple-glass apple-pill-btn"
                  onClick={() => setSpotlightOpen(true)}
                  style={{
                    height: 38,
                    padding: '0 14px',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Search size={14} style={{ color: 'var(--text-secondary)' }} />
                  <span>Buscar</span>
                </button>

                <button
                  type="button"
                  className="apple-primary-btn"
                  style={{ height: 38 }}
                  onClick={() => createNote('Novo arquivo')}
                >
                  <Plus size={15} />
                  Novo arquivo
                </button>
              </div>
            </header>

            <MapTools trash={trash} onRestore={restoreNote} onEmpty={() => setTrash([])} onImport={importNote} />

            {/* Bottom-left Simple Status Pill */}
            <div
              className="apple-glass"
              style={{
                position: 'absolute',
                bottom: 18,
                left: 20,
                height: 36,
                padding: '0 14px',
                borderRadius: 999,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                fontSize: 12,
                color: 'var(--text-secondary)',
                zIndex: 20,
              }}
            >
              <span>
                <strong style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                  {notes.length}
                </strong>{' '}
                arquivos ·{' '}
                <strong style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                  {totalEdges}
                </strong>{' '}
                conexões
              </span>
              <span style={{ color: 'var(--divider)' }}>|</span>
              <span>Clique duas vezes no fundo para criar</span>
            </div>

            {/* Bottom-right Zoom Controls */}
            <div
              className="apple-glass"
              style={{
                position: 'absolute',
                bottom: 18,
                right: 20,
                height: 36,
                padding: '0 4px',
                borderRadius: 999,
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                zIndex: 25,
              }}
            >
              <button
                type="button"
                className="apple-icon-btn"
                style={{ width: 30, height: 30, borderRadius: 999 }}
                onClick={() =>
                  setZoomTrigger((prev) => ({ delta: 0.85, seq: (prev?.seq ?? 0) + 1 }))
                }
                title="Diminuir zoom"
              >
                <Minus size={14} />
              </button>
              <span
                style={{
                  fontSize: 11.5,
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--text-secondary)',
                  minWidth: 42,
                  textAlign: 'center',
                }}
              >
                {Math.round(zoomLevel * 100)}%
              </span>
              <button
                type="button"
                className="apple-icon-btn"
                style={{ width: 30, height: 30, borderRadius: 999 }}
                onClick={() =>
                  setZoomTrigger((prev) => ({ delta: 1.18, seq: (prev?.seq ?? 0) + 1 }))
                }
                title="Aumentar zoom"
              >
                <Plus size={14} />
              </button>
              <button
                type="button"
                className="apple-icon-btn"
                style={{ width: 30, height: 30, borderRadius: 999 }}
                onClick={() => setFitTrigger((c) => c + 1)}
                title="Centralizar"
              >
                <Maximize2 size={13} />
              </button>
            </div>
          </>
        )}
      </div>

      {/* Quick Search Modal (Cmd+K) */}
      <SpotlightModal
        isOpen={spotlightOpen}
        notes={notes}
        theme={theme}
        onClose={() => setSpotlightOpen(false)}
        onSelectNote={setSelectedId}
        onCreateNote={(title) => createNote(title)}
      />

      {/* Settings Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        theme={theme}
        notes={notes}
        onClose={() => setSettingsOpen(false)}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onResetNotes={() => {
          const fresh = noteStorage.resetToSeed();
          setNotes(fresh);
          setSelectedId(null);
        }}
      />
    </div>
  );
}

export default App;
