/**
 * مفتاح "قاعدة البيانات الجديدة" (المسار م5).
 *
 * التعديلات المقترحة على القاعدة (supabase/migrations/_proposed) لا يطبقها إلا مسؤول الموقع.
 * حتى يطبقها، يبقى الموقع يعمل بالطريقة القديمة. بعد التطبيق يُبنى الموقع بالمتغير
 * VITE_SCHEMA_V2=true، فتستعمل الشاشات الخانات والدوال الجديدة.
 * في النسخة التجريبية يمكن تشغيل المفتاح نفسه لتجربة الشاشات الجديدة على بيانات وهمية.
 *
 * كل شاشة تقرأ من هنا فقط، ولا تقرأ متغير البيئة مباشرة.
 */
export const SCHEMA_V2 = import.meta.env.VITE_SCHEMA_V2 === 'true';

/** ما يصبح متاحاً بعد تطبيق كل ملف (كلها مع المفتاح نفسه الآن) */
export const schemaFeatures = {
  /** 0001: students.project وset_student_project */
  studentProject: SCHEMA_V2,
  /** 0002: جدول class_settings */
  classSettings: SCHEMA_V2,
  /** 0003: parents.phone وclass_parent_phones وset_parent_phone */
  parentPhone: SCHEMA_V2,
  /** 0004: student_points.recitation_id وlesson_id وcriterion */
  pointsLinks: SCHEMA_V2,
  /** 0005: set_attendance وset_attendance_many */
  attendanceRpc: SCHEMA_V2,
  /** 0006: recitations.mark_code وexam_score وexam_kind وexam_track */
  markCodes: SCHEMA_V2,
  /** 0008 والدالة helper-access: رابط المساعد الذي ينتهي */
  helperInvites: SCHEMA_V2,
  /** 0012: public_home_stats (أرقام الرئيسية) */
  homeStats: SCHEMA_V2,
} as const;
