/**
 * الوصول إلى جداول Supabase من طبقة البيانات فقط.
 *
 * ملف الأنواع src/integrations/supabase/types.ts قديم: لا يعرف student_points وhomeworks وnotifications.
 * إلى أن يُولَّد من جديد (مقترح م5)، نمر عبر table() بدل تكرار "as any" في كل شاشة.
 */
import { supabase } from '@/integrations/supabase/client';

export type TableName =
  | 'recitations'
  | 'student_points'
  | 'homeworks'
  | 'attendance_lessons'
  | 'students'
  | 'classes'
  | 'parents';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const table = (name: TableName) => supabase.from(name as any) as any;

/** يرمي خطأ Supabase إن وُجد، ويعيد البيانات */
export const unwrap = <T>(res: { data: T | null; error: { message?: string } | null }): T => {
  if (res.error) throw res.error;
  return res.data as T;
};
