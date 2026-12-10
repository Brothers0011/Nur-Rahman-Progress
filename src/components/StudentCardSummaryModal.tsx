import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import { supabase } from '@/integrations/supabase/client';
import { lessonHomeworkPattern, onlyLessonHomeworks } from '@/data/homeworks';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  FileText,
  Download,
  Loader2,
  UserCheck,
  Palette,
  CheckCircle2,
  Calendar,
  Sparkles
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useLanguage } from '@/hooks/useLanguage';
import { guessCardLevel, loadCardLevel, saveCardLevel } from '@/features/family-cards/cardLevel';
import { buildCardData, renderCardCanvas, type PointRow } from '@/features/family-cards/todayCard';
import { loadCriteria } from '@/features/teacher-session/storage';
import { loadClassSettings } from '@/features/teacher-session/classSettings';
import { currentSemesterOf, inSemester, semesterTotal } from '@/domain/points';
import { activeCriteria, reasonOf, type CriterionDef } from '@/features/teacher-session/criteria';
import {
  fitStudentCardHtml,
  ensureCardFont,
  withTextBaselineFix,
  CARD_WIDTH,
  CARD_HEIGHT,
  type StudentCardData,
  CARD_PRINT_SCALE,
} from '@/utils/studentCardHtml';

interface StudentCardSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  lesson: any;
}

interface StudentPresentInfo {
  studentNumber: number;
  fullName: string;
  studentUuid: string;
  recitations?: any[];
  homeworkText?: string;
  totalPoints?: number;
  pointRows?: PointRow[];
}

