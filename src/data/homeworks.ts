/**
 * واجبات درس معيّن.
 * الواجب يحفظ رقم درسه داخل وصفه (JSON فيه lesson_id)، فالبحث في القاعدة بـ ilike تقريبي:
 * النمط `%lesson_id%1%` يطابق الدروس 1 و11 و12 و100... (فحص 2026-12-10).
 * لذلك نبحث بالنمط الواسع ثم نُبقي ما رقمه مطابق تماماً بعد قراءة الوصف.
 */

/** نمط البحث الواسع في القاعدة (يجب أن يتبعه onlyLessonHomeworks) */
export const lessonHomeworkPattern = (lessonId: number | string) => `%lesson_id%${lessonId}%`;

/** هل هذا الواجب لهذا الدرس بالضبط؟ */
export const isLessonHomework = (row: { description?: string | null } | null | undefined, lessonId: number | string): boolean => {
  if (!row?.description) return false;
  try {
    const parsed = JSON.parse(row.description);
    return parsed != null && parsed.lesson_id != null && String(parsed.lesson_id) === String(lessonId);
  } catch {
    return false;
  }
};

/** يُبقي واجبات هذا الدرس فقط من نتيجة البحث الواسع */
export const onlyLessonHomeworks = <T extends { description?: string | null }>(rows: T[] | null | undefined, lessonId: number | string): T[] =>
  (rows || []).filter(r => isLessonHomework(r, lessonId));
