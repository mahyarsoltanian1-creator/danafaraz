-- مسیر دانش: حساب کاربری، یادداشت‌ها، سوابق فعالیت و ادامهٔ مطالعه
-- این فایل را یک‌بار در Supabase SQL Editor اجرا کن.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'کاربر',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), split_part(coalesce(new.email, 'کاربر'), '@', 1))
  )
  on conflict (id) do update
    set display_name = excluded.display_name;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute procedure public.set_updated_at();

create table if not exists public.study_notes (
  user_id uuid not null references auth.users(id) on delete cascade,
  note_key text not null,
  page_url text not null,
  title text not null default '',
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, note_key)
);
drop trigger if exists study_notes_set_updated_at on public.study_notes;
create trigger study_notes_set_updated_at before update on public.study_notes
for each row execute procedure public.set_updated_at();

create table if not exists public.learning_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  resource_key text not null,
  page_url text not null,
  title text not null default '',
  scroll_y integer not null default 0,
  scroll_ratio numeric(6,5) not null default 0,
  last_interaction text not null default '',
  last_opened_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, resource_key)
);
drop trigger if exists learning_progress_set_updated_at on public.learning_progress;
create trigger learning_progress_set_updated_at before update on public.learning_progress
for each row execute procedure public.set_updated_at();

create table if not exists public.activity_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default 'کاربر',
  event_type text not null,
  resource_key text not null default '',
  title text not null default '',
  page_url text not null default '',
  details jsonb not null default '{}'::jsonb,
  client_timezone text not null default '',
  client_occurred_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists activity_events_user_created_idx
  on public.activity_events (user_id, created_at desc);
create index if not exists learning_progress_user_opened_idx
  on public.learning_progress (user_id, last_opened_at desc);

alter table public.profiles enable row level security;
alter table public.study_notes enable row level security;
alter table public.learning_progress enable row level security;
alter table public.activity_events enable row level security;

drop policy if exists "profile_select_own" on public.profiles;
create policy "profile_select_own" on public.profiles
  for select to authenticated using (auth.uid() = id);
drop policy if exists "profile_update_own" on public.profiles;
create policy "profile_update_own" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "notes_select_own" on public.study_notes;
create policy "notes_select_own" on public.study_notes
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "notes_insert_own" on public.study_notes;
create policy "notes_insert_own" on public.study_notes
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "notes_update_own" on public.study_notes;
create policy "notes_update_own" on public.study_notes
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "notes_delete_own" on public.study_notes;
create policy "notes_delete_own" on public.study_notes
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "progress_select_own" on public.learning_progress;
create policy "progress_select_own" on public.learning_progress
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "progress_insert_own" on public.learning_progress;
create policy "progress_insert_own" on public.learning_progress
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "progress_update_own" on public.learning_progress;
create policy "progress_update_own" on public.learning_progress
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "events_select_own" on public.activity_events;
create policy "events_select_own" on public.activity_events
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "events_insert_own" on public.activity_events;
create policy "events_insert_own" on public.activity_events
  for insert to authenticated with check (auth.uid() = user_id);

grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.study_notes to authenticated;
grant select, insert, update on public.learning_progress to authenticated;
grant select, insert on public.activity_events to authenticated;
grant usage, select on sequence public.activity_events_id_seq to authenticated;
