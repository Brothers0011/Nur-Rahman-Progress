import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import bcrypt from 'bcryptjs';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Pencil, Trash2, Plus, RefreshCw, Layers, CheckCircle2, ChevronRight, Search, X, Check, RotateCcw, AlertTriangle, ShieldCheck, Lock, Settings2 } from 'lucide-react';
import { ClassSettingsDialog } from '@/features/teacher-session/ClassSettingsDialog';
import { useLanguage } from '@/hooks/useLanguage';
import { useToast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';
import Turnstile from 'react-turnstile';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { PaginationControl } from '@/components/ui/PaginationControl';
import { useConfirm, usePrompt, PageHeader } from '@/components/app';

interface ClassData {
  id: string;
  class_name: string | null;
  student_count: number | null;
  teacher_id: string | null;
  created_at: string;
  student_numbers?: number[];
}

interface TeacherData {
  id: string;
  username: string;
  name: string;
}

interface StudentData {
  id: string;
  username: string;
  first_name: string;
  student_number: number;
  class_name: string | null;
}

const ClassesMgmt = () => {
  const { t, language } = useLanguage();
  const [confirm, confirmDialog] = useConfirm();
  const [askText, promptDialog] = usePrompt();
  const { toast } = useToast();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const isDamarMode = searchParams.has('damar') || searchParams.has('Damar') || searchParams.has('DAMAR');

  const [classes, setClasses] = useState<ClassData[]>([]);
  const [filteredClasses, setFilteredClasses] = useState<ClassData[]>([]);
  const [teachers, setTeachers] = useState<TeacherData[]>([]);
  const [students, setStudents] = useState<StudentData[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedClassFilter, setSelectedClassFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassData | null>(null);
  const [classesPage, setClassesPage] = useState(1);
  // إعدادات الحلقة (المعايير والدرجات) تُفتح من هنا أيضاً (طلب المعلم، 2026-12-10)
  const [settingsFor, setSettingsFor] = useState<string | null>(null);

  // الدمار الشامل - حالات التحقق
  const [showInitialWarning, setShowInitialWarning] = useState(false);
  const [warningTimer, setWarningTimer] = useState(10);
  const [showResetCaptcha, setShowResetCaptcha] = useState(false);
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetCaptchaSolved, setResetCaptchaSolved] = useState<string | null>(null);
  const [resetPasswordInput, setResetPasswordInput] = useState('');

  // مؤقت التنازلي للتحذير الأولي
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (showInitialWarning && warningTimer > 0) {
      interval = setInterval(() => {
        setWarningTimer(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [showInitialWarning, warningTimer]);

  const generateRandomCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const [classDataForm, setClassDataForm] = useState({
    class_name: '',
    teacher_id: ''
  });
  const [studentNumbers, setStudentNumbers] = useState<number[]>([]);
  const [originalStudentNumbers, setOriginalStudentNumbers] = useState<number[]>([]);
  const [studentSearchTerm, setStudentSearchTerm] = useState('');

  const fetchClasses = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('classes').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      setClasses(data || []);
      if (data) applyFilter(data, selectedClassFilter);
    } catch (err: any) {
      toast({
        title: t('error'),
        description: err.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchTeachers = async () => {
    try {
      const { data, error } = await supabase.from('teachers').select('id, username, name').order('username', { ascending: true });
      if (error) throw error;
      setTeachers(data || []);
    } catch (err: any) {
      console.error('Error fetching teachers:', err.message);
    }
  };

  const fetchStudents = async () => {
    try {
      const { data, error } = await supabase.from('students').select('id, username, first_name, student_number, class_name').order('student_number', { ascending: true });
      if (error) throw error;
      setStudents(data || []);
    } catch (err: any) {
      console.error('Error fetching students:', err.message);
    }
  };

  useEffect(() => {
    fetchClasses();
    fetchTeachers();
    fetchStudents();
  }, []);

  const applyFilter = (data: ClassData[], filter: string) => {
    setClassesPage(1);
    if (filter === 'all') {
      setFilteredClasses(data);
    } else {
      setFilteredClasses(data.filter(c => c.class_name === filter));
    }
  };

  const handleResetCaptchaSuccess = (token: string) => {
    setResetCaptchaSolved(token);
    setTimeout(() => {
      setShowResetCaptcha(false);
      setShowResetPassword(true);
    }, 1000);
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setLoading(true);
      const table = user.type === 'teacher' ? 'teachers' : user.type === 'student' ? 'students' : 'parents';
      const { data, error } = await supabase
        .from(table)
        .select('password')
        .eq('id', user.id)
        .single();

      if (error || !data) throw new Error(language === 'Ar' ? 'فشل التحقق من الحساب' : 'Failed to verify account');

      const isPasswordValid = await bcrypt.compare(resetPasswordInput, data.password);

      if (!isPasswordValid) {
        toast({
          title: language === 'Ar' ? 'كلمة المرور غير صحيحة' : 'Incorrect Password',
          variant: 'destructive'
        });
        return;
      }

      // إذا كانت كلمة المرور صحيحة، نفذ العملية النهائية
      await finalReset();
    } catch (err: any) {
      toast({
        title: t('error'),
        description: err.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const finalReset = async () => {
    try {
      setLoading(true);
      // 1. تحديث جميع الحلقات (تصفير الطلاب)
      const { error: classesError } = await supabase
        .from('classes')
        .update({
          student_numbers: [],
          student_count: 0
        })
        .neq('id', '00000000-0000-0000-0000-000000000000');

      if (classesError) throw classesError;

      // 2. تحديث جميع الطلاب (حذف اسم الحلقة)
      const { error: studentsError } = await supabase
        .from('students')
        .update({ class_name: null })
        .neq('id', '00000000-0000-0000-0000-000000000000');

      if (studentsError) throw studentsError;

      toast({
        title: language === 'Ar' ? 'تم الضبط بنجاح' : 'Reset Successful',
        description: language === 'Ar' ? 'تم إفراغ جميع الحلقات وطرد جميع الطلاب بنجاح.' : 'All classes emptied and students expelled successfully.'
      });

      await fetchClasses();
      await fetchStudents();
      setShowResetPassword(false);
      setResetPasswordInput('');
      setResetCaptchaSolved(null);
    } catch (err: any) {
      console.error('Error during full reset:', err);
      toast({
        title: t('error'),
        description: err.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFullReset = async () => {
    // كلمة مرور الإفراغ الكامل
    const destructionPass = await askText({ title: t('resetPasswordPrompt'), type: 'password', tone: 'danger' });
    if (destructionPass === null) return;
    if (destructionPass !== 'DMR9D11') {
      toast({
        title: t('resetVerifyFailed'),
        description: t('resetWrongPassword'),
        variant: 'destructive'
      });
      return;
    }

    setShowInitialWarning(false);

    // التحذير الأول
    if (!(await confirm({ title: t('resetWarn1Title'), description: t('resetWarn1Hint'), tone: 'danger', confirmLabel: t('resetContinue') }))) return;

    // التحذير الثاني
    if (!(await confirm({ title: t('resetWarn2Title'), description: t('resetWarn2Hint'), tone: 'danger', confirmLabel: t('resetContinue') }))) return;

    // التحذير الثالث مع كتابة رمز عشوائي
    const randomCode = generateRandomCode();
    const userInput = await askText({ title: t('resetTypeCode', { code: randomCode }), description: t('resetTypeCodeHint'), tone: 'danger' });
    if (userInput === null) return;

    if (userInput.trim() !== randomCode) {
      toast({
        title: t('resetCancelled'),
        description: t('resetCodeMismatch'),
        variant: 'destructive'
      });
      return;
    }

    // الانتقال للخطوة التالية: التحقق من الروبوت
    setShowResetCaptcha(true);
  };


  const handleFilterChange = (value: string) => {
    setSelectedClassFilter(value);
    applyFilter(classes, value);
  };

  const openAddModal = () => {
    setEditingClass(null);
    setClassDataForm({ class_name: '', teacher_id: teachers.length > 0 ? teachers[0].id : '' });
    setStudentNumbers([]);
    setOriginalStudentNumbers([]);
    setStudentSearchTerm('');
    setModalOpen(true);
  };

  const openEditModal = (cls: ClassData) => {
    setEditingClass(cls);
    setClassDataForm({
      class_name: cls.class_name || '',
      teacher_id: cls.teacher_id || ''
    });

    const selectedNumbers = cls.student_numbers || [];
    setStudentNumbers(selectedNumbers);
    setOriginalStudentNumbers(selectedNumbers);
    setStudentSearchTerm('');
    setModalOpen(true);
  };

  const handleStudentToggle = (studentNumber: number) => {
    setStudentNumbers(prev => {
      if (prev.includes(studentNumber)) {
        return prev.filter(n => n !== studentNumber);
      } else {
        return [...prev, studentNumber];
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!classDataForm.class_name.trim() || !classDataForm.teacher_id) {
      toast({
        title: t('error'),
        description: language === 'Ar' ? 'يرجى إدخال اسم الحلقة واختيار المعلم' : 'Please enter class name and select a teacher',
        variant: 'destructive'
      });
      return;
    }

    try {
      setLoading(true);

      let studentsToMove: number[] = [];
      let affectedClassesInfo: Array<{ classId: string, className: string, studentNumbers: number[] }> = [];

      // تحديد الطلاب الذين سيتم نقلهم من حلقات أخرى
      const potentialAddedStudents = editingClass
        ? studentNumbers.filter(n => !originalStudentNumbers.includes(n))
        : studentNumbers;

      if (potentialAddedStudents.length > 0) {
        const affectedClasses = classes.filter(c =>
          (!editingClass || c.id !== editingClass.id) &&
          c.student_numbers?.some(num => potentialAddedStudents.includes(num))
        );

        if (affectedClasses.length > 0) {
          affectedClasses.forEach(cls => {
            const studentsInThisClass = potentialAddedStudents.filter(num => cls.student_numbers?.includes(num));
            if (studentsInThisClass.length > 0) {
              affectedClassesInfo.push({
                classId: cls.id,
                className: cls.class_name || '?',
                studentNumbers: studentsInThisClass
              });
            }
          });
          studentsToMove = potentialAddedStudents.filter(num =>
            affectedClasses.some(c => c.student_numbers?.includes(num))
          );
        }
      }

      // عرض تحذير إذا كان هناك طلاب سيتم نقلهم
      if (affectedClassesInfo.length > 0) {
        const studentDetails = students.filter(s => studentsToMove.includes(s.student_number));
        const studentNames = studentDetails.map(s => `${s.username} (${s.student_number})`);
        const classNames = affectedClassesInfo.map(c => c.className).join(', ');

        const proceed = await confirm({
          title: t('dlgMoveStudents', { n: studentsToMove.length, to: classDataForm.class_name }),
          description: (
            <>
              <span className="block">{t('dlgMoveStudentsFrom', { from: classNames })}</span>
              <span className="mt-2 block max-h-40 overflow-y-auto text-foreground">
                {studentNames.map(n => <span key={n} className="block">{n}</span>)}
              </span>
            </>
          ),
          confirmLabel: t('dlgMove'),
        });
        if (!proceed) {
          setLoading(false);
          return;
        }
      }

      // 1. تحديث الحلقات الأخرى التي فقدت طلاباً
      if (affectedClassesInfo.length > 0) {
        await Promise.all(affectedClassesInfo.map(async (affectedClass) => {
          const originalClass = classes.find(c => c.id === affectedClass.classId);
          if (originalClass) {
            const updatedNumbers = (originalClass.student_numbers || []).filter(
              n => !studentsToMove.includes(n)
            );
            return supabase
              .from('classes')
              .update({
                student_numbers: updatedNumbers,
                student_count: updatedNumbers.length
              })
              .eq('id', affectedClass.classId);
          }
        }));
      }

      const payload = {
        class_name: classDataForm.class_name,
        teacher_id: classDataForm.teacher_id,
        student_numbers: studentNumbers,
        student_count: studentNumbers.length
      };

      if (editingClass) {
        const isNameChanged = editingClass.class_name !== classDataForm.class_name;
        let affectedLessonIds: number[] = [];

        // إذا تغير اسم الحلقة، يجب معالجة القيود في جداول الحضور أولاً
        if (isNameChanged && editingClass.class_name) {
          const { data: lessons } = await supabase
            .from('attendance_lessons')
            .select('id')
            .eq('class_name', editingClass.class_name);

          if (lessons && lessons.length > 0) {
            affectedLessonIds = lessons.map(l => l.id);
            await supabase
              .from('attendance_lessons')
              .update({ class_name: null })
              .in('id', affectedLessonIds);
          }
        }

        // 2. تحديث الحلقة الحالية
        const { error: classError } = await supabase
          .from('classes')
          .update(payload)
          .eq('id', editingClass.id);
        if (classError) throw classError;

        // إعادة ربط سجلات الحضور بالاسم الجديد
        if (isNameChanged && affectedLessonIds.length > 0) {
          await supabase
            .from('attendance_lessons')
            .update({ class_name: classDataForm.class_name })
            .in('id', affectedLessonIds);
        }

        // 3. تحديث جدول الطلاب
        // أي طالب تم إزالة رقمه من هذه الحلقة يجب أن يصبح بدون حلقة
        const removedStudents = originalStudentNumbers.filter(n => !studentNumbers.includes(n));
        if (removedStudents.length > 0) {
          await supabase
            .from('students')
            .update({ class_name: null })
            .in('student_number', removedStudents);
        }

        // جميع الطلاب الحاليين في الحلقة يجب أن يحملوا الاسم الجديد للحلقة (مهم في حال تم تغيير اسم الحلقة)
        if (studentNumbers.length > 0) {
          await supabase
            .from('students')
            .update({ class_name: classDataForm.class_name })
            .in('student_number', studentNumbers);
        }

      } else {
        // إنشاء حلقة جديدة
        const { error: insertError } = await supabase.from('classes').insert([payload]);
        if (insertError) throw insertError;

        // تحديث الطلاب المنضمين للحلقة الجديدة
        if (studentNumbers.length > 0) {
          await supabase
            .from('students')
            .update({ class_name: classDataForm.class_name })
            .in('student_number', studentNumbers);
        }
      }

      setModalOpen(false);
      toast({ title: t('saveSuccess') });
      await fetchClasses();
      await fetchStudents();
    } catch (err: any) {
      console.error('Error in handleSubmit:', err);
      toast({
        title: t('error'),
        description: err.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (cls: ClassData) => {
    if (!(await confirm({ title: t('dlgDeleteNamed', { name: cls.class_name || '' }), description: t('dlgDeleteClassHint'), tone: 'danger', confirmLabel: t('delete') }))) return;
    try {
      if (cls.student_numbers && cls.student_numbers.length > 0) {
        for (const studentNum of cls.student_numbers) {
          await supabase
            .from('students')
            .update({ class_name: null })
            .eq('student_number', studentNum);
        }
      }

      if (cls.class_name) {
        // حذف جميع الواجبات المرتبطة بالحلقة
        await supabase
          .from('homeworks' as any)
          .delete()
          .eq('target_class', cls.class_name);

        await supabase
          .from('attendance_lessons')
          .update({ class_name: null })
          .eq('class_name', cls.class_name);
      }

      const { error } = await supabase.from('classes').delete().eq('id', cls.id);
      if (error) throw error;

      toast({ title: t('deleteSuccess') });
      await fetchClasses();
      await fetchStudents();
    } catch (err: any) {
      toast({
        title: t('error'),
        description: err.message,
        variant: 'destructive'
      });
    }
  };

  const filteredStudentsForSearch = students.filter(s =>
    (s.first_name && s.first_name.toLowerCase().includes(studentSearchTerm.toLowerCase())) ||
    s.username.toLowerCase().includes(studentSearchTerm.toLowerCase()) ||
    s.student_number.toString().includes(studentSearchTerm)
  );

  const CLASSES_PAGE_SIZE = 20;
  const classesTotalPages = Math.ceil(filteredClasses.length / CLASSES_PAGE_SIZE);
  const paginatedClasses = filteredClasses.slice((classesPage - 1) * CLASSES_PAGE_SIZE, classesPage * CLASSES_PAGE_SIZE);

  return (    <div className="space-y-6">
      {confirmDialog}
      {promptDialog}
      {settingsFor && <ClassSettingsDialog className={settingsFor} onClose={() => setSettingsFor(null)} />}
      <Card className="nr-screen border-0 bg-transparent shadow-none">
        <CardContent className="p-0">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-8">
            <PageHeader as="h1" icon={Layers} title={t('classesManagement')} className="min-w-0 flex-1" />

            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto ms-auto">
              <Button
                variant="outline"
                className="h-11 rounded-xl px-4"
                onClick={fetchClasses}
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>

              {isDamarMode && (
                <Button
                  variant="outline"
                  className="rounded-2xl border-red-500/20 bg-red-500/5 hover:bg-red-500/10 text-red-500 h-11 px-4"
                  title={language === 'Ar' ? 'الدمار الشامل' : 'Mass Destruction'}
                  onClick={() => { setShowInitialWarning(true); setWarningTimer(10); }}
                >
                  <AlertTriangle className="w-4 h-4 me-2" />
                  {language === 'Ar' ? 'الدمار الشامل' : 'Mass Destruction'}
                </Button>
              )}

              <select
                value={selectedClassFilter}
                onChange={(e) => handleFilterChange(e.target.value)}
                className="select-radio-style text-sm h-11 py-2 px-3 w-auto min-w-[160px]"
              >
                <option value="all">{t('all')}</option>
                {Array.from(new Set(classes.map(c => c.class_name).filter(Boolean))).map((className) => (
                  <option key={className} value={className!}>{className!}</option>
                ))}
              </select>

              <Button
                className="bg-primary hover:bg-primary/90 text-white font-bold rounded-2xl px-6 h-11 shadow-lg shadow-primary/20 transition-all shrink-0"
                onClick={openAddModal}
              >
                <Plus className="w-5 h-5 me-2" />
                {t('addClass')}
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
              <p className="text-muted-foreground animate-pulse">{t('loading')}</p>
            </div>
          ) : filteredClasses.length === 0 ? (
            <div className="text-center py-20 text-muted-foreground bg-white/5 rounded-3xl border border-dashed border-white/10">
              <p className="text-xl">{t('noClassesFound')}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Desktop View Table */}
              <div className="hidden md:block rounded-3xl border border-white/10 overflow-hidden bg-white/5 backdrop-blur-sm">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-white/5">
                      <TableRow className="hover:bg-transparent border-white/10">
                        <TableHead className="text-center px-6 py-4 font-bold text-foreground/70 w-16">#</TableHead>
                        <TableHead className="text-right px-6 py-4 font-bold text-foreground/70">{t('className')}</TableHead>
                        <TableHead className="text-center px-6 py-4 font-bold text-foreground/70">{t('studentCount')}</TableHead>
                        <TableHead className="text-center px-6 py-4 font-bold text-foreground/70">{t('teacher')}</TableHead>
                        <TableHead className="text-center px-6 py-4 font-bold text-foreground/70">{t('actions')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedClasses.map((cls, index) => (
                        <TableRow key={cls.id} className="border-white/10 transition-colors duration-200 group">
                          <TableCell className="px-6 py-4 text-center font-bold text-primary/50">
                            {index + 1}
                          </TableCell>
                          <TableCell className="px-6 py-4 font-bold text-foreground group-hover:text-primary transition-colors">
                            {cls.class_name}
                          </TableCell>
                          <TableCell className="px-6 py-4 text-center">
                            <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-bold">
                              {cls.student_count ?? 0}
                            </span>
                          </TableCell>
                          <TableCell className="px-6 py-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-xs uppercase">
                                {(teachers.find(t => t.id === cls.teacher_id)?.name || '?')[0]}
                              </div>
                              <span className="text-sm font-medium">
                                {teachers.find(t => t.id === cls.teacher_id)?.name || '-'}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <div className="flex justify-center items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                              {cls.class_name && (
                                <Button
                                  variant="ghost"
                                  className="h-10 gap-1.5 rounded-xl px-3 hover:text-primary hover:bg-primary/10"
                                  onClick={() => setSettingsFor(cls.class_name)}
                                  data-testid="class-settings"
                                >
                                  <Settings2 className="w-5 h-5" aria-hidden />
                                  {t('halaqaSettings')}
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-10 h-10 rounded-xl hover:text-blue-500 hover:bg-blue-500/10"
                                onClick={() => openEditModal(cls)}
                              >
                                <Pencil className="w-5 h-5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-10 h-10 rounded-xl hover:text-red-500 hover:bg-red-500/10"
                                onClick={() => handleDelete(cls)}
                              >
                                <Trash2 className="w-5 h-5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Mobile View - Card Layout */}
              <div className="grid md:hidden grid-cols-1 gap-4">
                {paginatedClasses.map((cls, index) => (
                  <div key={cls.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col gap-4 animate-fade-in shadow-sm">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center font-bold text-primary border border-primary/20">
                          {index + 1}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-bold text-foreground text-lg">{cls.class_name}</span>
                          <span className="text-xs text-muted-foreground flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-primary"></div>
                            {teachers.find(t => t.id === cls.teacher_id)?.name || '-'}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-8 h-8 rounded-lg hover:text-blue-500 hover:bg-blue-500/10"
                          onClick={() => openEditModal(cls)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-8 h-8 rounded-lg hover:text-red-500 hover:bg-red-500/10"
                          onClick={() => handleDelete(cls)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="bg-primary/5 rounded-xl p-3 border border-primary/10 flex items-center justify-between">
                      <span className="text-sm font-medium text-foreground/70">{t('studentCount')}</span>
                      <span className="px-3 py-1 bg-primary text-white rounded-full text-xs font-bold leading-none">
                        {cls.student_count ?? 0}
                      </span>
                    </div>
                    {cls.class_name && (
                      <Button
                        variant="outline"
                        className="h-11 w-full gap-2 rounded-xl"
                        onClick={() => setSettingsFor(cls.class_name)}
                        data-testid="class-settings"
                      >
                        <Settings2 className="w-4 h-4" aria-hidden />
                        {t('halaqaSettings')}
                      </Button>
                    )}
                  </div>
                ))}
              </div>

              {!loading && filteredClasses.length > 0 && (
                <PaginationControl
                  currentPage={classesPage}
                  totalPages={classesTotalPages}
                  totalItems={filteredClasses.length}
                  pageSize={CLASSES_PAGE_SIZE}
                  onPageChange={setClassesPage}
                />
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal Add / Edit */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold font-ibm text-center mb-4">
              {editingClass ? t('editClassData') : t('addClass')}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>{t('className')}</Label>
                  <Input
                    value={classDataForm.class_name}
                    onChange={e => setClassDataForm(p => ({ ...p, class_name: e.target.value }))}
                    placeholder={t('className')}
                    className="h-12 rounded-2xl bg-white/5 border-white/10"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>{t('teacher')}</Label>
                  <select
                    value={classDataForm.teacher_id}
                    onChange={(e) => setClassDataForm(p => ({ ...p, teacher_id: e.target.value }))}
                    className="select-radio-style h-12 text-sm px-3"
                    required
                  >
                    {teachers.map(teacher => (
                      <option key={teacher.id} value={teacher.id}>{teacher.name}</option>
                    ))}
                  </select>
                </div>

                <div className="pt-4 p-4 rounded-3xl bg-primary/5 border border-primary/10">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-bold text-primary">{t('studentCount')}</span>
                    <span className="px-3 py-1 bg-primary text-white rounded-full text-sm font-bold">{studentNumbers.length}</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {language === 'Ar' ? 'يتم تحديث قائمة الطلاب تلقائياً عند تغيير الحلقة.' : 'Student list updates automatically when class changes.'}
                  </p>
                </div>
              </div>

              <div className="space-y-4 flex flex-col h-[400px]">
                <Label>{t('selectStudents')}</Label>
                <div className="relative mb-2">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder={language === 'Ar' ? 'بحث عن طالب...' : 'Search for a student...'}
                    value={studentSearchTerm}
                    onChange={e => setStudentSearchTerm(e.target.value)}
                    className="pl-10 h-10 rounded-xl bg-white/5 border-white/10"
                  />
                </div>

                <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-1 bg-black/20 rounded-2xl p-2 border border-white/5">
                  {filteredStudentsForSearch.length === 0 ? (
                    <div className="text-center py-10 text-muted-foreground text-sm italic">{language === 'Ar' ? 'لا يوجد طلاب' : 'No students found'}</div>
                  ) : (
                    filteredStudentsForSearch.map(student => (
                      <div
                        key={student.id}
                        className={`flex items-center gap-3 p-3 rounded-xl transition-colors duration-200 cursor-pointer ${studentNumbers.includes(student.student_number) ? 'bg-primary/20 border-primary/20 shadow-sm' : 'hover:bg-white/5 border-transparent'} border`}
                        onClick={() => handleStudentToggle(student.student_number)}
                      >
                        <div
                          className={`flex-shrink-0 w-5 h-5 rounded-md border flex items-center justify-center transition-all ${studentNumbers.includes(student.student_number)
                            ? 'bg-primary border-primary shadow-sm shadow-primary/20'
                            : 'border-white/20 bg-white/5'
                            }`}
                        >
                          {studentNumbers.includes(student.student_number) && (
                            <Check className="w-3.5 h-3.5 text-white animate-in zoom-in-50 duration-200" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold truncate">{student.first_name || student.username}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <span>#{student.student_number}</span>
                            {student.class_name && student.class_name !== classDataForm.class_name && (
                              <>
                                <ChevronRight className="w-3 h-3 opacity-30" />
                                <span className="text-primary/70">{student.class_name}</span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <DialogFooter className="gap-3 sm:gap-0 mt-4">
              <Button type="button" variant="ghost" className="h-12 rounded-2xl px-8 hover:bg-white/10" onClick={() => setModalOpen(false)}>
                {t('cancel')}
              </Button>
              <Button type="submit" className="h-12 rounded-2xl px-12 bg-primary hover:bg-primary/90 font-bold shadow-lg shadow-primary/20">
                {t('save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* مودال التحذير الأولي للدمار الشامل */}
      <Dialog open={showInitialWarning} onOpenChange={setShowInitialWarning}>
        <DialogContent className="max-w-md border-red-500/50 bg-red-950/20 backdrop-blur-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold font-ibm text-center flex items-center justify-center gap-2 text-red-500">
              <AlertTriangle className="w-8 h-8" />
              {language === 'Ar' ? 'الدمار الشامل' : 'Mass Destruction'}
            </DialogTitle>
          </DialogHeader>
          <div className="py-6 space-y-4 text-center">
            <p className="text-lg font-bold text-red-200">
              {language === 'Ar'
                ? 'تم إنشاء هذا الخيار للحالات الطارئة جدا و يمنع إستخدامه إلا لأسباب طارئة'
                : 'This option was created for extreme emergencies and is prohibited for use except for emergency reasons'}
            </p>
            <p className="text-sm text-red-200/60 leading-relaxed">
              {language === 'Ar'
                ? 'يستخدم بالمشاكل التقنية الكبيرة أو لأسباب أخرى'
                : 'Used for major technical problems or other reasons'}
            </p>

            <div className="pt-4 flex flex-col gap-3">
              <Button
                onClick={handleFullReset}
                disabled={warningTimer > 0}
                className="w-full h-14 bg-red-600 hover:bg-red-700 text-white font-bold rounded-2xl shadow-lg shadow-red-900/20 relative overflow-hidden group transition-all"
              >
                {warningTimer > 0 ? (
                  <span className="flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    {language === 'Ar' ? `انتظر ${warningTimer} ثوانٍ...` : `Wait ${warningTimer} seconds...`}
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    {language === 'Ar' ? 'استمر بالدمار الشامل' : 'Continue with Mass Destruction'}
                    <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform rtl:rotate-180" />
                  </span>
                )}
                {warningTimer > 0 && (
                  <div
                    className="absolute bottom-0 left-0 h-1 bg-white/30 transition-all duration-1000"
                    style={{ width: `${(warningTimer / 10) * 100}%` }}
                  />
                )}
              </Button>
              <Button
                variant="ghost"
                onClick={() => setShowInitialWarning(false)}
                className="w-full h-12 rounded-2xl hover:bg-white/10 text-white/60"
              >
                {language === 'Ar' ? 'إلغاء وتراجع' : 'Cancel & Go Back'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* مودال التحقق من الروبوت للضبط الكامل */}
      <Dialog open={showResetCaptcha} onOpenChange={setShowResetCaptcha}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-ibm text-center flex items-center justify-center gap-2">
              <ShieldCheck className="w-6 h-6 text-amber-500" />
              {language === 'Ar' ? 'التحقق من الأمان' : 'Security Check'}
            </DialogTitle>
          </DialogHeader>
          <div className="py-6 flex flex-col items-center gap-4 text-center">
            <p className="text-sm text-muted-foreground">
              {language === 'Ar' ? 'يرجى تأكيد هويتك للمتابعة في الضبط الكامل' : 'Please verify your identity to proceed with full reset'}
            </p>
            <div className="rounded-2xl overflow-hidden border border-white/10 bg-white/5 p-4 shadow-inner">
              <Turnstile
                sitekey="0x4AAAAAACFMQRbKLvtDQNrP"
                onSuccess={(token) => handleResetCaptchaSuccess(token)}
                theme="dark"
                language={language.toLowerCase()}
              />
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* مودال التحقق من كلمة المرور للضبط الكامل */}
      <Dialog open={showResetPassword} onOpenChange={setShowResetPassword}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-ibm text-center flex items-center justify-center gap-2">
              <Lock className="w-6 h-6 text-primary" />
              {language === 'Ar' ? 'تأكيد كلمة المرور' : 'Confirm Password'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleResetPasswordSubmit} className="space-y-6 py-4">
            <div className="space-y-2">
              <Label htmlFor="resetPassword">
                {language === 'Ar' ? 'كلمة مرور حسابك' : 'Your Account Password'}
              </Label>
              <Input
                id="resetPassword"
                type="password"
                value={resetPasswordInput}
                onChange={(e) => setResetPasswordInput(e.target.value)}
                className="h-12 rounded-2xl bg-white/5 border-white/10 text-center"
                placeholder="••••••••"
                required
                autoFocus
              />
            </div>
            <DialogFooter className="sm:justify-center">
              <Button
                type="submit"
                disabled={loading}
                className="w-full h-12 bg-primary hover:bg-primary/90 rounded-2xl font-bold shadow-lg shadow-primary/20"
              >
                {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : (language === 'Ar' ? 'تأكيد وتنفيذ المسح' : 'Confirm & Execute Clear')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ClassesMgmt;
