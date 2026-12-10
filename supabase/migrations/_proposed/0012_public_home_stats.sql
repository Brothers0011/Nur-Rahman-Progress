-- 0012: أرقام الرئيسية تتحدث تلقائياً (طلب المعلم 2026-12-07)
-- دالة واحدة يقرؤها الزائر بلا حساب (anon)، وترجع ثلاثة أعداد فقط، بلا أي اسم أو بيانات شخصية:
--   classes   عدد الحلقات
--   students  عدد الطلاب غير المؤرشفين
--   juz_tests عدد أجزاء الحفظ التي اختُبر فيها الطلاب في الموقع منذ p_since (الطالب والجزء مرة واحدة، والإعادة لا تُحسب)
-- الرئيسية تضيف إلى juz_tests رقماً أساسياً لما حُفظ قبل الموقع (انظر src/lib/homeStats.ts).
-- security definer لأن الزائر لا يقرأ هذه الجداول، والدالة لا تكشف إلا الأعداد.

create or replace function public.public_home_stats(p_since timestamptz default null)
returns json
language sql
stable
security definer
set search_path = public
as $$
  select json_build_object(
    'classes', (select count(*) from public.classes),
    'students', (select count(*) from public.students where coalesce(status, 'active') <> 'archived'),
    'juz_tests', (
      select count(distinct (r.student_number, r.verses_quantity))
      from public.recitations r
      where r.recitations_category = 'test'
        and r.notes like 'اختبار جزء | حفظ%'
        and coalesce(r.recitation_mark, '') not like '%عادة%'
        and (p_since is null or r.created_at >= p_since)
    )
  );
$$;

revoke all on function public.public_home_stats(timestamptz) from public;
grant execute on function public.public_home_stats(timestamptz) to anon, authenticated;
