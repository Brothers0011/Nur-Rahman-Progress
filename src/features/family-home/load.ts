/**
 * تحميل ملخصات الأبناء وقائمة أبناء ولي الأمر من القاعدة. المالك: م7.
 * القراءة فقط من الجداول الموجودة (لا تغيير في قاعدة البيانات).
 */
import { supabase } from '@/integrations/supabase/client';
import { buildChildSummaries, type Child, type ChildSummary } from './summary';

/* eslint-disable @typescript-eslint/no-explicit-any -- جداول بلا أنواع مولدة */

export async function loadChildSummaries(children: Child[], now: Date = new Date()): Promise<ChildSummary[]> {
  if (children.length === 0) return [];
  const numbers = children.map(c => c.student_number);
  const ids = children.map(c => c.id);
  const classes = Array.from(new Set(children.map(c => c.class_name).filter(Boolean)));

  const safe = async <T,>(p: PromiseLike<{ data: T | null; error: any }>): Promise<T | null> => {
    try {
      const { data, error } = await p;
      if (error) { console.warn('family summary query failed', error.message || error); return null; }
      return data;
    } catch (e) { console.warn('family summary query failed', e); return null; }
  };

  const [recs, hwOwn, hwClass, points, lessons, semesters] = await Promise.all([
    safe<any[]>(supabase.from('recitations').select('*').in('student_number', numbers).order('created_at', { ascending: false }).limit(300)),
    safe<any[]>((supabase.from('homeworks' as any) as any).select('*').in('target_student_id', ids).order('created_at', { ascending: false }).limit(50)),
    classes.length
      ? safe<any[]>((supabase.from('homeworks' as any) as any).select('*').in('target_class', classes).is('target_student_id', null).order('created_at', { ascending: false }).limit(20))
      : Promise.resolve([] as any[]),
    safe<any[]>((supabase.from('student_points' as any) as any).select('*').in('student_number', numbers).order('created_at', { ascending: false })),
    classes.length
      ? safe<any[]>(supabase.from('attendance_lessons').select('*').in('class_name', classes).order('lesson_date', { ascending: false }).limit(40))
      : Promise.resolve([] as any[]),
    safe<any[]>(supabase.from('semesters' as any).select('*') as any),
  ]);

  return buildChildSummaries(children, {
    recs,
    homeworks: [...(hwOwn || []), ...(hwClass || [])],
    points,
    lessons,
    semesters,
  }, now);
}

/** أبناء ولي الأمر (بلا المؤرشفين). يرمي خطأ عند فشل الاتصال، حتى لا يبدو كأن الحساب بلا أبناء. */
export async function loadParentChildren(parentId: string): Promise<Child[]> {
  const { data, error } = await supabase
    .from('students')
    .select('id, student_number, first_name, last_name, class_name, status')
    .eq('parent_id', parentId)
    .order('first_name');
  if (error) throw error;
  return ((data || []) as Child[]).filter(c => c.status !== 'archived');
}
