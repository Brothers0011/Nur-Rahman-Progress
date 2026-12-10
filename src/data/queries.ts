/**
 * مفاتيح React Query واستعلاماته الجاهزة لطبقة البيانات.
 * الشاشات الجديدة (م6 وم7) تقرأ من هنا بدل supabase مباشرة، وتُبطل المفتاح بعد كل كتابة.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { LessonLike, RecitationLike } from '@/domain/recitation';
import { fetchAttendance, setAttendance, type AttendanceStatus } from './attendance';
import { fetchStudentHistories } from './recitations';

/** بعد أي حفظ تسميع أو حذفه: qc.invalidateQueries({ queryKey: queryKeys.history(رقم الطالب) }) */
export const queryKeys = {
  attendance: (lessonId: number) => ['attendance', lessonId] as const,
  history: (studentNumber: number) => ['recitation-history', studentNumber] as const,
};

export const useAttendance = (lessonId: number | null | undefined, refetchInterval?: number) =>
  useQuery({
    queryKey: ['attendance', lessonId ?? null],
    queryFn: () => fetchAttendance(lessonId as number),
    enabled: lessonId != null,
    refetchInterval,
  });

export const useSetAttendance = (lessonId: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ studentNumbers, status }: { studentNumbers: number | number[]; status: AttendanceStatus }) =>
      setAttendance(lessonId, studentNumbers, status),
    onSuccess: lists => qc.setQueryData(queryKeys.attendance(lessonId), lists),
  });
};

/** سجل طالب واحد (الأحدث أولاً، بلا الاختبارات) */
export const useStudentHistory = (studentNumber: number | null | undefined) =>
  useQuery({
    queryKey: ['recitation-history', studentNumber ?? null],
    queryFn: async (): Promise<RecitationLike[]> =>
      (await fetchStudentHistories([studentNumber as number]))[studentNumber as number] || [],
    enabled: studentNumber != null,
  });

export type { LessonLike, RecitationLike };
