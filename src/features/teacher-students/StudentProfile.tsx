/* eslint-disable @typescript-eslint/no-explicit-any -- صفوف القاعدة بلا مخطط ثابت بعد (م5) */
/**
 * ملف الطالب (?section=student&id=<رقم الطالب>): كل ما يحتاجه المعلم عن طالب في صفحة واحدة.
 * المشروع، و"وصل إلى" في كل خانة، والاختبار المستحق، و"مراجعة قديمة" (ز5)، والاختبارات، وآخر التسميعات،
 * والحضور في آخر الدروس، وسجل النقاط. ومنه يبدأ تسميعاً فردياً بضغطة.
 */
import { useEffect, useState } from 'react';
import { BookOpen, CalendarCheck, Clock3, GraduationCap, Loader2, Trophy, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Chip, EmptyState, ErrorState, GradeChip, PageHeader, PaperCard, SectionTag, StatTile } from '@/components/app';
import { useToast } from '@/hooks/use-toast';
import { useFormat, useT } from '@/hooks/useLanguage';
import { useSemesters } from '@/hooks/useSemesters';
import { table, unwrap } from '@/data/db';
import { fetchStudentHistories } from '@/data/recitations';
import { describeRecitation, stripLessonTag, type RecitationLike } from '@/domain/recitation';
import { describeDueExam, dueExamForTrack, parseExamNote, projectFromHistory } from '@/domain/tracks';
import { statusOf } from '@/data/attendance';
import { fetchClasses, findOrCreateTodayLesson, type LessonRow } from '@/features/teacher-home/lessons';
import { useTeacherNav } from '@/features/teacher-home/nav';
import { CATEGORY_LABEL_KEY } from '@/features/teacher-session/EntryFields';
import { lastByCategory, oldReviewList } from './profile';

interface Props {
  studentNumber: number;
}

interface ProfileData {
  student: { id: string; student_number: number; name: string };
  className: string;
  history: RecitationLike[];
  tests: RecitationLike[];
  points: { id: string; points: number; reason: string; created_at: string }[];
  lessons: LessonRow[];
}

const ATT_KEY = { present: 'hqPresent', absent: 'hqAbsent', excused: 'hqExcused' } as const;
const ATT_TONE = { present: 'success', absent: 'danger', excused: 'warning' } as const;

