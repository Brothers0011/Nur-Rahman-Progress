/**
 * الصفحة الأولى لولي الأمر (وللطالب): "البطاقة على الشاشة"، بطاقة لكل ابن.
 * مصممة لأب متعب يفتحها من جواله: "وصل إلى" بخط واضح، وآخر درس، والواجب بتاريخه،
 * وسطر "تابعوا في البيت"، والنقاط لولي الأمر وحده.
 * المنطق في src/features/family-home/ (summary.ts صافٍ، load.ts للقاعدة). الشرح: docs/PARENT_PAGE.md
 */
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Loader2, BookOpen, Star, ClipboardList, CalendarCheck, ChevronDown, ChevronUp, RefreshCw, Home, Award, Users, IdCard, Medal,
} from 'lucide-react';
import { Chip, DashedNote, EmptyState, ErrorState, GradeChip, PaperCard, SectionTag } from '@/components/app';
import { useFormat, useT } from '@/hooks/useLanguage';
import { getCategoryLabel, describeRecitation } from '@/domain/recitation';
import { RASHIDI_PAGES, isRashidi } from '@/domain/tracks';
import { cn } from '@/lib/utils';
import { cleanReason, type Child, type ChildSummary, type HomeFollowUp } from '@/features/family-home/summary';
import { loadChildSummaries, loadParentChildren } from '@/features/family-home/load';
import { TodayCardDialog } from '@/features/family-cards/TodayCardDialog';

interface Props {
  parentId?: string;
  /** للطالب: يعرض بطاقته هو فقط، بصيغة المتكلم، وبلا "تابعوا في البيت" */
  student?: Child;
  /** يبقى للتوافق: الأزرار تفتح القسم مع ?child=<id> مباشرة */
  onOpenSection?: (id: string) => void;
}

type T = ReturnType<typeof useT>;

const followUpText = (t: T, f: HomeFollowUp) => {
  switch (f.kind) {
    case 'missed': return t('familyFollowMissed');
    case 'retry': return t('familyFollowRetry', { x: f.detail || '' });
    case 'homework': return t('familyFollowHomework');
    case 'rashidi': return t('familyFollowRashidi', { n: Number(f.detail) || 1 });
    case 'memorize': return t('familyFollowMemorize', { x: f.detail || '' });
    case 'revise': return t('familyFollowRevise', { x: f.detail || '' });
  }
};

const StatusChip: React.FC<{ status: string }> = ({ status }) => {
  const t = useT();
  if (status === 'here') return <Chip tone="success" size="md">{t('familyStatusHere')}</Chip>;
  if (status === 'absent') return <Chip tone="danger" size="md">{t('familyStatusAbsent')}</Chip>;
  if (status === 'excused') return <Chip tone="warning" size="md">{t('familyStatusExcused')}</Chip>;
  return null;
};

const Block: React.FC<{ icon: React.ComponentType<{ className?: string }>; title: React.ReactNode; children: React.ReactNode; testId?: string }> = ({ icon: Icon, title, children, testId }) => (
  <section className="rounded-card border border-border bg-background/60 p-4" data-testid={testId}>
    <h3 className="mb-2 flex items-center gap-2 text-label text-muted-foreground">
      <Icon className="h-5 w-5 shrink-0 text-primary" aria-hidden />
      {title}
    </h3>
    <div className="text-body-lg text-foreground">{children}</div>
  </section>
);

