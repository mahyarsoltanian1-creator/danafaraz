-- Add an explicit opt-in for non-essential educational update emails.
alter table public.profiles
  add column if not exists product_updates_opt_in boolean not null default false;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  display_name_value text;
  updates_opt_in_value boolean;
begin
  display_name_value := coalesce(
    nullif(new.raw_user_meta_data->>'display_name', ''),
    split_part(coalesce(new.email, 'کاربر'), '@', 1)
  );
  updates_opt_in_value := lower(coalesce(new.raw_user_meta_data->>'product_updates_opt_in', 'false')) = 'true';

  insert into public.profiles (id, display_name, product_updates_opt_in)
  values (new.id, display_name_value, updates_opt_in_value)
  on conflict (id) do update
    set display_name = excluded.display_name,
        product_updates_opt_in = excluded.product_updates_opt_in;
  return new;
end;
$$;

-- Restrict account-linked cloud features to users who have verified an email identity.
-- Anonymous users keep access to the static learning content and local browser storage,
-- but cannot read or write profiles, notes, progress, or activity rows through the API.
-- Run after supabase/schema.sql.

alter table public.profiles enable row level security;
alter table public.study_notes enable row level security;
alter table public.learning_progress enable row level security;
alter table public.activity_events enable row level security;

drop policy if exists "profile_select_own" on public.profiles;
create policy "profile_select_own" on public.profiles
  for select to authenticated
  using (
    auth.uid() = id
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  );

drop policy if exists "profile_update_own" on public.profiles;
create policy "profile_update_own" on public.profiles
  for update to authenticated
  using (
    auth.uid() = id
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  )
  with check (
    auth.uid() = id
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  );

drop policy if exists "notes_select_own" on public.study_notes;
create policy "notes_select_own" on public.study_notes
  for select to authenticated
  using (
    auth.uid() = user_id
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  );

drop policy if exists "notes_insert_own" on public.study_notes;
create policy "notes_insert_own" on public.study_notes
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  );

drop policy if exists "notes_update_own" on public.study_notes;
create policy "notes_update_own" on public.study_notes
  for update to authenticated
  using (
    auth.uid() = user_id
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  )
  with check (
    auth.uid() = user_id
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  );

drop policy if exists "notes_delete_own" on public.study_notes;
create policy "notes_delete_own" on public.study_notes
  for delete to authenticated
  using (
    auth.uid() = user_id
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  );

drop policy if exists "progress_select_own" on public.learning_progress;
create policy "progress_select_own" on public.learning_progress
  for select to authenticated
  using (
    auth.uid() = user_id
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  );

drop policy if exists "progress_insert_own" on public.learning_progress;
create policy "progress_insert_own" on public.learning_progress
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  );

drop policy if exists "progress_update_own" on public.learning_progress;
create policy "progress_update_own" on public.learning_progress
  for update to authenticated
  using (
    auth.uid() = user_id
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  )
  with check (
    auth.uid() = user_id
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  );

drop policy if exists "events_select_own" on public.activity_events;
create policy "events_select_own" on public.activity_events
  for select to authenticated
  using (
    auth.uid() = user_id
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  );

drop policy if exists "events_insert_own" on public.activity_events;
create policy "events_insert_own" on public.activity_events
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  );
