import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Settings, ArrowLeft, ArrowRight, User, Check, X, Key, BookOpen, Eye, EyeOff, Loader2, UserCircle, Phone, Calendar, Hash, School, Mail, GraduationCap, Users, ChevronDown, ChevronUp } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import { useAuth, User as UserType } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { hashPassword } from '@/lib/hash';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

interface SettingsComponentProps {
    user: UserType;
    onBack: () => void;
}

interface EditState {
    name: boolean;
    username: boolean;
    password: boolean;
    classes: boolean;
}

interface Student {
    id: string;
    first_name: string;
    last_name: string;
    username: string;
    birth_year: number;
    class_name: string;
    student_number: number;
    auth_user_id?: string;
}

const SettingsComponent: React.FC<SettingsComponentProps> = ({ user: initialUser, onBack }) => {
    const { t, language } = useLanguage();
    const { updatePasswordChangedStatus, activeUserType, user } = useAuth();
    const { toast } = useToast();
    const BackArrow = language === 'Ar' ? ArrowRight : ArrowLeft;

    const [editMode, setEditMode] = useState<EditState>({
        name: false,
        username: false,
        password: false,
        classes: false
    });

    const [formData, setFormData] = useState({
        name: '',
        username: '',
        newPassword: '',
        confirmPassword: '',
        classes: [] as string[]
    });

    const [showPasswords, setShowPasswords] = useState({
        new: false,
        confirm: false
    });

    const [allClasses, setAllClasses] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [activeDialog, setActiveDialog] = useState<keyof EditState | null>(null);

    // حالة خاصة بولي الأمر
    const [parentData, setParentData] = useState<any>(null);
    const [students, setStudents] = useState<Student[]>([]);
    const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
    const [selectedStudentPassword, setSelectedStudentPassword] = useState({
        newPassword: '',
        confirmPassword: ''
    });
    const [showStudentPasswords, setShowStudentPasswords] = useState({
        new: false,
        confirm: false
    });
    const [showStudentsList, setShowStudentsList] = useState(false);

    // جلب بيانات المعلم والحلقات المتاحة
    useEffect(() => {
        const fetchData = async () => {
            try {
                if (user.type === 'teacher') {
                    // جلب بيانات المعلم الكاملة
                    const { data: teacher, error: teacherError } = await supabase
                        .from('teachers')
                        .select('*')
                        .eq('id', user.id)
                        .single();

                    if (teacherError) throw teacherError;

                    // جلب الحلقات المتاحة
                    const { data: classesData, error: classesError } = await supabase
                        .from('classes')
                        .select('id, class_name, teacher_id')
                        .order('created_at', { ascending: true });

                    if (classesError) throw classesError;

                    // استخراج الحلقات المرتبطة بهذا المعلم من جدول الحلقات
                    const assignedClassesFromTable = classesData
                        ?.filter(c => c.teacher_id === user.id)
                        .map(c => c.class_name)
                        .filter(Boolean) as string[];

                    // دمج مع المصفوفة الموجودة في سجل المعلم لضمان عدم فقدان بيانات
                    const mergedClasses = Array.from(new Set([
                        ...(teacher.classes || []),
                        ...assignedClassesFromTable
                    ]));

                    // تعيين بيانات النموذج
                    setFormData(prev => ({
                        ...prev,
                        name: teacher.name || '',
                        username: teacher.username || '',
                        classes: mergedClasses
                    }));

                    setAllClasses(classesData?.map(c => c.class_name).filter(Boolean) as string[] || []);
                }
                else if (user.type === 'student') {
                    // جلب بيانات الطالب
                    const { data: student, error: studentError } = await supabase
                        .from('students')
                        .select('*')
                        .eq('id', user.id)
                        .single();

                    if (studentError) throw studentError;

                    setFormData(prev => ({
                        ...prev,
                        name: `${student.first_name} ${student.last_name}`,
                        username: student.username || ''
                    }));
                }
                else if (user.type === 'parent') {
                    // جلب بيانات ولي الأمر
                    const { data: parent, error: parentError } = await supabase
                        .from('parents')
                        .select('*')
                        .eq('id', user.id)
                        .single();

                    if (parentError) throw parentError;

                    setParentData(parent);
                    setFormData(prev => ({
                        ...prev,
                        name: parent.first_name || '',
                        username: parent.username || ''
                    }));

                    // جلب أبناء ولي الأمر
                    const { data: studentsData, error: studentsError } = await supabase
                        .from('students')
                        .select('*')
                        .eq('parent_id', user.id);

                    if (studentsError) throw studentsError;

                    if (studentsData && studentsData.length > 0) {
                        setStudents(studentsData);
                        setSelectedStudent(studentsData[0]); // اختيار الابن الأول افتراضياً
                    }
                }

            } catch (err) {
                console.error('Error fetching data:', err);
            }
        };

        fetchData();
    }, [user]);

    const openDialog = (field: keyof EditState) => {
        // للطلاب وأولياء الأمور، فقط كلمة المرور يمكن تعديلها
        if ((user.type === 'student' || user.type === 'parent') && field !== 'password') {
            return;
        }

        setActiveDialog(field);
        setMessage(null);

        // تعيين البيانات الحالية عند فتح الديالوج
        if (field === 'name') {
            setFormData(prev => ({ ...prev, name: user.name || '' }));
        } else if (field === 'username') {
            setFormData(prev => ({ ...prev, username: user.username || '' }));
        } else if (field === 'password') {
            setFormData(prev => ({
                ...prev,
                newPassword: '',
                confirmPassword: ''
            }));
            setShowPasswords({ new: false, confirm: false });
        }
    };

    const closeDialog = () => {
        setActiveDialog(null);
        setMessage(null);
    };

    const handleUpdateName = async () => {
        const name = formData.name.trim();

        if (!name) {
            setMessage({
                type: 'error',
                text: t('validNameError')
            });
            return;
        }

        setIsLoading(true);
        try {
            const { data, error } = await supabase
                .from('teachers')
                .update({ name })
                .eq('id', user.id)
                .select()
                .single();

            if (error) {
                console.error('Update name error:', error);
                throw error;
            }

            // تحديث بيانات المستخدم محلياً
            user.name = name;

            setMessage({
                type: 'success',
                text: t('nameUpdatedSuccessfully')
            });

            setTimeout(() => {
                closeDialog();
                setMessage(null);
            }, 2000);
        } catch (error: any) {
            console.error('Error updating name:', error);
            setMessage({
                type: 'error',
                text: language === 'Ar'
                    ? `حدث خطأ: ${error?.message || 'خطأ غير معروف'}`
                    : `Error: ${error?.message || 'Unknown error'}`
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleUpdateUsername = async () => {
        const username = formData.username.trim().toUpperCase();
        const oldUsername = user.username;

        if (!username) {
            setMessage({
                type: 'error',
                text: t('validUsernameError')
            });
            return;
        }

        if (username === oldUsername) {
            setMessage({
                type: 'error',
                text: t('usernameSameAsCurrent')
            });
            return;
        }

        setIsLoading(true);
        try {
            // التحقق من أن اسم المستخدم غير مستخدم بالفعل
            const { data: existingUser, error: checkError } = await supabase
                .from('teachers')
                .select('id')
                .eq('username', username)
                .neq('id', user.id)
                .maybeSingle();

            if (checkError) {
                console.error('Check username error:', checkError);
                throw checkError;
            }

            if (existingUser) {
                setMessage({
                    type: 'error',
                    text: t('usernameTaken')
                });
                setIsLoading(false);
                return;
            }

            // بدء معاملة لتحديث اسم المستخدم في جميع الجداول المرتبطة
            const { data: teacherData, error: teacherError } = await supabase
                .from('teachers')
                .update({ username })
                .eq('id', user.id)
                .select()
                .single();

            if (teacherError) {
                console.error('Update username error:', teacherError);
                throw teacherError;
            }

            // تحديث اسم المعلم في جدول التقارير (reports)
            const { error: reportsError } = await supabase
                .from('reports')
                .update({ teacher_name: username })
                .eq('teacher_name', oldUsername);

            if (reportsError) {
                console.error('Update reports error:', reportsError);

                // إذا فشل تحديث التقارير، نرجع التحديث في جدول المعلمين
                await supabase
                    .from('teachers')
                    .update({ username: oldUsername })
                    .eq('id', user.id);

                throw new Error(t('failedUpdateReports'));
            }

            // تحديث بيانات المستخدم محلياً
            user.username = username;

            setMessage({
                type: 'success',
                text: t('usernameUpdatedSuccessfully')
            });

            setTimeout(() => {
                closeDialog();
                setMessage(null);
            }, 2000);
        } catch (error: any) {
            console.error('Error updating username:', error);
            setMessage({
                type: 'error',
                text: language === 'Ar'
                    ? `حدث خطأ: ${error?.message || 'خطأ غير معروف'}`
                    : `Error: ${error?.message || 'Unknown error'}`
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleUpdatePassword = async (forStudent: boolean = false, studentId?: string) => {
        const passwordData = forStudent ? selectedStudentPassword : formData;

        if (!passwordData.newPassword || !passwordData.confirmPassword) {
            setMessage({
                type: 'error',
                text: t('fillAllFields')
            });
            return;
        }

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            setMessage({
                type: 'error',
                text: t('passwordsDoNotMatch')
            });
            return;
        }

        if (passwordData.newPassword.length < 6) {
            setMessage({
                type: 'error',
                text: t('authRequirement')
            });
            return;
        }

        setIsLoading(true);
        try {
            // تشفير كلمة المرور الجديدة
            const hashedNewPassword = await hashPassword(passwordData.newPassword);

            if (forStudent && studentId) {
                // تحديث كلمة مرور الطالب عبر Edge Function لضمان التزامن مع Auth
                const { data, error: fnError } = await supabase.functions.invoke('manage-user', {
                    body: {
                        action: 'update_password',
                        userType: 'student',
                        authUserId: selectedStudent?.auth_user_id || (students.find(s => s.id === studentId)?.auth_user_id),
                        newPassword: passwordData.newPassword
                    }
                });
                const error = fnError || (data?.error ? new Error(data.error) : null);

                if (error) {
                    console.error('Update student password error:', error);
                    throw error;
                }

                setMessage({
                    type: 'success',
                    text: language === 'Ar'
                        ? `${t('passwordUpdatedSuccessfully')}: ${selectedStudent?.first_name}`
                        : `${t('passwordUpdatedSuccessfully')} for student ${selectedStudent?.first_name}`
                });

                setSelectedStudentPassword({ newPassword: '', confirmPassword: '' });
            } else {
                // 1. تحديث في نظام Supabase Auth أولاً
                const { error: authError } = await supabase.auth.updateUser({
                    password: passwordData.newPassword
                });

                if (authError) {
                    console.error('Supabase Auth update error:', authError);
                    throw authError;
                }

                // 2. تحديث في الجدول الخاص بنوع المستخدم
                if (activeUserType) {
                    const table = activeUserType === 'teacher' ? 'teachers' : 
                                 activeUserType === 'student' ? 'students' : 'parents';
                    
                    const { error: dbError } = await supabase
                        .from(table)
                        .update({ 
                            password: hashedNewPassword,
                            password_changed: true 
                        })
                        .eq('id', user?.id);

                    if (dbError) {
                        console.error('Update password DB error:', dbError);
                        throw dbError;
                    }
                }

                setMessage({
                    type: 'success',
                    text: t('passwordUpdatedSuccessfully')
                });

                setFormData(prev => ({
                    ...prev,
                    newPassword: '',
                    confirmPassword: ''
                }));
            }

            setTimeout(() => {
                closeDialog();
                setMessage(null);
            }, 2000);
        } catch (error: any) {
            console.error('Error updating password:', error);
            setMessage({
                type: 'error',
                text: `${t('errorUpdatingPassword')}: ${error?.message || '...'}`
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleClassToggle = (className: string) => {
        setFormData(prev => {
            const currentClasses = prev.classes || [];
            if (currentClasses.includes(className)) {
                return {
                    ...prev,
                    classes: currentClasses.filter(c => c !== className)
                };
            } else {
                return {
                    ...prev,
                    classes: [...currentClasses, className]
                };
            }
        });
    };

    const handleUpdateClasses = async () => {
        setIsLoading(true);
        try {
            // 1. تحديث مصفوفة الحلقات في جدول المعلمين
            const { data, error } = await supabase
                .from('teachers')
                .update({ classes: formData.classes })
                .eq('id', user.id)
                .select()
                .single();

            if (error) {
                console.error('Update classes error:', error);
                throw error;
            }

            // 2. مزامنة مع جدول الحلقات (classes)
            // إزالة تعيين هذا المعلم من جميع الحلقات أولاً
            await supabase
                .from('classes')
                .update({ teacher_id: null })
                .eq('teacher_id', user.id);

            // تعيين المعلم للحلقات المختارة حديثاً
            if (formData.classes && formData.classes.length > 0) {
                await supabase
                    .from('classes')
                    .update({ teacher_id: user.id })
                    .in('class_name', formData.classes);
            }

            // تحديث بيانات المستخدم محلياً
            user.classes = formData.classes;

            setMessage({
                type: 'success',
                text: t('classesUpdatedSuccessfully')
            });

            setTimeout(() => {
                closeDialog();
                setMessage(null);
            }, 2000);
        } catch (error: any) {
            console.error('Error updating classes:', error);
            setMessage({
                type: 'error',
                text: `${t('errorTitleContent')}: ${error?.message || '...'}`
            });
        } finally {
            setIsLoading(false);
        }
    };

    // دالة لإنشاء بطاقة الإعدادات
    const renderSettingCard = (
        title: string,
        description: string,
        icon: React.ReactNode,
        value: string | string[],
        field: keyof EditState,
        isArray: boolean = false,
        isEditable: boolean = true
    ) => {
        return (
            <Card className="bg-gradient-to-br from-card to-card/50 backdrop-blur-sm border-border/30 shadow-lg hover:shadow-xl transition-all h-full">
                <CardContent className="p-6 h-full flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2 md:gap-3">
                            <div className="p-1.5 md:p-2 bg-primary/10 rounded-lg">
                                {icon}
                            </div>
                            <div>
                                <h3 className="font-bold text-base md:text-lg text-foreground leading-none mb-1">{title}</h3>
                                <p className="text-[10px] md:text-sm text-muted-foreground">{description}</p>
                            </div>
                        </div>
                        {isEditable && (
                            <Button onClick={() => openDialog(field)} variant="ghost" size="sm" className="h-8 text-xs shrink-0">
                                {t('edit')}
                            </Button>
                        )}
                    </div>

                    <div className="mt-auto p-3 md:p-4 bg-muted/30 rounded-lg flex-grow">
                        {isArray ? (
                            Array.isArray(value) && value.length > 0 ? (
                                <div className="flex flex-wrap gap-1.5 md:gap-2">
                                    {value.map((item, index) => (
                                        <div key={index} className="px-2 md:px-3 py-1 md:py-1.5 bg-primary/10 text-primary rounded-full text-[10px] md:text-sm font-medium">
                                            {item}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-xs md:text-sm text-muted-foreground">
                                    {t('noClassesFound')}
                                </p>
                            )
                        ) : (
                            <p className="text-base md:text-lg font-semibold text-foreground truncate">{value || '-'}</p>
                        )}
                    </div>
                </CardContent>
            </Card>
        );
    };

    // دالة لإنشاء بطاقة للقراءة فقط
    const renderReadOnlyCard = (
        title: string,
        description: string,
        icon: React.ReactNode,
        value: string | number | string[],
        isArray: boolean = false
    ) => {
        return (
            <Card className="bg-gradient-to-br from-card to-card/50 backdrop-blur-sm border-border/30 shadow-lg hover:shadow-xl transition-all h-full">
                <CardContent className="p-6 h-full flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-primary/10 rounded-lg">
                                {icon}
                            </div>
                            <div>
                                <h3 className="font-bold text-lg text-foreground">{title}</h3>
                                <p className="text-sm text-muted-foreground">{description}</p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-auto p-4 bg-muted/30 rounded-lg flex-grow">
                        {isArray ? (
                            Array.isArray(value) && value.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {value.map((item, index) => (
                                        <div key={index} className="px-3 py-1.5 bg-primary/10 text-primary rounded-full text-sm font-medium">
                                            {item}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-muted-foreground">
                                    {t('noDataToDisplay')}
                                </p>
                            )
                        ) : (
                            <p className="text-lg font-semibold text-foreground">
                                {value !== null && value !== undefined ? value : '-'}
                            </p>
                        )}
                    </div>
                </CardContent>
            </Card>
        );
    };

    const getUserTypeText = () => {
        switch (user.type) {
            case 'teacher': return t('teacherRole');
            case 'student': return t('studentRole');
            case 'parent': return t('parentRole');
            default: return t('userRole');
        }
    };

    if (user.type === 'teacher') {
        // إعدادات المعلم
        return (
            <div className="container mx-auto px-4 max-w-6xl py-6">
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4 }}
                >
                    <Button
                        onClick={onBack}
                        variant="outline"
                        className="mb-4 md:mb-6 flex items-center gap-2 hover:bg-accent hover:text-accent-foreground transition-all hover:scale-105 h-9 md:h-11 px-3 md:px-4 text-sm md:text-base"
                    >
                        <BackArrow className="w-4 h-4" />
                        {t('backToDashboard')}
                    </Button>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="mb-6 md:mb-8"
                >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-2xl md:text-4xl font-bold text-foreground mb-1 md:mb-2 flex items-center gap-2 md:gap-3">
                                <Settings className="w-6 h-6 md:w-10 md:h-10 text-primary" />
                                {t('settings')}
                            </h1>
                            <p className="text-muted-foreground text-sm md:text-lg">
                                {t('settingsDescription')}
                            </p>
                        </div>
                        <div className="inline-flex self-start md:self-center px-3 md:px-4 py-1.5 md:py-2 bg-primary/10 text-primary rounded-full font-medium text-xs md:text-sm">
                            {getUserTypeText()}
                        </div>
                    </div>
                </motion.div>

                {message && (
                    <div
                        className={`mb-6 p-4 rounded-lg border-l-4 ${message.type === 'success'
                            ? 'bg-green-50 border-green-500 text-green-800 dark:bg-green-900/20 dark:text-green-300'
                            : 'bg-red-50 border-red-500 text-red-800 dark:bg-red-900/20 dark:text-red-300'
                            } animate-in slide-in-from-top-2`}
                    >
                        <p className="font-medium">{message.text}</p>
                    </div>
                )}

                {/* بطاقات الإعدادات على شكل grid للمعلم */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Name Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2 }}
                    >
                        {renderSettingCard(
                            t('name'),
                            language === 'Ar' ? 'اسمك الكامل' : 'Your full name',
                            <User className="w-6 h-6 text-primary" />,
                            formData.name,
                            'name'
                        )}
                    </motion.div>

                    {/* Username Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2 }}
                    >
                        {renderSettingCard(
                            t('username'),
                            language === 'Ar' ? 'اسم تسجيل الدخول الخاص بك' : 'Your login username',
                            <UserCircle className="w-6 h-6 text-blue-500" />,
                            formData.username,
                            'username'
                        )}
                    </motion.div>

                    {/* Password Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2 }}
                    >
                        {renderSettingCard(
                            t('uPassword'),
                            language === 'Ar' ? 'تغيير كلمة المرور الخاصة بك' : 'Change your password',
                            <Key className="w-6 h-6 text-purple-500" />,
                            '••••••••',
                            'password'
                        )}
                    </motion.div>

                    {/* Classes Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2 }}
                    >
                        {renderSettingCard(
                            t('classes'),
                            language === 'Ar' ? 'إدارة حلقاتك الدراسية' : 'Manage your classes',
                            <BookOpen className="w-6 h-6 text-green-500" />,
                            formData.classes,
                            'classes',
                            true
                        )}
                    </motion.div>
                </div>

                {/* Name Dialog للمعلم */}
                <Dialog open={activeDialog === 'name'} onOpenChange={() => closeDialog()}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <User className="w-5 h-5 text-primary" />
                                {t('editStudentData')}
                            </DialogTitle>
                            <DialogDescription>
                                {t('editStudentData')}
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4 py-4">
                            <Input
                                type="text"
                                placeholder={t('fullNamePlaceholder')}
                                value={formData.name}
                                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                className="text-lg"
                                disabled={isLoading}
                            />

                            {message && (
                                <div className={`p-3 rounded-lg ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                                    <p className="text-sm">{message.text}</p>
                                </div>
                            )}

                            <div className="flex gap-2 pt-2">
                                <Button onClick={handleUpdateName} disabled={isLoading} className="flex-1">
                                    {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
                                    {language === 'Ar' ? 'حفظ' : 'Save'}
                                </Button>
                                <Button onClick={closeDialog} variant="outline" disabled={isLoading}>
                                    <X className="w-4 h-4 mr-2" />
                                    {language === 'Ar' ? 'إلغاء' : 'Cancel'}
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>

                {/* Username Dialog للمعلم */}
                <Dialog open={activeDialog === 'username'} onOpenChange={() => closeDialog()}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <UserCircle className="w-5 h-5 text-blue-500" />
                                {t('editTeacherData')}
                            </DialogTitle>
                            <DialogDescription>
                                {t('username')}
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4 py-4">
                            <Input
                                type="text"
                                placeholder={t('username')}
                                value={formData.username}
                                onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value.toUpperCase() }))}
                                className="text-lg"
                                disabled={isLoading}
                            />

                            <div className="text-sm text-amber-600 dark:text-amber-400 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                                {t('usernameUpdateNote')}
                            </div>

                            {message && (
                                <div className={`p-3 rounded-lg ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                                    <p className="text-sm">{message.text}</p>
                                </div>
                            )}

                            <div className="flex gap-2 pt-2">
                                <Button onClick={handleUpdateUsername} disabled={isLoading} className="flex-1">
                                    {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
                                    {language === 'Ar' ? 'حفظ' : 'Save'}
                                </Button>
                                <Button onClick={closeDialog} variant="outline" disabled={isLoading}>
                                    <X className="w-4 h-4 mr-2" />
                                    {language === 'Ar' ? 'إلغاء' : 'Cancel'}
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>

                {/* Password Dialog المشترك */}
                <Dialog open={activeDialog === 'password'} onOpenChange={() => closeDialog()}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <Key className="w-5 h-5 text-purple-500" />
                                {language === 'Ar' ? 'تغيير كلمة المرور' : 'Change Password'}
                            </DialogTitle>
                            <DialogDescription>
                                {language === 'Ar' ? 'قم بتعيين كلمة مرور جديدة' : 'Set a new password'}
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4 py-4">
                            <div className="space-y-3">
                                <div className="relative">
                                    <Input
                                        type={showPasswords.new ? "text" : "password"}
                                        className="w-full pl-10"
                                        placeholder={language === 'Ar' ? 'كلمة المرور الجديدة' : 'New password'}
                                        value={formData.newPassword}
                                        onChange={(e) => setFormData(prev => ({ ...prev, newPassword: e.target.value }))}
                                        disabled={isLoading}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPasswords(prev => ({ ...prev, new: !prev.new }))}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                    >
                                        {showPasswords.new ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                                <div className="relative">
                                    <Input
                                        type={showPasswords.confirm ? "text" : "password"}
                                        className="w-full pl-10"
                                        placeholder={language === 'Ar' ? 'تأكيد كلمة المرور' : 'Confirm password'}
                                        value={formData.confirmPassword}
                                        onChange={(e) => setFormData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                                        disabled={isLoading}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPasswords(prev => ({ ...prev, confirm: !prev.confirm }))}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                    >
                                        {showPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>

                            <div className="text-sm text-muted-foreground">
                                {language === 'Ar'
                                    ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل'
                                    : 'Password must be at least 6 characters'
                                }
                            </div>

                            {message && (
                                <div className={`p-3 rounded-lg ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                                    <p className="text-sm">{message.text}</p>
                                </div>
                            )}

                            <div className="flex gap-2 pt-2">
                                <Button onClick={() => handleUpdatePassword(false)} disabled={isLoading} className="flex-1">
                                    {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
                                    {language === 'Ar' ? 'حفظ' : 'Save'}
                                </Button>
                                <Button onClick={closeDialog} variant="outline" disabled={isLoading}>
                                    <X className="w-4 h-4 mr-2" />
                                    {language === 'Ar' ? 'إلغاء' : 'Cancel'}
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>

                {/* Classes Dialog للمعلم */}
                <Dialog open={activeDialog === 'classes'} onOpenChange={() => closeDialog()}>
                    <DialogContent className="sm:max-w-2xl">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <BookOpen className="w-5 h-5 text-green-500" />
                                {language === 'Ar' ? 'تعديل الحلقات' : 'Edit Classes'}
                            </DialogTitle>
                            <DialogDescription>
                                {language === 'Ar' ? 'اختر الحلقات الدراسية الخاصة بك' : 'Select your classes'}
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4 py-4">
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 p-4 border border-border rounded-lg max-h-80 overflow-y-auto">
                                {allClasses.length > 0 ? (
                                    allClasses.map((className, idx) => (
                                        <div key={idx} className="flex items-center gap-2">
                                            <input
                                                type="checkbox"
                                                id={`class-${idx}`}
                                                checked={formData.classes.includes(className)}
                                                onChange={() => handleClassToggle(className)}
                                                className="rounded border-border text-primary focus:ring-primary"
                                                disabled={isLoading}
                                            />
                                            <label
                                                htmlFor={`class-${idx}`}
                                                className="text-sm cursor-pointer text-foreground"
                                            >
                                                {className}
                                            </label>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-muted-foreground col-span-full text-center">
                                        {language === 'Ar' ? 'لا توجد حلقات متاحة' : 'No classes available'}
                                    </p>
                                )}
                            </div>

                            {formData.classes.length > 0 && (
                                <div className="text-sm text-muted-foreground p-3 bg-muted/30 rounded-lg">
                                    {language === 'Ar' ? 'الحلقات المحددة: ' : 'Selected classes: '}
                                    {formData.classes.join(', ')}
                                </div>
                            )}

                            {message && (
                                <div className={`p-3 rounded-lg ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                                    <p className="text-sm">{message.text}</p>
                                </div>
                            )}

                            <div className="flex gap-2 pt-2">
                                <Button onClick={handleUpdateClasses} disabled={isLoading} className="flex-1">
                                    {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
                                    {language === 'Ar' ? 'حفظ' : 'Save'}
                                </Button>
                                <Button onClick={closeDialog} variant="outline" disabled={isLoading}>
                                    <X className="w-4 h-4 mr-2" />
                                    {language === 'Ar' ? 'إلغاء' : 'Cancel'}
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
            </div>
        );
    } else if (user.type === 'student') {
        // إعدادات الطالب
        const [studentData, setStudentData] = useState<any>(null);

        useEffect(() => {
            const fetchStudentData = async () => {
                try {
                    const { data: student, error } = await supabase
                        .from('students')
                        .select('*')
                        .eq('id', user.id)
                        .single();

                    if (error) throw error;

                    setStudentData({
                        name: `${student.first_name} ${student.last_name}`,
                        username: student.username,
                        birth_year: student.birth_year,
                        class_name: student.class_name,
                        student_number: student.student_number
                    });
                } catch (err) {
                    console.error('Error fetching student data:', err);
                }
            };

            fetchStudentData();
        }, [user]);

        return (
            <div className="container mx-auto px-4 max-w-6xl py-6">
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4 }}
                >
                    <Button
                        onClick={onBack}
                        variant="outline"
                        className="mb-6 flex items-center gap-2 hover:bg-accent hover:text-accent-foreground transition-all hover:scale-105"
                    >
                        <BackArrow className="w-4 h-4" />
                        {t('backToDashboard')}
                    </Button>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="mb-8"
                >
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h1 className="text-4xl font-bold text-foreground mb-2 flex items-center gap-3">
                                <Settings className="w-10 h-10 text-primary" />
                                {t('settings')}
                            </h1>
                            <p className="text-muted-foreground text-lg">
                                {t('viewYourAccountInfo')}
                            </p>
                        </div>
                        <div className="px-4 py-2 bg-primary/10 text-primary rounded-full font-medium">
                            {getUserTypeText()}
                        </div>
                    </div>
                </motion.div>

                {message && (
                    <div
                        className={`mb-6 p-4 rounded-lg border-l-4 ${message.type === 'success'
                            ? 'bg-green-50 border-green-500 text-green-800 dark:bg-green-900/20 dark:text-green-300'
                            : 'bg-red-50 border-red-500 text-red-800 dark:bg-red-900/20 dark:text-red-300'
                            } animate-in slide-in-from-top-2`}
                    >
                        <p className="font-medium">{message.text}</p>
                    </div>
                )}

                {/* بطاقات الإعدادات للطالب */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {studentData && (
                        <>
                            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                                {renderReadOnlyCard(
                                    t('fullNameLabel'),
                                    t('yourFullName'),
                                    <User className="w-6 h-6 text-primary" />,
                                    studentData.name
                                )}
                            </motion.div>

                            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                                {renderReadOnlyCard(
                                    t('username'),
                                    t('loginUsername'),
                                    <UserCircle className="w-6 h-6 text-blue-500" />,
                                    studentData.username
                                )}
                            </motion.div>

                            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                                {renderReadOnlyCard(
                                    t('ageLabel'),
                                    t('yourAge'),
                                    <Calendar className="w-6 h-6 text-amber-500" />,
                                    studentData.birth_year ? new Date().getFullYear() - studentData.birth_year : '-'
                                )}
                            </motion.div>

                            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                                {renderReadOnlyCard(
                                    t('classLabel'),
                                    t('yourClassDesc'),
                                    <School className="w-6 h-6 text-green-500" />,
                                    studentData.class_name
                                )}
                            </motion.div>

                            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                                {renderReadOnlyCard(
                                    t('studentNumberLabel'),
                                    t('yourID'),
                                    <Hash className="w-6 h-6 text-red-500" />,
                                    studentData.student_number
                                )}
                            </motion.div>
                        </>
                    )}

                    {/* بطاقة كلمة المرور للطالب */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2 }}
                        className="h-full"
                    >
                        <Card className="bg-gradient-to-br from-card to-card/50 backdrop-blur-sm border-border/30 shadow-lg hover:shadow-xl transition-all h-full">
                            <CardContent className="p-6 h-full flex flex-col">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-purple-500/10 rounded-lg">
                                            <Key className="w-6 h-6 text-purple-500" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-lg text-foreground">
                                                {t('uPassword')}
                                            </h3>
                                            <p className="text-sm text-muted-foreground">
                                                {t('changeYourPassword')}
                                            </p>
                                        </div>
                                    </div>
                                    <Button onClick={() => openDialog('password')} variant="ghost" size="sm">
                                        {t('edit')}
                                    </Button>
                                </div>

                                <div className="mt-auto p-4 bg-muted/30 rounded-lg flex-grow">
                                    <p className="text-lg font-semibold text-foreground">••••••••</p>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                </div>

                {/* Password Dialog للطالب */}
                <Dialog open={activeDialog === 'password'} onOpenChange={() => closeDialog()}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <Key className="w-5 h-5 text-purple-500" />
                                {t('changePasswordLabel')}
                            </DialogTitle>
                            <DialogDescription>
                                {t('setNewPassword')}
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4 py-4">
                            <div className="space-y-3">
                                <div className="relative">
                                    <Input
                                        type={showPasswords.new ? "text" : "password"}
                                        className="w-full pl-10"
                                        placeholder={t('newPasswordLabel')}
                                        value={formData.newPassword}
                                        onChange={(e) => setFormData(prev => ({ ...prev, newPassword: e.target.value }))}
                                        disabled={isLoading}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPasswords(prev => ({ ...prev, new: !prev.new }))}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                    >
                                        {showPasswords.new ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                                <div className="relative">
                                    <Input
                                        type={showPasswords.confirm ? "text" : "password"}
                                        className="w-full pl-10"
                                        placeholder={t('confirmPasswordLabel')}
                                        value={formData.confirmPassword}
                                        onChange={(e) => setFormData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                                        disabled={isLoading}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPasswords(prev => ({ ...prev, confirm: !prev.confirm }))}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                    >
                                        {showPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>

                            <div className="text-sm text-muted-foreground">
                                {t('authRequirement')}
                            </div>

                            {message && (
                                <div className={`p-3 rounded-lg ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                                    <p className="text-sm">{message.text}</p>
                                </div>
                            )}

                            <div className="flex gap-2 pt-2">
                                <Button onClick={() => handleUpdatePassword(false)} disabled={isLoading} className="flex-1">
                                    {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
                                    {t('save')}
                                </Button>
                                <Button onClick={closeDialog} variant="outline" disabled={isLoading}>
                                    <X className="w-4 h-4 mr-2" />
                                    {t('cancel')}
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
            </div>
        );
    } else if (user.type === 'parent') {
        // إعدادات ولي الأمر
        return (
            <div className="container mx-auto px-4 max-w-6xl py-6">
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4 }}
                >
                    <Button
                        onClick={onBack}
                        variant="outline"
                        className="mb-6 flex items-center gap-2 hover:bg-accent hover:text-accent-foreground transition-all hover:scale-105"
                    >
                        <BackArrow className="w-4 h-4" />
                        {t('backToDashboard')}
                    </Button>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="mb-8"
                >
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h1 className="text-4xl font-bold text-foreground mb-2 flex items-center gap-3">
                                <Settings className="w-10 h-10 text-primary" />
                                {t('settings')}
                            </h1>
                            <p className="text-muted-foreground text-lg">
                                {t('manageYourAccountAndChildren')}
                            </p>
                        </div>
                        <div className="px-4 py-2 bg-primary/10 text-primary rounded-full font-medium">
                            {getUserTypeText()}
                        </div>
                    </div>
                </motion.div>

                {message && (
                    <div
                        className={`mb-6 p-4 rounded-lg border-l-4 ${message.type === 'success'
                            ? 'bg-green-50 border-green-500 text-green-800 dark:bg-green-900/20 dark:text-green-300'
                            : 'bg-red-50 border-red-500 text-red-800 dark:bg-red-900/20 dark:text-red-300'
                            } animate-in slide-in-from-top-2`}
                    >
                        <p className="font-medium">{message.text}</p>
                    </div>
                )}

                {/* قسم اختيار الابن */}
                {students.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2 }}
                    >
                        <Card className="mb-6 bg-gradient-to-br from-card to-card/50 backdrop-blur-sm border-border/30 shadow-lg">
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-blue-500/10 rounded-lg">
                                            <Users className="w-6 h-6 text-blue-500" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-lg text-foreground">
                                                {t('selectChild')}
                                            </h3>
                                            <p className="text-sm text-muted-foreground">
                                                {t('selectChildDesc')}
                                            </p>
                                        </div>
                                    </div>
                                    <Button
                                        onClick={() => setShowStudentsList(!showStudentsList)}
                                        variant="ghost"
                                        size="sm"
                                    >
                                        {showStudentsList ? (
                                            <>
                                                <ChevronUp className="w-4 h-4 mr-2" />
                                                {t('hide')}
                                            </>
                                        ) : (
                                            <>
                                                <ChevronDown className="w-4 h-4 mr-2" />
                                                {t('show')}
                                            </>
                                        )}
                                    </Button>
                                </div>

                                {showStudentsList && (
                                    <div className="space-y-4">
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                            {students.map((student) => (
                                                <Button
                                                    key={student.id}
                                                    variant={selectedStudent?.id === student.id ? "default" : "outline"}
                                                    className="justify-start h-auto py-3 px-4"
                                                    onClick={() => setSelectedStudent(student)}
                                                >
                                                    <div className="text-left">
                                                        <p className="font-medium">{student.first_name} {student.last_name}</p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {t('classLabel')}: {student.class_name}
                                                        </p>
                                                    </div>
                                                </Button>
                                            ))}
                                        </div>

                                        <div className="text-sm text-muted-foreground mt-2">
                                            {t('numberOfChildren')} {students.length}
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </motion.div>
                )}

                {/* بطاقات بيانات ولي الأمر */}
                <div className="mb-8">
                    <motion.h2
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.2 }}
                        className="text-2xl font-bold text-foreground mb-4 flex items-center gap-2"
                    >
                        <User className="w-6 h-6 text-primary" />
                        {t('parentInformation')}
                    </motion.h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                        {parentData && (
                            <>
                                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                                    {renderReadOnlyCard(
                                        t('name'),
                                        t('yourFullName'),
                                        <User className="w-6 h-6 text-primary" />,
                                        parentData.first_name
                                    )}
                                </motion.div>

                                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                                    {renderReadOnlyCard(
                                        t('username'),
                                        t('loginUsername'),
                                        <UserCircle className="w-6 h-6 text-blue-500" />,
                                        parentData.username
                                    )}
                                </motion.div>

                                {/* بطاقة كلمة المرور الخاصة بولي الأمر */}
                                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                                    <Card className="bg-gradient-to-br from-card to-card/50 backdrop-blur-sm border-border/30 shadow-lg hover:shadow-xl transition-all h-full">
                                        <CardContent className="p-6 h-full flex flex-col">
                                            <div className="flex items-center justify-between mb-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="p-2 bg-purple-500/10 rounded-lg">
                                                        <Key className="w-6 h-6 text-purple-500" />
                                                    </div>
                                                    <div>
                                                        <h3 className="font-bold text-lg text-foreground">
                                                            {t('uPassword')}
                                                        </h3>
                                                        <p className="text-sm text-muted-foreground">
                                                            {t('changeYourPassword')}
                                                        </p>
                                                    </div>
                                                </div>
                                                <Button onClick={() => openDialog('password')} variant="ghost" size="sm">
                                                    {t('edit')}
                                                </Button>
                                            </div>

                                            <div className="mt-auto p-4 bg-muted/30 rounded-lg flex-grow">
                                                <p className="text-lg font-semibold text-foreground">••••••••</p>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </motion.div>
                            </>
                        )}
                    </div>
                </div>

                {/* بطاقات بيانات الابن المختار */}
                {selectedStudent && (
                    <div>
                        <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center gap-2">
                            <GraduationCap className="w-6 h-6 text-green-500" />
                            {language === 'Ar' ? 'بيانات الابن المختار' : 'Selected Child Information'}
                            <span className="text-lg text-muted-foreground ml-2">
                                ({selectedStudent.first_name} {selectedStudent.last_name})
                            </span>
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {renderReadOnlyCard(
                                language === 'Ar' ? 'الاسم الكامل' : 'Full Name',
                                language === 'Ar' ? 'اسم الابن الكامل' : "Child's full name",
                                <User className="w-6 h-6 text-primary" />,
                                `${selectedStudent.first_name} ${selectedStudent.last_name}`
                            )}

                            {renderReadOnlyCard(
                                language === 'Ar' ? 'اسم المستخدم' : 'Username',
                                language === 'Ar' ? 'اسم تسجيل الدخول' : "Child's login username",
                                <UserCircle className="w-6 h-6 text-blue-500" />,
                                selectedStudent.username
                            )}

                            {renderReadOnlyCard(
                                language === 'Ar' ? 'العمر' : 'Age',
                                language === 'Ar' ? 'عمر الابن' : "Child's age",
                                <Calendar className="w-6 h-6 text-amber-500" />,
                                selectedStudent.birth_year ? new Date().getFullYear() - selectedStudent.birth_year : '-'
                            )}

                            {renderReadOnlyCard(
                                language === 'Ar' ? 'الصف' : 'Class',
                                language === 'Ar' ? 'الصف الدراسي' : "Child's class",
                                <School className="w-6 h-6 text-green-500" />,
                                selectedStudent.class_name
                            )}

                            {renderReadOnlyCard(
                                language === 'Ar' ? 'رقم الطالب' : 'Student Number',
                                language === 'Ar' ? 'الرقم التعريفي' : "Child's student number",
                                <Hash className="w-6 h-6 text-red-500" />,
                                selectedStudent.student_number
                            )}

                            {/* بطاقة كلمة مرور الابن */}
                            <Card className="bg-gradient-to-br from-card to-card/50 backdrop-blur-sm border-border/30 shadow-lg hover:shadow-xl transition-all h-full">
                                <CardContent className="p-6 h-full flex flex-col">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 bg-purple-500/10 rounded-lg">
                                                <Key className="w-6 h-6 text-purple-500" />
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-lg text-foreground">
                                                    {language === 'Ar' ? 'كلمة مرور الابن' : "Child's Password"}
                                                </h3>
                                                <p className="text-sm text-muted-foreground">
                                                    {language === 'Ar' ? 'تغيير كلمة مرور الابن' : "Change child's password"}
                                                </p>
                                            </div>
                                        </div>
                                        <Button
                                            onClick={() => setActiveDialog('password')}
                                            variant="ghost"
                                            size="sm"
                                        >
                                            {language === 'Ar' ? 'تعديل' : 'Edit'}
                                        </Button>
                                    </div>

                                    <div className="mt-auto p-4 bg-muted/30 rounded-lg flex-grow">
                                        <p className="text-lg font-semibold text-foreground">••••••••</p>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                )}

                {/* Password Dialog الخاص بولي الأمر */}
                <Dialog open={activeDialog === 'password'} onOpenChange={() => closeDialog()}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <Key className="w-5 h-5 text-purple-500" />
                                {language === 'Ar' ? 'تغيير كلمة المرور' : 'Change Password'}
                            </DialogTitle>
                            <DialogDescription>
                                {language === 'Ar' ? 'اختر لمن تريد تغيير كلمة المرور' : 'Choose whose password you want to change'}
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-6 py-4">
                            {/* قسم كلمة مرور ولي الأمر */}
                            <div className="space-y-3">
                                <h3 className="font-medium text-foreground flex items-center gap-2">
                                    <User className="w-4 h-4" />
                                    {language === 'Ar' ? 'كلمة مرور ولي الأمر' : 'Parent Password'}
                                </h3>

                                <div className="relative">
                                    <Input
                                        type={showPasswords.new ? "text" : "password"}
                                        className="w-full pl-10"
                                        placeholder={language === 'Ar' ? 'كلمة المرور الجديدة' : 'New password'}
                                        value={formData.newPassword}
                                        onChange={(e) => setFormData(prev => ({ ...prev, newPassword: e.target.value }))}
                                        disabled={isLoading}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPasswords(prev => ({ ...prev, new: !prev.new }))}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                    >
                                        {showPasswords.new ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                                <div className="relative">
                                    <Input
                                        type={showPasswords.confirm ? "text" : "password"}
                                        className="w-full pl-10"
                                        placeholder={language === 'Ar' ? 'تأكيد كلمة المرور' : 'Confirm password'}
                                        value={formData.confirmPassword}
                                        onChange={(e) => setFormData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                                        disabled={isLoading}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPasswords(prev => ({ ...prev, confirm: !prev.confirm }))}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                    >
                                        {showPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>

                                <Button
                                    onClick={() => handleUpdatePassword(false)}
                                    disabled={isLoading}
                                    variant="outline"
                                    className="w-full"
                                >
                                    {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
                                    {language === 'Ar' ? 'تغيير كلمة مروري' : 'Change My Password'}
                                </Button>
                            </div>

                            {/* قسم كلمة مرور الابن المختار */}
                            {selectedStudent && (
                                <div className="space-y-3 border-t pt-4">
                                    <h3 className="font-medium text-foreground flex items-center gap-2">
                                        <GraduationCap className="w-4 h-4 text-green-500" />
                                        {language === 'Ar' ? `كلمة مرور ${selectedStudent.first_name}` : `${selectedStudent.first_name}'s Password`}
                                    </h3>

                                    <div className="relative">
                                        <Input
                                            type={showStudentPasswords.new ? "text" : "password"}
                                            className="w-full pl-10"
                                            placeholder={language === 'Ar' ? 'كلمة المرور الجديدة' : 'New password'}
                                            value={selectedStudentPassword.newPassword}
                                            onChange={(e) => setSelectedStudentPassword(prev => ({ ...prev, newPassword: e.target.value }))}
                                            disabled={isLoading}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowStudentPasswords(prev => ({ ...prev, new: !prev.new }))}
                                            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                        >
                                            {showStudentPasswords.new ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>
                                    <div className="relative">
                                        <Input
                                            type={showStudentPasswords.confirm ? "text" : "password"}
                                            className="w-full pl-10"
                                            placeholder={language === 'Ar' ? 'تأكيد كلمة المرور' : 'Confirm password'}
                                            value={selectedStudentPassword.confirmPassword}
                                            onChange={(e) => setSelectedStudentPassword(prev => ({ ...prev, confirmPassword: e.target.value }))}
                                            disabled={isLoading}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowStudentPasswords(prev => ({ ...prev, confirm: !prev.confirm }))}
                                            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                        >
                                            {showStudentPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>

                                    <div className="text-sm text-muted-foreground">
                                        {language === 'Ar'
                                            ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل'
                                            : 'Password must be at least 6 characters'
                                        }
                                    </div>

                                    <Button
                                        onClick={() => handleUpdatePassword(true, selectedStudent.id)}
                                        disabled={isLoading}
                                        variant="default"
                                        className="w-full"
                                    >
                                        {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
                                        {t('changePasswordLabel')} {selectedStudent.first_name}
                                    </Button>
                                </div>
                            )}

                            {message && (
                                <div className={`p-3 rounded-lg ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                                    <p className="text-sm">{message.text}</p>
                                </div>
                            )}

                            <div className="flex gap-2 pt-2">
                                <Button onClick={closeDialog} variant="outline" className="flex-1">
                                    <X className="w-4 h-4 mr-2" />
                                    {t('close')}
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
            </div>
        );
    }

    // نوع مستخدم غير معروف
    return (
        <div className="container mx-auto px-4 max-w-4xl py-6">
            <Button
                onClick={onBack}
                variant="outline"
                className="mb-6 flex items-center gap-2"
            >
                <BackArrow className="w-4 h-4" />
                {t('backToDashboard')}
            </Button>
            <Card className="bg-gradient-to-br from-card to-card/50 backdrop-blur-sm border-border/30 shadow-lg">
                <CardContent className="text-center py-16">
                    <Settings className="w-20 h-20 mx-auto mb-4 text-muted-foreground opacity-30" />
                    <p className="text-muted-foreground text-xl">
                        {t('noSettingsAvailable')}
                    </p>
                </CardContent>
            </Card>
        </div>
    );
};

export default SettingsComponent;
