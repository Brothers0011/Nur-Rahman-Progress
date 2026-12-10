-- =====================================================================
-- 0008: حساب الأستاذ المساعد ورابط الدخول الذي ينتهي (القرار ق10)
-- ---------------------------------------------------------------------
-- بالعربية البسيطة: اليوم رابط المساعد (أو رمز QR) يحمل كلمة مرور دائمة، ويبقى صالحاً
-- في محادثة واتساب إلى أن يضغط المعلم "رمز جديد". وصفة "مساعد" تُعرف من آخر اسم المستخدم.
-- هذا الملف:
--   1) يضيف للمعلمين خانتين: is_helper (هل هو مساعد) وowner_teacher_id (المعلم صاحبه)،
--      ويملؤهما للمساعدين الموجودين (من اللاحقة _HELPER).
--   2) ينشئ جدول helper_invites: دعوات دخول للمساعد، كل دعوة لها وقت انتهاء (يوم الحلقة)،
--      ويُحفظ فيها "بصمة" الرمز فقط لا الرمز نفسه، فلو قرأ أحد الجدول لا يستطيع الدخول.
--   3) دالة revoke_helper_invites(): يلغي بها المعلم كل روابط مساعده فوراً.
--   4) كل رابط يُستعمل 3 مرات على الأكثر (هاتف المساعد وإعادة فتحه)، فلو أُعيد توجيهه لا يُدخل كل من يصله.
-- ومع 0009: انتهاء الرابط أو إلغاؤه يوقف صلاحيات المساعد في القاعدة نفسها، حتى لو بقي داخلاً.
-- إنشاء الدعوة واستعمالها يتمان في الدالة السحابية المقترحة helper-access
-- (supabase/functions/_proposed/helper-access)، لا من المتصفح مباشرة.
--
-- غير مطبَّق. التراجع: 0008_helper_accounts.down.sql
-- =====================================================================

alter table public.teachers
  add column if not exists is_helper boolean not null default false,
  add column if not exists owner_teacher_id uuid references public.teachers(id) on delete cascade;

comment on column public.teachers.is_helper is 'حساب أستاذ مساعد: التسميع والحضور فقط لحلقات صاحبه';
comment on column public.teachers.owner_teacher_id is 'المعلم صاحب حساب المساعد';

-- المساعدون الموجودون: اسم المستخدم = اسم المعلم + _HELPER
update public.teachers h
   set is_helper = true,
       owner_teacher_id = coalesce(h.owner_teacher_id, (
         select o.id from public.teachers o
          where upper(o.username) = regexp_replace(upper(h.username), '_HELPER$', '')
          limit 1))
 where upper(h.username) like '%\_HELPER' and not h.is_helper;

create table if not exists public.helper_invites (
  id uuid primary key default gen_random_uuid(),
  owner_teacher_id uuid not null references public.teachers(id) on delete cascade,
  helper_teacher_id uuid not null references public.teachers(id) on delete cascade,
  token_hash text not null unique,          -- sha256 للرمز، لا الرمز نفسه
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  last_used_at timestamptz,
  use_count int not null default 0,
  max_uses int not null default 3 check (max_uses between 1 and 10), -- رابط مُعاد توجيهه لا يُدخل أي أحد طوال اليوم
  constraint helper_invites_short_lived check (expires_at <= created_at + interval '7 days')
);

create index if not exists helper_invites_owner_idx on public.helper_invites (owner_teacher_id);

alter table public.helper_invites enable row level security;

-- المعلم يرى دعوات مساعده (للعرض: صالحة حتى متى)، ولا أحد غيره. الإنشاء من الدالة السحابية فقط.
drop policy if exists helper_invites_owner_read on public.helper_invites;
create policy helper_invites_owner_read on public.helper_invites
  for select to authenticated
  using (owner_teacher_id = public.nr_teacher_id() and not public.nr_is_helper());

revoke all on public.helper_invites from anon, authenticated;
grant select (id, owner_teacher_id, helper_teacher_id, expires_at, created_at, revoked_at, last_used_at, use_count, max_uses)
  on public.helper_invites to authenticated;
grant all on public.helper_invites to service_role;

create or replace function public.revoke_helper_invites()
returns int
language plpgsql security definer set search_path = public
as $$
declare
  n int;
begin
  if public.nr_teacher_id() is null or public.nr_is_helper() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.helper_invites
     set revoked_at = now()
   where owner_teacher_id = public.nr_teacher_id() and revoked_at is null and expires_at > now();
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function public.revoke_helper_invites() from public, anon;
grant execute on function public.revoke_helper_invites() to authenticated;
