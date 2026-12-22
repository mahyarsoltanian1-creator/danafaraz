-- داناافراز: زیرساخت چندمدرسه‌ای و نقش‌های آموزشی
-- این migration افزایشی است؛ جدول‌ها و داده‌های فعلی را حذف یا بازنویسی نمی‌کند.
-- پس از بازبینی، این فایل را یک‌بار در Supabase SQL Editor اجرا کنید.

begin;

create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text unique,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint schools_name_not_blank check (length(trim(name)) > 0)
);

create table if not exists public.academic_years (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  title text not null,
  starts_on date,
  ends_on date,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint academic_years_dates_valid check (
    starts_on is null or ends_on is null or starts_on <= ends_on
  ),
  constraint academic_years_school_title_unique unique (school_id, title),
  constraint academic_years_id_school_unique unique (id, school_id)
);

create unique index if not exists academic_years_one_current_per_school
  on public.academic_years (school_id) where is_current;

create table if not exists public.school_memberships (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('student', 'parent', 'teacher', 'admin')),
  status text not null default 'pending'
    check (status in ('pending', 'active', 'suspended')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint school_memberships_unique_role unique (school_id, user_id, role),
  constraint school_memberships_id_school_unique unique (id, school_id)
);

create index if not exists school_memberships_user_school_idx
  on public.school_memberships (user_id, school_id, status);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  academic_year_id uuid not null,
  grade smallint not null check (grade between 7 and 9),
  section text not null,
  display_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint classes_section_not_blank check (length(trim(section)) > 0),
  constraint classes_academic_year_school_fk
    foreign key (academic_year_id, school_id)
    references public.academic_years(id, school_id) on delete cascade,
  constraint classes_id_school_unique unique (id, school_id),
  constraint classes_year_grade_section_unique
    unique (academic_year_id, grade, section)
);

create table if not exists public.class_enrollments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  class_id uuid not null,
  student_user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'active'
    check (status in ('active', 'completed', 'withdrawn')),
  created_at timestamptz not null default now(),
  constraint class_enrollments_class_school_fk
    foreign key (class_id, school_id)
    references public.classes(id, school_id) on delete cascade,
  constraint class_enrollments_unique_student unique (class_id, student_user_id),
  constraint class_enrollments_id_school_unique unique (id, school_id)
);

create index if not exists class_enrollments_student_idx
  on public.class_enrollments (student_user_id, status);

create table if not exists public.teaching_assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  class_id uuid not null,
  teacher_user_id uuid not null references auth.users(id) on delete cascade,
  subject_key text not null,
  status text not null default 'active'
    check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  constraint teaching_assignments_class_school_fk
    foreign key (class_id, school_id)
    references public.classes(id, school_id) on delete cascade,
  constraint teaching_assignments_unique
    unique (class_id, teacher_user_id, subject_key)
);

create index if not exists teaching_assignments_teacher_idx
  on public.teaching_assignments (teacher_user_id, class_id, status);

create table if not exists public.parent_student_links (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  parent_user_id uuid not null references auth.users(id) on delete cascade,
  student_user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'active', 'rejected', 'revoked')),
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  constraint parent_student_not_self check (parent_user_id <> student_user_id),
  constraint parent_student_links_unique unique (school_id, parent_user_id, student_user_id)
);

create index if not exists parent_student_links_parent_idx
  on public.parent_student_links (parent_user_id, school_id, status);
create index if not exists parent_student_links_student_idx
  on public.parent_student_links (student_user_id, school_id, status);


-- به‌روزرسانی خودکار زمان تغییر رکوردها.
drop trigger if exists schools_set_updated_at on public.schools;
create trigger schools_set_updated_at before update on public.schools
for each row execute procedure public.set_updated_at();

drop trigger if exists academic_years_set_updated_at on public.academic_years;
create trigger academic_years_set_updated_at before update on public.academic_years
for each row execute procedure public.set_updated_at();

