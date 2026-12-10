/**
 * ملخص كل ابن لصفحة ولي الأمر وللتقرير الأسبوعي (مركز الإرسال). المالك: م7.
 * منطق صافٍ بلا واجهة ولا قاعدة بيانات: يأخذ الصفوف كما تعود من الجداول ويحسب.
 * التحميل من القاعدة في load.ts. الاختبارات: tests/unit/family-home/summary.test.ts
 * الشرح: docs/PARENT_PAGE.md
 */
import { currentSemesterOf, inSemester as inCurrentSemester } from '@/domain/points';
import { describeRecitation, describeSuggestion, suggestNextStart, type RecitationLike } from '../../domain/recitation.ts';
import { isRetryMark } from '../../domain/marks.ts';
import { RASHIDI_PAGES, isRashidi, dueExamForTrack, completedJuz, type DueExam } from '../../domain/tracks.ts';
import { getSurah } from '../../domain/quran.ts';

/* eslint-disable @typescript-eslint/no-explicit-any -- صفوف Supabase بلا أنواع مولدة لهذه الجداول */

export interface Child {
  id: string;
  student_number: number;
  first_name: string;
  last_name: string;
  class_name: string;
  status?: string | null;
}

export type AttendanceStatus = 'here' | 'absent' | 'excused' | 'unknown';

/**
 * "تابعوا في البيت": شيء واحد يفعله الأهل هذا الأسبوع (ز1 في دراسة الزيادة والحذف).
 * kind يحدد الجملة، وdetail ما يُكتب فيها (سورة أو صفحة).
 */
export interface HomeFollowUp {
  kind: 'missed' | 'retry' | 'homework' | 'rashidi' | 'memorize' | 'revise';
  detail?: string;
}

export interface ChildSummary {
  child: Child;
  /** id: رقم الدرس (لبطاقة اليوم)، فارغ إن عُرف اليوم من التسميع فقط */
  lastLesson: { id?: number | string; date: string; day?: string; status: AttendanceStatus } | null;
  lastRecitations: any[];
  /** إلى أين وصل في الحفظ ("سورة الملك آية 15") */
  memorizedUpTo: string;
  /** تاريخ آخر تسميع حفظ، ليعرف الأهل أن المعلومة حديثة (ظ3) */
  memorizedAt: string | null;
  nextMemorization: string;
  memorizationCount: number;
  /** مشروع اقرأ: آخر صفحة في الرشيدي (0 إن لم يكن في المشروع) */
  rashidiPage: number;
  rashidiAt: string | null;
  /** واجب هذا الأسبوع فقط: الأقدم من آخر درس (أو من 14 يوماً) لا يظهر كأنه جديد */
  homework: { text: string; date: string } | null;
  /** مجموع نقاط الفصل الحالي */
  points: number;
  /** نقاط آخر 7 أيام */
  weekPoints: number;
  recentPoints: { points: number; reason: string; created_at: string }[];
  /** "مؤهل لاختبار الجزء" (ظ4) */
  dueExam: DueExam | null;
  followUp: HomeFollowUp | null;
  /** أوسمة الإتمام (ز6): الأجزاء التي أتمها حفظاً، وآخر سورة أتمها في آخر 30 يوماً */
  badges: Badge[];
}

export interface Badge {
  kind: 'juz' | 'surah';
  /** رقم الجزء أو اسم السورة */
  value: string;
}

export const HOMEWORK_MAX_AGE_DAYS = 14;
const DAY = 24 * 60 * 60 * 1000;

/** YYYY-MM-DD من تاريخ أو نص */
export const dayOf = (d: string | null | undefined) => (d || '').slice(0, 10);

const maxPage = (arr?: any[] | null) => {
  const nums = (arr || []).filter((n: any) => typeof n === 'number' && n > 0);
  return nums.length ? Math.max(...nums) : 0;
};

export const parseHomework = (hw: any): string => {
  try {
    const parsed = JSON.parse(hw.description || '{}');
    return String(parsed.text || hw.title || '').trim();
  } catch {
    return String(hw.description || hw.title || '').trim();
  }
};

/** يحذف لاحقة "| اسم الحلقة والتاريخ" من سبب النقاط ليبقى نصاً مفهوماً */
export const cleanReason = (r: string) => (r || '').split('|')[0].trim();

/**
 * هل الواجب هو واجب هذا الأسبوع؟
 * - إن عُرف آخر درس للحلقة: الواجب الذي كُتب يوم آخر درس أو بعده فقط.
 * - وإلا: الواجب الذي عمره 14 يوماً أو أقل.
 */
export const isCurrentHomework = (createdAt: string | null | undefined, lastLessonDate: string | null | undefined, now: Date = new Date()) => {
  if (!createdAt) return false;
  if (lastLessonDate) return dayOf(createdAt) >= dayOf(lastLessonDate);
  const t = Date.parse(createdAt);
  return !Number.isNaN(t) && now.getTime() - t <= HOMEWORK_MAX_AGE_DAYS * DAY;
};

