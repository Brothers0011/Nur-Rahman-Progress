/**
 * التسميع ونقاطه: القراءة، والتسجيل، والحذف.
 *
 * recordRecitation وdeleteRecitation هما الطريق الوحيد لكتابة التسميع ونقاطه، تستعملهما شاشة التسميع والنافذة القديمة.
 * سبب النقاط يُختم بوسم الدرس (انظر src/domain/recitation.ts)، فحذف تسميع لا يمس نقاط أسبوع آخر.
 */
import {
  buildReason,
  pickPointsRowFor,
  recitationPointsReason,
  type LessonLike,
  type RecitationLike,
} from '@/domain/recitation';
import { table, unwrap } from './db';

/** أعمدة السجل التي تحتاجها حسابات المسار والاقتراح */
const HISTORY_COLUMNS =
  'id, lesson_id, student_number, recitations_category, recitation_type, surah_name, surah_name_end, verses_quantity, pages_quanity, recitation_mark, subject_category, notes, created_at';

/** حد السجل لكل طالب. ثلاث سنوات من الدروس الأسبوعية بثلاث خانات تقريباً */
export const HISTORY_PER_STUDENT = 400;

/**
 * سجل كل طالب على حدة (الأحدث أولاً)، بلا الاختبارات.
 * كان الاستعلام واحداً للحلقة كلها بحد مشترك، فالطالب الذي غاب نحو 6 أسابيع يخرج من السجل ويُعامل كطالب جديد.
 */
export const fetchStudentHistories = async (
  studentNumbers: number[],
  { excludeLessonId, perStudent = HISTORY_PER_STUDENT }: { excludeLessonId?: number; perStudent?: number } = {},
): Promise<Record<number, RecitationLike[]>> => {
  const results = await Promise.all(
    studentNumbers.map(async n => {
      let q = table('recitations').select(HISTORY_COLUMNS).eq('student_number', n).neq('recitations_category', 'test');
      if (excludeLessonId != null) q = q.neq('lesson_id', excludeLessonId);
      const rows = unwrap<RecitationLike[]>(await q.order('created_at', { ascending: false }).limit(perStudent));
      return [n, rows || []] as const;
    }),
  );
  return Object.fromEntries(results);
};

/* ------------------------------------------------------------------ */
/*  النقاط المرتبطة بالتسميع                                          */
/* ------------------------------------------------------------------ */

interface PointRow {
  id: string;
  points: number;
  reason: string;
  created_at?: string;
}

const POINT_COLUMNS = 'id, points, reason, created_at';

/**
 * سطر النقاط الخاص بهذا التسميع:
 * 1) بالصيغة الجديدة (السبب + وسم الدرس).
 * 2) وإلا بالصيغة القديمة (السبب وحده)، ومن يوم التسميع نفسه فقط.
 * وبين تسميعين بالنص نفسه يُختار سطر هذا التسميع وحده (pickPointsRowFor)، فلا يُحذف أبداً سطر تسميع آخر.
 */
export const findRecitationPoints = async (
  rec: RecitationLike & { student_number: number },
  lesson: LessonLike | null | undefined,
): Promise<PointRow | null> => {
  const reason = buildReason(rec);
  const similarOf = (recs: RecitationLike[] | null) => (recs || []).filter(r => buildReason(r) === reason);

  const tagged = unwrap<PointRow[]>(
    await table('student_points')
      .select(POINT_COLUMNS)
      .eq('student_number', rec.student_number)
      .eq('reason', recitationPointsReason(rec, lesson))
      .order('created_at', { ascending: true }),
  );
  if (tagged?.length) {
    const siblings =
      rec.lesson_id != null
        ? unwrap<RecitationLike[]>(
            await table('recitations').select(HISTORY_COLUMNS).eq('student_number', rec.student_number).eq('lesson_id', rec.lesson_id),
          )
        : [];
    const own = pickPointsRowFor(rec, similarOf(siblings), tagged);
    if (own) return own;
  }

  if (!rec.created_at) return null;
  const day = rec.created_at.slice(0, 10);
  const legacy = unwrap<PointRow[]>(
    await table('student_points')
      .select(POINT_COLUMNS)
      .eq('student_number', rec.student_number)
      .eq('reason', reason)
      .order('created_at', { ascending: true }),
  );
  const sameDayRows = (legacy || []).filter(p => (p.created_at || '').slice(0, 10) === day);
  if (!sameDayRows.length) return null;
  const sameDayRecs = unwrap<RecitationLike[]>(
    await table('recitations')
      .select(HISTORY_COLUMNS)
      .eq('student_number', rec.student_number)
      .gte('created_at', day)
      .lte('created_at', `${day}T23:59:59.999Z`),
  );
  return pickPointsRowFor(rec, similarOf(sameDayRecs), sameDayRows);
};

