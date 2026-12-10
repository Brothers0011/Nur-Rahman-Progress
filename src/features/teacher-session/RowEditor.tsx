/* eslint-disable @typescript-eslint/no-explicit-any -- التسميعات المحفوظة صفوف قاعدة بلا مخطط ثابت */
/**
 * محرر الطالب المفتوح: ما سُجِّل اليوم (مع التعديل والحذف)، والمشروع، والخانات، والواجب، والزيادة والخصم،
 * ثم زر "حفظ والتالي" الثابت أسفل المحرر.
 */
import { Check, Lightbulb, Loader2, Minus, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Chip, Segmented } from '@/components/app';
import { describeRecitation } from '@/domain/recitation';
import type { Project } from '@/domain/tracks';
import { gradeOf } from '@/lib/grades';
import { cn } from '@/lib/utils';
import { useFormat, useT } from '@/hooks/useLanguage';
import { CATEGORY_LABEL_KEY, EntryFields, inputCls } from './EntryFields';
import type { Category, Entry, Mark, Row, SavedRec } from './model';

interface Props {
  row: Row;
  categories: Category[];
  pointsMap: Record<Mark, number>;
  /** التسميع الفردي بلا نقاط (من الإعدادات): تُخفى خانة النقاط */
  hidePoints?: boolean;
  homework: string;
  /** يظهر زر "اقترح الواجب" (حين لا يكتبه الموقع وحده) */
  showSuggest: boolean;
  saving: boolean;
  busy: boolean;
  onPatch: (patch: Partial<Row>) => void;
  onEntry: (cat: Category, patch: Partial<Entry>) => void;
  onSuggest: () => void;
  onEdit: (rec: SavedRec) => void;
  onCancelEdit: () => void;
  onDelete: (rec: any) => void;
  onAdjust: (sign: 1 | -1) => void;
  onRemoveManual: (id: string) => void;
  onSave: () => void;
}

const catKey = (c: string) => CATEGORY_LABEL_KEY[(c as Category) in CATEGORY_LABEL_KEY ? (c as Category) : 'memorization'];