/** "تابعوا في البيت": أول ما ينطبق بهذا الترتيب. لا شيء لطالب جديد بلا سجل. */
export const pickFollowUp = (s: Omit<ChildSummary, 'followUp' | 'badges'>): HomeFollowUp | null => {
  if (s.lastLesson && (s.lastLesson.status === 'absent' || s.lastLesson.status === 'excused')) return { kind: 'missed' };
  const retry = s.lastRecitations.find(r => isRetryMark(r.recitation_mark));
  if (retry) return { kind: 'retry', detail: describeRecitation(retry) };
  if (s.homework?.text) return { kind: 'homework' };
  if (s.rashidiPage > 0) return { kind: 'rashidi', detail: String(Math.min(s.rashidiPage + 1, RASHIDI_PAGES)) };
  if (s.nextMemorization) return { kind: 'memorize', detail: s.nextMemorization };
  if (s.memorizedUpTo) return { kind: 'revise', detail: s.memorizedUpTo };
  return null;
};

/** نص "تابعوا في البيت" بالعربية لرسالة واتساب (الواجهة تستعمل مفاتيح الترجمة familyFollow*). */
export const followUpTextAr = (f: HomeFollowUp | null | undefined): string => {
  if (!f) return '';
  switch (f.kind) {
    case 'missed': return 'غاب عن الدرس الماضي: راجعوا معه آخر ما حفظ، واسألوا المعلم عما فاته.';
    case 'retry': return `سمّعوا له ${f.detail} مرة كل يوم حتى يعيده في الدرس القادم.`;
    case 'homework': return 'سمّعوا له الواجب مرة كل يوم قبل الدرس القادم.';
    case 'rashidi': return `اقرؤوا معه صفحة ${f.detail} من الرشيدي.`;
    case 'memorize': return `ساعدوه على حفظ ${f.detail}.`;
    case 'revise': return `اطلبوا منه أن يقرأ عليكم آخر ما حفظ: ${f.detail}.`;
  }
};

/** هل يُتم هذا التسميع سورة؟ سورة كاملة، أو آيات تنتهي بآخر آية في السورة */
export const completesSurah = (r: any): string | null => {
  if (!r || isRetryMark(r.recitation_mark)) return null;
  const s = getSurah(r.surah_name_end || r.surah_name);
  if (!s) return null;
  if (r.recitation_type === 'sorah') return s.name;
  if (r.recitation_type === 'verses') {
    const nums = (r.verses_quantity || []).filter((n: any) => typeof n === 'number');
    if (nums.length && Math.max(...nums) >= s.ayahs) return s.name;
  }
  return null;
};

/** أوسمة الإتمام: أحدث جزأين أتمهما، وآخر سورة أتمها خلال 30 يوماً */
export const pickBadges = (memo: any[], now: Date = new Date()): Badge[] => {
  const badges: Badge[] = [];
  const recent = memo.find(r => Date.parse(r.created_at) >= now.getTime() - 30 * DAY && completesSurah(r));
  if (recent) badges.push({ kind: 'surah', value: completesSurah(recent)! });
  const juz = completedJuz(memo);
  for (const j of juz.slice(-2).reverse()) badges.push({ kind: 'juz', value: String(j) });
  return badges;
};

export interface SummaryRows {
  recs: any[] | null;
  homeworks: any[] | null;
  points: any[] | null;
  lessons: any[] | null;
  semesters: any[] | null;
}

