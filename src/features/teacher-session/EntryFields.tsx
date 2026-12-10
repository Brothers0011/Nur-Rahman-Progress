/**
 * خانة واحدة في سطر الطالب المفتوح: الحفظ أو التلاوة أو المراجعة أو الرشيدي أو الاختبار.
 * المقرر معبأ مسبقاً بما يلي آخر تسميع، فيكفي غالباً اختيار التقدير.
 * لا لوحة مفاتيح أثناء الدرس (طلب المعلم، 2026-12-10): كل رقم (الصفحة، والآية، والجزء، والدرجة، والنقاط) يُختار من قائمة
 * كما تُختار السورة، بلا أزرار ولا اختيارات زائدة على الصفحة.
 */
import { Trophy } from 'lucide-react';
import { GradeChip, GradePicker, Segmented } from '@/components/app';
import { MARK_TEXT, markKeyOfScore } from '@/domain/marks';
import { getSurah, SURAH_NAMES } from '@/domain/quran';
import { RASHIDI_PAGES, type ExamKind, type ExamTrack } from '@/domain/tracks';
import { useT } from '@/hooks/useLanguage';
import { cn } from '@/lib/utils';
import type { TranslationKey } from '@/i18n';
import type { Category, Entry, Mark, RecType } from './model';

export const CATEGORY_LABEL_KEY = {
  memorization: 'hqMemorization',
  tilawa: 'hqTilawa',
  revision: 'hqRevision',
  reading: 'hqReading',
  test: 'hqTest',
} as const satisfies Record<Category, TranslationKey>;

const START_HINT_KEY = {
  reading: 'hqStartReading',
  tilawa: 'hqStartTilawa',
  memorization: 'hqStartMemorization',
} as const satisfies Record<NonNullable<Entry['startHint']>, TranslationKey>;

const TYPE_LABEL_KEY = {
  sorah: 'hqTypeSurah',
  verses: 'hqTypeVerses',
  pages: 'hqTypePages',
} as const satisfies Record<RecType, TranslationKey>;

export const inputCls =
  'h-11 w-full rounded-control border border-border bg-surface-2 px-3 text-body text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';

interface Props {
  entry: Entry;
  pointsMap: Record<Mark, number>;
  /** بلا خانة نقاط (التسميع الفردي إن اختار المعلم ألا يعطي نقاطاً) */
  hidePoints?: boolean;
  onChange: (patch: Partial<Entry>) => void;
}

