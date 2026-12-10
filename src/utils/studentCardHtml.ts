/**
 * بطاقة الطالب المطبوعة (A5) على طراز كراسات "مفاتيح السور".
 * المستوى الأول (الأشبال 1): ورق كريمي، رأس أصفر، ذيل أخضر، وإطار فيروزي.
 * المستوى الثاني (الأشبال 2): ورق أزرق فاتح، رأس أزرق رمادي، ذيل أخضر باهت، وإطار ذهبي.
 * الدالة تُخرج HTML ثابت المقاس (559 × 794 بكسل = A5) يُصوَّر بـ html2canvas ثم يوضع في PDF.
 */

import { gradeOf } from '@/lib/grades';

export type CardLevel = 'level1' | 'level2';

export interface CardRecitation {
  category: string; // حفظ، تلاوة، مراجعة...
  text: string; // سورة الناس، صفحة 580 إلى 581...
  mark?: string | null; // ممتاز، جيد جدًا...
}

export interface CardCriterion {
  label: string;
  earned: boolean;
}

export interface StudentCardData {
  studentName: string;
  className: string;
  dateLine: string;
  recitations: CardRecitation[];
  homework: string;
  criteria: CardCriterion[];
  todayPoints: number | null; // null: لا نعرف نقاط اليوم وحدها
  totalPoints: number;
}

export const CARD_WIDTH = 559;
export const CARD_HEIGHT = 794;

/** عرض A5 بالبوصة (148 مم) */
const A5_WIDTH_INCH = 148 / 25.4;
/** دقة الطباعة المطلوبة (موجز م7): 300 نقطة في البوصة. كانت الصورة نحو 190 (scale 2) */
export const CARD_PRINT_DPI = 300;
/** مضاعف html2canvas حتى تبلغ صورة البطاقة 300 نقطة في البوصة على ورقة A5 */
export const CARD_PRINT_SCALE = Math.ceil(((CARD_PRINT_DPI * A5_WIDTH_INCH) / CARD_WIDTH) * 100) / 100;
/** الدقة الفعلية لصورة عرضها widthPx على ورقة A5 */
export const cardDpi = (widthPx: number) => Math.round(widthPx / A5_WIDTH_INCH);
export const CARD_FONT_FAMILY = 'Noto Naskh Arabic';
/** رمز شعار المؤسسة بلا الاسم (public/media/logo-mark.png)، خلفيته شفافة. أرسله المعلم بنفسه. */
export const CARD_LOGO_PATH = '/media/logo-mark.png';
const LOGO_RATIO = 421 / 295; // عرض الصورة ÷ ارتفاعها
const logoUrl = () => (typeof window !== 'undefined' ? window.location.origin : '') + CARD_LOGO_PATH;

const CARD_FONT_URL =
  'https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;500;600;700&display=swap';

/** يحمّل خط الكراسات (نسخ) مرة واحدة قبل التصوير. إن لم يتوفر الإنترنت يُستعمل خط بديل. */
export const ensureCardFont = async () => {
  if (typeof document === 'undefined') return;
  if (!document.querySelector('link[data-card-font]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = CARD_FONT_URL;
    link.setAttribute('data-card-font', '1');
    document.head.appendChild(link);
  }
  // تحميل الشعار قبل التصوير حتى يظهر في البطاقة
  const logo = new Promise<void>((resolve) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = logoUrl();
    setTimeout(resolve, 3000);
  });
  const fonts = document.fonts;
  if (!fonts?.load) {
    await logo;
    return;
  }
  try {
    await Promise.race([
      Promise.all([
        fonts.load(`700 20px "${CARD_FONT_FAMILY}"`, 'بطاقة'),
        fonts.load(`400 20px "${CARD_FONT_FAMILY}"`, 'بطاقة'),
        logo,
      ]),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);
  } catch {
    /* خط بديل */
  }
};

const esc = (s: string) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const toArabicDigits = (n: number | string) =>
  String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);

/** رقم النقاط بالأرقام العربية، والسالب بعلامة ناقص واضحة قبله (مثل −٣) */
const formatPoints = (n: number) => (n < 0 ? '−' : '') + toArabicDigits(Math.abs(Math.round(n)));

export const CARD_MAX_DENSITY = 3;
/** كثافة "رحبة" للبطاقة القليلة المحتوى (تسميع واحد أو لا شيء) */
export const CARD_MIN_DENSITY = -1;
/** البطاقة قليلة المحتوى: تُجرَّب بالكثافة الرحبة أولاً */
export const isSparseCard = (data: StudentCardData) => data.recitations.length <= 1;


