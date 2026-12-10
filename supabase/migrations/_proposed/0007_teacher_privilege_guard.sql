-- =====================================================================
-- 0007: حارس صلاحيات المعلمين (لا يصنع أحدٌ مديراً عاماً إلا المدير العام)
-- ---------------------------------------------------------------------
-- بالعربية البسيطة: صفحة "إدارة المعلمين" تغيّر صلاحيات المعلمين مباشرة من المتصفح.
-- فإن كانت قواعد جدول المعلمين متساهلة، يستطيع معلم عادي أن يجعل نفسه مديراً عاماً،
-- أو أن يغيّر صلاحيات المدير. هذا الحارس يعمل داخل القاعدة عند كل إضافة أو تعديل لمعلم،
-- مهما كان الطريق (الموقع، أو طلب مباشر)، ويمنع:
--   1) منح صلاحية المدير العام (can_manage_admin) أو سحبها، إلا من مدير عام.
--   2) أي تعديل على صف مدير عام، إلا من مدير عام.
--   3) أن يغيّر معلمٌ صلاحياتِ نفسه أو حلقاتِه أو اسمَ مستخدمه (الحلقات هي أساس كل قواعد الصلاحيات:
--      من أضاف لنفسه حلقة غيره لرأى هواتف أوليائها وسجّل حضورها). تنبيه: صفحة الإعدادات اليوم تسمح
--      للمعلم باختيار حلقاته بنفسه؛ بعد هذا الحارس يختارها له من يملك "إدارة المعلمين" أو المدير.
--   4) أن يعدّل من لا يملك "إدارة المعلمين" صفَّ معلم آخر، أو يضيف معلماً.
--   5) أي تعديل من حساب "أستاذ مساعد" على جدول المعلمين.
--   6) تغيير ربط الحساب (auth_user_id)، إلا ربط صف غير مربوط بصاحبه عند أول دخول (كما يفعل الدخول اليوم)،
--      بشرط أن يطابق اسم المستخدم في الصف بريد الدخول.
-- لا يمنع شيئاً تفعله الدالة السحابية manage-user أو المسؤول من لوحة Supabase (فهي ليست "مستخدماً عادياً").
--
-- غير مطبَّق. التراجع: 0007_teacher_privilege_guard.down.sql
-- =====================================================================

create or replace function public.nr_guard_teacher_privileges()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  caller_is_admin boolean := public.nr_is_admin();
  caller_id uuid := public.nr_teacher_id();
  caller_can_manage_teachers boolean;
  flags_changed boolean;
  new_j jsonb := to_jsonb(new);
  old_j jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end;
  k text;
begin
  -- الخادم (service_role) والمسؤول من لوحة Supabase لا يمرّان بهذا الحارس
  if not public.nr_is_end_user() then
    return new;
  end if;

  -- ربط صف غير مربوط بصاحبه عند أول دخول (ولا شيء غيره): مسموح كما اليوم،
  -- بشرط أن يطابق اسمُ المستخدم في الصف بريدَ الدخول (username@teacher.nur-rahman.com)
  if tg_op = 'UPDATE' and old.auth_user_id is null and new.auth_user_id = auth.uid()
     and lower(old.username) || '@teacher.nur-rahman.com' = lower(coalesce(auth.jwt()->>'email', ''))
     and (new_j - 'auth_user_id' - 'updated_at') = (old_j - 'auth_user_id' - 'updated_at') then
    return new;
  end if;

  if public.nr_is_helper() then
    raise exception 'helper accounts cannot change teachers' using errcode = '42501';
  end if;

  if caller_is_admin then
    return new;
  end if;

  -- صف مدير عام: لا يمسه إلا مدير عام
  if tg_op = 'UPDATE' and coalesce(old.can_manage_admin, false) then
    raise exception 'only an admin can change an admin' using errcode = '42501';
  end if;
  if coalesce(new.can_manage_admin, false) then
    raise exception 'only an admin can grant admin' using errcode = '42501';
  end if;

  select coalesce(t.can_manage_teachers, false) into caller_can_manage_teachers
    from public.teachers t where t.id = caller_id;
  caller_can_manage_teachers := coalesce(caller_can_manage_teachers, false);

  -- صفوف المعلمين الآخرين وإضافة معلم: لمن يملك "إدارة المعلمين" فقط
  if (tg_op = 'INSERT' or new.id is distinct from caller_id) and not caller_can_manage_teachers then
    raise exception 'no permission to manage teachers' using errcode = '42501';
  end if;

  -- الخانات المحمية: الصلاحيات، وصفة المساعد، والحلقات (عليها تُبنى كل قواعد الصلاحيات)، واسم المستخدم
  flags_changed := false;
  for k in select jsonb_object_keys(new_j) loop
    if (k like 'can\_manage\_%' or k in ('is_helper', 'owner_teacher_id', 'classes', 'username'))
       and (new_j -> k) is distinct from coalesce(old_j -> k, 'null'::jsonb)
       and not (tg_op = 'INSERT' and coalesce(new_j ->> k, 'false') in ('false', 'null')) then
      flags_changed := true;
    end if;
  end loop;

  -- لا يغيّر المعلم صلاحياته ولا حلقاته ولا اسم مستخدمه بنفسه
  if flags_changed and tg_op = 'UPDATE' and new.id = caller_id then
    raise exception 'you cannot change your own permissions or classes' using errcode = '42501';
  end if;

  -- ربط الحساب لا يتغير إلا بالطريق أعلاه (أو من الدالة السحابية)
  if (tg_op = 'UPDATE' and new.auth_user_id is distinct from old.auth_user_id)
     or (tg_op = 'INSERT' and new.auth_user_id is not null) then
    raise exception 'cannot change account link' using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists teachers_privilege_guard on public.teachers;
create trigger teachers_privilege_guard
  before insert or update on public.teachers
  for each row execute function public.nr_guard_teacher_privileges();
