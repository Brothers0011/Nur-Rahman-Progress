-- =====================================================================
-- مخطط تقريبي للقاعدة الحقيقية، للاختبار المحلي فقط.
-- كُتب من src/integrations/supabase/types.ts ومن طريقة استعمال الكود للجداول،
-- لأن المخطط الحقيقي ليس في المستودع بعد. لا يُطبَّق على أي قاعدة حقيقية.
-- يحاكي أيضاً ما يقدمه Supabase: الأدوار، ومخطط auth، وauth.uid() وauth.jwt().
-- قواعد الصلاحيات هنا متساهلة عمداً ("كل مستخدم مسجل يفعل كل شيء")
-- حتى نختبر أن ملفاتنا تحمي حتى لو كانت القواعد الحقيقية متساهلة.
-- =====================================================================
create extension if not exists pgcrypto;

do $$ begin
  create role anon nologin;          exception when duplicate_object then null; end $$;
do $$ begin
  create role authenticated nologin; exception when duplicate_object then null; end $$;
do $$ begin
  create role service_role nologin bypassrls; exception when duplicate_object then null; end $$;

create schema if not exists auth;
grant usage on schema auth to anon, authenticated, service_role;
create or replace function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
$$;
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(auth.jwt()->>'sub', '')::uuid
$$;
create or replace function auth.role() returns text language sql stable as $$
  select auth.jwt()->>'role'
$$;

create table public.teachers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  username text not null unique,
  password text not null,
  auth_user_id uuid unique,
  password_changed boolean default false,
  classes text[],
  status text default 'active',
  can_manage_attendance boolean default false,
  can_manage_points boolean default false,
  can_manage_homework boolean default false,
  can_manage_students boolean default false,
  can_manage_classes boolean default false,
  can_manage_permissions boolean default false,
  can_manage_parents boolean default false,
  can_manage_teachers boolean default false,
  can_manage_announcements boolean default false,
  can_manage_reports boolean default false,
  can_manage_admin boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table public.parents (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text,
  username text not null unique,
  password text not null,
  auth_user_id uuid unique,
  password_changed boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  class_name text,
  teacher_id uuid references public.teachers(id),
  student_count int default 0,
  student_numbers int[] default '{}',
  created_at timestamptz default now()
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  student_number serial unique,
  first_name text not null,
  last_name text not null,
  birth_year int,
  class_name text,
  parent_id uuid references public.parents(id),
  username text not null unique,
  password text not null,
  auth_user_id uuid unique,
  password_changed boolean default false,
  status text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table public.attendance_lessons (
  id bigserial primary key,
  lesson_date date,
  lesson_day text,
  class_name text,
  students_here int[],
  students_absent int[],
  students_excused int[],
  semester_id uuid,
  created_at timestamptz default now()
);

create table public.recitations (
  id uuid primary key default gen_random_uuid(),
  lesson_id bigint,
  student_number int,
  subject_category text,
  recitations_category text,
  recitation_type text,
  surah_name text,
  surah_name_end text,
  pages_quanity int[],
  verses_quantity int[],
  recitation_mark text,
  notes text,
  semester_id uuid,
  created_at timestamptz default now()
);

create table public.student_points (
  id uuid primary key default gen_random_uuid(),
  student_number int,
  points int not null,
  reason text,
  teacher_id uuid,
  created_at timestamptz default now()
);

create table public.homeworks (
  id uuid primary key default gen_random_uuid(),
  title text,
  description text,
  target_class text,
  target_student_id uuid,
  teacher_id uuid,
  created_at timestamptz default now()
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text, content text, is_active boolean default true,
  created_at timestamptz default now()
);

-- قواعد متساهلة (أسوأ حالة): كل مستخدم مسجل يقرأ ويكتب كل شيء
do $$
declare t text;
begin
  foreach t in array array['teachers','parents','classes','students','attendance_lessons',
                           'recitations','student_points','homeworks','announcements'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "stub_all" on public.%I for all to authenticated using (true) with check (true)', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated, service_role', t);
  end loop;
end $$;
grant usage on schema public to anon, authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