const PALETTES = {
  level1: {
    page: '#FFFAEE',
    top: '#FCEFC8',
    topRadius: '0 0 50% 50% / 0 0 64px 64px',
    bottom: '#E2EDD5',
    bottomRadius: '50% 50% 0 0 / 56px 56px 0 0',
    title: '#7A5C17',
    sub: '#9C7A2E',
    frame: '#7CC1D2',
    pillBg: '#7CC1D2',
    pillFg: '#FFFFFF',
    pillBorder: '#7CC1D2',
    ink: '#1F3137',
    boxBorder: '#F0E3BE',
    dash: '#E2CF98',
    tag: '#B9735F',
    badge: '#B08A3E',
    star: '#E5B13D',
    footer: '#3A4A3F',
  },
  level2: {
    page: '#F4F8FC',
    top: '#E2ECF6',
    topRadius: '0 0 170px 0',
    bottom: '#E3EEDF',
    bottomRadius: '200px 0 0 0',
    title: '#2F5F8C',
    sub: '#A57A2C',
    frame: '#D6B66A',
    pillBg: '#FFFFFF',
    pillFg: '#2A3B4C',
    pillBorder: '#D6B66A',
    ink: '#22303C',
    boxBorder: '#E1E8EF',
    dash: '#C5D3E0',
    tag: '#5B88B2',
    badge: '#4E7BA6',
    star: '#D6B66A',
    footer: '#3A4A44',
  },
} as const;

/** مكان الشعار: صغير في الزاوية اليمنى العليا، أو في وسط الذيل الأخضر */
/** ارتفاع الذيل الأخضر الزخرفي أسفل البطاقة */
const FOOTER_H = 64;
export type LogoPlacement = 'header' | 'footer';
export const DEFAULT_LOGO_PLACEMENT: LogoPlacement = 'header';

/** رمز الشعار بارتفاع معيّن. اسم المؤسسة يُكتب بجانبه أو تحته نصاً بخط البطاقة حتى يُقرأ بوضوح. */
const logoImg = (height: number) =>
  `<img src="${logoUrl()}" alt="" style="display:inline-block;vertical-align:middle;width:${(height * LOGO_RATIO).toFixed(1)}px;height:${height}px;" />`;

