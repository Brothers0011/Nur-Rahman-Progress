/**
 * "نقاط الحلقة": نقاط كل طالب في هذا الدرس، ليضعها المعلم في الحصالات بعد الدرس (طلب المعلم، 2026-12-10).
 * تُفتح من "المزيد" في أي وقت، وتظهر وحدها بعد "إنهاء الحلقة".
 * لكل طالب رقم كبير واضح وتفصيله الصغير، وضغطة على السطر تضع علامة "وُضعت" حتى لا ينسى المعلم أين وصل.
 * الحساب في sessionPoints.ts، والعلامات على جهاز المعلم (storage.ts).
 */
import { useEffect, useMemo, useState } from 'react';
import { Check, PiggyBank } from 'lucide-react';
import { AppDialog, EmptyState, Segmented } from '@/components/app';
import { Button } from '@/components/ui/button';
import { useFormat, useT } from '@/hooks/useLanguage';
import { cn } from '@/lib/utils';
import { criterionLabel } from './criteriaLabels';
import type { CriterionDef } from './criteria';
import { sessionPointsLines, sessionTotal, type SessionPart, type SessionPointsInput, type SessionSort } from './sessionPoints';
import * as store from './storage';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lessonId: number | string;
  className: string;
  lessonDate: string | null | undefined;
  rows: SessionPointsInput[];
  criteria: CriterionDef[];
  /** بعد إنهاء الحلقة: زر "تم" يرجع إلى اليوم */
  onDone?: () => void;
}

export const SessionPointsDialog = ({ open, onOpenChange, lessonId, className, lessonDate, rows, criteria, onDone }: Props) => {
  const t = useT();
  const fmt = useFormat();
  const [sort, setSort] = useState<SessionSort>('name');
  const [done, setDone] = useState<number[]>([]);
  useEffect(() => {
    if (open) setDone(store.loadPiggyDone(lessonId));
  }, [open, lessonId]);

  const lines = useMemo(() => sessionPointsLines(rows, criteria, sort), [rows, criteria, sort]);
  const total = sessionTotal(lines);
  const withPoints = lines.filter(l => l.total !== 0);
  const doneCount = withPoints.filter(l => done.includes(l.student_number)).length;

  const toggle = (n: number) => {
    const next = done.includes(n) ? done.filter(x => x !== n) : [...done, n];
    setDone(next);
    store.savePiggyDone(lessonId, next);
  };

  const partLabel = (p: SessionPart) =>
    p.kind === 'recitation' ? t('spRecitation') : p.kind === 'manual' ? t('spManual') : criterionLabel(t, p.criterion);

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      icon={PiggyBank}
      title={t('spTitle')}
      description={`${className}${lessonDate ? ` · ${fmt.date(lessonDate, 'long')}` : ''}`}
      size="lg"
      data-testid="session-points"
      footer={
        <Button size="lg" className="w-full sm:w-auto" onClick={() => (onDone ? onDone() : onOpenChange(false))} data-testid="session-points-done">
          {t('spDone')}
        </Button>
      }
    >
      {lines.length === 0 ? (
        <EmptyState title={t('spEmpty')} />
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-control bg-primary-soft px-3 py-2 text-primary">
            <p className="text-label" data-testid="session-points-total">
              {t('spTotal', { total: fmt.number(total), n: fmt.number(withPoints.length) })}
            </p>
            {withPoints.length > 0 && <p className="text-meta">{t('spDoneCount', { done: fmt.number(doneCount), n: fmt.number(withPoints.length) })}</p>}
          </div>
          <Segmented
            size="sm"
            label={t('spSort')}
            value={sort}
            onChange={setSort}
            options={[
              { value: 'name', label: t('spSortName') },
              { value: 'points', label: t('spSortPoints') },
            ]}
          />
          <ul className="divide-y divide-border overflow-hidden rounded-card border border-border" data-testid="session-points-list">
            {lines.map(l => {
              const away = l.attendance === 'absent' || l.attendance === 'excused';
              const isDone = done.includes(l.student_number);
              const canTick = l.total !== 0;
              return (
                <li key={l.student_number}>
                  <button
                    type="button"
                    disabled={!canTick}
                    aria-pressed={canTick ? isDone : undefined}
                    onClick={() => toggle(l.student_number)}
                    className={cn(
                      'flex min-h-14 w-full items-center gap-3 px-3 py-2 text-start transition-colors',
                      canTick ? 'hover:bg-muted' : 'cursor-default',
                      isDone && 'bg-success/10',
                    )}
                    data-testid="session-points-row"
                    data-student={l.student_number}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2',
                        isDone ? 'border-success bg-success text-success-foreground' : 'border-border',
                        !canTick && 'opacity-0',
                      )}
                    >
                      {isDone && <Check className="h-4 w-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn('block break-words text-body font-semibold', away && l.total === 0 ? 'text-muted-foreground' : 'text-foreground')}>
                        {l.fullName}
                      </span>
                      <span className="block break-words text-meta text-muted-foreground">
                        {l.parts.length > 0
                          ? l.parts.map(p => `${partLabel(p)} ${fmt.number(p.points)}`).join(' · ')
                          : away
                            ? t(l.attendance === 'absent' ? 'spAbsent' : 'spExcused')
                            : t('spNone')}
                      </span>
                    </span>
                    <span
                      className={cn(
                        'shrink-0 font-display text-h2 font-bold tabular-nums',
                        l.total > 0 ? 'text-primary' : l.total < 0 ? 'text-danger' : 'text-muted-foreground',
                      )}
                      data-testid="session-points-value"
                    >
                      {fmt.number(l.total)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </AppDialog>
  );
};

export default SessionPointsDialog;
