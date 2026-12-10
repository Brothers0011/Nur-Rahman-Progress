/**
 * تقرير التسميع الفردي لأهل الطالب (طلب المعلم 2026-12-09).
 * بعد أن يحفظ المعلم تسميع الطالب في الجلسة الفردية يظهر التقرير وحده، ثم يرسله المعلم بضغطة.
 * كان الإشعار يُرسل وحده بعد كل حفظ، فيصل الأهلَ إشعار لكل جزء، ولا يرى المعلم ما أُرسل.
 *
 * منطق صافٍ (اختباره tests/unit/teacher-session/individualReport.test.ts).
 * إشعار الموقع بالعربية والإنجليزية كإشعارات الحلقة، ورسالة واتساب بالعربية دائماً (كمركز الإرسال).
 */
import { buildReason, type RecitationLike } from '@/domain/recitation';
import { canonicalMarkText } from '@/domain/marks';
import { formatDate, formatPoints } from '@/lib/format';

export interface IndividualReportInput {
  firstName: string;
  className: string;
  lessonDate?: string | null;
  /** تسميعات الطالب في هذا الدرس (الأقدم أولاً) */
  saved: (RecitationLike & { recitation_mark?: string | null })[];
  homework: string;
  /** مجموع نقاطه في هذا الدرس، أو null إن كان المعلم لا يعطي نقاطاً في التسميع الفردي */
  points: number | null;
}

/** سطر كل تسميع مع تقديره، مثل "حفظ: سورة الناس (ممتاز)"، والاختبار بعلامته */
export const reportItems = (saved: IndividualReportInput['saved']): string[] =>
  saved.map(r => {
    const mark = r.recitations_category === 'test' ? r.recitation_mark || '' : canonicalMarkText(r.recitation_mark) || r.recitation_mark || '';
    return mark ? `${buildReason(r)} (${mark})` : buildReason(r);
  });

const homeworkLine = (hw: string, sep: string) => hw.trim().replace(/\n+/g, sep);

export interface IndividualReport {
  title: { Ar: string; En: string };
  message: { Ar: string; En: string };
  /** رسالة واتساب جاهزة لولي الأمر */
  whatsapp: string;
}

export const buildIndividualReport = ({ firstName, className, lessonDate, saved, homework, points }: IndividualReportInput): IndividualReport => {
  const items = reportItems(saved);
  const ar: string[] = [];
  const en: string[] = [];
  if (items.length) {
    ar.push(`التسميع: ${items.join('، ')}`);
    en.push(`Recitation: ${items.join(', ')}`);
  }
  const showPoints = points !== null && points !== 0;
  if (showPoints) {
    ar.push(`النقاط: ${formatPoints(points, 'Ar')}`);
    en.push(`Points: ${formatPoints(points, 'En')}`);
  }
  if (homework.trim()) {
    ar.push(`الواجب: ${homeworkLine(homework, '، ')}`);
    en.push(`Homework: ${homeworkLine(homework, ', ')}`);
  }

  const date = lessonDate ? formatDate(lessonDate, 'Ar', 'long') : '';
  const wa: string[] = [];
  wa.push('السلام عليكم ورحمة الله وبركاته');
  wa.push(`هذا تقرير تسميع *${firstName}* اليوم${date ? ` (${date})` : ''} في ${className}:`);
  wa.push('');
  if (items.length) wa.push(`سمّع: ${items.join('، ')}`);
  if (showPoints) wa.push(`نقاطه: ${formatPoints(points, 'Ar')}`);
  if (homework.trim()) wa.push(`الواجب: ${homeworkLine(homework, '، ')}`);
  wa.push('');
  wa.push('جزاكم الله خيراً على متابعتكم.');

  return {
    title: { Ar: `تقرير التسميع: ${firstName}`, En: `Recitation report: ${firstName}` },
    message: { Ar: ar.join('. '), En: en.join('. ') },
    whatsapp: wa.join('\n'),
  };
};
