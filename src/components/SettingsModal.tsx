import React, { useEffect, useState } from 'react';
import { Download, LogOut, Moon, RotateCcw, Sun, X } from 'lucide-react';
import { supabase } from '../services/supabase';
import type { NoteNode } from '../types/note';

interface SettingsModalProps {
  isOpen: boolean;
  theme: 'dark' | 'light';
  notes: NoteNode[];
  onClose: () => void;
  onToggleTheme: () => void;
  onResetNotes: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  theme,
  notes,
  onClose,
  onToggleTheme,
  onResetNotes,
}) => {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!isOpen || !supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUserEmail(data.user.email ?? null);
        setUserName(
          (data.user.user_metadata?.username as string) ||
            (data.user.user_metadata?.display_name as string) ||
            null
        );
      }
    });
  }, [isOpen]);

  if (!isOpen) return null;

  const handleExportAll = () => {
    const blob = new Blob([JSON.stringify(notes, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bloco-de-notas-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    window.location.reload();
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'var(--overlay-scrim)',
        backdropFilter: 'blur(6px)',
        display: 'grid',
        placeItems: 'center',
        zIndex: 70,
      }}
    >
      <div
        className="apple-glass-elevated animate-modal-in"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(440px, calc(100vw - 32px))',
          borderRadius: 22,
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <h2 style={{ fontSize: 18, fontWeight: 600, letterSpacing: '-0.02em' }}>
            Configurações
          </h2>
          <button
            type="button"
            className="apple-icon-btn"
            style={{ width: 30, height: 30 }}
            onClick={onClose}
            title="Fechar"
          >
            <X size={16} />
          </button>
        </div>

        {/* Conta */}
        {userEmail && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 14,
              background: 'var(--surface-subtle)',
              border: '1px solid var(--glass-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                {userName || 'Usuário'}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: 'var(--text-secondary)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {userEmail}
              </div>
            </div>
            <button
              type="button"
              className="apple-pill-btn"
              style={{ color: '#EF4444', borderColor: 'rgba(239, 68, 68, 0.25)' }}
              onClick={handleSignOut}
            >
              <LogOut size={14} />
              Sair da conta
            </button>
          </div>
        )}

        {/* Aparência */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 4px',
            borderBottom: '1px solid var(--divider)',
          }}
        >
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 500 }}>Aparência</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Alternar entre tema escuro e claro
            </div>
          </div>
          <button
            type="button"
            className="apple-pill-btn active"
            onClick={onToggleTheme}
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            {theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
          </button>
        </div>

        {/* Backup JSON */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '6px 4px',
            borderBottom: '1px solid var(--divider)',
          }}
        >
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 500 }}>Exportar backup</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Baixar todas as {notes.length} notas em JSON
            </div>
          </div>
          <button
            type="button"
            className="apple-pill-btn active"
            onClick={handleExportAll}
          >
            <Download size={14} />
            Exportar
          </button>
        </div>

        {/* Restaurar iniciais */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '6px 4px',
          }}
        >
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 500 }}>Restaurar padrão</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Voltar para a nota inicial de boas-vindas
            </div>
          </div>
          <button
            type="button"
            className="apple-pill-btn"
            style={{ color: confirmReset ? '#EF4444' : 'var(--text-secondary)' }}
            onClick={() => {
              if (confirmReset) {
                onResetNotes();
                setConfirmReset(false);
                onClose();
              } else {
                setConfirmReset(true);
              }
            }}
          >
            <RotateCcw size={14} />
            {confirmReset ? 'Confirmar' : 'Restaurar'}
          </button>
        </div>
      </div>
    </div>
  );
};
