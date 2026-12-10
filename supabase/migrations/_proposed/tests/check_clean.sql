-- بعد التراجع: لا يبقى شيء من ملفاتنا
do $$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and (p.proname like 'nr\_%' or p.proname in
             ('set_attendance','set_attendance_many','set_student_project','class_parent_phones',
              'set_parent_phone','revoke_helper_invites'))) then
    raise exception 'functions left after rollback';
  end if;
  if to_regclass('public.class_settings') is not null or to_regclass('public.helper_invites') is not null then
    raise exception 'tables left after rollback';
  end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and
             column_name in ('project','memorization_direction','phone','recitation_id','criterion',
                             'mark_code','exam_score','exam_kind','exam_track','is_helper','owner_teacher_id')) then
    raise exception 'columns left after rollback';
  end if;
  if exists (select 1 from pg_policies where policyname like 'nr\_helper\_%') then
    raise exception 'policies left after rollback';
  end if;
  raise notice 'rollback clean';
end $$;
