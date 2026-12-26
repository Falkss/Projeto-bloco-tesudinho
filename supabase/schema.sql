-- Execute este SQL no SQL Editor do seu projeto Supabase

create table if not exists public.notes (
  id text primary key,
  title text not null default '',
  content text not null default '',
  html_content text,
  items jsonb not null default '[]'::jsonb,
  constellation text not null default 'polaris',
  tags text[] not null default '{}',
  links text[] not null default '{}',
  x double precision,
  y double precision,
  pinned boolean default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Habilita Row Level Security (RLS)
alter table public.notes enable row level security;

-- Política aberta para protótipo/equipe (ajuste quando adicionar login/Auth)
drop policy if exists "Allow all access to notes" on public.notes;
create policy "Allow all access to notes"
  on public.notes
  for all
  using (true)
  with check (true);
