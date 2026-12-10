-- =====================================================================
-- 20261210: ما تحتاجه القاعدة لميزات النسخة المحلية الجديدة (ملف واحد يُلصق في SQL Editor)
-- ---------------------------------------------------------------------
-- بالعربية البسيطة:
--   1) جدول الواجبات homeworks (إن لم يكن موجوداً): واجب كل طالب بعد التسميع، وواجب الدرس،
--      وحذف الدرس من "السجل" (الخطأ: Could not find the table 'public.homeworks').
--   2) جدول إعدادات الحلقة class_settings: نقاط التقديرات، ومعايير الحلقة، والأتمتة،
--      ومستوى بطاقة الطالب، محفوظة في القاعدة بدل جهاز المعلم (فيراها المساعد وكل جهاز).
--   3) دوال صلاحيات صغيرة (nr_*) تستعملها قواعد الجدولين.
--
-- آمن:
--   - لا يحذف أي جدول ولا عمود ولا صف، ولا يعدّل أي بيانات موجودة.
--   - كل أمر يتخطى ما هو موجود (if not exists / create or replace)، فتشغيله مرتين لا يضر.
--   - كله داخل begin/commit: إن فشل أي سطر لا يُطبَّق شيء منه.
--   - قواعد الصلاحيات (RLS) تُضاف للجداول الجديدة فقط. إن كان جدول homeworks موجوداً من قبل
--     فلا تُغيَّر صلاحياته، تُضاف له الفهارس فقط.
--
-- قبل التشغيل: خذ نسخة احتياطية (Database → Backups).
-- بعده: لا حاجة لبناء جديد للموقع، فهو يكتشف الجدولين وحده.
-- لا يشمل: رابط المساعد المؤقت (يحتاج نشر الدالة السحابية manage-user، انظر README.md).
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1) دوال الصلاحيات (نفس 0000_helpers.sql): تقرأ فقط، لا تغيّر شيئاً
-- ---------------------------------------------------------------------
create or replace function public.nr_teacher_id()
returns uuid language sql stable security definer set search_path = public
as $$ select t.id from public.teachers t where t.auth_user_id = auth.uid() limit 1 $$;

create or replace function public.nr_parent_id()
returns uuid language sql stable security definer set search_path = public
as $$ select p.id from public.parents p where p.auth_user_id = auth.uid() limit 1 $$;

create or replace function public.nr_student_id()
returns uuid language sql stable security definer set search_path = public
as $$ select s.id from public.students s where s.auth_user_id = auth.uid() limit 1 $$;

create or replace function public.nr_is_admin()
returns boolean language sql stable security definer set search_path = public
as $$
  select coalesce((select t.can_manage_admin from public.teachers t where t.auth_user_id = auth.uid() limit 1), false)
$$;

create or replace function public.nr_is_helper()
returns boolean language sql stable security definer set search_path = public
as $$
  select coalesce((
    select coalesce((to_jsonb(t)->>'is_helper')::boolean, false) or upper(t.username) like '%\_HELPER'
    from public.teachers t where t.auth_user_id = auth.uid() limit 1
  ), false)
$$;

create or replace function public.nr_teacher_classes()
returns text[] language sql stable security definer set search_path = public
as $$
  select coalesce((select t.classes from public.teachers t where t.auth_user_id = auth.uid() limit 1), '{}'::text[])
$$;

create or replace function public.nr_can_teach_class(p_class_name text)
returns boolean language sql stable security definer set search_path = public
as $$
  select coalesce(p_class_name is not null and (public.nr_is_admin() or p_class_name = any(public.nr_teacher_classes())), false)
$$;

create or replace function public.nr_parent_has_class(p_class_name text)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.students s where s.parent_id = public.nr_parent_id() and s.class_name = p_class_name)
$$;

-- هل هذا الطالب هو المستخدم الحالي، أو ابن له؟
create or replace function public.nr_is_my_student(p_student_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select p_student_id is not null and exists (
    select 1 from public.students s
    where s.id = p_student_id
      and (s.auth_user_id = auth.uid() or (s.parent_id is not null and s.parent_id = public.nr_parent_id()))
  )
$$;

create or replace function public.nr_class_name(p_class_id uuid)
returns text language sql stable security definer set search_path = public
as $$ select c.class_name from public.classes c where c.id = p_class_id $$;

revoke all on function public.nr_teacher_id(), public.nr_parent_id(), public.nr_student_id(), public.nr_is_admin(),
  public.nr_is_helper(), public.nr_teacher_classes(), public.nr_can_teach_class(text),
  public.nr_parent_has_class(text), public.nr_is_my_student(uuid), public.nr_class_name(uuid)
  from public, anon;
grant execute on function public.nr_teacher_id(), public.nr_parent_id(), public.nr_student_id(), public.nr_is_admin(),
  public.nr_is_helper(), public.nr_teacher_classes(), public.nr_can_teach_class(text),
  public.nr_parent_has_class(text), public.nr_is_my_student(uuid), public.nr_class_name(uuid)
  to authenticated, service_role;

-- ---------------------------------------------------------------------
-- 2) جدول الواجبات homeworks
--    title: عنوان الواجب، description: تفاصيله (JSON كما يكتبه الموقع)
--    target_class: الحلقة، target_student_id: الطالب (فارغ = واجب للحلقة كلها)
-- ---------------------------------------------------------------------
do $$
begin
  if to_regclass('public.homeworks') is null then
    create table public.homeworks (
      id uuid primary key default gen_random_uuid(),
      title text,
      description text,
      target_class text,
      target_student_id uuid references public.students(id) on delete cascade,
      teacher_id uuid references public.teachers(id) on delete set null,
      created_at timestamptz not null default now()
    );
    comment on table public.homeworks is 'واجبات الطلاب: واجب كل طالب بعد التسميع، وواجب الدرس';

    alter table public.homeworks enable row level security;

    -- يقرأ: معلم الحلقة ومساعده والمدير، والطالب نفسه، وولي أمره
    create policy homeworks_read on public.homeworks for select to authenticated
      using (
        public.nr_can_teach_class(target_class)
        or public.nr_is_my_student(target_student_id)
        or (target_student_id is null and public.nr_parent_has_class(target_class))
      );
    -- يكتب ويعدّل ويحذف: معلم الحلقة ومساعده (يسجّل التسميع) والمدير
    create policy homeworks_insert on public.homeworks for insert to authenticated
      with check (public.nr_can_teach_class(target_class));
    create policy homeworks_update on public.homeworks for update to authenticated
      using (public.nr_can_teach_class(target_class))
      with check (public.nr_can_teach_class(target_class));
    create policy homeworks_delete on public.homeworks for delete to authenticated
      using (public.nr_can_teach_class(target_class));

    grant select, insert, update, delete on public.homeworks to authenticated;
    grant all on public.homeworks to service_role;
  end if;
