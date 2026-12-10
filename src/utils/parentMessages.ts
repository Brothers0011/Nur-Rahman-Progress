/**
 * رسائل مركز الإرسال لأولياء الأمور: التقرير الأسبوعي، ورابط الدرس الخاص.
 * دوال صافية بلا قاعدة بيانات، يسهل اختبارها. رسالة الحساب نفسها في accountSharing.ts (buildParentMessage).
 *
 * نص الرسالة بالعربية دائماً: أولياء الأمور في المؤسسة يقرؤون العربية، ولغة واجهة المعلم لا تغيّر لغة الرسالة.
 */
import { loginLink } from './accountSharing';
import { formatDate, formatNumber, formatPoints } from '@/lib/format';

export interface ReportChild {
  name: string;
  /** حضر / غاب / غاب بعذر في آخر حصة، أو null إن لم تُسجَّل حصة */
  attendance: 'here' | 'absent' | 'excused' | 'unknown' | null;
  /** وصف آخر ما سُمِّع مع تقديره، مثل "سورة الفلق (ممتاز)" */
  lastRecitations: string[];
  /** إلى أين وصل في الحفظ */
  memorizedUpTo?: string;
  homework?: string | null;
  /** تاريخ كتابة الواجب، حتى لا يُظن القديم جديداً (ظ3) */
  homeworkDate?: string | null;
  /** تاريخ آخر درس */
  lessonDate?: string | null;
  /** "وصل إلى" في الرشيدي (مشروع اقرأ): رقم الصفحة */
  rashidiPage?: number | null;
  /** سطر "تابعوا في البيت" (ز1)، من followUpTextAr */
  followUp?: string | null;
  /** مجموع نقاط الفصل. تُرسل لولي أمر الطالب وحده في رسالة عائلته (خ2) */
  points?: number | null;
  /** نقاط آخر 7 أيام */
  weekPoints?: number | null;
}

export interface WeeklyReportInput {
  origin: string;
  parentName?: string;
  parentUsername?: string;
  children: ReportChild[];
}

const ATTENDANCE: Record<string, string> = {
  here: 'حضر',
  absent: 'غاب',
  excused: 'غاب بعذر',
};

/** المجموع بلا "+" إن كان موجباً، وبإشارة سالبة صحيحة الاتجاه إن كان سالباً */
const pointsText = (n: number) => (n < 0 ? formatPoints(n, 'Ar') : formatNumber(n, 'Ar'));

/** نص التقرير الأسبوعي: قصير، سطر لكل معلومة، ورابط الصفحة في آخره. */
export const buildWeeklyReportMessage = ({ origin, parentName, parentUsername, children }: WeeklyReportInput) => {
  const lines: string[] = [];
  lines.push(`السلام عليكم ورحمة الله وبركاته${parentName ? ' ' + parentName : ''}`);
  lines.push(children.length > 1 ? 'هذا تقرير أبنائكم هذا الأسبوع في مؤسسة نور الرحمن:' : 'هذا تقرير ابنكم هذا الأسبوع في مؤسسة نور الرحمن:');
  for (const c of children) {
    lines.push('');
    lines.push(`*${c.name}*`);
    const att = c.attendance ? ATTENDANCE[c.attendance] : '';
    const lessonDate = c.lessonDate ? formatDate(c.lessonDate, 'Ar', 'long') : '';
    if (att) lines.push(`الحضور في آخر درس${lessonDate ? ` (${lessonDate})` : ''}: ${att}`);
    if (c.lastRecitations.length) lines.push(`سمّع: ${c.lastRecitations.join('، ')}`);
    else lines.push('لم يُسجَّل له تسميع هذا الأسبوع.');
    if (c.rashidiPage) lines.push(`وصل إلى: صفحة ${c.rashidiPage} من الرشيدي`);
    else if (c.memorizedUpTo) lines.push(`وصل إلى: ${c.memorizedUpTo}`);
    if (c.homework) {
      const hwDate = c.homeworkDate ? formatDate(c.homeworkDate, 'Ar', 'dayMonth') : '';
      lines.push(`الواجب${hwDate ? ` (كُتب ${hwDate})` : ''}: ${c.homework}`);
    }
    if (c.followUp) lines.push(`تابعوا في البيت: ${c.followUp}`);
    if (typeof c.points === 'number' && c.points !== 0) {
      const week = typeof c.weekPoints === 'number' && c.weekPoints !== 0 ? ` (${formatPoints(c.weekPoints, 'Ar')} هذا الأسبوع)` : '';
      lines.push(`نقاطه: ${pointsText(c.points)}${week}`);
    }
  }
  if (parentUsername) {
    lines.push('');
    lines.push(`التفاصيل كاملة في صفحتكم: ${loginLink(origin, 'parent', parentUsername)}`);
  }
  lines.push('');
  lines.push('جزاكم الله خيراً على متابعتكم.');
  return lines.join('\n');
};

