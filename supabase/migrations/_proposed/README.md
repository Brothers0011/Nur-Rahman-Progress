# ملفات تعديل قاعدة البيانات المقترحة (لمسؤول الموقع)

> **غير مطبَّقة.** يطبقها مسؤول الموقع وحده، بعد مقارنتها بالبنية الحقيقية. الوكلاء لا يتصلون بالقاعدة الحقيقية.
> الشرح المبسط للمعلم في [docs/DATABASE_PROPOSALS.md](../../../docs/DATABASE_PROPOSALS.md).

لماذا في مجلد فرعي؟ أداة Supabase CLI تقرأ الملفات الموجودة مباشرة في `supabase/migrations/` فقط، ولا تقرأ المجلدات الفرعية. فوجودها هنا يضمن ألا تُطبَّق بالخطأ مع `supabase db push`. عند الاعتماد: انسخ الملف إلى `supabase/migrations/<تاريخ>_<اسم>.sql` (مثلاً بـ`supabase migration new`) أو الصقه في SQL Editor.

## قبل أي تطبيق

1. خذ نسخة احتياطية (Database → Backups) أو `supabase db dump --linked --data-only -f backup.sql` واحفظها في مكان آمن خارج المستودع.
2. شغّل الاستعلامات في [tests/check_live_rls.sql](tests/check_live_rls.sql) (قراءة فقط). تحقق من:
   - نوع `recitations.id` و`attendance_lessons.id` (الملف 0004 يأخذ النوع تلقائياً، لكن تأكد).
   - الجداول التي ليس فيها RLS: قواعد 0009 لا تعمل عليها. **لا تفعّل RLS على جدول دون كتابة قواعده.**
   - لا توجد دوال بأسماء `nr_*` أو `set_attendance` من قبل.
3. جرّب على فرع Supabase (Branching) أو مشروع تجريبي إن أمكن قبل الإنتاج.

## الترتيب

| # | الملف | ماذا يفعل | يغيّر بيانات؟ | خطورته | التراجع |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 0000 | `0000_helpers.sql` | دوال صلاحيات مساعدة (`nr_is_admin`، `nr_can_teach_class`...) | لا | منخفضة | `.down.sql` |
| 0001 | `0001_student_project.sql` | `students.project`، `memorization_direction`، ودالة `set_student_project` | لا (خانات فارغة) | منخفضة | `.down.sql` |
| 0002 | `0002_class_settings.sql` | جدول `class_settings` مع RLS | لا (جدول جديد) | منخفضة | `.down.sql` |
| 0003 | `0003_parent_phone.sql` | `parents.phone`، و`class_parent_phones`، و`set_parent_phone` | لا | منخفضة. راجع من يقرأ جدول parents | `.down.sql` |
| 0004 | `0004_points_links.sql` | `student_points.recitation_id/lesson_id/criterion`، و`homeworks.lesson_id/recitation_id` | لا | منخفضة. حذف تسميع يحذف نقاطه المربوطة (مقصود) | `.down.sql` |
| 0005 | `0005_attendance_rpc.sql` | `set_attendance` و`set_attendance_many` (ذرّية، security invoker) | لا | منخفضة | `.down.sql` |
| 0006 | `0006_mark_codes.sql` | `recitations.mark_code/exam_score/exam_kind/exam_track` + محفز يملؤها من النص والعكس، عند الإضافة والتعديل | لا | منخفضة | `.down.sql` |
| 0006b | `0006b_backfill_mark_codes.sql` | **اختياري:** يملأ الرموز للسجلات القديمة (الخانات الجديدة فقط) | نعم، الخانات الجديدة | منخفضة | `0006.down.sql` |
| 0007 | `0007_teacher_privilege_guard.sql` | محفز يمنع منح المدير العام من غير المدير، وتعديل صف المدير، وتغيير المعلم صلاحياته أو حلقاته أو اسم مستخدمه، وتعديل صفوف الآخرين دون "إدارة المعلمين" | لا | متوسطة: قد يرفض عملاً كان مسموحاً خطأً | `.down.sql` |
| 0008 | `0008_helper_accounts.sql` | `teachers.is_helper/owner_teacher_id` (تُملأ للمساعدين الحاليين)، وجدول `helper_invites`، و`revoke_helper_invites` | نعم، المساعدون فقط | منخفضة | `.down.sql` |
| 0009 | `0009_helper_limits.sql` | قواعد RLS **مقيِّدة** على حسابات المساعدين فقط، وتتوقف كل صلاحيات المساعد عند انتهاء رابطه أو إلغائه | لا | متوسطة: جرّب دخول المساعد بعدها | `.down.sql` |
| 0010 | `0010_passwords_nullable.sql` | جعل `password` اختيارية في الجداول الثلاثة | لا | منخفضة | `.down.sql` |
| 0011 | `0011_clear_plaintext_passwords.sql` | مسح كلمات المرور المكشوفة. لا يعمل إلا بعد `set nr.confirm_clear = 'yes';` | **نعم، ولا رجعة** | عالية | **لا يوجد** |
| 0012 | `0012_public_home_stats.sql` | دالة `public_home_stats` يقرؤها الزائر: عدد الحلقات والطلاب وأجزاء الحفظ المختبرة (أعداد فقط، بلا أسماء). الموقع يحتاج بعدها `VITE_SCHEMA_V2=true` | لا | منخفضة | `.down.sql` |
| ⭐ | `20261210_local_features.sql` | **ملف واحد لميزات النسخة الجديدة:** جدول `homeworks` (إن لم يوجد)، وجدول `class_settings` بخانات 0002 و0013، ودوال الصلاحيات من 0000. يُلصق كما هو في SQL Editor، وكله داخل begin/commit | لا | منخفضة. جُرّب مرتين على قاعدة مؤقتة | لا يحذف شيئاً؛ للتراجع: احذف الجدولين يدوياً |
| 0013 | `0013_class_settings_halaqa.sql` | خانتا `criteria` و`automation` في `class_settings`: معايير الحلقة وأتمتتها في القاعدة بدل جهاز المعلم. **الموقع يكتشفهما وحده** بلا بناء جديد ولا `VITE_SCHEMA_V2`، ويرفع كل معلم إعدادات جهازه أول مرة. يحتاج 0000 و0002 | لا | منخفضة | `.down.sql` |

