/**
 * ما تحفظه شاشة الحلقة على جهاز المعلم (localStorage): نقاط التقديرات، ومعايير كل حلقة، ومفاتيح الأتمتة،
 * وأن إشعارات درس ما أو تقرير تسميع فردي أُرسلت.
 * بعد تطبيق مقترح م5 (class_settings) تصير الإعدادات لكل حلقة في القاعدة (ق8)، والمعايير في bonus_points.
 */
import { DEFAULT_POINTS, type Mark } from './model';
import { defaultCriteria, mergeAutomation, normalizeCriteria, type CriterionDef, type HalaqaAutomation } from './criteria';

const POINTS_STORAGE_KEY = 'quickRecitation.pointsByMark';
const CRITERIA_STORAGE_KEY = 'halaqa.criteriaPoints';
/** الصيغة القديمة: رقم واحد لكل معيار، تُقرأ كالدرجة العليا */
const OLD_BONUS_STORAGE_KEY = 'quickRecitation.bonusPoints';
const AUTOMATION_STORAGE_KEY = 'halaqa.automation';
/** معايير كل حلقة: halaqa.criteria.<اسم الحلقة> */
const CLASS_CRITERIA_PREFIX = 'halaqa.criteria.';
const NOTIFIED_PREFIX = 'halaqa.notified.';
const REPORT_PREFIX = 'halaqa.report.';

const readJson = (key: string): unknown => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const writeJson = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* التخزين ممتلئ أو ممنوع: تبقى القيمة لهذه الجلسة فقط */
  }
};

export const loadPointsMap = (): Record<Mark, number> => {
  const saved = readJson(POINTS_STORAGE_KEY);
  return saved && typeof saved === 'object' ? { ...DEFAULT_POINTS, ...(saved as Record<Mark, number>) } : { ...DEFAULT_POINTS };
};
export const savePointsMap = (next: Record<Mark, number>) => writeJson(POINTS_STORAGE_KEY, next);

/**
 * معايير الحلقة. إن لم يحفظ المعلم معايير لهذه الحلقة بعد، تُبنى من الافتراضي
 * مع ما كان غيّره بالصيغة القديمة (أرقام الدرجات ومفاتيح الأتمتة على الجهاز كله).
 */
export const loadCriteria = (className: string): CriterionDef[] => {
  const saved = normalizeCriteria(readJson(CLASS_CRITERIA_PREFIX + className));
  if (saved) return saved;
  const oldAuto = readJson(AUTOMATION_STORAGE_KEY) as { autoCriteria?: unknown } | null;
  return defaultCriteria(readJson(CRITERIA_STORAGE_KEY) ?? readJson(OLD_BONUS_STORAGE_KEY), oldAuto?.autoCriteria);
};
export const saveCriteria = (className: string, next: CriterionDef[]) => writeJson(CLASS_CRITERIA_PREFIX + className, next);

export const loadAutomation = (): HalaqaAutomation => mergeAutomation(readJson(AUTOMATION_STORAGE_KEY));
// يبقي مفاتيح المعايير القديمة (autoCriteria) حتى تُنقل لكل حلقة لم تُحفظ معاييرها بعد
export const saveAutomation = (next: HalaqaAutomation) => {
  const prev = readJson(AUTOMATION_STORAGE_KEY);
  writeJson(AUTOMATION_STORAGE_KEY, { ...(prev && typeof prev === 'object' ? prev : {}), ...next });
};

/** وقت إرسال إشعارات نهاية الحلقة لهذا الدرس من هذا الجهاز، أو null */
export const notifiedAt = (lessonId: number | string): string | null => {
  const v = readJson(NOTIFIED_PREFIX + lessonId);
  return typeof v === 'string' ? v : null;
};
export const markNotified = (lessonId: number | string) => writeJson(NOTIFIED_PREFIX + lessonId, new Date().toISOString());

/** نص آخر تقرير تسميع فردي أُرسل لهذا الطالب في هذا الدرس، لمعرفة هل تغيّر بعد الإرسال */
export const reportSentText = (lessonId: number | string, studentNumber: number): string | null => {
  const v = readJson(`${REPORT_PREFIX}${lessonId}.${studentNumber}`);
  return typeof v === 'string' ? v : null;
};
export const markReportSent = (lessonId: number | string, studentNumber: number, text: string) =>
  writeJson(`${REPORT_PREFIX}${lessonId}.${studentNumber}`, text);

const PIGGY_PREFIX = 'halaqa.piggy.';
/** الطلاب الذين وُضعت نقاطهم في الحصالة في هذا الدرس (علامة للمعلم على جهازه فقط) */
export const loadPiggyDone = (lessonId: number | string): number[] => {
  const v = readJson(PIGGY_PREFIX + lessonId);
  return Array.isArray(v) ? v.filter((n): n is number => typeof n === 'number') : [];
};
export const savePiggyDone = (lessonId: number | string, numbers: number[]) => writeJson(PIGGY_PREFIX + lessonId, numbers);
