/**
 * إحصائيات طلاب الحلقة خلال فترة (شهر، 3 أشهر، سنة، أو من تاريخ إلى تاريخ)، بطلب المعلم (2026-12-07).
 * منطق صافٍ بلا واجهة ولا قاعدة بيانات: يأخذ الصفوف كما تعود من الجداول ويحسب.
 * الاختبارات: tests/unit/teacher-stats/stats.test.ts
 */
import { normalizeMark, isRetryMark } from '../../domain/marks.ts';
import { describeRecitation, type RecitationLike } from '../../domain/recitation.ts';

export type PeriodKey = 'month' | 'quarter' | 'year';

export const PERIOD_MONTHS: Record<PeriodKey, number> = { month: 1, quarter: 3, year: 12 };

/** بداية الفترة: اليوم نفسه قبل شهر أو 3 أشهر أو سنة، من أول اليوم */
export const periodStart = (period: PeriodKey, now: Date = new Date()): Date => {
  const d = new Date(now.getFullYear(), now.getMonth() - PERIOD_MONTHS[period], now.getDate());
  return d;
};

/** YYYY-MM-DD بالتوقيت المحلي (للاستعلام عن lesson_date وcreated_at) */
export const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export interface StatsStudent {
  student_number: number;
  name: string;
}

export interface StatsLesson {
  id: number;
  lesson_date?: string | null;
  students_here?: number[] | null;
  students_absent?: number[] | null;
  students_excused?: number[] | null;
}

export interface StatsPoint {
  student_number: number;
  points: number;
}

export interface StudentStats {
  student_number: number;
  name: string;
  present: number;
  absent: number;
  excused: number;
  /** الحضور من الدروس التي سُجّلت فيها حالته (0 إلى 1)، أو null إن لم يُسجَّل شيء */
  attendanceRate: number | null;
  recitations: number;
  memorization: number;
  tilawa: number;
  revision: number;
  reading: number;
  /** عدد الصفحات المقروءة أو المحفوظة بالصفحات (الحفظ والتلاوة والرشيدي) */
  pages: number;
  /** نسبة "ممتاز" و"جيد جداً" من التسميعات المقدَّرة (0 إلى 1) */
  excellentRate: number | null;
  retries: number;
  tests: number;
  /** متوسط علامات الاختبارات من 100 */
  testAverage: number | null;
  points: number;
  /** آخر ما وصل إليه في الحفظ ثم التلاوة ثم الرشيدي */
  lastPosition: string;
}

const pageCount = (r: RecitationLike) => {
  if (r.recitation_type !== 'pages') return 0;
  const p = (r.pages_quanity || []).filter((n): n is number => typeof n === 'number' && n > 0);
  if (p.length === 0) return 0;
  return p.length > 1 ? Math.max(1, p[1] - p[0] + 1) : 1;
};

const testScore = (mark: string | null | undefined): number | null => {
  const m = /^(\d+(?:\.\d+)?)\s*\/\s*100$/.exec((mark || '').trim());
  return m ? Number(m[1]) : null;
};

const isPositionCategory = (c: string | null | undefined) => c === 'memorization' || c === 'tilawa' || c === 'reading';

export const computeStudentStats = (
  students: StatsStudent[],
  lessons: StatsLesson[],
  recitations: (RecitationLike & { student_number?: number | null })[],
  points: StatsPoint[],
): StudentStats[] =>
  students.map(st => {
    const n = st.student_number;
    let present = 0;
    let absent = 0;
    let excused = 0;
    for (const l of lessons) {
      if ((l.students_here || []).includes(n)) present++;
      else if ((l.students_absent || []).includes(n)) absent++;
      else if ((l.students_excused || []).includes(n)) excused++;
    }
    const marked = present + absent + excused;

    const mine = recitations
      .filter(r => r.student_number === n)
      .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
    const regular = mine.filter(r => r.recitations_category !== 'test');
    const tests = mine.filter(r => r.recitations_category === 'test');
    const graded = regular.map(r => normalizeMark(r.recitation_mark)).filter(Boolean);
    const scores = tests.map(r => testScore(r.recitation_mark)).filter((s): s is number => s !== null);
    const count = (cat: string) => regular.filter(r => r.recitations_category === cat).length;
    const last = ['memorization', 'tilawa', 'reading']
      .map(cat => regular.find(r => r.recitations_category === cat))
      .find(Boolean);

    return {
      student_number: n,
      name: st.name,
      present,
      absent,
      excused,
      attendanceRate: marked ? present / marked : null,
      recitations: regular.length,
      memorization: count('memorization'),
      tilawa: count('tilawa'),
      revision: count('revision'),
      reading: count('reading'),
      pages: regular.filter(r => isPositionCategory(r.recitations_category)).reduce((a, r) => a + pageCount(r), 0),
      excellentRate: graded.length
        ? graded.filter(k => k === 'excellent' || k === 'very_good').length / graded.length
        : null,
      retries: regular.filter(r => isRetryMark(r.recitation_mark)).length,
      tests: tests.length,
      testAverage: scores.length ? Math.round((scores.reduce((a, s) => a + s, 0) / scores.length) * 10) / 10 : null,
      points: points.filter(p => p.student_number === n).reduce((a, p) => a + (Number(p.points) || 0), 0),
      lastPosition: last ? describeRecitation(last) : '',
    };
  });

export interface ClassSummary {
  students: number;
  lessons: number;
  attendanceRate: number | null;
  recitations: number;
  points: number;
}

export const summarize = (rows: StudentStats[], lessons: StatsLesson[]): ClassSummary => {
  const present = rows.reduce((a, r) => a + r.present, 0);
  const marked = rows.reduce((a, r) => a + r.present + r.absent + r.excused, 0);
  return {
    students: rows.length,
    lessons: lessons.length,
    attendanceRate: marked ? present / marked : null,
    recitations: rows.reduce((a, r) => a + r.recitations, 0),
    points: rows.reduce((a, r) => a + r.points, 0),
  };
};

/** يحوّل جدولاً إلى CSV يفتحه Excel بالعربية (BOM في أوله، وكل خلية بين علامتي تنصيص) */
export const toCsv = (header: string[], rows: (string | number | null)[][]): string => {
  const cell = (v: string | number | null) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return '﻿' + [header, ...rows].map(r => r.map(cell).join(',')).join('\r\n');
};
