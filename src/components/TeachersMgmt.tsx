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
import { hashPassword } from '@/lib/hash';
import { Copy, Pencil, Trash2, Eye, UserPlus, Filter, CheckCircle2, RefreshCw, Key, X, Hash, Lock } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { motion } from 'framer-motion';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useConfirm } from '@/components/app';

const TeachersMgmt = () => {
    const { t, language } = useLanguage();
    const [confirm, confirmDialog] = useConfirm();
    const { user: currentUser } = useAuth();
    const { toast } = useToast();

    const [teachers, setTeachers] = useState([]);
    const [filteredTeachers, setFilteredTeachers] = useState([]);
    const [classes, setClasses] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [selectedClass, setSelectedClass] = useState('');

    const [modalOpen, setModalOpen] = useState(false);
    const [editingTeacher, setEditingTeacher] = useState(null);

    const [selectedTeacherForPassword, setSelectedTeacherForPassword] = useState(null);
    const [detailsModalOpen, setDetailsModalOpen] = useState(false);
    const [permissionsModalOpen, setPermissionsModalOpen] = useState(false);
    const [selectedTeacherForDetails, setSelectedTeacherForDetails] = useState(null);
    const [newPassword, setNewPassword] = useState('');

    const [formData, setFormData] = useState({
        name: '',
        username: '',
        password: '',
        classes: []
    });

    const fetchTeachers = async () => {
        setLoading(true);
        try {
            // First fetch teachers
            const { data: teachersData, error: teachersError } = await supabase
                .from('teachers')
                .select('*')
                .order('created_at', { ascending: false });

            if (teachersError) throw teachersError;

            // Then fetch all classes to sync with teachers
            const { data: classesData, error: classesError } = await supabase
                .from('classes')
                .select('id, class_name, teacher_id');

            if (classesError) throw classesError;

            // Create a list of all valid class names that exist in the database
            const validClassNames = (classesData || []).map(c => c.class_name);

            // Map teachers to include classes from the classes table
            const updatedTeachers = (teachersData || []).map(teacher => {
                const assignedClassesFromTable = (classesData || [])
                    .filter(c => c.teacher_id === teacher.id)
                    .map(c => c.class_name)
                    .filter(Boolean) as string[];

                // Combine with existing classes array from teacher record for consistency
                const mergedClasses = Array.from(new Set([
                    ...(teacher.classes || []),
                    ...assignedClassesFromTable
                ]));

                // Filter out classes that don't exist in the classes table
                const validTeacherClasses = mergedClasses.filter(clsName =>
                    validClassNames.includes(clsName)
                );

                return { ...teacher, classes: validTeacherClasses };
            });

            setTeachers(updatedTeachers);
            setFilteredTeachers(selectedClass ?
                updatedTeachers.filter((t: any) => t.classes?.includes(selectedClass)) :
                updatedTeachers
            );
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const fetchClasses = async () => {
        try {
            const { data, error } = await supabase
                .from('classes')
                .select('id, class_name')
                .order('created_at', { ascending: false });
            if (error) throw error;
            setClasses(data || []);
        } catch (err: any) {
            console.log(err.message);
        }
    };

    useEffect(() => {
        fetchTeachers();
        fetchClasses();
    }, []);

    useEffect(() => {
        let result = teachers;
        if (selectedClass) {
            result = result.filter((t: any) => t.classes?.includes(selectedClass));
        }
        setFilteredTeachers(result);
    }, [selectedClass, teachers]);

    const deleteTeacher = async (teacher: any) => {
        if (!(await confirm({ title: t('dlgDeleteNamed', { name: teacher.name || teacher.username || '' }), description: t('dlgDeleteTeacherHint'), tone: 'danger', confirmLabel: t('delete') }))) return;
        setLoading(true);
        try {
            const { error } = await supabase.functions.invoke('manage-user', {
                body: {
                    action: 'delete',
                    userType: 'teacher',
                    recordId: teacher.id,
                    authUserId: teacher.auth_user_id
                }
            });

            if (error) {
                console.error('Delete error:', error);
                throw new Error(error.message?.includes('non-2xx') ? (language === 'Ar' ? 'فشل حذف مستخدم بسبب ارتباطات في النظام' : 'Failed to delete user due to system dependencies') : error.message);
            }

            toast({
                title: t('deleteSuccess'),
            });
            fetchTeachers();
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

    const openEditModal = (teacher: any) => {
        setEditingTeacher(teacher);
        setFormData({
            name: teacher.name || '',
            username: teacher.username || '',
            password: '',
            classes: teacher.classes || []
        });
        setModalOpen(true);
    };

    const openAddModal = () => {
        setEditingTeacher(null);
        setFormData({
            name: '',
            username: '',
            password: '',
            classes: []
        });
        setModalOpen(true);
    };

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        const finalValue = name === 'username' ? value.toUpperCase() : value;
        setFormData(prev => ({ ...prev, [name]: finalValue }));
    };

    const handleClassSelection = (className: string) => {
        setFormData(prev => {
            const currentClasses = prev.classes || [];
            if (currentClasses.includes(className)) {
                return {
                    ...prev,
                    classes: currentClasses.filter(cls => cls !== className)
                };
            } else {
                return {
                    ...prev,
                    classes: [...currentClasses, className]
                };
            }
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            let teacherId = editingTeacher?.id;

            if (editingTeacher) {
                const { error } = await supabase.functions.invoke('manage-user', {
                    body: {
                        action: 'update',
                        userType: 'teacher',
                        recordId: editingTeacher.id,
                        authUserId: editingTeacher.auth_user_id,
                        userData: {
                            username: formData.username,
                            password: formData.password || undefined,
                            additionalFields: {
                                name: formData.name,
                                classes: formData.classes,
                                updated_at: new Date().toISOString()
                            }
                        }
                    }
                });

                if (error) {
                    console.error('Update error:', error);
                    if (error.message?.includes('non-2xx') || error.message?.includes('weak') || error.message?.includes('short')) {
                        throw new Error(t('passwordRequirement'));
                    }
                    throw error;
                }
            } else {
                const { data: newTeacher, error } = await supabase.functions.invoke('manage-user', {
                    body: {
                        action: 'create',
                        userType: 'teacher',
                        userData: {
                            username: formData.username,
                            password: formData.password,
                            additionalFields: {
                                name: formData.name,
                                classes: formData.classes,
                                // Default permissions
                                can_manage_teachers: false,
                                can_manage_announcements: false,
                                can_manage_reports: false,
                                can_manage_classes: false,
                                can_manage_attendance: true,
                                can_manage_points: true,
                                can_manage_homework: true,
                                can_manage_students: true,
                                can_manage_permissions: true,
                                can_manage_parents: true,
                                can_manage_admin: false
                            }
                        }
                    }
                });

                if (error) {
                    console.error('Create error:', error);
                    if (error.message?.includes('non-2xx') || error.message?.includes('weak') || error.message?.includes('short')) {
                        throw new Error(t('passwordRequirement'));
                    }
                    throw error;
                }
                if (newTeacher) teacherId = newTeacher.id;
            }

            // Sync with classes table
            if (teacherId) {
                // 1. First, set teacher_id to null for all classes currently assigned to this teacher
                await supabase
                    .from('classes')
                    .update({ teacher_id: null })
                    .eq('teacher_id', teacherId);

                // 2. Then, assign this teacher to the newly selected classes
                if (formData.classes && formData.classes.length > 0) {
                    await supabase
                        .from('classes')
                        .update({ teacher_id: teacherId })
                        .in('class_name', formData.classes);
                }
            }

            setModalOpen(false);
            toast({
                title: t('saveSuccess'),
            });
            fetchTeachers();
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

    const togglePermission = async (teacher: any, field: string) => {
        // Check if current user has permission to manage permissions
        if (!currentUser?.can_manage_admin) {
            toast({
                title: language === 'Ar' ? 'غير مصرح' : 'Unauthorized',
                description: language === 'Ar' ? 'ليس لديك صلاحية الإدارة لتعديل الصلاحيات' : 'You do not have management permission to edit permissions',
                variant: 'destructive'
            });
            return;
        }

        const newValue = !teacher[field];
        
        // Safety rule: At least one teacher must have ALL permissions
        if (!newValue) {
            const superAdmins = teachers.filter((t: any) => 
                t.can_manage_attendance && t.can_manage_points && t.can_manage_homework && 
                t.can_manage_students && t.can_manage_classes && t.can_manage_permissions && 
                t.can_manage_parents && t.can_manage_teachers && t.can_manage_announcements && 
                t.can_manage_reports && t.can_manage_admin
            );
            
            const isTargetSuperAdmin = 
                teacher.can_manage_attendance && teacher.can_manage_points && teacher.can_manage_homework && 
                teacher.can_manage_students && teacher.can_manage_classes && teacher.can_manage_permissions && 
                teacher.can_manage_parents && teacher.can_manage_teachers && teacher.can_manage_announcements && 
                teacher.can_manage_reports && teacher.can_manage_admin;

            if (isTargetSuperAdmin && superAdmins.length <= 1) {
                toast({
                    title: language === 'Ar' ? 'خطأ في الأمان' : 'Security Error',
                    description: language === 'Ar' ? 'يجب أن يتبقى معلم واحد على الأقل يمتلك كافة الصلاحيات' : 'At least one teacher must retain all permissions',
                    variant: 'destructive'
                });
                return;
            }
        }

        try {
            const updates: any = { [field]: newValue };
            
            // Special rule: Points Management tied to Attendance Management
            if (field === 'can_manage_attendance') {
                updates.can_manage_points = newValue;
            }

            const { error } = await supabase
                .from('teachers')
                .update(updates)
                .eq('id', teacher.id);

            if (error) throw error;
            fetchTeachers();
        } catch (err: any) {
            toast({
                title: t('error'),
                description: err.message,
                variant: 'destructive'
            });
        }
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        toast({
            title: t('hashCopied'),
            duration: 2000
        });
    };

    return (
        <div className="space-y-6">
            {confirmDialog}
            <Card className="bg-card/40 backdrop-blur-xl border border-white/10 shadow-2xl overflow-hidden rounded-[2.5rem]">
                <CardContent className="p-8">
                    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-8">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-primary/10 rounded-2xl">
                                <UserPlus className="w-8 h-8 text-primary" />
                            </div>
                            <h2 className="text-3xl font-extrabold font-ibm text-foreground">{t('teachersAccountsMgmt')}</h2>
                        </div>

                        <Button
                            variant="outline"
                            className="rounded-2xl border-white/10 bg-white/5 hover:bg-white/10 h-11 px-4 ml-auto"
                            onClick={fetchTeachers}
                        >
                            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        </Button>

                        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                            <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-2xl px-3 py-1.5 focus-within:border-primary/50 transition-all">
                                <Filter className="w-4 h-4 text-muted-foreground" />
                                <select
                                    className="bg-transparent border-none text-sm text-foreground focus:ring-0 outline-none cursor-pointer min-w-[150px]"
                                    value={selectedClass}
                                    onChange={(e) => setSelectedClass(e.target.value)}
                                >
                                    <option value="" className="bg-background">{t('allClasses')}</option>
                                    {classes.map((cls: any, idx) => (
                                        <option key={idx} value={cls.class_name} className="bg-background">{cls.class_name}</option>
                                    ))}
                                </select>
                            </div>

                            <Button
                                className="bg-primary hover:bg-primary/90 text-white font-bold rounded-2xl px-6 h-11 shadow-lg shadow-primary/20 transition-all ml-auto lg:ml-0"
                                onClick={openAddModal}
                            >
                                <UserPlus className="w-5 h-5 me-2" />
                                {t('addNewTeacher')}
                            </Button>

                            <Button
                                variant="outline"
                                className="border-primary/30 text-primary hover:bg-primary/5 font-bold rounded-2xl px-6 h-11 transition-all"
                                onClick={() => setPermissionsModalOpen(true)}
                            >
                                <Key className="w-5 h-5 me-2" />
                                {language === 'Ar' ? 'صلاحيات المعلم' : 'Teacher Permissions'}
                            </Button>
                        </div>
                    </div>

                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20 gap-4">
                            <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
                            <p className="text-muted-foreground animate-pulse">{t('loading')}</p>
                        </div>
                    ) : error ? (
                        <div className="text-center p-8 bg-destructive/10 text-destructive rounded-2xl border border-destructive/20">{error}</div>
                    ) : filteredTeachers.length === 0 ? (
                        <div className="text-center py-20 text-muted-foreground bg-white/5 rounded-3xl border border-dashed border-white/10">
                            <p className="text-xl">{language === 'Ar' ? 'لا يوجد معلمين مسجلين حالياً' : 'No teachers found'}</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {/* Desktop View Table */}
                            <div className="hidden md:block rounded-3xl border border-white/10 overflow-hidden bg-white/5 backdrop-blur-sm">
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader className="bg-white/5">
                                            <TableRow className="hover:bg-transparent border-white/10">
                                                <TableHead className="text-right px-6 py-4 font-bold text-foreground/70">{t('name')}</TableHead>
                                                <TableHead className="text-right px-6 py-4 font-bold text-foreground/70">{t('username')}</TableHead>
                                                <TableHead className="text-right px-6 py-4 font-bold text-foreground/70">{t('classes')}</TableHead>
                                                <TableHead className="text-center px-6 py-4 font-bold text-foreground/70">{t('actions')}</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {filteredTeachers.map((teacher: any) => (
                                                <TableRow key={teacher.id} className="border-white/10 transition-colors group">
                                                    <TableCell className="px-6 py-4 font-semibold text-foreground group-hover:text-primary transition-colors">
                                                        {teacher.name}
                                                    </TableCell>
                                                    <TableCell className="px-6 py-4 text-muted-foreground font-mono text-sm">{teacher.username}</TableCell>
                                                    <TableCell className="px-6 py-4">
                                                        <div className="flex flex-wrap gap-1">
                                                            {teacher.classes?.length > 0 ?
                                                                teacher.classes.map((cls: string, idx: number) => (
                                                                    <span key={idx} className="bg-primary/10 text-primary text-[10px] uppercase font-bold px-2 py-0.5 rounded border border-primary/20">
                                                                        {cls}
                                                                    </span>
                                                                )) :
                                                                <span className="text-muted-foreground">-</span>
                                                            }
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="px-6 py-4">
                                                        <div className="flex justify-center items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="w-10 h-10 rounded-xl hover:text-orange-500 hover:bg-orange-500/10"
                                                                onClick={() => {
                                                                    setSelectedTeacherForPassword(teacher);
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
                                                                    setSelectedTeacherForDetails(teacher);
                                                                    setDetailsModalOpen(true);
                                                                }}
                                                            >
                                                                <Eye className="w-5 h-5" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="w-10 h-10 rounded-xl hover:text-blue-500 hover:bg-blue-500/10"
                                                                onClick={() => openEditModal(teacher)}
                                                            >
                                                                <Pencil className="w-5 h-5" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="w-10 h-10 rounded-xl hover:text-red-500 hover:bg-red-500/10"
                                                                onClick={() => deleteTeacher(teacher)}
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
                                {filteredTeachers.map((teacher: any) => (
                                    <div key={teacher.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col gap-4 animate-fade-in shadow-sm">
                                        <div className="flex justify-between items-start">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20 font-bold text-primary">
                                                    {teacher.name?.[0]}
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="font-bold text-foreground">{teacher.name}</span>
                                                    <span className="text-[10px] text-muted-foreground font-mono">@{teacher.username}</span>
                                                </div>
                                            </div>
                                            <div className="flex gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="w-8 h-8 rounded-lg hover:text-cyan-500 hover:bg-cyan-500/10"
                                                    onClick={() => {
                                                        setSelectedTeacherForDetails(teacher);
                                                        setDetailsModalOpen(true);
                                                    }}
                                                >
                                                    <Eye className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="w-8 h-8 rounded-lg hover:text-orange-500 hover:bg-orange-500/10"
                                                    onClick={() => {
                                                        setSelectedTeacherForPassword(teacher);
                                                        setNewPassword('');
                                                    }}
                                                >
                                                    <Key className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="w-8 h-8 rounded-lg hover:text-blue-500 hover:bg-blue-500/10"
                                                    onClick={() => openEditModal(teacher)}
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="w-8 h-8 rounded-lg hover:text-red-500 hover:bg-red-500/10"
                                                    onClick={() => deleteTeacher(teacher)}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </div>

                                        <div className="flex flex-col gap-2">
                                            <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">{t('classes')}</span>
                                            <div className="flex flex-wrap gap-1">
                                                {teacher.classes?.length > 0 ?
                                                    teacher.classes.map((cls: string, idx: number) => (
                                                        <span key={idx} className="bg-primary/20 text-primary text-[10px] font-bold px-2 py-0.5 rounded border border-primary/20">
                                                            {cls}
                                                        </span>
                                                    )) :
                                                    <span className="text-muted-foreground text-xs">-</span>
                                                }
                                            </div>
                                        </div>

                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Modal إضافة / تعديل */}
            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-bold font-ibm text-center mb-4">
                            {editingTeacher ? t('editTeacherData') : t('addNewTeacher')}
                        </DialogTitle>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="space-y-2">
                                <Label>{t('name')}</Label>
                                <Input
                                    name="name"
                                    value={formData.name}
                                    onChange={handleFormChange}
                                    required
                                    className="h-12 rounded-2xl bg-white/5 border-white/10"
                                />
                            </div>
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
                                <Label>{t('uPassword')} {editingTeacher && <span className="text-xs text-muted-foreground">({language === 'Ar' ? 'اتركه فارغاً للإبقاء على الحالية' : 'Leave empty to keep current'})</span>}</Label>
                                <Input
                                    type="password"
                                    name="password"
                                    value={formData.password}
                                    onChange={handleFormChange}
                                    required={!editingTeacher}
                                    className="h-12 rounded-2xl bg-white/5 border-white/10"
                                />
                            </div>
                        </div>

                        <div className="space-y-3 pt-4 border-t border-white/10">
                            <Label className="font-bold text-primary">{t('classes')}</Label>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-48 overflow-y-auto p-4 bg-white/5 rounded-2xl border border-white/10 custom-scrollbar">
                                {classes.map((cls: any, idx) => (
                                    <div key={idx} className="flex items-center gap-2 group cursor-pointer hover:bg-white/5 p-2 rounded-xl transition-colors">
                                        <Checkbox
                                            id={`class-${idx}`}
                                            checked={formData.classes?.includes(cls.class_name)}
                                            onCheckedChange={() => handleClassSelection(cls.class_name)}
                                            className="rounded-lg border-white/20 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                                        />
                                        <label htmlFor={`class-${idx}`} className="text-sm cursor-pointer select-none">
                                            {cls.class_name}
                                        </label>
                                    </div>
                                ))}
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

            {/* Modal التفاصيل */}
            <Dialog open={detailsModalOpen} onOpenChange={setDetailsModalOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-bold font-ibm text-center">
                            {t('teacherDetails')}
                        </DialogTitle>
                    </DialogHeader>

                    {selectedTeacherForDetails && (
                        <div className="space-y-5 py-4">
                            <div className="flex flex-col items-center mb-4">
                                <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-3 border-2 border-primary/20 shadow-inner">
                                    <UserPlus className="w-10 h-10 text-primary" />
                                </div>
                                <div className="text-xl font-bold">{selectedTeacherForDetails.name}</div>
                                <div className="text-sm text-muted-foreground">@{selectedTeacherForDetails.username}</div>
                            </div>

                            <div className="space-y-4">
                                <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                                    <Label className="text-xs opacity-50 mb-1 block">{t('classes')}</Label>
                                    <div className="flex flex-wrap gap-2 pt-1">
                                        {selectedTeacherForDetails.classes?.length > 0 ?
                                            selectedTeacherForDetails.classes.map((cls: string, i: number) => (
                                                <span key={i} className="text-sm font-semibold bg-primary/20 text-primary px-3 py-1 rounded-full border border-primary/20">
                                                    {cls}
                                                </span>
                                            )) :
                                            <span className="text-muted-foreground">-</span>
                                        }
                                    </div>
                                </div>

                                <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                                    <Label className="text-xs opacity-50 mb-1 block">{t('registrationDate')}</Label>
                                    <div className="text-sm">{new Date(selectedTeacherForDetails.created_at).toLocaleString(language === 'Ar' ? 'ar-EG' : 'en-US')}</div>
                                </div>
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

            {/* Password Management Modal - Unified Design */}
            <Dialog open={!!selectedTeacherForPassword} onOpenChange={() => setSelectedTeacherForPassword(null)}>
                <DialogContent className="max-w-md bg-[#0f1218]/95 backdrop-blur-xl border border-white/10 shadow-2xl rounded-[2.2rem] p-0 overflow-hidden">
                    <div className="p-8 pb-0">
                        <div className="mx-auto w-20 h-20 bg-gradient-to-br from-primary/20 to-primary/5 rounded-full flex items-center justify-center mb-6 border border-primary/20 shadow-[0_0_30px_-10px_rgba(20,184,166,0.3)]">
                            <Key className="w-10 h-10 text-primary" />
                        </div>
                        <DialogHeader>
                            <DialogTitle className="text-3xl font-bold font-ibm text-center text-foreground mb-2">
                                {language === 'Ar' ? 'كلمة المرور للمعلم' : 'Teacher Password'}
                            </DialogTitle>
                            <p className="text-center text-muted-foreground text-sm font-medium">
                                {language === 'Ar' ? 'إدارة أمان حساب المعلم وتحديث كلمة المرور' : 'Manage teacher security and update password'}
                            </p>
                        </DialogHeader>
                    </div>

                    {selectedTeacherForPassword && (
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
                                                const { error } = await supabase.functions.invoke('manage-user', {
                                                    body: {
                                                        action: 'update_password',
                                                        userType: 'teacher',
                                                        recordId: selectedTeacherForPassword.id,
                                                        authUserId: selectedTeacherForPassword.auth_user_id,
                                                        newPassword: newPassword
                                                    }
                                                });
                                                if (error) {
                                                    console.error('Password update error:', error);
                                                    if (error.message?.includes('non-2xx') || error.message?.includes('weak') || error.message?.includes('short')) {
                                                        throw new Error(t('passwordRequirement'));
                                                    }
                                                    throw error;
                                                }

                                                toast({
                                                    title: t('changePasswordSuccess'),
                                                    description: language === 'Ar' ? 'تم تغيير كلمة المرور بنجاح وسيُطلب من المعلم تغييرها عند الدخول القادم' : 'Password changed successfully. Teacher will be asked to change it on next login.'
                                                });
                                                fetchTeachers();
                                                setSelectedTeacherForPassword(null);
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
                                            setSelectedTeacherForPassword(null);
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

            {/* Permissions Matrix Modal - Optimized for performance */}
            <Dialog open={permissionsModalOpen} onOpenChange={setPermissionsModalOpen}>
                <DialogContent className="max-w-[95vw] md:max-w-7xl max-h-[90vh] overflow-hidden p-0 border-none shadow-xl bg-transparent">
                    <Card className="bg-[#1A1F2C] border-white/10 rounded-[2.5rem] overflow-hidden flex flex-col h-[90vh]">
                        <div className="p-6 md:p-8 border-b border-white/10 bg-white/5 shrink-0">
                            <DialogHeader>
                                <div className="flex items-center gap-4 mb-2">
                                    <div className="p-3 bg-primary/10 rounded-2xl hidden md:block">
                                        <Key className="w-8 h-8 text-primary" />
                                    </div>
                                    <div>
                                        <DialogTitle className="text-2xl md:text-3xl font-extrabold font-ibm text-foreground">
                                            {language === 'Ar' ? 'صلاحيات المعلم' : 'Teacher Permissions'}
                                        </DialogTitle>
                                        <p className="text-muted-foreground mt-1 text-xs md:text-sm font-medium">
                                            {language === 'Ar' ? 'إدارة وصول المعلمين لمختلف أقسام النظام' : 'Manage teacher access to various system modules'}
                                        </p>
                                    </div>
                                </div>
                            </DialogHeader>
                        </div>

                        <div className="flex-1 overflow-auto custom-scrollbar bg-[#1A1F2C]">
                           <div className="p-4 md:p-8">
                              <Table className="relative w-full border-collapse min-w-[1000px]">
                              <TableHeader className="bg-[#1A1F2C] sticky top-0 z-20">
                                 <TableRow className="border-white/10 hover:bg-transparent">
                                    <TableHead className="text-right font-bold w-[120px] md:w-[180px] bg-[#1A1F2C] sticky right-0 z-30">{t('name')}</TableHead>
                                    <TableHead className="text-center font-bold text-[9px] md:text-[10px] uppercase tracking-tighter w-[80px]">{language === 'Ar' ? 'الحضور' : 'Attendance'}</TableHead>
                                    <TableHead className="text-center font-bold text-[9px] md:text-[10px] uppercase tracking-tighter w-[80px]">{language === 'Ar' ? 'النقاط' : 'Points'}</TableHead>
                                    <TableHead className="text-center font-bold text-[9px] md:text-[10px] uppercase tracking-tighter w-[80px]">{language === 'Ar' ? 'الواجبات' : 'Homework'}</TableHead>
                                    <TableHead className="text-center font-bold text-[9px] md:text-[10px] uppercase tracking-tighter w-[80px]">{language === 'Ar' ? 'الطلاب' : 'Students'}</TableHead>
                                    <TableHead className="text-center font-bold text-[9px] md:text-[10px] uppercase tracking-tighter w-[80px]">{language === 'Ar' ? 'الحلقات' : 'Classes'}</TableHead>
                                    <TableHead className="text-center font-bold text-[9px] md:text-[10px] uppercase tracking-tighter w-[80px]">{language === 'Ar' ? 'الأذونات' : 'Permissions'}</TableHead>
                                    <TableHead className="text-center font-bold text-[9px] md:text-[10px] uppercase tracking-tighter w-[80px]">{language === 'Ar' ? 'الأهالي' : 'Parents'}</TableHead>
                                    <TableHead className="text-center font-bold text-[9px] md:text-[10px] uppercase tracking-tighter w-[100px]">{language === 'Ar' ? 'المعلمين' : 'Teachers'}</TableHead>
                                    <TableHead className="text-center font-bold text-[9px] md:text-[10px] uppercase tracking-tighter w-[90px]">{language === 'Ar' ? 'الإعلانات' : 'Ads'}</TableHead>
                                    <TableHead className="text-center font-bold text-[9px] md:text-[10px] uppercase tracking-tighter w-[80px]">{language === 'Ar' ? 'التقارير' : 'Reports'}</TableHead>
                                    <TableHead className="text-center font-bold text-[9px] md:text-[10px] uppercase tracking-tighter w-[80px]">{t('adminManagement')}</TableHead>
                                 </TableRow>
                              </TableHeader>
                              <TableBody>
                                 {teachers.map((teacher: any) => (
                                    <TableRow key={teacher.id} className="border-white/5">
                                       <TableCell className="font-bold text-[13px] md:text-sm bg-[#1A1F2C] sticky right-0 z-10 shadow-[8px_0_15px_-5px_rgba(0,0,0,0.8)] md:shadow-none border-l border-white/10 min-w-[110px] md:min-w-[180px] p-3 md:p-4">
                                          {teacher.name}
                                       </TableCell>
                                       
                                       <PermissionCell 
                                          active={teacher.can_manage_attendance} 
                                          onClick={() => togglePermission(teacher, 'can_manage_attendance')} 
                                       />
                                       <PermissionCell 
                                          active={teacher.can_manage_points} 
                                          onClick={() => togglePermission(teacher, 'can_manage_points')} 
                                          disabled={true} 
                                       />
                                       <PermissionCell 
                                          active={teacher.can_manage_homework} 
                                          onClick={() => togglePermission(teacher, 'can_manage_homework')} 
                                       />
                                       <PermissionCell 
                                          active={teacher.can_manage_students} 
                                          onClick={() => togglePermission(teacher, 'can_manage_students')} 
                                       />
                                       <PermissionCell 
                                          active={teacher.can_manage_classes} 
                                          onClick={() => togglePermission(teacher, 'can_manage_classes')} 
                                       />
                                       <PermissionCell 
                                          active={teacher.can_manage_permissions} 
                                          onClick={() => togglePermission(teacher, 'can_manage_permissions')} 
                                       />
                                       <PermissionCell 
                                          active={teacher.can_manage_parents} 
                                          onClick={() => togglePermission(teacher, 'can_manage_parents')} 
                                       />
                                       <PermissionCell 
                                          active={teacher.can_manage_teachers} 
                                          onClick={() => togglePermission(teacher, 'can_manage_teachers')} 
                                       />
                                       <PermissionCell 
                                          active={teacher.can_manage_announcements} 
                                          onClick={() => togglePermission(teacher, 'can_manage_announcements')} 
                                       />
                                       <PermissionCell 
                                          active={teacher.can_manage_reports} 
                                          onClick={() => togglePermission(teacher, 'can_manage_reports')} 
                                       />
                                        <PermissionCell 
                                           active={teacher.can_manage_admin} 
                                           onClick={() => togglePermission(teacher, 'can_manage_admin')} 
                                        />
                                    </TableRow>
                                 ))}
                              </TableBody>
                           </Table>
                        </div>
                     </div>
                        <div className="p-4 md:p-6 bg-[#1A1F2C] border-t border-white/10 flex justify-end sticky bottom-0 z-30">
                            <Button className="rounded-2xl w-full md:w-auto px-12 h-12 font-bold bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20" onClick={() => setPermissionsModalOpen(false)}>
                                {language === 'Ar' ? 'حفظ وإغلاق' : 'Save & Close'}
                            </Button>
                        </div>
                    </Card>
                </DialogContent>
            </Dialog>

        </div>
    );
};

// Helper Component for Permission Cell - Optimized for speed
const PermissionCell = ({ active, onClick, disabled = false }: { active: boolean, onClick: () => void, disabled?: boolean }) => (
    <TableCell className="text-center p-2 md:p-4">
        <button 
           onClick={onClick}
           disabled={disabled}
           className={`w-8 h-8 md:w-10 md:h-10 rounded-xl flex items-center justify-center transition-all duration-200 ${
              active 
                ? 'bg-green-500/20 text-green-500 border border-green-500/30' 
                : 'bg-red-500/10 text-red-500 border border-red-500/10 opacity-40'
           } ${disabled ? 'cursor-not-allowed' : 'cursor-pointer hover:scale-105 active:scale-95'}`}
        >
            {active ? <CheckCircle2 className="w-5 h-5 md:w-6 md:h-6" /> : <X className="w-5 h-5 md:w-6 md:h-6" />}
        </button>
    </TableCell>
);

export default TeachersMgmt;
