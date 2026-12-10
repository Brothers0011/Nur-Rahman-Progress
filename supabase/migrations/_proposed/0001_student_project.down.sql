-- تراجع 0001. تنبيه: يحذف ما حُفظ من مشاريع الطلاب (يعود التخمين من السجل كما كان).
drop function if exists public.set_student_project(int, text, text);
alter table public.students
  drop column if exists project_changed_at,
  drop column if exists memorization_direction,
  drop column if exists project;
