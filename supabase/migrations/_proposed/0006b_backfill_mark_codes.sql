-- =====================================================================
-- 0006b (اختياري): ملء الرموز للتسميعات القديمة
-- ---------------------------------------------------------------------
-- بالعربية البسيطة: يقرأ نص التقدير القديم لكل تسميع ويملأ منه الخانات الجديدة.
-- لا يغيّر النص القديم نفسه، فلا يتأثر ما يراه أحد.
-- يُشغَّل بعد 0006، ويمكن تشغيله أكثر من مرة دون ضرر. على جدول كبير شغّله خارج وقت الحلقات.
-- التراجع: 0006_mark_codes.down.sql يحذف الخانات كلها (أو اتركها: لا ضرر منها).
-- =====================================================================
update public.recitations r
   set mark_code  = coalesce(r.mark_code, public.nr_mark_code_from_text(r.recitation_mark)),
       exam_score = coalesce(r.exam_score,
                     case when r.recitation_mark ~ '^\s*\d{1,3}\s*/\s*100\s*$'
                           and (regexp_match(r.recitation_mark, '(\d{1,3})'))[1]::int <= 100
                          then (regexp_match(r.recitation_mark, '(\d{1,3})'))[1]::smallint end),
       exam_kind  = coalesce(r.exam_kind,
                     case when r.notes like '%اختبار مستوى%' then 'level'
                          when r.notes like '%اختبار جزء%' then 'juz' end)
 where (r.mark_code is null and public.nr_mark_code_from_text(r.recitation_mark) is not null)
    or (r.exam_score is null and r.recitation_mark ~ '^\s*\d{1,3}\s*/\s*100\s*$')
    or (r.exam_kind is null and (r.notes like '%اختبار مستوى%' or r.notes like '%اختبار جزء%'));

update public.recitations r
   set exam_track = case when r.notes like '%| تلاوة%' then 'tilawa'
                         when r.notes like '%| حفظ%' then 'memorization' end
 where r.exam_track is null and r.exam_kind is not null
   and (r.notes like '%| تلاوة%' or r.notes like '%| حفظ%');