export const deleteRecitationPoints = async (
  rec: RecitationLike & { student_number: number },
  lesson: LessonLike | null | undefined,
) => {
  const row = await findRecitationPoints(rec, lesson);
  if (row) unwrap(await table('student_points').delete().eq('id', row.id));
  return row;
};

/* ------------------------------------------------------------------ */
/*  التسجيل والحذف                                                     */
/* ------------------------------------------------------------------ */

export interface RecordRecitationInput {
  lesson: LessonLike & { id: number };
  /** صف جدول recitations كما سيُحفظ (بدون lesson_id) */
  record: Record<string, unknown> & { student_number: number };
  points?: number;
  teacherId?: string | null;
  semesterId?: string | null;
}

/**
 * يحفظ تسميعاً ونقاطه. إن فشل حفظ النقاط يُحذف التسميع الذي حُفظ للتو،
 * حتى لا يبقى تسميع بلا نقاط وتؤدي إعادة المحاولة إلى تكراره.
 */
export const recordRecitation = async ({ lesson, record, points, teacherId, semesterId }: RecordRecitationInput) => {
  const payload: Record<string, unknown> = { ...record, lesson_id: lesson.id };
  if (semesterId) payload.semester_id = semesterId;
  const rec = unwrap<RecitationLike & { id: string; student_number: number }>(
    await table('recitations').insert([payload]).select().single(),
  );

  if (points && points > 0) {
    const pointsRow: Record<string, unknown> = {
      student_number: record.student_number,
      points,
      reason: recitationPointsReason(rec, lesson),
      teacher_id: teacherId ?? null,
    };
    if (semesterId) pointsRow.semester_id = semesterId;
    const { error } = await table('student_points').insert([pointsRow]);
    if (error) {
      await table('recitations').delete().eq('id', rec.id);
      throw error;
    }
  }
  return rec;
};

/** يحذف تسميعاً مع نقاطه وواجبه فقط */
export const deleteRecitation = async (
  rec: RecitationLike & { id: string | number; student_number: number },
  lesson: LessonLike | null | undefined,
  studentUuid?: string | null,
) => {
  if (studentUuid) {
    await table('homeworks')
      .delete()
      .eq('target_student_id', studentUuid)
      .filter('description', 'ilike', `%recitation_id%${rec.id}%`);
  }
  await deleteRecitationPoints(rec, lesson);
  unwrap(await table('recitations').delete().eq('id', rec.id));
};

export interface UpdateRecitationInput {
  /** التسميع كما هو محفوظ الآن */
  rec: RecitationLike & { id: string | number; student_number: number };
  lesson: LessonLike & { id: number };
  /** الأعمدة الجديدة (المقرر والتقدير والملاحظة) */
  changes: Record<string, unknown>;
  points?: number;
  teacherId?: string | null;
  semesterId?: string | null;
}

/**
 * يعدّل تسميعاً محفوظاً ونقاطه معاً (أُضيف لـ م6 بموافقة م3، 2026-12-07):
 * يجد سطر نقاط هذا التسميع قبل التعديل (لأن البحث بنص المقرر القديم)، ثم يعدّل التسميع،
 * ثم يكتب في سطر النقاط النقاط الجديدة والسبب الجديد، أو يحذفه إن صارت النقاط صفراً، أو يضيفه إن لم يكن.
 */
export const updateRecitation = async ({ rec, lesson, changes, points, teacherId, semesterId }: UpdateRecitationInput) => {
  const oldPoints = await findRecitationPoints(rec, lesson);
  const updated = unwrap<RecitationLike & { id: string; student_number: number }>(
    await table('recitations').update(changes).eq('id', rec.id).select().single(),
  );
  const reason = recitationPointsReason(updated, lesson);
  const pts = points && points > 0 ? points : 0;
  if (oldPoints) {
    if (pts > 0) unwrap(await table('student_points').update({ points: pts, reason }).eq('id', oldPoints.id));
    else unwrap(await table('student_points').delete().eq('id', oldPoints.id));
  } else if (pts > 0) {
    const pointsRow: Record<string, unknown> = {
      student_number: rec.student_number,
      points: pts,
      reason,
      teacher_id: teacherId ?? null,
    };
    if (semesterId) pointsRow.semester_id = semesterId;
    unwrap(await table('student_points').insert([pointsRow]));
  }
  return updated;
};
