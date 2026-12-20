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

-- If the optional school module has already been installed, require a permanent
-- (email-confirmed) account for every school table as well.
do $anonymous_school_guard$
begin
  if to_regclass('public.schools') is not null then
    execute 'drop policy if exists schools_select_member on public.schools';
    execute $policy$create policy schools_select_member on public.schools
      for select to authenticated
      using (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and public.is_active_school_member(id)
      )$policy$;

    execute 'drop policy if exists schools_admin_manage on public.schools';
    execute $policy$create policy schools_admin_manage on public.schools
      for all to authenticated
      using (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and public.is_school_admin(id)
      )
      with check (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and public.is_school_admin(id)
      )$policy$;

    execute 'drop policy if exists academic_years_select_member on public.academic_years';
    execute $policy$create policy academic_years_select_member on public.academic_years
      for select to authenticated
      using (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and public.is_active_school_member(school_id)
      )$policy$;

    execute 'drop policy if exists academic_years_admin_manage on public.academic_years';
    execute $policy$create policy academic_years_admin_manage on public.academic_years
      for all to authenticated
      using (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and public.is_school_admin(school_id)
      )
      with check (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and public.is_school_admin(school_id)
      )$policy$;

    execute 'drop policy if exists school_memberships_select_scoped on public.school_memberships';
    execute $policy$create policy school_memberships_select_scoped on public.school_memberships
      for select to authenticated
      using (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and (user_id = auth.uid() or public.is_school_admin(school_id))
      )$policy$;

    execute 'drop policy if exists school_memberships_admin_manage on public.school_memberships';
    execute $policy$create policy school_memberships_admin_manage on public.school_memberships
      for all to authenticated
      using (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and public.is_school_admin(school_id)
      )
      with check (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and public.is_school_admin(school_id)
      )$policy$;

    execute 'drop policy if exists classes_select_related on public.classes';
    execute $policy$create policy classes_select_related on public.classes
      for select to authenticated
      using (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and public.can_access_class(id)
      )$policy$;

    execute 'drop policy if exists classes_admin_manage on public.classes';
    execute $policy$create policy classes_admin_manage on public.classes
      for all to authenticated
      using (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and public.is_school_admin(school_id)
      )
      with check (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and public.is_school_admin(school_id)
      )$policy$;

    execute 'drop policy if exists class_enrollments_select_related on public.class_enrollments';
    execute $policy$create policy class_enrollments_select_related on public.class_enrollments
      for select to authenticated
      using (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and public.can_view_student_in_school(school_id, student_user_id)
      )$policy$;

    execute 'drop policy if exists class_enrollments_admin_manage on public.class_enrollments';
    execute $policy$create policy class_enrollments_admin_manage on public.class_enrollments
      for all to authenticated
      using (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and public.is_school_admin(school_id)
      )
      with check (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and public.is_school_admin(school_id)
      )$policy$;

    execute 'drop policy if exists teaching_assignments_select_related on public.teaching_assignments';
    execute $policy$create policy teaching_assignments_select_related on public.teaching_assignments
      for select to authenticated
      using (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and (teacher_user_id = auth.uid() or public.is_school_admin(school_id))
      )$policy$;

    execute 'drop policy if exists teaching_assignments_admin_manage on public.teaching_assignments';
    execute $policy$create policy teaching_assignments_admin_manage on public.teaching_assignments
      for all to authenticated
      using (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and public.is_school_admin(school_id)
      )
      with check (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and public.is_school_admin(school_id)
      )$policy$;

    execute 'drop policy if exists parent_student_links_select_related on public.parent_student_links';
    execute $policy$create policy parent_student_links_select_related on public.parent_student_links
      for select to authenticated
      using (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and (
          parent_user_id = auth.uid()
          or student_user_id = auth.uid()
          or public.is_school_admin(school_id)
        )
      )$policy$;

    execute 'drop policy if exists parent_student_links_admin_manage on public.parent_student_links';
    execute $policy$create policy parent_student_links_admin_manage on public.parent_student_links
      for all to authenticated
      using (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and public.is_school_admin(school_id)
      )
      with check (
        coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
        and public.is_school_admin(school_id)
      )$policy$;
  end if;
end
$anonymous_school_guard$;
