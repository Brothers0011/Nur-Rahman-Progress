/**
 * مجموع نقاط الطالب: قاعدة واحدة لكل مكان يعرضه (صفحة ولي الأمر، وبطاقة اليوم، والبطاقة المطبوعة).
 *
 * كانت الصفحة تجمع الفصل الدراسي الحالي، والبطاقتان تجمعان كل الفصول، فيرى ولي الأمر ٣ في الصفحة و١٠٣ في البطاقة
 * (فحص 2026-12-10، البند 6). الآن كلها تجمع الفصل الحالي: النقطة بلا فصل (قديمة أو قبل إنشاء الفصول) تُحسب،
 * ونقاط الفصول السابقة لا تُحسب. وإن لم يوجد فصل حالي تُحسب كل النقاط كما كان.
 * وحدة صافية، اختبارها tests/unit/domain/points.test.ts
 */

export interface SemesterLike {
  id: string | number;
  is_current?: boolean | null;
}

export interface PointLike {
  points: number | string | null;
  semester_id?: string | number | null;
}

export const currentSemesterOf = (semesters: SemesterLike[] | null | undefined): SemesterLike | null =>
  (semesters || []).find(s => s.is_current) || null;

export const inSemester = (row: { semester_id?: string | number | null }, current: SemesterLike | null): boolean =>
  !current || row.semester_id == null || String(row.semester_id) === String(current.id);

/** النقاط التي تُحسب في المجموع (الفصل الحالي) */
export const semesterPoints = <T extends PointLike>(rows: T[] | null | undefined, semesters: SemesterLike[] | null | undefined): T[] => {
  const current = currentSemesterOf(semesters);
  return (rows || []).filter(r => inSemester(r, current));
};

export const sumPoints = (rows: PointLike[] | null | undefined): number =>
  (rows || []).reduce((a, r) => a + (Number(r.points) || 0), 0);

/** مجموع نقاط الفصل الحالي */
export const semesterTotal = (rows: PointLike[] | null | undefined, semesters: SemesterLike[] | null | undefined): number =>
  sumPoints(semesterPoints(rows, semesters));
