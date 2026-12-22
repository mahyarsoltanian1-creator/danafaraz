-- داناافراز | دسترسی ابری حساب‌های بدون ایمیل و خبرهای سایت
-- اجرا پس از schema.sql و 20261220_anonymous_access.sql
-- کاربران ناشناس Supabase نقش authenticated دارند و با auth.uid() فقط داده‌های خود را می‌بینند.

alter table public.profiles enable row level security;
alter table public.study_notes enable row level security;
alter table public.learning_progress enable row level security;
alter table public.activity_events enable row level security;

drop policy if exists "profile_select_own" on public.profiles;
create policy "profile_select_own" on public.profiles
  for select to authenticated using (auth.uid() = id);

drop policy if exists "profile_update_own" on public.profiles;
create policy "profile_update_own" on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "notes_select_own" on public.study_notes;
create policy "notes_select_own" on public.study_notes
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "notes_insert_own" on public.study_notes;
create policy "notes_insert_own" on public.study_notes
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "notes_update_own" on public.study_notes;
create policy "notes_update_own" on public.study_notes
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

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
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "events_select_own" on public.activity_events;
create policy "events_select_own" on public.activity_events
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "events_insert_own" on public.activity_events;
create policy "events_insert_own" on public.activity_events
  for insert to authenticated with check (auth.uid() = user_id);

-- خبرهای عمومی داناافراز؛ فقط ردیف‌های منتشرشده برای کاربران قابل خواندن‌اند.
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null default '',
  body text not null default '',
  category text not null default 'خبر',
  is_published boolean not null default false,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists announcements_published_idx
  on public.announcements (published_at desc)
  where is_published = true;

alter table public.announcements enable row level security;
drop policy if exists "announcements_read_published" on public.announcements;
create policy "announcements_read_published" on public.announcements
  for select to anon, authenticated
  using (is_published = true and published_at <= now());

grant select on public.announcements to anon, authenticated;
-- عمداً هیچ مجوز درج/ویرایش عمومی داده نشده است.
-- مالک پروژه خبرها را از SQL Editor منتشر می‌کند؛ کلید service_role هرگز وارد مرورگر نمی‌شود.

-- کاربران ناشناس، مانند دیگر کاربران authenticated، فقط ردیف‌های متعلق به خود را می‌بینند.
-- این دسترسی باعث بازیابی حساب ناشناس در دستگاه دیگر نمی‌شود؛ برای آن باید هویت دائمی پیوند داده شود.