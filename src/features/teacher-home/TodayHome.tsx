/**
 * رئيسية المعلم "اليوم" (غ1، ق6): بطاقة لكل حلقة من حلقاته فيها تقدم اليوم (سمّع ٩ من ١٤) وزر "ابدأ" أو "تابع".
 * ضغطة واحدة تفتح درس اليوم (أو تنشئه) وتدخل شاشة الحلقة.
 * وتحتها ما يحتاجه يوم الحلقة: تسميع فردي، والأستاذ المساعد. والمساعد يرى هذه الشاشة وحدها.
 */
import { useCallback, useEffect, useState } from 'react';
import { BookOpenCheck, CheckCircle2, ClipboardCheck, Loader2, Play, QrCode, StepForward, UserRound, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { EmptyState, ErrorState, PageHeader } from '@/components/app';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { useFormat, useT } from '@/hooks/useLanguage';
import { useSemesters } from '@/hooks/useSemesters';
import { helperUsernameFor, isHelperUsername } from '@/utils/assistantAccess';
import { expireYesterdaysHelperLink } from '@/utils/helperRotation';
import { IndividualPicker } from '@/features/teacher-session/IndividualPicker';
import AssistantAccessDialog from '@/components/AssistantAccessDialog';
import { notifiedAt } from '@/features/teacher-session/storage';
import { fetchClasses, fetchTodayProgress, findOrCreateTodayLesson, myClassNamesOf, type TodayProgress } from './lessons';
import { useTeacherNav } from './nav';

export const TodayHome = () => {
  const t = useT();
  const fmt = useFormat();
  const { user } = useAuth();
  const { toast } = useToast();
  const nav = useTeacherNav();
  const { selectedSemesterId } = useSemesters();
  const isHelper = isHelperUsername(user?.username);
  const [classNames, setClassNames] = useState<string[]>([]);
  const [progress, setProgress] = useState<TodayProgress[] | null>(null);
  const [error, setError] = useState('');
  const [starting, setStarting] = useState<string | null>(null);
  const [individualOpen, setIndividualOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const classes = await fetchClasses();
      // كل الحلقات تظهر هنا (حلقات المستخدم أولاً)، إلا الأستاذ المساعد فيبقى على حلقاته المسموحة فقط
      const mine = myClassNamesOf(user, classes);
      const shown = isHelper ? mine : Array.from(new Set([...mine, ...classes.map(c => c.class_name).filter(Boolean)]));
      setClassNames(shown);
      setProgress(await fetchTodayProgress(shown, classes));
    } catch (e) {
      setError((e as { message?: string })?.message || '');
    }
  }, [user, isHelper]);

  useEffect(() => {
    load();
  }, [load]);

  // رابط المساعد ينتهي مع نهاية يوم الحلقة: أول فتح في يوم جديد يغيّر كلمة المرور فيتوقف رابط الأمس
  useEffect(() => {
    if (isHelper || !user?.username || classNames.length === 0) return;
    expireYesterdaysHelperLink(helperUsernameFor(user.username), classNames);
  }, [isHelper, user?.username, classNames]);

  /** يفتح درس اليوم للحلقة (أو ينشئه)، ثم شاشة الحلقة. student للتسميع الفردي */
  const start = async (className: string, student: number | null = null, view: 'lesson' | null = null) => {
    setStarting(className);
    try {
      const lesson = await findOrCreateTodayLesson(className, selectedSemesterId);
      nav.halaqa(lesson.id, student, view);
    } catch (e) {
      toast({
        title: t('todayStartError'),
        description: (e as { message?: string })?.message,
        variant: 'destructive',
      });
      setStarting(null);
    }
  };

  const name = user?.name || user?.first_name || '';

  return (
    <div className="space-y-5" data-testid="teacher-today">
      <PageHeader
        as="h1"
        icon={BookOpenCheck}
        title={name ? t('todayHello', { name }) : t('todayTitle')}
        description={fmt.date(new Date(), 'long')}
      />

      {error ? (
        <ErrorState title={t('todayLoadError')} description={error} onRetry={load} retryLabel={t('hqRetry')} />
      ) : progress === null ? (
        // هيكل بطاقات بنفس شكلها أثناء التحميل: الصفحة لا تقفز عند وصول البيانات
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3" role="status" aria-label={t('loading')}>
          {[0, 1, 2].map(i => (
            <div key={i} className="flex flex-col">
            <div className={cn('flex flex-col gap-3 rounded-card border border-border/80 bg-surface-2 p-4 shadow-paper', !isHelper && 'rounded-b-none')}>
              <div className="flex items-center gap-3">
                <div className="flex h-[52px] flex-1 flex-col justify-center gap-1.5">
                  <div className="h-[22px] w-2/3 animate-pulse rounded-md bg-muted" />
                  <div className="h-[22px] w-20 animate-pulse rounded-full bg-muted" />
                </div>
                <div className="h-11 w-20 animate-pulse rounded-full bg-muted" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[0, 1, 2].map(j => (
                  <div key={j} className="h-[62px] animate-pulse rounded-xl bg-muted/70" />
                ))}
              </div>
              <div className="flex items-center gap-3">
                <div className="h-1.5 flex-1 animate-pulse rounded-full bg-muted" />
                <div className="h-[18px] w-10 animate-pulse rounded bg-muted/70" />
              </div>
            </div>
            {/* نفس شريط "واجب الدرس" حتى لا تقفز البطاقة عند وصول البيانات */}
            {!isHelper && <div className="-mt-px h-11 rounded-b-card border border-t-0 border-border/80 bg-background/40" />}
            </div>
          ))}
        </div>
      ) : progress.length === 0 ? (
        <EmptyState icon={Users} title={t('todayNoClasses')} description={t('todayNoClassesHint')} />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {progress.map(p => {
            const started = !!p.lesson;
            const ended = started && !!notifiedAt(p.lesson!.id);
            const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
            const busy = starting === p.className;
            const status = ended ? 'ended' : started ? 'live' : 'idle';
            const actionLabel = started ? t('todayContinue') : t('todayStart');
            const stats = [
              { label: t('todayStatStudents'), value: fmt.number(p.total) },
              { label: t('todayStatPresent'), value: started ? fmt.number(p.present) : '—' },
              { label: t('todayStatRecited'), value: started ? fmt.number(p.done) : '—' },
            ];
            // البطاقة كلها زر واحد: ضغطة تفتح درس اليوم (أو تنشئه)، والمعلومات كلها ظاهرة بلا أزرار إضافية
            return (
              <div key={p.className} className="flex h-full flex-col">
              <button
                type="button"
                disabled={!!starting}
                onClick={() => start(p.className)}
                aria-label={`${actionLabel}: ${p.className}`}
                data-testid="today-class"
                className={cn(
                  'group relative flex w-full flex-1 flex-col gap-3 overflow-hidden rounded-card border border-border/80 bg-surface-2 p-4 text-start shadow-paper',
                  'transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-e2 active:translate-y-0 active:scale-[0.99]',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-wait',
                  !!starting && !busy && 'opacity-60',
                  !isHelper && 'rounded-b-none',
                )}
              >
                {/* شريط الحالة على طرف البطاقة */}
                <span
                  aria-hidden
                  className={cn(
                    'absolute inset-y-0 start-0 w-1',
                    status === 'ended' ? 'bg-success' : status === 'live' ? 'bg-primary' : 'bg-border',
                  )}
                />
                <div className="flex min-h-[52px] items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-display text-h3 font-bold text-foreground">{p.className}</h2>
                    <span
                      className={cn(
                        'mt-1 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-meta font-semibold',
                        status === 'ended' && 'bg-success/10 text-success',
                        status === 'live' && 'bg-primary/10 text-primary',
                        status === 'idle' && 'bg-muted text-muted-foreground',
                      )}
                    >
                      {status === 'ended' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                      ) : (
                        <span className={cn('h-1.5 w-1.5 rounded-full', status === 'live' ? 'animate-pulse bg-primary' : 'bg-muted-foreground/60')} aria-hidden />
                      )}
                      {status === 'ended' ? t('todayEnded') : status === 'live' ? t('todayLive') : t('todayNotStarted')}
                    </span>
                  </div>
                  <span
                    data-testid="today-start"
                    className={cn(
                      'inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-label font-bold transition-colors duration-200',
                      started
                        ? 'bg-primary text-primary-foreground shadow-sm group-hover:bg-primary/90'
                        : 'bg-primary/10 text-primary ring-1 ring-primary/25 group-hover:bg-primary group-hover:text-primary-foreground',
                    )}
                  >
                    {busy ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    ) : started ? (
                      <StepForward className="h-4 w-4 rtl:rotate-180" aria-hidden />
                    ) : (
                      <Play className="h-4 w-4 rtl:rotate-180" aria-hidden />
                    )}
                    {started ? t('todayContinueShort') : t('todayStartShort')}
                  </span>
                </div>

                <dl className="grid grid-cols-3 gap-2">
                  {stats.map(st => (
                    <div key={st.label} className="flex h-[62px] flex-col items-center justify-center rounded-xl border border-border/60 bg-background/50 px-2 text-center">
                      <dd className="font-display text-h3 font-extrabold tabular-nums text-foreground">{st.value}</dd>
                      <dt className="text-meta text-muted-foreground">{st.label}</dt>
                    </div>
                  ))}
                </dl>

                <div className="flex items-center gap-3" data-testid="today-progress">
                  <div
                    className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={p.total}
                    aria-valuenow={p.done}
                    aria-label={t('hqProgress', { done: p.done, total: p.total })}
                  >
                    <div
                      className={cn('h-full rounded-full transition-[width] duration-500', ended ? 'bg-success' : 'bg-primary')}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="shrink-0 text-meta font-semibold tabular-nums text-muted-foreground">{t('todayCompletion', { n: fmt.number(pct) })}</span>
                </div>
              </button>
              {/* واجب الدرس في شاشة مستقلة: شريط صغير ملتصق بأسفل البطاقة */}
              {!isHelper && (
                <button
                  type="button"
                  disabled={!!starting}
                  onClick={() => start(p.className, null, 'lesson')}
                  data-testid="today-lesson-homework"
                  className="-mt-px flex h-11 w-full items-center justify-center gap-2 rounded-b-card border border-t-0 border-border/80 bg-background/40 text-label font-semibold text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary disabled:opacity-60"
                >
                  <ClipboardCheck className="h-4 w-4" aria-hidden />
                  {t('todayLessonHomework')}
                </button>
              )}
              </div>
            );
          })}
        </div>
      )}

      {classNames.length > 0 && (
        <section className="space-y-2" aria-labelledby="today-other-tools">
          <h2 id="today-other-tools" className="text-label text-muted-foreground">
            {t('todayOtherTools')}
          </h2>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" className="h-12 flex-1 sm:flex-none" onClick={() => setIndividualOpen(true)}>
              <UserRound aria-hidden />
              {t('individualRecitation')}
            </Button>
            {!isHelper && (
              <Button variant="secondary" className="h-12 flex-1 sm:flex-none" onClick={() => setAssistantOpen(true)}>
                <QrCode aria-hidden />
                {t('todayAssistant')}
              </Button>
            )}
          </div>
        </section>
      )}

      <IndividualPicker
        open={individualOpen}
        onOpenChange={setIndividualOpen}
        classNames={classNames}
        onPick={p => {
          setIndividualOpen(false);
          start(p.className, p.studentNumber);
        }}
      />
      {!isHelper && <AssistantAccessDialog open={assistantOpen} onClose={() => setAssistantOpen(false)} classNames={classNames} />}
    </div>
  );
};

export default TodayHome;
