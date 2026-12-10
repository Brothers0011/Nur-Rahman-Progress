-- تراجع 0009: حذف القواعد المقيِّدة للمساعد. لا يمس أي بيانات.
do $$
declare t text; p text;
begin
  foreach t in array array['students','attendance_lessons','recitations','student_points',
                           'homeworks','classes','teachers','parents'] loop
    if to_regclass('public.' || t) is null then continue; end if;
    foreach p in array array['nr_helper_select','nr_helper_insert','nr_helper_update','nr_helper_delete'] loop
      execute format('drop policy if exists %I on public.%I', p, t);
    end loop;
  end loop;
end $$;
drop function if exists public.nr_helper_owner_id();
drop function if exists public.nr_helper_session_ok();
