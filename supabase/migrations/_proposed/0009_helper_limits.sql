-- =====================================================================
-- 0009: حدود الأستاذ المساعد داخل القاعدة نفسها
-- ---------------------------------------------------------------------
-- بالعربية البسيطة: حدود المساعد اليوم (حلقات معلمه فقط، التسميع والحضور فقط)
-- موجودة في شاشات الموقع فقط. من يعرف قليلاً من البرمجة يستطيع بحساب المساعد أن يطلب
-- من القاعدة مباشرة ما يشاء بصلاحيات معلم عادي.
-- هذا الملف يضيف قواعد "مقيِّدة" (restrictive) تنطبق على حسابات المساعدين وحدها:
--   الطلاب: يقرأ طلاب حلقات معلمه فقط، ولا يضيف ولا يعدّل ولا يحذف.
--   الدروس (الحضور): يقرأ ويعدّل دروس حلقاته فقط، ولا يضيف درساً ولا يحذفه.
--   التسميع والنقاط والواجبات: لطلاب حلقاته فقط.
--   المعلمون: يرى صفه وصف معلمه فقط. أولياء الأمور: لا يرى شيئاً. الحلقات: حلقاته فقط.
--   وكل ذلك فقط ما دام رابط دخوله صالحاً (nr_helper_session_ok): بعد انتهائه لا يرى ولا يكتب شيئاً.
-- القاعدة المقيِّدة لا تعطي أحداً صلاحية جديدة، بل تضيّق فقط، ولا تمس المعلمين
-- وأولياء الأمور والطلاب (شرطها يبدأ بـ "ليس مساعداً، أو...").
--
-- تنبيه للمسؤول: القواعد تعمل فقط على جدول فيه "أمان الصفوف" (RLS) مفعّل.
-- شغّل الاستعلام في tests/check_live_rls.sql أولاً لترى الجداول التي ليس فيها RLS.
-- لا تفعّل RLS على جدول ليس فيه دون كتابة قواعد له، وإلا توقف الموقع عن قراءته.
-- غير مطبَّق. التراجع: 0009_helper_limits.down.sql
-- =====================================================================

-- هل جلسة المساعد ما زالت صالحة؟
-- المساعد الذي دخل برابط (له دعوات في helper_invites) يعمل فقط ما دامت عنده دعوة لم تنتهِ ولم تُلغَ.
-- فانتهاء الرابط أو إلغاؤه يوقف صلاحياته فوراً، حتى لو بقي داخلاً في هاتفه.
-- المساعد القديم الذي دخل بكلمة مرور (لا دعوات له أبداً) يبقى كما هو حتى ينتقل إلى الروابط.
create or replace function public.nr_helper_session_ok()
returns boolean
language sql stable security definer set search_path = public
as $$
  select not exists (select 1 from public.helper_invites i where i.helper_teacher_id = public.nr_teacher_id())
      or exists (select 1 from public.helper_invites i
                 where i.helper_teacher_id = public.nr_teacher_id()
                   and i.revoked_at is null and i.expires_at > now())
$$;
revoke all on function public.nr_helper_session_ok() from public, anon;
grant execute on function public.nr_helper_session_ok() to authenticated, service_role;

-- المعلم صاحب المساعد الحالي (دالة حتى لا تقرأ قاعدةُ جدول المعلمين الجدولَ نفسه فتدور)
create or replace function public.nr_helper_owner_id()
returns uuid
language sql stable security definer set search_path = public
as $$
  select coalesce(
    (to_jsonb(h)->>'owner_teacher_id')::uuid,
    (select o.id from public.teachers o
      where upper(o.username) = regexp_replace(upper(h.username), '_HELPER$', '') limit 1))
  from public.teachers h where h.auth_user_id = auth.uid() limit 1
$$;
revoke all on function public.nr_helper_owner_id() from public, anon;
grant execute on function public.nr_helper_owner_id() to authenticated, service_role;

do $$
declare
  -- الجدول، وشرط "الصف من حلقات المساعد"
  spec text[][] := array[
    ['students',           'class_name = any((select public.nr_teacher_classes())::text[])'],
    ['attendance_lessons', 'class_name = any((select public.nr_teacher_classes())::text[])'],
    ['recitations',        'public.nr_student_class(student_number) = any((select public.nr_teacher_classes())::text[])'],
    ['student_points',     'public.nr_student_class(student_number) = any((select public.nr_teacher_classes())::text[])'],
    ['homeworks',          'target_class = any((select public.nr_teacher_classes())::text[])'],
    ['classes',            'class_name = any((select public.nr_teacher_classes())::text[])'],
    ['teachers',           'id = (select public.nr_teacher_id()) or id = (select public.nr_helper_owner_id())'],
    ['parents',            'false']
  ];
  -- ما يُمنع على المساعد تماماً في كل جدول: i إضافة، u تعديل، d حذف
  deny_all text[][] := array[
    ['students', 'iud'], ['attendance_lessons', 'id'], ['classes', 'iud'],
    ['teachers', 'iud'], ['parents', 'iud']
  ];
  i int;
  j int;
  t text;
  cond text;
  denied text;
begin
  for i in 1 .. array_length(spec, 1) loop
    t := spec[i][1];
    cond := spec[i][2];
    if to_regclass('public.' || t) is null then
      raise notice 'skip %: table not found', t;
      continue;
    end if;
    denied := '';
    for j in 1 .. array_length(deny_all, 1) loop
      if deny_all[j][1] = t then denied := deny_all[j][2]; end if;
    end loop;

    execute format('drop policy if exists nr_helper_select on public.%I', t);
    execute format('create policy nr_helper_select on public.%I as restrictive for select to authenticated
                    using (not (select public.nr_is_helper()) or ((select public.nr_helper_session_ok()) and (%s)))', t, cond);

    execute format('drop policy if exists nr_helper_insert on public.%I', t);
    execute format('create policy nr_helper_insert on public.%I as restrictive for insert to authenticated
                    with check (not (select public.nr_is_helper()) or ((select public.nr_helper_session_ok()) and (%s)))', t,
                   case when position('i' in denied) > 0 then 'false' else cond end);

    execute format('drop policy if exists nr_helper_update on public.%I', t);
    execute format('create policy nr_helper_update on public.%1$I as restrictive for update to authenticated
                    using (not (select public.nr_is_helper()) or ((select public.nr_helper_session_ok()) and (%2$s))) with check (not (select public.nr_is_helper()) or ((select public.nr_helper_session_ok()) and (%2$s)))', t,
                   case when position('u' in denied) > 0 then 'false' else cond end);

    execute format('drop policy if exists nr_helper_delete on public.%I', t);
    execute format('create policy nr_helper_delete on public.%I as restrictive for delete to authenticated
                    using (not (select public.nr_is_helper()) or ((select public.nr_helper_session_ok()) and (%s)))', t,
                   case when position('d' in denied) > 0 then 'false' else cond end);
  end loop;
end $$;
