import React, { useEffect, useState } from 'react';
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
import { Copy, Pencil, Trash2, Eye, UserPlus, Filter, X, CheckCircle2, RefreshCw, Search, Key, Lock, Hash, Archive, UserCheck, Share2, Users } from 'lucide-react';
import ClassAccountsWizard from '@/components/ClassAccountsWizard';
import ShareCredentialsDialog, { ShareTarget, OWN_ACCOUNT_MIN_AGE, studentAge } from '@/components/ShareCredentialsDialog';
import { useLanguage } from '@/hooks/useLanguage';
import { useToast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PaginationControl } from '@/components/ui/PaginationControl';
import { useConfirm } from '@/components/app';

const StudentsMgmt = () => {
  const { t, language } = useLanguage();
  const [confirm, confirmDialog] = useConfirm();
  const { toast } = useToast();

  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [filteredArchivedStudents, setFilteredArchivedStudents] = useState([]);
  const [archivedModalOpen, setArchivedModalOpen] = useState(false);
  const [parents, setParents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedParent, setSelectedParent] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [studentsPage, setStudentsPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [createParent, setCreateParent] = useState(false);
  // طالب صغير: حساب ولي الأمر فقط (null = يُحدد تلقائياً من العمر)
  const [parentOnlyChoice, setParentOnlyChoice] = useState<boolean | null>(null);
  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null);
  const [wizardOpen, setWizardOpen] = useState(false);

  const [selectedStudentForPassword, setSelectedStudentForPassword] = useState<any>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedStudentForDetails, setSelectedStudentForDetails] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    username: '',
    password: '',
    birth_year: '',
    class_name: '',
    parent_id: '',
    parent_name: '',
    parent_username: '',
    parent_password: ''
  });

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('students')
        .select(`
          id,
          student_number,
          username,
          first_name,
          last_name,
          birth_year,
          class_name,
          parent_id,
          status,
          created_at,
          auth_user_id,
          parents(id, username, first_name)
        `)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setStudents(data || []);
      setFilteredStudents(selectedClass ? (data || []).filter(s => s.class_name === selectedClass) : data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchParents = async () => {
    try {
      const { data, error } = await supabase.from('parents').select('id, username, first_name');
      if (error) throw error;
      setParents(data || []);
    } catch (err: any) {
      console.log(err.message);
    }
  };

  const fetchClasses = async () => {
    try {
      const { data, error } = await supabase.from('classes').select('class_name').order('created_at', { ascending: false });
      if (error) throw error;
      setClasses(data || []);
    } catch (err: any) {
      console.log(err.message);
    }
  };

  useEffect(() => {
    fetchStudents();
    fetchParents();
    fetchClasses();
  }, []);

  useEffect(() => {
    let result = students;
    if (selectedClass) {
      result = result.filter((s: any) => s.class_name === selectedClass);
    }
    if (selectedParent) {
      result = result.filter((s: any) => s.parent_id === selectedParent);
    }
    if (searchTerm) {
      const lowerTerm = searchTerm.toLowerCase();
      result = result.filter((s: any) =>
        `${s.first_name} ${s.last_name}`.toLowerCase().includes(lowerTerm) ||
        s.username?.toLowerCase().includes(lowerTerm) ||
        s.parents?.first_name?.toLowerCase().includes(lowerTerm) ||
        s.parents?.username?.toLowerCase().includes(lowerTerm)
      );
    }
    setFilteredStudents(result.filter((s: any) => s.status !== 'archived'));
    setFilteredArchivedStudents(result.filter((s: any) => s.status === 'archived'));
    setStudentsPage(1);
  }, [selectedClass, selectedParent, searchTerm, students]);

  const studentDisplayName = (s: { first_name?: string | null; last_name?: string | null; username?: string | null }) => [s.first_name, s.last_name].filter(Boolean).join(' ') || s.username || '';

  const archiveStudent = async (student: any) => {
    if (!(await confirm({ title: t('dlgArchiveStudent', { name: studentDisplayName(student) }), description: t('dlgArchiveStudentHint'), confirmLabel: t('dlgArchive') }))) return;
    try {
      const { error } = await supabase.from('students').update({ status: 'archived' }).eq('id', student.id);
      if (error) throw error;
      toast({
        title: language === 'Ar' ? 'تمت الأرشفة' : 'Archived',
        description: language === 'Ar' ? 'تم أرشفة الطالب بنجاح' : 'Student archived successfully'
      });
      fetchStudents();
    } catch (err: any) {
      toast({ title: t('error'), description: err.message, variant: 'destructive' });
    }
  };

  const activateStudent = async (student: any) => {
    if (!(await confirm({ title: t('dlgActivateStudent', { name: studentDisplayName(student) }), confirmLabel: t('dlgActivate') }))) return;
    try {
      const { error } = await supabase.from('students').update({ status: 'active' }).eq('id', student.id);
      if (error) throw error;
      toast({
        title: language === 'Ar' ? 'تم التفعيل' : 'Activated',
        description: language === 'Ar' ? 'تم تفعيل الطالب بنجاح' : 'Student activated successfully'
      });
      fetchStudents();
    } catch (err: any) {
      toast({ title: t('error'), description: err.message, variant: 'destructive' });
    }
  };

  const deleteStudent = async (student: any) => {
    if (!(await confirm({ title: t('dlgDeleteNamed', { name: studentDisplayName(student) }), description: t('dlgDeleteStudentHint'), tone: 'danger', confirmLabel: t('delete') }))) return;
    setLoading(true);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('manage-user', {
        body: {
          action: 'delete',
          userType: 'student',
          recordId: student.id,
          authUserId: student.auth_user_id
        }
      });
      const error = fnError || (data?.error ? new Error(data.error) : null);

      if (error) {
        console.error('Delete error:', error);
        throw new Error(error.message?.includes('non-2xx') ? (language === 'Ar' ? 'فشل حذف مستخدم بسبب ارتباطات في النظام' : 'Failed to delete user due to system dependencies') : error.message);
      }

      toast({
        title: language === 'Ar' ? 'تم الحفظ' : 'Saved',
        description: language === 'Ar' ? 'تم حذف الطالب بنجاح' : 'Student data saved successfully'
      });
      fetchStudents();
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

  const openEditModal = (student: any) => {
    setEditingStudent({ ...student, old_class_name: student.class_name });
    setCreateParent(false);
    setFormData({
      first_name: student.first_name,
      last_name: student.last_name,
      username: student.username,
      password: '',
      birth_year: student.birth_year ? student.birth_year.toString() : '',
      class_name: student.class_name,
      parent_id: student.parent_id || '',
      parent_name: '',
      parent_username: '',
      parent_password: ''
    });
    setParentOnlyChoice(null);
    setModalOpen(true);
  };

  const openAddModal = () => {
    setEditingStudent(null);
    setCreateParent(false);
    setFormData({
      first_name: '',
      last_name: '',
      username: '',
      password: '',
      birth_year: '',
      class_name: '',
      parent_id: '',
      parent_name: '',
      parent_username: '',
      parent_password: ''
    });
    setParentOnlyChoice(null);
    setModalOpen(true);
  };

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    const finalValue = (name === 'username' || name === 'parent_username') ? value.toUpperCase() : value;
    setFormData(prev => ({ ...prev, [name]: finalValue }));
  };

  const autoParentOnly = (() => {
    const age = studentAge(formData.birth_year);
    return age !== null && age > 0 && age < OWN_ACCOUNT_MIN_AGE;
  })();
  const parentOnly = !editingStudent && (parentOnlyChoice ?? autoParentOnly);

  const randomPassword = () => {
    const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
    const arr = new Uint32Array(10);
    crypto.getRandomValues(arr);
    return Array.from(arr, n => chars[n % chars.length]).join('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (parentOnly && !createParent && !formData.parent_id) {
      toast({
        title: language === 'Ar' ? 'خطأ' : 'Error',
        description: 'الطالب الصغير يحتاج إلى ولي أمر: اختر ولي أمر موجوداً أو أنشئ واحداً جديداً',
        variant: 'destructive'
      });
      setLoading(false);
      return;
    }

    // للطالب الصغير: حساب داخلي باسم مستخدم وكلمة مرور عشوائيين، ولا يُرسل لأحد
    const studentUsername = parentOnly && !formData.username
      ? `ST${Date.now().toString(36).toUpperCase()}`
      : formData.username;
    const studentPassword = parentOnly && !formData.password ? randomPassword() : formData.password;
    
    const year = Number(formData.birth_year);
    if (year < 1900 || year > 2100) {
      toast({ title: language === 'Ar' ? 'خطأ' : 'Error', description: language === 'Ar' ? 'سنة الميلاد يجب أن تكون بين 1900 و 2100' : 'Birth year must be between 1900 and 2100', variant: 'destructive' });
      setLoading(false);
      return;
    }

    // التحقق من قوة كلمة المرور في جانب العميل قبل الإرسال
    if (!editingStudent && studentPassword && studentPassword.length < 6) {
      toast({
        title: language === 'Ar' ? 'خطأ' : 'Error',
        description: t('passwordRequirement'),
        variant: 'destructive'
      });
      setLoading(false);
      return;
    }

    if (editingStudent && formData.password && formData.password.length < 6) {
      toast({
        title: language === 'Ar' ? 'خطأ' : 'Error',
        description: t('passwordRequirement'),
        variant: 'destructive'
      });
      setLoading(false);
      return;
    }

    if (createParent && formData.parent_password && formData.parent_password.length < 6) {
      toast({
        title: language === 'Ar' ? 'خطأ' : 'Error',
        description: t('parentPassword') + ': ' + t('passwordRequirement'),
        variant: 'destructive'
      });
      setLoading(false);
      return;
    }

    try {
      if (editingStudent) {
        // Handle Edit logic via Edge Function for Auth sync
        const { data, error: fnError } = await supabase.functions.invoke('manage-user', {
          body: {
            action: 'update',
            userType: 'student',
            recordId: editingStudent.id,
            authUserId: editingStudent.auth_user_id,
            userData: {
              username: formData.username,
              password: formData.password || undefined,
              additionalFields: {
                first_name: formData.first_name,
                last_name: formData.last_name,
                birth_year: Number(formData.birth_year),
                class_name: formData.class_name,
                parent_id: formData.parent_id || null
              }
            }
          }
        });
        const error = fnError || (data?.error ? new Error(data.error) : null);

        if (error) {
          console.error('Update error:', error);
          if (error.message?.includes('weak') || error.message?.includes('short') || error.message?.includes('non-2xx')) {
            throw new Error(t('passwordRequirement'));
          }
          throw error;
        }

        // Sync classes if changed
        if (editingStudent.old_class_name !== formData.class_name) {
          if (editingStudent.old_class_name) {
            await (supabase as any).rpc('remove_student_from_class', {
              class_name_input: editingStudent.old_class_name,
              student_id_input: editingStudent.student_number
            });
            await (supabase as any).rpc('decrement_student_count', { class_name_input: editingStudent.old_class_name });
          }
          if (formData.class_name) {
            await (supabase as any).rpc('add_student_to_class', {
              class_name_input: formData.class_name,
              student_id_input: editingStudent.student_number
            });
            await (supabase as any).rpc('increment_student_count', { class_name_input: formData.class_name });
          }
        }
      } else {
        // 1. إنشاء ولي الأمر الجديد أولاً (دالة manage-user لا تنشئه مع الطالب)
        let parentId = formData.parent_id || null;
        if (createParent) {
          const { data: pData, error: pFnError } = await supabase.functions.invoke('manage-user', {
            body: {
              action: 'create',
              userType: 'parent',
              userData: {
                username: formData.parent_username,
                password: formData.parent_password,
                additionalFields: { first_name: formData.parent_name }
              }
            }
          });
          const pError = pFnError || (pData?.error ? new Error(pData.error) : null);
          if (pError) throw new Error('تعذر إنشاء حساب ولي الأمر: ' + pError.message);
          parentId = pData?.data?.id || null;
        }

        // 2. إنشاء الطالب مربوطاً بولي الأمر
        const { data, error: fnError } = await supabase.functions.invoke('manage-user', {
          body: {
            action: 'create',
            userType: 'student',
            userData: {
              first_name: formData.first_name,
              last_name: formData.last_name,
              username: studentUsername,
              password: studentPassword,
              additionalFields: {
                first_name: formData.first_name,
                last_name: formData.last_name,
                birth_year: Number(formData.birth_year),
                class_name: formData.class_name,
                parent_id: parentId
              }
            }
          }
        });
        const error = fnError || (data?.error ? new Error(data.error) : null);
        if (!error && data?.data?.id) {
          // 3. فتح رسالة المشاركة الجاهزة مباشرة
          setShareTarget({
            studentId: data.data.id,
            knownStudentPassword: studentPassword,
            knownParentPassword: createParent ? formData.parent_password : undefined
          });
        }

        if (error) {
          console.error('Create error:', error);
          if (error.message?.includes('weak') || error.message?.includes('short') || error.message?.includes('non-2xx')) {
            throw new Error(t('passwordRequirement'));
          }
          throw error;
        }
      }

      setModalOpen(false);
      toast({
        title: language === 'Ar' ? 'تم الحفظ' : 'Saved',
        description: language === 'Ar' ? 'تم حفظ بيانات الطالب بنجاح' : 'Student data saved successfully'
      });
      fetchStudents();
      fetchParents();
    } catch (err: any) {
      toast({
        title: language === 'Ar' ? 'خطأ' : 'Error',
        description: err.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: t('hashCopied'),
      duration: 2000
    });
  };

  const STUDENTS_PAGE_SIZE = 20;
  const studentsTotalPages = Math.ceil(filteredStudents.length / STUDENTS_PAGE_SIZE);
  const paginatedStudents = filteredStudents.slice((studentsPage - 1) * STUDENTS_PAGE_SIZE, studentsPage * STUDENTS_PAGE_SIZE);

  return (
    <div className="space-y-6">
      {confirmDialog}
      <Card className="bg-card/40 backdrop-blur-xl border border-white/10 shadow-2xl overflow-hidden rounded-2xl md:rounded-[2.5rem]">
        <CardContent className="p-4 md:p-8">
          <div className="flex flex-col gap-6 mb-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex items-center gap-3 md:gap-4">
                <div className="p-2 md:p-3 bg-primary/10 rounded-xl md:rounded-2xl">
                  <UserPlus className="w-6 h-6 md:w-8 md:h-8 text-primary" />
                </div>
                <h2 className="text-xl md:text-3xl font-extrabold font-ibm text-foreground">{t('studentsAccountsMgmt')}</h2>
              </div>

              <Button
                className="rounded-xl md:rounded-2xl h-10 md:h-11 px-3 md:px-4 font-bold"
                onClick={() => setWizardOpen(true)}
              >
                <Users className="w-4 h-4 me-2" />
                {language === 'Ar' ? 'حسابات الحلقة دفعة واحدة' : 'Class accounts'}
              </Button>
              <Button
                variant="outline"
                className="rounded-xl md:rounded-2xl border-white/10 bg-white/5 hover:bg-white/10 h-10 md:h-11 px-3 md:px-4 ml-auto"
                onClick={fetchStudents}
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">

                <Button
                  className="flex-1 sm:flex-none bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 border border-orange-500/50 font-bold rounded-xl md:rounded-2xl px-4 md:px-6 h-10 md:h-11 shadow-lg transition-all text-sm md:text-base"
                  onClick={() => setArchivedModalOpen(true)}
                >
                  <Archive className="w-4 h-4 md:w-5 md:h-5 me-2" />
                  {language === 'Ar' ? 'طلاب الأرشيف' : 'Archive Students'}
                </Button>

                <Button
                  className="flex-1 sm:flex-none bg-primary hover:bg-primary/90 text-white font-bold rounded-xl md:rounded-2xl px-4 md:px-6 h-10 md:h-11 shadow-lg shadow-primary/20 transition-all text-sm md:text-base"
                  onClick={openAddModal}
                >
                  <UserPlus className="w-4 h-4 md:w-5 md:h-5 me-2" />
                  {t('addNewStudent')}
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Filters */}
              <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2 focus-within:border-primary/50 transition-all">
                <Filter className="w-4 h-4 text-muted-foreground shrink-0" />
                <select
                  className="bg-transparent border-none text-xs md:text-sm text-foreground focus:ring-0 outline-none cursor-pointer w-full"
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                >
                  <option value="" className="bg-background">{t('allClasses')}</option>
                  {classes.map((cls: any, idx) => (
                    <option key={idx} value={cls.class_name} className="bg-background">{cls.class_name}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2 focus-within:border-primary/50 transition-all">
                <Filter className="w-4 h-4 text-muted-foreground shrink-0" />
                <select
                  className="bg-transparent border-none text-xs md:text-sm text-foreground focus:ring-0 outline-none cursor-pointer w-full"
                  value={selectedParent}
                  onChange={(e) => setSelectedParent(e.target.value)}
                >
                  <option value="" className="bg-background">{t('allParentsFilter')}</option>
                  {parents.map((p: any) => (
                    <option key={p.id} value={p.id} className="bg-background">{p.first_name || p.username}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2 focus-within:border-primary/50 transition-all sm:col-span-2">
                <Search className="w-4 h-4 text-muted-foreground shrink-0" />
                <Input
                  placeholder={t('searchStudents')}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-transparent border-none focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 text-xs md:text-sm h-7 md:h-8 p-0 placeholder:text-muted-foreground/50 shadow-none"
                />
                {searchTerm && (
                  <button onClick={() => setSearchTerm('')} className="text-muted-foreground hover:text-foreground">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
              <p className="text-muted-foreground animate-pulse">{t('loading')}</p>
            </div>
          ) : error ? (
            <div className="text-center p-8 bg-destructive/10 text-destructive rounded-2xl border border-destructive/20">{error}</div>
          ) : filteredStudents.length === 0 ? (
            <div className="text-center py-20 text-muted-foreground bg-white/5 rounded-3xl border border-dashed border-white/10">
              <p className="text-xl">{language === 'Ar' ? 'لا يوجد طلاب مسجلين حالياً' : 'No students found'}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Mobile Card View for main list */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden">
                {paginatedStudents.map((student: any) => (
                  <motion.div
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    key={student.id}
                    className="p-5 bg-white/5 border border-white/10 rounded-3xl space-y-4 relative overflow-hidden group"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center border border-primary/20">
                          <UserPlus className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <div className="font-bold text-foreground text-base">{student.first_name} {student.last_name}</div>
                          <div className="text-xs text-muted-foreground font-mono">@{student.username}</div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <div className="p-2 bg-black/20 rounded-xl border border-white/5">
                        <span className="text-[10px] text-muted-foreground block mb-0.5">{t('classLabel')}</span>
                        <div className="text-xs font-bold text-primary truncate">{student.class_name || '-'}</div>
                      </div>
                      <div className="p-2 bg-black/20 rounded-xl border border-white/5">
                        <span className="text-[10px] text-muted-foreground block mb-0.5">{t('age')}</span>
                        <div className="text-xs font-bold text-foreground">{student.birth_year ? new Date().getFullYear() - student.birth_year : '-'} {language === 'Ar' ? 'سنة' : 'yrs'}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="flex-1 h-10 rounded-xl hover:text-orange-500 hover:bg-orange-500/10 gap-2 border border-white/5"
                        onClick={() => archiveStudent(student)}
                      >
                        <Archive className="w-4 h-4" />
                        <span className="text-xs">{language === 'Ar' ? 'أرشفة' : 'Archive'}</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="flex-1 h-10 rounded-xl hover:text-cyan-500 hover:bg-cyan-500/10 gap-2 border border-white/5"
                        onClick={() => {
                          setSelectedStudentForDetails(student);
                          setDetailsModalOpen(true);
                        }}
                      >
                        <Eye className="w-4 h-4" />
                        <span className="text-xs">{language === 'Ar' ? 'عرض' : 'View'}</span>
                      </Button>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="مشاركة بيانات الدخول مع ولي الأمر"
                          className="w-10 h-10 rounded-xl hover:text-green-500 hover:bg-green-500/10 border border-white/5"
                          onClick={() => setShareTarget({ studentId: student.id })}
                        >
                          <Share2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-10 h-10 rounded-xl hover:text-orange-500 hover:bg-orange-500/10 border border-white/5"
                          onClick={() => {
                            setSelectedStudentForPassword(student);
                            setNewPassword('');
                          }}
                        >
                          <Key className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-10 h-10 rounded-xl hover:text-blue-500 hover:bg-blue-500/10 border border-white/5"
                          onClick={() => openEditModal(student)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-10 h-10 rounded-xl hover:text-red-500 hover:bg-red-500/10 border border-white/5"
                          onClick={() => deleteStudent(student)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Desktop View Table */}
              <div className="hidden md:block rounded-3xl border border-white/10 overflow-hidden bg-white/5 backdrop-blur-sm">
                <div className="overflow-x-auto">
                  <Table className="min-w-full">
                    <TableHeader className="bg-white/5">
                      <TableRow className="hover:bg-transparent border-white/10">
                        <TableHead className="w-[25%] text-start px-4 py-4 font-bold text-foreground/70 text-sm md:text-base">{language === 'Ar' ? 'الطالب' : 'Student'}</TableHead>
                        <TableHead className="w-[15%] hidden md:table-cell text-start px-4 py-4 font-bold text-foreground/70">{t('username')}</TableHead>
                        <TableHead className="w-[10%] hidden sm:table-cell text-center px-4 py-4 font-bold text-foreground/70">{t('age')}</TableHead>
                        <TableHead className="w-[20%] hidden lg:table-cell text-start px-4 py-4 font-bold text-foreground/70">{t('classLabel')}</TableHead>
                        <TableHead className="w-[15%] hidden xl:table-cell text-start px-4 py-4 font-bold text-foreground/70">{t('parentName')}</TableHead>
                        <TableHead className="w-[15%] text-center px-4 py-4 font-bold text-foreground/70 text-sm md:text-base">{t('actions')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedStudents.map((student: any) => (
                        <TableRow key={student.id} className="border-white/10 transition-colors group">
                          <TableCell className="px-4 py-4">
                            <div className="font-semibold text-foreground group-hover:text-primary transition-colors text-sm md:text-base">
                              {student.first_name} {student.last_name}
                            </div>
                            <div className="flex flex-col gap-1 mt-1">
                              <div className="md:hidden text-[10px] text-muted-foreground">@{student.username}</div>
                              {student.class_name && (
                                <div className="lg:hidden">
                                  <span className="bg-primary/10 text-primary text-[10px] font-bold px-2 py-0.5 rounded-full border border-primary/10 inline-block max-w-full truncate">
                                    {student.class_name}
                                  </span>
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="hidden md:table-cell px-4 py-4 text-muted-foreground font-mono text-sm">{student.username}</TableCell>
                          <TableCell className="hidden sm:table-cell px-4 py-4 text-center">
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/5 text-sm font-bold text-primary border border-white/10">
                              {student.birth_year ? new Date().getFullYear() - student.birth_year : '-'}
                            </span>
                          </TableCell>
                          <TableCell className="hidden lg:table-cell px-4 py-4">
                            {student.class_name ? (
                              <span className="bg-primary/10 text-primary text-xs font-bold px-3 py-1.5 rounded-full border border-primary/20 whitespace-normal text-center inline-block">
                                {student.class_name}
                              </span>
                            ) : '-'}
                          </TableCell>
                          <TableCell className="hidden xl:table-cell px-4 py-4 text-muted-foreground">{student.parents?.first_name || '-'}</TableCell>
                          <TableCell className="px-4 py-4">
                            <div className="flex justify-center items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-10 h-10 rounded-xl hover:text-orange-500 hover:bg-orange-500/10"
                                onClick={() => archiveStudent(student)}
                                title={language === 'Ar' ? 'أرشفة' : 'Archive'}
                              >
                                <Archive className="w-5 h-5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                title="مشاركة بيانات الدخول مع ولي الأمر"
                                className="w-10 h-10 rounded-xl hover:text-green-500 hover:bg-green-500/10"
                                onClick={() => setShareTarget({ studentId: student.id })}
                              >
                                <Share2 className="w-5 h-5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-10 h-10 rounded-xl hover:text-orange-500 hover:bg-orange-500/10"
                                onClick={() => {
                                  setSelectedStudentForPassword(student);
                                  setNewPassword('');
                                }}
                              >
                                <Key className="w-5 h-5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-10 h-10 rounded-xl hover:text-cyan-500 hover:bg-cyan-500/10"
                                onClick={() => {
                                  setSelectedStudentForDetails(student);
                                  setDetailsModalOpen(true);
                                }}
                              >
                                <Eye className="w-5 h-5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-10 h-10 rounded-xl hover:text-blue-500 hover:bg-blue-500/10"
                                onClick={() => openEditModal(student)}
                              >
                                <Pencil className="w-5 h-5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-10 h-10 rounded-xl hover:text-red-500 hover:bg-red-500/10"
                                onClick={() => deleteStudent(student)}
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

              {!loading && filteredStudents.length > 0 && (
                <PaginationControl
                  currentPage={studentsPage}
                  totalPages={studentsTotalPages}
                  totalItems={filteredStudents.length}
                  pageSize={STUDENTS_PAGE_SIZE}
                  onPageChange={setStudentsPage}
                />
              )}
            </div>
          )}
        </CardContent >
      </Card >

      <ShareCredentialsDialog target={shareTarget} onClose={() => setShareTarget(null)} />
      <ClassAccountsWizard open={wizardOpen} onClose={() => setWizardOpen(false)} onDone={() => { fetchStudents(); fetchParents(); }} />

      {/* Add/Edit Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold font-ibm text-center mb-4">
              {editingStudent ? t('editStudentData') : t('addNewStudent')}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label>{language === 'Ar' ? 'الاسم الأول' : 'First Name'}</Label>
                <Input
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleFormChange}
                  required
                  className="h-12 rounded-2xl bg-white/5 border-white/10"
                />
              </div>
              <div className="space-y-2">
                <Label>{language === 'Ar' ? 'الاسم الأخير' : 'Last Name'}</Label>
                <Input
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleFormChange}
                  required
                  className="h-12 rounded-2xl bg-white/5 border-white/10"
                />
              </div>
              {!parentOnly && (<>
              <div className="space-y-2">
                <Label>{t('username')}</Label>
                <Input
                  name="username"
                  value={formData.username}
                  onChange={handleFormChange}
                  required
                  className="h-12 rounded-2xl bg-white/5 border-white/10"
                />
              </div>
              <div className="space-y-2">
                <Label>{t('uPassword')} {editingStudent && <span className="text-xs text-muted-foreground">({language === 'Ar' ? 'اتركه فارغاً للإبقاء على الحالية' : 'Leave empty to keep current'})</span>}</Label>
                <Input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleFormChange}
                  required={!editingStudent}
                  minLength={6}
                  className="h-12 rounded-2xl bg-white/5 border-white/10"
                />
              </div>
              </>)}
              <div className="space-y-2">
                <Label>{t('birthYear')}</Label>
                <Input
                  type="number"
                  name="birth_year"
                  value={formData.birth_year}
                  onChange={handleFormChange}
                  onKeyDown={(e) => {
                    if (['e', 'E', '+', '-', '.'].includes(e.key)) {
                      e.preventDefault();
                    }
                  }}
                  min="1900"
                  max="2100"
                  required
                  className="h-12 rounded-2xl bg-white/5 border-white/10"
                />
              </div>
              <div className="space-y-2">
                <Label>{t('classLabel')}</Label>
                <select
                  name="class_name"
                  value={formData.class_name || ''}
                  onChange={handleFormChange}
                  required
                  className="select-radio-style h-12 text-sm px-3"
                >
                  <option value="" disabled>{t('selectClass')}</option>
                  {classes.map((cls: any, idx) => (
                    <option key={idx} value={cls.class_name} className="bg-background text-foreground">{cls.class_name}</option>
                  ))}
                </select>
              </div>
            </div>

            {!editingStudent && (
              <label className="flex items-start gap-3 p-4 rounded-2xl border border-primary/20 bg-primary/5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={parentOnly}
                  onChange={e => setParentOnlyChoice(e.target.checked)}
                  className="w-5 h-5 mt-0.5"
                />
                <span className="text-sm">
                  <span className="font-bold block">طالب صغير: حساب ولي الأمر فقط</span>
                  <span className="text-muted-foreground text-xs">
                    ولي الأمر يتابع ابنه من حسابه، ولا حاجة لاسم مستخدم وكلمة مرور للطالب
                    (يُختار تلقائياً لمن عمره أقل من {OWN_ACCOUNT_MIN_AGE} سنوات).
                  </span>
                </span>
              </label>
            )}

            <div className="space-y-4 pt-4 border-t border-white/10">
              <Label className="text-primary font-bold">{t('parentSystem')}</Label>
              <div className="grid grid-cols-1 gap-4">
                <select
                  name="parent_id"
                  value={createParent ? 'new' : formData.parent_id || ''}
                  onChange={e => {
                    if (e.target.value === 'new') {
                      setCreateParent(true);
                      setFormData(prev => ({ ...prev, parent_id: '' }));
                    } else {
                      setCreateParent(false);
                      setFormData(prev => ({ ...prev, parent_id: e.target.value }));
                    }
                  }}
                  className="select-radio-style h-12 text-sm px-3"
                  required
                >
                  <option value="" disabled>{t('selectParent')}</option>
                  <option value="new" className="bg-background text-foreground font-bold text-primary">⭐ {t('createParent')}</option>
                  {parents.map((p: any) => <option key={p.id} value={p.id} className="bg-background text-foreground">{p.first_name || p.username}</option>)}
                </select>

                {createParent && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 bg-white/5 rounded-2xl border border-white/10"
                  >
                    <div className="space-y-1.5 text-right rtl">
                      <Label className="text-xs">{t('parentName')}</Label>
                      <Input
                        name="parent_name"
                        placeholder={t('parentName')}
                        value={formData.parent_name}
                        onChange={handleFormChange}
                        required
                        className="h-10 rounded-xl"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">{t('parentUsername')}</Label>
                      <Input
                        name="parent_username"
                        placeholder={t('parentUsername')}
                        value={formData.parent_username}
                        onChange={handleFormChange}
                        required
                        className="h-10 rounded-xl"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">{t('parentPassword')}</Label>
                      <Input
                        type="password"
                        name="parent_password"
                        placeholder={t('parentPassword')}
                        value={formData.parent_password}
                        onChange={handleFormChange}
                        required
                        minLength={6}
                        className="h-10 rounded-xl"
                      />
                    </div>
                  </motion.div>
                )}
              </div>
            </div>

            <DialogFooter className="gap-3 sm:gap-0">
              <Button type="button" variant="ghost" className="h-12 rounded-2xl px-8 hover:bg-white/10" onClick={() => setModalOpen(false)}>
                {language === 'Ar' ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button type="submit" className="h-12 rounded-2xl px-12 bg-primary hover:bg-primary/90 font-bold shadow-lg shadow-primary/20">
                {language === 'Ar' ? 'حفظ البيانات' : 'Save Details'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Details Modal */}
      <Dialog open={detailsModalOpen} onOpenChange={setDetailsModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold font-ibm text-center">
              {t('studentDetails')}
            </DialogTitle>
          </DialogHeader>

          {selectedStudentForDetails && (
            <div className="space-y-5 py-4">
              <div className="flex flex-col items-center mb-4">
                <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-3 border-2 border-primary/20">
                  <UserPlus className="w-10 h-10 text-primary" />
                </div>
                <div className="text-xl font-bold">{selectedStudentForDetails.first_name} {selectedStudentForDetails.last_name}</div>
                <div className="text-sm text-muted-foreground">@{selectedStudentForDetails.username}</div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                  <Label className="text-xs opacity-50 mb-1 block">{t('age')}</Label>
                  <div className="font-bold text-lg">{selectedStudentForDetails.birth_year ? new Date().getFullYear() - selectedStudentForDetails.birth_year : '-'}</div>
                </div>
                <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                  <Label className="text-xs opacity-50 mb-1 block">{t('classLabel')}</Label>
                  <div className="font-bold text-primary">{selectedStudentForDetails.class_name || '-'}</div>
                </div>
              </div>

              <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                <Label className="text-xs opacity-50 mb-1 block">{t('parentSystem')}</Label>
                <div className="font-semibold">{selectedStudentForDetails.parents?.first_name || selectedStudentForDetails.parents?.username || '-'}</div>
              </div>

              <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                <Label className="text-xs opacity-50 mb-1 block">{t('registrationDate')}</Label>
                <div className="text-sm">{new Date(selectedStudentForDetails.created_at).toLocaleString(language === 'Ar' ? 'ar-EG' : 'en-US')}</div>
              </div>

              <Button
                className="w-full h-12 rounded-2xl mt-4 bg-white/10 hover:bg-white/20 text-foreground transition-all"
                onClick={() => setDetailsModalOpen(false)}
              >
                {language === 'Ar' ? 'إغلاق' : 'Close'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Password Management Modal */}
      <Dialog open={!!selectedStudentForPassword} onOpenChange={() => setSelectedStudentForPassword(null)}>
        <DialogContent className="max-w-md bg-[#0f1218]/95 backdrop-blur-xl border border-white/10 shadow-2xl rounded-[2rem] p-0 overflow-hidden">
          <div className="p-8 pb-0">
            <div className="mx-auto w-20 h-20 bg-gradient-to-br from-primary/20 to-primary/5 rounded-full flex items-center justify-center mb-6 border border-primary/20 shadow-[0_0_30px_-10px_rgba(20,184,166,0.3)]">
              <Key className="w-10 h-10 text-primary" />
            </div>
            <DialogHeader>
              <DialogTitle className="text-3xl font-bold font-ibm text-center text-foreground mb-2">
                {t('studentPassword')}
              </DialogTitle>
              <p className="text-center text-muted-foreground text-sm font-medium">
                {language === 'Ar' ? 'إدارة أمان حساب الطالب وتحديث كلمة المرور' : 'Manage student security and update password'}
              </p>
            </DialogHeader>
          </div>

          {selectedStudentForPassword && (
            <div className="p-8 pt-6 space-y-8">
              {/* Input Section */}
              <div className="space-y-4">
                <div className="space-y-2.5">
                  <Label className="font-bold text-foreground block px-1 flex items-center gap-2 text-sm">
                    <Lock className="w-4 h-4 text-primary" />
                    {t('changePassword')}
                  </Label>
                  <Input
                    type="password"
                    placeholder={t('newPasswordPlaceholder')}
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    className="h-14 rounded-2xl bg-white/5 border-white/10 px-5 text-lg placeholder:text-muted-foreground/50 focus:border-primary/50 focus:bg-white/[0.07] focus:ring-4 focus:ring-primary/10 transition-all shadow-sm"
                  />
                </div>

                <div className="flex flex-col gap-3 pt-2">
                  <Button
                    className="w-full h-14 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-lg transition-all shadow-lg shadow-emerald-500/25 active:scale-[0.98] border border-white/10"
                    onClick={async () => {
                      if (!newPassword) return;
                      setLoading(true);
                      try {
                        const { data, error: fnError } = await supabase.functions.invoke('manage-user', {
                          body: {
                            action: 'update_password',
                            userType: 'student',
                            recordId: selectedStudentForPassword.id,
                            authUserId: selectedStudentForPassword.auth_user_id,
                            newPassword: newPassword
                          }
                        });
                        const error = fnError || (data?.error ? new Error(data.error) : null);

                        if (error) {
                          console.error('Password update error:', error);
                          if (error.message?.includes('weak') || error.message?.includes('short') || error.message?.includes('non-2xx')) {
                            throw new Error(t('passwordRequirement'));
                          }
                          throw error;
                        }

                        toast({
                          title: language === 'Ar' ? 'تم التغيير' : 'Changed',
                          description: language === 'Ar' ? 'تم تغيير كلمة المرور بنجاح وسيُطلب من الطالب تغييرها عند الدخول القادم' : 'Password changed successfully. Student will be asked to change it on next login.'
                        });
                        fetchStudents();
                        setSelectedStudentForPassword(null);
                        setNewPassword('');
                      } catch (err: any) {
                        toast({
                          title: t('error'),
                          description: err.message,
                          variant: 'destructive'
                        });
                      } finally {
                        setLoading(false);
                      }
                    }}
                  >
                    <CheckCircle2 className="w-6 h-6 me-2" />
                    {t('save')}
                  </Button>

                  <Button
                    variant="ghost"
                    className="w-full h-12 rounded-2xl hover:bg-white/5 text-muted-foreground hover:text-foreground transition-all font-medium"
                    onClick={() => {
                      setSelectedStudentForPassword(null);
                      setNewPassword('');
                    }}
                  >
                    {language === 'Ar' ? 'إلغاء' : 'Cancel'}
                  </Button>
                </div>
              </div>


            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Archived Students Modal */}
      <Dialog open={archivedModalOpen} onOpenChange={setArchivedModalOpen}>
        <DialogContent className="max-w-[95vw] w-full lg:max-w-5xl h-[85vh] flex flex-col p-4 md:p-6 bg-[#0f1218]/95 backdrop-blur-xl border border-white/10 shadow-2xl rounded-[2rem]">
          <DialogHeader className="shrink-0 mb-4">
            <DialogTitle className="text-2xl md:text-3xl font-bold font-ibm flex items-center gap-3">
              <div className="p-2 md:p-3 bg-orange-500/20 rounded-xl">
                <Archive className="w-6 h-6 md:w-8 md:h-8 text-orange-400" />
              </div>
              {language === 'Ar' ? 'طلاب الأرشيف' : 'Archived Students'}
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto pr-1 space-y-4">
            {filteredArchivedStudents.length === 0 ? (
              <div className="text-center py-20 text-muted-foreground bg-white/5 rounded-3xl border border-dashed border-white/10">
                <p className="text-xl">{language === 'Ar' ? 'لا يوجد طلاب مؤرشفين حالياً' : 'No archived students found'}</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Mobile Card View for Popup */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden">
                  {filteredArchivedStudents.map((student: any) => (
                    <motion.div
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      key={student.id}
                      className="p-4 bg-white/5 border border-white/10 rounded-2xl space-y-4"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-bold text-foreground text-lg">{student.first_name} {student.last_name}</div>
                          <div className="text-xs text-muted-foreground font-mono">@{student.username}</div>
                        </div>
                        <span className="bg-primary/10 text-primary text-[10px] font-bold px-2 py-1 rounded-full border border-primary/20">
                          {student.birth_year ? new Date().getFullYear() - student.birth_year : '-'} {language === 'Ar' ? 'سنة' : 'yrs'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 py-2 border-y border-white/5">
                        <span className="text-xs text-muted-foreground">{t('classLabel')}:</span>
                        <span className="bg-orange-500/10 text-orange-400 text-xs font-bold px-2 py-0.5 rounded-lg border border-orange-500/20">
                          {student.class_name || '-'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="flex-1 h-9 rounded-xl hover:text-green-500 hover:bg-green-500/10 gap-2 border border-white/5"
                          onClick={() => activateStudent(student)}
                        >
                          <UserCheck className="w-4 h-4" />
                          <span className="text-xs">{language === 'Ar' ? 'تفعيل' : 'Activate'}</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="flex-1 h-9 rounded-xl hover:text-cyan-500 hover:bg-cyan-500/10 gap-2 border border-white/5"
                          onClick={() => {
                            setSelectedStudentForDetails(student);
                            setDetailsModalOpen(true);
                          }}
                        >
                          <Eye className="w-4 h-4" />
                          <span className="text-xs">{language === 'Ar' ? 'عرض' : 'View'}</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="flex-1 h-9 rounded-xl hover:text-blue-500 hover:bg-blue-500/10 gap-2 border border-white/5"
                          onClick={() => {
                            setArchivedModalOpen(false);
                            openEditModal(student);
                          }}
                        >
                          <Pencil className="w-4 h-4" />
                          <span className="text-xs">{language === 'Ar' ? 'تعديل' : 'Edit'}</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-10 h-9 rounded-xl hover:text-red-500 hover:bg-red-500/10 border border-white/5"
                          onClick={() => deleteStudent(student)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Desktop view table (hidden on mobile) */}
                <div className="hidden md:block rounded-3xl border border-white/10 overflow-hidden bg-white/5 backdrop-blur-sm">
                  <div className="overflow-x-auto">
                    <Table className="min-w-full">
                      <TableHeader className="bg-white/5">
                        <TableRow className="hover:bg-transparent border-white/10">
                          <TableHead className="text-start px-4 py-4 font-bold text-foreground/70">{language === 'Ar' ? 'الطالب' : 'Student'}</TableHead>
                          <TableHead className="text-start px-4 py-4 font-bold text-foreground/70">{t('username')}</TableHead>
                          <TableHead className="text-center px-4 py-4 font-bold text-foreground/70">{t('age')}</TableHead>
                          <TableHead className="text-start px-4 py-4 font-bold text-foreground/70">{t('classLabel')}</TableHead>
                          <TableHead className="text-start px-4 py-4 font-bold text-foreground/70">{t('parentName')}</TableHead>
                          <TableHead className="text-center px-4 py-4 font-bold text-foreground/70">{t('actions')}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredArchivedStudents.map((student: any) => (
                          <TableRow key={student.id} className="border-white/10 transition-colors group">
                            <TableCell className="px-4 py-4">
                              <div className="font-semibold text-foreground group-hover:text-primary transition-colors">
                                {student.first_name} {student.last_name}
                              </div>
                            </TableCell>
                            <TableCell className="px-4 py-4 text-muted-foreground font-mono text-sm">{student.username}</TableCell>
                            <TableCell className="px-4 py-4 text-center">
                              <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/5 text-sm font-bold text-primary border border-white/10">
                                {student.birth_year ? new Date().getFullYear() - student.birth_year : '-'}
                              </span>
                            </TableCell>
                            <TableCell className="px-4 py-4">
                              {student.class_name ? (
                                <span className="bg-primary/10 text-primary text-xs font-bold px-3 py-1.5 rounded-full border border-primary/20 max-w-[150px] inline-block truncate">
                                  {student.class_name}
                                </span>
                              ) : '-'}
                            </TableCell>
                            <TableCell className="px-4 py-4 text-muted-foreground">{student.parents?.first_name || '-'}</TableCell>
                            <TableCell className="px-4 py-4">
                              <div className="flex justify-center items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="w-9 h-9 rounded-xl hover:text-green-500 hover:bg-green-500/10"
                                  onClick={() => activateStudent(student)}
                                  title={language === 'Ar' ? 'تفعيل' : 'Activate'}
                                >
                                  <UserCheck className="w-5 h-5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="w-9 h-9 rounded-xl hover:text-cyan-500 hover:bg-cyan-500/10"
                                  onClick={() => {
                                    setSelectedStudentForDetails(student);
                                    setDetailsModalOpen(true);
                                  }}
                                >
                                  <Eye className="w-5 h-5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="w-9 h-9 rounded-xl hover:text-blue-500 hover:bg-blue-500/10"
                                  onClick={() => {
                                    setArchivedModalOpen(false);
                                    openEditModal(student);
                                  }}
                                >
                                  <Pencil className="w-5 h-5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="w-9 h-9 rounded-xl hover:text-red-500 hover:bg-red-500/10"
                                  onClick={() => deleteStudent(student)}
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
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StudentsMgmt;