export const RowEditor = ({
  row,
  categories,
  pointsMap,
  hidePoints,
  homework,
  showSuggest,
  saving,
  busy,
  onPatch,
  onEntry,
  onSuggest,
  onEdit,
  onCancelEdit,
  onDelete,
  onAdjust,
  onRemoveManual,
  onSave,
}: Props) => {
  const t = useT();
  const fmt = useFormat();
  const iconBtn =
    'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-muted-foreground transition-colors hover:bg-muted';

  return (
    <div className="mt-2 space-y-2.5" data-testid="row-editor">
      {(row.saved.length > 0 || row.manual.length > 0 || row.savedHomework) && (
        <ul className="divide-y divide-border rounded-card border border-border bg-surface-2/60">
          {row.saved.map((rec: any) => {
            const g = gradeOf(rec.recitation_mark);
            return (
              <li key={rec.id} className="flex items-center gap-2 ps-3" data-testid="saved-rec">
                <span className="min-w-0 flex-1 text-body">
                  <span className="font-semibold">{t(catKey(rec.recitations_category))}:</span> {describeRecitation(rec)}
                </span>
                {rec.recitation_mark && (
                  <span className={cn('shrink-0 rounded-full border px-2 py-0.5 text-meta', g ? g.chipClass : 'border-border')}>
                    {rec.recitation_mark}
                  </span>
                )}
                {rec.recitations_category !== 'test' && (
                  <button type="button" className={iconBtn} aria-label={t('editSaved')} onClick={() => onEdit(rec)}>
                    <Pencil className="h-4 w-4" aria-hidden />
                  </button>
                )}
                <button type="button" className={cn(iconBtn, 'hover:text-danger')} aria-label={t('hqDelete')} onClick={() => onDelete(rec)}>
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </li>
            );
          })}
          {row.manual.map(m => (
            <li key={m.id} className="flex items-center gap-2 ps-3">
              <span className={cn('min-w-0 flex-1 text-body', m.points < 0 ? 'text-danger' : 'text-info')}>
                <span className="font-semibold">{fmt.points(m.points)}</span> {m.reason}
              </span>
              <button type="button" className={cn(iconBtn, 'hover:text-danger')} aria-label={t('hqDelete')} onClick={() => onRemoveManual(m.id)}>
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </li>
          ))}
          {row.savedHomework && (
            <li className="whitespace-pre-line px-3 py-2 text-body text-warning">
              <span className="font-semibold">{t('hqHomeworkSaved')}</span> {row.savedHomework}
            </li>
          )}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Segmented<Project>
          label={t('hqProject')}
          value={row.project}
          onChange={pj => onPatch({ project: pj })}
          options={[
            { value: 'iqra', label: t('hqProjectIqra') },
            { value: 'maher', label: t('hqProjectMaher') },
          ]}
        />
        {row.project === 'maher' && (
          <Chip size="md" tone={row.showTest ? 'warning' : 'neutral'} selected={row.showTest} onClick={() => onPatch({ showTest: !row.showTest })}>
            {row.showTest ? t('hqHideTest') : t('hqAddTest')}
          </Chip>
        )}
      </div>

      {row.editing && (
        <div className="flex items-center justify-between gap-2 rounded-control border border-primary/40 bg-primary-soft px-3 py-1.5 text-body">
          <span className="font-semibold">{t('editingNotice')}</span>
          <Button type="button" variant="secondary" className="h-11" onClick={onCancelEdit}>
            {t('cancelEdit')}
          </Button>
        </div>
      )}

      {categories.map(cat => (
        <EntryFields key={cat} entry={row.entries[cat]} pointsMap={pointsMap} hidePoints={hidePoints} onChange={patch => onEntry(cat, patch)} />
      ))}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-label" htmlFor={`hw-${row.student_number}`}>
            {t('hqHomework')}
          </label>
          {showSuggest && (
            <button type="button" className="inline-flex min-h-11 items-center gap-1 px-1 text-meta text-primary" onClick={onSuggest}>
              <Lightbulb className="h-4 w-4" aria-hidden />
              {t('hqSuggestHomework')}
            </button>
          )}
        </div>
        <textarea
          id={`hw-${row.student_number}`}
          rows={2}
          className={cn(inputCls, 'h-auto min-h-[4.5rem] py-2')}
          placeholder={t('hqHomeworkPlaceholder')}
          value={homework}
          onChange={ev => onPatch({ homework: ev.target.value, homeworkTouched: true })}
        />
        <input
          className={inputCls}
          placeholder={t('hqNotePlaceholder')}
          aria-label={t('hqNotePlaceholder')}
          value={row.notes}
          onChange={ev => onPatch({ notes: ev.target.value })}
        />
      </div>

      <div className="space-y-2 rounded-card border border-border bg-surface-2/60 p-3">
        <span className="text-label">{t('hqAdjustTitle')}</span>
        <div className="grid grid-cols-[4.5rem_1fr_auto_auto] items-center gap-1.5">
          <input
            type="number"
            min={1}
            inputMode="numeric"
            className={cn(inputCls, 'px-1 text-center')}
            placeholder={t('hqAdjustCount')}
            aria-label={t('hqAdjustCount')}
            value={row.manualPoints}
            onChange={ev => onPatch({ manualPoints: ev.target.value })}
          />
          <input
            className={inputCls}
            placeholder={t('hqAdjustReason')}
            aria-label={t('hqAdjustReason')}
            value={row.manualReason}
            onChange={ev => onPatch({ manualReason: ev.target.value })}
          />
          <Button type="button" variant="secondary" size="icon-lg" disabled={busy} aria-label={t('hqAdjustAdd')} onClick={() => onAdjust(1)}>
            <Plus aria-hidden />
          </Button>
          <Button type="button" variant="danger-outline" size="icon-lg" disabled={busy} aria-label={t('hqAdjustSubtract')} onClick={() => onAdjust(-1)}>
            <Minus aria-hidden />
          </Button>
        </div>
      </div>

      <div className="sticky bottom-2 z-10 pt-1">
        <Button className="h-12 w-full text-base shadow-e3" disabled={saving} onClick={onSave} data-testid="save-next">
          {saving ? (
            <Loader2 className="animate-spin" aria-hidden />
          ) : (
            <>
              <Check aria-hidden />
              {row.editing ? t('hqSaveEdit') : t('hqSaveNext')}
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

export default RowEditor;
