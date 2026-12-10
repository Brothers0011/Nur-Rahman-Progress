/**
 * نصوص التسميع: وصفه، ونص سبب نقاطه، والمقرر التالي المقترح. وحدة نقية.
 *
 * ربط النقاط بالتسميع: لا يوجد في قاعدة البيانات عمود يربط النقاط بالتسميع (مقترح في م5)،
 * فالرابط هو نص السبب في student_points.reason.
 *   - الصيغة الجديدة (من 2026-12): "حفظ: سورة الفلق | الأشبال 1 06/12/2026"، أي buildReason ثم وسم الدرس.
 *     الوسم يجعل حذف تسميع اليوم لا يمس نقاط تسميع مماثل في أسبوع سابق.
 *   - الصيغة القديمة: buildReason وحده بلا وسم. تبقى مقروءة، وحذفها محصور في سطر واحد من يوم التسميع نفسه.
 */
import { SURAH_NAMES, TOTAL_PAGES, getSurah } from './quran.ts';

export type RecitationCategory = 'memorization' | 'tilawa' | 'revision' | 'reading' | 'test' | 'preparation';
export type RecitationType = 'sorah' | 'verses' | 'pages' | 'juz';

/** الحقول التي تحتاجها هذه الدوال من سجل التسميع (أسماء أعمدة جدول recitations كما هي) */
export interface RecitationLike {
  id?: string | number;
  recitations_category?: string | null;
  recitation_type?: string | null;
  surah_name?: string | null;
  surah_name_end?: string | null;
  verses_quantity?: (number | null)[] | null;
  pages_quanity?: (number | null)[] | null;
  recitation_mark?: string | null;
  subject_category?: string | null;
  created_at?: string | null;
  lesson_id?: number | string | null;
  student_number?: number | null;
  notes?: string | null;
  /** النموذج القديم يمرر البداية والنهاية هكذا قبل الحفظ */
  q_start?: number | string | null;
  q_end?: number | string | null;
}

export const RECITATION_CATEGORY_LABELS: Record<string, string> = {
  memorization: 'حفظ',
  revision: 'مراجعة',
  test: 'اختبار',
  tilawa: 'تلاوة',
  preparation: 'تحضير',
  reading: 'قراءة',
};

export const getCategoryLabel = (cat: string | null | undefined) =>
  (cat && RECITATION_CATEGORY_LABELS[cat]) || cat || '';

const nums = (arr: unknown): number[] =>
  (Array.isArray(arr) ? arr : []).filter((n): n is number => typeof n === 'number' && n > 0);

/**
 * النص الأساسي لسبب نقاط التسميع، مثل "حفظ: سورة الفلق" أو "تلاوة: صفحة 2 - 3".
 * لا تغيّر صيغته: النقاط القديمة وبطاقة الطالب تطابقه حرفياً.
 */
export const buildReason = (rec: RecitationLike) => {
  let detailText = '';
  if (rec.recitation_type === 'sorah') {
    detailText = `سورة ${rec.surah_name || (rec.verses_quantity?.[0] || '')}${rec.surah_name_end ? ' - ' + rec.surah_name_end : ''}`;
  } else if (rec.recitation_type === 'pages') {
    const q = rec.pages_quanity || [rec.q_start, rec.q_end];
    detailText = `صفحة ${q[0]}${q[1] ? ' - ' + q[1] : ''}`;
  } else if (rec.recitation_type === 'juz') {
    const q = rec.verses_quantity || [rec.q_start, rec.q_end];
    detailText = `جزء ${q[0]}${q[1] ? ' - ' + q[1] : ''}`;
  } else {
    const q = rec.verses_quantity || [rec.q_start, rec.q_end];
    detailText = `الآية ${q[0]}${q[1] ? ' - ' + q[1] : ''}`;
  }
  return `${getCategoryLabel(rec.recitations_category)}: ${detailText}`;
};

/* ------------------------------------------------------------------ */
/*  وسم الدرس                                                          */
/* ------------------------------------------------------------------ */

export interface LessonLike {
  id?: number | string | null;
  class_name?: string | null;
  lesson_date?: string | null;
}

