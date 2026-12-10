/* eslint-disable @typescript-eslint/no-explicit-any -- صفوف القاعدة بلا مخطط ثابت بعد (م5) */
/**
 * نموذج شاشة الحلقة: أنواع الصف والخانة، والدوال الصافية التي تملأ الخانات وتحوّلها إلى صف تسميع.
 * لا React هنا ولا قاعدة بيانات، فتُختبر وحدها (tests/unit/teacher-session/model.test.ts).
 */
import { MARK_KEYS, MARK_TEXT, DEFAULT_MARK_POINTS } from '@/domain/marks';
import { describeRecitation, suggestNextStart, type RecitationLike } from '@/domain/recitation';
import { BAQARA_FIRST_PAGE, RASHIDI_PAGES, type ExamKind, type ExamTrack, type Project } from '@/domain/tracks';
import { ayahIndex, getSurah, juzAyahRange, juzOfPage, SURAH_NAMES, TOTAL_JUZ } from '@/domain/quran';

/** التقدير كما يُحفظ في القاعدة ("ممتاز"، "جيد جدًا"...) */
export type Mark = string;
export const MARKS: Mark[] = MARK_KEYS.map(k => MARK_TEXT[k]);
export const DEFAULT_POINTS: Record<Mark, number> = Object.fromEntries(
  MARK_KEYS.map(k => [MARK_TEXT[k], DEFAULT_MARK_POINTS[k]]),
) as Record<Mark, number>;

export type Category = 'memorization' | 'tilawa' | 'revision' | 'reading' | 'test';
export type RecType = 'sorah' | 'verses' | 'pages';
export type Attendance = 'present' | 'absent' | 'excused' | null;

/** خانات مشروع الماهر التي يمكن إظهارها أو إخفاؤها للحلقة كلها */
export const ENTRY_CATEGORIES: Category[] = ['memorization', 'tilawa', 'revision'];
export const ALL_CATEGORIES: Category[] = ['memorization', 'tilawa', 'revision', 'reading', 'test'];

/** من أين تبدأ الخانة لطالب بلا سجل فيها (يُعرض نصه بالترجمة) */
export type StartHint = 'reading' | 'tilawa' | 'memorization' | null;

export interface Entry {
  category: Category;
  recitation_type: RecType;
  surah_name: string;
  surah_name_end: string;
  q_start: string;
  q_end: string;
  mark: Mark | '';
  points: string;
  /** آخر تسميع في هذه الخانة (نص) */
  hint: string;
  /** بداية مقترحة لطالب جديد في هذه الخانة */
  startHint: StartHint;
  examKind: ExamKind;
  examTrack: ExamTrack;
  /** علامة الاختبار من 100 */
  score: string;
}

/** تسميع محفوظ كما يعود من القاعدة */
export type SavedRec = RecitationLike & { id: string | number; student_number: number };

export interface Row {
  student_number: number;
  uuid: string;
  parent_id: string | null;
  first_name: string;
  fullName: string;
  attendance: Attendance;
  saved: any[];
  entries: Record<Category, Entry>;
  homework: string;
  /** كتب المعلم الواجب بيده، فلا يكتبه الموقع فوقه */
  homeworkTouched: boolean;
  /** تسميع محفوظ يُعدَّل الآن، ونسخة الخانة قبل التعديل لإلغائه */
  editing: { rec: SavedRec; backup: Entry } | null;
  notes: string;
  savedHomework: string;
  /** درجات المعايير في هذا الدرس، بمعرّف المعيار */
  bonus: Partial<Record<string, { id: string; points: number }>>;
  /** مجموع نقاط التسميع في هذا الدرس (لتقرير التسميع الفردي) */
  recPoints: number;
  manual: { id: string; points: number; reason: string }[];
  manualPoints: string;
  manualReason: string;
  project: Project;
  /** ما اختار المعلم تسجيله لطالب الماهر (الحفظ، التلاوة، المراجعة، الاختبار). اقرأ: الرشيدي دائماً */
  sections: Category[];
  /** تسميعات الحفظ والتلاوة كلها (الأحدث أولاً)، لحساب الأجزاء المُتمّة */
  trackHistory: { memorization: any[]; tilawa: any[] };
  tests: any[];
  /** أتم كتاب الرشيدي في هذه الجلسة */
  finishedIqra: boolean;
}

