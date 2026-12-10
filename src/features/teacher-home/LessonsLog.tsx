/**
 * تبويب "السجل": الدروس السابقة بتواريخها، وفتح أي درس في شاشة الحلقة، وبطاقاته، والإضافة والتعديل والحذف (موجز م6، البند 4).
 * كان هذا جدول "إدارة الحضور" ونافذته (AttendanceMgmt.tsx). اليوم يُحسب من التاريخ، فلا يُختار باليد.
 */
import { useEffect, useMemo, useState } from 'react';
import { FileText, History, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppDialog, EmptyState, ErrorState, PageHeader, PaperCard, useConfirm, ListSkeleton } from '@/components/app';
import { PaginationControl } from '@/components/ui/PaginationControl';
import { SemesterSelect } from '@/components/SemesterSelect';
import { StudentCardSummaryModal } from '@/components/StudentCardSummaryModal';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { useFormat, useT } from '@/hooks/useLanguage';
import { useSemesters } from '@/hooks/useSemesters';
import { inputCls } from '@/features/teacher-session/EntryFields';
import { deleteLessonCascade, fetchClasses, fetchLessons, myClassNamesOf, saveLesson, ymd, type ClassRow, type LessonRow } from './lessons';
import { useTeacherNav } from './nav';

const PAGE_SIZE = 20;
const MINE = '__mine__';
const ALL = '__all__';

