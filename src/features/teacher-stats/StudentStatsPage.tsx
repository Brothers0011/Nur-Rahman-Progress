/**
 * إحصائيات طلاب حلقة خلال فترة، مع تنزيلها ملف Excel (CSV).
 * صفحة مستقلة من "المزيد" مثل بقية الأقسام (كانت نافذة منبثقة).
 * المعلم يرى حلقاته، والمدير كل الحلقات.
 */
import { useEffect, useMemo, useState } from 'react';
import { BarChart3, Download, Trophy } from 'lucide-react';
import { Chip, EmptyState, ErrorState, ListSkeleton, PageHeader, PaperCard, Segmented, StatTile } from '@/components/app';
import { useAuth } from '@/hooks/useAuth';
import { fetchClasses, myClassNamesOf } from '@/features/teacher-home/lessons';
import { Button } from '@/components/ui/button';
import { table } from '@/data/db';
import { useLanguage, useT } from '@/hooks/useLanguage';
import { formatDate, formatNumber, formatPercent, formatPoints } from '@/lib/format';
import {
  computeStudentStats,
  isoDay,
  periodStart,
  summarize,
  toCsv,
  type PeriodKey,
  type StatsLesson,
  type StudentStats,
} from './stats';

interface Loaded {
  rows: StudentStats[];
  lessons: StatsLesson[];
}

const PERIODS: PeriodKey[] = ['month', 'quarter', 'year'];

