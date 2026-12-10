-- Выполни это целиком в Supabase: SQL Editor -> New query -> Run
create table if not exists public.planner_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  viewer_email text,          -- почта того, кто может смотреть (например, старший брат)
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.planner_state enable row level security;

-- Владелец видит и меняет только свою строку
create policy "owner select" on public.planner_state
  for select using (auth.uid() = user_id);
create policy "owner insert" on public.planner_state
  for insert with check (auth.uid() = user_id);
create policy "owner update" on public.planner_state
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Наблюдатель (чья почта указана в viewer_email) может только смотреть
create policy "viewer select" on public.planner_state
  for select using (lower(viewer_email) = lower(auth.jwt() ->> 'email'));

-- Права для вошедших пользователей (в новых проектах Supabase их нужно выдавать явно)
grant select, insert, update on public.planner_state to authenticated;