export const StudentProfile = ({ studentNumber }: Props) => {
  const t = useT();
  const fmt = useFormat();
  const { toast } = useToast();
  const nav = useTeacherNav();
  const { selectedSemesterId } = useSemesters();
  const [data, setData] = useState<ProfileData | null>(null);
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);

  const load = async () => {
    setError('');
    try {
      const [st, classes, histories, tests, points] = await Promise.all([
        table('students').select('id, student_number, username, first_name, last_name, class_name').eq('student_number', studentNumber).limit(1),
        fetchClasses(),
        fetchStudentHistories([studentNumber]),
        table('recitations').select('*').eq('student_number', studentNumber).eq('recitations_category', 'test').order('created_at', { ascending: false }),
        table('student_points').select('id, points, reason, created_at').eq('student_number', studentNumber).order('created_at', { ascending: false }).limit(200),
      ]);
      const s = (unwrap<any[]>(st) || [])[0];
      if (!s) throw new Error(t('profileNotFound'));
      const className = classes.find(c => (c.student_numbers || []).includes(studentNumber))?.class_name || s.class_name || '';
      const lessons = className
        ? unwrap<LessonRow[]>(await table('attendance_lessons').select('*').eq('class_name', className).order('lesson_date', { ascending: false }).limit(10)) || []
        : [];
      setData({
        student: { id: s.id, student_number: s.student_number, name: s.first_name ? `${s.first_name} ${s.last_name || ''}`.trim() : s.username },
        className,
        history: histories[studentNumber] || [],
        tests: unwrap<RecitationLike[]>(tests) || [],
        points: unwrap<any[]>(points) || [],
        lessons,
      });
    } catch (e) {
      setError((e as { message?: string })?.message || '');
    }
  };

  useEffect(() => {
    setData(null);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentNumber]);

  const startIndividual = async () => {
    if (!data?.className) return;
    setStarting(true);
    try {
      const lesson = await findOrCreateTodayLesson(data.className, selectedSemesterId);
      nav.halaqa(lesson.id, studentNumber);
    } catch (e) {
      toast({ title: t('todayStartError'), description: (e as { message?: string })?.message, variant: 'destructive' });
      setStarting(false);
    }
  };

  const back = () => nav.go('my-students');

  if (error) {
    return (
      <div className="space-y-4">
        <PageHeader as="h1" title={t('profileTitle')} onBack={back} />
        <ErrorState title={t('todayLoadError')} description={error} onRetry={load} retryLabel={t('hqRetry')} />
      </div>
    );
  }
  if (!data) {
    return (
      <div className="flex justify-center py-24" role="status" aria-label={t('loading')}>
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden />
      </div>
    );
  }

  const { history, tests, points, lessons } = data;
  const project = projectFromHistory(history) || 'maher';
  const last = lastByCategory(history);
  const due =
    project === 'maher'
      ? dueExamForTrack(
          'memorization',
          history.filter(r => r.recitations_category === 'memorization'),
          tests,
        ) || dueExamForTrack('tilawa', history.filter(r => r.recitations_category === 'tilawa'), tests)
      : null;
  const review = oldReviewList(history);
  const totalPoints = points.reduce((s, p) => s + (Number(p.points) || 0), 0);
  const attended = lessons.map(l => ({
    lesson: l,
    status: statusOf({ here: l.students_here || [], absent: l.students_absent || [], excused: l.students_excused || [] }, studentNumber),
  }));
  const presentCount = attended.filter(a => a.status === 'present').length;
  const markedCount = attended.filter(a => a.status !== null).length;
  const reachedKeys = (project === 'iqra' ? (['reading'] as const) : (['memorization', 'tilawa', 'revision'] as const)).filter(k => last[k]);

  return (
    <div className="space-y-4" data-testid="student-profile">
      <PageHeader
        as="h1"
        icon={UserRound}
        title={data.student.name}
        description={data.className}
        onBack={back}
        actions={
          <Button className="h-12" disabled={starting || !data.className} onClick={startIndividual}>
            {starting ? <Loader2 className="animate-spin" aria-hidden /> : <UserRound aria-hidden />}
            {t('individualRecitation')}
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        <Chip tone={project === 'iqra' ? 'info' : 'primary'}>{project === 'iqra' ? t('hqProjectIqra') : t('hqProjectMaher')}</Chip>
        {due && <Chip tone="warning">{describeDueExam(due)}</Chip>}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <StatTile icon={Trophy} tone="gold" value={fmt.number(totalPoints)} label={t('statsPoints')} />
        <StatTile
          icon={CalendarCheck}
          tone="success"
          value={markedCount ? t('profileOf', { n: presentCount, total: markedCount }) : '—'}
          label={t('statsAttendance')}
        />
        <StatTile icon={BookOpen} tone="primary" value={fmt.number(history.length)} label={t('statsRecitations')} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <PaperCard className="space-y-3">
          <SectionTag>{t('profileReached')}</SectionTag>
          {reachedKeys.length === 0 ? (
            <p className="text-body text-muted-foreground">{t('msNoRecitation')}</p>
          ) : (
            <ul className="space-y-2">
              {reachedKeys.map(k => (
                <li key={k} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1">
                    <span className="block text-meta text-muted-foreground">{t(CATEGORY_LABEL_KEY[k])}</span>
                    <span className="block text-body font-bold text-foreground">{describeRecitation(last[k])}</span>
                    <span className="block text-meta text-muted-foreground">{fmt.date(last[k]!.created_at)}</span>
                  </span>
                  <GradeChip grade={last[k]!.recitation_mark} />
                </li>
              ))}
            </ul>
          )}
        </PaperCard>

        <PaperCard className="space-y-3" data-testid="old-review">
          <SectionTag icon={Clock3}>{t('profileOldReview')}</SectionTag>
          <p className="text-meta text-muted-foreground">{t('profileOldReviewHint')}</p>
          {review.length === 0 ? (
            <p className="text-body text-muted-foreground">{t('profileOldReviewNone')}</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {review.map(r => (
                <li key={r.surah}>
                  <Chip tone="warning">{t('profileReviewItem', { surah: r.surah, days: r.days })}</Chip>
                </li>
              ))}
            </ul>
          )}
        </PaperCard>

        <PaperCard className="space-y-3">
          <SectionTag icon={GraduationCap}>{t('statsTests')}</SectionTag>
          {tests.length === 0 ? (
            <p className="text-body text-muted-foreground">{t('profileNoTests')}</p>
          ) : (
            <ul className="divide-y divide-border">
              {tests.map(x => {
                const meta = parseExamNote(x.notes);
                const juz = (x.verses_quantity || []).filter(Boolean).join('-');
                return (
                  <li key={String(x.id)} className="flex items-center gap-2 py-2">
                    <span className="min-w-0 flex-1">
                      <span className="block text-body font-semibold">
                        {meta?.kind === 'level' ? t('hqExamLevel') : t('hqExamJuz')} {juz}
                        {meta ? ` · ${t(meta.track === 'tilawa' ? 'hqTilawa' : 'hqMemorization')}` : ''}
                      </span>
                      <span className="block text-meta text-muted-foreground">{fmt.date(x.created_at)}</span>
                    </span>
                    <span className="text-h3 font-bold text-primary">{x.recitation_mark}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </PaperCard>

        <PaperCard className="space-y-3">
          <SectionTag icon={CalendarCheck}>{t('profileAttendance')}</SectionTag>
          {attended.length === 0 ? (
            <p className="text-body text-muted-foreground">{t('logEmpty')}</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {attended.map(a => (
                <li key={a.lesson.id}>
                  <Chip tone={a.status ? ATT_TONE[a.status] : 'neutral'}>
                    {fmt.date(a.lesson.lesson_date, 'dayMonth')}: {a.status ? t(ATT_KEY[a.status]) : '—'}
                  </Chip>
                </li>
              ))}
            </ul>
          )}
        </PaperCard>

        <PaperCard className="space-y-3">
          <SectionTag icon={BookOpen}>{t('profileRecent')}</SectionTag>
          {history.length === 0 ? (
            <EmptyState title={t('msNoRecitation')} className="py-6" />
          ) : (
            <ul className="divide-y divide-border">
              {history.slice(0, 10).map(r => (
                <li key={String(r.id)} className="flex items-center gap-2 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block text-body">
                      <span className="font-semibold">
                        {t(CATEGORY_LABEL_KEY[(r.recitations_category as keyof typeof CATEGORY_LABEL_KEY) in CATEGORY_LABEL_KEY ? (r.recitations_category as keyof typeof CATEGORY_LABEL_KEY) : 'memorization'])}:
                      </span>{' '}
                      {describeRecitation(r)}
                    </span>
                    <span className="block text-meta text-muted-foreground">{fmt.date(r.created_at)}</span>
                  </span>
                  <GradeChip grade={r.recitation_mark} />
                </li>
              ))}
            </ul>
          )}
        </PaperCard>

        <PaperCard className="space-y-3">
          <SectionTag icon={Trophy}>{t('profilePoints')}</SectionTag>
          {points.length === 0 ? (
            <p className="text-body text-muted-foreground">{t('profileNoPoints')}</p>
          ) : (
            <ul className="divide-y divide-border">
              {points.slice(0, 15).map(p => (
                <li key={p.id} className="flex items-center gap-2 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body">{stripLessonTag(p.reason)}</span>
                    <span className="block text-meta text-muted-foreground">{fmt.date(p.created_at)}</span>
                  </span>
                  <span className={p.points < 0 ? 'font-bold text-danger' : 'font-bold text-gold'}>{fmt.points(p.points)}</span>
                </li>
              ))}
            </ul>
          )}
        </PaperCard>
      </div>
    </div>
  );
};

export default StudentProfile;
