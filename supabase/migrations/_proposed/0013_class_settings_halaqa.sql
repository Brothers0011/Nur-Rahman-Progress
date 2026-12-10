-- =====================================================================
-- 0013: معايير الحلقة وأتمتتها في القاعدة (فحص 2026-12-10، البند 🟠 1)
-- ---------------------------------------------------------------------
-- بالعربية البسيطة: معايير الحلقة (الحضور في الوقت، والأدب، وواجب الدرس، وما يضيفه المعلم)
-- ومفاتيح الأتمتة محفوظة اليوم في متصفح المعلم وحده، فلا يراها المساعد ولا جهاز آخر،
-- وتضيع إن مُسح المتصفح. هذا الملف يضيف خانتين إلى جدول class_settings (من 0002):
--   criteria:   قائمة المعايير كما يضبطها المعلم (الاسم، والدرجات ونقاطها، وهل تُعطى تلقائياً)
--   automation: مفاتيح الأتمتة (الواجب التلقائي، وفتح التالي، ونقاط التسميع الفردي)
-- ونقاط التقديرات تبقى في points_by_mark (من 0002) بمفاتيح excellent وvery_good وgood وacceptable وrepeat.
--
-- لا يحتاج الموقع بعده إلى بناء جديد ولا إلى VITE_SCHEMA_V2: يكتشف وحده أن الخانتين موجودتان،
-- فيرفع كل معلم إعدادات جهازه أول مرة يفتح حلقته، ثم يقرؤها كل جهاز منها.
-- قبل تطبيقه يعمل الموقع كما اليوم من الجهاز، فلا يتعطل شيء.
--
-- يحتاج: 0000 و0002. الصلاحيات هي صلاحيات 0002 نفسها:
--   يقرأ: معلم الحلقة ومساعده والمدير العام وأولياء أمور طلابها. يكتب: معلم الحلقة والمدير (لا المساعد).
-- لا يغيّر أي بيانات موجودة. غير مطبَّق. التراجع: 0013_class_settings_halaqa.down.sql
-- =====================================================================

alter table public.class_settings add column if not exists criteria jsonb;
alter table public.class_settings add column if not exists automation jsonb;

comment on column public.class_settings.criteria is 'معايير الحلقة كما يضبطها المعلم (قائمة). فارغ = لم تُرفع بعد، فيقرأ الموقع من الجهاز';
comment on column public.class_settings.automation is 'مفاتيح الأتمتة: autoHomework وautoNext وindividualPoints';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'class_settings_criteria_shape') then
    alter table public.class_settings add constraint class_settings_criteria_shape
      check (criteria is null or (jsonb_typeof(criteria) = 'array' and jsonb_array_length(criteria) <= 12 and pg_column_size(criteria) < 32768));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'class_settings_automation_shape') then
    alter table public.class_settings add constraint class_settings_automation_shape
      check (automation is null or jsonb_typeof(automation) = 'object');
  end if;
end $$;
