/**
 * واجب الدرس: شاشة مستقلة عن التسميع (طلب المعلم 2026-12-08 و2026-12-10).
 *
 * في درس التفسير (أو أي درس آخر لحلقة أخرى) لا يفتح المعلم سجلات التسميع، بل كان يكتب على ورقة
 * من حلّ الواجب ومن لم يحلّه. هنا قائمة الطلاب وحدها، ولكل طالب درجات واجب الدرس بضغطة واحدة.
 *
 * المعيار ودرجاته من "معايير الحلقة" في الإعدادات: اسمه (واجب التفسير، واجب السيرة...)، ودرجاته وأسماؤها ونقاطها.
 * فإن تغيّر الدرس غيّر المعلم الاسم والدرجات، ولا يتغير شيء هنا. والحفظ نفسه حفظ المعيار في شاشة الحلقة.
 * الحالة والحفظ في HalaqaPage (وضع view=lesson)، وهذا الملف للعرض فقط.
 */
import { ArrowLeft, BookOpenCheck, Loader2, Settings2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState, Segmented } from '@/components/app';
import { cn } from '@/lib/utils';
import { useFormat, useT } from '@/hooks/useLanguage';
import { levelFromPoints, topLevelOf, type CriterionDef, type LevelDef } from './criteria';
import { criterionLabel, levelLabel } from './criteriaLabels';
import type { Row } from './model';

/** الدرجات في سطر واحد على التابلت، وعلى سطرين في الهاتف إن زادت عن ثلاث (أصناف كاملة حتى يبنيها Tailwind) */
const COLUMNS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-2 sm:grid-cols-4',
  5: 'grid-cols-3 sm:grid-cols-5',
  6: 'grid-cols-3 sm:grid-cols-6',
};

const toneOf = (i: number, n: number) => (i === 0 ? 'primary' : i === n - 1 ? 'danger' : 'warning');

interface Props {
  className: string;
  lessonDate: string | null | undefined;
  rows: Row[];
  /** معايير الحلقة التي تُقيَّم في الدرس (كلها ما عدا الحضور في الوقت) */
  choices: CriterionDef[];
  selected: CriterionDef | null;
  busy: string | null;
  onSelect: (id: string) => void;
  onGrade: (row: Row, c: CriterionDef, level: LevelDef | null) => void;
  onGiveAll: (c: CriterionDef) => void;
  onBack: () => void;
  onOpenHalaqa: () => void;
  onSettings: () => void;
}

