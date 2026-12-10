/**
 * حساب "الأستاذ المساعد": حساب معلم محدود الصلاحيات (التسميع والحضور فقط، لحلقات المعلم فقط)
 * يُدخل إليه بمسح رمز QR من شاشة المعلم.
 *
 * اسم المستخدم = اسم مستخدم المعلم + "_HELPER"
 * رابط الدخول = /login/teacher#a=<base64(username:password)>
 * الجزء بعد # لا يُرسل إلى أي خادم، ويُحذف من شريط العنوان فور قراءته.
 */

export const HELPER_SUFFIX = '_HELPER';

export const isHelperUsername = (username?: string | null) =>
  !!username && username.toUpperCase().endsWith(HELPER_SUFFIX);

export const helperUsernameFor = (teacherUsername: string) =>
  `${teacherUsername.toUpperCase().replace(new RegExp(`${HELPER_SUFFIX}$`), '')}${HELPER_SUFFIX}`;

const toBase64Url = (text: string) =>
  btoa(unescape(encodeURIComponent(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const fromBase64Url = (b64: string) => {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  return decodeURIComponent(escape(atob(padded)));
};

export const buildHelperLoginUrl = (origin: string, username: string, password: string) =>
  `${origin}/login/teacher#a=${toBase64Url(`${username}:${password}`)}`;

/** يقرأ بيانات الدخول من رابط QR، أو null إن لم يكن رابط مساعد */
export const readHelperCredentialsFromHash = (hash: string): { username: string; password: string } | null => {
  const match = /[#&]a=([A-Za-z0-9_-]+)/.exec(hash || '');
  if (!match) return null;
  try {
    const decoded = fromBase64Url(match[1]);
    const i = decoded.indexOf(':');
    if (i <= 0) return null;
    const username = decoded.slice(0, i);
    if (!isHelperUsername(username)) return null;
    return { username, password: decoded.slice(i + 1) };
  } catch {
    return null;
  }
};

export const randomHelperPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const arr = new Uint32Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr, n => chars[n % chars.length]).join('');
};

/** صلاحيات المساعد: الحضور والتسميع فقط */
export const HELPER_PERMISSIONS = {
  can_manage_attendance: true,
  can_manage_points: false,
  can_manage_homework: false,
  can_manage_students: false,
  can_manage_classes: false,
  can_manage_permissions: false,
  can_manage_parents: false,
  can_manage_teachers: false,
  can_manage_announcements: false,
  can_manage_reports: false,
  can_manage_admin: false,
};
