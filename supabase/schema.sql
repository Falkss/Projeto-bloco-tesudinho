-- Uma linha por usuário com todas as notas; o RLS impede ver as de outra pessoa
create table public.notepad_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  notes jsonb not null default '[]'::jsonb,
  trash jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.notepad_data enable row level security;
revoke all on public.notepad_data from anon;
grant select, insert, update on public.notepad_data to authenticated;

create policy "notepad_select" on public.notepad_data
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "notepad_insert" on public.notepad_data
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "notepad_update" on public.notepad_data
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
