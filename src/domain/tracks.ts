/**
 * مشاريع الطلاب ومساراتهم والتأهل للاختبارات. وحدة نقية.
 *
 * - مشروع "اقرأ": كتاب الرشيدي (52 صفحة). بعد إتمامه ينتقل الطالب إلى "الماهر بالقرآن".
 * - مشروع "الماهر بالقرآن": الحفظ (يبدأ غالباً من جزء عمّ نزولاً من الناس) والتلاوة (بالصفحات من البقرة).
 * - الاختبارات: اختبار بعد كل جزء، واختبار مستوى بعد كل 5 أجزاء، لكل من الحفظ والتلاوة.
 *
 * سجل الاختبار في جدول recitations:
 *   recitations_category = 'test', recitation_type = 'juz', verses_quantity = [الجزء] أو [من، إلى]
 *   notes يبدأ بـ "اختبار جزء | حفظ" أو "اختبار مستوى | تلاوة" ... (انظر examNote)
 *
 * متى يُعدّ الجزء مُتمّاً؟ (انظر docs/program/status/m3.md)
 *   إذا غطّت تسميعات الطالب المسجلة في هذا المسار الجزء كله، بلا ترتيب مفترض (من الناس صعوداً أو من البقرة نزولاً
 *   أو من أي مكان)، مع التسامح في فجوة صغيرة (درس لم يُسجَّل). التسميع بتقدير "إعادة" لا يُحسب.
 *   هكذا لا يُعدّ من سمّع الفاتحة أو أول البقرة أو صفحتين من جزء عمّ قد أتم أجزاءً لم يقرأها.
 */
import { ayahIndex, getSurah, juzAyahRange, juzPageRange, TOTAL_JUZ } from './quran.ts';
import { isRetryMark } from './marks.ts';
import type { RecitationLike } from './recitation.ts';

export const RASHIDI_PAGES = 52;
export { BAQARA_FIRST_PAGE } from './quran.ts';

export type Project = 'iqra' | 'maher';
export type ExamKind = 'juz' | 'level';
export type ExamTrack = 'memorization' | 'tilawa';

export const PROJECT_LABELS: Record<Project, string> = {
  iqra: 'مشروع اقرأ (الرشيدي)',
  maher: 'مشروع الماهر بالقرآن',
};
export const TRACK_LABELS: Record<ExamTrack, string> = { memorization: 'حفظ', tilawa: 'تلاوة' };
export const EXAM_KIND_LABELS: Record<ExamKind, string> = { juz: 'اختبار جزء', level: 'اختبار مستوى' };

export const examNote = (kind: ExamKind, track: ExamTrack) => `${EXAM_KIND_LABELS[kind]} | ${TRACK_LABELS[track]}`;

export const parseExamNote = (notes?: string | null): { kind: ExamKind; track: ExamTrack } | null => {
  if (!notes) return null;
  const kind: ExamKind | null = notes.includes(EXAM_KIND_LABELS.level) ? 'level' : notes.includes(EXAM_KIND_LABELS.juz) ? 'juz' : null;
  const track: ExamTrack | null = notes.includes(`| ${TRACK_LABELS.tilawa}`) ? 'tilawa' : notes.includes(`| ${TRACK_LABELS.memorization}`) ? 'memorization' : null;
  return kind && track ? { kind, track } : null;
};

const nums = (arr: unknown): number[] =>
  (Array.isArray(arr) ? arr : []).filter((n): n is number => typeof n === 'number' && n > 0);
const maxOf = (arr: unknown) => {
  const n = nums(arr);
  return n.length ? Math.max(...n) : 0;
};

export const isRashidi = (r: RecitationLike | null | undefined) =>
  r?.recitations_category === 'reading' || r?.subject_category === 'rashidi';

/** مشروع الطالب من سجله (الأحدث أولاً). null إن لم يكن له سجل */
export const projectFromHistory = (historyNewestFirst: RecitationLike[]): Project | null => {
  const latest = historyNewestFirst.find(
    r => isRashidi(r) || r.recitations_category === 'memorization' || r.recitations_category === 'tilawa',
  );
  if (!latest) return null;
  if (isRashidi(latest)) return maxOf(latest.pages_quanity) >= RASHIDI_PAGES ? 'maher' : 'iqra';
  return 'maher';
};

/* ------------------------------------------------------------------ */
/*  الأجزاء المُتمّة                                                   */
/* ------------------------------------------------------------------ */

type Segment = [number, number];

/** أكبر فجوة تُتجاوز بين تسميعين (درس أو درسان لم يُسجَّلا) */
export const PAGE_GAP = 4;
export const AYAH_GAP = 50;

/** المقطع الذي يغطيه التسميع بالصفحات وبترتيب الآيات */
const segmentsOf = (r: RecitationLike): { pages?: Segment; ayahs?: Segment } => {
  if (r.recitation_type === 'pages') {
    const p = nums(r.pages_quanity);
    return p.length ? { pages: [Math.min(...p), Math.max(...p)] } : {};
  }
  if (r.recitation_type === 'sorah') {
    const a = getSurah(r.surah_name || '')?.number;
    const b = getSurah(r.surah_name_end || '')?.number ?? a;
    if (!a || !b) return {};
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    return { ayahs: [ayahIndex(lo, 1), ayahIndex(hi, Number.MAX_SAFE_INTEGER)] };
  }
  if (r.recitation_type === 'verses') {
    const s = getSurah(r.surah_name || '')?.number;
    const v = nums(r.verses_quantity);
    if (!s || !v.length) return {};
    return { ayahs: [ayahIndex(s, Math.min(...v)), ayahIndex(s, Math.max(...v))] };
  }
  if (r.recitation_type === 'juz') {
    const j = nums(r.verses_quantity).filter(n => n <= TOTAL_JUZ);
    if (!j.length) return {};
    const lo = Math.min(...j);
    const hi = Math.max(...j);
    return { pages: [juzPageRange(lo)[0], juzPageRange(hi)[1]], ayahs: [juzAyahRange(lo)[0], juzAyahRange(hi)[1]] };
  }
  return {};
};

