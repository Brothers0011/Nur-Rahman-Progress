import { GRADE_FALLBACK_LABEL, type GradeInfo } from '@/lib/grades';

/** اسم التقدير للعرض: الترجمة إن وُجدت، وإلا الاسم العربي (حتى يضيف م4 المفاتيح). */
export const gradeLabel = (t: (k: string) => string, g: GradeInfo): string => {
  const v = t(g.i18nKey);
  return v && v !== g.i18nKey ? v : GRADE_FALLBACK_LABEL[g.key];
};
