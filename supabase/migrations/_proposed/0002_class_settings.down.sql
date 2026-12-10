-- تراجع 0002. تنبيه: يحذف إعدادات الحلقات المحفوظة، فتعود القيم الافتراضية.
drop table if exists public.class_settings;
drop function if exists public.nr_class_settings_touch();
drop function if exists public.nr_class_name(uuid);
