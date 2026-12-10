/**
 * تنسيق الأرقام والتواريخ والنقاط في مكان واحد (القرار ق3):
 * - الواجهة العربية: أرقام هندية ٠١٢٣.
 * - اللغات الأخرى: أرقام 0123.
 * - التقويم ميلادي دائماً، والهجري فقط عند طلبه صراحة (formatDateHijri).
 *
 * لا تستعمل toLocaleString أو toLocaleDateString مباشرة في الشاشات، بل هذه الدوال
 * أو useFormat() من '@/hooks/useLanguage'.
 */
import type { Language } from '@/i18n/types';

const LOCALE: Record<Language, string> = {
  Ar: 'ar-EG-u-nu-arab-ca-gregory',
  En: 'en-GB-u-nu-latn-ca-gregory',
  Tr: 'tr-TR-u-nu-latn-ca-gregory',
  De: 'de-DE-u-nu-latn-ca-gregory',
  Ru: 'ru-RU-u-nu-latn-ca-gregory',
};

/** وسم اللغة الكامل لـ Intl، لمن يحتاجه في مكتبة خارجية. */
export const localeFor = (lang: Language) => LOCALE[lang] ?? LOCALE.Ar;

const cache = new Map<string, Intl.NumberFormat | Intl.DateTimeFormat>();
const numberFormat = (lang: Language, options: Intl.NumberFormatOptions) => {
  const id = `n|${lang}|${JSON.stringify(options)}`;
  let f = cache.get(id) as Intl.NumberFormat | undefined;
  if (!f) {
    f = new Intl.NumberFormat(localeFor(lang), options);
    cache.set(id, f);
  }
  return f;
};
const dateFormat = (locale: string, options: Intl.DateTimeFormatOptions) => {
  const id = `d|${locale}|${JSON.stringify(options)}`;
  let f = cache.get(id) as Intl.DateTimeFormat | undefined;
  if (!f) {
    f = new Intl.DateTimeFormat(locale, options);
    cache.set(id, f);
  }
  return f;
};

const toNumber = (value: number | string | null | undefined): number | null => {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
};

/** رقم عادي: 1234 ← ١٬٢٣٤ بالعربية، و1,234 بالإنجليزية. القيمة الفارغة أو غير الرقمية ← "". */
export function formatNumber(
  value: number | string | null | undefined,
  lang: Language,
  options: Intl.NumberFormatOptions = {},
): string {
  const n = toNumber(value);
  if (n === null) return '';
  return numberFormat(lang, { maximumFractionDigits: 2, ...options }).format(n);
}

/**
 * نقاط بإشارة: +٥ و-٣ و٠. الإشارة تُكتب في المكان الصحيح في الاتجاهين،
 * لأن Intl يضيف علامة اتجاه للعربية.
 */
export function formatPoints(value: number | string | null | undefined, lang: Language): string {
  const n = toNumber(value);
  if (n === null) return '';
  return numberFormat(lang, { signDisplay: 'exceptZero', maximumFractionDigits: 2 }).format(n);
}

/** نسبة مئوية من رقم بين 0 و1: 0.85 ← ٨٥٪. */
export function formatPercent(value: number | null | undefined, lang: Language): string {
  const n = toNumber(value);
  if (n === null) return '';
  return numberFormat(lang, { style: 'percent', maximumFractionDigits: 0 }).format(n);
}

export type DateStyle =
  /** ٦‏/١٢‏/٢٠٢٦ */
  | 'short'
  /** ٦ ديسمبر ٢٠٢٦ */
  | 'medium'
  /** الأحد، ٦ ديسمبر ٢٠٢٦ */
  | 'long'
  /** ٦ ديسمبر */
  | 'dayMonth'
  /** الأحد */
  | 'weekday'
  /** ٢:٠٥ م */
  | 'time'
  /** ٦ ديسمبر ٢٠٢٦، ٢:٠٥ م */
  | 'dateTime';

const DATE_OPTIONS: Record<DateStyle, Intl.DateTimeFormatOptions> = {
  short: { day: 'numeric', month: 'numeric', year: 'numeric' },
  medium: { day: 'numeric', month: 'long', year: 'numeric' },
  long: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
  dayMonth: { day: 'numeric', month: 'long' },
  weekday: { weekday: 'long' },
  time: { hour: 'numeric', minute: '2-digit' },
  dateTime: { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' },
};

/**
 * يقرأ التاريخ. النص "2026-12-06" (بلا وقت، كما تحفظه القاعدة) يُقرأ تاريخاً محلياً،
 * لا منتصف الليل بتوقيت غرينتش، حتى لا يظهر يوماً قبله في بعض المناطق.
 */
export function parseDate(value: Date | string | number | null | undefined): Date | null {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'string') {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
    if (m) {
      const [y, mo, day] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
      const d = new Date(y, mo, day);
      // تاريخ غير موجود مثل 2026-02-30 يُرفض بدل أن يصبح 2 مارس
      return d.getFullYear() === y && d.getMonth() === mo && d.getDate() === day ? d : null;
    }
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** تاريخ ميلادي بأرقام اللغة. التاريخ الفارغ أو الخاطئ ← "". */
export function formatDate(
  value: Date | string | number | null | undefined,
  lang: Language,
  style: DateStyle = 'medium',
): string {
  const d = parseDate(value);
  if (!d) return '';
  return dateFormat(localeFor(lang), DATE_OPTIONS[style]).format(d);
}

/** تاريخ هجري (أم القرى)، يُستعمل فقط حيث يُطلب صراحة سطرٌ هجري إضافي. */
export function formatDateHijri(
  value: Date | string | number | null | undefined,
  lang: Language,
  style: Exclude<DateStyle, 'time' | 'weekday'> = 'medium',
): string {
  const d = parseDate(value);
  if (!d) return '';
  const base = localeFor(lang).split('-u-')[0];
  const nu = lang === 'Ar' ? 'arab' : 'latn';
  return dateFormat(`${base}-u-ca-islamic-umalqura-nu-${nu}`, DATE_OPTIONS[style]).format(d);
}

/** يحوّل أي أرقام هندية أو فارسية في نص مُدخل إلى 0-9 (للبحث وحقول الإدخال). */
export function toLatinDigits(text: string): string {
  return text
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0));
}
