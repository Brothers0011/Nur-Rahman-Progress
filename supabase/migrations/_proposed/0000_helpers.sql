-- =====================================================================
-- 0000: دوال مساعدة للصلاحيات (لا تغيّر أي بيانات ولا أي جدول)
-- ---------------------------------------------------------------------
-- بالعربية البسيطة: دوال صغيرة تجيب عن أسئلة مثل "من المعلم الذي يستعمل
-- الموقع الآن؟" و"هل يدرّس هذه الحلقة؟". تستعملها الملفات التالية في قواعد
-- الصلاحيات حتى لا نكرر المنطق نفسه في كل مكان.
--
-- غير مطبَّق. يراجعه ويطبقه مسؤول الموقع فقط، بعد مقارنته بالمخطط الحقيقي.
-- التراجع: 0000_helpers.down.sql
-- =====================================================================

-- رقم صف المعلم (أو المساعد) الحالي، أو null
create or replace function public.nr_teacher_id()
returns uuid
language sql stable security definer set search_path = public
as $$
  select t.id from public.teachers t where t.auth_user_id = auth.uid() limit 1
$$;

-- رقم صف ولي الأمر الحالي، أو null
create or replace function public.nr_parent_id()
returns uuid
language sql stable security definer set search_path = public
as $$
  select p.id from public.parents p where p.auth_user_id = auth.uid() limit 1
$$;

-- هل المستخدم الحالي مدير عام؟
create or replace function public.nr_is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce((
    select t.can_manage_admin from public.teachers t where t.auth_user_id = auth.uid() limit 1
  ), false)
$$;

-- هل المستخدم الحالي حساب "أستاذ مساعد"؟
-- يعمل قبل إضافة العمود is_helper (الملف 0008) وبعده:
-- يقرأ العمود إن وُجد، وإلا يعتمد على اللاحقة _HELPER في اسم المستخدم (الطريقة الحالية).
create or replace function public.nr_is_helper()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce((
    select coalesce((to_jsonb(t)->>'is_helper')::boolean, false)
           or upper(t.username) like '%\_HELPER'
    from public.teachers t where t.auth_user_id = auth.uid() limit 1
  ), false)
$$;

-- حلقات المعلم (أو المساعد) الحالي
create or replace function public.nr_teacher_classes()
returns text[]
language sql stable security definer set search_path = public
as $$
  select coalesce((
    select t.classes from public.teachers t where t.auth_user_id = auth.uid() limit 1
  ), '{}'::text[])
$$;

-- هل يستطيع المستخدم الحالي العمل على هذه الحلقة؟ (المدير العام: كل الحلقات)
create or replace function public.nr_can_teach_class(p_class_name text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce(p_class_name is not null and (
    public.nr_is_admin() or p_class_name = any(public.nr_teacher_classes())
  ), false)
$$;

-- هل للمستخدم الحالي (ولي أمر) ابن في هذه الحلقة؟
create or replace function public.nr_parent_has_class(p_class_name text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.students s
    where s.parent_id = public.nr_parent_id() and s.class_name = p_class_name
  )
$$;

-- حلقة الطالب من رقمه
create or replace function public.nr_student_class(p_student_number int)
returns text
language sql stable security definer set search_path = public
as $$
  select s.class_name from public.students s where s.student_number = p_student_number limit 1
$$;

-- هل يطلب هذا الاستدعاء مستخدمٌ مسجل عادي (لا الخادم ولا المسؤول من لوحة Supabase)؟
create or replace function public.nr_is_end_user()
returns boolean
language sql stable
as $$
  select coalesce(auth.jwt()->>'role', '') in ('authenticated', 'anon')
$$;

revoke all on function public.nr_teacher_id(), public.nr_parent_id(), public.nr_is_admin(),
  public.nr_is_helper(), public.nr_teacher_classes(), public.nr_can_teach_class(text),
  public.nr_parent_has_class(text), public.nr_student_class(int), public.nr_is_end_user()
  from public, anon;
grant execute on function public.nr_teacher_id(), public.nr_parent_id(), public.nr_is_admin(),
  public.nr_is_helper(), public.nr_teacher_classes(), public.nr_can_teach_class(text),
  public.nr_parent_has_class(text), public.nr_student_class(int), public.nr_is_end_user()
  to authenticated, service_role;