/**
 * وسم الدرس الذي يُختم به سبب النقاط، مثل "| الأشبال 1 06/12/2026".
 * هو نفسه الذي تستعمله نقاط الحضور والسلوك والتفسير وبطاقة الطالب منذ البداية.
 */
export const lessonTag = (lesson: LessonLike | null | undefined) => {
  const dateText = lesson?.lesson_date
    ? new Date(lesson.lesson_date).toLocaleDateString('en-GB')
    : `#${lesson?.id ?? ''}`;
  return `| ${lesson?.class_name || ''} ${dateText}`;
};

/** سبب نقاط التسميع بالصيغة الجديدة: النص الأساسي ثم وسم الدرس */
export const recitationPointsReason = (rec: RecitationLike, lesson: LessonLike | null | undefined) =>
  `${buildReason(rec)} ${lessonTag(lesson)}`;

const CATEGORY_PREFIX = new RegExp(`^(${Object.values(RECITATION_CATEGORY_LABELS).join('|')}): `);

/** هل هذا السبب لنقاط تسميع (بالصيغة الجديدة أو القديمة)، لا لمعيار ولا لتعديل يدوي؟ */
export const isRecitationPointsReason = (reason: string | null | undefined) => CATEGORY_PREFIX.test(reason || '');

/** يحذف وسم الدرس من آخر السبب ليبقى نصاً مفهوماً */
export const stripLessonTag = (reason: string | null | undefined) => (reason || '').split('|')[0].trim();

/* ------------------------------------------------------------------ */
/*  الوصف والمقرر التالي                                               */
/* ------------------------------------------------------------------ */

/** وصف مقروء لسجل تسميع، مثل: "سورة النبأ" أو "سورة البقرة آية 5 - 10" */
export const describeRecitation = (rec: RecitationLike | null | undefined) => {
  if (!rec) return '';
  if (rec.recitation_type === 'sorah') {
    return `سورة ${rec.surah_name || ''}${rec.surah_name_end ? ' إلى ' + rec.surah_name_end : ''}`;
  }
  if (rec.recitation_type === 'pages') {
    const q = rec.pages_quanity || [];
    return `صفحة ${q[0] ?? ''}${q[1] ? ' إلى ' + q[1] : ''}`;
  }
  if (rec.recitation_type === 'juz') {
    const q = rec.verses_quantity || [];
    return `جزء ${q[0] ?? ''}${q[1] ? ' إلى ' + q[1] : ''}`;
  }
  const q = rec.verses_quantity || [];
  return `${rec.surah_name ? 'سورة ' + rec.surah_name + ' ' : ''}آية ${q[0] ?? ''}${q[1] ? ' - ' + q[1] : ''}`;
};

export interface SuggestedStart {
  recitation_type: 'sorah' | 'verses' | 'pages' | 'juz';
  surah_name: string;
  q_start: string;
}

/**
 * يقترح من أين يبدأ الطالب في المرة القادمة بناءً على آخر تسميع له (والذي قبله لمعرفة الاتجاه).
 * - آيات: نفس السورة، الآية التالية (وإن انتهت السورة: السورة التالية في نفس اتجاه الطالب)
 * - صفحات: الصفحة التالية
 * - سور: السورة التالية في نفس اتجاه الطالب (تصاعدي، أو تنازلي كما في جزء عمّ)
 */
