/**
 * معايير الحلقة تحت اسم الطالب (افتراضياً: الحضور في الوقت، الأدب، واجب التفسير) ومنتقي درجتها.
 * المعايير ودرجاتها من إعدادات الحلقة، فقد تكون معياراً واحداً أو ستة، ودرجتين أو ستاً.
 * الدرجة العليا بلون ذهبي هادئ، وما دونها بلون الخطر حتى يرى المعلم الاستثناء فوراً.
 */
import { Loader2 } from 'lucide-react';
import { Segmented } from '@/components/app';
import { cn } from '@/lib/utils';
import { useFormat, useT } from '@/hooks/useLanguage';
import { levelFromPoints, topLevelOf, type CriterionDef, type LevelDef } from './criteria';
import { criterionLabel, criterionShort, levelLabel } from './criteriaLabels';
import type { Row } from './model';

/** لون كل درجة في المنتقي: العليا أساسية، والدنيا خطر، وما بينهما تنبيه */
const toneOf = (i: number, n: number) => (i === 0 ? 'primary' : i === n - 1 ? 'danger' : 'warning');

interface Props {
  row: Row;
  criteria: CriterionDef[];
  /** "رقم الطالب:المعيار" المفتوح لاختيار درجته */
  picking: string | null;
  busy: string | null;
  onPick: (id: string | null) => void;
  onGrade: (c: CriterionDef, level: LevelDef | null) => void;
}

export const CriteriaChips = ({ row, criteria, picking, busy, onPick, onGrade }: Props) => {
  const t = useT();
  const fmt = useFormat();
  if (criteria.length === 0) return null;
  return (
    <div className="space-y-1.5">
      <div className={cn('grid gap-1.5', criteria.length === 1 ? 'grid-cols-1' : criteria.length === 2 || criteria.length === 4 ? 'grid-cols-2' : 'grid-cols-3')}>
        {criteria.map(c => {
          const got = row.bonus[c.id];
          const level = got ? levelFromPoints(c, got.points) : null;
          const id = `${row.student_number}:${c.id}`;
          const isPicking = picking === id;
          return (
            <button
              key={c.id}
              type="button"
              data-testid={`crit-${c.id}`}
              disabled={!!busy}
              aria-expanded={isPicking}
              onClick={() => onPick(isPicking ? null : id)}
              className={cn(
                'min-h-11 min-w-0 rounded-control border px-1.5 py-1 text-center leading-tight transition-colors disabled:opacity-60',
                !got
                  ? 'border-dashed border-border text-muted-foreground hover:bg-muted'
                  : level?.id === topLevelOf(c).id
                    ? 'border-gold/40 bg-gold/10 text-warning'
                    : 'border-danger/40 bg-danger/10 text-danger',
                isPicking && 'ring-2 ring-primary/40',
              )}
            >
              <span className="block truncate text-meta opacity-80">{criterionShort(t, c)}</span>
              <span className="block truncate text-meta font-bold">
                {busy === id ? (
                  <Loader2 className="inline h-3 w-3 animate-spin" aria-hidden />
                ) : got && level ? (
                  `${levelLabel(t, level)} ${fmt.points(got.points)}`
                ) : (
                  t('critNotGraded')
                )}
              </span>
            </button>
          );
        })}
      </div>
      {criteria.map(c => {
        if (picking !== `${row.student_number}:${c.id}`) return null;
        const got = row.bonus[c.id];
        const current = got ? levelFromPoints(c, got.points).id : null;
        return (
          <div key={c.id} data-testid="crit-picker" className="flex flex-wrap items-center gap-1.5 rounded-control border border-border bg-surface-2 p-2">
            <span className="me-1 text-meta font-bold text-muted-foreground">{criterionLabel(t, c)}:</span>
            <Segmented<string>
              label={criterionLabel(t, c)}
              className={c.levels.length > 3 ? 'w-full' : undefined}
              columns={c.levels.length > 3 ? Math.ceil(c.levels.length / 2) : undefined}
              value={current}
              onChange={levelId => onGrade(c, levelId == null ? null : c.levels.find(l => l.id === levelId) ?? null)}
              options={c.levels.map((level, i) => ({
                value: level.id,
                label: `${levelLabel(t, level)} ${fmt.points(level.points)}`,
                tone: toneOf(i, c.levels.length),
              }))}
            />
            {got && (
              <button type="button" onClick={() => onGrade(c, null)} className="min-h-11 rounded-full px-3 text-meta text-muted-foreground hover:bg-muted">
                {t('critClear')}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default CriteriaChips;
