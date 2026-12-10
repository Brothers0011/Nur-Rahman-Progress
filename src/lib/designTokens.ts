/**
 * رموز الألوان (design tokens) بالنمطين: المصدر الوحيد لكل لون في الموقع.
 *
 * - `src/index.css` يحمل القيم نفسها كمتغيرات HSL (يفحص تطابقهما الاختبار tests/e2e/design-tokens.cjs).
 * - `tailwind.config.ts` يربط كل رمز باسم صنف: bg-success، text-grade-excellent، border-tag ...
 * - البطاقة المطبوعة وأي كود يحتاج قيمة سداسية (PDF، canvas) يأخذها من هنا لا من رقم مكتوب باليد.
 *
 * المرجع: docs/program/DESIGN_SYSTEM.md القسم 3. القيم التي اختلفت عن الجدول هناك (لتحقيق تباين 4.5:1)
 * مشروحة في docs/DESIGN_COMPONENTS.md.
 */

export type ThemeMode = 'dark' | 'light';

/** اسم الرمز كما يظهر في CSS (بلا --) */
export type TokenName =
  | 'background'
  | 'foreground'
  | 'card'
  | 'card-foreground'
  | 'popover'
  | 'popover-foreground'
  | 'surface-2'
  | 'border'
  | 'input'
  | 'ring'
  | 'muted'
  | 'muted-foreground'
  | 'secondary'
  | 'secondary-foreground'
  | 'accent'
  | 'accent-foreground'
  | 'primary'
  | 'primary-foreground'
  | 'primary-soft'
  | 'gold'
  | 'tag'
  | 'tag-foreground'
  | 'success'
  | 'success-foreground'
  | 'warning'
  | 'warning-foreground'
  | 'danger'
  | 'danger-foreground'
  | 'destructive'
  | 'destructive-foreground'
  | 'info'
  | 'info-foreground'
  | 'whatsapp'
  | 'whatsapp-foreground'
  | 'grade-excellent'
  | 'grade-excellent-bg'
  | 'grade-vgood'
  | 'grade-vgood-bg'
  | 'grade-good'
  | 'grade-good-bg'
  | 'grade-pass'
  | 'grade-pass-bg'
  | 'grade-redo'
  | 'grade-redo-bg'
  | 'logo-color'
  | 'navbar-bg'
  | 'navbar-border'
  | 'overlay'
  | 'qr-bg';

const INK_DARK = '#171A1E';

export const TOKENS: Record<ThemeMode, Record<TokenName, string>> = {
  // الليلي الهادئ (2026-12-07، بطلب المعلم "ألوان الليلي مزعجة"): فحمي دافئ بدل الكحلي شبه الأسود،
  // ونص عاجي بدل الأبيض الناصع (تباين 13 بدل 17)، وألوان أخفت. كل الأزواج فوق 4.5:1.
  dark: {
    background: '#171A1E',
    foreground: '#E4E1DA',
    card: '#1F2328',
    'card-foreground': '#E4E1DA',
    popover: '#1F2328',
    'popover-foreground': '#E4E1DA',
    'surface-2': '#262A30',
    border: '#33383F',
    input: '#3A4048',
    ring: '#649D96',
    muted: '#262A30',
    'muted-foreground': '#A6A39C',
    secondary: '#262A30',
    'secondary-foreground': '#E4E1DA',
    accent: '#202D2B',
    'accent-foreground': '#7DB2AB',
    primary: '#649D96',
    'primary-foreground': INK_DARK,
    'primary-soft': '#202D2B',
    gold: '#C4A467',
    tag: '#A88272',
    'tag-foreground': INK_DARK,
    success: '#79AD90',
    'success-foreground': INK_DARK,
    warning: '#C9A970',
    'warning-foreground': INK_DARK,
    danger: '#CF8C86',
    'danger-foreground': INK_DARK,
    destructive: '#CF8C86',
    'destructive-foreground': INK_DARK,
    info: '#86AABA',
    'info-foreground': INK_DARK,
    whatsapp: '#5DAA78',
    'whatsapp-foreground': INK_DARK,
    'grade-excellent': '#80B396',
    'grade-excellent-bg': '#25302B',
    'grade-vgood': '#7DB2AB',
    'grade-vgood-bg': '#243130',
    'grade-good': '#8FAACB',
    'grade-good-bg': '#262D36',
    'grade-pass': '#C9A970',
    'grade-pass-bg': '#302D26',
    'grade-redo': '#D39591',
    'grade-redo-bg': '#332A2B',
    'logo-color': '#D3AA5E',
    'navbar-bg': '#171A1E',
    'navbar-border': '#33383F',
    // ستارة النوافذ، وخلفية رمز QR (بيضاء دائماً حتى تقرأه الكاميرا)
    overlay: '#000000',
    'qr-bg': '#FFFFFF',
  },
  light: {
    background: '#F6F3EC',
    foreground: '#22303C',
    card: '#FFFFFF',
    'card-foreground': '#22303C',
    popover: '#FFFFFF',
    'popover-foreground': '#22303C',
    'surface-2': '#FBF7EE',
    border: '#E2DACA',
    input: '#D3CAB7',
    ring: '#266D66',
    muted: '#EFEADF',
    'muted-foreground': '#5A6672',
    secondary: '#EFEADF',
    'secondary-foreground': '#22303C',
    accent: '#E0F0EE',
    'accent-foreground': '#205B55',
    primary: '#266D66',
    'primary-foreground': '#FFFFFF',
    'primary-soft': '#E0F0EE',
    gold: '#9C7A33',
    tag: '#9E5A47',
    'tag-foreground': '#FFFFFF',
    success: '#366842',
    'success-foreground': '#FFFFFF',
    warning: '#8A5F1A',
    'warning-foreground': '#FFFFFF',
    danger: '#A5362C',
    'danger-foreground': '#FFFFFF',
    destructive: '#A5362C',
    'destructive-foreground': '#FFFFFF',
    info: '#2A5F6F',
    'info-foreground': '#FFFFFF',
    whatsapp: '#328551',
    'whatsapp-foreground': '#FFFFFF',
    'grade-excellent': '#2F6B3E',
    'grade-excellent-bg': '#E3F1E6',
    'grade-vgood': '#1E6378',
    'grade-vgood-bg': '#E1EFF3',
    'grade-good': '#1F4E79',
    'grade-good-bg': '#E9F0F7',
    'grade-pass': '#8A5F1A',
    'grade-pass-bg': '#FBF0DA',
    'grade-redo': '#8C4A3F',
    'grade-redo-bg': '#F6E4E1',
    'logo-color': '#956A23',
    'navbar-bg': '#FFFFFF',
    'navbar-border': '#E2DACA',
    overlay: '#000000',
    'qr-bg': '#FFFFFF',
  },
};