/** يبني ملخص كل ابن من صفوف الجداول. now للاختبارات. */
export const buildChildSummaries = (children: Child[], rows: SummaryRows, now: Date = new Date()): ChildSummary[] => {
  // قاعدة المجموع نفسها في البطاقتين (src/domain/points.ts)
  const current = currentSemesterOf(rows.semesters);
  const inSemester = (row: any) => inCurrentSemester(row, current);
  const todayStr = now.toISOString().slice(0, 10);
  const weekAgo = now.getTime() - 7 * DAY;

  return children.map(child => {
    const myRecs = (rows.recs || []).filter(r => r.student_number === child.student_number);
    const myLessons = (rows.lessons || [])
      .filter(l => l.class_name === child.class_name && (!l.lesson_date || l.lesson_date <= todayStr))
      .sort((a, b) => String(b.lesson_date || '').localeCompare(String(a.lesson_date || '')));

    // آخر حصة سُجّل فيها شيء عن الطالب: حضور أو غياب أو تسميع
    const touched = myLessons.find(l =>
      (l.students_here || []).includes(child.student_number) ||
      (l.students_absent || []).includes(child.student_number) ||
      (l.students_excused || []).includes(child.student_number) ||
      myRecs.some(r => r.lesson_id === l.id)
    ) || null;

    let lastLesson: ChildSummary['lastLesson'] = null;
    let lastRecitations: any[] = [];
    if (touched) {
      const st: AttendanceStatus = (touched.students_here || []).includes(child.student_number) ? 'here'
        : (touched.students_absent || []).includes(child.student_number) ? 'absent'
        : (touched.students_excused || []).includes(child.student_number) ? 'excused'
        : myRecs.some(r => r.lesson_id === touched.id) ? 'here' : 'unknown';
      lastLesson = { id: touched.id, date: touched.lesson_date, day: touched.lesson_day, status: st };
      lastRecitations = myRecs.filter(r => r.lesson_id === touched.id);
    }
    // إن لم توجد حصة مرتبطة، نعرض آخر يوم فيه تسميع
    if (!touched && myRecs.length) {
      const day = dayOf(myRecs[0].created_at);
      lastRecitations = myRecs.filter(r => dayOf(r.created_at) === day);
      lastLesson = { date: day, status: 'here' };
    }

    // مشروع اقرأ: الطالب فيه إن كان آخر سجل قرآني له في الرشيدي ولم يُتم الكتاب
    const latestQuran = myRecs.find(r => isRashidi(r) || r.recitations_category === 'memorization' || r.recitations_category === 'tilawa');
    const lastRashidi = myRecs.find(isRashidi);
    const rashidiPage = latestQuran && isRashidi(latestQuran) && maxPage(lastRashidi?.pages_quanity) < RASHIDI_PAGES
      ? maxPage(lastRashidi?.pages_quanity) : 0;

    const memo = myRecs.filter(r => r.recitations_category === 'memorization');
    const lastMemo = memo.find(r => !isRetryMark(r.recitation_mark)) || memo[0];
    const memorizedUpTo = lastMemo ? describeRecitation(lastMemo) : '';
    // نفس اقتراح شاشة المعلم (يعرف اتجاه الحفظ من آخر تسميعين)
    const nextMemorization = describeSuggestion(suggestNextStart(lastMemo, memo[1]));

    // الواجب: الخاص بالطالب أو العام لحلقته، الأحدث أولاً، وفقط إن كان لهذا الأسبوع
    const classLessonDate = myLessons[0]?.lesson_date || null;
    const hwList = (rows.homeworks || [])
      .filter(h => h.target_student_id === child.id || (!h.target_student_id && h.target_class === child.class_name))
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    const hw = hwList[0];
    const homework = hw && isCurrentHomework(hw.created_at, classLessonDate, now) && parseHomework(hw)
      ? { text: parseHomework(hw), date: hw.created_at }
      : null;

    const myPts = (rows.points || [])
      .filter(p => p.student_number === child.student_number && inSemester(p))
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    const sum = (list: any[]) => list.reduce((a, p) => a + (Number(p.points) || 0), 0);
    const points = sum(myPts);
    const weekPoints = sum(myPts.filter(p => Date.parse(p.created_at) >= weekAgo));

    const tests = myRecs.filter(r => r.recitations_category === 'test');
    const dueExam = dueExamForTrack('memorization', memo as RecitationLike[], tests)
      || dueExamForTrack('tilawa', myRecs.filter(r => r.recitations_category === 'tilawa'), tests);

    const base = {
      child,
      lastLesson,
      lastRecitations,
      memorizedUpTo,
      memorizedAt: lastMemo?.created_at || null,
      nextMemorization,
      memorizationCount: memo.filter(inSemester).length,
      rashidiPage,
      rashidiAt: rashidiPage ? lastRashidi?.created_at || null : null,
      homework,
      points,
      weekPoints,
      recentPoints: myPts.slice(0, 5).map(p => ({ points: Number(p.points) || 0, reason: p.reason, created_at: p.created_at })),
      dueExam,
    };
    return { ...base, followUp: pickFollowUp(base), badges: pickBadges(memo, now) };
  });
};

export interface AttendanceRow {
  id: string | number;
  date: string;
  status: AttendanceStatus;
}

/** صفوف الحضور لابن واحد: الدروس التي سُجِّل فيها حاضراً أو غائباً أو سمّع فيها، الأحدث أولاً. */
export const attendanceRows = (child: Child, lessons: any[] | null, recs: any[] | null, now: Date = new Date()): AttendanceRow[] => {
  const todayStr = now.toISOString().slice(0, 10);
  const recited = new Set((recs || []).filter(r => r.student_number === child.student_number).map(r => r.lesson_id));
  return (lessons || [])
    .filter(l => l.class_name === child.class_name && l.lesson_date && l.lesson_date <= todayStr)
    .map(l => {
      const n = child.student_number;
      const status: AttendanceStatus = (l.students_here || []).includes(n) || recited.has(l.id) ? 'here'
        : (l.students_absent || []).includes(n) ? 'absent'
        : (l.students_excused || []).includes(n) ? 'excused' : 'unknown';
      return { id: l.id, date: l.lesson_date, status };
    })
    .filter(r => r.status !== 'unknown')
    .sort((a, b) => b.date.localeCompare(a.date));
};