export const emptyEntry = (category: Category): Entry => ({
  category,
  recitation_type: 'sorah',
  surah_name: '',
  surah_name_end: '',
  q_start: '',
  q_end: '',
  mark: '',
  points: '',
  hint: '',
  startHint: null,
  examKind: 'juz',
  examTrack: 'memorization',
  score: '',
});

/** بداية مقترحة لطالب ليس له سجل في هذه الخانة */
const defaultStart = (cat: Category): Partial<Entry> => {
  if (cat === 'reading') return { recitation_type: 'pages', q_start: '1', startHint: 'reading' };
  if (cat === 'tilawa') return { recitation_type: 'pages', q_start: String(BAQARA_FIRST_PAGE), startHint: 'tilawa' };
  if (cat === 'memorization') return { recitation_type: 'sorah', surah_name: 'الناس', startHint: 'memorization' };
  if (cat === 'test') return { recitation_type: 'pages' };
  return {};
};

/** يملأ الخانة بما يلي آخر تسميع، أو ببداية مقترحة إن لم يوجد */
export const prefillEntry = (cat: Category, last: any, prev?: any): Entry => {
  const entry = { ...emptyEntry(cat), ...defaultStart(cat) };
  if (cat === 'test' || !last) return entry;
  entry.hint = describeRecitation(last);
  entry.startHint = null;
  entry.surah_name = '';
  entry.q_start = '';
  const next = suggestNextStart(last, prev);
  if (next && !(cat === 'reading' && parseInt(next.q_start) > RASHIDI_PAGES)) {
    entry.recitation_type = next.recitation_type === 'juz' ? 'pages' : next.recitation_type;
    entry.surah_name = next.surah_name;
    entry.q_start = next.q_start;
  } else if (last.recitation_type && last.recitation_type !== 'juz') {
    entry.recitation_type = last.recitation_type;
  }
  if (cat === 'reading') entry.recitation_type = 'pages';
  return entry;
};

export const isEntryFilled = (e: Entry) => (e.recitation_type === 'sorah' ? !!e.surah_name : !!e.q_start);

/**
 * الخانات تُعبأ مسبقاً بالمقرر المتوقع، لذلك لا تُحفظ الخانة إلا إذا اختار المعلم تقديراً لها.
 * هكذا لا يُسجَّل "تلاوة" لطالب سمّع الحفظ فقط.
 */
export const isEntryReady = (e: Entry) =>
  e.category === 'test' ? !!e.q_start && e.score !== '' : isEntryFilled(e) && e.mark !== '';

/** هل بدأ المعلم تعبئة الخانة (اختار تقديراً أو كتب علامة)؟ */
export const isEntryTouched = (e: Entry) => (e.category === 'test' ? e.score !== '' : e.mark !== '');

/** الخانة كما تُحفظ في جدول التسميع */
export const entryToRecord = (e: Entry) => {
  const qStart = e.q_start ? parseInt(e.q_start) : 0;
  const qEnd = e.q_end ? parseInt(e.q_end) : null;
  if (e.category === 'test') {
    // الاختبار يُحفظ بالأجزاء: [الجزء] أو [من، إلى] لاختبار المستوى
    return {
      recitations_category: 'test',
      recitation_type: 'juz',
      verses_quantity: qEnd !== null && qEnd !== qStart ? [qStart, qEnd] : [qStart],
      pages_quanity: null,
      surah_name: null,
      surah_name_end: null,
    };
  }
  const arr = e.recitation_type === 'sorah' ? null : qEnd !== null ? [qStart, qEnd] : [qStart];
  return {
    recitations_category: e.category,
    recitation_type: e.recitation_type,
    verses_quantity: e.recitation_type === 'verses' ? arr : null,
    pages_quanity: e.recitation_type === 'pages' ? arr : null,
    surah_name: e.recitation_type === 'pages' ? null : e.surah_name || null,
    surah_name_end: e.recitation_type === 'sorah' ? e.surah_name_end || null : null,
  };
};

