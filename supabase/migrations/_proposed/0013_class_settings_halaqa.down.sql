-- تراجع 0013. تنبيه: يحذف المعايير والأتمتة المحفوظة في القاعدة، فيعود كل جهاز إلى نسخته المحلية.
alter table public.class_settings drop constraint if exists class_settings_automation_shape;
alter table public.class_settings drop constraint if exists class_settings_criteria_shape;
alter table public.class_settings drop column if exists automation;
alter table public.class_settings drop column if exists criteria;