export const EntryFields = ({ entry: e, pointsMap, hidePoints, onChange }: Props) => {
  const t = useT();
  const label = t(CATEGORY_LABEL_KEY[e.category]);
  const surahSelect = (value: string, key: 'surah_name' | 'surah_name_end', placeholder: string) => (
    <select className={inputCls} value={value} aria-label={placeholder} onChange={ev => onChange({ [key]: ev.target.value })}>
      <option value="">{placeholder}</option>
      {SURAH_NAMES.map(s => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </select>
  );
  /** قائمة أرقام بدل الكتابة (رقم الجزء، ودرجة الاختبار) */
  const numberSelect = (value: string, key: 'q_start' | 'q_end' | 'score' | 'points', label: string, values: number[], cls = '') => (
    <select className={cn(inputCls, 'text-center', cls)} value={value} aria-label={label} onChange={ev => onChange({ [key]: ev.target.value })}>
      <option value="">{label}</option>
      {values.map(v => (
        <option key={v} value={String(v)}>
          {v}
        </option>
      ))}
    </select>
  );
  const JUZ = Array.from({ length: 30 }, (_, i) => i + 1);
  const SCORES = Array.from({ length: 101 }, (_, i) => 100 - i);
  const range = (from: number, to: number) => (to >= from ? Array.from({ length: to - from + 1 }, (_, i) => from + i) : []);
  const num = (v: string) => (v && !Number.isNaN(Number(v)) ? Number(v) : null);
  const pageMax = e.category === 'reading' ? RASHIDI_PAGES : 604;
  const ayahMax = getSurah(e.surah_name)?.ayahs ?? 286;
  // النقاط من 0 إلى 10 (أو أكثر إن كانت درجة التقدير أعلى في الإعدادات)
  const pointValues = range(0, Math.max(10, num(e.points) ?? 0, ...Object.values(pointsMap)));

  return (
    <div className="space-y-2.5 rounded-card border border-border bg-surface-2/60 p-3" data-testid={`entry-${e.category}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-label text-primary">{label}</span>
        {e.category === 'reading' && <span className="text-meta text-muted-foreground">{t('hqReadingRange', { n: RASHIDI_PAGES })}</span>}
        {e.category === 'test' && (
          <div className="flex flex-wrap gap-1.5">
            <Segmented<ExamKind>
              size="sm"
              label={t('hqExamKind')}
              value={e.examKind}
              onChange={v => onChange({ examKind: v })}
              options={[
                { value: 'juz', label: t('hqExamJuz') },
                { value: 'level', label: t('hqExamLevel') },
              ]}
            />
            <Segmented<ExamTrack>
              size="sm"
              label={t('hqExamTrack')}
              value={e.examTrack}
              onChange={v => onChange({ examTrack: v })}
              options={[
                { value: 'memorization', label: t('hqMemorization') },
                { value: 'tilawa', label: t('hqTilawa') },
              ]}
            />
          </div>
        )}
        {e.category !== 'reading' && e.category !== 'test' && (
          <Segmented<RecType>
            size="sm"
            label={t('hqRecType')}
            value={e.recitation_type}
            onChange={v => onChange({ recitation_type: v })}
            options={(['sorah', 'verses', 'pages'] as RecType[]).map(v => ({ value: v, label: t(TYPE_LABEL_KEY[v]) }))}
          />
        )}
      </div>

      {e.category !== 'test' && (e.hint || e.startHint) && (
        <p className="text-meta text-muted-foreground">
          {e.hint ? (
            <>
              {t('hqLastTime')} <span className="font-semibold text-foreground/80">{e.hint}</span>
            </>
          ) : (
            <span className="font-semibold text-foreground/80">{t(START_HINT_KEY[e.startHint!])}</span>
          )}
        </p>
      )}

      {e.category === 'test' && (
        <div className="grid grid-cols-2 gap-2">
          {numberSelect(e.q_start, 'q_start', e.examKind === 'level' ? t('hqFromJuz') : t('hqJuzNumber'), JUZ)}
          {e.examKind === 'level' && numberSelect(e.q_end, 'q_end', t('hqToJuz'), JUZ)}
        </div>
      )}

      {e.category !== 'test' && e.recitation_type === 'sorah' && (
        <div className="grid grid-cols-2 gap-2">
          {surahSelect(e.surah_name, 'surah_name', t('hqSurah'))}
          {surahSelect(e.surah_name_end, 'surah_name_end', t('hqToSurahOptional'))}
        </div>
      )}

      {e.category !== 'test' && e.recitation_type === 'verses' && (
        <div className="space-y-2">
          {surahSelect(e.surah_name, 'surah_name', t('hqSurah'))}
          <div className="grid grid-cols-2 gap-2">
            {numberSelect(e.q_start, 'q_start', t('hqFromAyah'), range(1, ayahMax))}
            {numberSelect(e.q_end, 'q_end', t('hqToAyah'), range(num(e.q_start) ?? 1, ayahMax))}
          </div>
        </div>
      )}

      {e.category !== 'test' && e.recitation_type === 'pages' && (
        <div className="grid grid-cols-2 gap-2">
          {numberSelect(e.q_start, 'q_start', t('hqFromPage'), range(1, pageMax))}
          {numberSelect(e.q_end, 'q_end', t('hqToPage'), range(num(e.q_start) ?? 1, pageMax))}
        </div>
      )}

      {e.category === 'test' ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-label">{t('hqScore')}</span>
          {/* العلامة تعطي التقدير والنقاط وحدها (قرار المعلم 2026-12-10) */}
          <select
            className={`${inputCls.replace('w-full', 'w-28')} text-center`}
            value={e.score}
            aria-label={t('hqOutOf100')}
            onChange={ev => {
              const score = ev.target.value;
              const mark = score === '' ? '' : MARK_TEXT[markKeyOfScore(Number(score))];
              onChange({ score, points: mark ? String(pointsMap[mark] ?? '') : '' });
            }}
          >
            <option value="">{t('hqPickScore')}</option>
            {SCORES.map(v => (
              <option key={v} value={String(v)}>
                {v}
              </option>
            ))}
          </select>
          <span className="text-body text-muted-foreground">/ 100</span>
          {e.score !== '' && <GradeChip grade={MARK_TEXT[markKeyOfScore(Number(e.score))]} />}
          {!hidePoints && (
            <label className="ms-auto flex items-center gap-1.5 text-meta text-muted-foreground">
              <Trophy className="h-4 w-4 text-gold" aria-hidden />
              {numberSelect(e.points, 'points', t('hqPoints'), pointValues, 'w-24')}
            </label>
          )}
        </div>
      ) : (
        <div className="space-y-1.5">
          {/* على الهاتف: التقديرات الخمسة في سطرها كاملاً والنقاط تحتها، فلا تنضغط الأزرار */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <GradePicker
              className="w-full sm:flex-1"
              label={t('hqGradeOf', { label })}
              value={e.mark || null}
              onChange={stored => onChange({ mark: stored ?? '', points: stored ? String(pointsMap[stored] ?? '') : '' })}
            />
            {!hidePoints && (
              <label className="flex shrink-0 items-center gap-1 self-end text-meta text-muted-foreground sm:self-auto">
                <Trophy className="h-4 w-4 text-gold" aria-hidden />
                {numberSelect(e.points, 'points', t('hqPoints'), pointValues, 'w-24')}
              </label>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default EntryFields;