export const LessonsLog = () => {
  const t = useT();
  const fmt = useFormat();
  const { user } = useAuth();
  const { toast } = useToast();
  const nav = useTeacherNav();
  const [confirm, confirmDialog] = useConfirm();
  const { selectedSemesterId, setSelectedSemesterId } = useSemesters();
  const [lessons, setLessons] = useState<LessonRow[] | null>(null);
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<string>(MINE);
  const [page, setPage] = useState(1);
  const [cardsLesson, setCardsLesson] = useState<LessonRow | null>(null);
  const [editing, setEditing] = useState<{ id?: number; lesson_date: string; class_name: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const myClasses = useMemo(() => myClassNamesOf(user, classes), [user, classes]);

  const load = async () => {
    if (selectedSemesterId === '') return;
    setError('');
    try {
      const [ls, cls] = await Promise.all([fetchLessons(selectedSemesterId), fetchClasses()]);
      setLessons(ls);
      setClasses(cls);
    } catch (e) {
      setError((e as { message?: string })?.message || '');
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSemesterId]);

  // من ليس له حلقات يرى كل الدروس
  const effectiveFilter = filter === MINE && myClasses.length === 0 ? ALL : filter;
  const shown = (lessons || []).filter(l =>
    effectiveFilter === ALL ? true : effectiveFilter === MINE ? myClasses.includes(l.class_name) : l.class_name === effectiveFilter,
  );
  const totalPages = Math.ceil(shown.length / PAGE_SIZE);
  const pageRows = shown.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const remove = async (lesson: LessonRow) => {
    const ok = await confirm({
      title: t('logDeleteTitle', { name: lesson.class_name, date: fmt.date(lesson.lesson_date) }),
      description: t('logDeleteHint'),
      tone: 'danger',
      confirmLabel: t('hqDelete'),
    });
    if (!ok) return;
    try {
      await deleteLessonCascade(lesson);
      load();
    } catch (e) {
      toast({ title: t('hqErrDelete'), description: (e as { message?: string })?.message, variant: 'destructive' });
    }
  };

  const submit = async () => {
    if (!editing || !editing.lesson_date || !editing.class_name) return;
    setSaving(true);
    try {
      await saveLesson(editing, selectedSemesterId);
      setEditing(null);
      load();
    } catch (e) {
      toast({ title: t('hqErrSave'), description: (e as { message?: string })?.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const iconBtn = 'h-11 w-11';

  return (
    <div className="space-y-4" data-testid="lessons-log">
      <PageHeader
        as="h1"
        icon={History}
        title={t('tabLog')}
        description={t('logHint')}
        actions={
          <Button className="h-12" onClick={() => setEditing({ lesson_date: ymd(new Date()), class_name: myClasses[0] || '' })}>
            <Plus aria-hidden />
            {t('addNewLesson')}
          </Button>
        }
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <SemesterSelect selectedSemesterId={selectedSemesterId} onSemesterChange={setSelectedSemesterId} />
        <select
          className={`${inputCls} sm:max-w-xs`}
          aria-label={t('logFilter')}
          value={effectiveFilter}
          onChange={ev => {
            setFilter(ev.target.value);
            setPage(1);
          }}
        >
          {myClasses.length > 0 && <option value={MINE}>{t('logMyClasses')}</option>}
          <option value={ALL}>{t('logAllClasses')}</option>
          {classes.map(c => (
            <option key={c.class_name} value={c.class_name}>
              {c.class_name}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <ErrorState title={t('todayLoadError')} description={error} onRetry={load} retryLabel={t('hqRetry')} />
      ) : lessons === null ? (
        <ListSkeleton label={t('loading')} />
      ) : shown.length === 0 ? (
        <EmptyState icon={History} title={t('logEmpty')} />
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {pageRows.map(lesson => {
              const present = (lesson.students_here || []).length;
              const absent = (lesson.students_absent || []).length + (lesson.students_excused || []).length;
              return (
                <li key={lesson.id}>
                  <PaperCard dense className="flex items-center gap-2" data-testid="log-lesson">
                    <button type="button" className="min-h-11 min-w-0 flex-1 text-start" onClick={() => nav.halaqa(lesson.id)}>
                      <span className="block truncate text-body font-bold text-foreground">{fmt.date(lesson.lesson_date, 'long')}</span>
                      <span className="block truncate text-meta text-muted-foreground">
                        {lesson.class_name} · {t('logCounts', { present, absent })}
                      </span>
                    </button>
                    <Button variant="ghost" size="icon" className={iconBtn} aria-label={t('hqPdfCards')} onClick={() => setCardsLesson(lesson)}>
                      <FileText aria-hidden />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className={iconBtn}
                      aria-label={t('logEdit')}
                      onClick={() => setEditing({ id: lesson.id, lesson_date: (lesson.lesson_date || '').slice(0, 10), class_name: lesson.class_name })}
                    >
                      <Pencil aria-hidden />
                    </Button>
                    <Button variant="ghost" size="icon" className={`${iconBtn} text-danger hover:text-danger`} aria-label={t('hqDelete')} onClick={() => remove(lesson)}>
                      <Trash2 aria-hidden />
                    </Button>
                  </PaperCard>
                </li>
              );
            })}
          </ul>
          {totalPages > 1 && (
            <PaginationControl currentPage={page} totalPages={totalPages} totalItems={shown.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
          )}
        </>
      )}

      <AppDialog
        open={!!editing}
        onOpenChange={o => !o && setEditing(null)}
        title={editing?.id != null ? t('editLessonData') : t('addNewLesson')}
        size="sm"
        footer={
          <>
            <Button variant="secondary" className="h-11" onClick={() => setEditing(null)}>
              {t('cancel')}
            </Button>
            <Button className="h-11" disabled={saving || !editing?.lesson_date || !editing?.class_name} onClick={submit}>
              {t('save')}
            </Button>
          </>
        }
      >
        {editing && (
          <div className="space-y-3">
            <label className="block space-y-1">
              <span className="text-label">{t('logDate')}</span>
              <input type="date" className={inputCls} value={editing.lesson_date} onChange={ev => setEditing({ ...editing, lesson_date: ev.target.value })} />
            </label>
            <label className="block space-y-1">
              <span className="text-label">{t('logClass')}</span>
              <select className={inputCls} value={editing.class_name} onChange={ev => setEditing({ ...editing, class_name: ev.target.value })}>
                <option value="" disabled>
                  {t('logPickClass')}
                </option>
                {classes.map(c => (
                  <option key={c.class_name} value={c.class_name}>
                    {c.class_name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
      </AppDialog>

      <StudentCardSummaryModal isOpen={!!cardsLesson} onClose={() => setCardsLesson(null)} lesson={cardsLesson} />
      {confirmDialog}
    </div>
  );
};

export default LessonsLog;
