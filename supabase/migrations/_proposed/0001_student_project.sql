-- =====================================================================
-- 0001: حفظ مشروع الطالب (اقرأ / الماهر بالقرآن) واتجاه الحفظ
-- ---------------------------------------------------------------------
-- بالعربية البسيطة: اليوم يُخمَّن مشروع الطالب من سجل تسميعه، فالطالب الجديد
-- لا يمكن وضعه في "اقرأ" قبل أول تسميع، والتبديل اليدوي لا يُحفظ.
-- هذا الملف يضيف خانتين لكل طالب:
--   project: 'iqra' (اقرأ، كتاب الرشيدي 52 صفحة) أو 'maher' (الماهر بالقرآن). فارغ = غير محدد، فيبقى التخمين القديم.
--   memorization_direction: 'from_nas' (من الناس صعوداً، الأكثر) أو 'from_fatiha' (من الفاتحة نزولاً).
-- ودالة set_student_project يستعملها المعلم (لا المساعد) من شاشة التسميع، وتتحقق أنه يدرّس حلقة الطالب
-- (حتى لو كانت قواعد جدول الطلاب لا تسمح للمعلم بتعديل الطلاب مباشرة).
--
-- لا تتغير أي بيانات موجودة. الشاشات الحالية لا تتأثر.
-- غير مطبَّق. التراجع: 0001_student_project.down.sql
-- =====================================================================

alter table public.students
  add column if not exists project text
    constraint students_project_check check (project in ('iqra', 'maher')),
  add column if not exists memorization_direction text
    constraint students_memorization_direction_check check (memorization_direction in ('from_nas', 'from_fatiha')),
  add column if not exists project_changed_at timestamptz;

comment on column public.students.project is 'مشروع الطالب: iqra (اقرأ) أو maher (الماهر بالقرآن). null = يُستنتج من السجل';
comment on column public.students.memorization_direction is 'اتجاه الحفظ: from_nas أو from_fatiha. null = from_nas';

create or replace function public.set_student_project(
  p_student_number int,
  p_project text,
  p_memorization_direction text default null
)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if p_project is not null and p_project not in ('iqra', 'maher') then
    raise exception 'invalid project: %', p_project using errcode = '22023';
  end if;
  -- المعلم فقط (لا المساعد، كما في حدود 0009)
  if public.nr_is_helper() or not public.nr_can_teach_class(public.nr_student_class(p_student_number)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.students
     set project = p_project,
         memorization_direction = coalesce(p_memorization_direction, memorization_direction),
         project_changed_at = now()
   where student_number = p_student_number;
end;
$$;

revoke all on function public.set_student_project(int, text, text) from public, anon;
grant execute on function public.set_student_project(int, text, text) to authenticated;
