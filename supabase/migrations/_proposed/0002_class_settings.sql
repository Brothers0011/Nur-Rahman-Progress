-- =====================================================================
-- 0002: إعدادات كل حلقة (القرار ق8 وق12)
-- ---------------------------------------------------------------------
-- بالعربية البسيطة: أرقام النقاط محفوظة اليوم على جهاز المعلم فقط، فهاتف المساعد
-- يعطي أرقاماً مختلفة. هذا الجدول يحفظ لكل حلقة:
--   points_by_mark: نقاط كل تقدير (الافتراضي: ممتاز 5، جيد جداً 4، جيد 3، مقبول 2، إعادة 0)
--   bonus_points: نقاط المعايير الأخرى (الحضور في الوقت 5، الأدب والسلوك 5، واجب التفسير 5)
--   visible_categories: الفئات الظاهرة في شاشة التسميع (الحفظ والتلاوة افتراضياً)
--   card_level: مستوى بطاقة الطالب (1 أو 2) بدل تخمينه من اسم الحلقة. فارغ = التخمين القديم
-- لا صف لحلقة = تُستعمل القيم الافتراضية، فلا يتغير شيء حتى يحفظ المعلم إعداداته.
--
-- من يقرأ: معلم الحلقة ومساعده، والمدير العام، وأولياء أمور طلابها (للبطاقة).
-- من يكتب: معلم الحلقة والمدير العام فقط (لا المساعد).
-- غير مطبَّق. التراجع: 0002_class_settings.down.sql
-- =====================================================================

create table if not exists public.class_settings (
  class_id uuid primary key references public.classes(id) on delete cascade,
  points_by_mark jsonb not null
    default '{"excellent":5,"very_good":4,"good":3,"acceptable":2,"repeat":0}'::jsonb,
  bonus_points jsonb not null
    default '{"punctual":5,"behavior":5,"tafsir":5}'::jsonb,
  visible_categories text[] not null default '{memorization,tilawa}'::text[],
  card_level smallint check (card_level in (1, 2)),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.teachers(id) on delete set null,
  constraint class_settings_points_is_object check (jsonb_typeof(points_by_mark) = 'object'),
  constraint class_settings_bonus_is_object check (jsonb_typeof(bonus_points) = 'object'),
  constraint class_settings_categories_check
    check (visible_categories <@ '{memorization,tilawa,reading,test}'::text[])
);

comment on table public.class_settings is 'إعدادات كل حلقة: أرقام النقاط والفئات الظاهرة ومستوى البطاقة';

-- اسم الحلقة من رقمها (للصلاحيات)
create or replace function public.nr_class_name(p_class_id uuid)
returns text
language sql stable security definer set search_path = public
as $$
  select c.class_name from public.classes c where c.id = p_class_id
$$;
revoke all on function public.nr_class_name(uuid) from public, anon;
grant execute on function public.nr_class_name(uuid) to authenticated, service_role;

-- يحدّث وقت التعديل وصاحبه تلقائياً
create or replace function public.nr_class_settings_touch()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce(public.nr_teacher_id(), new.updated_by);
  return new;
end;
$$;

drop trigger if exists class_settings_touch on public.class_settings;
create trigger class_settings_touch
  before insert or update on public.class_settings
  for each row execute function public.nr_class_settings_touch();

alter table public.class_settings enable row level security;

drop policy if exists class_settings_read on public.class_settings;
create policy class_settings_read on public.class_settings
  for select to authenticated
  using (
    public.nr_can_teach_class(public.nr_class_name(class_id))
    or public.nr_parent_has_class(public.nr_class_name(class_id))
  );

drop policy if exists class_settings_insert on public.class_settings;
create policy class_settings_insert on public.class_settings
  for insert to authenticated
  with check (not (select public.nr_is_helper()) and public.nr_can_teach_class(public.nr_class_name(class_id)));

drop policy if exists class_settings_update on public.class_settings;
create policy class_settings_update on public.class_settings
  for update to authenticated
  using (not (select public.nr_is_helper()) and public.nr_can_teach_class(public.nr_class_name(class_id)))
  with check (not (select public.nr_is_helper()) and public.nr_can_teach_class(public.nr_class_name(class_id)));

drop policy if exists class_settings_delete on public.class_settings;
create policy class_settings_delete on public.class_settings
  for delete to authenticated
  using (not (select public.nr_is_helper()) and public.nr_can_teach_class(public.nr_class_name(class_id)));

grant select, insert, update, delete on public.class_settings to authenticated;
grant all on public.class_settings to service_role;
