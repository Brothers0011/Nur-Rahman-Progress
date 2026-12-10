/* eslint-disable @typescript-eslint/no-explicit-any -- صفوف القاعدة بلا مخطط ثابت بعد (م5) */
/**
 * دروس المعلم: حلقاته، ودرس اليوم (يُفتح أو يُنشأ)، وتقدم اليوم، وإضافة الدرس وتعديله وحذفه.
 * كان هذا كله داخل AttendanceMgmt.tsx، فصار هنا لتستعمله "اليوم" و"السجل" و"طلابي".
 */
import { table, unwrap } from '@/data/db';
import { lessonHomeworkPattern, onlyLessonHomeworks } from '@/data/homeworks';
import { deleteRecitationPoints } from '@/data/recitations';
import { lessonTag } from '@/domain/recitation';
import { NO_SEMESTER } from '@/hooks/useSemesters';

export interface ClassRow {
  class_name: string;
  student_numbers?: number[] | null;
  teacher_id?: string | null;
}

export interface LessonRow {
  id: number;
  class_name: string;
  lesson_date: string;
  lesson_day?: string | null;
  semester_id?: string | null;
  students_here?: number[] | null;
  students_absent?: number[] | null;
  students_excused?: number[] | null;
  created_at?: string;
}

/**
 * اسم اليوم كما يُحفظ في lesson_day. قيمة محفوظة في القاعدة بالعربية (لا نص واجهة)،
 * والترتيب من السبت كما كان في AttendanceMgmt.
 */
export const LESSON_DAYS = ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'] as const;

const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** اسم يوم التاريخ كما يُحفظ (getDay: 0 الأحد ... 6 السبت، والقائمة تبدأ بالسبت) */
export const lessonDayOf = (date: string | Date) => {
  const d = typeof date === 'string' ? new Date(`${date.slice(0, 10)}T12:00:00`) : date;
  return LESSON_DAYS[(d.getDay() + 1) % 7];
};

/* eslint-disable-next-line @typescript-eslint/no-explicit-any -- user من useAuth بلا نوع ثابت */
type AnyUser = any;

/** حلقات هذا المعلم: المسجلة في حسابه أو التي هو مشرف عليها */
export const myClassNamesOf = (user: AnyUser, classes: ClassRow[]): string[] =>
  Array.from(
    new Set(
      [...((user?.classes as string[]) || []), ...classes.filter(c => user?.id && c.teacher_id === user.id).map(c => c.class_name)].filter(Boolean),
    ),
  );

export const fetchClasses = async (): Promise<ClassRow[]> =>
  unwrap<ClassRow[]>(await table('classes').select('class_name, student_numbers, teacher_id').order('created_at', { ascending: false })) || [];

/** درس اليوم للحلقة إن وُجد */
export const findTodayLesson = async (className: string, today = ymd(new Date())): Promise<LessonRow | null> => {
  const rows = unwrap<LessonRow[]>(
    await table('attendance_lessons')
      .select('*')
      .eq('class_name', className)
      .gte('lesson_date', today)
      .lte('lesson_date', `${today}T23:59:59`)
      .order('created_at', { ascending: false })
      .limit(1),
  );
  return rows?.[0] ?? null;
};

/** يفتح درس اليوم للحلقة، أو ينشئه (فتحه مرة ثانية في اليوم نفسه لا ينشئ درساً مكرراً) */
export const findOrCreateTodayLesson = async (className: string, semesterId: string): Promise<LessonRow> => {
  const now = new Date();
  const today = ymd(now);
  const existing = await findTodayLesson(className, today);
  if (existing) return existing;
  const insert: Record<string, unknown> = { lesson_date: today, lesson_day: lessonDayOf(now), class_name: className };
  if (semesterId && semesterId !== NO_SEMESTER) insert.semester_id = semesterId;
  return unwrap<LessonRow>(await table('attendance_lessons').insert([insert]).select().single());
};

export const fetchLesson = async (id: number): Promise<LessonRow | null> =>
  unwrap<LessonRow | null>(await table('attendance_lessons').select('*').eq('id', id).maybeSingle());

export interface TodayProgress {
  className: string;
  /** عدد طلاب الحلقة (غير المؤرشفين) */
  total: number;
  lesson: LessonRow | null;
  present: number;
  /** من سمّع في درس اليوم */
  done: number;
}

