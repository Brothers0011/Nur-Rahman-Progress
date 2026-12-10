/**
 * تبويب "طلابي": طلاب حلقات المعلم، مع البحث بالاسم وتصفية الحلقة، وآخر تسميع لكل طالب.
 * الضغط على الطالب يفتح ملفه.
 */
import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, Search, Users } from 'lucide-react';
import { Chip, EmptyState, ErrorState, PageHeader, PaperCard, ListSkeleton } from '@/components/app';
import { useAuth } from '@/hooks/useAuth';
import { useFormat, useT } from '@/hooks/useLanguage';
import { table, unwrap } from '@/data/db';
import { toLatinDigits } from '@/lib/format';
import { fetchClasses, myClassNamesOf } from '@/features/teacher-home/lessons';
import { useTeacherNav } from '@/features/teacher-home/nav';
import { inputCls } from '@/features/teacher-session/EntryFields';

interface StudentItem {
  student_number: number;
  name: string;
  className: string;
  lastDate: string | null;
}

const ALL = '';

export const MyStudents = () => {
  const t = useT();
  const fmt = useFormat();
  const { user } = useAuth();
  const nav = useTeacherNav();
  const [students, setStudents] = useState<StudentItem[] | null>(null);
  const [classNames, setClassNames] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [cls, setCls] = useState(ALL);

  const load = async () => {
    setError('');
    try {
      const classes = await fetchClasses();
      const mine = myClassNamesOf(user, classes);
      setClassNames(mine);
      const classOf = new Map<number, string>();
      classes.filter(c => mine.includes(c.class_name)).forEach(c => (c.student_numbers || []).forEach(n => classOf.set(n, c.class_name)));
      const numbers = [...classOf.keys()];
      const nums = numbers.length ? numbers : [-1];
      const [st, recs] = await Promise.all([
        table('students').select('student_number, username, first_name, last_name').in('student_number', nums).neq('status', 'archived'),
        table('recitations').select('student_number, created_at').in('student_number', nums).order('created_at', { ascending: false }).limit(2000),
      ]);
      const last = new Map<number, string>();
      (unwrap<{ student_number: number; created_at: string }[]>(recs) || []).forEach(r => {
        if (!last.has(r.student_number)) last.set(r.student_number, r.created_at);
      });
      setStudents(
        (unwrap<{ student_number: number; username: string; first_name?: string; last_name?: string }[]>(st) || [])
          .map(s => ({
            student_number: s.student_number,
            name: s.first_name ? `${s.first_name} ${s.last_name || ''}`.trim() : s.username,
            className: classOf.get(s.student_number) || '',
            lastDate: last.get(s.student_number) || null,
          }))
          .sort((a, b) => a.className.localeCompare(b.className, 'ar') || a.name.localeCompare(b.name, 'ar')),
      );
    } catch (e) {
      setError((e as { message?: string })?.message || '');
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shown = useMemo(() => {
    const q = toLatinDigits(query.trim());
    return (students || []).filter(s => (!cls || s.className === cls) && (!q || s.name.includes(q) || String(s.student_number).includes(q)));
  }, [students, query, cls]);

  return (
    <div className="space-y-4" data-testid="my-students">
      <PageHeader
        as="h1"
        icon={Users}
        title={t('tabMyStudents')}
        description={students ? t('msCount', { n: students.length }) : undefined}
      />
      <div className="space-y-2">
        <label className="relative block">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input className={`${inputCls} ps-9`} placeholder={t('searchStudent')} aria-label={t('searchStudent')} value={query} onChange={e => setQuery(e.target.value)} />
        </label>
        {classNames.length > 1 && (
          <div className="flex flex-wrap gap-2">
            <Chip size="md" selected={cls === ALL} onClick={() => setCls(ALL)}>
              {t('logAllClasses')}
            </Chip>
            {classNames.map(c => (
              <Chip key={c} size="md" selected={cls === c} onClick={() => setCls(c)}>
                {c}
              </Chip>
            ))}
          </div>
        )}
      </div>

      {error ? (
        <ErrorState title={t('todayLoadError')} description={error} onRetry={load} retryLabel={t('hqRetry')} />
      ) : students === null ? (
        <ListSkeleton label={t('loading')} />
      ) : shown.length === 0 ? (
        <EmptyState icon={Users} title={students.length === 0 ? t('todayNoClasses') : t('noStudentsFound')} />
      ) : (
        <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {shown.map(s => (
            <li key={s.student_number}>
              <PaperCard dense interactive className="p-0" data-testid="my-student">
                <button type="button" className="flex min-h-14 w-full items-center gap-3 px-3 py-2 text-start" onClick={() => nav.student(s.student_number)}>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-body font-bold text-foreground">{s.name}</span>
                    <span className="block truncate text-meta text-muted-foreground">
                      {s.className}
                      {' · '}
                      {s.lastDate ? t('msLastRecitation', { date: fmt.date(s.lastDate) }) : t('msNoRecitation')}
                    </span>
                  </span>
                  <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground ltr:rotate-180" aria-hidden />
                </button>
              </PaperCard>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default MyStudents;
