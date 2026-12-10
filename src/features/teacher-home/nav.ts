/**
 * التنقل بين شاشات المعلم في لوحة التحكم. كل شاشة عنوانها في الرابط (?section=...)، فزر الرجوع في المتصفح يعمل،
 * ويستطيع المعلم فتح الحلقة من رابط محفوظ.
 *
 * - اليوم: بلا section (رئيسية المعلم)
 * - طلابي: ?section=my-students
 * - ملف الطالب: ?section=student&id=<رقم الطالب>
 * - السجل: ?section=lessons-log
 * - المزيد: ?section=more
 * - الحلقة: ?section=halaqa&lesson=<رقم الدرس>[&student=<رقم الطالب للتسميع الفردي>][&view=lesson لواجب الدرس]
 */
import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

export const TEACHER_TABS = ['today', 'my-students', 'lessons-log', 'more'] as const;
export type TeacherTab = (typeof TEACHER_TABS)[number];

/** الأقسام التي يظهر فيها شريط التبويبات السفلي (ملف الطالب تحت "طلابي") */
export const TAB_OF_SECTION: Record<string, TeacherTab> = {
  'my-students': 'my-students',
  student: 'my-students',
  // الإحصائيات تخص الطلاب: تُفتح من "طلابي" ويبقى تبويبه مضيئاً
  stats: 'my-students',
  'lessons-log': 'lessons-log',
  more: 'more',
};

export const useTeacherNav = () => {
  const [, setParams] = useSearchParams();
  const go = useCallback(
    (section: string | null, params: Record<string, string | number | null | undefined> = {}) => {
      const next: Record<string, string> = {};
      if (section) next.section = section;
      for (const [k, v] of Object.entries(params)) if (v != null && v !== '') next[k] = String(v);
      setParams(next);
      window.scrollTo({ top: 0 });
    },
    [setParams],
  );
  return {
    go,
    today: () => go(null),
    halaqa: (lessonId: number, student?: number | null, view?: 'lesson' | null) => go('halaqa', { lesson: lessonId, student, view }),
    student: (studentNumber: number) => go('student', { id: studentNumber }),
  };
};
