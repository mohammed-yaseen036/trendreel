create table if not exists public.saved_scripts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  topic text not null check (char_length(btrim(topic)) between 1 and 400),
  script jsonb not null check (jsonb_typeof(script) = 'object'),
  created_at timestamptz not null default now()
);

create index if not exists saved_scripts_user_created_idx
  on public.saved_scripts (user_id, created_at desc);

alter table public.saved_scripts enable row level security;

revoke all on table public.saved_scripts from anon, authenticated;
grant select, insert, update, delete on table public.saved_scripts to authenticated;

create policy "Users can read their own saved scripts"
  on public.saved_scripts for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own saved scripts"
  on public.saved_scripts for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own saved scripts"
  on public.saved_scripts for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own saved scripts"
  on public.saved_scripts for delete to authenticated
  using ((select auth.uid()) = user_id);
