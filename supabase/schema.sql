-- Выполни это целиком в Supabase: SQL Editor -> New query -> Run
create table if not exists public.planner_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  viewer_email text,          -- почта того, кто может смотреть (например, старший брат)
  data jsonb not null default '{}'::jsonb,
  version int not null default 0,  -- защита от затирания при одновременной правке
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

-- Администраторы сайта видят планеры всех пользователей (только просмотр).
-- Свою почту добавь отдельно, этот запрос в репозиторий не кладём:
--   insert into public.admins (email) values ('твоя@почта');
create table if not exists public.admins (email text primary key);
alter table public.admins enable row level security; -- напрямую таблицу никто не читает

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where lower(email) = lower(auth.jwt() ->> 'email'))
$$;
grant execute on function public.is_admin() to authenticated;

create policy "admin select" on public.planner_state
  for select using (public.is_admin());

-- Админ может и править записи (например, исправить или дописать комментарий)
create policy "admin update" on public.planner_state
  for update using (public.is_admin()) with check (public.is_admin());