export interface LessonLinkInput {
  parentName?: string;
  studentName: string;
  link: string;
  /** ملاحظة اختيارية من المعلم، مثل "الآن" أو "الساعة الخامسة" */
  when?: string;
}

/** رسالة رابط الدرس الخاص (زوم أو Google Meet أو غيرهما). */
export const buildLessonLinkMessage = ({ parentName, studentName, link, when }: LessonLinkInput) => {
  const lines: string[] = [];
  lines.push(`السلام عليكم ورحمة الله وبركاته${parentName ? ' ' + parentName : ''}`);
  lines.push(`درس ${studentName} الخاص ${when?.trim() ? when.trim() : 'يبدأ الآن'} بإذن الله.`);
  lines.push(`رابط الدخول: ${link.trim()}`);
  lines.push('');
  lines.push('اضغطوا الرابط من الجوال أو الحاسوب، وتأكدوا من تشغيل الصوت.');
  return lines.join('\n');
};

/** يقبل رابط https فقط (زوم، Google Meet، Jitsi، أو أي خدمة أخرى). */
export const isLessonLink = (raw: string | null | undefined) => {
  if (!raw) return false;
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' && u.hostname.includes('.');
  } catch {
    return false;
  }
};

/** اسم الخدمة ليعرف المعلم أي رابط حفظ. */
export const lessonLinkService = (raw: string) => {
  try {
    const h = new URL(raw.trim()).hostname;
    if (h.endsWith('zoom.us')) return 'Zoom';
    if (h === 'meet.google.com') return 'Google Meet';
    if (h.includes('jit.si') || h.includes('jitsi')) return 'Jitsi';
    return h;
  } catch {
    return '';
  }
};

const LINK_KEY = 'nur-rahman.lessonLink';

/**
 * رابط الدرس الثابت للمعلم يُحفظ على جهازه (لا تعديل في قاعدة البيانات الآن).
 * حفظه في القاعدة لكل معلم مقترح في docs/DATABASE_PROPOSALS.md.
 */
export const lessonLinkStore = {
  get(teacherId: string | null | undefined): string {
    try { return localStorage.getItem(`${LINK_KEY}.${teacherId || 'me'}`) || ''; } catch { return ''; }
  },
  set(teacherId: string | null | undefined, link: string) {
    try { localStorage.setItem(`${LINK_KEY}.${teacherId || 'me'}`, link.trim()); } catch { /* المتصفح يمنع التخزين */ }
  },
};

/**
 * هواتف أولياء الأمور على جهاز المعلم (نفس مفتاح معالج حسابات الحلقة)، حتى تُطبَّق خانة parents.phone
 * المقترحة في supabase/migrations/_proposed/0003_parent_phone.sql.
 */
const PHONES_KEY = 'nur_parent_phones';
export const parentPhoneStore = {
  all(): Record<string, string> {
    try { return JSON.parse(localStorage.getItem(PHONES_KEY) || '{}'); } catch { return {}; }
  },
  set(parentId: string, phone: string) {
    try { localStorage.setItem(PHONES_KEY, JSON.stringify({ ...parentPhoneStore.all(), [parentId]: phone.trim() })); } catch { /* المتصفح يمنع التخزين */ }
  },
};
