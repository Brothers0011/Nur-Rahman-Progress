-- تراجع 0000: حذف الدوال المساعدة. يُشغَّل بعد تراجع كل الملفات التي تستعملها.
drop function if exists public.nr_is_end_user();
drop function if exists public.nr_student_class(int);
drop function if exists public.nr_parent_has_class(text);
drop function if exists public.nr_can_teach_class(text);
drop function if exists public.nr_teacher_classes();
drop function if exists public.nr_is_helper();
drop function if exists public.nr_is_admin();
drop function if exists public.nr_parent_id();
drop function if exists public.nr_teacher_id();