export const StudentCardSummaryModal: React.FC<StudentCardSummaryModalProps> = ({
  isOpen,
  onClose,
  lesson,
}) => {
  const { toast } = useToast();
  const { t, language } = useLanguage();
  const isRtl = language === 'Ar';
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [presentStudents, setPresentStudents] = useState<StudentPresentInfo[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<StudentPresentInfo | null>(null);
  const [designModalOpen, setDesignModalOpen] = useState(false);
  const [selectedDesign, setSelectedDesign] = useState<'level1' | 'level2'>('level1');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  /** هل مستوى البطاقة محفوظ لهذه الحلقة (لا مخمّن من اسمها)؟ */
  const [levelExplicit, setLevelExplicit] = useState(false);
  const [cardCriteria, setCardCriteria] = useState<CriterionDef[] | null>(null);
  const chooseDesign = (level: 'level1' | 'level2') => {
    setSelectedDesign(level);
    setLevelExplicit(true);
    if (lesson?.class_name) saveCardLevel(String(lesson.class_name), level);
  };
  const [batchProgress, setBatchProgress] = useState<number | null>(null);

  // Fetch present students when modal opens
  React.useEffect(() => {
    if (isOpen && lesson) {
      // مستوى الحلقة المحفوظ صراحة (ق12)، وإلا التخمين من اسمها حتى يختار المعلم مرة
      const cls = String(lesson.class_name || '');
      setSelectedDesign(guessCardLevel(cls));
      setLevelExplicit(false);
      loadCardLevel(cls).then(r => { setSelectedDesign(r.level); setLevelExplicit(r.explicit); });
      // معايير الحلقة من القاعدة إن وُجدت، وإلا من الجهاز (classSettings.ts)
      setCardCriteria(null);
      loadClassSettings(cls, false).then(r => setCardCriteria(r.settings.criteria)).catch(() => undefined);
      loadPresentStudents();
    } else {
      setPresentStudents([]);
      setSelectedStudent(null);
      setDesignModalOpen(false);
    }
  }, [isOpen, lesson]);

  const loadPresentStudents = async () => {
    if (!lesson) return;
    setLoadingStudents(true);
    try {
      // 1. Get the latest attendance data for this lesson
      const { data: lessonData, error: lessonError } = await supabase
        .from('attendance_lessons')
        .select('students_here')
        .eq('id', lesson.id)
        .single();

      if (lessonError) throw lessonError;

      const hereList: number[] = lessonData?.students_here || lesson.students_here || [];

      if (hereList.length === 0) {
        setPresentStudents([]);
        setLoadingStudents(false);
        return;
      }

      // 2. Fetch students, recitations, homeworks, and points ALL IN PARALLEL in one single batch
      const [studentsRes, recitationsRes, homeworksRes, pointsRes, semestersRes] = await Promise.all([
        supabase
          .from('students')
          .select('id, student_number, username, first_name, last_name')
          .in('student_number', hereList)
          .neq('status', 'archived'),
        supabase
          .from('recitations')
          .select('*')
          .eq('lesson_id', lesson.id)
          .in('student_number', hereList),
        (supabase.from('homeworks' as any) as any)
          .select('*')
          .filter('description', 'ilike', lessonHomeworkPattern(lesson.id)),
        (supabase.from('student_points' as any) as any)
          .select('student_number, points, reason, created_at, semester_id')
          .in('student_number', hereList),
        supabase.from('semesters').select('id, is_current'),
      ]);

      if (studentsRes.error) throw studentsRes.error;

      // Group recitations by studentNumber
      const recitationsByStudent: Record<number, any[]> = {};
      (recitationsRes.data || []).forEach((r: any) => {
        if (!recitationsByStudent[r.student_number]) recitationsByStudent[r.student_number] = [];
        recitationsByStudent[r.student_number].push(r);
      });

      // Group homeworks by target_student_id
      const homeworkByStudentId: Record<string, string> = {};
      onlyLessonHomeworks(homeworksRes.data, lesson.id).forEach((hw: any) => {
        if (hw.target_student_id && !homeworkByStudentId[hw.target_student_id]) {
          try {
            const parsed = JSON.parse(hw.description || '{}');
            homeworkByStudentId[hw.target_student_id] = parsed.text || hw.title || '';
          } catch {
            homeworkByStudentId[hw.target_student_id] = hw.title || hw.description || '';
          }
        }
      });

      // Group points by studentNumber
      const pointsByStudent: Record<number, number> = {};
      const pointRowsByStudent: Record<number, PointRow[]> = {};
      // المجموع: الفصل الحالي، كصفحة ولي الأمر (src/domain/points.ts)
      const current = currentSemesterOf(semestersRes.error ? null : semestersRes.data);
      (pointsRes.data || []).forEach((p: any) => {
        const num = p.student_number;
        if (inSemester(p, current)) pointsByStudent[num] = (pointsByStudent[num] || 0) + (Number(p.points) || 0);
        (pointRowsByStudent[num] ||= []).push({ points: Number(p.points) || 0, reason: p.reason, created_at: p.created_at });
      });

      const list: StudentPresentInfo[] = (studentsRes.data || []).map((st) => {
        const fullName = st.first_name
          ? `${st.first_name} ${st.last_name || ''}`.trim()
          : st.username;
        return {
          studentNumber: st.student_number,
          fullName,
          studentUuid: st.id,
          recitations: recitationsByStudent[st.student_number] || [],
          homeworkText: homeworkByStudentId[st.id] || '',
          totalPoints: pointsByStudent[st.student_number] || 0,
          pointRows: pointRowsByStudent[st.student_number] || [],
        };
      });

      list.sort((a, b) => a.fullName.localeCompare(b.fullName, 'ar'));
      setPresentStudents(list);
    } catch (err: any) {
      console.error('Error fetching present students:', err);
      toast({
        title: t('error'),
        description: t('fetchPresentStudentsError'),
        variant: 'destructive',
      });
    } finally {
      setLoadingStudents(false);
    }
  };

  // خط البطاقة للمعاينة
  React.useEffect(() => {
    if (designModalOpen) ensureCardFont();
  }, [designModalOpen]);

  const handleOpenDesignSelect = (student: StudentPresentInfo) => {
    setSelectedStudent(student);
    setDesignModalOpen(true);
  };

  // بيانات البطاقة من دالة واحدة مشتركة مع صفحة ولي الأمر (src/features/family-cards/todayCard.ts)
  const makeCardData = (
    student: StudentPresentInfo,
    recitations: any[],
    homework: string,
    pointRows: PointRow[],
    totalPoints: number,
  ): StudentCardData =>
    buildCardData(
      lesson,
      student.fullName,
      recitations,
      homework,
      pointRows,
      totalPoints,
      // معايير هذه الحلقة كما ضبطها المعلم في إعداداتها
      lesson?.class_name ? activeCriteria(cardCriteria ?? loadCriteria(String(lesson.class_name))).map(reasonOf) : undefined,
    );

  // Generate A5 PDF based on selected design (level1 or level2)
  // batchPdf: عند تمريره تُضاف البطاقة كصفحة جديدة في ملف واحد بدلاً من تنزيل ملف منفصل
  const generateStudentA5Pdf = async (
    student: StudentPresentInfo,
    designType: 'level1' | 'level2',
    batchPdf?: jsPDF,
  ) => {
    if (!lesson) return;
    const isBatch = !!batchPdf;
    if (!isBatch) setIsGeneratingPdf(true);
    // Yield execution to the browser to render the loading spinner immediately without UI freeze
    await new Promise((resolve) => setTimeout(resolve, isBatch ? 0 : 50));
    try {
      // Use pre-cached data instantly if available, otherwise fallback to parallel fetch
      let recitationsData = student.recitations;
      let homeworkText = student.homeworkText ?? '';
      let totalPoints = student.totalPoints;
      let pointRows = student.pointRows;

      if (!recitationsData || totalPoints === undefined) {
        const [recitationsRes, hwRes, pointsRes, semRes] = await Promise.all([
          supabase
            .from('recitations')
            .select('*')
            .eq('lesson_id', lesson.id)
            .eq('student_number', student.studentNumber),
          (supabase.from('homeworks' as any) as any)
            .select('*')
            .eq('target_student_id', student.studentUuid)
            .filter('description', 'ilike', lessonHomeworkPattern(lesson.id)),
          (supabase.from('student_points' as any) as any)
            .select('points, reason, created_at, semester_id')
            .eq('student_number', student.studentNumber),
          supabase.from('semesters').select('id, is_current'),
        ]);

        recitationsData = recitationsRes.data || [];
        const hwData = onlyLessonHomeworks<{ description?: string | null; title?: string | null }>(hwRes.data, lesson.id);
        if (hwData && hwData.length > 0) {
          try {
            const parsed = JSON.parse(hwData[0].description || '{}');
            homeworkText = parsed.text || hwData[0].title || '';
          } catch {
            homeworkText = hwData[0].title || hwData[0].description || '';
          }
        }
        pointRows = (pointsRes.data || []) as PointRow[];
        totalPoints = semesterTotal(pointsRes.data || [], semRes.error ? null : semRes.data);
      }

      const isLevel2 = designType === 'level2';
      const cardData = makeCardData(student, recitationsData || [], homeworkText, pointRows || [], totalPoints || 0);

      // A5 بدقة 300 (CARD_PRINT_SCALE)، بالرسم المشترك مع صفحة ولي الأمر
      const canvas = await renderCardCanvas(cardData, designType);

      // Exactly A5 Dimensions: 148 mm x 210 mm
      const pdf = batchPdf ?? new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a5',
        compress: true,
      });
      if (isBatch && (pdf as any).__hasPage) pdf.addPage('a5', 'portrait');
      (pdf as any).__hasPage = true;

      // JPEG with 0.95 quality is 5-10x faster to encode than PNG with identical visual fidelity
      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      // Fit to A5 page
      pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
      if (isBatch) return;

      const safeStudentName = student.fullName.replace(/\s+/g, '_');
      const suffix = isLevel2 ? 'المستوى_الثاني' : 'المستوى_الأول';
      pdf.save(`ملخص_${safeStudentName}_${lesson.class_name || 'حلقة'}_${suffix}.pdf`);

      toast({
        title: t('downloadSuccessTitle'),
        description: t('summaryExportSuccess').replace('{name}', student.fullName),
        duration: 4000,
      });

      setDesignModalOpen(false);
    } catch (err: any) {
      if (isBatch) throw err;
      console.error('Error generating PDF:', err);
      toast({
        title: t('error'),
        description: err.message || t('summaryExportError'),
        variant: 'destructive',
      });
    } finally {
      if (!isBatch) setIsGeneratingPdf(false);
    }
  };

  // ملف PDF واحد فيه بطاقة لكل طالب حاضر (صفحة A5 لكل طالب)
  const generateAllStudentsPdf = async (designType: 'level1' | 'level2') => {
    if (!lesson || presentStudents.length === 0) return;
    setIsGeneratingPdf(true);
    setBatchProgress(0);
    await new Promise((resolve) => setTimeout(resolve, 50));
    try {
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5', compress: true });
      for (let i = 0; i < presentStudents.length; i++) {
        await generateStudentA5Pdf(presentStudents[i], designType, pdf);
        setBatchProgress(i + 1);
      }
      const dateText = lesson.lesson_date ? new Date(lesson.lesson_date).toLocaleDateString('en-GB').replace(/\//g, '-') : '';
      pdf.save(`بطاقات_${(lesson.class_name || 'حلقة').replace(/\s+/g, '_')}_${dateText}.pdf`);
      toast({
        title: t('downloadSuccessTitle'),
        description: `تم تجهيز ${presentStudents.length} بطاقة في ملف واحد`,
        duration: 4000,
      });
      setDesignModalOpen(false);
    } catch (err: any) {
      console.error('Error generating batch PDF:', err);
      toast({ title: t('error'), description: err.message || t('summaryExportError'), variant: 'destructive' });
    } finally {
      setIsGeneratingPdf(false);
      setBatchProgress(null);
    }
  };

  return (
    <>
      {/* 1. Modal عرض الطلاب الحاضرين في هذه الجلسة */}
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent
          dir={isRtl ? 'rtl' : 'ltr'}
          className="w-[95vw] sm:max-w-xl max-h-[90vh] sm:max-h-[85vh] flex flex-col p-4 sm:p-6 rounded-2xl [&>button]:left-4 [&>button]:right-auto sm:[&>button]:left-6 sm:[&>button]:top-6 [&>button]:top-4 [&>button]:bg-white/5 [&>button]:p-1.5 sm:[&>button]:p-2 [&>button]:rounded-full [&>button]:border [&>button]:border-white/10 hover:[&>button]:bg-red-500/20 hover:[&>button]:text-red-400 hover:[&>button]:border-red-500/30 focus:outline-none focus-visible:outline-none focus:ring-0 focus-visible:ring-0 [&>button]:outline-none [&>button]:ring-0 transition-all"
        >
          <DialogHeader className="border-b pb-3 sm:pb-4 text-start pl-10 sm:pl-12">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <DialogTitle className="flex items-center gap-2 text-lg sm:text-xl font-bold font-ibm text-primary">
                <UserCheck className="w-5 h-5 sm:w-6 h-6 text-primary shrink-0" />
                <span>{t('presentStudentsInClass')}</span>
              </DialogTitle>
              {lesson?.class_name && (
                <span className="text-xs sm:text-sm font-semibold bg-primary/10 text-primary px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full shrink-0">
                  {lesson.class_name}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className="flex items-center gap-1 shrink-0 font-medium text-foreground/80">
                <Calendar className="w-3.5 h-3.5 text-primary" />
                {lesson?.lesson_day || ''} {lesson?.lesson_date ? `(${new Date(lesson.lesson_date).toLocaleDateString(language === 'Ar' ? 'ar-EG' : 'en-US')})` : ''}
              </span>
              <span className="hidden sm:inline text-muted-foreground/40">•</span>
              <span className="text-[11px] sm:text-xs">{t('clickToDownloadSummaryHint')}</span>
            </p>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto py-3 space-y-2.5 custom-scrollbar">
            {loadingStudents ? (
              <div className="flex flex-col items-center justify-center py-12 gap-3 text-muted-foreground">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <span className="text-sm font-medium">{t('loadingPresentStudents')}</span>
              </div>
            ) : presentStudents.length === 0 ? (
              <div className="text-center py-12 px-4 border border-dashed rounded-xl text-muted-foreground">
                <UserCheck className="w-10 h-10 mx-auto text-muted-foreground/40 mb-2" />
                <p className="font-bold text-foreground">{t('noPresentStudentsYet')}</p>
                <p className="text-xs mt-1">{t('registerAttendanceFirstHint')}</p>
              </div>
            ) : (
              <div className="space-y-2">
                <Button
                  className="w-full gap-2 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold h-11"
                  onClick={() => {
                    setSelectedStudent(null);
                    setDesignModalOpen(true);
                  }}
                >
                  <Download className="w-4 h-4" />
                  <span>تحميل بطاقات الجميع في ملف واحد ({presentStudents.length})</span>
                </Button>
                {presentStudents.map((student, idx) => (
                  <div
                    key={student.studentNumber || idx}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 sm:p-3.5 bg-muted/40 hover:bg-muted/70 rounded-xl border border-border/50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-sm shrink-0">
                        {idx + 1}
                      </div>
                      <div className="min-w-0 truncate">
                        <div className="font-bold text-sm sm:text-base text-foreground truncate">
                          {student.fullName}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {t('studentNumberLabel')}: {student.studentNumber}
                        </div>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      className="gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all w-full sm:w-auto shrink-0"
                      onClick={() => handleOpenDesignSelect(student)}
                    >
                      <Download className="w-4 h-4" />
                      <span>{t('downloadFileBtn')}</span>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* 2. Modal اختيار التصميم من بين الهويتين */}
      <Dialog open={designModalOpen} onOpenChange={setDesignModalOpen}>
        <DialogContent
          dir={isRtl ? 'rtl' : 'ltr'}
          className="w-[95vw] sm:max-w-md p-5 sm:p-6 rounded-2xl [&>button]:left-4 [&>button]:right-auto sm:[&>button]:left-6 sm:[&>button]:top-6 [&>button]:top-4 [&>button]:bg-white/5 [&>button]:p-1.5 sm:[&>button]:p-2 [&>button]:rounded-full [&>button]:border [&>button]:border-white/10 hover:[&>button]:bg-red-500/20 hover:[&>button]:text-red-400 hover:[&>button]:border-red-500/30 focus:outline-none focus-visible:outline-none focus:ring-0 focus-visible:ring-0 [&>button]:outline-none [&>button]:ring-0 transition-all"
        >
          <DialogHeader className="border-b pb-3 text-start pl-10 sm:pl-12">
            <DialogTitle className="flex items-center gap-2 text-base sm:text-lg font-bold font-ibm text-primary">
              <Palette className="w-5 h-5 text-primary shrink-0" />
              <span>{t('chooseCardTheme')}</span>
            </DialogTitle>
            {!selectedStudent && (
              <p className="text-xs text-muted-foreground mt-0.5">
                كل الطلاب الحاضرين: <span className="font-bold text-foreground">{presentStudents.length} بطاقة في ملف واحد</span>
              </p>
            )}
            {selectedStudent && (
              <p className="text-xs text-muted-foreground mt-0.5">
                {t('forStudent')}: <span className="font-bold text-foreground">{selectedStudent.fullName}</span>
              </p>
            )}
          </DialogHeader>

          <div className="py-3 grid grid-cols-2 gap-3">
            {/* تصميم 1: المستوى الأول */}
            <div
              role="button"
              tabIndex={0}
              aria-pressed={selectedDesign === 'level1'}
              data-testid="design-level1"
              onClick={() => chooseDesign('level1')}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); chooseDesign('level1'); } }}
              className={`relative p-3.5 rounded-xl border-2 cursor-pointer transition-all flex flex-col items-center text-center gap-2.5 ${
                selectedDesign === 'level1'
                  ? 'border-[#5BB0C6] bg-[#5BB0C6]/10 shadow-sm ring-2 ring-[#5BB0C6]/20'
                  : 'border-border/60 hover:border-border hover:bg-muted/30'
              }`}
            >
              {selectedDesign === 'level1' && (
                <div className="absolute top-2.5 left-2.5 bg-[#5BB0C6] text-white rounded-full p-0.5 shadow">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </div>
              )}

              {/* مصغر الهوية 1 */}
              <div className="w-16 h-20 rounded-lg border border-[#E8D9A8] bg-[#FDF3D8] p-1.5 flex flex-col justify-between items-center shadow-sm overflow-hidden">
                <div className="w-full h-2.5 bg-[#F9E2A0] rounded-b-full"></div>
                <div className="w-full space-y-1">
                  <div className="w-full h-3 bg-white border border-[#5BB0C6] rounded-md"></div>
                  <div className="w-full h-1.5 bg-white rounded"></div>
                  <div className="w-full h-1.5 bg-white rounded"></div>
                </div>
                <div className="w-full h-2 bg-[#CDDFBC] rounded-t-full"></div>
              </div>

              <div>
                <span className="font-bold text-xs sm:text-sm text-foreground block">
                  {t('levelOneTheme')}
                </span>
              </div>
            </div>

            {/* تصميم 2: المستوى الثاني */}
            <div
              role="button"
              tabIndex={0}
              aria-pressed={selectedDesign === 'level2'}
              data-testid="design-level2"
              onClick={() => chooseDesign('level2')}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); chooseDesign('level2'); } }}
              className={`relative p-3.5 rounded-xl border-2 cursor-pointer transition-all flex flex-col items-center text-center gap-2.5 ${
                selectedDesign === 'level2'
                  ? 'border-[#C9A34E] bg-[#C9A34E]/10 shadow-sm ring-2 ring-[#C9A34E]/20'
                  : 'border-border/60 hover:border-border hover:bg-muted/30'
              }`}
            >
              {selectedDesign === 'level2' && (
                <div className="absolute top-2.5 left-2.5 bg-[#C9A34E] text-white rounded-full p-0.5 shadow">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </div>
              )}

              {/* مصغر الهوية 2 */}
              <div className="w-16 h-20 rounded-lg border border-[#C9D6E3] bg-[#EEF3F8] p-1.5 flex flex-col justify-between items-center shadow-sm overflow-hidden">
                <div className="w-full h-2.5 bg-[#D6E2EE] rounded-br-full"></div>
                <div className="w-full space-y-1">
                  <div className="w-full h-3 bg-white border border-[#C9A34E] rounded-md"></div>
                  <div className="w-full h-1.5 bg-white rounded"></div>
                  <div className="w-full h-1.5 bg-white rounded"></div>
                </div>
                <div className="w-full h-2 bg-[#DCE7DC] rounded-tl-full"></div>
              </div>

              <div>
                <span className="font-bold text-xs sm:text-sm text-foreground block">
                  {t('levelTwoTheme')}
                </span>
              </div>
            </div>
          </div>

          <p className="text-meta text-muted-foreground text-center pb-2" data-testid="card-level-note">
            {levelExplicit ? t('cardLevelSaved', { name: String(lesson?.class_name || '') }) : t('cardLevelGuessed')}
          </p>

          {/* معاينة البطاقة كما ستُطبع */}
          {(selectedStudent || presentStudents[0]) && (() => {
            const st = (selectedStudent || presentStudents[0])!;
            const html = fitStudentCardHtml(
              makeCardData(st, st.recitations || [], st.homeworkText || '', st.pointRows || [], st.totalPoints || 0),
              selectedDesign,
            );
            const scale = 0.4;
            return (
              <div className="flex justify-center pb-3">
                <div
                  className="rounded-md overflow-hidden shadow-md border border-border/60"
                  style={{ width: CARD_WIDTH * scale, height: CARD_HEIGHT * scale }}
                  aria-label="معاينة البطاقة"
                  dir="ltr"
                >
                  <div
                    style={{ width: CARD_WIDTH, height: CARD_HEIGHT, transform: `scale(${scale})`, transformOrigin: 'top left' }}
                    dangerouslySetInnerHTML={{ __html: html }}
                  />
                </div>
              </div>
            );
          })()}

          <div className="flex items-center justify-end gap-2 pt-2 border-t">
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl"
              onClick={() => setDesignModalOpen(false)}
              disabled={isGeneratingPdf}
            >
              {t('cancel')}
            </Button>
            <Button
              size="sm"
              className="gap-2 rounded-xl bg-primary hover:bg-primary/90 text-white min-w-[130px]"
              disabled={isGeneratingPdf}
              onClick={() =>
                selectedStudent
                  ? generateStudentA5Pdf(selectedStudent, selectedDesign)
                  : generateAllStudentsPdf(selectedDesign)
              }
            >
              {isGeneratingPdf ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    {batchProgress !== null
                      ? `${batchProgress} / ${presentStudents.length}`
                      : t('exportingFile')}
                  </span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>{t('downloadFileBtn')}</span>
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