export const StudentStatsPage = () => {
  const t = useT();
  const { language } = useLanguage();
  const { user } = useAuth();
  const [classNames, setClassNames] = useState<string[] | null>(null);
  const open = true;

  useEffect(() => {
    fetchClasses()
      .then(classes =>
        setClassNames(user?.can_manage_admin === true ? classes.map(c => c.class_name).filter(Boolean) : myClassNamesOf(user, classes)),
      )
      .catch(() => setClassNames([]));
  }, [user]);

  const [period, setPeriod] = useState<PeriodKey>('month');
  const [className, setClassName] = useState('');
  const [data, setData] = useState<Loaded | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!className && classNames?.[0]) setClassName(classNames[0]);
  }, [classNames, className]);

  const from = useMemo(() => periodStart(period), [period]);

  useEffect(() => {
    if (!open || !className) return;
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError('');
      try {
        const fromDay = isoDay(from);
        const cls = await table('classes').select('student_numbers').eq('class_name', className).single();
        if (cls.error) throw cls.error;
        const numbers: number[] = cls.data?.student_numbers || [];
        const ids = numbers.length ? numbers : [-1];
        const [studentsRes, lessonsRes, recsRes, pointsRes] = await Promise.all([
          table('students')
            .select('student_number, username, first_name, last_name')
            .in('student_number', ids)
            .neq('status', 'archived'),
          table('attendance_lessons')
            .select('id, lesson_date, students_here, students_absent, students_excused')
            .eq('class_name', className)
            .gte('lesson_date', fromDay),
          table('recitations')
            .select('student_number, recitations_category, recitation_type, surah_name, surah_name_end, verses_quantity, pages_quanity, recitation_mark, created_at')
            .in('student_number', ids)
            .gte('created_at', fromDay)
            .order('created_at', { ascending: false })
            .limit(10000),
          table('student_points').select('student_number, points').in('student_number', ids).gte('created_at', fromDay).limit(20000),
        ]);
        for (const r of [studentsRes, lessonsRes, recsRes, pointsRes]) if (r.error) throw r.error;
        const students = (studentsRes.data || [])
          .map((s: { student_number: number; username: string; first_name?: string; last_name?: string }) => ({
            student_number: s.student_number,
            name: s.first_name ? `${s.first_name} ${s.last_name || ''}`.trim() : s.username,
          }))
          .sort((a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'ar'));
        const lessons: StatsLesson[] = lessonsRes.data || [];
        if (!cancelled) setData({ rows: computeStudentStats(students, lessons, recsRes.data || [], pointsRes.data || []), lessons });
      } catch (e) {
        console.error(e);
        if (!cancelled) setError(t('statsLoadError'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, className, from]);

  const summary = data ? summarize(data.rows, data.lessons) : null;
  const pct = (v: number | null) => (v === null ? '-' : formatPercent(v, language));
  const num = (v: number | null) => (v === null ? '-' : formatNumber(v, language));

  const download = () => {
    if (!data) return;
    const header = [
      t('statsName'), t('statsPresent'), t('statsAbsent'), t('statsExcused'), t('statsAttendance'),
      t('statsRecitations'), t('statsMemorization'), t('statsTilawa'), t('statsRevision'), t('statsReading'),
      t('statsPages'), t('statsExcellent'), t('statsRetries'), t('statsTests'), t('statsTestAvg'), t('statsPoints'), t('statsLast'),
    ];
    const rows = data.rows.map(r => [
      r.name, r.present, r.absent, r.excused, r.attendanceRate === null ? '' : Math.round(r.attendanceRate * 100) + '%',
      r.recitations, r.memorization, r.tilawa, r.revision, r.reading,
      r.pages, r.excellentRate === null ? '' : Math.round(r.excellentRate * 100) + '%', r.retries, r.tests, r.testAverage, r.points, r.lastPosition,
    ]);
    const blob = new Blob([toCsv(header, rows)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${className} ${isoDay(from)} - ${isoDay(new Date())}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const waiting = classNames === null || (loading && !data);
  return (
    <div className="space-y-4" data-testid="student-stats">
      <PageHeader
        as="h1"
        icon={BarChart3}
        title={t('studentStats')}
        actions={
          <Button onClick={download} disabled={!data || loading || data.rows.length === 0} className="h-11">
            <Download className="me-2 h-4 w-4" aria-hidden />
            {t('statsDownload')}
          </Button>
        }
      />
      <div className="space-y-2">
        <Segmented<PeriodKey>
          fullWidth
          label={t('studentStats')}
          value={period}
          onChange={setPeriod}
          options={PERIODS.map(p => ({
            value: p,
            label: t(p === 'month' ? 'periodMonth' : p === 'quarter' ? 'periodQuarter' : 'periodYear'),
          }))}
        />
        {classNames && classNames.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {classNames.map(c => (
              <Chip key={c} size="md" selected={className === c} onClick={() => setClassName(c)}>
                {c}
              </Chip>
            ))}
          </div>
        )}
      </div>

      {classNames && classNames.length === 0 ? (
        <EmptyState icon={BarChart3} title={t('statsEmpty')} />
      ) : waiting ? (
        <ListSkeleton rows={6} />
      ) : error ? (
        <ErrorState title={error} />
      ) : !data || data.rows.length === 0 ? (
        <EmptyState icon={BarChart3} title={t('statsEmpty')} />
      ) : (
        <div className={loading ? 'space-y-4 opacity-60 transition-opacity' : 'space-y-4 transition-opacity'}>
          {summary && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <StatTile value={num(summary.lessons)} label={t('statsLessons')} tone="neutral" />
              <StatTile value={pct(summary.attendanceRate)} label={t('statsAttendance')} tone="success" />
              <StatTile value={num(summary.recitations)} label={t('statsRecitations')} />
              <StatTile value={formatPoints(summary.points, language)} label={t('statsPoints')} tone="gold" />
            </div>
          )}
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2" data-testid="stats-rows">
              {data.rows.map(r => (
                <PaperCard key={r.student_number} dense>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="min-w-0 font-bold">{r.name}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-bold text-warning tabular-nums" title={t('statsPoints')}>
                      <Trophy className="h-4 w-4" aria-hidden="true" />
                      {formatPoints(r.points, language)}
                    </span>
                  </div>
                  <dl className="mt-2 grid grid-cols-3 gap-x-2 gap-y-1 text-meta">
                    <div>
                      <dt className="text-muted-foreground">{t('statsAttendance')}</dt>
                      <dd className="font-semibold">
                        {pct(r.attendanceRate)}{' '}
                        <span className="text-muted-foreground">
                          ({num(r.present)}/{num(r.present + r.absent + r.excused)})
                        </span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{t('statsRecitations')}</dt>
                      <dd className="font-semibold">{num(r.recitations)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{t('statsExcellent')}</dt>
                      <dd className="font-semibold">{pct(r.excellentRate)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{t('statsPages')}</dt>
                      <dd className="font-semibold">{num(r.pages)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{t('statsRetries')}</dt>
                      <dd className="font-semibold">{num(r.retries)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{t('statsTestAvg')}</dt>
                      <dd className="font-semibold">{r.tests ? `${num(r.testAverage)} (${num(r.tests)})` : '-'}</dd>
                    </div>
                  </dl>
                  {r.lastPosition && (
                    <p className="mt-1.5 truncate text-meta text-muted-foreground">
                      {t('statsLast')}: <span className="font-semibold text-foreground">{r.lastPosition}</span>
                    </p>
                  )}
                </PaperCard>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentStatsPage;