drop trigger if exists school_memberships_set_updated_at on public.school_memberships;
create trigger school_memberships_set_updated_at before update on public.school_memberships
for each row execute procedure public.set_updated_at();

drop trigger if exists classes_set_updated_at on public.classes;
create trigger classes_set_updated_at before update on public.classes
for each row execute procedure public.set_updated_at();

-- توابع کمکی SECURITY DEFINER برای جلوگیری از recursion در policyهای RLS.
create or replace function public.is_school_admin(p_school_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.school_memberships sm
    where sm.school_id = p_school_id
      and sm.user_id = auth.uid()
      and sm.role = 'admin'
      and sm.status = 'active'
  );
$$;

create or replace function public.is_active_school_member(
  p_school_id uuid,
  p_roles text[] default null
)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.school_memberships sm
    where sm.school_id = p_school_id
      and sm.user_id = auth.uid()
      and sm.status = 'active'
      and (p_roles is null or sm.role = any(p_roles))
  );
$$;

create or replace function public.can_access_class(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.classes c
    where c.id = p_class_id
      and (
        public.is_school_admin(c.school_id)
        or exists (
          select 1
          from public.class_enrollments ce
          join public.school_memberships sm
            on sm.school_id = ce.school_id
           and sm.user_id = ce.student_user_id
           and sm.role = 'student'
           and sm.status = 'active'
          where ce.class_id = c.id
            and ce.status = 'active'
            and ce.student_user_id = auth.uid()
        )
        or exists (
          select 1
          from public.teaching_assignments ta
          join public.school_memberships sm
            on sm.school_id = ta.school_id
           and sm.user_id = ta.teacher_user_id
           and sm.role = 'teacher'
           and sm.status = 'active'
          where ta.class_id = c.id
            and ta.teacher_user_id = auth.uid()
            and ta.status = 'active'
        )
        or exists (
          select 1
          from public.class_enrollments ce
          join public.parent_student_links psl
            on psl.school_id = ce.school_id
           and psl.student_user_id = ce.student_user_id
           and psl.parent_user_id = auth.uid()
           and psl.status = 'active'
          join public.school_memberships sm
            on sm.school_id = psl.school_id
           and sm.user_id = psl.parent_user_id
           and sm.role = 'parent'
           and sm.status = 'active'
          where ce.class_id = c.id
            and ce.status = 'active'
        )
      )
  );
$$;