export const describeEntry = (e: Entry) => describeRecitation(entryToRecord(e) as RecitationLike);

/** اسم الخانة كما يُكتب في نص الواجب المحفوظ (عربي: الواجب يُحفظ نصاً للأهل) */
export const HOMEWORK_LABEL: Record<Category, string> = {
  memorization: 'الحفظ',
  tilawa: 'التلاوة',
  revision: 'المراجعة',
  reading: 'الرشيدي',
  test: 'اختبار',
};

/** أرقام عربية-هندية إلى لاتينية */
const latinDigits = (t: string) => t.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
const HW_CATEGORY: Record<string, Category> = { الحفظ: 'memorization', التلاوة: 'tilawa', المراجعة: 'revision', الرشيدي: 'reading' };
const SURAHS_LONGEST_FIRST = [...SURAH_NAMES].sort((a, b) => b.length - a.length);

/**
 * يقرأ واجب الدرس الماضي ("الحفظ: سورة الشرح"، "التلاوة: من صفحة 21"، "الحفظ: سورة النبأ من آية 12"،
 * "إعادة الحفظ: سورة الضحى") ويحوّله إلى بداية كل خانة، فيُفتح سجل الطالب على ما كان واجبه (طلب المعلم، 2026-12-10).
 * السطر الذي لا يُفهم يُترك، فتبقى الخانة على ما يلي آخر تسميع.
 */
export const homeworkStarts = (text: string): Partial<Record<Category, Partial<Entry>>> => {
  const out: Partial<Record<Category, Partial<Entry>>> = {};
  latinDigits(text || '')
    .split('\n')
    .forEach(line => {
      const m = line.trim().match(/^(?:إعادة\s+)?(الحفظ|التلاوة|المراجعة|الرشيدي)\s*:\s*(.+)$/);
      if (!m) return;
      const cat = HW_CATEGORY[m[1]];
      const rest = m[2];
      const page = rest.match(/صفحة\s*(\d+)/);
      const surah = rest.includes('سورة') ? SURAHS_LONGEST_FIRST.find(n => rest.includes(`سورة ${n}`)) : undefined;
      const ayah = rest.match(/آية\s*(\d+)/);
      if (cat === 'reading' || (page && !surah)) {
        if (page) out[cat] = { recitation_type: 'pages', q_start: page[1], surah_name: '' };
      } else if (surah && ayah) {
        out[cat] = { recitation_type: 'verses', surah_name: surah, q_start: ayah[1] };
      } else if (surah) {
        out[cat] = { recitation_type: 'sorah', surah_name: surah, q_start: '' };
      }
    });
  return out;
};

/** الجزء الذي وصل إليه الطالب من آخر تسميع له (لتعبئة خانة الاختبار مسبقاً) */
export const juzOfRecord = (rec: any): number | null => {
  if (!rec) return null;
  if (rec.recitation_type === 'pages') {
    const p = (rec.pages_quanity || [])[0];
    return p ? juzOfPage(Number(p)) : null;
  }
  const surah = getSurah(rec.surah_name);
  if (!surah) return null;
  const ayah = rec.recitation_type === 'verses' ? Number((rec.verses_quantity || [])[0]) || 1 : 1;
  const idx = ayahIndex(surah.number, ayah);
  for (let j = 1; j <= TOTAL_JUZ; j++) {
    const [a, b] = juzAyahRange(j);
    if (idx >= a && idx <= b) return j;
  }
  return null;
};

/**
 * الواجب المقترح من الخانات التي اختير لها تقدير: المقرر التالي، أو إعادة ما قُدِّر "إعادة".
 * النص عربي لأنه يُحفظ في الواجب ويقرؤه الأهل كما هو.
 */
