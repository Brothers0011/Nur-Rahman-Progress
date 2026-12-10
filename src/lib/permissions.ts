/**
 * من يستطيع فتح أي قسم في لوحة التحكم.
 *
 * قاعدة واحدة تُستعمل للقائمة **ولعرض المحتوى** معاً، حتى لا يفتح أحد قسماً
 * بكتابة عنوانه (?section=...) وهو لا يملك صلاحيته.
 *
 * - القسم غير المعروف = ممنوع.
 * - الصلاحية الفارغة (null) تبقى مسموحة كما في الموقع الحالي (الممنوع فقط ما كان false صراحة)،
 *   حتى لا يفقد معلمون أقسامهم. التشديد بعد تهيئة أعمدة can_manage_* في القاعدة.
 * - مدير الموقع (can_manage_admin) يفتح كل أقسام المعلم.
 * - الأستاذ المساعد (اسم المستخدم ينتهي بـ _HELPER) لا يفتح إلا إدارة الحضور (شاشة التسميع).
 *
 * ملاحظة: هذا حارس للواجهة فقط. الحماية الحقيقية للبيانات في قواعد قاعدة البيانات (RLS)
 * ودوال الخادم، وتُراجع في المسار م5.
 */
import { isHelperUsername } from '@/utils/assistantAccess';

type UserType = 'teacher' | 'student' | 'parent';

export type PermissionFlag =
  | 'can_manage_attendance'
  | 'can_manage_points'
  | 'can_manage_homework'
  | 'can_manage_students'
  | 'can_manage_classes'
  | 'can_manage_permissions'
  | 'can_manage_parents'
  | 'can_manage_teachers'
  | 'can_manage_announcements'
  | 'can_manage_reports'
  | 'can_manage_admin';

export type PermissionUser = {
  type: UserType;
  username?: string | null;
} & Partial<Record<PermissionFlag, boolean | null>>;

/** أقسام الأسرة (الطالب وولي الأمر) */
export const FAMILY_SECTIONS = ['attendance', 'recitation', 'points-record', 'announcements', 'permissions'] as const;

/** صفحات الأسرة التي تُفتح من صفحة ولي الأمر لا من القائمة: تفاصيل الابن (?section=child&id=) */
export const FAMILY_PAGES = ['child', 'more'] as const;

/**
 * أقسام المعلم والصلاحية التي يحتاجها كل قسم.
 * الفصول الدراسية والخطب لم تكن لهما صلاحية (يراهما كل معلم)، فرُبطتا بأقرب صلاحية موجودة:
 * الفصول الدراسية بإدارة الحلقات، والخطب بإدارة الإعلانات.
 */
export const TEACHER_SECTIONS: Record<string, PermissionFlag | null> = {
  // رابط قديم (رابط المساعد، الإشعارات): يفتح "اليوم"
  'attendance-mgmt': 'can_manage_attendance',
  // [م6] يوم المعلم: الحلقة، وطلابي وملف الطالب، والسجل، والمزيد
  halaqa: 'can_manage_attendance',
  'my-students': 'can_manage_attendance',
  student: 'can_manage_attendance',
  'lessons-log': 'can_manage_attendance',
  'points-mgmt': 'can_manage_points',
  'students-mgmt': 'can_manage_students',
  'classes-mgmt': 'can_manage_classes',
  PermissionFormmgmt: 'can_manage_permissions',
  ParentsMgmt: 'can_manage_parents',
  messages: 'can_manage_parents',
  TeachersMgmt: 'can_manage_teachers',
  'announcements-mgmt': 'can_manage_announcements',
  stats: 'can_manage_attendance',
  // الفصول الدراسية وخطب الجمعة مفتوحتان لكل معلم كما في الموقع الحالي (بلا صلاحية)
  'semesters-mgmt': null,
  'jumaa-sermons': null,
};

/** الأقسام التي يفتحها الأستاذ المساعد */
export const HELPER_SECTIONS = ['attendance-mgmt', 'halaqa'] as const;

/** تبويب "المزيد" للمعلم (ليس للمساعد) */
export const TEACHER_MORE = 'more';

/** أقسام يفتحها كل مستخدم مسجل */
const COMMON_SECTIONS = ['settings'] as const;

export const isHelper = (user: PermissionUser | null | undefined) =>
  !!user && user.type === 'teacher' && isHelperUsername(user.username);

export const canAccess = (user: PermissionUser | null | undefined, section: string | null | undefined): boolean => {
  if (!user || !section) return false;
  if ((COMMON_SECTIONS as readonly string[]).includes(section)) return true;

  if (user.type === 'student' || user.type === 'parent') {
    return (FAMILY_SECTIONS as readonly string[]).includes(section) || (FAMILY_PAGES as readonly string[]).includes(section);
  }

  if (user.type !== 'teacher') return false;

  if (isHelper(user)) {
    return (HELPER_SECTIONS as readonly string[]).includes(section) && user.can_manage_attendance === true;
  }

  // [م6] تبويب "المزيد" قائمة فقط: كل معلم يفتحها، وما فيها يُفحص قسماً قسماً
  if (section === TEACHER_MORE) return true;

  if (!(section in TEACHER_SECTIONS)) return false;
  const flag = TEACHER_SECTIONS[section];
  if (!flag) return true;
  return user[flag] !== false || user.can_manage_admin === true;
};
