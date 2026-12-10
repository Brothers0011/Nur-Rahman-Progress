-- تراجع 0008. تنبيه: تُحذف دعوات المساعدين كلها (الروابط المرسلة تتوقف).
-- حسابات المساعدين نفسها تبقى، وتُعرف من جديد باللاحقة _HELPER كما قبل.
drop function if exists public.revoke_helper_invites();
drop table if exists public.helper_invites;
alter table public.teachers
  drop column if exists owner_teacher_id,
  drop column if exists is_helper;