create or replace function public.can_view_student_in_school(
  p_school_id uuid,
  p_student_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    public.is_school_admin(p_school_id)
    or (
      p_student_user_id = auth.uid()
      and public.is_active_school_member(p_school_id, array['student'])
    )
    or exists (
      select 1
      from public.parent_student_links psl
      join public.school_memberships sm
        on sm.school_id = psl.school_id
       and sm.user_id = psl.parent_user_id
       and sm.role = 'parent'
       and sm.status = 'active'
      where psl.school_id = p_school_id
        and psl.student_user_id = p_student_user_id
        and psl.parent_user_id = auth.uid()
        and psl.status = 'active'
    )
    or exists (
      select 1
      from public.class_enrollments ce
      join public.teaching_assignments ta
        on ta.school_id = ce.school_id
       and ta.class_id = ce.class_id
       and ta.teacher_user_id = auth.uid()
       and ta.status = 'active'
      join public.school_memberships sm
        on sm.school_id = ta.school_id
       and sm.user_id = ta.teacher_user_id
       and sm.role = 'teacher'
       and sm.status = 'active'
      where ce.school_id = p_school_id
        and ce.student_user_id = p_student_user_id
        and ce.status = 'active'
    );
$$;

revoke all on function public.is_school_admin(uuid) from public;
revoke all on function public.is_active_school_member(uuid, text[]) from public;
revoke all on function public.can_access_class(uuid) from public;
revoke all on function public.can_view_student_in_school(uuid, uuid) from public;
grant execute on function public.is_school_admin(uuid) to authenticated;
grant execute on function public.is_active_school_member(uuid, text[]) to authenticated;
grant execute on function public.can_access_class(uuid) to authenticated;
grant execute on function public.can_view_student_in_school(uuid, uuid) to authenticated;

-- RLS: هر نقش فقط از رابطهٔ تأییدشدهٔ خودش به داده‌ها دسترسی می‌گیرد.
alter table public.schools enable row level security;
alter table public.academic_years enable row level security;
alter table public.school_memberships enable row level security;
alter table public.classes enable row level security;
alter table public.class_enrollments enable row level security;
alter table public.teaching_assignments enable row level security;
alter table public.parent_student_links enable row level security;

drop policy if exists schools_select_member on public.schools;
create policy schools_select_member on public.schools
  for select to authenticated
  using (public.is_active_school_member(id));

drop policy if exists schools_admin_manage on public.schools;
create policy schools_admin_manage on public.schools
  for all to authenticated
  using (public.is_school_admin(id))
  with check (public.is_school_admin(id));

drop policy if exists academic_years_select_member on public.academic_years;
create policy academic_years_select_member on public.academic_years
  for select to authenticated
  using (public.is_active_school_member(school_id));

drop policy if exists academic_years_admin_manage on public.academic_years;
create policy academic_years_admin_manage on public.academic_years
  for all to authenticated
  using (public.is_school_admin(school_id))
  with check (public.is_school_admin(school_id));

drop policy if exists school_memberships_select_scoped on public.school_memberships;
create policy school_memberships_select_scoped on public.school_memberships
  for select to authenticated
  using (user_id = auth.uid() or public.is_school_admin(school_id));

drop policy if exists school_memberships_admin_manage on public.school_memberships;
create policy school_memberships_admin_manage on public.school_memberships
  for all to authenticated
  using (public.is_school_admin(school_id))
  with check (public.is_school_admin(school_id));

drop policy if exists classes_select_related on public.classes;
create policy classes_select_related on public.classes
  for select to authenticated
  using (public.can_access_class(id));

drop policy if exists classes_admin_manage on public.classes;
create policy classes_admin_manage on public.classes
  for all to authenticated
  using (public.is_school_admin(school_id))
  with check (public.is_school_admin(school_id));

drop policy if exists class_enrollments_select_related on public.class_enrollments;
create policy class_enrollments_select_related on public.class_enrollments
  for select to authenticated
  using (public.can_view_student_in_school(school_id, student_user_id));

drop policy if exists class_enrollments_admin_manage on public.class_enrollments;
create policy class_enrollments_admin_manage on public.class_enrollments
  for all to authenticated
  using (public.is_school_admin(school_id))
  with check (public.is_school_admin(school_id));

drop policy if exists teaching_assignments_select_related on public.teaching_assignments;
create policy teaching_assignments_select_related on public.teaching_assignments
  for select to authenticated
  using (
    teacher_user_id = auth.uid()
    or public.is_school_admin(school_id)
  );

drop policy if exists teaching_assignments_admin_manage on public.teaching_assignments;
create policy teaching_assignments_admin_manage on public.teaching_assignments
  for all to authenticated
  using (public.is_school_admin(school_id))
  with check (public.is_school_admin(school_id));

drop policy if exists parent_student_links_select_related on public.parent_student_links;
create policy parent_student_links_select_related on public.parent_student_links
  for select to authenticated
  using (
    parent_user_id = auth.uid()
    or student_user_id = auth.uid()
    or public.is_school_admin(school_id)
  );

drop policy if exists parent_student_links_admin_manage on public.parent_student_links;
create policy parent_student_links_admin_manage on public.parent_student_links
  for all to authenticated
  using (public.is_school_admin(school_id))
  with check (public.is_school_admin(school_id));

grant select, insert, update, delete on
  public.schools,
  public.academic_years,
  public.school_memberships,
  public.classes,
  public.class_enrollments,
  public.teaching_assignments,
  public.parent_student_links
to authenticated;

commit;
