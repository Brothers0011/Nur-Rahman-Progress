/**
 * جدول التقديرات الموحد: مصدر واحد لكل مكان يعرض تقدير تسميع
 * (شاشة التسميع، صفحة ولي الأمر، سجل التسميع، البطاقة المطبوعة).
 *
 * لكل تقدير: الاسم المحفوظ في قاعدة البيانات (لا يُغيَّر ولا يُترجم عند الحفظ)، ثم ألوان الشاشة
 * (أصناف Tailwind من رموز grade-*)، ثم ألوان البطاقة المطبوعة (سداسية، كما وافق عليها المعلم).
 *
 * المرجع: docs/program/DESIGN_SYSTEM.md القسم 3 ("التقديرات").
 */

export type GradeKey = 'excellent' | 'vgood' | 'good' | 'pass' | 'redo';

export interface GradeInfo {
  key: GradeKey;
  /** الكتابة المحفوظة في قاعدة البيانات (الشكل المعتمد عند الحفظ الجديد) */
  stored: string;
  /** كل الكتابات المقبولة عند القراءة (بيانات قديمة) */
  aliases: string[];
  /** مفتاح الترجمة لاسم التقدير عند العرض */
  i18nKey: string;
  /** شريحة عرض: خلفية فاتحة + نص بلون التقدير */
  chipClass: string;
  /** الزر المختار في منتقي التقدير */
  selectedClass: string;
  /** نقطة أو شريط صغير بلون التقدير */
  dotClass: string;
  /** ألوان البطاقة المطبوعة (لا تتغير: وافق عليها المعلم) */
  print: { bg: string; fg: string };
}

// ملاحظة لـ Tailwind: كل صنف مكتوب كاملاً هنا حتى يُبنى (لا تركّب الأسماء بالنص).
export const GRADES: readonly GradeInfo[] = [
  {
    key: 'excellent',
    stored: 'ممتاز',
    aliases: ['ممتاز'],
    i18nKey: 'gradeExcellent',
    chipClass: 'bg-grade-excellent-bg text-grade-excellent border-grade-excellent/30',
    selectedClass: 'bg-grade-excellent-bg text-grade-excellent border-grade-excellent ring-2 ring-grade-excellent/40',
    dotClass: 'bg-grade-excellent',
    print: { bg: '#E3F1E6', fg: '#2F6B3E' },
  },
  {
    key: 'vgood',
    stored: 'جيد جدًا',
    aliases: ['جيد جدًا', 'جيد جداً', 'جيد جدا'],
    i18nKey: 'gradeVeryGood',
    chipClass: 'bg-grade-vgood-bg text-grade-vgood border-grade-vgood/30',
    selectedClass: 'bg-grade-vgood-bg text-grade-vgood border-grade-vgood ring-2 ring-grade-vgood/40',
    dotClass: 'bg-grade-vgood',
    print: { bg: '#E1EFF3', fg: '#1E6378' },
  },
  {
    key: 'good',
    stored: 'جيد',
    aliases: ['جيد'],
    i18nKey: 'gradeGood',
    chipClass: 'bg-grade-good-bg text-grade-good border-grade-good/30',
    selectedClass: 'bg-grade-good-bg text-grade-good border-grade-good ring-2 ring-grade-good/40',
    dotClass: 'bg-grade-good',
    print: { bg: '#E9F0F7', fg: '#1F4E79' },
  },
  {
    key: 'pass',
    stored: 'مقبول',
    aliases: ['مقبول'],
    i18nKey: 'gradePass',
    chipClass: 'bg-grade-pass-bg text-grade-pass border-grade-pass/30',
    selectedClass: 'bg-grade-pass-bg text-grade-pass border-grade-pass ring-2 ring-grade-pass/40',
    dotClass: 'bg-grade-pass',
    print: { bg: '#FBF0DA', fg: '#9A6B1F' },
  },
  {
    key: 'redo',
    stored: 'إعادة',
    aliases: ['إعادة', 'اعادة'],
    i18nKey: 'gradeRedo',
    chipClass: 'bg-grade-redo-bg text-grade-redo border-grade-redo/30',
    selectedClass: 'bg-grade-redo-bg text-grade-redo border-grade-redo ring-2 ring-grade-redo/40',
    dotClass: 'bg-grade-redo',
    print: { bg: '#F6E4E1', fg: '#8C4A3F' },
  },
] as const;

const BY_KEY = new Map(GRADES.map(g => [g.key, g]));
const BY_TEXT = new Map(GRADES.flatMap(g => g.aliases.map(a => [a, g] as const)));

/** التقدير من مفتاحه */
export const gradeByKey = (key: GradeKey): GradeInfo => BY_KEY.get(key)!;

/** التقدير من الكتابة المحفوظة (يقبل "جيد جداً" و"جيد جدًا" وغيرهما). يعيد null لنص غير معروف. */
export const gradeOf = (text: string | null | undefined): GradeInfo | null => {
  if (!text) return null;
  return BY_TEXT.get(text.trim()) ?? null;
};

/** ألوان البطاقة المطبوعة لكل كتابة محفوظة (بديل MARK_COLORS في studentCardHtml.ts) */
export const PRINT_GRADE_COLORS: Record<string, { bg: string; fg: string }> = Object.fromEntries(
  GRADES.flatMap(g => g.aliases.map(a => [a, g.print])),
);

/** الأسماء العربية للعرض حتى يضيف المسار م4 مفاتيح الترجمة (gradeExcellent ...) */
export const GRADE_FALLBACK_LABEL: Record<GradeKey, string> = {
  excellent: 'ممتاز',
  vgood: 'جيد جدًا',
  good: 'جيد',
  pass: 'مقبول',
  redo: 'إعادة',
};
