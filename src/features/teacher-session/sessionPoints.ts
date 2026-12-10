/**
 * نقاط كل طالب في هذه الحلقة، لوضعها في الحصالات بعد الدرس (طلب المعلم، 2026-12-10:
 * "أريد خياراً يظهر لي نقاط الطلاب التي اكتسبوها في الحلقة، جميع الطلاب، بعد انتهاء الحلقة، لأنني أضع نقاطاً في حصالات").
 *
 * المصدر هو ما تحمله الشاشة أصلاً عن الدرس: نقاط التسميع، ونقاط كل معيار، والتعديل اليدوي، وكلها من student_points
 * بوسم هذا الدرس. فلا طلب جديد إلى القاعدة، والرقم هو نفسه الذي يُحفظ.
 * منطق صافٍ، اختباره tests/unit/teacher-session/sessionPoints.test.ts
 */
import type { CriterionDef } from './criteria';
import type { Attendance } from './model';

export interface SessionPointsInput {
  student_number: number;
  fullName: string;
  attendance: Attendance;
  recPoints: number;
  bonus: Partial<Record<string, { points: number } | undefined>>;
  manual: { points: number | string }[];
}

export type SessionPart = { kind: 'recitation'; points: number } | { kind: 'criterion'; criterion: CriterionDef; points: number } | { kind: 'manual'; points: number };

export interface SessionPointsLine {
  student_number: number;
  fullName: string;
  attendance: Attendance;
  total: number;
  /** تفصيل المجموع، بلا الأجزاء الصفرية */
  parts: SessionPart[];
}

export type SessionSort = 'name' | 'points';

/**
 * سطر لكل طالب. الترتيب: بالاسم (ترتيب الحلقة نفسه) أو بالأكثر نقاطاً.
 * في الحالتين يأتي الغائب والمعذور في الآخر، لأنه بلا نقاط غالباً.
 */
export const sessionPointsLines = (rows: SessionPointsInput[], criteria: CriterionDef[], sort: SessionSort = 'name'): SessionPointsLine[] => {
  const lines = rows.map(r => {
    const parts: SessionPart[] = [];
    if (r.recPoints) parts.push({ kind: 'recitation', points: r.recPoints });
    for (const c of criteria) {
      const p = Number(r.bonus[c.id]?.points) || 0;
      if (p) parts.push({ kind: 'criterion', criterion: c, points: p });
    }
    // نقاط معيار حُذف من الإعدادات بعد إعطائه تبقى في المجموع، كتعديل
    const known = new Set(criteria.map(c => c.id));
    const orphan = Object.entries(r.bonus).reduce((a, [id, v]) => a + (known.has(id) ? 0 : Number(v?.points) || 0), 0);
    const manual = r.manual.reduce((a, m) => a + (Number(m.points) || 0), 0) + orphan;
    if (manual) parts.push({ kind: 'manual', points: manual });
    return {
      student_number: r.student_number,
      fullName: r.fullName,
      attendance: r.attendance,
      total: parts.reduce((a, p) => a + p.points, 0),
      parts,
    };
  });
  const away = (l: SessionPointsLine) => (l.attendance === 'absent' || l.attendance === 'excused') && l.total === 0;
  return lines
    .map((l, i) => ({ l, i }))
    .sort((a, b) => {
      if (away(a.l) !== away(b.l)) return away(a.l) ? 1 : -1;
      if (sort === 'points' && a.l.total !== b.l.total) return b.l.total - a.l.total;
      return a.i - b.i;
    })
    .map(x => x.l);
};

export const sessionTotal = (lines: SessionPointsLine[]) => lines.reduce((a, l) => a + l.total, 0);