export const buildStudentCardHtml = (
  data: StudentCardData,
  level: CardLevel,
  logo: LogoPlacement = DEFAULT_LOGO_PLACEMENT,
  density = 0,
): string => {
  const p = PALETTES[level];
  // كثافة البطاقة: 0 عادية، وكلما زاد المحتوى (تسميع كثير أو واجب طويل) صغرت المسافات والخطوط قليلاً
  // حتى تبقى البطاقة صفحة واحدة لا يدخل محتواها في الذيل. تختارها fitStudentCardHtml تلقائياً.
  // -1 بطاقة "رحبة": لطالب سمّع قليلاً أو لم يسمّع، خطوط ومسافات أكبر بدل فراغات واسعة بين الأقسام
  const D = Math.max(CARD_MIN_DENSITY, Math.min(CARD_MAX_DENSITY, density));
  const pick = <T,>(...v: T[]) => v[D + 1];
  const F = `'${CARD_FONT_FAMILY}', 'IBM Plex Sans Arabic', 'Amiri', serif`;

  // طالب حضر ولم يسمّع: سطر حضور بصيغة المتكلم، وعنوان يناسبه، وواجب مراجعة لا "ما حفظتُه اليوم"
  const recited = data.recitations.length > 0;
  const recs = recited
    ? data.recitations
    : [{ category: 'حضور', text: 'حضرتُ الحلقة وشاركتُ في مدارسة القرآن', mark: null }];
  const defaultHomework = recited ? 'مراجعة ما حفظتُه اليوم وتثبيته.' : 'مراجعة آخر ما حفظتُه وتثبيته.';
  // كلما زادت الأسطر صغُر الخط قليلاً حتى تبقى البطاقة صفحة واحدة
  const recFont = pick(19, 16.5, 15, 14, 13);
  const rowPad = pick(9, 5, 3, 2, 1);

  const recRows = recs
    .map((r) => {
      const mc = gradeOf(r.mark)?.print; // ألوان التقديرات من مصدر واحد: src/lib/grades.ts
      const mark = r.mark
        ? `<span data-mark style="flex:none;background:${mc?.bg || '#EEF1F4'};color:${mc?.fg || p.ink};border-radius:10px;padding:0 12px;font-size:14px;font-weight:700;line-height:28px;">${esc(r.mark)}</span>`
        : '';
      return `
        <div style="display:flex;align-items:center;gap:10px;padding:${rowPad}px 0;border-bottom:1px dashed ${p.boxBorder};">
          <span style="flex:none;border:1.5px solid #C9A34E;color:#9A6B1F;border-radius:10px;padding:0 9px;font-size:13.5px;font-weight:700;line-height:26px;">${esc(r.category)}</span>
          <span style="flex:1;font-size:${recFont}px;font-weight:600;color:${p.ink};line-height:1.7;">${toArabicDigits(esc(r.text))}</span>
          ${mark}
        </div>`;
    })
    .join('');

  const criteria = data.criteria
    .map(
      (c) => `
      <div style="flex:1;text-align:center;background:${c.earned ? '#FFFFFF' : 'transparent'};border:1.5px ${c.earned ? 'solid' : 'dashed'} ${c.earned ? p.star : p.boxBorder};border-radius:14px;padding:4px 4px 5px;">
        <div style="font-size:${pick(26, 22, 20, 18, 16)}px;line-height:${pick(32, 28, 24, 22, 20)}px;color:${c.earned ? p.star : '#C8CED6'};">${c.earned ? '★' : '☆'}</div>
        <div style="font-size:12.5px;font-weight:700;color:${c.earned ? p.ink : '#8A94A0'};line-height:1.5;">${esc(c.label)}</div>
      </div>`,
    )
    .join('');

  const pointsBadge = `
      <div style="flex:none;width:112px;text-align:center;background:${p.badge};color:#fff;border-radius:16px;padding:6px 4px 8px;">
        <div style="font-size:12.5px;font-weight:600;line-height:1.5;opacity:.9;">${data.todayPoints !== null ? 'نقاط اليوم' : 'مجموع النقاط'}</div>
        <div style="font-size:${pick(38, 32, 28, 26, 24)}px;font-weight:700;line-height:1.25;direction:ltr;">${formatPoints(data.todayPoints ?? data.totalPoints)}</div>
        ${data.todayPoints !== null ? `<div style="font-size:11.5px;line-height:1.5;opacity:.9;">المجموع: <span style="direction:ltr;unicode-bidi:isolate;">${formatPoints(data.totalPoints)}</span></div>` : ''}
      </div>`;

  const label = (text: string) =>
    `<div style="display:inline-block;background:${p.tag};color:#fff;font-size:15px;font-weight:700;padding:0 14px;border-radius:10px;line-height:${pick(33, 30, 27, 25, 23)}px;margin-bottom:${pick(10, 8, 6, 4, 3)}px;">${text}</div>`;

  return `
  <div style="width:${CARD_WIDTH}px;height:${CARD_HEIGHT}px;box-sizing:border-box;position:relative;overflow:hidden;background:${p.page};direction:rtl;text-align:right;font-family:${F};color:${p.ink};">
    <div style="position:absolute;top:0;left:0;right:0;height:170px;background:${p.top};border-radius:${p.topRadius};"></div>
    <div style="position:absolute;bottom:0;left:0;right:0;height:${FOOTER_H}px;background:${p.bottom};border-radius:${p.bottomRadius};"></div>

    <div style="position:relative;display:flex;flex-direction:column;height:100%;box-sizing:border-box;padding:22px 34px 0;">

      ${logo === 'header' ? `<div style="position:absolute;top:16px;right:20px;">${logoImg(46)}</div>` : ''}
      <div style="text-align:center;">
        <div style="font-size:32px;font-weight:700;color:${p.title};line-height:1.55;">بِطاقَةُ الحَلْقَة</div>
        <div style="font-size:14px;font-weight:600;color:${p.sub};line-height:1.6;">${esc(data.dateLine)}</div>
      </div>

      <div style="margin-top:14px;background:#FFFFFF;border:2.2px solid ${p.frame};border-radius:34px;padding:${pick('18px 18px 22px', '12px 18px 16px', '8px 18px 12px', '6px 18px 10px', '4px 18px 8px')};text-align:center;box-shadow:0 8px 0 rgba(0,0,0,.08);">
        <div style="font-size:15px;color:#7C8794;line-height:1.6;">اسمُ الطالب</div>
        <div style="font-size:${pick(33, 30, 27, 25, 23)}px;font-weight:700;color:${p.ink};line-height:1.5;">${esc(data.studentName)}</div>
        <div style="display:inline-block;margin-top:4px;background:${p.pillBg};color:${p.pillFg};border:2px solid ${p.pillBorder};border-radius:40px;padding:0 22px;font-size:16px;font-weight:700;line-height:32px;">${toArabicDigits(esc(data.className))}</div>
      </div>

      <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:${pick(16, 10, 8, 6, 5)}px;padding:${pick(18, 14, 10, 8, 6)}px 0 ${FOOTER_H + 8}px;">

        <div data-card-block style="background:#FFFFFF;border:1.5px solid ${p.boxBorder};border-radius:18px;padding:${pick('16px 18px 12px', '12px 16px 8px', '9px 16px 6px', '7px 14px 5px', '6px 14px 4px')};">
          ${label(recited ? 'ماذا سمّعتُ اليوم؟' : 'حلقتي اليوم')}
          ${recRows}
        </div>

        <div data-card-block style="background:#FFFFFF;border:1.8px dashed ${p.dash};border-radius:18px;padding:${pick('16px 18px 16px', '12px 16px 12px', '9px 16px 9px', '7px 14px 7px', '6px 14px 6px')};">
          ${label('واجبي للحلقة القادمة')}
          <div style="font-size:${pick(19.5, 17, 15.5, 14.5, 13.5)}px;font-weight:600;line-height:${pick(1.95, 1.85, 1.7, 1.6, 1.5)};color:${p.ink};">${toArabicDigits(esc(data.homework.trim() || defaultHomework)).replace(/\n+/g, '<br>')}</div>
          <div style="display:flex;align-items:center;gap:8px;margin-top:6px;font-size:14px;color:#5B6672;line-height:1.6;">
            <span style="display:inline-block;width:20px;height:20px;border:2px solid #9A6B1F;border-radius:5px;flex:none;"></span>
            <span>أنجزتُ الواجب</span>
          </div>
        </div>

        <div data-card-block data-card-last style="display:flex;align-items:stretch;gap:10px;">
          <div style="flex:1;display:flex;gap:7px;">${criteria}</div>
          ${pointsBadge}
        </div>
      </div>
    </div>

    ${
      logo === 'footer'
        ? `<div style="position:absolute;bottom:0;left:0;right:0;height:${FOOTER_H}px;display:flex;align-items:center;justify-content:center;gap:8px;padding-top:10px;box-sizing:border-box;">
      ${logoImg(40)}
    </div>`
        : ''
    }
  </div>`;
};

