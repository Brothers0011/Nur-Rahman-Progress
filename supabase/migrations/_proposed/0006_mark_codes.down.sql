-- تراجع 0006. النصوص القديمة (recitation_mark وnotes) تبقى كما هي.
drop index if exists public.recitations_student_kind_idx;
drop trigger if exists recitations_fill_codes on public.recitations;
drop function if exists public.nr_recitation_fill_codes();
drop function if exists public.nr_mark_text_from_code(text);
drop function if exists public.nr_mark_code_from_text(text);
alter table public.recitations
  drop column if exists exam_track,
  drop column if exists exam_kind,
  drop column if exists exam_score,
  drop column if exists mark_code;