export const LessonHomeworkPage = (p: Props) => {
  const t = useT();
  const fmt = useFormat();
  const c = p.selected;
  const graded = c ? p.rows.filter(r => r.bonus[c.id]).length : 0;

  return (
    <div className="container mx-auto max-w-6xl px-3 pb-24 md:px-6" data-testid="lesson-homework">
      <header className="sticky top-[5.75rem] z-20 -mx-3 mb-3 border-b border-border bg-background/95 px-3 pb-2.5 pt-2 backdrop-blur-xl md:top-[7.25rem] md:-mx-6 md:px-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={p.onBack}
            aria-label={t('back')}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control border border-border bg-surface-2 text-foreground hover:bg-muted"
          >
            <ArrowLeft className="h-5 w-5 rtl:rotate-180" aria-hidden />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-h3 font-bold text-foreground md:text-h2">
              {t('lhTitle')}: {p.className}
            </h1>
            <p className="truncate text-meta text-muted-foreground">
              {p.lessonDate ? fmt.date(p.lessonDate, 'long') : ''}
              {c && p.rows.length > 0 && (
                <>
                  {' · '}
                  <span data-testid="lh-progress">{t('lhProgress', { done: graded, total: p.rows.length })}</span>
                </>
              )}
            </p>
          </div>
          <Button variant="secondary" size="icon-lg" aria-label={t('halaqaSettings')} onClick={p.onSettings}>
            <Settings2 aria-hidden />
          </Button>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {p.choices.length > 1 && (
            <Segmented<string>
              label={t('lhWhich')}
              value={c?.id ?? null}
              onChange={id => p.onSelect(id)}
              options={p.choices.map(x => ({ value: x.id, label: criterionLabel(t, x) }))}
              className="max-w-full"
            />
          )}
          {c && (
            <Button variant="secondary" className="h-11" disabled={!!p.busy} onClick={() => p.onGiveAll(c)} data-testid="lh-give-all">
              <Users aria-hidden />
              {t('lhGiveAll', { level: levelLabel(t, topLevelOf(c)) })}
            </Button>
          )}
          <Button variant="secondary" className="h-11 sm:ms-auto" onClick={p.onOpenHalaqa} data-testid="lh-open-halaqa">
            <BookOpenCheck aria-hidden />
            {t('lhOpenHalaqa')}
          </Button>
        </div>
      </header>

      {!c ? (
        <EmptyState title={t('lhNoCriterion')} description={t('lhNoCriterionHint')} />
      ) : p.rows.length === 0 ? (
        <EmptyState title={t('hqNoStudents')} />
      ) : (
        <div className="grid grid-cols-1 gap-2 md:gap-3 xl:grid-cols-2" data-testid="lh-rows">
          {p.rows.map((row, idx) => {
            const away = row.attendance === 'absent' || row.attendance === 'excused';
            const got = row.bonus[c.id];
            const current = got ? levelFromPoints(c, got.points) : null;
            const id = `${row.student_number}:${c.id}`;
            return (
              <div
                key={row.student_number}
                data-testid="lh-row"
                data-student={row.student_number}
                className={cn(
                  'rounded-card border bg-card p-2.5 shadow-e1',
                  got ? (current?.id === topLevelOf(c).id ? 'border-success/30' : 'border-warning/40') : 'border-border',
                  away && 'opacity-60',
                )}
              >
                <div className="flex min-h-9 items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-meta font-bold text-muted-foreground" aria-hidden>
                    {fmt.number(idx + 1)}
                  </span>
                  <span className="line-clamp-2 min-w-0 flex-1 text-body font-bold leading-snug text-foreground">{row.fullName}</span>
                  {p.busy === id && <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden />}
                  {away ? (
                    <span className="shrink-0 text-meta font-semibold text-muted-foreground">
                      {row.attendance === 'absent' ? t('hqAbsent') : t('hqExcused')}
                    </span>
                  ) : got && current ? (
                    <>
                      <span className="shrink-0 text-meta font-semibold text-gold">{fmt.points(got.points)}</span>
                      <button
                        type="button"
                        onClick={() => p.onGrade(row, c, null)}
                        disabled={!!p.busy}
                        className="-my-1 min-h-11 shrink-0 rounded-full px-2 text-meta text-muted-foreground hover:bg-muted"
                        aria-label={`${t('critClear')}: ${row.fullName}`}
                      >
                        {t('critClear')}
                      </button>
                    </>
                  ) : null}
                </div>
                {!away && (
                  <div className="mt-2">
                    <Segmented<string>
                      fullWidth
                      className="w-full"
                      label={`${criterionLabel(t, c)}: ${row.fullName}`}
                      columnsClassName={COLUMNS[Math.min(c.levels.length, 6)]}
                      disabled={!!p.busy}
                      value={current?.id ?? null}
                      onChange={levelId => p.onGrade(row, c, c.levels.find(l => l.id === levelId) ?? null)}
                      options={c.levels.map((level, i) => ({
                        value: level.id,
                        label: (
                          <span className="leading-tight">
                            <span className="block truncate">{levelLabel(t, level)}</span>
                            <span className="block text-meta opacity-80">{fmt.points(level.points)}</span>
                          </span>
                        ),
                        tone: toneOf(i, c.levels.length),
                      }))}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default LessonHomeworkPage;