/**
 * html2canvas يحسب موضع السطر (خط القاعدة) بصورة صغيرة يضعها في الصفحة،
 * لكن Tailwind يجعل كل الصور display:block فيخطئ الحساب وتنزل الكتابة عن مكانها
 * (لهذا كانت البطاقات القديمة تحتاج إزاحات يدوية translateY).
 * هذه الدالة تعيد الصور لوضعها الطبيعي لحظة التصوير فقط.
 */
export const withTextBaselineFix = async <T,>(render: () => Promise<T>): Promise<T> => {
  const style = document.createElement('style');
  style.textContent = 'img{display:inline-block !important;vertical-align:baseline !important}';
  document.head.appendChild(style);
  try {
    return await render();
  } finally {
    style.remove();
  }
};

/**
 * يبني البطاقة ويختار أقل كثافة يتسع فيها المحتوى فوق الذيل (يقيس في الصفحة نفسها).
 * إن لم يتسع حتى في أعلى كثافة تُستعمل أعلى كثافة.
 */
export const fitStudentCardHtml = (
  data: StudentCardData,
  level: CardLevel,
  logo: LogoPlacement = DEFAULT_LOGO_PLACEMENT,
): string => {
  if (typeof document === 'undefined') return buildStudentCardHtml(data, level, logo, 0);
  const probe = document.createElement('div');
  probe.style.cssText = `position:fixed;left:-10000px;top:0;width:${CARD_WIDTH}px;height:${CARD_HEIGHT}px;visibility:hidden;`;
  document.body.appendChild(probe);
  try {
    for (let d = isSparseCard(data) ? CARD_MIN_DENSITY : 0; d <= CARD_MAX_DENSITY; d++) {
      const html = buildStudentCardHtml(data, level, logo, d);
      probe.innerHTML = html;
      const card = probe.firstElementChild as HTMLElement | null;
      const last = probe.querySelector('[data-card-last]') as HTMLElement | null;
      if (!card || !last) return html;
      const limit = card.getBoundingClientRect().bottom - FOOTER_H - 4; // فوق الذيل الأخضر
      if (last.getBoundingClientRect().bottom <= limit) return html;
    }
    return buildStudentCardHtml(data, level, logo, CARD_MAX_DENSITY);
  } finally {
    probe.remove();
  }
};
