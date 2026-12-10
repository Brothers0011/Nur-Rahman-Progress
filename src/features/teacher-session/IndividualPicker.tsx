/**
 * اختيار طالب لتسميع فردي خارج يوم الحلقة (بطلب المعلم، 2026-12-07):
 * بعض الطلاب يسمّعون للمعلم وحدهم مرة أو مرتين في الأسبوع.
 */
import { useEffect, useMemo, useState } from 'react';
import { Loader2, Search, UserRound } from 'lucide-react';
import { AppDialog, EmptyState } from '@/components/app';
import { table } from '@/data/db';
import { useT } from '@/hooks/useLanguage';

export interface PickedStudent {
  className: string;
  studentNumber: number;
  name: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  classNames: string[];
  onPick: (picked: PickedStudent) => void;
}

export const IndividualPicker = ({ open, onOpenChange, classNames, onPick }: Props) => {
  const t = useT();
  const [students, setStudents] = useState<PickedStudent[] | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open || students) return;
    (async () => {
      const cls = await table('classes').select('class_name, student_numbers').in('class_name', classNames.length ? classNames : ['-']);
      const classOf = new Map<number, string>();
      (cls.data || []).forEach((c: { class_name: string; student_numbers?: number[] }) =>
        (c.student_numbers || []).forEach(n => classOf.set(n, c.class_name)),
      );
      const numbers = [...classOf.keys()];
      const st = await table('students')
        .select('student_number, username, first_name, last_name')
        .in('student_number', numbers.length ? numbers : [-1])
        .neq('status', 'archived');
      setStudents(
        (st.data || [])
          .map((s: { student_number: number; username: string; first_name?: string; last_name?: string }) => ({
            studentNumber: s.student_number,
            className: classOf.get(s.student_number) || '',
            name: s.first_name ? `${s.first_name} ${s.last_name || ''}`.trim() : s.username,
          }))
          .sort((a: PickedStudent, b: PickedStudent) => a.name.localeCompare(b.name, 'ar')),
      );
    })();
  }, [open, students, classNames]);

  const shown = useMemo(() => {
    const q = query.trim();
    return (students || []).filter(s => !q || s.name.includes(q));
  }, [students, query]);

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('individualPickTitle')}
      description={t('individualPickHint')}
      icon={UserRound}
      data-testid="individual-picker"
    >
      <div className="space-y-2">
        <label className="relative block">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            className="min-h-11 w-full rounded-control border border-border bg-surface-2 ps-9 pe-3 text-foreground"
            placeholder={t('searchStudent')}
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </label>
        {!students ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden />
          </div>
        ) : shown.length === 0 ? (
          <EmptyState title={t('noStudentsFound')} />
        ) : (
          <ul className="space-y-1.5">
            {shown.map(s => (
              <li key={s.studentNumber}>
                <button
                  type="button"
                  onClick={() => onPick(s)}
                  className="flex min-h-11 w-full items-center justify-between gap-2 rounded-control border border-border bg-surface-2 px-3 py-2 text-start transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="min-w-0 font-semibold">{s.name}</span>
                  {classNames.length > 1 && (
                    <span className="shrink-0 rounded-full bg-primary-soft px-2 py-0.5 text-meta text-primary">{s.className}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppDialog>
  );
};

export default IndividualPicker;
