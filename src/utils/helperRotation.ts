/**
 * تغيير كلمة مرور الأستاذ المساعد، فيتوقف كل رابط قديم عن أي دخول جديد.
 * تستعمله نافذة المساعد (زر "رمز جديد"، والتغيير التلقائي في يوم جديد) ورئيسية المعلم عند فتحها في يوم جديد.
 * يمر عبر الدالة manage-user الحالية، فلا يحتاج أي تعديل في القاعدة.
 */
import { supabase } from '@/integrations/supabase/client';
import { helperLinkDay, helperLinkIsStale, randomHelperPassword } from './assistantAccess';

export interface HelperRow {
  id: string;
  auth_user_id?: string | null;
  username: string;
  password?: string | null;
}

const invoke = async (body: Record<string, unknown>) => {
  const { data, error } = await supabase.functions.invoke('manage-user', { body });
  const err = error || (data?.error ? new Error(data.error) : null);
  if (err) throw err;
  return data;
};

/** يغيّر كلمة المرور ويعيد الجديدة. classNames: حلقات المعلم الحالية (تُحدَّث للمساعد مع الكلمة) */
export async function rotateHelperPassword(helper: HelperRow, classNames: string[]): Promise<string> {
  const password = randomHelperPassword();
  await invoke({
    action: 'update',
    userType: 'teacher',
    recordId: helper.id,
    authUserId: helper.auth_user_id,
    userData: { username: helper.username, password, additionalFields: { classes: classNames } },
  });
  return password;
}

/**
 * عند فتح رئيسية المعلم: إن أنشأ هذا الجهاز رابط مساعد في يوم سابق، يغيّر الكلمة بصمت فيتوقف رابط الأمس.
 * لا يفعل شيئاً إن لم يُنشئ هذا الجهاز رابطاً قط، أو أُنشئ اليوم. أي خطأ يُتجاهل (يبقى الرابط منتهياً بوقته).
 */
export async function expireYesterdaysHelperLink(helperUsername: string, classNames: string[]): Promise<boolean> {
  if (!helperLinkIsStale(helperLinkDay.get(helperUsername))) return false;
  try {
    const { data } = await supabase.from('teachers').select('id, auth_user_id, username').eq('username', helperUsername).maybeSingle();
    if (!data) return false;
    await rotateHelperPassword(data as HelperRow, classNames);
    // الكلمة تغيّرت ولم يُعرض رابط جديد بعد: لا حاجة لتغييرها مرة أخرى حتى يُعرض رابط ويمر يوم
    helperLinkDay.set(helperUsername, '');
    return true;
  } catch (e) {
    console.warn('helper link rotation failed', e);
    return false;
  }
}
