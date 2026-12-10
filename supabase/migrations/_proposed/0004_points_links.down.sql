-- تراجع 0004. النقاط والواجبات نفسها تبقى، وتُحذف أرقام الربط فقط.
drop index if exists public.homeworks_lesson_id_idx;
drop index if exists public.student_points_lesson_id_idx;
drop index if exists public.student_points_recitation_id_idx;
alter table public.homeworks
  drop column if exists recitation_id,
  drop column if exists lesson_id;
alter table public.student_points
  drop column if exists criterion,
  drop column if exists lesson_id,
  drop column if exists recitation_id;
