/**
 * خانة واحدة في سطر الطالب المفتوح: الحفظ أو التلاوة أو المراجعة أو الرشيدي أو الاختبار.
 * المقرر معبأ مسبقاً بما يلي آخر تسميع، فيكفي غالباً اختيار التقدير.
 */
import { Trophy } from 'lucide-react';
import { GradePicker, Segmented } from '@/components/app';
import { SURAH_NAMES } from '@/domain/quran';
import { RASHIDI_PAGES, type ExamKind, type ExamTrack } from '@/domain/tracks';
import { useT } from '@/hooks/useLanguage';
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
  const numberInput = (value: string, key: 'q_start' | 'q_end' | 'score' | 'points', placeholder: string, max?: number, cls = '') => (
    <input
      type="number"
      inputMode="numeric"
      min={key === 'score' || key === 'points' ? 0 : 1}
      max={max}
      className={`${inputCls} text-center ${cls}`}
      placeholder={placeholder}
      aria-label={placeholder}
      value={value}
      onChange={ev => onChange({ [key]: ev.target.value })}
    />
  );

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
          {numberInput(e.q_start, 'q_start', e.examKind === 'level' ? t('hqFromJuz') : t('hqJuzNumber'), 30)}
          {e.examKind === 'level' && numberInput(e.q_end, 'q_end', t('hqToJuz'), 30)}
        </div>
      )}

      {e.category !== 'test' && e.recitation_type === 'sorah' && (
        <div className="grid grid-cols-2 gap-2">
          {surahSelect(e.surah_name, 'surah_name', t('hqSurah'))}
          {surahSelect(e.surah_name_end, 'surah_name_end', t('hqToSurahOptional'))}
        </div>
      )}

      {e.category !== 'test' && e.recitation_type === 'verses' && (
        <div className="grid grid-cols-[2fr_1fr_1fr] gap-2">
          {surahSelect(e.surah_name, 'surah_name', t('hqSurah'))}
          {numberInput(e.q_start, 'q_start', t('hqFromAyah'))}
          {numberInput(e.q_end, 'q_end', t('hqToAyah'))}
        </div>
      )}

      {e.category !== 'test' && e.recitation_type === 'pages' && (
        <div className="grid grid-cols-2 gap-2">
          {numberInput(e.q_start, 'q_start', t('hqFromPage'), e.category === 'reading' ? RASHIDI_PAGES : 604)}
          {numberInput(e.q_end, 'q_end', t('hqToPage'), e.category === 'reading' ? RASHIDI_PAGES : 604)}
        </div>
      )}

      {e.category === 'test' ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-label">{t('hqScore')}</span>
          {numberInput(e.score, 'score', t('hqOutOf100'), 100, 'w-24')}
          <span className="text-body text-muted-foreground">/ 100</span>
          {!hidePoints && (
            <label className="ms-auto flex items-center gap-1.5 text-meta text-muted-foreground">
              <Trophy className="h-4 w-4 text-gold" aria-hidden />
              {numberInput(e.points, 'points', t('hqPoints'), undefined, 'w-16')}
            </label>
          )}
        </div>
      ) : (
        <div className="space-y-1.5">
          {!e.mark && <p className="text-meta text-muted-foreground">{t('hqPickGradeHint', { label })}</p>}
          <div className="flex items-center gap-2">
            <GradePicker
              className="flex-1"
              label={t('hqGradeOf', { label })}
              value={e.mark || null}
              onChange={stored => onChange({ mark: stored ?? '', points: stored ? String(pointsMap[stored] ?? '') : '' })}
            />
            {!hidePoints && (
              <label className="flex shrink-0 items-center gap-1 text-meta text-muted-foreground">
                <Trophy className="h-4 w-4 text-gold" aria-hidden />
                {numberInput(e.points, 'points', t('hqPoints'), undefined, 'w-14 px-1')}
              </label>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default EntryFields;
