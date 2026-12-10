/**
 * تقديرات التسميع. وحدة نقية.
 *
 * في قاعدة البيانات يُحفظ التقدير نصاً عربياً، وكُتب "جيد جداً" بأكثر من شكل
 * ("جيد جدًا" من شاشة التسميع، و"جيد جداً" و"جيد جدا" من غيرها). لا نعيد كتابة البيانات القديمة:
 * نقرأ كل الأشكال عبر normalizeMark ونكتب دائماً الشكل المعتمد في MARK_TEXT.
 */

export type MarkKey = 'excellent' | 'very_good' | 'good' | 'acceptable' | 'retry';

/** الترتيب من الأعلى إلى الأدنى */
export const MARK_KEYS: readonly MarkKey[] = ['excellent', 'very_good', 'good', 'acceptable', 'retry'];

/** النص الذي يُحفظ في recitations.recitation_mark (لا تغيّره: البيانات القديمة محفوظة به) */
export const MARK_TEXT: Record<MarkKey, string> = {
  excellent: 'ممتاز',
  very_good: 'جيد جدًا',
  good: 'جيد',
  acceptable: 'مقبول',
  retry: 'إعادة',
};

/** نقاط التسميع الافتراضية لكل تقدير (قرار المعلم: 5 لكل فئة) */
export const DEFAULT_MARK_POINTS: Record<MarkKey, number> = {
  excellent: 5,
  very_good: 4,
  good: 3,
  acceptable: 2,
  retry: 0,
};

/**
 * تقدير علامة الاختبار من 100 (قرار المعلم، 2026-12-10):
 * 96 إلى 100 ممتاز، 91 إلى 95 جيد جداً، 86 إلى 90 جيد، 80 إلى 85 مقبول، دون 80 إعادة.
 */
export const markKeyOfScore = (score: number): MarkKey =>
  score >= 96 ? 'excellent' : score >= 91 ? 'very_good' : score >= 86 ? 'good' : score >= 80 ? 'acceptable' : 'retry';

const simplify = (s: string) =>
  s
    .replace(/\p{Mn}|ـ/gu, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/\s+/g, ' ')
    .trim();

const BY_SIMPLE: Record<string, MarkKey> = {
  'ممتاز': 'excellent',
  'جيد جدا': 'very_good',
  'جيد': 'good',
  'مقبول': 'acceptable',
  'اعاده': 'retry',
  'اعادة': 'retry',
};

/**
 * يحوّل أي شكل محفوظ للتقدير إلى مفتاحه، أو null إن لم يكن تقديراً
 * (مثل علامة اختبار "85/100" أو حقل فارغ).
 */
export const normalizeMark = (mark: string | null | undefined): MarkKey | null => {
  if (!mark) return null;
  return BY_SIMPLE[simplify(mark)] ?? null;
};

/** هل التقدير "إعادة"؟ التسميع المعاد لا يُحسب إنجازاً */
export const isRetryMark = (mark: string | null | undefined) => normalizeMark(mark) === 'retry';

/** الشكل المعتمد لأي تقدير مكتوب بشكل قديم */
export const canonicalMarkText = (mark: string | null | undefined): string | null => {
  const key = normalizeMark(mark);
  return key ? MARK_TEXT[key] : null;
};
