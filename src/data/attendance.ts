/**
 * حفظ الحضور.
 *
 * الحضور محفوظ في ثلاث قوائم داخل صف الدرس (students_here, students_absent, students_excused).
 * كانت الشاشات تكتب القوائم كاملة من نسختها المحلية، فإذا سجّل المعلم والمساعد معاً محا أحدهما عمل الآخر.
 * setAttendance يقرأ القوائم من القاعدة لحظة الحفظ، ويغيّر طالباً واحداً فقط، ثم يتحقق ويعيد المحاولة.
 * الحل الذري الكامل (دالة في القاعدة أو صف لكل طالب) مقترح في م5.
 */
import { table, unwrap } from './db';

export type AttendanceStatus = 'present' | 'absent' | 'excused';

export interface AttendanceLists {
  here: number[];
  absent: number[];
  excused: number[];
}

const COLUMNS = 'students_here, students_absent, students_excused';
const KEY: Record<AttendanceStatus, keyof AttendanceLists> = { present: 'here', absent: 'absent', excused: 'excused' };

export const fetchAttendance = async (lessonId: number): Promise<AttendanceLists> => {
  const row = unwrap<{ students_here?: number[]; students_absent?: number[]; students_excused?: number[] } | null>(
    await table('attendance_lessons').select(COLUMNS).eq('id', lessonId).single(),
  );
  return {
    here: row?.students_here || [],
    absent: row?.students_absent || [],
    excused: row?.students_excused || [],
  };
};

export const statusOf = (lists: AttendanceLists, studentNumber: number): AttendanceStatus | null =>
  lists.here.includes(studentNumber)
    ? 'present'
    : lists.absent.includes(studentNumber)
      ? 'absent'
      : lists.excused.includes(studentNumber)
        ? 'excused'
        : null;

/** يضع الطلاب في القائمة المطلوبة ويحذفهم من غيرها، دون مس أي طالب آخر */
export const applyStatus = (lists: AttendanceLists, studentNumbers: number[], status: AttendanceStatus): AttendanceLists => {
  const set = new Set(studentNumbers);
  const next: AttendanceLists = {
    here: lists.here.filter(n => !set.has(n)),
    absent: lists.absent.filter(n => !set.has(n)),
    excused: lists.excused.filter(n => !set.has(n)),
  };
  next[KEY[status]].push(...studentNumbers);
  return next;
};

const MAX_TRIES = 3;

export interface SetAttendanceOptions {
  /**
   * لا يغيّر إلا من لا حالة له في القاعدة لحظة الكتابة (لزر "الباقون حاضرون"):
   * فإن سجّل جهاز آخر أحدهم غائباً في الأثناء يبقى غائباً، حتى عند إعادة المحاولة.
   */
  onlyIfUnmarked?: boolean;
}

/**
 * يسجل حالة حضور طالب أو أكثر في درس، ويعيد القوائم كما هي في القاعدة بعد الحفظ
 * (وفيها ما سجله جهاز آخر في الأثناء). يرمي خطأً إن لم تثبت الحالة بعد 3 محاولات.
 *
 * حد معروف: هذا يضيّق نافذة التعارض بين جهازين إلى أجزاء من الثانية ولا يغلقها تماماً.
 * إن قرأ الجهازان معاً ثم كتبا، قد يضيع تغيير الأول دون أن يعلم (التحقق يرى طلابه هو فقط).
 * الحل الكامل دالة set_attendance الذرية في القاعدة (مقترح م5)، وتحل محل جسم هذه الدالة وحده.
 */
export const setAttendance = async (
  lessonId: number,
  studentNumbers: number | number[],
  status: AttendanceStatus,
  { onlyIfUnmarked = false }: SetAttendanceOptions = {},
): Promise<AttendanceLists> => {
  const requested = Array.isArray(studentNumbers) ? studentNumbers : [studentNumbers];
  let lists = await fetchAttendance(lessonId);
  for (let attempt = 1; ; attempt++) {
    const targets = onlyIfUnmarked ? requested.filter(n => statusOf(lists, n) === null) : requested;
    if (targets.length === 0) return lists;
    const next = applyStatus(lists, targets, status);
    unwrap(
      await table('attendance_lessons')
        .update({ students_here: next.here, students_absent: next.absent, students_excused: next.excused })
        .eq('id', lessonId),
    );
    // تحقق: إن كتب جهاز آخر في اللحظة نفسها فوق ما كتبناه، نعيد المحاولة على أحدث نسخة
    lists = await fetchAttendance(lessonId);
    const missing = targets.filter(n => statusOf(lists, n) !== status && !(onlyIfUnmarked && statusOf(lists, n) !== null));
    if (missing.length === 0) return lists;
    if (attempt >= MAX_TRIES) throw new Error('لم يُحفظ الحضور بسبب تسجيل متزامن من جهاز آخر. حاول مرة أخرى.');
  }
};