/**
 * أزواج (نص، خلفية) يجب أن يحقق كل منها تبايناً 4.5:1 على الأقل في النمطين.
 * يفحصها tests/e2e/design-tokens.cjs، وتعرضها صفحة /dev/ui.
 */
export const CONTRAST_PAIRS: Array<[TokenName, TokenName]> = [
  ['foreground', 'background'],
  ['foreground', 'card'],
  ['foreground', 'surface-2'],
  ['muted-foreground', 'background'],
  ['muted-foreground', 'card'],
  ['muted-foreground', 'surface-2'],
  ['primary', 'background'],
  ['primary', 'card'],
  ['primary', 'surface-2'],
  ['primary', 'primary-soft'],
  ['primary-foreground', 'primary'],
  ['foreground', 'primary-soft'],
  ['tag-foreground', 'tag'],
  ['success', 'card'],
  ['warning', 'card'],
  ['danger', 'card'],
  ['info', 'card'],
  ['success-foreground', 'success'],
  ['warning-foreground', 'warning'],
  ['danger-foreground', 'danger'],
  ['info-foreground', 'info'],
  ['whatsapp-foreground', 'whatsapp'],
  ['grade-excellent', 'grade-excellent-bg'],
  ['grade-vgood', 'grade-vgood-bg'],
  ['grade-good', 'grade-good-bg'],
  ['grade-pass', 'grade-pass-bg'],
  ['grade-redo', 'grade-redo-bg'],
];

/**
 * ألوان لا تُستعمل للنص الصغير (أيقونات، نجوم، أرقام كبيرة 28 فما فوق): يكفيها 3:1 حسب WCAG.
 * الذهبي منها: ممنوع للنص الصغير (انظر docs/DESIGN_COMPONENTS.md).
 */
export const NON_TEXT_PAIRS: Array<[TokenName, TokenName]> = [
  ['gold', 'background'],
  ['gold', 'card'],
  ['gold', 'surface-2'],
];

/* ---------- أدوات صغيرة (تُستعمل في الاختبار وصفحة العرض) ---------- */

const channel = (hex: string, i: number) => parseInt(hex.replace('#', '').slice(i, i + 2), 16) / 255;

/** النصوع النسبي حسب WCAG 2 */
export const luminance = (hex: string): number => {
  const [r, g, b] = [0, 2, 4].map(i => {
    const c = channel(hex, i);
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** نسبة التباين بين لونين (1 إلى 21) */
export const contrastRatio = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** تحويل سداسي إلى "H S% L%" كما يكتبه index.css */
export const hexToHslTriplet = (hex: string): string => {
  const [r, g, b] = [0, 2, 4].map(i => channel(hex, i));
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  const round1 = (n: number) => Math.round(n * 10) / 10;
  return `${round1(h)} ${round1(s * 100)}% ${round1(l * 100)}%`;
};

/** تحويل "H S% L%" إلى سداسي (للتحقق من تطابق index.css مع هذا الملف) */
export const hslTripletToHex = (triplet: string): string => {
  const [h, s, l] = triplet.replace(/%/g, '').trim().split(/\s+/).map(Number);
  const sat = s / 100;
  const lig = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n: number) => lig - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return (
    '#' +
    [f(0), f(8), f(4)]
      .map(x => Math.round(x * 255).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
};
