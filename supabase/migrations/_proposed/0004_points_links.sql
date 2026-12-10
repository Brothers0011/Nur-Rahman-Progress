-- =====================================================================
-- 0004: ربط النقاط والواجبات بالتسميع والدرس
-- ---------------------------------------------------------------------
-- بالعربية البسيطة: اليوم تُربط نقاط التسميع بالتسميع عن طريق نص السبب
-- (مثل "تلاوة: الآية 11")، فإذا تشابه نصّان قد يحذف حذفُ تسميعٍ نقاطَ تسميع آخر،
-- أو نقاط أسبوع سابق. هذا الملف يضيف أرقام ربط صريحة:
--   student_points.recitation_id: التسميع الذي جاءت منه النقاط. حذف التسميع يحذف نقاطه هو فقط، تلقائياً.
--   student_points.lesson_id: الدرس (اليوم) الذي أُعطيت فيه النقاط.
--   student_points.criterion: نوع النقاط: recitation (تسميع)، exam (اختبار)، punctual (الحضور في الوقت)،
--                             behavior (الأدب والسلوك)، tafsir (واجب التفسير)، manual (زيادة أو خصم يدوي).
--   homeworks.lesson_id وhomeworks.recitation_id: الدرس والتسميع اللذان جاء منهما الواجب
--                             (اليوم مخبأ داخل نص الوصف).
--
-- السجلات القديمة لا تتغير: تبقى أرقام الربط فيها فارغة، وتُقرأ بالطريقة القديمة (نص السبب) احتياطاً.
-- غير مطبَّق. التراجع: 0004_points_links.down.sql
-- =====================================================================

-- نوع العمود يُؤخذ من نوع رقم الجدول الحقيقي (uuid أو bigint) حتى يصح الربط في الحالتين
do $$
declare
  rec_id_type text;
  lesson_id_type text;
begin
  select format_type(a.atttypid, a.atttypmod) into rec_id_type
    from pg_attribute a where a.attrelid = 'public.recitations'::regclass and a.attname = 'id';
  select format_type(a.atttypid, a.atttypmod) into lesson_id_type
    from pg_attribute a where a.attrelid = 'public.attendance_lessons'::regclass and a.attname = 'id';

  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'student_points' and column_name = 'recitation_id') then
    execute format('alter table public.student_points add column recitation_id %s
                    references public.recitations(id) on delete cascade', rec_id_type);
  end if;
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'student_points' and column_name = 'lesson_id') then
    execute format('alter table public.student_points add column lesson_id %s
                    references public.attendance_lessons(id) on delete set null', lesson_id_type);
  end if;
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'homeworks' and column_name = 'lesson_id') then
    execute format('alter table public.homeworks add column lesson_id %s
                    references public.attendance_lessons(id) on delete set null', lesson_id_type);
  end if;
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'homeworks' and column_name = 'recitation_id') then
    execute format('alter table public.homeworks add column recitation_id %s
                    references public.recitations(id) on delete set null', rec_id_type);
  end if;
end $$;

alter table public.student_points
  add column if not exists criterion text
    constraint student_points_criterion_check
    check (criterion in ('recitation', 'exam', 'punctual', 'behavior', 'tafsir', 'manual'));

create index if not exists student_points_recitation_id_idx on public.student_points (recitation_id);
create index if not exists student_points_lesson_id_idx on public.student_points (lesson_id);
create index if not exists homeworks_lesson_id_idx on public.homeworks (lesson_id);

comment on column public.student_points.recitation_id is 'التسميع الذي جاءت منه النقاط. حذفه يحذفها';
comment on column public.student_points.lesson_id is 'الدرس الذي أُعطيت فيه النقاط';
comment on column public.student_points.criterion is 'recitation | exam | punctual | behavior | tafsir | manual';