export const suggestNextStart = (last: RecitationLike | null | undefined, previous?: RecitationLike | null): SuggestedStart | null => {
  if (!last) return null;
  const type = last.recitation_type;

  const surahNumberOf = (r: RecitationLike | null | undefined) => getSurah(r?.surah_name_end || r?.surah_name || '')?.number;
  const lastNum = surahNumberOf(last);
  const prevNum = previous ? surahNumberOf(previous) : undefined;
  let descending = false;
  if (lastNum && prevNum && lastNum !== prevNum) descending = lastNum < prevNum;
  else if (last.recitation_type === 'sorah' && last.surah_name && last.surah_name_end) {
    const a = getSurah(last.surah_name)?.number;
    const b = getSurah(last.surah_name_end)?.number;
    if (a && b) descending = b < a;
  } else if (lastNum && lastNum >= 78) {
    // جزء عمّ يُحفظ غالباً من الناس صعوداً
    descending = true;
  }
  const neighbour = (num: number) => SURAH_NAMES[(descending ? num - 1 : num + 1) - 1] || '';

  if (type === 'pages') {
    const pages = nums(last.pages_quanity);
    if (!pages.length) return null;
    const next = Math.max(...pages) + 1;
    if (next > TOTAL_PAGES) return null;
    return { recitation_type: 'pages', surah_name: '', q_start: String(next) };
  }

  if (type === 'verses') {
    const surah = getSurah(last.surah_name || '');
    const ayahs = nums(last.verses_quantity);
    if (!surah || !ayahs.length) return null;
    const lastAyah = Math.max(...ayahs);
    if (lastAyah < surah.ayahs) {
      return { recitation_type: 'verses', surah_name: surah.name, q_start: String(lastAyah + 1) };
    }
    const nextName = neighbour(surah.number);
    return nextName ? { recitation_type: 'verses', surah_name: nextName, q_start: '1' } : null;
  }

  if (type === 'sorah') {
    if (!lastNum) return null;
    const nextName = neighbour(lastNum);
    return nextName ? { recitation_type: 'sorah', surah_name: nextName, q_start: '' } : null;
  }

  return null;
};

/** المقرر التالي كنص قصير لولي الأمر، مثل "سورة الفلق" أو "سورة البقرة من آية 6" أو "صفحة 12" */
export const describeSuggestion = (s: SuggestedStart | null) => {
  if (!s) return '';
  if (s.recitation_type === 'pages') return `صفحة ${s.q_start}`;
  if (s.recitation_type === 'verses') return `سورة ${s.surah_name}${s.q_start && s.q_start !== '1' ? ` من آية ${s.q_start}` : ''}`;
  if (s.recitation_type === 'sorah') return `سورة ${s.surah_name}`;
  return '';
};

/* ------------------------------------------------------------------ */
/*  أي سطر نقاط يخص هذا التسميع؟                                       */
/* ------------------------------------------------------------------ */

export interface PointsRowLike {
  id: string | number;
  reason?: string | null;
  created_at?: string | null;
}

const time = (s?: string | null) => (s ? Date.parse(s) : NaN);
/** فرق الساعة المقبول بين حفظ التسميع وحفظ نقاطه */
const CLOCK_SKEW_MS = 2000;

/**
 * يختار من سطور النقاط (التي لها سبب هذا التسميع) السطر الذي يخصه هو، لا تسميعاً آخر بالنص نفسه.
 * النقاط تُحفظ بعد التسميع مباشرة، فالسطر يخص آخر تسميع (من التسميعات المتشابهة) حُفظ قبله.
 * مثال: "إعادة" للفلق بلا نقاط، ثم الفلق "ممتاز" بـ5 نقاط في الدرس نفسه: حذف "إعادة" لا يحذف الخمس.
 *
 * @param rec التسميع المطلوب.
 * @param similar كل التسميعات التي لها النص نفسه (ومنها rec).
 * @param rows سطور النقاط المرشحة.
 */
export const pickPointsRowFor = <T extends PointsRowLike>(
  rec: RecitationLike,
  similar: RecitationLike[],
  rows: T[],
): T | null => {
  if (!rows.length) return null;
  const owners = [rec, ...similar.filter(s => s !== rec && (s.id == null || s.id !== rec.id))]
    .filter(r => !Number.isNaN(time(r.created_at)))
    .sort((a, b) => time(a.created_at) - time(b.created_at));
  if (Number.isNaN(time(rec.created_at))) {
    // بلا وقت لا نستطيع التمييز: نقبل فقط إن لم يوجد تسميع مشابه آخر
    return owners.length === 0 && rows.length === 1 ? rows[0] : null;
  }
  const ownerOf = (row: T) => {
    const t = time(row.created_at);
    if (Number.isNaN(t)) return null;
    let owner: RecitationLike | null = null;
    for (const o of owners) if (time(o.created_at) <= t + CLOCK_SKEW_MS) owner = o;
    return owner;
  };
  return rows.find(row => ownerOf(row) === rec) || null;
};
