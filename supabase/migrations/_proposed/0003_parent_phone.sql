-- =====================================================================
-- 0003: هاتف ولي الأمر
-- ---------------------------------------------------------------------
-- بالعربية البسيطة: أرقام هواتف أولياء الأمور (لرسائل واتساب) محفوظة اليوم على جهاز
-- المعلم فقط، فتضيع إن غيّر جهازه. هذا الملف يضيف خانة phone لولي الأمر،
-- ودالتين:
--   class_parent_phones(اسم الحلقة): يقرأ بها المعلم هواتف أولياء أمور حلقته فقط.
--   set_parent_phone(ولي الأمر، الهاتف): يحفظ بها معلمُ أحد أبنائه (أو المدير، أو ولي الأمر نفسه) الرقم.
-- المساعد لا يرى الهواتف ولا يعدلها.
--
-- تنبيه للمسؤول: الهاتف معلومة شخصية. من يستطيع قراءة صف ولي الأمر كاملاً حسب
-- قواعد جدول parents الحالية سيرى الهاتف أيضاً. راجع تلك القواعد قبل التطبيق.
-- غير مطبَّق. التراجع: 0003_parent_phone.down.sql
-- =====================================================================

alter table public.parents
  add column if not exists phone text
    constraint parents_phone_format check (phone is null or phone ~ '^\+?[0-9][0-9 ()-]{6,24}$');

comment on column public.parents.phone is 'هاتف ولي الأمر لرسائل واتساب (مثل +90 555 000 0000)';

-- هل للمعلم الحالي (لا المساعد) ابنٌ لهذا الولي في إحدى حلقاته؟
create or replace function public.nr_can_manage_parent(p_parent_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce(
       public.nr_is_admin()
       or public.nr_parent_id() is not distinct from p_parent_id and p_parent_id is not null
       or (not public.nr_is_helper() and exists (
             select 1 from public.students s
             where s.parent_id = p_parent_id and public.nr_can_teach_class(s.class_name))),
       false)
$$;
revoke all on function public.nr_can_manage_parent(uuid) from public, anon;
grant execute on function public.nr_can_manage_parent(uuid) to authenticated, service_role;

create or replace function public.class_parent_phones(p_class_name text)
returns table (student_number int, parent_id uuid, parent_name text, phone text)
language sql stable security definer set search_path = public
as $$
  select s.student_number, p.id, p.first_name, p.phone
  from public.students s
  join public.parents p on p.id = s.parent_id
  where s.class_name = p_class_name
    and not public.nr_is_helper()
    and public.nr_can_teach_class(p_class_name)
$$;

create or replace function public.set_parent_phone(p_parent_id uuid, p_phone text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.nr_can_manage_parent(p_parent_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.parents set phone = nullif(btrim(p_phone), '') where id = p_parent_id;
end;
$$;

revoke all on function public.class_parent_phones(text), public.set_parent_phone(uuid, text) from public, anon;
grant execute on function public.class_parent_phones(text), public.set_parent_phone(uuid, text) to authenticated;
