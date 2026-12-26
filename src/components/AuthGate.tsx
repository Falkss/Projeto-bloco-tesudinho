import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import { noteStorage } from '../services/storage';
import { supabase } from '../services/supabase';

export function AuthGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [signup, setSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [offline] = useState(false);

  const enter = async (user: User, isNew: boolean) => {
    try {
      await noteStorage.fetchFromSupabase();
      if (isNew) noteStorage.resetToSeed();
      setUserId(user.id);
    } catch {
      setError('Não consegui carregar suas notas. Verifique a conexão e tente de novo.');
    }
  };

  useEffect(() => {
    try {
      document.documentElement.dataset.theme = localStorage.getItem('bloco_de_notas_theme') ?? 'dark';
    } catch {
      // tema padrão
    }
    if (!supabase) {
      setReady(true);
      return;
    }
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) await enter(data.session.user, false);
      setReady(true);
    });
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (signup && name.trim().length < 2) return setError('Digite um nome de usuário.');
    if (!email.trim().includes('@')) return setError('Digite um e-mail válido.');
    if (password.length < 6) return setError('A senha precisa de pelo menos 6 caracteres.');
    if (!supabase) {
      setError('Supabase não configurado.');
      return;
    }
    setBusy(true);
    const { data, error: authError } = signup
      ? await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            data: {
              username: name.trim(),
              display_name: name.trim(),
            },
          },
        })
      : await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
    if (authError) setError(signup ? `Não foi possível criar a conta: ${authError.message}` : 'E-mail ou senha incorretos, ou sem conexão.');
    else if (!data.session) setError('Desative "Confirm email" no painel do Supabase.');
    else await enter(data.session.user, signup);
    setBusy(false);
  };

  if (!ready) return null;

  if (userId) {
    return (
      <>
        {children}
        {offline && (
          <div role="alert" style={{ position: 'fixed', bottom: 4, left: '50%', transform: 'translateX(-50%)', zIndex: 100, padding: '6px 12px', borderRadius: 10, background: '#B45309', color: '#fff', fontSize: 12 }}>
            Sem sincronizar. Tentando de novo…
          </div>
        )}
      </>
    );
  }

  const input = {
    height: 40, padding: '0 14px', borderRadius: 12, outline: 'none', fontSize: 14,
    border: '1px solid var(--glass-border-strong)', background: 'var(--surface-subtle)', color: 'var(--text-primary)',
  };

  return (
    <div style={{ height: '100vh', display: 'grid', placeItems: 'center' }}>
      <form onSubmit={submit} className="apple-glass-elevated animate-modal-in" style={{ width: 'min(340px, calc(100vw - 32px))', padding: 28, borderRadius: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 20, letterSpacing: '-0.02em' }}>Bloco de Notas</h1>
          <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4 }}>
            {signup ? 'Crie sua conta para salvar suas notas' : 'Entre para acessar suas notas'}
          </p>
        </div>
        {signup && (
          <input style={input} placeholder="Nome de usuário" autoComplete="username" autoFocus required minLength={2} value={name} onChange={(e) => setName(e.target.value)} />
        )}
        <input style={input} placeholder="E-mail" type="email" autoComplete="email" autoFocus={!signup} required value={email} onChange={(e) => setEmail(e.target.value)} />
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <input
            style={{ ...input, width: '100%', paddingRight: 38 }}
            placeholder="Senha (mín. 6 caracteres)"
            type={showPass ? 'text' : 'password'}
            autoComplete={signup ? 'new-password' : 'current-password'}
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setShowPass((v) => !v)}
            title={showPass ? 'Ocultar senha' : 'Mostrar senha'}
            style={{
              position: 'absolute',
              right: 8,
              background: 'none',
              border: 'none',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              padding: 4,
            }}
          >
            {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        {error && <span role="alert" style={{ fontSize: 12.5, color: '#EF4444' }}>{error}</span>}
        <button type="submit" className="apple-primary-btn" style={{ height: 40, opacity: busy ? 0.65 : 1 }} disabled={busy}>
          {busy ? 'Aguarde…' : signup ? 'Criar conta' : 'Entrar'}
        </button>
        <button type="button" className="apple-pill-btn" onClick={() => { setSignup(!signup); setError(''); }}>
          {signup ? 'Já tenho conta' : 'Criar uma conta'}
        </button>
      </form>
    </div>
  );
}
