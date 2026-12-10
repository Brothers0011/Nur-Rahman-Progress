/* eslint-disable @typescript-eslint/no-explicit-any -- صفوف القاعدة بلا مخطط ثابت بعد (م5) */
/**
 * عمليات صفحة الإعدادات على القاعدة. نُقلت كما هي من SettingsComponent القديم (م8)،
 * عدا "إضافة حلقات لنفسي" التي حُذفت: المدير وحده يسند الحلقات (ق13).
 */
import { supabase } from '@/integrations/supabase/client';
import { hashPassword } from '@/lib/hash';

const db = (name: string) => supabase.from(name as any) as any;

export interface ChildRow {
  id: string;
  first_name: string;
  last_name: string;
  username: string;
  birth_year: number | null;
  class_name: string | null;
  student_number: number | null;
  auth_user_id?: string | null;
}

/** حلقات المعلم: من جدول الحلقات (teacher_id) ومن مصفوفة سجله، بلا تكرار */
export const fetchTeacher = async (id: string) => {
  const [{ data: teacher, error }, { data: classes, error: cErr }] = await Promise.all([
    db('teachers').select('*').eq('id', id).single(),
    db('classes').select('class_name, teacher_id').eq('teacher_id', id),
  ]);
  if (error) throw error;
  if (cErr) throw cErr;
  const names = Array.from(
    new Set([...(teacher?.classes || []), ...((classes || []) as any[]).map(c => c.class_name)].filter(Boolean)),
  ) as string[];
  return { name: (teacher?.name || '') as string, username: (teacher?.username || '') as string, classes: names };
};

export const fetchStudent = async (id: string) => {
  const { data, error } = await db('students').select('*').eq('id', id).single();
  if (error) throw error;
  return data as ChildRow;
};

export const fetchParent = async (id: string) => {
  const [{ data: parent, error }, { data: kids, error: kErr }] = await Promise.all([
    db('parents').select('*').eq('id', id).single(),
    db('students').select('*').eq('parent_id', id),
  ]);
  if (error) throw error;
  if (kErr) throw kErr;
  return {
    name: (parent?.first_name || '') as string,
    username: (parent?.username || '') as string,
    children: ((kids || []) as ChildRow[]).filter(k => (k as any).status !== 'archived'),
  };
};

export const updateTeacherName = async (id: string, name: string) => {
  const { error } = await db('teachers').update({ name }).eq('id', id);
  if (error) throw error;
};

export type UsernameResult = 'ok' | 'taken';

/** يغيّر اسم المستخدم ويحدّث التقارير التي تحمله، ويرجع عن التغيير إن فشل تحديثها */
export const updateTeacherUsername = async (id: string, oldUsername: string, username: string): Promise<UsernameResult> => {
  const { data: existing, error: checkError } = await db('teachers').select('id').eq('username', username).neq('id', id).maybeSingle();
  if (checkError) throw checkError;
  if (existing) return 'taken';

  const { error } = await db('teachers').update({ username }).eq('id', id);
  if (error) throw error;

  const { error: reportsError } = await db('reports').update({ teacher_name: username }).eq('teacher_name', oldUsername);
  if (reportsError) {
    await db('teachers').update({ username: oldUsername }).eq('id', id);
    throw reportsError;
  }
  return 'ok';
};

/** كلمة مرور صاحب الحساب: في نظام الدخول أولاً، ثم في جدول نوعه */
export const updateOwnPassword = async (userType: 'teacher' | 'student' | 'parent', id: string, password: string) => {
  const { error: authError } = await supabase.auth.updateUser({ password });
  if (authError) throw authError;
  const tableName = userType === 'teacher' ? 'teachers' : userType === 'student' ? 'students' : 'parents';
  const { error } = await db(tableName).update({ password: await hashPassword(password), password_changed: true }).eq('id', id);
  if (error) throw error;
};

/** كلمة مرور ابن (من حساب ولي الأمر) عبر الدالة manage-user حتى تتزامن مع نظام الدخول */
export const updateChildPassword = async (authUserId: string, password: string) => {
  const { data, error } = await supabase.functions.invoke('manage-user', {
    body: { action: 'update_password', userType: 'student', authUserId, newPassword: password },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
};