const ChildCard: React.FC<{ s: ChildSummary; isStudent: boolean; onOpen: (section: string, childId: string) => void }> = ({ s, isStudent, onOpen }) => {
  const t = useT();
  const fmt = useFormat();
  const [showMore, setShowMore] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const { child } = s;
  // بطاقة اليوم: لآخر درس حضره (ق11)
  const cardLessonId = s.lastLesson?.status === 'here' ? s.lastLesson.id : undefined;
  const fullName = `${child.first_name} ${child.last_name}`.trim();

  return (
    <PaperCard role="article" className="overflow-hidden p-0" aria-label={t('familySummaryOf', { name: child.first_name })} data-testid="child-card">
      <header className="flex items-start justify-between gap-3 bg-primary/10 p-4 sm:p-5">
        <div className="min-w-0">
          <h2 className="font-display text-display text-foreground break-words" data-testid="child-name">{fullName}</h2>
          {child.class_name && <p className="text-body text-muted-foreground">{child.class_name}</p>}
        </div>
        <div className="shrink-0 rounded-card bg-gold/15 px-3 py-2 text-center" data-testid="child-points">
          <div className="flex items-center justify-center gap-1 text-display font-black text-gold">
            <Star className="h-5 w-5 fill-current" aria-hidden />
            <bdi>{s.points < 0 ? fmt.points(s.points) : fmt.number(s.points)}</bdi>
          </div>
          <div className="text-meta text-muted-foreground">{t('familyPointsUnit')}</div>
          {s.weekPoints !== 0 && (
            <div className={cn('text-meta font-bold', s.weekPoints < 0 ? 'text-danger' : 'text-success')} data-testid="week-points">
              {t('familyWeekPoints', { n: fmt.points(s.weekPoints) })}
            </div>
          )}
        </div>
      </header>

      <div className="space-y-3 p-4 sm:p-5">
        {/* وصل إلى (ز3) */}
        <Block icon={BookOpen} title={isStudent ? t('familyReachedTitleMe') : t('familyReachedTitle')} testId="reached">
          {s.rashidiPage > 0 ? (
            <>
              <p className="font-display text-h2 text-primary" data-testid="rashidi-progress">
                {t('familyReachedRashidi', { n: s.rashidiPage, total: RASHIDI_PAGES })}
              </p>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-muted" role="progressbar"
                aria-valuenow={s.rashidiPage} aria-valuemin={0} aria-valuemax={RASHIDI_PAGES}>
                <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round((s.rashidiPage / RASHIDI_PAGES) * 100)}%` }} />
              </div>
              <p className="mt-1 text-body text-muted-foreground">
                {s.rashidiAt && <>{t('familyAsOf', { date: fmt.date(s.rashidiAt, 'dayMonth') })} · </>}
                {t('familyRashidiAfter')}
              </p>
            </>
          ) : s.memorizedUpTo ? (
            <>
              <p className="font-display text-h2 text-primary break-words">{s.memorizedUpTo}</p>
              <p className="mt-1 text-body text-muted-foreground">
                {s.memorizedAt && t('familyAsOf', { date: fmt.date(s.memorizedAt, 'dayMonth') })}
                {s.memorizationCount > 0 && <> · {t('familyTimesThisSemester', { n: s.memorizationCount })}</>}
              </p>
            </>
          ) : (
            <p className="text-muted-foreground">{t('familyNoMemorization')}</p>
          )}
          {s.badges.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2" data-testid="badges">
              {s.badges.map(b => (
                <Chip key={b.kind + b.value} tone="success" icon={Medal} size="md">
                  {b.kind === 'juz' ? t('familyBadgeJuz', { n: Number(b.value) }) : t('familyBadgeSurah', { name: b.value })}
                </Chip>
              ))}
            </div>
          )}
          {s.dueExam && (
            <Chip tone="warning" icon={Award} size="md" className="mt-2" data-testid="due-exam">
              {s.dueExam.kind === 'juz'
                ? t('familyDueExamJuz', { n: s.dueExam.from })
                : t('familyDueExamLevel', { from: s.dueExam.from, to: s.dueExam.to })}
            </Chip>
          )}
        </Block>

        {/* آخر درس بتاريخه */}
        <Block icon={CalendarCheck} testId="last-lesson"
          title={s.lastLesson ? t('familyLastLesson', { date: fmt.date(s.lastLesson.date, 'long') }) : t('familyLastLessonTitle')}>
          {!s.lastLesson ? (
            <p className="text-muted-foreground">{t('familyNothingYet')}</p>
          ) : (
            <div className="space-y-2">
              <StatusChip status={s.lastLesson.status} />
              {s.lastRecitations.length > 0 ? (
                <ul className="mt-2 divide-y divide-border">
                  {s.lastRecitations.map(r => (
                    <li key={r.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2">
                      <span className="font-bold">{isRashidi(r) ? t('familyRashidi') : getCategoryLabel(r.recitations_category)}:</span>
                      <span className="break-words">{describeRecitation(r)}</span>
                      <GradeChip grade={r.recitation_mark} />
                    </li>
                  ))}
                </ul>
              ) : s.lastLesson.status === 'here' ? (
                <p className="text-muted-foreground">{t('familyNoRecitationThisLesson')}</p>
              ) : null}
            </div>
          )}
        </Block>

        {/* الواجب بتاريخه: القديم لا يظهر كأنه جديد */}
        <DashedNote icon={ClipboardList} title={t('familyHomework')}>
          {s.homework ? (
            <>
              <p className="whitespace-pre-line break-words text-body-lg font-bold text-foreground" data-testid="homework">{s.homework.text}</p>
              <p className="text-meta text-muted-foreground" data-testid="homework-date">{t('familyHomeworkWritten', { date: fmt.date(s.homework.date, 'long') })}</p>
            </>
          ) : s.rashidiPage > 0 || s.nextMemorization ? (
            <>
              <p className="text-body-lg font-bold text-foreground" data-testid="homework">
                {s.rashidiPage > 0
                  ? t('familyHomeworkRead', { n: Math.min(s.rashidiPage + 1, RASHIDI_PAGES) })
                  : t('familyHomeworkMemorize', { x: s.nextMemorization })}
              </p>
              <p className="text-meta text-muted-foreground">{t('familyHomeworkSuggested')}</p>
            </>
          ) : (
            <p className="text-muted-foreground">{t('familyNoHomework')}</p>
          )}
        </DashedNote>

        {/* تابعوا في البيت (ز1): لولي الأمر فقط */}
        {!isStudent && s.followUp && (
          <div className="rounded-card border border-primary/30 bg-primary-soft p-4" data-testid="follow-up">
            <SectionTag tone="primary" icon={Home} as="h3">{t('familyFollowTitle')}</SectionTag>
            <p className="mt-2 text-body-lg text-foreground break-words">{followUpText(t, s.followUp)}</p>
          </div>
        )}

        {cardLessonId != null && (
          <>
            <button type="button" onClick={() => setCardOpen(true)} data-testid="open-today-card"
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-control bg-primary py-2 text-body-lg font-semibold text-primary-foreground hover:bg-primary/90">
              <IdCard className="h-5 w-5" aria-hidden />
              {t('familyTodayCard')}
            </button>
            <TodayCardDialog open={cardOpen} onOpenChange={setCardOpen} child={child} lessonId={cardLessonId} homework={s.homework?.text || ''} />
          </>
        )}

        <button
          type="button"
          onClick={() => setShowMore(v => !v)}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-control border border-border py-2 text-body-lg font-semibold text-foreground hover:bg-primary/5"
          aria-expanded={showMore}
        >
          {showMore ? <ChevronUp className="h-5 w-5" aria-hidden /> : <ChevronDown className="h-5 w-5" aria-hidden />}
          {showMore ? t('familyHideDetails') : isStudent ? t('familyHowPointsMe') : t('familyHowPoints')}
        </button>

        {showMore && (
          <div className="space-y-3">
            {s.recentPoints.length > 0 ? (
              <ul className="divide-y divide-border rounded-card border border-border bg-background/60" data-testid="recent-points">
                {s.recentPoints.map((p, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-body-lg break-words">{cleanReason(p.reason)}</p>
                      <p className="text-meta text-muted-foreground">{fmt.date(p.created_at, 'dayMonth')}</p>
                    </div>
                    <bdi className={cn('shrink-0 text-h3 font-black', p.points < 0 ? 'text-danger' : 'text-success')} data-testid="points-value">
                      {fmt.points(p.points) || fmt.number(0)}
                    </bdi>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-1 text-body-lg text-muted-foreground">{t('familyNoPoints')}</p>
            )}
            <div className="grid grid-cols-3 gap-2">
              {([['recitation', t('familyAllRecitation')], ['attendance', t('familyAttendance')], ['points', t('familyAllPoints')]] as const).map(([id, label]) => (
                <button key={id} type="button" onClick={() => onOpen(id, child.id)} data-testid={`open-${id}`}
                  className="min-h-11 rounded-control bg-primary/10 py-2 text-body font-semibold text-primary hover:bg-primary/20">
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </PaperCard>
  );
};

const ParentHome: React.FC<Props> = ({ parentId, student }) => {
  const t = useT();
  const [, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [summaries, setSummaries] = useState<ChildSummary[]>([]);

  const load = async () => {
    setLoading(true);
    setFailed(false);
    try {
      const children = student ? [student] : parentId ? await loadParentChildren(parentId) : [];
      setSummaries(await loadChildSummaries(children));
    } catch (e) {
      console.error('ParentHome load error', e);
      setSummaries([]);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [parentId, student?.student_number]);

  // كل زر يفتح صفحة تفاصيل هذا الابن نفسه على التبويب المطلوب (?section=child&id=&tab=)
  const open = (tab: string, childId: string) => {
    setSearchParams({ section: 'child', id: childId, tab });
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12" role="status" aria-label={t('loading')}>
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  if (failed) {
    return <ErrorState title={t('familyLoadError')} description={t('familyLoadErrorHint')} onRetry={load} retryLabel={t('familyRetry')} />;
  }

  if (summaries.length === 0) {
    return <EmptyState icon={Users} title={t('noChildren')} description={t('familyNoChildrenHint')} />;
  }

  return (
    <section className="space-y-5" aria-label={t('familyThisWeek')}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-body-lg text-muted-foreground">
          {student ? t('familyMyWeek') : summaries.length > 1 ? t('familyChildrenCount', { n: summaries.length }) : t('familyThisWeek')}
        </p>
        <button type="button" onClick={load} aria-label={t('familyRefresh')}
          className="flex h-11 w-11 items-center justify-center rounded-control text-muted-foreground hover:bg-primary/10">
          <RefreshCw className="h-5 w-5" aria-hidden />
        </button>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        {summaries.map(s => <ChildCard key={s.child.id} s={s} isStudent={!!student} onOpen={open} />)}
      </div>
    </section>
  );
};

export default ParentHome;
