import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLanguage } from '@/hooks/useLanguage';
import { useToast } from '@/hooks/use-toast';
import { useSemesters, NO_SEMESTER } from '@/hooks/useSemesters';
import { SemesterSelect } from '@/components/SemesterSelect';
import { PaginationControl } from '@/components/ui/PaginationControl';
import { createNotification } from '@/hooks/useNotifications';
import { Filter, Plus, Trophy, History, Loader2, AlertCircle, Trash2, RefreshCw } from 'lucide-react';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

const PointsMgmt = () => {
    const { t, language } = useLanguage();
    const { toast } = useToast();
    const [classes, setClasses] = useState([]);
    const [selectedClass, setSelectedClass] = useState('');
    const [students, setStudents] = useState([]);
    const [studentsPage, setStudentsPage] = useState(1);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const { selectedSemesterId, setSelectedSemesterId } = useSemesters();

    // Add Points Modal State
    const [modalOpen, setModalOpen] = useState(false);
    const [historyModalOpen, setHistoryModalOpen] = useState(false);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [pointsForm, setPointsForm] = useState({
        points: '',
        reason: ''
    });
    const [history, setHistory] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);

    // Confirmation Modal State
    const [confirmModal, setConfirmModal] = useState({
        open: false,
        title: '',
        message: '',
        onConfirm: null,
        isDestructive: true
    });

    // Fetch classes on mount
    useEffect(() => {
        fetchClasses();
    }, []);

    const fetchClasses = async () => {
        try {
            const { data, error } = await supabase
                .from('classes')
                .select('class_name')
                .order('created_at', { ascending: false });
            if (error) throw error;
            setClasses(data || []);
            setSelectedClass('all');
        } catch (err) {
            console.error('Error fetching classes:', err);
        }
    };

    // Fetch students for selected class and their points
    useEffect(() => {
        if (selectedClass && selectedSemesterId) {
            setStudentsPage(1);
            fetchStudentsWithPoints();
        }
    }, [selectedClass, selectedSemesterId]);

    const fetchStudentsWithPoints = async () => {
        setLoading(true);
        setError('');
        try {
            // 1. Fetch students in the class
            let studentsQuery = supabase
                .from('students')
                .select('student_number, username, first_name, last_name');
                
            if (selectedClass && selectedClass !== 'all') {
                studentsQuery = studentsQuery.eq('class_name', selectedClass);
            }
            
            const { data: studentsData, error: studentsError } = await studentsQuery;

            if (studentsError) throw studentsError;

            // 2. Fetch all points for calculation
            const pointsQuery = (supabase
                .from('student_points' as any) as any)
                .select('student_number, points');
            
            const { data: pointsData } = selectedSemesterId !== NO_SEMESTER
                ? await pointsQuery.or(`semester_id.eq.${selectedSemesterId},semester_id.is.null`)
                : await pointsQuery;

            const totalPointsMap = {};
            pointsData?.forEach(p => {
                totalPointsMap[p.student_number] = (totalPointsMap[p.student_number] || 0) + p.points;
            });

            const studentsWithPoints = studentsData.map(s => ({
                ...s,
                fullName: s.first_name ? `${s.first_name} ${s.last_name || ''}`.trim() : s.username,
                totalPoints: totalPointsMap[s.student_number] || 0
            })).sort((a, b) => b.totalPoints - a.totalPoints);

            setStudents(studentsWithPoints);
        } catch (err) {
            console.error('Error fetching points:', err);
            // If table student_points doesn't exist, err.code might be '42P01' (undefined_table)
            if (err.code === '42P01') {
                setError('يرجى إنشاء جدول "student_points" في Supabase لتفعيل هذه الميزة.');
            } else {
                setError(err.message);
            }
        } finally {
            setLoading(false);
        }
    };

    const openAddPoints = (student) => {
        setSelectedStudent(student);
        setPointsForm({ points: '', reason: '' });
        setModalOpen(true);
    };

    const openHistory = async (student) => {
        setSelectedStudent(student);
        setHistoryModalOpen(true);
        setHistoryLoading(true);
        try {
            let query = (supabase
                .from('student_points' as any) as any)
                .select('*')
                .eq('student_number', student.student_number)
                .order('created_at', { ascending: false });
                
            if (selectedSemesterId !== NO_SEMESTER) {
                query = query.or(`semester_id.eq.${selectedSemesterId},semester_id.is.null`);
            }
                
            const { data, error } = await query;
            if (error) throw error;
            setHistory(data || []);
        } catch (err) {
            console.error('Error fetching history:', err);
        } finally {
            setHistoryLoading(false);
        }
    };

    const handleAddPoints = async (e) => {
        e.preventDefault();
        if (!selectedStudent) return;

        const pts = parseInt(pointsForm.points);
        if (isNaN(pts) || pts < 1) {
            toast({ title: t('minPointsError'), variant: 'destructive' });
            return;
        }

        try {
            const { data: userData } = await supabase.auth.getUser();
            if (!userData.user?.id) {
                throw new Error(language === 'Ar' ? 'تعذر تحديد حساب المعلم الحالي' : 'Unable to identify current teacher account');
            }

            // student_points.teacher_id references teachers.id (not auth.users.id)
            const { data: teacherRow, error: teacherError } = await supabase
                .from('teachers')
                .select('id')
                .eq('auth_user_id', userData.user.id)
                .single();

            if (teacherError || !teacherRow?.id) {
                throw new Error(language === 'Ar'
                    ? 'تعذر ربط حساب تسجيل الدخول بسجل المعلم. تأكد أن حقل auth_user_id موجود للمعلم.'
                    : 'Failed to map auth account to teacher record. Ensure teacher.auth_user_id is set.');
            }

            const insertPayload: any = {
                    student_number: selectedStudent.student_number,
                    points: pts,
                    reason: pointsForm.reason,
                    teacher_id: teacherRow.id
            };
            if (selectedSemesterId !== NO_SEMESTER) insertPayload.semester_id = selectedSemesterId;
            
            const { error } = await (supabase
                .from('student_points' as any) as any)
                .insert([insertPayload]);

            if (error) throw error;

            // Send notifications
            try {
                const { data: studentInfo } = await supabase
                    .from('students')
                    .select('id, parent_id, first_name')
                    .eq('student_number', selectedStudent.student_number)
                    .single();

                if (studentInfo) {
                    const translations = {
                        Ar: {
                            title: 'نقاط جديدة 🎉',
                            message: `حصلت على ${pts} نقاط إضافية! السبب: ${pointsForm.reason || 'بدون سبب'}`
                        },
                        En: {
                            title: 'New Points 🎉',
                            message: `You received ${pts} extra points! Reason: ${pointsForm.reason || 'No reason'}`
                        },
                        Tr: {
                            title: 'Yeni Puanlar 🎉',
                            message: `${pts} ekstra puan kazandınız! Neden: ${pointsForm.reason || 'Sebep yok'}`
                        },
                        De: {
                            title: 'Neue Punkte 🎉',
                            message: `Du hast ${pts} zusätzliche Punkte erhalten! Grund: ${pointsForm.reason || 'Kein Grund'}`
                        },
                        Ru: {
                            title: 'Новые баллы 🎉',
                            message: `Вы получили ${pts} балло(в)! Причина: ${pointsForm.reason || 'Без причины'}`
                        }
                    };

                    const parentTranslations = {
                        Ar: {
                            title: `نقاط للابن: ${studentInfo.first_name}`,
                            message: translations.Ar.message
                        },
                        En: {
                            title: `Points for: ${studentInfo.first_name}`,
                            message: translations.En.message
                        },
                        Tr: {
                            title: `${studentInfo.first_name} için Puanlar`,
                            message: translations.Tr.message
                        },
                        De: {
                            title: `Punkte für: ${studentInfo.first_name}`,
                            message: translations.De.message
                        },
                        Ru: {
                            title: `Баллы для: ${studentInfo.first_name}`,
                            message: translations.Ru.message
                        }
                    };

                    const buildLocalized = (srcObj: any) => {
                        const tMap: Record<string, string> = {};
                        const mMap: Record<string, string> = {};
                        Object.keys(srcObj).forEach(lang => {
                            tMap[lang] = srcObj[lang].title;
                            mMap[lang] = srcObj[lang].message;
                        });
                        return { title: tMap, message: mMap };
                    };
                    
                    // To Student
                    const studentLocalized = buildLocalized(translations);
                    await createNotification({
                        user_id: studentInfo.id,
                        title: studentLocalized.title,
                        message: studentLocalized.message,
                        type: 'points',
                        section_id: 'points-record'
                    });
                    
                    // To Parent
                    if (studentInfo.parent_id) {
                        const parentLocalized = buildLocalized(parentTranslations);
                        await createNotification({
                            user_id: studentInfo.parent_id,
                            title: parentLocalized.title,
                            message: parentLocalized.message,
                            type: 'points',
                            section_id: 'points-record'
                        });
                    }
                }
            } catch (notifErr) {
                console.error('Error sending points notification:', notifErr);
            }

            setModalOpen(false);
            setStudentsPage(1);
            fetchStudentsWithPoints();
        } catch (err) {
            toast({ title: t('error'), description: err.message, variant: 'destructive' });
        }
    };

    const handleDeleteRecord = async (recordId) => {
        setConfirmModal({
            open: true,
            title: t('confirmDelete'),
            message: language === 'Ar' ? 'هل أنت متأكد من حذف هذا السجل؟' : 'Are you sure you want to delete this record?',
            isDestructive: true,
            onConfirm: async () => {
                try {
                    const { error } = await (supabase
                        .from('student_points' as any) as any)
                        .delete()
                        .eq('id', recordId);

                    if (error) throw error;

                    setHistory(prev => prev.filter(r => r.id !== recordId));
                    setStudentsPage(1);
            fetchStudentsWithPoints();
                    setConfirmModal(prev => ({ ...prev, open: false }));
                } catch (err) {
                    toast({ title: t('error'), description: err.message, variant: 'destructive' });
                }
            }
        });
    };

    const handleDeleteAll = async () => {
        if (!selectedStudent) return;

        setConfirmModal({
            open: true,
            title: t('deleteAll'),
            message: t('confirmDeleteAll'),
            isDestructive: true,
            onConfirm: async () => {
                try {
                    const { error } = await (supabase
                        .from('student_points' as any) as any)
                        .delete()
                        .eq('student_number', selectedStudent.student_number);

                    if (error) throw error;

                    setHistory([]);
                    setStudentsPage(1);
            fetchStudentsWithPoints();
                    setConfirmModal(prev => ({ ...prev, open: false }));
                } catch (err) {
                    toast({ title: t('error'), description: err.message, variant: 'destructive' });
                }
            }
        });
    };

    const STUDENTS_PAGE_SIZE = 20;
    const studentsTotalPages = Math.ceil(students.length / STUDENTS_PAGE_SIZE);
    const paginatedStudents = students.slice((studentsPage - 1) * STUDENTS_PAGE_SIZE, studentsPage * STUDENTS_PAGE_SIZE);

    return (
        <div className="space-y-6">
            <Card className="bg-card/40 backdrop-blur-xl border border-white/10 shadow-2xl overflow-hidden rounded-[2.5rem]">
                <CardContent className="p-8">
                    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-8">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-primary/10 rounded-2xl">
                                <Trophy className="w-8 h-8 text-primary" />
                            </div>
                            <h2 className="text-3xl font-extrabold font-ibm text-foreground">{t('pointsManagement')}</h2>
                        </div>

                        <Button
                            variant="outline"
                            className="rounded-2xl border-white/10 bg-white/5 hover:bg-white/10 h-11 px-4 ml-auto"
                            onClick={fetchStudentsWithPoints}
                        >
                            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        </Button>

                        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                            <SemesterSelect 
                              selectedSemesterId={selectedSemesterId} 
                              onSemesterChange={setSelectedSemesterId} 
                            />
                            <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-2xl px-3 py-1.5 focus-within:border-primary/50 transition-all">
                                <Filter className="w-4 h-4 text-muted-foreground" />
                                <select
                                    className="bg-transparent border-none text-sm text-foreground focus:ring-0 outline-none cursor-pointer min-w-[200px]"
                                    value={selectedClass}
                                    onChange={(e) => setSelectedClass(e.target.value)}
                                >
                                    <option value="all" className="bg-background">{language === 'Ar' ? 'جميع الحلقات' : 'All Classes'}</option>
                                    {classes.map((cls, idx) => (
                                        <option key={idx} value={cls.class_name} className="bg-background">{cls.class_name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>

                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20 gap-4">
                            <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
                            <p className="text-muted-foreground animate-pulse">{t('loading')}</p>
                        </div>
                    ) : error ? (
                        <div className="text-center p-12 bg-destructive/10 text-destructive rounded-3xl border border-destructive/20 max-w-2xl mx-auto space-y-4">
                            <AlertCircle className="w-12 h-12 mx-auto opacity-50" />
                            <p className="text-xl font-bold">{error}</p>
                            {error.includes('student_points') && (
                                <div className="text-sm bg-black/20 p-4 rounded-xl text-left font-mono text-foreground/80 overflow-x-auto">
                                    <p>SQL Script to create table:</p>
                                    <pre>{`CREATE TABLE student_points (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  student_number int REFERENCES students(student_number),
  teacher_id uuid REFERENCES teachers(id),
  points int NOT NULL DEFAULT 0,
  reason text,
  created_at timestamp with time zone DEFAULT now()
);`}</pre>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {/* Desktop View Table */}
                            <div className="hidden md:block rounded-3xl border border-white/10 overflow-hidden bg-white/5 backdrop-blur-sm">
                                <Table>
                                    <TableHeader className="bg-white/5">
                                        <TableRow className="border-white/10">
                                            <TableHead className="text-center px-6 py-4 font-bold">{t('fullName')}</TableHead>
                                            <TableHead className="text-center px-6 py-4 font-bold">{t('totalPoints')}</TableHead>
                                            <TableHead className="text-center px-6 py-4 font-bold">{t('actions')}</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {paginatedStudents.map((student) => (
                                            <TableRow key={student.student_number} className="border-white/10 transition-colors">
                                                <TableCell className="text-center font-bold text-lg">{student.fullName}</TableCell>
                                                <TableCell className="text-center">
                                                    <span className="bg-emerald-500/10 text-emerald-500 px-4 py-1.5 rounded-full border border-emerald-500/20 font-bold text-xl inline-flex items-center gap-2">
                                                        <Trophy className="w-5 h-5" />
                                                        {student.totalPoints}
                                                    </span>
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    <div className="flex justify-center gap-2">
                                                        <Button
                                                            onClick={() => openAddPoints(student)}
                                                            className="bg-primary hover:bg-primary/90 text-white rounded-xl h-10 px-4 transition-all active:scale-95"
                                                        >
                                                            <Plus className="w-4 h-4 me-2" />
                                                            {t('addPoints')}
                                                        </Button>
                                                        <Button
                                                            variant="outline"
                                                            onClick={() => openHistory(student)}
                                                            className="border-white/10 hover:bg-white/10 rounded-xl h-10 px-4 transition-all active:scale-95"
                                                        >
                                                            <History className="w-4 h-4 me-2" />
                                                            {t('details')}
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {students.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={3} className="text-center py-12 text-muted-foreground">{t('noStudentsInClass')}</TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>

                            {/* Mobile View - Card Layout */}
                            <div className="grid md:hidden grid-cols-1 gap-4">
                                {paginatedStudents.map((student) => (
                                    <div key={student.student_number} className="bg-white/5 border border-white/10 rounded-2xl p-5 flex flex-col gap-5 animate-fade-in shadow-sm transition-all hover:bg-white-[0.07] overflow-hidden group">
                                        <div className="flex justify-between items-center">
                                            <div className="flex items-center gap-3">
                                                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20 text-primary font-bold shadow-inner">
                                                    {student.fullName?.[0]}
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="font-bold text-lg text-foreground leading-tight">{student.fullName}</span>
                                                    <span className="text-[10px] text-muted-foreground font-mono">#{student.student_number}</span>
                                                </div>
                                            </div>
                                            <div className="flex flex-col items-end">
                                                <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight mb-1">{t('totalPoints')}</span>
                                                <span className="bg-emerald-500/10 text-emerald-500 px-3 py-1 rounded-full border border-emerald-500/20 font-bold text-lg flex items-center gap-1.5 shadow-sm">
                                                    <Trophy className="w-3.5 h-3.5" />
                                                    {student.totalPoints}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-3 pt-2">
                                            <Button
                                                onClick={() => openAddPoints(student)}
                                                className="bg-primary hover:bg-primary/90 text-white rounded-xl h-12 font-bold transition-all active:scale-95 shadow-lg shadow-primary/20"
                                            >
                                                <Plus className="w-4 h-4 me-2" />
                                                {t('addPoints')}
                                            </Button>
                                            <Button
                                                variant="outline"
                                                onClick={() => openHistory(student)}
                                                className="border-white/10 bg-white/5 hover:bg-white/10 rounded-xl h-12 font-bold transition-all active:scale-95"
                                            >
                                                <History className="w-4 h-4 me-2" />
                                                {t('details')}
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                                {students.length === 0 && (
                                    <div className="text-center py-12 text-muted-foreground bg-white/5 rounded-2xl border border-dashed border-white/10">
                                        {t('noStudentsInClass')}
                                    </div>
                                )}
                            </div>
                            {!loading && students.length > 0 && (
                              <PaginationControl
                                currentPage={studentsPage}
                                totalPages={studentsTotalPages}
                                totalItems={students.length}
                                pageSize={STUDENTS_PAGE_SIZE}
                                onPageChange={setStudentsPage}
                              />
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Add Points Modal — always mounted, shown/hidden via CSS to avoid layout recalculation lag */}
            {createPortal(
                <div
                    className="fixed inset-0 flex items-center justify-center z-[110] p-4"
                    style={{
                        opacity: modalOpen ? 1 : 0,
                        pointerEvents: modalOpen ? 'auto' : 'none',
                        transition: 'opacity 0.18s ease',
                    }}
                    onClick={(e) => { if (e.target === e.currentTarget) setModalOpen(false); }}
                >
                    <div className="absolute inset-0 bg-black/60" />
                    <div
                        className="relative bg-card border border-white/10 rounded-[2rem] shadow-2xl w-full max-w-lg p-8 flex flex-col"
                        style={{
                            transform: modalOpen ? 'translateY(0) scale(1)' : 'translateY(16px) scale(0.97)',
                            transition: 'transform 0.18s ease',
                        }}
                    >
                        <h3 className="text-2xl font-bold mb-6 text-center text-primary">
                            {t('addPoints')} - <span className="text-foreground">{selectedStudent?.fullName}</span>
                        </h3>
                        <form onSubmit={handleAddPoints} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">{t('pointsCount')}</label>
                                <Input
                                    type="number"
                                    min="1"
                                    required
                                    className="rounded-xl h-12 bg-white/5 border-white/10"
                                    value={pointsForm.points}
                                    onChange={(e) => setPointsForm({ ...pointsForm, points: e.target.value })}
                                    placeholder="مثلاً: 5"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">{t('pointsReason')}</label>
                                <Input
                                    className="rounded-xl h-12 bg-white/5 border-white/10"
                                    value={pointsForm.reason}
                                    onChange={(e) => setPointsForm({ ...pointsForm, reason: e.target.value })}
                                    placeholder="مثلاً: حفظ متقن، سلوك حسن..."
                                />
                            </div>
                            <div className="flex gap-4 pt-4">
                                <Button type="submit" className="flex-1 rounded-xl h-12 font-bold bg-green-600 hover:bg-green-700">
                                    {t('save')}
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="flex-1 rounded-xl h-12 border-white/10"
                                    onClick={() => setModalOpen(false)}
                                >
                                    {t('cancel')}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {/* History Modal */}
            {createPortal(
                <div
                    className="fixed inset-0 flex items-center justify-center z-[110] p-4"
                    style={{
                        opacity: historyModalOpen ? 1 : 0,
                        pointerEvents: historyModalOpen ? 'auto' : 'none',
                        transition: 'opacity 0.18s ease',
                    }}
                    onClick={(e) => { if (e.target === e.currentTarget) setHistoryModalOpen(false); }}
                >
                    <div className="absolute inset-0 bg-black/60" />
                    <div
                        className="relative bg-card border border-white/10 rounded-[2rem] shadow-2xl w-full max-w-2xl p-8 flex flex-col max-h-[80vh]"
                        style={{
                            transform: historyModalOpen ? 'translateY(0) scale(1)' : 'translateY(16px) scale(0.97)',
                            transition: 'transform 0.18s ease',
                        }}
                    >
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-2xl font-bold text-primary">
                                {t('pointsHistory')} - <span className="text-foreground">{selectedStudent?.fullName}</span>
                            </h3>
                            <Button
                                variant="ghost"
                                className="rounded-full h-10 w-10 p-0"
                                onClick={() => setHistoryModalOpen(false)}
                            >
                                ×
                            </Button>
                        </div>

                        <div className="flex items-center justify-between mb-4">
                            <h4 className="text-sm font-medium text-muted-foreground">{t('pointsHistory')}</h4>
                            {history.length > 0 && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-destructive hover:bg-destructive/10 h-8 px-3 rounded-lg flex items-center gap-2"
                                    onClick={handleDeleteAll}
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    {t('deleteAll')}
                                </Button>
                            )}
                        </div>

                        {historyLoading ? (
                            <div className="flex justify-center items-center py-12">
                                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                            </div>
                        ) : history.length === 0 ? (
                            <div className="text-center py-12 text-muted-foreground">{t('noPointsHistory')}</div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow className="border-white/10">
                                        <TableHead className="text-center">{t('points')}</TableHead>
                                        <TableHead className="text-center">{t('reason')}</TableHead>
                                        <TableHead className="text-center">{t('date')}</TableHead>
                                        <TableHead className="text-center">{t('actions')}</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {history.map((item) => (
                                        <TableRow key={item.id} className="border-white/5 group">
                                            <TableCell className="text-center font-bold text-green-500">+{item.points}</TableCell>
                                            <TableCell className="text-center">{item.reason || '-'}</TableCell>
                                            <TableCell className="text-center text-sm text-muted-foreground">
                                                {new Date(item.created_at).toLocaleDateString(language === 'Ar' ? 'ar-EG' : 'en-US')}
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-destructive hover:bg-destructive/10 transition-colors"
                                                    onClick={() => handleDeleteRecord(item.id)}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                        <div className="mt-6 flex justify-center">
                            <Button
                                variant="outline"
                                className="min-w-[120px] rounded-xl border-white/10"
                                onClick={() => setHistoryModalOpen(false)}
                            >
                                {t('close')}
                            </Button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Confirmation Modal */}
            {createPortal(
                <div
                    className="fixed inset-0 flex items-center justify-center z-[150] p-4"
                    style={{
                        opacity: confirmModal.open ? 1 : 0,
                        pointerEvents: confirmModal.open ? 'auto' : 'none',
                        transition: 'opacity 0.15s ease',
                    }}
                    onClick={(e) => { if (e.target === e.currentTarget) setConfirmModal(prev => ({ ...prev, open: false })); }}
                >
                    <div className="absolute inset-0 bg-black/80" />
                    <div
                        className="relative bg-card border border-white/10 rounded-[2rem] shadow-2xl w-full max-w-md p-8 flex flex-col items-center text-center"
                        style={{
                            transform: confirmModal.open ? 'translateY(0) scale(1)' : 'translateY(16px) scale(0.97)',
                            transition: 'transform 0.15s ease',
                        }}
                    >
                        <div className={`p-4 rounded-full mb-6 ${confirmModal.isDestructive ? 'bg-destructive/10' : 'bg-primary/10'}`}>
                            <AlertCircle className={`w-12 h-12 ${confirmModal.isDestructive ? 'text-destructive' : 'text-primary'}`} />
                        </div>
                        <h3 className="text-2xl font-bold mb-4">{confirmModal.title}</h3>
                        <p className="text-muted-foreground mb-8 text-lg">{confirmModal.message}</p>
                        <div className="flex gap-4 w-full">
                            <Button
                                className={`flex-1 rounded-xl h-12 font-bold ${confirmModal.isDestructive ? 'bg-destructive hover:bg-destructive/90 text-white' : 'bg-primary hover:bg-primary/90 text-white'}`}
                                onClick={confirmModal.onConfirm}
                            >
                                {t('confirm')}
                            </Button>
                            <Button
                                variant="outline"
                                className="flex-1 rounded-xl h-12 border-white/10 hover:bg-white/5"
                                onClick={() => setConfirmModal(prev => ({ ...prev, open: false }))}
                            >
                                {t('cancel')}
                            </Button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};

export default PointsMgmt;
