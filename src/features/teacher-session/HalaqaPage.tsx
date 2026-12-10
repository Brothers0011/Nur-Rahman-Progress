/* eslint-disable @typescript-eslint/no-explicit-any -- صفوف القاعدة بلا مخطط ثابت بعد (م5) */
/**
 * شاشة الحلقة: صفحة داخل الموقع (?section=halaqa&lesson=<id>[&student=<رقم>]) بدل النافذة التي كانت تغطي الموقع (ق2).
 *
 * هنا الحالة والمنطق (التحميل، والمزامنة مع جهاز المساعد، والحضور، والمعايير، والحفظ، والتعديل، والحذف).
 * والعرض في مكونات صغيرة بجانبها: HalaqaHeader، وStudentRow، وCriteriaChips، وRowEditor، وEntryFields، وHalaqaSettings.
 * الأنواع والدوال الصافية في model.ts، وما يُحفظ على الجهاز في storage.ts.
 *
 * التخطيط: عمودان من الصفوف على التابلت (من 768)، وعمود على الهاتف. الصف المفتوح يأخذ العرض كله.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { EmptyState, ErrorState, useConfirm } from '@/components/app';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { canAccess } from '@/lib/permissions';
import { useFormat, useT } from '@/hooks/useLanguage';
import { useSemesters, NO_SEMESTER } from '@/hooks/useSemesters';
import { createNotification } from '@/hooks/useNotifications';
import { sanitizeInput } from '@/utils/security';
import { canonicalMarkText } from '@/domain/marks';
import { buildReason, isRecitationPointsReason, lessonTag as lessonTagOf } from '@/domain/recitation';
import { RASHIDI_PAGES, dueExamForTrack, examNote, projectFromHistory } from '@/domain/tracks';
import { table } from '@/data/db';
import { lessonHomeworkPattern, onlyLessonHomeworks } from '@/data/homeworks';
import { fetchAttendance, setAttendance as saveAttendance, statusOf } from '@/data/attendance';
import { deleteRecitation, fetchStudentHistories, recordRecitation, updateRecitation } from '@/data/recitations';
import { deleteLessonCascade, fetchClasses, fetchLesson, myClassNamesOf, type LessonRow } from '@/features/teacher-home/lessons';
import { isHelper as isHelperUser } from '@/lib/permissions';
import { activeCriteria, criteriaToAutoGrant, criterionForReason, defaultCriteria, reasonOf, topLevelOf, type CriterionDef, type LevelDef } from './criteria';
import {
  ALL_CATEGORIES,
  ENTRY_CATEGORIES,
  emptyEntry,
  halaqaProgress,
  isEntryReady,
  nextPendingStudent,
  prefillEntry,
  homeworkStarts,
  juzOfRecord,
  entryToRecord,
  suggestHomework,
  validateEntries,
  type Attendance,
  type Category,
  type Entry,
  type RecType,
  type Row,
  type SavedRec,
  type SaveProblem,
} from './model';
import * as store from './storage';
import { buildEndOfHalaqaNotifications } from './endOfHalaqa';
import { loadClassSettings, saveClassSettings, type SettingsSource } from './classSettings';
import { SessionPointsDialog } from './SessionPointsDialog';
import { buildIndividualReport } from './individualReport.ts';
import { IndividualReport } from './IndividualReport.tsx';
import { parentPhoneStore } from '@/utils/parentMessages';
import { whatsappLink } from '@/utils/accountSharing';
import { HalaqaHeader } from './HalaqaHeader';
import { StudentRow } from './StudentRow';
import { CriteriaChips } from './CriteriaChips';
import { RowEditor } from './RowEditor';
import { HalaqaSettings } from './HalaqaSettings';
import { CATEGORY_LABEL_KEY } from './EntryFields';
import { LessonHomeworkPage } from './LessonHomeworkPage';

interface Props {
  lessonId: number;
  /** تسميع فردي خارج يوم الحلقة: طالب واحد، بلا معايير الحلقة، وتقريره لأهله بعد الحفظ */
  onlyStudent?: number | null;
  onBack: () => void;
  onOpenCards?: (lesson: LessonRow) => void;
  /** halaqa = التسميع (الافتراضي)، lesson = واجب الدرس وحده (شاشة مستقلة لدرس التفسير أو غيره) */
  view?: 'halaqa' | 'lesson';
  onSwitchView?: (view: 'halaqa' | 'lesson') => void;
}

type Present = Exclude<Attendance, null>;

