-- =====================================================================
-- 0005: حفظ حضور كل طالب على حدة (لا يمحو المعلم والمساعد عمل أحدهما)
-- ---------------------------------------------------------------------
-- بالعربية البسيطة: اليوم يُحفظ حضور الحلقة كله دفعة واحدة من نسخة على الهاتف،
-- فإذا سجّل المعلم والمساعد في الوقت نفسه، تمحو الحفظة الثانية الأولى.
-- هذه الدالة تغيّر حالة طالب واحد فقط، داخل القاعدة نفسها، في خطوة واحدة:
--   set_attendance(رقم الدرس، رقم الطالب، الحالة)
--   الحالة: 'here' حاضر، 'absent' غائب، 'excused' مستأذن، أو null لمسح الحالة.
-- وتعيد قوائم الدرس بعد التغيير، حتى يعرض الهاتف آخر ما حفظه الجميع.
-- و set_attendance_many(رقم الدرس، {"12":"here","15":"absent"}) لزر "الكل حاضر".
--
-- لا تتغير بنية الجدول ولا البيانات، فالشاشات القديمة تعمل كما هي.
-- تعمل بصلاحيات المستخدم نفسه (security invoker)، وتتأكد أيضاً أنه يدرّس الحلقة، وأن الطالب من الحلقة نفسها
-- (المسح بحالة null مسموح لأي رقم، لتنظيف طالب نُقل إلى حلقة أخرى).
-- غير مطبَّق. التراجع: 0005_attendance_rpc.down.sql
-- =====================================================================

create or replace function public.set_attendance(
  p_lesson_id bigint,
  p_student_number int,
  p_status text
)
returns table (students_here int[], students_absent int[], students_excused int[])
language plpgsql security invoker set search_path = public
as $$
#variable_conflict use_column
begin
  if p_status is not null and p_status not in ('here', 'absent', 'excused') then
    raise exception 'invalid status: %', p_status using errcode = '22023';
  end if;

  -- تحديث واحد: يقفل صف الدرس، فالطلبات المتزامنة تُنفَّذ واحداً بعد الآخر،
  -- وكلٌّ منها يقرأ آخر نسخة من القوائم.
  return query
  update public.attendance_lessons l
     set students_here    = case when p_status = 'here'
                                 then array_append(array_remove(coalesce(l.students_here, '{}'), p_student_number), p_student_number)
                                 else array_remove(coalesce(l.students_here, '{}'), p_student_number) end,
         students_absent  = case when p_status = 'absent'
                                 then array_append(array_remove(coalesce(l.students_absent, '{}'), p_student_number), p_student_number)
                                 else array_remove(coalesce(l.students_absent, '{}'), p_student_number) end,
         students_excused = case when p_status = 'excused'
                                 then array_append(array_remove(coalesce(l.students_excused, '{}'), p_student_number), p_student_number)
                                 else array_remove(coalesce(l.students_excused, '{}'), p_student_number) end
   where l.id = p_lesson_id
     and public.nr_can_teach_class(l.class_name)
     and (p_status is null or public.nr_student_class(p_student_number) = l.class_name)
  returning l.students_here::int[], l.students_absent::int[], l.students_excused::int[];

  if not found then
    raise exception 'lesson not found or not allowed' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.set_attendance_many(p_lesson_id bigint, p_statuses jsonb)
returns table (students_here int[], students_absent int[], students_excused int[])
language plpgsql security invoker set search_path = public
as $$
#variable_conflict use_column
declare
  k text;
  v text;
begin
  if jsonb_typeof(p_statuses) <> 'object' then
    raise exception 'p_statuses must be an object' using errcode = '22023';
  end if;
  for k, v in select key, value #>> '{}' from jsonb_each(p_statuses) loop
    perform public.set_attendance(p_lesson_id, k::int, v);
  end loop;
  return query
  select l.students_here::int[], l.students_absent::int[], l.students_excused::int[]
    from public.attendance_lessons l where l.id = p_lesson_id;
end;
$$;

revoke all on function public.set_attendance(bigint, int, text), public.set_attendance_many(bigint, jsonb) from public, anon;
grant execute on function public.set_attendance(bigint, int, text), public.set_attendance_many(bigint, jsonb) to authenticated;
