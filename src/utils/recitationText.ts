/**
 * انتقل إلى src/domain/. هذا الملف يبقى ليعمل الكود القديم الذي يستورد منه، فلا تضف إليه شيئاً.
 * الجديد يستورد من '@/domain/recitation' و'@/domain/quran'.
 */
export { SURAH_NAMES, normalizeSurahName, getSurah as getSurahByName } from '@/domain/quran';
export {
  RECITATION_CATEGORY_LABELS,
  getCategoryLabel,
  buildReason,
  describeRecitation,
  suggestNextStart,
} from '@/domain/recitation';
export type { SuggestedStart } from '@/domain/recitation';