const pad2 = (n: number) => String(n).padStart(2, '0');
/** تاريخ عنوان الواجب كما كان يُحفظ (يوم/شهر/سنة بأرقام لاتينية): قيمة محفوظة لا نص واجهة */
const dmy = (d: Date) => `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
type CriterionRec = { id: string; points: number };

export const HalaqaPage = ({ lessonId, onlyStudent = null, onBack, onOpenCards, view = 'halaqa', onSwitchView }: Props) => {
  const isIndividual = onlyStudent != null;
  const { user } = useAuth();
  const navigate = useNavigate();
  const t = useT();
  const fmt = useFormat();
  const { toast } = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const { currentSemester } = useSemesters();

  const [lesson, setLesson] = useState<LessonRow | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  /** المساعد فتح برابط درساً لحلقة ليست من حلقات معلمه */
  const [forbidden, setForbidden] = useState(false);
  const [openStudent, setOpenStudent] = useState<number | null>(null);
  const [savingStudent, setSavingStudent] = useState<number | null>(null);
  const [visibleCategories, setVisibleCategories] = useState<Category[]>(['memorization', 'tilawa']);
  // تبدأ من نسخة الجهاز، ثم تُستبدل بإعدادات الحلقة من القاعدة عند التحميل
  const [pointsMap, setPointsMap] = useState(store.loadPointsMap);
  /** معايير هذه الحلقة (تُقرأ بعد معرفة اسمها) */
  const [criteria, setCriteria] = useState<CriterionDef[]>([]);
  const [automation, setAutomation] = useState(store.loadAutomation);
  const [settingsSource, setSettingsSource] = useState<SettingsSource>('device');
  /** نافذة "نقاط الحلقة": مغلقة، أو مفتوحة من القائمة، أو بعد إنهاء الحلقة */
  const [pointsView, setPointsView] = useState<'closed' | 'menu' | 'afterEnd'>('closed');
  const [pickingCriterion, setPickingCriterion] = useState<string | null>(null);
  const [bonusBusy, setBonusBusy] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [hideDone, setHideDone] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [notified, setNotified] = useState(() => !!store.notifiedAt(lessonId));
  /** التسميع الفردي: نص آخر تقرير أُرسل، وهاتف ولي الأمر لواتساب */
  const [reportSent, setReportSent] = useState<string | null>(null);
  const [reportSending, setReportSending] = useState(false);
  const [parentPhone, setParentPhone] = useState('');
  const reportRef = useRef<HTMLDivElement | null>(null);
  /** الطالب الذي ملأ الصوتُ خاناته وينتظر "احفظ" */
  /** المعيار المختار في شاشة واجب الدرس */
  const [lessonCriterionId, setLessonCriterionId] = useState<string | null>(null);
  /** طلب إظهار صف بعد "حفظ والتالي" */
  const scrollTarget = useRef<number | null>(null);
  const rowRefs = useRef(new Map<number, HTMLDivElement>());

  const semesterId = lesson?.semester_id || currentSemester?.id || NO_SEMESTER;
  const sem = semesterId !== NO_SEMESTER ? semesterId : null;
  const lessonTag = lesson ? lessonTagOf(lesson) : '';
  const bonusReason = (c: CriterionDef) => `${reasonOf(c)} ${lessonTag}`;
  const manualReason = (text: string) => `${text.trim() || 'تعديل يدوي'} ${lessonTag}`;

  const fail = (title: string, e?: unknown) =>
    toast({ title, description: (e as { message?: string } | undefined)?.message, variant: 'destructive' });

  /* ------------------------------ تحميل البيانات ------------------------------ */
  // وضع التركيز: تُخفى الأزرار العائمة العامة (تعديل النصوص، وشارة النسخة التجريبية) لأنها كانت تغطي أزرار التقدير
  // وزر الميكروفون في الهاتف (صورة المعلم، 2026-12-10). يعرفها CSS بـ [data-focus-mode] على html.
  useEffect(() => {
    document.documentElement.dataset.focusMode = 'halaqa';
    return () => {
      delete document.documentElement.dataset.focusMode;
    };
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId, onlyStudent]);

  const readPoints = (points: any[], tag: string, list: CriterionDef[]) => {
    const bonusBy: Record<number, Row['bonus']> = {};
    const manualBy: Record<number, Row['manual']> = {};
    const recPointsBy: Record<number, number> = {};
    points.forEach((p: any) => {
      const crit = criterionForReason(list, p.reason, tag);
      if (crit) (bonusBy[p.student_number] ||= {})[crit.id] = { id: p.id, points: p.points };
      // نقاط التسميع تحمل وسم الدرس أيضاً، لكنها ليست تعديلاً يدوياً
      else if (isRecitationPointsReason(p.reason)) recPointsBy[p.student_number] = (recPointsBy[p.student_number] || 0) + (Number(p.points) || 0);
      else (manualBy[p.student_number] ||= []).push({ id: p.id, points: p.points, reason: String(p.reason).replace(tag, '').trim() });
    });
    return { bonusBy, manualBy, recPointsBy };
  };

  const readHomeworks = (list: any[]) => {
    const by: Record<string, string> = {};
    list.forEach((hw: any) => {
      if (!hw.target_student_id) return;
      let text = hw.title || '';
      try {
        text = JSON.parse(hw.description || '{}').text || text;
      } catch {
        /* وصف قديم ليس JSON */
      }
      by[hw.target_student_id] = by[hw.target_student_id] ? `${by[hw.target_student_id]}\n${text}` : text;
    });
    return by;
  };

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const ls = await fetchLesson(lessonId);
      if (!ls) throw new Error(t('hqLessonNotFound'));
      // الأستاذ المساعد لحلقات معلمه فقط (docs/PERMISSIONS.md)، ولو كتب رقم درس آخر في الرابط
      if (isHelperUser(user as Parameters<typeof isHelperUser>[0]) && !myClassNamesOf(user, await fetchClasses()).includes(ls.class_name)) {
        setForbidden(true);
        return;
      }
      setLesson(ls);
      const tag = lessonTagOf(ls);
      // إعدادات الحلقة من القاعدة إن طُبِّق 0013، وإلا من الجهاز (classSettings.ts). المساعد يقرأ ولا يكتب
      const { settings, source } = await loadClassSettings(ls.class_name, !isHelperUser(user as Parameters<typeof isHelperUser>[0]));
      const classCriteria = settings.criteria;
      setCriteria(classCriteria);
      setPointsMap(settings.pointsMap);
      setAutomation(settings.automation);
      setSettingsSource(source);
      const { data: classData, error: classError } = await table('classes').select('student_numbers').eq('class_name', ls.class_name).single();
      if (classError) throw classError;
      const allNumbers: number[] = classData?.student_numbers || [];
      const numbers = isIndividual ? allNumbers.filter(n => n === onlyStudent) : allNumbers;
      const nums = numbers.length ? numbers : [-1];

      const [studentsRes, lessonRecsRes, historyByStudent, homeworkRes, pointsRes, testsRes] = await Promise.all([
        table('students').select('id, student_number, username, first_name, last_name, parent_id').in('student_number', nums).neq('status', 'archived'),
        table('recitations').select('*').eq('lesson_id', ls.id).order('created_at', { ascending: true }),
        // سجل كل طالب على حدة: لا يضيع سجل من غاب أسابيع
        fetchStudentHistories(numbers, { excludeLessonId: ls.id }),
        table('homeworks').select('target_student_id, description, title').filter('description', 'ilike', lessonHomeworkPattern(ls.id)),
        table('student_points').select('id, student_number, points, reason').in('student_number', nums).like('reason', `%${tag}`),
        table('recitations').select('id, student_number, verses_quantity, notes, recitation_mark, created_at').in('student_number', nums).eq('recitations_category', 'test'),
      ]);
      if (studentsRes.error) throw studentsRes.error;
      const testsByStudent: Record<number, any[]> = {};
      (testsRes.data || []).forEach((x: any) => (testsByStudent[x.student_number] ||= []).push(x));
      const lists = { here: ls.students_here || [], absent: ls.students_absent || [], excused: ls.students_excused || [] };
      const savedBy: Record<number, any[]> = {};
      (lessonRecsRes.data || []).forEach((r: any) => (savedBy[r.student_number] ||= []).push(r));
      const hwBy = readHomeworks(onlyLessonHomeworks(homeworkRes.data, ls.id));
      const { bonusBy, manualBy, recPointsBy } = readPoints(pointsRes.data || [], tag, classCriteria);
      // واجب الدرس الماضي لكل طالب: يُفتح سجله على ما كان واجبه (طلب المعلم، 2026-12-10)
      const lastHwBy: Record<string, string> = {};
      const uuids = (studentsRes.data || []).map((st: any) => st.id);
      if (uuids.length) {
        const { data: prevHw } = await table('homeworks')
          .select('target_student_id, description, title, created_at')
          .in('target_student_id', uuids)
          .order('created_at', { ascending: false });
        (prevHw || []).forEach((hw: any) => {
          if (!hw.target_student_id || lastHwBy[hw.target_student_id] !== undefined) return;
          try {
            const d = JSON.parse(hw.description || '{}');
            if (String(d.lesson_id) === String(ls.id)) return;
            lastHwBy[hw.target_student_id] = d.text || '';
          } catch {
            /* وصف قديم ليس JSON */
          }
        });
      }

      const built: Row[] = (studentsRes.data || []).map((st: any) => {
        // السجل السابق مع تسميعات هذا الدرس (الأحدث أولاً) لمعرفة المشروع وآخر موضع
        const history = [...[...(savedBy[st.student_number] || [])].reverse(), ...(historyByStudent[st.student_number] || [])];
        const entries = {} as Record<Category, Entry>;
        ALL_CATEGORIES.forEach(cat => {
          const ofCat = history.filter((r: any) => r.recitations_category === cat);
          entries[cat] = prefillEntry(cat, ofCat[0], ofCat[1]);
        });
        // ما كان واجبه يتقدم على "ما يلي آخر تسميع" (قد يكون المعلم عدّل الواجب)، ما لم يُسمّع اليوم بعد
        if (!(savedBy[st.student_number] || []).length) {
          const starts = homeworkStarts(lastHwBy[st.id] || '');
          (Object.keys(starts) as Category[]).forEach(cat => {
            entries[cat] = { ...entries[cat], ...starts[cat], q_end: '', surah_name_end: '', startHint: null };
          });
        }
        // الاختبار: الجزء الذي وصل إليه في الحفظ (أو التلاوة)
        const lastTrack = history.find((r: any) => r.recitations_category === 'memorization') || history.find((r: any) => r.recitations_category === 'tilawa');
        const juz = juzOfRecord(lastTrack);
        if (juz) entries.test = { ...entries.test, q_start: String(juz) };
        return {
          student_number: st.student_number,
          uuid: st.id,
          parent_id: st.parent_id,
          first_name: st.first_name || st.username,
          fullName: st.first_name ? `${st.first_name} ${st.last_name || ''}`.trim() : st.username,
          attendance: statusOf(lists, st.student_number),
          saved: savedBy[st.student_number] || [],
          entries,
          homework: '',
          homeworkTouched: false,
          editing: null,
          notes: '',
          savedHomework: hwBy[st.id] || '',
          bonus: bonusBy[st.student_number] || {},
          manual: manualBy[st.student_number] || [],
          recPoints: recPointsBy[st.student_number] || 0,
          manualPoints: '',
          manualReason: '',
          project: projectFromHistory(history) || 'maher',
          sections: [],
          trackHistory: {
            memorization: history.filter((r: any) => r.recitations_category === 'memorization'),
            tilawa: history.filter((r: any) => r.recitations_category === 'tilawa'),
          },
          tests: testsByStudent[st.student_number] || [],
          finishedIqra: false,
        };
      });
      built.sort((a, b) => a.fullName.localeCompare(b.fullName, 'ar'));
      setRows(built);
      if (isIndividual) {
        const only = built[0];
        setReportSent(only ? store.reportSentText(ls.id, only.student_number) : null);
        // يفتح الطالب للتسميع، إلا إن كان قد سمّع اليوم فيظهر تقريره
        setOpenStudent(only && only.saved.length > 0 ? null : onlyStudent);
        setParentPhone('');
        if (only?.parent_id) {
          // '*' حتى تُقرأ خانة phone إن طُبِّقت (0003_parent_phone)، وإلا فالهاتف المحفوظ على جهاز المعلم
          table('parents')
            .select('*')
            .eq('id', only.parent_id)
            .maybeSingle()
            .then(({ data }: { data: any }) => setParentPhone(data?.phone || parentPhoneStore.all()[only.parent_id!] || ''))
            .catch(() => setParentPhone(parentPhoneStore.all()[only.parent_id!] || ''));
        }
      }
    } catch (err: any) {
      console.error(err);
      setError(err?.message || '');
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- مزامنة ما يسجله جهاز آخر (مثل الأستاذ المساعد) ---------------- */
  const syncFromServer = async () => {
    if (rows.length === 0 || !lesson) return;
    setSyncing(true);
    try {
      const numbers = rows.map(r => r.student_number);
      const helper = isHelperUser(user as Parameters<typeof isHelperUser>[0]);
      const [lessonRes, recsRes, pointsRes, hwRes, fresh] = await Promise.all([
        table('attendance_lessons').select('students_here, students_absent, students_excused').eq('id', lesson.id).single(),
        table('recitations').select('*').eq('lesson_id', lesson.id).order('created_at', { ascending: true }),
        table('student_points').select('id, student_number, points, reason').in('student_number', numbers).like('reason', `%${lessonTag}`),
        table('homeworks').select('target_student_id, description, title').filter('description', 'ilike', lessonHomeworkPattern(lesson.id)),
        // المساعد لا يعدّل الإعدادات: يأخذ ما غيّره المعلم أثناء الحلقة (من القاعدة فقط)
        helper ? loadClassSettings(lesson.class_name, false) : Promise.resolve(null),
      ]);
      if (lessonRes.error || recsRes.error) return;
      const liveCriteria = fresh?.source === 'db' ? fresh.settings.criteria : criteria;
      if (fresh?.source === 'db') {
        setCriteria(fresh.settings.criteria);
        setPointsMap(fresh.settings.pointsMap);
        setAutomation(fresh.settings.automation);
      }
      const lists = {
        here: lessonRes.data?.students_here || [],
        absent: lessonRes.data?.students_absent || [],
        excused: lessonRes.data?.students_excused || [],
      };
      const recsBy: Record<number, any[]> = {};
      (recsRes.data || []).forEach((r: any) => (recsBy[r.student_number] ||= []).push(r));
      const { bonusBy, manualBy, recPointsBy } = readPoints(pointsRes.data || [], lessonTag, liveCriteria);
      const hwBy = readHomeworks(onlyLessonHomeworks(hwRes.data, lesson.id));
      setRows(prev =>
        prev.map(r => ({
          ...r,
          attendance: statusOf(lists, r.student_number),
          saved: recsBy[r.student_number] || [],
          bonus: pointsRes.error ? r.bonus : bonusBy[r.student_number] || {},
          manual: pointsRes.error ? r.manual : manualBy[r.student_number] || [],
          recPoints: pointsRes.error ? r.recPoints : recPointsBy[r.student_number] || 0,
          savedHomework: hwRes.error ? r.savedHomework : hwBy[r.uuid] || '',
        })),
      );
    } finally {
      setSyncing(false);
    }
  };

  // تحديث تلقائي كل 20 ثانية حتى يرى كل معلم ما سجله الآخر
  useEffect(() => {
    if (loading) return;
    const timer = setInterval(() => {
      if (savingStudent === null && !bonusBusy && document.visibilityState === 'visible') syncFromServer();
    }, 20000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, savingStudent, bonusBusy, rows.length]);

  // "حفظ والتالي": يُظهر الطالب التالي تحت الرأس الثابت
  useEffect(() => {
    if (openStudent == null || scrollTarget.current !== openStudent) return;
    scrollTarget.current = null;
    rowRefs.current.get(openStudent)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [openStudent]);

  /* ------------------------------ مساعدات ------------------------------ */
  const updateRow = (num: number, patch: Partial<Row>) => setRows(prev => prev.map(r => (r.student_number === num ? { ...r, ...patch } : r)));
  const updateEntry = (num: number, cat: Category, patch: Partial<Entry>) =>
    setRows(prev => prev.map(r => (r.student_number === num ? { ...r, entries: { ...r.entries, [cat]: { ...r.entries[cat], ...patch } } } : r)));

  /**
   * الخانات الظاهرة لطالب: الرشيدي لمشروع اقرأ، وما اختاره المعلم لطالب الماهر (الحفظ، التلاوة، الاختبار...)،
   * والخانة التي يُعدَّل تسميعها وحدها أثناء التعديل. ما لم يُختر لا يظهر ولا يمنع الحفظ (طلب المعلم، 2026-12-10).
   */
  const sectionChoices: Category[] = [...visibleCategories, 'test'];
  const rowCategories = (row: Row): Category[] => {
    if (row.editing) return [row.editing.rec.recitations_category as Category];
    if (row.project === 'iqra') return ['reading'];
    return sectionChoices.filter(c => row.sections.includes(c));
  };
  const toggleSection = (row: Row, cat: Category) =>
    updateRow(row.student_number, { sections: row.sections.includes(cat) ? row.sections.filter(c => c !== cat) : [...row.sections, cat] });

  const dueExamOf = (row: Row) =>
    row.project === 'maher'
      ? dueExamForTrack('memorization', row.trackHistory.memorization, row.tests) || dueExamForTrack('tilawa', row.trackHistory.tilawa, row.tests)
      : null;

  const openDueExam = (row: Row) => {
    const due = dueExamOf(row);
    if (!due) return;
    setRows(prev =>
      prev.map(r =>
        r.student_number === row.student_number
          ? {
              ...r,
              sections: r.sections.includes('test') ? r.sections : [...r.sections, 'test'],
              entries: {
                ...r.entries,
                test: { ...r.entries.test, examKind: due.kind, examTrack: due.track, q_start: String(due.from), q_end: due.to !== due.from ? String(due.to) : '' },
              },
            }
          : r,
      ),
    );
    setOpenStudent(row.student_number);
  };

  const suggestedHomework = (row: Row) => suggestHomework(rowCategories(row).map(c => row.entries[c]));

  /** الواجب كما سيُحفظ: ما كتبه المعلم، أو ما يكتبه الموقع وحده إن كانت الأتمتة مفعّلة */
  const effectiveHomework = (row: Row) =>
    row.homeworkTouched || !automation.autoHomework || row.editing || row.savedHomework ? row.homework : suggestedHomework(row);

  /** يفتح تسميعاً محفوظاً في خانته للتعديل */
  const startEdit = (row: Row, rec: SavedRec) => {
    const cat = rec.recitations_category as Category;
    if (!ALL_CATEGORIES.includes(cat) || cat === 'test') return;
    const arr: number[] = (rec.recitation_type === 'pages' ? rec.pages_quanity : rec.verses_quantity) || [];
    const mark = canonicalMarkText(rec.recitation_mark) || '';
    const entry: Entry = {
      ...emptyEntry(cat),
      recitation_type: (rec.recitation_type === 'juz' ? 'pages' : rec.recitation_type) as RecType,
      surah_name: rec.surah_name || '',
      surah_name_end: rec.surah_name_end || '',
      q_start: arr[0] != null ? String(arr[0]) : '',
      q_end: arr[1] != null ? String(arr[1]) : '',
      mark,
      points: mark ? String(pointsMap[mark] ?? '') : '',
    };
    if (cat === 'revision' && !visibleCategories.includes('revision')) setVisibleCategories(prev => [...prev, 'revision']);
    setRows(prev =>
      prev.map(r =>
        r.student_number === row.student_number
          ? {
              ...r,
              project: cat === 'reading' ? 'iqra' : r.project === 'iqra' ? 'maher' : r.project,
              editing: { rec, backup: r.entries[cat] },
              entries: { ...r.entries, [cat]: entry },
            }
          : r,
      ),
    );
    setOpenStudent(row.student_number);
  };

  const cancelEdit = (row: Row) => {
    if (!row.editing) return;
    const cat = row.editing.rec.recitations_category as Category;
    updateRow(row.student_number, {
      editing: null,
      entries: { ...row.entries, [cat]: row.editing.backup },
      project: projectFromHistory([...row.saved].reverse()) || row.project,
    });
  };

  /* ------------------------------ معايير النقاط بدرجات ------------------------------ */
  /**
   * يحفظ درجة معيار لطالب في هذا الدرس: صف واحد لكل معيار، سببه ثابت والنقاط نقاط الدرجة.
   * يبحث في القاعدة أولاً، فإن كان جهاز آخر (المساعد) قد قيّم المعيار يُعدَّل صفه بدل إضافة صف ثانٍ.
   */
  const writeCriterion = async (row: Row, c: CriterionDef, level: LevelDef): Promise<CriterionRec> => {
    const pts = level.points;
    const reason = bonusReason(c);
    const { data: found, error: findErr } = await table('student_points').select('id').eq('student_number', row.student_number).eq('reason', reason);
    if (findErr) throw findErr;
    const existingId: string | undefined = row.bonus[c.id]?.id ?? found?.[0]?.id;
    if (existingId) {
      // والسبب أيضاً: إن غيّر المعلم اسم المعيار يُحفظ باسمه الجديد
      const { error: err } = await table('student_points').update({ points: pts, reason }).eq('id', existingId);
      if (err) throw err;
      return { id: existingId, points: pts };
    }
    const insertRow: Record<string, unknown> = { student_number: row.student_number, points: pts, reason, teacher_id: user?.id };
    if (sem) insertRow.semester_id = sem;
    const { data, error: err } = await table('student_points').insert([insertRow]).select('id, points').single();
    if (err) throw err;
    return { id: data.id as string, points: data.points as number };
  };

  const setRowCriterion = (num: number, key: string, rec: CriterionRec | null) =>
    setRows(prev =>
      prev.map(r => {
        if (r.student_number !== num) return r;
        const bonus = { ...r.bonus };
        if (rec) bonus[key] = rec;
        else delete bonus[key];
        return { ...r, bonus };
      }),
    );

  /** يختار المعلم درجة معيار (أو null لإلغاء التقييم) */
  const gradeCriterion = async (row: Row, c: CriterionDef, level: LevelDef | null) => {
    if (bonusBusy) return;
    const key = c.id;
    setBonusBusy(`${row.student_number}:${key}`);
    setPickingCriterion(null);
    try {
      if (level === null) {
        const existing = row.bonus[key];
        if (existing) {
          const { error: err } = await table('student_points').delete().eq('id', existing.id);
          if (err) throw err;
        }
        setRowCriterion(row.student_number, key, null);
      } else {
        setRowCriterion(row.student_number, key, await writeCriterion(row, c, level));
      }
    } catch (e) {
      fail(t('hqErrPoints'), e);
    } finally {
      setBonusBusy(null);
    }
  };

  /**
   * الأتمتة: من صار حاضراً يأخذ الدرجة العليا في المعايير التلقائية التي لم يُقيَّم فيها بعد.
   * يغيّر المعلم بعدها الاستثناء فقط (متأخر، يحتاج تنبيهاً).
   */
  const autoGrantCriteria = async (targets: Row[]) => {
    const jobs = targets.flatMap(r => criteriaToAutoGrant(criteria, r.bonus).map(c => ({ r, c })));
    if (jobs.length === 0) return;
    const results = await Promise.allSettled(
      jobs.map(async ({ r, c }) => ({ num: r.student_number, key: c.id, rec: await writeCriterion(r, c, topLevelOf(c)) })),
    );
    results.forEach(res => {
      if (res.status === 'fulfilled') setRowCriterion(res.value.num, res.value.key, res.value.rec);
    });
    if (results.some(res => res.status === 'rejected')) fail(t('hqErrPointsSome'));
  };

  /** الغائب والمعذور لا تُحسب له معايير هذا الدرس (كانت قد أُعطيت قبل تغيير حضوره) */
  const clearCriteria = async (row: Row) => {
    const ids = Object.values(row.bonus).map(b => b!.id);
    if (ids.length === 0) return;
    const { error: err } = await table('student_points').delete().in('id', ids);
    if (err) {
      fail(t('hqErrPoints'), err);
      return;
    }
    updateRow(row.student_number, { bonus: {} });
  };

  /** زيادة (sign = 1) أو خصم (sign = -1) نقاط يدوياً لطالب */
  const adjustPoints = async (row: Row, sign: 1 | -1) => {
    const amount = Math.abs(parseInt(row.manualPoints));
    if (!amount) {
      fail(t('hqErrAdjustCount'));
      return;
    }
    setBonusBusy(`${row.student_number}:manual`);
    try {
      const reasonText = row.manualReason.trim() || (sign > 0 ? 'نقاط إضافية' : 'خصم نقاط');
      const insertRow: Record<string, unknown> = { student_number: row.student_number, points: sign * amount, reason: manualReason(reasonText), teacher_id: user?.id };
      if (sem) insertRow.semester_id = sem;
      const { data, error: err } = await table('student_points').insert([insertRow]).select('id, points').single();
      if (err) throw err;
      setRows(prev =>
        prev.map(r =>
          r.student_number === row.student_number
            ? { ...r, manual: [...r.manual, { id: data.id, points: data.points, reason: reasonText }], manualPoints: '', manualReason: '' }
            : r,
        ),
      );
    } catch (e) {
      fail(t('hqErrPoints'), e);
    } finally {
      setBonusBusy(null);
    }
  };

  const removeManual = async (row: Row, id: string) => {
    if (!(await confirm({ title: t('hqConfirmRemoveAdjust'), tone: 'danger', confirmLabel: t('hqDelete') }))) return;
    const { error: err } = await table('student_points').delete().eq('id', id);
    if (err) {
      fail(t('hqErrDelete'), err);
      return;
    }
    setRows(prev => prev.map(r => (r.student_number === row.student_number ? { ...r, manual: r.manual.filter(m => m.id !== id) } : r)));
  };

  /** يعطي الدرجة العليا في المعيار لكل الحاضرين الذين لم يُقيَّموا فيه بعد */
  const bonusForAllPresent = async (c: CriterionDef, includeUnmarked = false) => {
    const key = c.id;
    // في شاشة واجب الدرس قد لا يكون الحضور سُجّل بعد (الدرس قبل التسميع): لكل من ليس غائباً ولا معذوراً
    const targets = rows.filter(r => (r.attendance === 'present' || (includeUnmarked && r.attendance === null)) && !r.bonus[key]);
    if (targets.length === 0) {
      toast({ title: t('critGiveAllNone') });
      return;
    }
    setBonusBusy(`all:${key}`);
    try {
      const results = await Promise.allSettled(targets.map(async r => [r.student_number, await writeCriterion(r, c, topLevelOf(c))] as const));
      results.forEach(res => {
        if (res.status === 'fulfilled') setRowCriterion(res.value[0], key, res.value[1]);
      });
      if (results.some(res => res.status === 'rejected')) fail(t('hqErrPointsSome'));
    } finally {
      setBonusBusy(null);
    }
  };

  /* ------------------------------ الحضور ------------------------------ */
  /** يعرض القوائم كما هي في القاعدة بعد الحفظ (وفيها ما سجله جهاز آخر) */
  const applyServerAttendance = (lists: { here: number[]; absent: number[]; excused: number[] }) =>
    setRows(prev => prev.map(r => ({ ...r, attendance: statusOf(lists, r.student_number) })));

  /** يحفظ حضور هذا الطالب وحده، فلا يمحو ما سجله المساعد أو المعلم على جهاز آخر */
  const setAttendance = async (row: Row, action: Present) => {
    if (!lesson) return;
    const n = row.student_number;
    const prev = row.attendance;
    updateRow(n, { attendance: action });
    try {
      applyServerAttendance(await saveAttendance(lesson.id, n, action));
    } catch (e) {
      updateRow(n, { attendance: prev });
      fail(t('hqErrAttendance'), e);
      return;
    }
    // التسميع الفردي ليس درس الحلقة: لا تُعطى فيه معايير الحضور والأدب ولا تُحذف
    if (isIndividual) return;
    if (action === 'present') await autoGrantCriteria([{ ...row, attendance: action }]);
    else await clearCriteria(row);
  };

  const markAllPresent = async () => {
    if (!lesson || !rows.some(r => r.attendance === null)) return;
    try {
      // "الباقون" حسب القاعدة لحظة الكتابة، لا حسب هذه الشاشة: من سجّله جهاز آخر غائباً يبقى غائباً
      const before = await fetchAttendance(lesson.id);
      const lists = await saveAttendance(
        lesson.id,
        rows.map(r => r.student_number),
        'present',
        { onlyIfUnmarked: true },
      );
      applyServerAttendance(lists);
      const marked = rows.filter(r => statusOf(before, r.student_number) === null && statusOf(lists, r.student_number) === 'present');
      await autoGrantCriteria(marked);
    } catch (e) {
      fail(t('hqErrAttendance'), e);
      load();
    }
  };

  /* ------------------------------ حفظ التسميع ------------------------------ */
  const problemText = (p: SaveProblem) => {
    switch (p.kind) {
      case 'badScore':
        return t('hqErrScore');
      case 'noScore':
        return t('hqErrNoScore');
      case 'incomplete':
        return t(p.category === 'test' ? 'hqErrIncompleteTest' : 'hqErrIncomplete', { label: t(CATEGORY_LABEL_KEY[p.category]) });
      case 'nothing':
        return p.project === 'iqra' ? t('hqErrNothingIqra') : t('hqErrNothingMaher');
      case 'notPositive':
        return t('hqErrPositive', { label: t(CATEGORY_LABEL_KEY[p.category]) });
      case 'tooLarge':
        return t('hqErrTooLarge', { label: t(CATEGORY_LABEL_KEY[p.category]), n: p.limit });
      case 'noSurah':
        return t('hqErrNoSurah', { label: t(CATEGORY_LABEL_KEY[p.category]) });
    }
  };

  const saveStudent = async (row: Row): Promise<boolean> => {
    if (!lesson) return false;
    const shown = rowCategories(row).map(c => row.entries[c]);
    const homework = effectiveHomework(row).trim();
    const problem = validateEntries(shown, homework, row.project);
    if (problem) {
      fail(problemText(problem));
      return false;
    }
    const filled = shown.filter(isEntryReady);
    // التسميع الفردي بلا نقاط إن اختار المعلم ذلك في الإعدادات
    const pointsOf = (e: Entry) => (isIndividual && !automation.individualPoints ? 0 : parseInt(e.points) || 0);

    setSavingStudent(row.student_number);
    try {
      // تسجيل الحضور تلقائياً عند التسميع
      if (row.attendance !== 'present' && filled.length > 0) await setAttendance(row, 'present');

      const inserted: any[] = [];
      let edited: SavedRec | null = null;
      for (const e of filled) {
        const payload: any = {
          student_number: row.student_number,
          recitation_mark: e.category === 'test' ? `${Number(e.score)}/100` : e.mark || null,
          subject_category: e.category === 'reading' ? 'rashidi' : 'quran',
          notes:
            e.category === 'test'
              ? `${examNote(e.examKind, e.examTrack)}${row.notes ? ' - ' + sanitizeInput(row.notes) : ''}`
              : row.notes
                ? sanitizeInput(row.notes)
                : '',
          ...entryToRecord(e),
        };
        if (row.editing && row.editing.rec.recitations_category === e.category) {
          // تعديل تسميع محفوظ: يُعدَّل صفه ونقاطه، ولا يُضاف تسميع جديد
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { student_number: _n, ...changes } = payload;
          edited = await updateRecitation({ rec: row.editing.rec, lesson, changes, points: pointsOf(e), teacherId: user?.id, semesterId: sem });
          continue;
        }
        // التسميع ونقاطه معاً (سبب النقاط يحمل وسم الدرس). إن فشلت النقاط لا يبقى التسميع وحده
        inserted.push(await recordRecitation({ lesson, record: payload, points: pointsOf(e), teacherId: user?.id, semesterId: sem }));
      }

      if (homework) {
        const taskData = {
          type: 'task',
          text: sanitizeInput(homework),
          images: [],
          source: 'recitation_module',
          recitation_id: inserted[0]?.id ?? null,
          lesson_id: lesson.id,
        };
        const { error: hwErr } = await table('homeworks').insert([
          {
            title: `واجب يوم (${dmy(new Date())})`,
            description: JSON.stringify(taskData),
            target_class: lesson.class_name,
            target_student_id: row.uuid,
            teacher_id: user?.id,
          },
        ]);
        if (hwErr) console.error('homework insert failed', hwErr);
      }

      // التسميع الفردي: لا إشعار وحده بعد الحفظ، بل يظهر التقرير ويرسله المعلم بضغطة (sendReport)
      // نقاط التسميع في هذا الدرس بعد الحفظ (للتقرير): تُقرأ من القاعدة فتشمل التعديل والحذف
      let recPoints = row.recPoints;
      if (isIndividual) {
        const { data: pts } = await table('student_points').select('points, reason').eq('student_number', row.student_number).like('reason', `%${lessonTag}`);
        if (pts) recPoints = (pts as any[]).filter(p => isRecitationPointsReason(p.reason)).reduce((a, p) => a + (Number(p.points) || 0), 0);
      }

      // تحديث السطر: الحقول الجديدة تبدأ من بعد ما سُمّع الآن
      const freshEntries = { ...row.entries };
      filled.forEach(e => {
        const rec = inserted.find(r => r.recitations_category === e.category) || (edited && edited.recitations_category === e.category ? edited : null);
        freshEntries[e.category] = rec ? prefillEntry(e.category, rec) : emptyEntry(e.category);
      });
      const swapEdited = <T extends { id?: unknown }>(list: T[]): T[] => (edited ? list.map(r => (r.id === edited!.id ? { ...r, ...edited } : r)) : list);

      // إتمام كتاب الرشيدي: ينتقل الطالب إلى مشروع الماهر بالقرآن
      const readingRec = inserted.find(r => r.recitations_category === 'reading');
      const finishedIqra = !!readingRec && Math.max(0, ...((readingRec.pages_quanity || []) as number[])) >= RASHIDI_PAGES;

      const nextRows = rows.map(r =>
        r.student_number === row.student_number
          ? {
              ...r,
              attendance: (filled.length > 0 ? 'present' : r.attendance) as Attendance,
              saved: [...swapEdited(r.saved), ...inserted],
              editing: null,
              homeworkTouched: false,
              entries: freshEntries,
              trackHistory: {
                memorization: [...inserted.filter(x => x.recitations_category === 'memorization'), ...swapEdited(r.trackHistory.memorization)],
                tilawa: [...inserted.filter(x => x.recitations_category === 'tilawa'), ...swapEdited(r.trackHistory.tilawa)],
              },
              tests: [...r.tests, ...inserted.filter(x => x.recitations_category === 'test')],
              sections: [],
              project: finishedIqra ? ('maher' as const) : r.project,
              finishedIqra: finishedIqra || r.finishedIqra,
              homework: '',
              notes: '',
              recPoints,
              savedHomework: homework ? (r.savedHomework ? `${r.savedHomework}\n${homework}` : homework) : r.savedHomework,
            }
          : r,
      );
      const savedRow = nextRows.find(x => x.student_number === row.student_number)!;
      // المعايير والتعديل اليدوي من الحالة الأحدث: قد تكون أُعطيت تلقائياً أثناء الحفظ
      setRows(prev => prev.map(r => (r.student_number === row.student_number ? { ...savedRow, bonus: r.bonus, manual: r.manual } : r)));

      // الانتقال تلقائياً إلى الطالب التالي الذي لم يُسمّع بعد (إن لم يوقفه المعلم، ولا بعد تعديل)
      if (!automation.autoNext || edited || isIndividual) {
        setOpenStudent(null);
        // التسميع الفردي: يظهر التقرير وحده تحت الطالب
        if (isIndividual) setTimeout(() => reportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
        return true;
      }
      const next = nextPendingStudent(nextRows, row.student_number);
      scrollTarget.current = next;
      setOpenStudent(next);
      return true;
    } catch (e) {
      console.error(e);
      fail(t('hqErrSave'), e);
      return false;
    } finally {
      setSavingStudent(null);
    }
  };

  const deleteSaved = async (row: Row, rec: any) => {
    if (!lesson) return;
    const ok = await confirm({
      title: t('hqConfirmDeleteRec', { what: buildReason(rec), name: row.fullName }),
      tone: 'danger',
      confirmLabel: t('hqDelete'),
    });
    if (!ok) return;
    try {
      // يحذف نقاط هذا التسميع وحده، لا نقاط تسميع مشابه في أسبوع آخر
      await deleteRecitation(rec, lesson, row.uuid);
      updateRow(row.student_number, {
        saved: row.saved.filter(r => r.id !== rec.id),
        // نقاط التسميع المحذوف حُذفت معه
        recPoints: isIndividual ? Math.max(0, row.recPoints - (pointsMap[canonicalMarkText(rec.recitation_mark) || ''] ?? 0)) : row.recPoints,
      });
    } catch (e) {
      fail(t('hqErrDelete'), e);
    }
  };

  /* ------------------------------ إنهاء الحلقة ------------------------------ */
  /** إشعار واحد لكل طالب ولكل عائلة يجمع حضور اليوم وتسميعه وواجبه، بدل إشعار لكل ضغطة */
  const endHalaqa = async () => {
    if (!lesson) return;
    const sending = buildEndOfHalaqaNotifications(rows, lesson.class_name);
    if (notified) {
      const again = await confirm({ title: t('hqResendTitle'), description: t('hqResendHint'), confirmLabel: t('hqResend') });
      if (!again) return;
    } else if (sending.length > 0) {
      const ok = await confirm({
        title: t('hqEndTitle'),
        description: t('hqEndHint', { n: sending.length }),
        confirmLabel: t('hqEndConfirm'),
      });
      if (!ok) return;
    }
    const results = await Promise.allSettled(sending.map(n => createNotification(n)));
    store.markNotified(lesson.id);
    setNotified(true);
    if (results.some(r => r.status === 'rejected')) fail(t('hqErrNotify'));
    else toast({ title: t('hqEndDone', { n: sending.length }) });
    // بعد الإنهاء: نقاط كل الطلاب للحصالات، و"تم" يرجع إلى اليوم (طلب المعلم، 2026-12-10)
    setPointsView('afterEnd');
  };

  /* ------------------------------ تقرير التسميع الفردي ------------------------------ */
  /** نقاط الطالب في هذا الدرس للتقرير، أو null إن كان التسميع الفردي بلا نقاط */
  const individualPointsOf = (row: Row): number | null => {
    const total = row.recPoints + row.manual.reduce((a, m) => a + (Number(m.points) || 0), 0);
    return !automation.individualPoints && total === 0 ? null : total;
  };
  const only = isIndividual ? rows[0] : undefined;
  const individualReport =
    only && lesson && only.saved.length > 0
      ? buildIndividualReport({
          firstName: only.first_name,
          className: lesson.class_name,
          lessonDate: lesson.lesson_date,
          saved: only.saved,
          homework: only.savedHomework,
          points: individualPointsOf(only),
        })
      : null;

  /** يرسل التقرير لولي الأمر (وحساب الطالب) إشعاراً في الموقع */
  const sendReport = async () => {
    if (!only || !lesson || !individualReport) return;
    if (!only.parent_id) return;
    setReportSending(true);
    try {
      const base = { title: individualReport.title, message: individualReport.message, type: 'recitation', section_id: 'recitation' };
      await Promise.all([createNotification({ ...base, user_id: only.parent_id }), createNotification({ ...base, user_id: only.uuid })]);
      store.markReportSent(lesson.id, only.student_number, individualReport.message.Ar);
      setReportSent(individualReport.message.Ar);
      toast({ title: t('irSentToast', { name: only.first_name }) });
    } catch (e) {
      fail(t('irErr'), e);
    } finally {
      setReportSending(false);
    }
  };

  /* ------------------------------ التسجيل بالصوت ------------------------------ */
  /**
   * يقول المعلم اسم الطالب وما سمّعه، فيعرف الموقع مشروعه (اقرأ أو الماهر) ويملأ خاناته، ويكتب الواجب
   * إن لم يقله. الحضور والتأخر ("عمر متأخر"، "خالد غائب") يُسجَّلان مباشرة. (طلب المعلم 2026-12-10)
   */
  /* ------------------------------ عرض ------------------------------ */
  const progress = useMemo(() => halaqaProgress(rows), [rows]);
  const shownCriteria = activeCriteria(criteria);
  const manualCriteria = shownCriteria.filter(c => !c.auto);

  if (loading) {
    return (
      <div className="flex justify-center py-24" role="status" aria-label={t('loading')}>
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden />
      </div>
    );
  }
  if (forbidden) {
    return (
      <div className="container mx-auto max-w-3xl px-4" data-testid="halaqa-forbidden">
        <ErrorState title={t('hqNotYourClass')} onRetry={onBack} retryLabel={t('tabToday')} />
      </div>
    );
  }
  if (error || !lesson) {
    return (
      <div className="container mx-auto max-w-3xl px-4">
        <ErrorState title={t('hqLoadError')} description={error} onRetry={load} retryLabel={t('hqRetry')} />
      </div>
    );
  }

  /** حذف درس اليوم بكل ما سُجِّل فيه (التسميع والنقاط والواجبات)، ثم الرجوع */
  const deleteThisLesson = async () => {
    const ok = await confirm({
      title: t('logDeleteTitle', { name: lesson.class_name, date: fmt.date(lesson.lesson_date) }),
      description: t('logDeleteHint'),
      tone: 'danger',
      confirmLabel: t('hqDelete'),
    });
    if (!ok) return;
    try {
      await deleteLessonCascade(lesson);
      onBack();
    } catch (e) {
      toast({ title: t('hqErrDelete'), description: (e as { message?: string })?.message, variant: 'destructive' });
    }
  };
  const settingsDialog = (
    <HalaqaSettings
      open={showSettings}
      onOpenChange={setShowSettings}
      automation={automation}
      onAutomation={next => {
        setAutomation(next);
        saveClassSettings(lesson.class_name, { pointsMap, criteria, automation: next }).then(setSettingsSource);
      }}
      pointsMap={pointsMap}
      onPointsMap={next => {
        setPointsMap(next);
        saveClassSettings(lesson.class_name, { pointsMap: next, criteria, automation }).then(setSettingsSource);
      }}
      className={lesson.class_name}
      criteria={criteria}
      onCriteria={next => {
        setCriteria(next);
        saveClassSettings(lesson.class_name, { pointsMap, criteria: next, automation }).then(setSettingsSource);
      }}
      defaults={() => defaultCriteria()}
      source={settingsSource}
    />
  );

  // شاشة واجب الدرس: المعايير كلها ما عدا الحضور في الوقت، والمختار أولاً واجب الدرس (tafsir) أو ما بعده
  if (view === 'lesson' && !isIndividual) {
    const choices = shownCriteria.filter(c => c.id !== 'punctual');
    const selected =
      choices.find(c => c.id === lessonCriterionId) ?? choices.find(c => c.id === 'tafsir') ?? choices.find(c => c.id !== 'behavior') ?? choices[0] ?? null;
    return (
      <>
        <LessonHomeworkPage
          className={lesson.class_name}
          lessonDate={lesson.lesson_date}
          rows={rows}
          choices={choices}
          selected={selected}
          busy={bonusBusy}
          onSelect={setLessonCriterionId}
          onGrade={gradeCriterion}
          onGiveAll={c => bonusForAllPresent(c, true)}
          onBack={onBack}
          onOpenHalaqa={() => onSwitchView?.('halaqa')}
          onSettings={() => setShowSettings(true)}
        />
        {settingsDialog}
        {confirmDialog}
      </>
    );
  }

  const shownRows = rows.filter(
    r => !(hideDone && openStudent !== r.student_number && (r.saved.length > 0 || r.attendance === 'absent' || r.attendance === 'excused')),
  );

  return (
    <div className="container mx-auto max-w-6xl px-3 pb-40 md:px-6">
      <HalaqaHeader
        className={lesson.class_name}
        lessonDate={lesson.lesson_date}
        isIndividual={isIndividual}
        individualName={rows[0]?.fullName}
        progress={progress}
        hideDone={hideDone}
        syncing={syncing}
        visibleCategories={visibleCategories}
        manualCriteria={manualCriteria}
        busy={bonusBusy}
        notified={notified}
        onBack={onBack}
        onAllPresent={markAllPresent}
        onToggleHideDone={() => setHideDone(h => !h)}
        onToggleCategory={cat =>
          setVisibleCategories(prev => (prev.includes(cat) ? prev.filter(c => c !== cat) : ENTRY_CATEGORIES.filter(c => c === cat || prev.includes(c))))
        }
        onGiveAll={bonusForAllPresent}
        onSync={syncFromServer}
        onOpenCards={onOpenCards && !isIndividual ? () => onOpenCards(lesson) : undefined}
        onSendLessonLink={
          // درس خاص عن بعد: رابط الدرس لولي أمره من مركز الإرسال (docs/MESSAGES_CENTER.md)
          isIndividual && rows[0] && canAccess(user as Parameters<typeof canAccess>[0], 'messages')
            ? () => navigate(`/dashboard?section=messages&tab=lesson&student=${encodeURIComponent(rows[0].uuid)}`)
            : undefined
        }
        onSettings={() => setShowSettings(true)}
        onDelete={isHelperUser(user as Parameters<typeof isHelperUser>[0]) ? undefined : deleteThisLesson}
        onOpenLesson={!isIndividual && onSwitchView ? () => onSwitchView('lesson') : undefined}
        onEnd={endHalaqa}
        onShowPoints={!isIndividual ? () => setPointsView('menu') : undefined}
      />

      {rows.length === 0 ? (
        <EmptyState title={t('hqNoStudents')} />
      ) : (
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2 md:gap-3" data-testid="halaqa-rows">
          {shownRows.map(row => {
            const isOpen = openStudent === row.student_number;
            const criteria = (
              <CriteriaChips
                row={row}
                criteria={shownCriteria}
                picking={pickingCriterion}
                busy={bonusBusy}
                onPick={setPickingCriterion}
                onGrade={(c, level) => gradeCriterion(row, c, level)}
              />
            );
            return (
              <StudentRow
                key={row.student_number}
                ref={el => {
                  if (el) rowRefs.current.set(row.student_number, el);
                  else rowRefs.current.delete(row.student_number);
                }}
                row={row}
                index={rows.indexOf(row)}
                isOpen={isOpen}
                isIndividual={isIndividual}
                due={dueExamOf(row)}
                onToggle={() => setOpenStudent(isOpen ? null : row.student_number)}
                onAttendance={status => setAttendance(row, status)}
                onDueExam={() => openDueExam(row)}
                criteria={criteria}
              >
                <RowEditor
                  row={row}
                  categories={rowCategories(row)}
                  offered={sectionChoices}
                  onToggleSection={cat => toggleSection(row, cat)}
                  pointsMap={pointsMap}
                  hidePoints={isIndividual && !automation.individualPoints}
                  homework={effectiveHomework(row)}
                  showSuggest={!automation.autoHomework || row.homeworkTouched || !!row.savedHomework}
                  saving={savingStudent === row.student_number}
                  busy={!!bonusBusy}
                  onPatch={patch => updateRow(row.student_number, patch)}
                  onEntry={(cat, patch) => updateEntry(row.student_number, cat, patch)}
                  onSuggest={() => updateRow(row.student_number, { homework: suggestedHomework(row), homeworkTouched: true })}
                  onEdit={rec => startEdit(row, rec)}
                  onCancelEdit={() => cancelEdit(row)}
                  onDelete={rec => deleteSaved(row, rec)}
                  onAdjust={sign => adjustPoints(row, sign)}
                  onRemoveManual={id => removeManual(row, id)}
                  onSave={() => saveStudent(row)}
                />
              </StudentRow>
            );
          })}
          {isIndividual && individualReport && rows[0] && (
            <IndividualReport
              ref={reportRef}
              name={rows[0].first_name}
              saved={rows[0].saved}
              homework={rows[0].savedHomework}
              points={individualPointsOf(rows[0])}
              hasParent={!!rows[0].parent_id}
              state={reportSent === null ? 'new' : reportSent === individualReport.message.Ar ? 'sent' : 'changed'}
              sending={reportSending}
              whatsappHref={whatsappLink(parentPhone, individualReport.whatsapp)}
              onSend={sendReport}
            />
          )}
        </div>
      )}

      {settingsDialog}
      {confirmDialog}
      {!isIndividual && (
        <SessionPointsDialog
          open={pointsView !== 'closed'}
          onOpenChange={o => {
            if (o) return;
            if (pointsView === 'afterEnd') onBack();
            else setPointsView('closed');
          }}
          lessonId={lesson.id}
          className={lesson.class_name}
          lessonDate={lesson.lesson_date}
          rows={rows}
          criteria={criteria}
          onDone={pointsView === 'afterEnd' ? onBack : undefined}
        />
      )}
    </div>
  );
};

export default HalaqaPage;
