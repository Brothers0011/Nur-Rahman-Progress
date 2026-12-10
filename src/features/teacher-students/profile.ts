/**
 * حسابات ملف الطالب (منطق صافٍ، اختباره tests/unit/teacher-students/profile.test.ts):
 * - "وصل إلى": آخر موضع في كل خانة.
 * - "مراجعة قديمة" (ز5): سور حفظها الطالب ولم يُسمّعها (حفظاً أو مراجعة) منذ مدة، الأقدم أولاً،
 *   على طريقة "سبق، سبقي، منزل" في الحلقات.
 */
import { SURAH_NAMES } from '@/domain/quran';
import { isRetryMark } from '@/domain/marks';
import type { RecitationLike } from '@/domain/recitation';

type Rec = RecitationLike & { created_at?: string | null };

/** السور التي يغطيها تسميع بالسور أو بالآيات (التسميع بالصفحات لا يُعرف منه اسم السورة هنا) */
export const surahsOf = (rec: Rec): string[] => {
  if (!rec.surah_name) return [];
  if (rec.recitation_type !== 'sorah' || !rec.surah_name_end) return [rec.surah_name];
  const a = SURAH_NAMES.indexOf(rec.surah_name);
  const b = SURAH_NAMES.indexOf(rec.surah_name_end);
  if (a < 0 || b < 0) return [rec.surah_name];
  const [from, to] = a <= b ? [a, b] : [b, a];
  return SURAH_NAMES.slice(from, to + 1) as string[];
};

export interface OldReview {
  surah: string;
  /** آخر مرة سُمّعت فيها (حفظاً أو مراجعة) */
  lastSeen: string;
  days: number;
}

const DAY = 24 * 60 * 60 * 1000;

/**
 * سور حفظها الطالب (حفظ بتقدير غير "إعادة") وآخر تسميع لها (حفظ أو مراجعة بأي تقدير) أقدم من minDays.
 * الأقدم أولاً، وأقصى عدد limit.
 */
export const oldReviewList = (history: Rec[], now = new Date(), minDays = 30, limit = 8): OldReview[] => {
  const memorized = new Set<string>();
  const lastSeen = new Map<string, number>();
  for (const r of history) {
    if (r.recitations_category !== 'memorization' && r.recitations_category !== 'revision') continue;
    const time = r.created_at ? new Date(r.created_at).getTime() : NaN;
    if (Number.isNaN(time)) continue;
    for (const s of surahsOf(r)) {
      if (r.recitations_category === 'memorization' && !isRetryMark(r.recitation_mark)) memorized.add(s);
      if ((lastSeen.get(s) ?? -Infinity) < time) lastSeen.set(s, time);
    }
  }
  return [...memorized]
    .map(surah => ({ surah, time: lastSeen.get(surah)! }))
    .filter(x => now.getTime() - x.time >= minDays * DAY)
    .sort((a, b) => a.time - b.time)
    .slice(0, limit)
    .map(x => ({ surah: x.surah, lastSeen: new Date(x.time).toISOString(), days: Math.floor((now.getTime() - x.time) / DAY) }));
};

/** آخر تسميع في كل خانة (السجل الأحدث أولاً) */
export const lastByCategory = (historyNewestFirst: Rec[]) => {
  const out: Partial<Record<'memorization' | 'tilawa' | 'revision' | 'reading', Rec>> = {};
  for (const r of historyNewestFirst) {
    const c = r.recitations_category as keyof typeof out;
    if ((c === 'memorization' || c === 'tilawa' || c === 'revision' || c === 'reading') && !out[c]) out[c] = r;
  }
  return out;
};
