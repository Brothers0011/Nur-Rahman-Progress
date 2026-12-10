-- =====================================================================
-- 0006: رموز ثابتة للتقدير، وعلامة الاختبار كرقم
-- ---------------------------------------------------------------------
-- بالعربية البسيطة: التقدير يُحفظ اليوم نصاً عربياً، و"جيد جداً" مكتوبة في الموقع
-- بثلاثة أشكال (جيد جداً، جيد جدًا، جيد جدا)، فيصعب الحساب والترجمة.
-- وعلامة الاختبار تُحفظ نصاً مثل "85/100"، ونوع الاختبار مخبأ في الملاحظات.
-- هذا الملف يضيف خانات ثابتة إلى جانب القديمة (لا يحذف شيئاً):
--   mark_code: excellent ممتاز، very_good جيد جداً، good جيد، acceptable مقبول، repeat إعادة
--   exam_score: علامة الاختبار من 0 إلى 100
--   exam_kind: juz اختبار جزء، level اختبار مستوى
--   exam_track: memorization حفظ، tilawa تلاوة
-- ومعها "مترجم تلقائي" (trigger): إذا حفظت أو عدّلت شاشة قديمة النص فقط، تُحسب الرموز منه من جديد.
-- وإذا حفظت أو عدّلت شاشة جديدة الرمز فقط، يُكتب النص العربي منه حتى تبقى الشاشات القديمة
-- وصفحة ولي الأمر والبطاقات تعمل.
--
-- السجلات القديمة: تبقى كما هي. ملء رموزها اختياري بالملف 0006b.
-- غير مطبَّق. التراجع: 0006_mark_codes.down.sql
-- =====================================================================

alter table public.recitations
  add column if not exists mark_code text
    constraint recitations_mark_code_check
    check (mark_code in ('excellent', 'very_good', 'good', 'acceptable', 'repeat')),
  add column if not exists exam_score smallint
    constraint recitations_exam_score_check check (exam_score between 0 and 100),
  add column if not exists exam_kind text
    constraint recitations_exam_kind_check check (exam_kind in ('juz', 'level')),
  add column if not exists exam_track text
    constraint recitations_exam_track_check check (exam_track in ('memorization', 'tilawa'));

-- النص العربي إلى رمز (يتجاهل التشكيل والتنوين وشكل الهمزة)
create or replace function public.nr_mark_code_from_text(p_text text)
returns text
language sql immutable
as $$
  select case regexp_replace(regexp_replace(translate(btrim(coalesce(p_text, '')), 'إأآ', 'ااا'), '[ً-ْ]', '', 'g'), '\s+', ' ', 'g')
    when 'ممتاز' then 'excellent'
    when 'جيد جدا' then 'very_good'
    when 'جيد' then 'good'
    when 'مقبول' then 'acceptable'
    when 'اعادة' then 'repeat'
    else null
  end
$$;

-- الرمز إلى النص العربي الذي تقرؤه الشاشات الحالية
create or replace function public.nr_mark_text_from_code(p_code text)
returns text
language sql immutable
as $$
  select case p_code
    when 'excellent' then 'ممتاز'
    when 'very_good' then 'جيد جدًا'
    when 'good' then 'جيد'
    when 'acceptable' then 'مقبول'
    when 'repeat' then 'إعادة'
    else null
  end
$$;

create or replace function public.nr_recitation_fill_codes()
returns trigger
language plpgsql
as $$
declare
  m text[];
  is_upd boolean := tg_op = 'UPDATE';
  -- عند التعديل: أي الطرفين غيّره من حفظ؟ (الشاشة القديمة تغيّر النص، والجديدة تغيّر الرمز)
  text_changed  boolean := not is_upd or new.recitation_mark is distinct from old.recitation_mark;
  code_changed  boolean := not is_upd or new.mark_code is distinct from old.mark_code;
  score_changed boolean := not is_upd or new.exam_score is distinct from old.exam_score;
  notes_changed boolean := not is_upd or new.notes is distinct from old.notes;
  kind_changed  boolean := not is_upd or new.exam_kind is distinct from old.exam_kind
                                      or new.exam_track is distinct from old.exam_track;
begin
  -- 1) تقدير التسميع وعلامة الاختبار
  if text_changed and not (code_changed and is_upd) and not (score_changed and is_upd) then
    -- النص هو الذي تغيّر (أو إضافة جديدة): الرمز والعلامة يُحسبان منه من جديد
    if not is_upd then
      new.mark_code := coalesce(new.mark_code, public.nr_mark_code_from_text(new.recitation_mark));
    else
      new.mark_code := public.nr_mark_code_from_text(new.recitation_mark);
    end if;
    m := regexp_match(coalesce(new.recitation_mark, ''), '^\s*(\d{1,3})\s*/\s*100\s*$');
    if m is not null and m[1]::int between 0 and 100 then
      new.exam_score := m[1]::smallint;
    elsif is_upd then
      new.exam_score := null; -- صار النص تقديراً لا علامة اختبار
    end if;
  end if;
  -- (لا يُعاد كتابة النص إن كان يعني الرمز نفسه، فتبقى كتابة "جيد جداً" القديمة كما هي)
  if code_changed and new.mark_code is not null and (is_upd and not text_changed or new.recitation_mark is null)
     and public.nr_mark_code_from_text(new.recitation_mark) is distinct from new.mark_code then
    new.recitation_mark := public.nr_mark_text_from_code(new.mark_code);
  end if;
  if score_changed and new.exam_score is not null and (is_upd and not text_changed or new.recitation_mark is null)
     and (regexp_match(coalesce(new.recitation_mark, ''), '^\s*(\d{1,3})\s*/\s*100\s*$'))[1]::int is distinct from new.exam_score::int then
    new.recitation_mark := new.exam_score || '/100';
  end if;

  -- 2) نوع الاختبار ومساره: من الملاحظات "اختبار جزء | حفظ"، أو العكس
  if notes_changed and not (kind_changed and is_upd) then
    if not is_upd then
      new.exam_kind := coalesce(new.exam_kind, case when new.notes like '%اختبار مستوى%' then 'level'
                                                    when new.notes like '%اختبار جزء%' then 'juz' end);
    else
      new.exam_kind := case when new.notes like '%اختبار مستوى%' then 'level'
                            when new.notes like '%اختبار جزء%' then 'juz' end;
    end if;
    if new.exam_kind is not null and (is_upd or new.exam_track is null) then
      new.exam_track := case when new.notes like '%| تلاوة%' then 'tilawa'
                             when new.notes like '%| حفظ%' then 'memorization' end;
    elsif is_upd then
      new.exam_track := null;
    end if;
  end if;
  if kind_changed and new.exam_kind is not null and new.exam_track is not null
     and (is_upd and not notes_changed or new.notes is null)
     and not (coalesce(new.notes, '') like '%' || case new.exam_kind when 'level' then 'اختبار مستوى' else 'اختبار جزء' end || '%'
              and coalesce(new.notes, '') like '%| ' || case new.exam_track when 'tilawa' then 'تلاوة' else 'حفظ' end || '%') then
    new.notes := case new.exam_kind when 'level' then 'اختبار مستوى' else 'اختبار جزء' end
              || ' | ' || case new.exam_track when 'tilawa' then 'تلاوة' else 'حفظ' end;
  end if;
  return new;
end;
$$;

drop trigger if exists recitations_fill_codes on public.recitations;
create trigger recitations_fill_codes
  before insert or update on public.recitations
  for each row execute function public.nr_recitation_fill_codes();

create index if not exists recitations_student_kind_idx
  on public.recitations (student_number, exam_kind) where exam_kind is not null;