/** يدمج المقاطع المتداخلة أو المتقاربة (فجوة لا تزيد على gap) */
const mergeSegments = (segs: Segment[], gap: number): Segment[] => {
  const sorted = [...segs].sort((a, b) => a[0] - b[0]);
  const out: Segment[] = [];
  for (const s of sorted) {
    const last = out[out.length - 1];
    if (last && s[0] <= last[1] + gap + 1) last[1] = Math.max(last[1], s[1]);
    else out.push([s[0], s[1]]);
  }
  return out;
};

const covers = (runs: Segment[], [lo, hi]: Segment) => runs.some(r => r[0] <= lo && r[1] >= hi);

/**
 * الأجزاء التي أتمها الطالب في مسار، بترتيب الإتمام (تنازلياً لمن يحفظ من الناس صعوداً، وتصاعدياً لغيره).
 * @param records تسميعات المسار (الحفظ أو التلاوة)، بأي ترتيب.
 */
export const completedJuz = (records: RecitationLike[] | null | undefined): number[] => {
  const valid = (records || []).filter(r => r && !isRetryMark(r.recitation_mark));
  if (!valid.length) return [];
  const pageSegs: Segment[] = [];
  const ayahSegs: Segment[] = [];
  for (const r of valid) {
    const s = segmentsOf(r);
    if (s.pages) pageSegs.push(s.pages);
    if (s.ayahs) ayahSegs.push(s.ayahs);
  }
  const pageRuns = mergeSegments(pageSegs, PAGE_GAP);
  const ayahRuns = mergeSegments(ayahSegs, AYAH_GAP);

  const done: number[] = [];
  for (let j = 1; j <= TOTAL_JUZ; j++) {
    let pages = juzPageRange(j);
    let ayahs = juzAyahRange(j);
    // الجزء الأول: الفاتحة لا تُشترط (التلاوة والحفظ يبدآن عادة من البقرة)
    if (j === 1) {
      pages = [2, pages[1]];
      ayahs = [ayahIndex(2, 1), ayahs[1]];
    }
    if (covers(pageRuns, pages) || covers(ayahRuns, ayahs)) done.push(j);
  }
  if (done.length < 2) return done;

  // الاتجاه: من موضع أقدم تسميع إلى موضع أحدثه
  const position = (r: RecitationLike) => {
    const s = segmentsOf(r);
    if (s.pages) return { axis: 'p', at: s.pages[0] };
    if (s.ayahs) return { axis: 'a', at: s.ayahs[0] };
    return null;
  };
  const byTime = valid
    .map((r, i) => ({ r, i, t: r.created_at ? Date.parse(r.created_at) : NaN }))
    .sort((a, b) => (Number.isNaN(a.t) || Number.isNaN(b.t) ? b.i - a.i : a.t - b.t));
  const first = position(byTime[0].r);
  const last = position(byTime[byTime.length - 1].r);
  const descending = !!first && !!last && first.axis === last.axis && last.at < first.at;
  return descending ? done.reverse() : done;
};

export interface DueExam {
  kind: ExamKind;
  track: ExamTrack;
  from: number;
  to: number;
}

const coveredBy = (t: RecitationLike, juz: number) => {
  const q = (t.verses_quantity || []).filter((n): n is number => typeof n === 'number');
  if (!q.length) return false;
  const lo = Math.min(...q);
  const hi = Math.max(...q);
  return juz >= lo && juz <= hi;
};

/**
 * أول اختبار تأهل له الطالب ولم يُسجَّل بعد في مسار.
 * اختبار الجزء أولاً، ثم اختبار المستوى بعد كل 5 أجزاء.
 * @param records تسميعات هذا المسار (الحفظ أو التلاوة).
 * @param tests سجلات الاختبار للطالب (recitations_category = 'test').
 */
export const dueExamForTrack = (track: ExamTrack, records: RecitationLike[], tests: RecitationLike[]): DueExam | null => {
  const done = completedJuz(records);
  if (!done.length) return null;
  const trackTests = tests
    .map(t => ({ t, meta: parseExamNote(t.notes) }))
    .filter(x => x.meta?.track === track);
  for (let i = 0; i < done.length; i++) {
    const j = done[i];
    if (!trackTests.some(x => x.meta!.kind === 'juz' && coveredBy(x.t, j))) {
      return { kind: 'juz', track, from: j, to: j };
    }
    if ((i + 1) % 5 === 0) {
      const block = done.slice(i - 4, i + 1);
      const levelDone = trackTests.some(x => x.meta!.kind === 'level' && block.every(b => coveredBy(x.t, b)));
      if (!levelDone) return { kind: 'level', track, from: Math.min(...block), to: Math.max(...block) };
    }
  }
  return null;
};

export const describeDueExam = (d: DueExam) =>
  d.kind === 'juz'
    ? `مؤهل لاختبار الجزء ${d.from} (${TRACK_LABELS[d.track]})`
    : `مؤهل لاختبار المستوى للأجزاء ${d.from}-${d.to} (${TRACK_LABELS[d.track]})`;