export const suggestHomework = (entries: Entry[]): string => {
  const parts: string[] = [];
  entries
    .filter(e => e.category !== 'test')
    .forEach(e => {
      if (!isEntryReady(e)) return;
      if (e.mark === MARK_TEXT.retry) {
        parts.push(`إعادة ${HOMEWORK_LABEL[e.category]}: ${describeEntry(e)}`);
        return;
      }
      const next = suggestNextStart(entryToRecord(e) as RecitationLike);
      if (e.category === 'reading' && next && parseInt(next.q_start) > RASHIDI_PAGES) {
        parts.push('أتم كتاب الرشيدي، ينتقل إلى مشروع الماهر بالقرآن');
        return;
      }
      if (next) {
        parts.push(
          `${HOMEWORK_LABEL[e.category]}: ${
            next.recitation_type === 'sorah'
              ? `سورة ${next.surah_name}`
              : next.recitation_type === 'pages'
                ? `من صفحة ${next.q_start}`
                : `سورة ${next.surah_name} من آية ${next.q_start}`
          }`,
        );
      }
    });
  return parts.join('\n');
};

/** مشكلة تمنع حفظ الطالب، أو null إن كان كل شيء صالحاً */
export type SaveProblem =
  | { kind: 'badScore' }
  | { kind: 'noScore' }
  | { kind: 'incomplete'; category: Category }
  | { kind: 'nothing'; project: Project }
  | { kind: 'notPositive'; category: Category }
  | { kind: 'tooLarge'; category: Category; limit: number }
  | { kind: 'noSurah'; category: Category };

/** يتحقق من الخانات الظاهرة قبل الحفظ (نفس قواعد الشاشة القديمة) */
export const validateEntries = (shown: Entry[], homework: string, project: Project): SaveProblem | null => {
  const badScore = shown.find(e => e.category === 'test' && e.score !== '' && !(Number(e.score) >= 0 && Number(e.score) <= 100));
  if (badScore) return { kind: 'badScore' };
  const markedButEmpty = shown.find(e => isEntryTouched(e) && !(e.category === 'test' ? !!e.q_start : isEntryFilled(e)));
  if (markedButEmpty) return { kind: 'incomplete', category: markedButEmpty.category };
  // اختار المعلم "اختبار": لا يُحفظ بلا علامة، ولا يُترك صامتاً (طلب المعلم 2026-12-10)
  if (shown.some(e => e.category === 'test' && e.score === '')) return { kind: 'noScore' };
  const filled = shown.filter(isEntryReady);
  if (filled.length === 0 && !homework.trim()) return { kind: 'nothing', project };
  for (const e of filled) {
    if (e.recitation_type === 'sorah') continue;
    const a = parseInt(e.q_start);
    const b = e.q_end ? parseInt(e.q_end) : null;
    if (!(a >= 1) || (b !== null && !(b >= 1))) return { kind: 'notPositive', category: e.category };
    const limit = e.category === 'reading' ? RASHIDI_PAGES : e.category === 'test' ? 30 : e.recitation_type === 'pages' ? 604 : 0;
    if (limit && (a > limit || (b !== null && b > limit))) return { kind: 'tooLarge', category: e.category, limit };
    if (e.category !== 'test' && e.recitation_type === 'verses' && !e.surah_name) return { kind: 'noSurah', category: e.category };
  }
  return null;
};

/** الطالب التالي الذي لم يُسمّع بعد (بعد الطالب الحالي، ثم من البداية) */
export const nextPendingStudent = (rows: Row[], current: number): number | null => {
  const idx = rows.findIndex(r => r.student_number === current);
  const ordered = [...rows.slice(idx + 1), ...rows.slice(0, Math.max(0, idx))];
  const next = ordered.find(r => r.saved.length === 0 && r.attendance !== 'absent' && r.attendance !== 'excused');
  return next ? next.student_number : null;
};

/** تقدم الحلقة: كم طالباً، وكم حاضراً، وكم سمّع */
export const halaqaProgress = (rows: Pick<Row, 'attendance' | 'saved'>[]) => ({
  total: rows.length,
  present: rows.filter(r => r.attendance === 'present').length,
  absent: rows.filter(r => r.attendance === 'absent' || r.attendance === 'excused').length,
  done: rows.filter(r => r.saved.length > 0).length,
});
