-- تراجع 0003. تنبيه: يحذف الهواتف المحفوظة.
drop function if exists public.set_parent_phone(uuid, text);
drop function if exists public.class_parent_phones(text);
drop function if exists public.nr_can_manage_parent(uuid);
alter table public.parents drop column if exists phone;