/** تقدم اليوم لكل حلقة: كم طالباً سمّع من كم (ظ2 في دراسة الزيادة والحذف) */
export const fetchTodayProgress = async (classNames: string[], classes: ClassRow[]): Promise<TodayProgress[]> => {
  if (classNames.length === 0) return [];
  const today = ymd(new Date());
  const numbersOf = (name: string) => classes.find(c => c.class_name === name)?.student_numbers || [];
  const allNumbers = classNames.flatMap(numbersOf);
  const [lessonsRes, studentsRes] = await Promise.all([
    table('attendance_lessons')
      .select('*')
      .in('class_name', classNames)
      .gte('lesson_date', today)
      .lte('lesson_date', `${today}T23:59:59`)
      .order('created_at', { ascending: false }),
    table('students')
      .select('student_number')
      .in('student_number', allNumbers.length ? allNumbers : [-1])
      .neq('status', 'archived'),
  ]);
  const lessons = unwrap<LessonRow[]>(lessonsRes) || [];
  const active = new Set((unwrap<{ student_number: number }[]>(studentsRes) || []).map(s => s.student_number));
  const lessonOf = (name: string) => lessons.find(l => l.class_name === name) ?? null;
  const ids = classNames.map(lessonOf).filter(Boolean).map(l => l!.id);
  const recs = ids.length
    ? unwrap<{ lesson_id: number; student_number: number }[]>(
        await table('recitations').select('lesson_id, student_number').in('lesson_id', ids),
      ) || []
    : [];
  return classNames.map(name => {
    const numbers = numbersOf(name).filter(n => active.has(n));
    const lesson = lessonOf(name);
    const done = lesson ? new Set(recs.filter(r => r.lesson_id === lesson.id && numbers.includes(r.student_number)).map(r => r.student_number)).size : 0;
    const present = lesson ? (lesson.students_here || []).filter(n => numbers.includes(n)).length : 0;
    return { className: name, total: numbers.length, lesson, present, done };
  });
};

/** دروس الفصل الدراسي (الأحدث أولاً) */
export const fetchLessons = async (semesterId: string): Promise<LessonRow[]> => {
  let q = table('attendance_lessons').select('*').order('lesson_date', { ascending: false }).order('created_at', { ascending: false });
  if (semesterId !== NO_SEMESTER) q = q.eq('semester_id', semesterId);
  return unwrap<LessonRow[]>(await q) || [];
};

/** إضافة درس أو تعديل تاريخه وحلقته. اليوم يُحسب من التاريخ */
export const saveLesson = async (
  input: { id?: number; lesson_date: string; class_name: string },
  semesterId: string,
): Promise<void> => {
  const row: Record<string, unknown> = {
    lesson_date: input.lesson_date,
    lesson_day: lessonDayOf(input.lesson_date),
    class_name: input.class_name,
  };
  if (input.id != null) {
    unwrap(await table('attendance_lessons').update(row).eq('id', input.id));
    return;
  }
  if (semesterId !== NO_SEMESTER) row.semester_id = semesterId;
  unwrap(await table('attendance_lessons').insert([row]));
};

/**
 * حذف درس مع كل ما يتبعه: نقاط كل تسميع (وحده، لا نقاط تسميع مشابه في درس آخر)،
 * ونقاط المعايير والزيادة والخصم الموسومة بالدرس، والواجبات، والتسميعات، ثم الدرس.
 */
export const deleteLessonCascade = async (lesson: LessonRow): Promise<void> => {
  const recs = unwrap<any[]>(await table('recitations').select('*').eq('lesson_id', lesson.id)) || [];
  for (const rec of recs) await deleteRecitationPoints(rec, lesson);
  await table('student_points').delete().like('reason', `%${lessonTag(lesson)}`);
  // واجبات هذا الدرس وحده: النمط الواسع يطابق الدروس 11 و12... أيضاً، فنحذف بالأرقام بعد التحقق
  const hwCandidates = unwrap<{ id: string; description: string | null }[]>(
    await table('homeworks').select('id, description').filter('description', 'ilike', lessonHomeworkPattern(lesson.id)),
  ) || [];
  const hwIds = onlyLessonHomeworks(hwCandidates, lesson.id).map(h => h.id);
  if (hwIds.length) unwrap(await table('homeworks').delete().in('id', hwIds));
  unwrap(await table('recitations').delete().eq('lesson_id', lesson.id));
  unwrap(await table('attendance_lessons').delete().eq('id', lesson.id));
};