**0011 لا يُطبَّق الآن.** شروطه مكتوبة في رأس الملف، وأهمها: نشر شاشات م6 وم7 الجديدة أولاً، وموافقة المعلم والمسؤول.

## الدوال السحابية

| الدالة | المكان | ماذا تغيّر | النشر |
| :--- | :--- | :--- | :--- |
| `manage-user` (مقوّاة) | `supabase/functions/_proposed/manage-user/` | قائمة حقول مسموحة، لا يمنح المدير إلا مدير، لا يمس صف المدير إلا مدير، لا يغيّر المعلم صلاحياته، المساعد لا يدير شيئاً، إجراء `create_helper`، بحث عن المستخدمين في كل الصفحات، حذف حساب الدخول إذا فشل إنشاء الصف. **متوافقة مع الشاشات الحالية.** | انسخ المجلد فوق `supabase/functions/manage-user/` ثم `supabase functions deploy manage-user` |
| `helper-access` (جديدة) | `supabase/functions/_proposed/helper-access/` | رابط مساعد ينتهي: `create` (للمعلم) و`redeem` (للمساعد) | بعد 0000 و0008 و0010: انسخ المجلد إلى `supabase/functions/helper-access/` ثم `supabase functions deploy helper-access` |

المجلدات التي يبدأ اسمها بـ`_` لا ينشرها `supabase functions deploy`، فلن تُنشر هذه بالخطأ.

**متغير `NR_STORE_PLAINTEXT_PASSWORDS`:** اتركه غير مضبوط الآن (تبقى `manage-user` تحفظ النسخة المكشوفة كما اليوم، لأن شاشات حالية تقرؤها). بعد م6 وم7 و0010: `supabase secrets set NR_STORE_PLAINTEXT_PASSWORDS=false`.

**رابط المساعد:** صالح حتى نهاية يوم الحلقة (اختيار المعلم، أقصاه 24 ساعة)، ويُستعمل 3 مرات على الأكثر. بعد انتهائه أو إلغائه (`revoke_helper_invites`) تتوقف صلاحيات المساعد داخل القاعدة فوراً (0009)، حتى لو بقيت جلسته مفتوحة. المساعد القديم الذي يدخل بكلمة مرور (بلا دعوات) يبقى كما هو حتى ينتقل إلى الروابط.

**تنبيه 0007 (الحلقات):** صفحة الإعدادات اليوم تسمح للمعلم باختيار حلقاته بنفسه. بعد 0007 لا يغيّر حلقات المعلم إلا من يملك "إدارة المعلمين" أو المدير، لأن كل قواعد الصلاحيات مبنية على الحلقات.

## بعد التطبيق

- ولّد الأنواع من جديد: `supabase gen types typescript --linked > src/integrations/supabase/types.ts` وأرسلها للفريق.
- يُبنى الموقع بـ`VITE_SCHEMA_V2=true` بعد تطبيق 0000 إلى 0010 ونشر الدالتين.
- جرّب: دخول معلم، تسجيل حضور من جهازين، دخول مساعد برابط جديد، صفحة ولي أمر، صفحة إدارة المعلمين.

## الاختبار المحلي (دون أي قاعدة حقيقية)

```
bash supabase/migrations/_proposed/tests/run.sh
```

يحتاج Postgres مثبتاً على الجهاز (`initdb`). يبني قاعدة مؤقتة من [tests/stub_schema.sql](tests/stub_schema.sql) (بنية تقريبية مأخوذة من الكود)، ويطبق كل الملفات مرتين، ويشغّل [tests/checks.sql](tests/checks.sql) (ما يستطيعه المدير والمعلم والمعلم الآخر والمساعد وولي الأمر)، ثم يتراجع ويتأكد أن التراجع نظيف ([tests/check_clean.sql](tests/check_clean.sql))، ثم يطبق من جديد ومعه 0011. **بعد وصول البنية الحقيقية** يُستبدل `stub_schema.sql` بها ويُعاد الاختبار.
