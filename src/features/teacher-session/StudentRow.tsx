/* eslint-disable @typescript-eslint/no-explicit-any -- التسميعات المحفوظة صفوف قاعدة بلا مخطط ثابت */
/**
 * صف الطالب في شاشة الحلقة: الاسم على سطرين، والحضور بـ Segmented (44)، وحالة التسميع، والمعايير.
 * يُضغط الاسم ليُفتح محرر التسميع تحته (children).
 * على الهاتف تُخفى شرائح المعايير في الصف المغلق حتى تظهر 6 صفوف على الأقل، وتظهر عند فتحه.
 */
import * as React from 'react';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { Chip, Segmented } from '@/components/app';
import { cn } from '@/lib/utils';
import { describeRecitation } from '@/domain/recitation';
import { describeDueExam, type DueExam } from '@/domain/tracks';
import { gradeOf } from '@/lib/grades';
import { useFormat, useT } from '@/hooks/useLanguage';
import { CATEGORY_LABEL_KEY } from './EntryFields';
import type { Attendance, Category, Row } from './model';

type Present = Exclude<Attendance, null>;

interface Props {
  row: Row;
  index: number;
  isOpen: boolean;
  isIndividual: boolean;
  due: DueExam | null;
  onToggle: () => void;
  onAttendance: (status: Present) => void;
  onDueExam: () => void;
  /** شرائح المعايير (تُعرض في الصف على التابلت، وفي المحرر على الهاتف) */
  criteria: React.ReactNode;
  children?: React.ReactNode;
}

export const StudentRow = React.forwardRef<HTMLDivElement, Props>(
  ({ row, index, isOpen, isIndividual, due, onToggle, onAttendance, onDueExam, criteria, children }, ref) => {
    const t = useT();
    const fmt = useFormat();
    const isDone = row.saved.length > 0;
    const away = row.attendance === 'absent' || row.attendance === 'excused';
    const showCriteria = !isIndividual && !away;
    const pointsToday =
      Object.values(row.bonus).reduce((s, b) => s + (b?.points || 0), 0) + row.manual.reduce((s, m) => s + m.points, 0);

    return (
      <div
        ref={ref}
        data-testid="student-row"
        data-student={row.student_number}
        className={cn(
          'scroll-mt-48 rounded-card border bg-card p-2.5 shadow-e1 transition-colors md:scroll-mt-56',
          isOpen ? 'border-primary/50 ring-1 ring-primary/20 md:col-span-2' : isDone ? 'border-success/30' : 'border-border',
          away && !isOpen && 'opacity-60',
        )}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-start"
            aria-expanded={isOpen}
            onClick={onToggle}
          >
            <span
              className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-meta font-bold',
                isDone ? 'bg-success text-success-foreground' : 'bg-muted text-muted-foreground',
              )}
              aria-hidden
            >
              {isDone ? <Check className="h-4 w-4" /> : fmt.number(index + 1)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-body font-bold leading-snug text-foreground">{row.fullName}</span>
              {/* سطر صغير تحت الاسم: المشروع، والاختبار المستحق، ونقاط اليوم */}
              <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-meta">
                <span className={cn('shrink-0 font-semibold', row.project === 'iqra' ? 'text-info' : 'text-primary')}>
                  {row.project === 'iqra' ? t('hqProjectIqra') : t('hqProjectMaher')}
                </span>
                {due && (
                  <span className="truncate font-semibold text-warning" data-testid="due-badge">
                    · {describeDueExam(due)}
                  </span>
                )}
                {row.finishedIqra && <span className="truncate font-semibold text-success">· {t('hqFinishedIqra')}</span>}
                {pointsToday !== 0 && (
                  <span className="ms-auto shrink-0 font-semibold text-gold" data-testid="row-points">
                    {fmt.points(pointsToday)}
                  </span>
                )}
              </span>
            </span>
            {isOpen ? (
              <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            )}
          </button>
          {!isIndividual && (
            <Segmented<Present>
              className="shrink-0 md:[&>button]:min-h-10"
              label={t('hqAttendanceOf', { name: row.fullName })}
              value={row.attendance}
              onChange={onAttendance}
              options={[
                { value: 'present', label: t('hqPresent'), tone: 'success' },
                { value: 'absent', label: t('hqAbsent'), tone: 'danger' },
                { value: 'excused', label: t('hqExcused'), tone: 'warning' },
              ]}
            />
          )}
        </div>

        {/* ما سُمّع اليوم: على التابلت في الصف، وعلى الهاتف داخل المحرر حتى تتسع الشاشة لستة صفوف */}
        {row.saved.length > 0 && !isOpen && (
          <div className="mt-1.5 hidden flex-wrap items-center gap-1.5 text-meta md:flex">
            {row.saved.map((rec: any) => {
              const g = gradeOf(rec.recitation_mark);
              return (
                <span key={rec.id} className={cn('max-w-full truncate rounded-full border px-2 py-0.5', g ? g.chipClass : 'border-border bg-surface-2')}>
                  {t(CATEGORY_LABEL_KEY[(rec.recitations_category as Category) in CATEGORY_LABEL_KEY ? (rec.recitations_category as Category) : 'memorization'])}
                  {': '}
                  {describeRecitation(rec)}
                </span>
              );
            })}
          </div>
        )}

        {isOpen && due && (
          <Chip tone="warning" size="md" onClick={onDueExam} data-testid="due-exam" className="mt-2">
            {describeDueExam(due)}
          </Chip>
        )}

        {showCriteria && <div className={cn('mt-2', isOpen ? 'block' : 'hidden md:block')}>{criteria}</div>}

        {isOpen && children}
      </div>
    );
  },
);
StudentRow.displayName = 'StudentRow';

export default StudentRow;