end $$;

-- الأعمدة التي يستعملها الموقع (إن كان الجدول قديماً وينقصه شيء منها)
alter table public.homeworks add column if not exists title text;
alter table public.homeworks add column if not exists description text;
alter table public.homeworks add column if not exists target_class text;
alter table public.homeworks add column if not exists target_student_id uuid;
alter table public.homeworks add column if not exists teacher_id uuid;
alter table public.homeworks add column if not exists created_at timestamptz default now();

create index if not exists homeworks_student_created_idx on public.homeworks (target_student_id, created_at desc);
create index if not exists homeworks_class_idx on public.homeworks (target_class);

-- ---------------------------------------------------------------------
-- 3) إعدادات كل حلقة class_settings (نفس 0002 و0013)
--    لا صف لحلقة = القيم الافتراضية، فلا يتغير شيء حتى يحفظ المعلم إعداداته
-- ---------------------------------------------------------------------
do $$
begin
  if to_regclass('public.class_settings') is null then
    create table public.class_settings (
      class_id uuid primary key references public.classes(id) on delete cascade,
      points_by_mark jsonb not null default '{"excellent":5,"very_good":4,"good":3,"acceptable":2,"repeat":0}'::jsonb,
      bonus_points jsonb not null default '{"punctual":5,"behavior":5,"tafsir":5}'::jsonb,
      visible_categories text[] not null default '{memorization,tilawa}'::text[],
      card_level smallint check (card_level in (1, 2)),
      criteria jsonb,
      automation jsonb,
      updated_at timestamptz not null default now(),
      updated_by uuid references public.teachers(id) on delete set null,
      constraint class_settings_points_is_object check (jsonb_typeof(points_by_mark) = 'object'),
      constraint class_settings_bonus_is_object check (jsonb_typeof(bonus_points) = 'object'),
      constraint class_settings_categories_check check (visible_categories <@ '{memorization,tilawa,reading,test}'::text[]),
      constraint class_settings_criteria_shape check (criteria is null or (jsonb_typeof(criteria) = 'array' and jsonb_array_length(criteria) <= 12 and pg_column_size(criteria) < 32768)),
      constraint class_settings_automation_shape check (automation is null or jsonb_typeof(automation) = 'object')
    );
    comment on table public.class_settings is 'إعدادات كل حلقة: النقاط والمعايير والأتمتة ومستوى البطاقة';

    alter table public.class_settings enable row level security;

    -- يقرأ: معلم الحلقة ومساعده والمدير وأولياء أمور طلابها. يكتب: معلم الحلقة والمدير (لا المساعد)
    create policy class_settings_read on public.class_settings for select to authenticated
      using (public.nr_can_teach_class(public.nr_class_name(class_id)) or public.nr_parent_has_class(public.nr_class_name(class_id)));
    create policy class_settings_insert on public.class_settings for insert to authenticated
      with check (not public.nr_is_helper() and public.nr_can_teach_class(public.nr_class_name(class_id)));
    create policy class_settings_update on public.class_settings for update to authenticated
      using (not public.nr_is_helper() and public.nr_can_teach_class(public.nr_class_name(class_id)))
      with check (not public.nr_is_helper() and public.nr_can_teach_class(public.nr_class_name(class_id)));
    create policy class_settings_delete on public.class_settings for delete to authenticated
      using (not public.nr_is_helper() and public.nr_can_teach_class(public.nr_class_name(class_id)));

    grant select, insert, update, delete on public.class_settings to authenticated;
    grant all on public.class_settings to service_role;
  end if;
end $$;

-- إن كان الجدول موجوداً من 0002 بلا خانتي 0013
alter table public.class_settings add column if not exists criteria jsonb;
alter table public.class_settings add column if not exists automation jsonb;
alter table public.class_settings add column if not exists card_level smallint;

-- وقت التعديل وصاحبه تلقائياً
create or replace function public.nr_class_settings_touch()
returns trigger language plpgsql
as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce(public.nr_teacher_id(), new.updated_by);
  return new;
end;
$$;
drop trigger if exists class_settings_touch on public.class_settings;
create trigger class_settings_touch before insert or update on public.class_settings
  for each row execute function public.nr_class_settings_touch();

commit;

-- يحدّث ذاكرة Supabase حتى يرى الموقع الجدولين فوراً
notify pgrst, 'reload schema';
