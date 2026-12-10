import ar from './ar';
import en from './en';
import tr from './tr';
import de from './de';
import ru from './ru';
import { formatNumber } from '@/lib/format';
import type { Language, TranslationKey, TranslationParams } from './types';

export type { Domain, Language, TranslationKey, TranslationParams } from './types';

export const LANGUAGES: readonly Language[] = ['Ar', 'En', 'Tr', 'De', 'Ru'];

type Flat = Record<string, string>;
const flatten = (domains: Record<string, Record<string, string>>): Flat =>
  Object.assign({}, ...Object.values(domains));

export const dictionaries: Record<Language, Flat> = {
  Ar: flatten(ar),
  En: flatten(en),
  Tr: flatten(tr),
  De: flatten(de),
  Ru: flatten(ru),
};

/**
 * سلسلة الاحتياط (القرار ق4): اللغة نفسها، ثم الإنجليزية، ثم العربية.
 * فلا يظهر للمستخدم اسم برمجي أبداً.
 */
const FALLBACK: Record<Language, Language[]> = {
  Ar: ['Ar', 'En'],
  En: ['En', 'Ar'],
  Tr: ['Tr', 'En', 'Ar'],
  De: ['De', 'En', 'Ar'],
  Ru: ['Ru', 'En', 'Ar'],
};

/** اللغات التي يجب أن تكون كاملة، فيُحذَّر عند نقصها في وضع التطوير. */
const MUST_BE_COMPLETE: Language[] = ['Ar', 'En', 'Tr'];

const warned = new Set<string>();
const warnOnce = (id: string, message: string) => {
  if (!import.meta.env.DEV || warned.has(id)) return;
  warned.add(id);
  console.warn(`[i18n] ${message}`);
};

export const isLanguage = (value: unknown): value is Language =>
  typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);

/** يحوّل "tr" أو "TR" إلى "Tr". */
export const normalizeLanguage = (value: string | null | undefined): Language | null => {
  if (!value) return null;
  const v = value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
  return isLanguage(v) ? v : null;
};

export const isRtl = (lang: Language) => lang === 'Ar';

/**
 * اللغة عند فتح الصفحة: ?lang= في الرابط، ثم المحفوظة في المتصفح، ثم العربية.
 * السكربت الصغير في index.html يكرر هذا المنطق نفسه قبل تحميل الصفحة (لا وميض).
 */
export const resolveInitialLanguage = (): Language => {
  if (typeof window === 'undefined') return 'Ar';
  try {
    const fromUrl = normalizeLanguage(new URLSearchParams(window.location.search).get('lang'));
    if (fromUrl) return fromUrl;
    const saved = normalizeLanguage(window.localStorage.getItem('language'));
    if (saved) return saved;
  } catch {
    // الوصول إلى التخزين قد يُمنع (وضع التصفح الخاص في بعض المتصفحات)
  }
  return 'Ar';
};

const interpolate = (text: string, lang: Language, params?: TranslationParams) => {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = params[name];
    if (value === undefined) return whole;
    return typeof value === 'number' ? formatNumber(value, lang) : value;
  });
};

/**
 * ترجمة مفتاح. المفتاح غير المعروف يعيد نصاً فارغاً (لا اسماً برمجياً)،
 * فيعمل نمط t('x') || 'نص بديل' كما يُتوقع.
 */
/**
 * نصوص كتبها المعلم بنفسه في وضع "تعديل النصوص" (النسخة التجريبية فقط).
 * تتقدم على القاموس حتى تُنقل إلى ملفاته. انظر src/i18n/editor/.
 */
let overrides: Partial<Record<Language, Record<string, string>>> = {};
let overridesVersion = 0;
const overrideListeners = new Set<() => void>();

export const setTextOverrides = (next: Partial<Record<Language, Record<string, string>>>) => {
  overrides = next;
  overridesVersion++;
  overrideListeners.forEach((fn) => fn());
};
export const subscribeTextOverrides = (fn: () => void) => {
  overrideListeners.add(fn);
  return () => overrideListeners.delete(fn);
};
export const getTextOverridesVersion = () => overridesVersion;

/** نص القاموس نفسه بلا تعديلات المعلم (للتحقق من أن التعديل ما زال على النص الذي كُتب عليه). */
export function dictionaryText(lang: Language, key: string): string {
  for (const l of FALLBACK[lang] ?? FALLBACK.Ar) {
    const value = dictionaries[l][key];
    if (value) return value;
  }
  return '';
}

export function translate(lang: Language, key: TranslationKey | string, params?: TranslationParams): string {
  const own = overrides[lang]?.[key];
  if (own !== undefined) return own ? interpolate(own, lang, params) : '';
  const chain = FALLBACK[lang] ?? FALLBACK.Ar;
  for (const l of chain) {
    const value = dictionaries[l][key];
    if (value) {
      if (l !== lang && MUST_BE_COMPLETE.includes(lang)) {
        warnOnce(`${lang}:${key}`, `"${key}" ينقصه نص في ${lang}، فعُرض من ${l}`);
      }
      return interpolate(value, lang, params);
    }
  }
  warnOnce(`?:${key}`, `مفتاح غير معروف: "${key}". أضفه في src/i18n/ar/<مجال>.ts`);
  return '';
}
