/**
 * أسماء المعايير ودرجاتها في الواجهة: ما كتبه المعلم في إعدادات الحلقة، وإلا الاسم المترجم للمعيار الافتراضي.
 */
import type { useT } from '@/hooks/useLanguage';
import type { TranslationKey } from '@/i18n';
import { isBuiltin, isBuiltinLevel, type BuiltinLevel, type CriterionDef, type CriterionKey, type LevelDef } from './criteria';

export const CRITERION_LABEL_KEY = {
  punctual: 'critPunctual',
  behavior: 'critBehavior',
  tafsir: 'critTafsir',
} as const satisfies Record<CriterionKey, TranslationKey>;

/** اسم قصير للشريحة في سطر الطالب، حتى تتسع الثلاث في سطر واحد */
const CRITERION_SHORT_KEY = {
  punctual: 'critPunctualShort',
  behavior: 'critBehaviorShort',
  tafsir: 'critTafsirShort',
} as const satisfies Record<CriterionKey, TranslationKey>;

export const LEVEL_LABEL_KEY = {
  on_time: 'lvlOnTime',
  late: 'lvlLate',
  very_late: 'lvlVeryLate',
  very_end: 'lvlVeryEnd',
  excellent: 'lvlExcellent',
  good: 'lvlGood',
  fair: 'lvlFair',
  poor: 'lvlPoor',
  done: 'lvlDone',
  mostly: 'lvlMostly',
  partial: 'lvlPartial',
  forgot: 'lvlForgot',
  not_done: 'lvlNotDone',
} as const satisfies Record<BuiltinLevel, TranslationKey>;

type T = ReturnType<typeof useT>;

/** اسم المعيار في الواجهة: ما كتبه المعلم، وإلا الاسم المترجم */
export const criterionLabel = (t: T, c: CriterionDef) => c.name?.trim() || (isBuiltin(c.id) ? t(CRITERION_LABEL_KEY[c.id]) : t('critUntitled'));
/** الاسم القصير في شريحة الطالب */
export const criterionShort = (t: T, c: CriterionDef) => c.name?.trim() || (isBuiltin(c.id) ? t(CRITERION_SHORT_KEY[c.id]) : t('critUntitled'));
/** اسم الدرجة: ما كتبه المعلم، وإلا الاسم المترجم */
export const levelLabel = (t: T, l: LevelDef) => l.label?.trim() || (isBuiltinLevel(l.id) ? t(LEVEL_LABEL_KEY[l.id]) : '');
