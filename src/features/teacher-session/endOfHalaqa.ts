/**
 * إشعار واحد لكل عائلة في نهاية الحلقة، بدل إشعار لكل ضغطة (موجز م6، البند 6).
 * كانت الشاشة ترسل إشعاراً لكل تغيير حضور وآخر لكل تسميع، فيصل ولي الأمر خمسة إشعارات في ساعة.
 * الآن: عند "إنهاء الحلقة" يُبنى لكل طالب ملخص واحد، ولكل ولي أمر ملخص واحد يجمع أبناءه في الحلقة.
 *
 * منطق صافٍ (اختباره tests/unit/teacher-session/endOfHalaqa.test.ts). النص عربي وإنجليزي كإشعارات الموقع الأخرى.
 */
import { buildReason, type RecitationLike } from '@/domain/recitation';
import type { Attendance } from './model';

export interface SummaryStudent {
  uuid: string;
  parent_id: string | null;
  first_name: string;
  attendance: Attendance;
  saved: RecitationLike[];
  savedHomework: string;
}

export interface HalaqaNotification {
  user_id: string;
  title: { Ar: string; En: string };
  message: { Ar: string; En: string };
  type: 'recitation' | 'attendance';
  section_id: 'recitation' | 'attendance';
}

const ATTENDANCE_AR: Record<Exclude<Attendance, null>, string> = { present: 'حاضر', absent: 'غائب', excused: 'معذور' };
const ATTENDANCE_EN: Record<Exclude<Attendance, null>, string> = { present: 'present', absent: 'absent', excused: 'excused' };

/** هل للطالب شيء يُبلَّغ عنه؟ (من لم يُسجَّل حضوره ولم يسمّع لا يُرسل له شيء) */
const hasNews = (s: SummaryStudent) => s.attendance !== null || s.saved.length > 0;

/** سطر الطالب: الحضور، ثم ما سمّعه، ثم الواجب */
export const studentLine = (s: SummaryStudent) => {
  const ar: string[] = [];
  const en: string[] = [];
  if (s.attendance) {
    ar.push(`الحضور: ${ATTENDANCE_AR[s.attendance]}`);
    en.push(`Attendance: ${ATTENDANCE_EN[s.attendance]}`);
  }
  if (s.saved.length > 0) {
    const recs = s.saved.map(r => buildReason(r)).join('، ');
    ar.push(`التسميع: ${recs}`);
    en.push(`Recitation: ${recs}`);
  }
  if (s.savedHomework.trim()) {
    ar.push(`الواجب: ${s.savedHomework.trim().replace(/\n+/g, '، ')}`);
    en.push(`Homework: ${s.savedHomework.trim().replace(/\n+/g, ', ')}`);
  }
  return { Ar: ar.join('. '), En: en.join('. ') };
};

/**
 * الإشعارات التي تُرسل عند إنهاء الحلقة: واحد لكل طالب له حساب، وواحد لكل ولي أمر يجمع أبناءه.
 */
export const buildEndOfHalaqaNotifications = (students: SummaryStudent[], className: string): HalaqaNotification[] => {
  const out: HalaqaNotification[] = [];
  const withNews = students.filter(hasNews);
  for (const s of withNews) {
    const recited = s.saved.length > 0;
    out.push({
      user_id: s.uuid,
      title: { Ar: `ملخص الحلقة: ${className}`, En: `Halaqa summary: ${className}` },
      message: studentLine(s),
      type: recited ? 'recitation' : 'attendance',
      section_id: recited ? 'recitation' : 'attendance',
    });
  }
  const byParent = new Map<string, SummaryStudent[]>();
  for (const s of withNews) {
    if (!s.parent_id) continue;
    byParent.set(s.parent_id, [...(byParent.get(s.parent_id) || []), s]);
  }
  for (const [parentId, kids] of byParent) {
    const recited = kids.some(k => k.saved.length > 0);
    const names = kids.map(k => k.first_name).join(kids.length > 1 ? ' و' : '');
    out.push({
      user_id: parentId,
      title: { Ar: `ملخص الحلقة: ${names}`, En: `Halaqa summary: ${kids.map(k => k.first_name).join(', ')}` },
      message: {
        Ar: kids.map(k => (kids.length > 1 ? `${k.first_name}: ${studentLine(k).Ar}` : studentLine(k).Ar)).join('\n'),
        En: kids.map(k => (kids.length > 1 ? `${k.first_name}: ${studentLine(k).En}` : studentLine(k).En)).join('\n'),
      },
      type: recited ? 'recitation' : 'attendance',
      section_id: recited ? 'recitation' : 'attendance',
    });
  }
  return out;
};
