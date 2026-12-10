/**
 * بيانات "بطاقة اليوم" لطالب في درس، ورسمها صورة. المالك: م7.
 * تستعملها نافذة بطاقات المعلم (StudentCardSummaryModal) وصفحة ولي الأمر (ق11) معاً، فالبطاقة واحدة.
 */
import { buildReason, describeRecitation, getCategoryLabel } from '@/domain/recitation';
import {
  CARD_HEIGHT, CARD_PRINT_SCALE, CARD_WIDTH, ensureCardFont, fitStudentCardHtml, withTextBaselineFix,
  type CardCriterion, type CardLevel, type StudentCardData,
} from '@/utils/studentCardHtml';

/* eslint-disable @typescript-eslint/no-explicit-any -- صفوف Supabase بلا أنواع مولدة */

/**
 * معايير النقاط الافتراضية التي تُسجَّل من شاشة الحلقة (تطابق CRITERION_REASON هناك).
 * إن غيّر المعلم معايير حلقته (إعدادات الحلقة) تمرّر بطاقة المعلم أسماءها بدل هذه.
 * صفحة ولي الأمر تبقى على هذه حتى تُحفظ المعايير في class_settings (docs/DATABASE_PROPOSALS.md).
 */
export const CARD_CRITERIA = ['الحضور في الوقت', 'الأدب والسلوك', 'واجب التفسير'];
/** أكثر ما تتسع له البطاقة من المعايير */
export const CARD_MAX_CRITERIA = 3;

export interface PointRow {
  points: number;
  reason: string | null;
  created_at?: string | null;
}

export interface CardLesson {
  id?: number | string;
  class_name?: string | null;
  lesson_date?: string | null;
  lesson_day?: string | null;
}

/**
 * نقاط هذا الدرس: معايير الحضور والسلوك والتفسير، ونقاط التسميع، والزيادة أو الخصم اليدوي.
 * شاشة الحلقة تختم سبب النقاط بـ "| اسم الحلقة التاريخ"، ونقاط التسميع سببها مثل "حفظ: سورة الناس".
 */
export const summarizeLessonPoints = (
  lesson: CardLesson | null | undefined,
  rows: PointRow[],
  recitations: any[],
  criteriaNames: string[] = CARD_CRITERIA,
): { criteria: CardCriterion[]; todayPoints: number } => {
  const dateText = lesson?.lesson_date ? new Date(lesson.lesson_date).toLocaleDateString('en-GB') : `#${lesson?.id}`;
  const lessonTag = `| ${lesson?.class_name || ''} ${dateText}`;
  const tagged = rows.filter(r => String(r.reason || '').endsWith(lessonTag));
  const criteria = criteriaNames.slice(0, CARD_MAX_CRITERIA).map(label => ({
    label,
    earned: tagged.some(r => r.reason === `${label} ${lessonTag}` && Number(r.points) > 0),
  }));
  let today = tagged.reduce((acc, r) => acc + (Number(r.points) || 0), 0);
  const used = new Set<PointRow>();
  for (const rec of recitations) {
    const reason = buildReason(rec);
    const day = String(rec.created_at || '').slice(0, 10);
    const match = rows.find(r => !used.has(r) && r.reason === reason && (!day || String(r.created_at || '').slice(0, 10) === day));
    if (match) {
      used.add(match);
      today += Number(match.points) || 0;
    }
  }
  return { criteria, todayPoints: today };
};

/** سطر التاريخ، مثل: "السبت | ٢٠٢٦/١١/١٤م | ٥ جمادى الآخرة ١٤٤٨ هـ" (البطاقة عربية دائماً) */
export const lessonDateLine = (lesson: CardLesson | null | undefined) => {
  const rawDate = lesson?.lesson_date ? new Date(lesson.lesson_date) : new Date();
  const hijriDate = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', { day: 'numeric', month: 'long', year: 'numeric' }).format(rawDate);
  const gregorianDate = rawDate.toLocaleDateString('ar-EG', { year: 'numeric', month: 'numeric', day: 'numeric' });
  return `${lesson?.lesson_day || 'اليوم'} | ${gregorianDate}م | ${hijriDate}`;
};

export const buildCardData = (
  lesson: CardLesson | null | undefined,
  studentName: string,
  recitations: any[],
  homework: string,
  pointRows: PointRow[],
  totalPoints: number,
  criteriaNames?: string[],
): StudentCardData => ({
  studentName,
  className: lesson?.class_name || 'حلقة القرآن الكريم',
  dateLine: lessonDateLine(lesson),
  recitations: recitations.map((r: any) => ({
    category: getCategoryLabel(r.recitations_category),
    text: describeRecitation(r),
    mark: r.recitation_mark,
  })),
  homework,
  ...summarizeLessonPoints(lesson, pointRows, recitations, criteriaNames),
  totalPoints,
});

/** يرسم البطاقة صورة (canvas) بدقة الطباعة. html2canvas يُحمَّل عند الحاجة فقط. */
export async function renderCardCanvas(data: StudentCardData, level: CardLevel, scale = CARD_PRINT_SCALE): Promise<HTMLCanvasElement> {
  const { default: html2canvas } = await import('html2canvas');
  await ensureCardFont();
  const container = document.createElement('div');
  container.style.cssText = `position:fixed;left:-9999px;top:0;width:${CARD_WIDTH}px;height:${CARD_HEIGHT}px;overflow:hidden`;
  container.innerHTML = fitStudentCardHtml(data, level);
  document.body.appendChild(container);
  try {
    if ((document as any).fonts?.ready) await (document as any).fonts.ready;
    return await withTextBaselineFix(() => html2canvas(container, {
      scale, useCORS: true, allowTaint: true, backgroundColor: null, logging: false, width: CARD_WIDTH, height: CARD_HEIGHT,
    }));
  } finally {
    document.body.removeChild(container);
  }
}
