-- تراجع 0007. لا يمس أي بيانات.
drop trigger if exists teachers_privilege_guard on public.teachers;
drop function if exists public.nr_guard_teacher_privileges();
