/**
 * حساب "الأستاذ المساعد": حساب معلم محدود الصلاحيات (التسميع والحضور فقط، لحلقات المعلم فقط)
 * يُدخل إليه بمسح رمز QR من شاشة المعلم.
 *
 * اسم المستخدم = اسم مستخدم المعلم + "_HELPER"
 * رابط الدخول = /login/teacher#a=<base64(username:password)>&e=<نهاية صلاحيته>
 * الجزء بعد # لا يُرسل إلى أي خادم، ويُحذف من شريط العنوان فور قراءته.
 *
 * صلاحية الرابط حتى نهاية يوم الحلقة (قرار المعلم 2026-12-06، فحص 2026-12-10 البند 🟠 3):
 * - الرابط يحمل وقت انتهائه (منتصف الليل)، وصفحة الدخول ترفضه بعده.
 * - جلسة المساعد تنتهي في منتصف الليل نفسه، لا بعد 12 شهراً.
 * - في اليوم التالي يغيّر جهاز المعلم كلمة مرور المساعد وحده (أول ما يفتح الموقع)، فلا يعمل الرابط القديم أبداً.
 * هذا يعمل على القاعدة الحالية بلا أي تعديل. الحماية الكاملة داخل القاعدة (0008 و0009 والدالة helper-access)
 * تبقى مقترحة لمسؤول الموقع، وتُغني عن هذا بعد تطبيقها.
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

/** آخر لحظة في اليوم المحلي (23:59:59.999) */
export const endOfDay = (now: Date | number = Date.now()): number => {
  const d = new Date(now);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
};

/** اليوم المحلي بصيغة YYYY-MM-DD */
export const localDay = (now: Date | number = Date.now()): string => {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const buildHelperLoginUrl = (origin: string, username: string, password: string, expiresAt: number = endOfDay()) =>
  `${origin}/login/teacher#a=${toBase64Url(`${username}:${password}`)}&e=${Math.floor(expiresAt / 1000).toString(36)}`;

export interface HelperLink {
  username: string;
  password: string;
  /** نهاية صلاحية الرابط بالمللي ثانية، أو null لرابط قديم بلا وقت (يُقبل حتى يغيّر المعلم الرمز) */
  expiresAt: number | null;
}

/** يقرأ بيانات الدخول من رابط QR، أو null إن لم يكن رابط مساعد */
export const readHelperCredentialsFromHash = (hash: string): HelperLink | null => {
  const match = /[#&]a=([A-Za-z0-9_-]+)/.exec(hash || '');
  if (!match) return null;
  try {
    const decoded = fromBase64Url(match[1]);
    const i = decoded.indexOf(':');
    if (i <= 0) return null;
    const username = decoded.slice(0, i);
    if (!isHelperUsername(username)) return null;
    const e = /[#&]e=([0-9a-z]+)/.exec(hash);
    const secs = e ? parseInt(e[1], 36) : NaN;
    return { username, password: decoded.slice(i + 1), expiresAt: Number.isFinite(secs) ? secs * 1000 : null };
  } catch {
    return null;
  }
};

export const isHelperLinkExpired = (link: Pick<HelperLink, 'expiresAt'>, now: number = Date.now()) =>
  link.expiresAt !== null && now > link.expiresAt;

/**
 * يوم آخر رابط أنشأه هذا الجهاز للمساعد. إن كان قبل اليوم، يغيّر جهاز المعلم كلمة المرور وحده
 * (TodayHome عند الفتح، والنافذة عند عرض الرمز)، فيتوقف رابط الأمس.
 * لا يُحفظ هنا أي سر: اليوم فقط.
 */
const ISSUED_KEY = 'nur-rahman.helperLinkDay';
export const helperLinkDay = {
  get(username: string): string | null {
    try {
      const all = JSON.parse(localStorage.getItem(ISSUED_KEY) || '{}');
      return typeof all[username] === 'string' ? all[username] : null;
    } catch {
      return null;
    }
  },
  set(username: string, day: string = localDay()) {
    try {
      const all = JSON.parse(localStorage.getItem(ISSUED_KEY) || '{}');
      localStorage.setItem(ISSUED_KEY, JSON.stringify({ ...all, [username]: day }));
    } catch {
      /* المتصفح يمنع التخزين */
    }
  },
};

/** هل يجب تغيير رمز المساعد الآن؟ فقط إن أنشأ هذا الجهاز رابطاً في يوم سابق */
export const helperLinkIsStale = (issuedDay: string | null, today: string = localDay()) => !!issuedDay && issuedDay < today;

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
