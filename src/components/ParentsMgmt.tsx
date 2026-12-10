import ClassAccountsWizard from '@/components/ClassAccountsWizard';
import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { hashPassword } from '@/lib/hash';
import { Copy, Pencil, Trash2, Search, UserPlus, Filter, CheckCircle2, X, Plus, RefreshCw, Key, Hash, Lock } from 'lucide-react';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useLanguage } from '@/hooks/useLanguage';
import { useToast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { useConfirm } from '@/components/app';

const ParentsMgmt = () => {
    const { t, language } = useLanguage();
    const [confirm, confirmDialog] = useConfirm();
    const { toast } = useToast();

    const [parents, setParents] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingParent, setEditingParent] = useState<any>(null);
    const [selectedParentForPassword, setSelectedParentForPassword] = useState<any>(null);
    const [selectedParentForChildren, setSelectedParentForChildren] = useState<any>(null);
    const [wizardOpen, setWizardOpen] = useState(false);
    const [newPassword, setNewPassword] = useState('');
    const [formData, setFormData] = useState({
        username: '',
        password: '',
        first_name: '',
    });

    useEffect(() => {
        fetchParents();
    }, []);

    const fetchParents = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('parents')
                .select('*, students(first_name, last_name)')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setParents(data || []);
        } catch (error: any) {
            toast({
                title: t('error'),
                description: error.message,
                variant: 'destructive'
            });
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        const finalValue = name === 'username' ? value.toUpperCase() : value;
        setFormData((prev) => ({ ...prev, [name]: finalValue }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (editingParent) {
                const { error } = await supabase.functions.invoke('manage-user', {
                    body: {
                        action: 'update',
                        userType: 'parent',
                        recordId: editingParent.id,
                        authUserId: editingParent.auth_user_id,
                        userData: {
                            username: formData.username,
                            password: formData.password || undefined,
                            additionalFields: {
                                first_name: formData.first_name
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
                const { error } = await supabase.functions.invoke('manage-user', {
                    body: {
                        action: 'create',
                        userType: 'parent',
                        userData: {
                            username: formData.username,
                            password: formData.password,
                            additionalFields: {
                                first_name: formData.first_name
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
            }

            setIsDialogOpen(false);
            resetForm();
            toast({
                title: t('saveSuccess'),
            });
            fetchParents();
        } catch (error: any) {
            toast({
                title: t('error'),
                description: error.message,
                variant: 'destructive'
            });
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (parent: any) => {
        setEditingParent(parent);
        setFormData({
            username: parent.username,
            password: '',
            first_name: parent.first_name,
        });
        setIsDialogOpen(true);
    };

    const handleDelete = async (parent: any) => {
        if (!(await confirm({ title: t('dlgDeleteNamed', { name: parent.first_name || parent.username || '' }), description: t('dlgDeleteParentHint'), tone: 'danger', confirmLabel: t('delete') }))) return;
        setLoading(true);
        try {
            const { error } = await supabase.functions.invoke('manage-user', {
                body: {
                    action: 'delete',
                    userType: 'parent',
                    recordId: parent.id,
                    authUserId: parent.auth_user_id
                }
            });
            if (error) {
              console.error('Delete error:', error);
              throw new Error(error.message?.includes('non-2xx') ? (language === 'Ar' ? 'فشل حذف مستخدم بسبب ارتباطات في النظام' : 'Failed to delete user due to system dependencies') : error.message);
            }
            toast({
                title: t('deleteSuccess'),
            });
            fetchParents();
        } catch (error: any) {
            toast({
                title: t('error'),
                description: error.message,
                variant: 'destructive'
            });
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setEditingParent(null);
        setFormData({
            username: '',
            password: '',
            first_name: '',
        });
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        toast({
            title: t('hashCopied'),
            duration: 2000
        });
    };

    const filteredParents = parents.filter((parent) =>
        parent.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        parent.username?.toLowerCase().includes(searchTerm.toLowerCase())
    );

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
                            <h2 className="text-3xl font-extrabold font-ibm text-foreground">{t('parentsManagement')}</h2>
                        </div>

                        <Button
                            variant="outline"
                            className="rounded-2xl border-white/10 bg-white/5 hover:bg-white/10 h-11 px-4 ml-auto"
                            onClick={fetchParents}
                        >
                            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        </Button>

                        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                            <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-2xl px-3 py-1.5 focus-within:border-primary/50 transition-all flex-1 min-w-[200px]">
                                <Search className="w-4 h-4 text-muted-foreground" />
                                <Input
                                    placeholder={t('searchParents')}
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="bg-transparent border-none focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 text-sm h-8 placeholder:text-muted-foreground/50 shadow-none"
                                />
                                {searchTerm && (
                                    <button onClick={() => setSearchTerm('')} className="text-muted-foreground hover:text-foreground">
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>

                            <Button
                                variant="outline"
                                className="font-bold rounded-2xl px-4 h-11"
                                onClick={() => setWizardOpen(true)}
                            >
                                {language === 'Ar' ? 'حسابات الحلقة دفعة واحدة' : 'Class accounts'}
                            </Button>
                            <Button
                                className="bg-primary hover:bg-primary/90 text-white font-bold rounded-2xl px-6 h-11 shadow-lg shadow-primary/20 transition-all ml-auto lg:ml-0"
                                onClick={() => {
                                    resetForm();
                                    setIsDialogOpen(true);
                                }}
                            >
                                <Plus className="w-5 h-5 me-2" />
                                {t('addParent')}
                            </Button>
                        </div>
                    </div>

                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20 gap-4">
                            <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
                            <p className="text-muted-foreground animate-pulse">{t('loading')}</p>
                        </div>
                    ) : filteredParents.length === 0 ? (
                        <div className="text-center py-20 text-muted-foreground bg-white/5 rounded-3xl border border-dashed border-white/10">
                            <p className="text-xl">{t('noParentsFound')}</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {/* Desktop View Table */}
                            <div className="hidden md:block rounded-3xl border border-white/10 overflow-hidden bg-white/5 backdrop-blur-sm">
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader className="bg-white/5">
                                            <TableRow className="hover:bg-transparent border-white/10">
                                                <TableHead className="w-[25%] text-start px-6 py-4 font-bold text-foreground/70">{t('fullName')}</TableHead>
                                                <TableHead className="w-[20%] text-center px-6 py-4 font-bold text-foreground/70">{t('username')}</TableHead>
                                                <TableHead className="w-[35%] text-center px-6 py-4 font-bold text-foreground/70">{language === 'Ar' ? 'الأبناء' : 'Children'}</TableHead>
                                                <TableHead className="w-[20%] text-center px-6 py-4 font-bold text-foreground/70">{t('actions')}</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {filteredParents.map((parent) => (
                                                <TableRow key={parent.id} className="border-white/10 transition-colors group">
                                                    <TableCell className="px-6 py-4 font-semibold text-foreground group-hover:text-primary transition-colors">
                                                        {parent.first_name}
                                                    </TableCell>
                                                    <TableCell className="px-6 py-4 text-center text-muted-foreground font-mono text-sm">{parent.username}</TableCell>
                                                    <TableCell className="px-6 py-4 text-center">
                                                        {parent.students && parent.students.length > 0 ? (
                                                            <div 
                                                                className="flex flex-col items-center gap-1.5 rounded-2xl p-2 transition-all cursor-pointer group/children"
                                                                onClick={() => setSelectedParentForChildren(parent)}
                                                                title={language === 'Ar' ? 'انقر لعرض جميع الأبناء' : 'Click to view all children'}
                                                            >
                                                                {parent.students.slice(0, 3).map((student: any, idx: number) => {
                                                                    const fontSize = Math.max(0.65, 0.85 - Math.max(0, parent.students.length - 2) * 0.06) + 'rem';
                                                                    return (
                                                                        <div key={idx} className="font-semibold text-primary/90 bg-primary/10 rounded-full px-3 py-0.5 border border-primary/20 w-max max-w-[150px] truncate group-hover/children:ring-1 ring-primary/40" style={{ fontSize }}>
                                                                            {student.first_name} {student.last_name}
                                                                        </div>
                                                                    );
                                                                })}
                                                                {parent.students.length > 3 && (
                                                                    <div className="font-bold text-primary/60 text-xs tracking-widest leading-none mt-0.5 group-hover/children:text-primary transition-colors">...</div>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <span className="text-muted-foreground/50 text-xs">-</span>
                                                        )}
                                                    </TableCell>

                                                    <TableCell className="px-6 py-4">
                                                        <div className="flex justify-center items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="w-10 h-10 rounded-xl hover:text-orange-500 hover:bg-orange-500/10"
                                                                onClick={() => {
                                                                    setSelectedParentForPassword(parent);
                                                                    setNewPassword('');
                                                                }}
                                                            >
                                                                <Key className="w-5 h-5" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="w-10 h-10 rounded-xl hover:text-blue-500 hover:bg-blue-500/10"
                                                                onClick={() => handleEdit(parent)}
                                                            >
                                                                <Pencil className="w-5 h-5" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="w-10 h-10 rounded-xl hover:text-red-500 hover:bg-red-500/10"
                                                                onClick={() => handleDelete(parent)}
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
                                {filteredParents.map((parent) => (
                                    <div key={parent.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col gap-4 animate-fade-in shadow-sm">
                                        <div className="flex justify-between items-start">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20 font-bold text-primary">
                                                    {parent.first_name?.[0]}
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="font-bold text-foreground">{parent.first_name}</span>
                                                    <span className="text-[10px] text-muted-foreground font-mono">@{parent.username}</span>
                                                </div>
                                            </div>
                                            <div className="flex gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="w-8 h-8 rounded-lg hover:text-orange-500 hover:bg-orange-500/10"
                                                    onClick={() => {
                                                        setSelectedParentForPassword(parent);
                                                        setNewPassword('');
                                                    }}
                                                >
                                                    <Key className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="w-8 h-8 rounded-lg hover:text-blue-500 hover:bg-blue-500/10"
                                                    onClick={() => handleEdit(parent)}
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="w-8 h-8 rounded-lg hover:text-red-500 hover:bg-red-500/10"
                                                    onClick={() => handleDelete(parent)}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </div>

                                        {parent.students && parent.students.length > 0 && (
                                            <div 
                                                className="border-t border-white/5 pt-3 mt-1 cursor-pointer p-2 -mx-2 rounded-xl transition-all group/children"
                                                onClick={() => setSelectedParentForChildren(parent)}
                                            >
                                                <div className="text-[10px] text-muted-foreground mb-2 flex items-center gap-1">
                                                    {language === 'Ar' ? 'الأبناء' : 'Children'}
                                                    <span className="text-[9px] opacity-70">({language === 'Ar' ? 'انقر للعرض' : 'Click to view'})</span>
                                                </div>
                                                <div className="flex flex-wrap gap-2">
                                                    {parent.students.slice(0, 3).map((student: any, idx: number) => (
                                                        <span key={idx} className="bg-primary/10 text-primary border border-primary/20 text-xs font-semibold px-2.5 py-1 rounded-lg">
                                                            {student.first_name} {student.last_name}
                                                        </span>
                                                    ))}
                                                    {parent.students.length > 3 && (
                                                        <span className="bg-white/5 text-muted-foreground border border-white/10 text-xs font-bold px-2.5 py-1 rounded-lg flex items-center justify-center">
                                                            +{parent.students.length - 3}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        )}


                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Modal إضافة / تعديل */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-bold font-ibm text-center mb-4">
                            {editingParent ? t('editParent') : t('addNewParent')}
                        </DialogTitle>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label>{t('fullName')}</Label>
                                <Input
                                    name="first_name"
                                    value={formData.first_name}
                                    onChange={handleInputChange}
                                    required
                                    placeholder={t('fullNamePlaceholder')}
                                    className="h-12 rounded-2xl bg-white/5 border-white/10"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>{t('username')}</Label>
                                <Input
                                    name="username"
                                    value={formData.username}
                                    onChange={handleInputChange}
                                    required
                                    placeholder={t('usernamePlaceholder')}
                                    className="h-12 rounded-2xl bg-white/5 border-white/10"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>{t('uPassword')} {editingParent && <span className="text-xs text-muted-foreground">({t('leaveEmptyToKeepCurrent')})</span>}</Label>
                                <Input
                                    type="password"
                                    name="password"
                                    value={formData.password}
                                    onChange={handleInputChange}
                                    required={!editingParent}
                                    placeholder={t('passwordPlaceholder')}
                                    className="h-12 rounded-2xl bg-white/5 border-white/10"
                                />
                            </div>
                        </div>

                        <DialogFooter className="gap-3 sm:gap-0 mt-4">
                            <Button type="button" variant="ghost" className="h-12 rounded-2xl px-8 hover:bg-white/10" onClick={() => setIsDialogOpen(false)}>
                                {t('cancel')}
                            </Button>
                            <Button type="submit" className="h-12 rounded-2xl px-12 bg-primary hover:bg-primary/90 font-bold shadow-lg shadow-primary/20">
                                {t('save')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Password Management Modal - Unified Design */}
            <Dialog open={!!selectedParentForPassword} onOpenChange={() => setSelectedParentForPassword(null)}>
                <DialogContent className="max-w-md bg-[#0f1218]/95 backdrop-blur-xl border border-white/10 shadow-2xl rounded-[2.2rem] p-0 overflow-hidden">
                    <div className="p-8 pb-0">
                        <div className="mx-auto w-20 h-20 bg-gradient-to-br from-primary/20 to-primary/5 rounded-full flex items-center justify-center mb-6 border border-primary/20 shadow-[0_0_30px_-10px_rgba(20,184,166,0.3)]">
                            <Key className="w-10 h-10 text-primary" />
                        </div>
                        <DialogHeader>
                            <DialogTitle className="text-3xl font-bold font-ibm text-center text-foreground mb-2">
                                {language === 'Ar' ? 'كلمة المرور لولي الأمر' : 'Parent Password'}
                            </DialogTitle>
                            <p className="text-center text-muted-foreground text-sm font-medium">
                                {language === 'Ar' ? 'إدارة أمان حساب ولي الأمر وتحديث كلمة المرور' : 'Manage parent security and update password'}
                            </p>
                        </DialogHeader>
                    </div>

                    {selectedParentForPassword && (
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
                                                            userType: 'parent',
                                                            recordId: selectedParentForPassword.id,
                                                            authUserId: selectedParentForPassword.auth_user_id,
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
                                                        description: language === 'Ar' ? 'تم تغيير كلمة المرور بنجاح وسيُطلب من ولي الأمر تغييرها عند الدخول القادم' : 'Password changed successfully. Parent will be asked to change it on next login.'
                                                    });
                                                    fetchParents();
                                                    setSelectedParentForPassword(null);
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
                                                setSelectedParentForPassword(null);
                                                setNewPassword('');
                                            }}
                                        >
                                            {language === 'Ar' ? 'إلغاء' : 'Cancel'}
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Children Modal */}
            <Dialog open={!!selectedParentForChildren} onOpenChange={() => setSelectedParentForChildren(null)}>
                <DialogContent className="max-w-3xl bg-gradient-to-b from-[#1a1f2c]/98 to-[#0f1218]/98 backdrop-blur-2xl border border-primary/20 shadow-[0_0_40px_-10px_rgba(20,184,166,0.2)] rounded-[2.5rem] flex flex-col max-h-[85vh] [&>button]:left-6 [&>button]:right-auto [&>button]:top-6 [&>button]:bg-white/5 [&>button]:p-2 [&>button]:rounded-full [&>button]:border [&>button]:border-white/10 hover:[&>button]:bg-red-500/20 hover:[&>button]:text-red-400 hover:[&>button]:border-red-500/30 transition-all">
                    <DialogHeader className="shrink-0 pt-2 border-b border-white/5 pb-5 mb-2">
                        <DialogTitle className="text-3xl font-extrabold font-ibm text-center mt-2 text-transparent bg-clip-text bg-gradient-to-r from-primary to-emerald-300">
                            {language === 'Ar' ? `أبناء ${selectedParentForChildren?.first_name}` : `Children of ${selectedParentForChildren?.first_name}`}
                        </DialogTitle>
                    </DialogHeader>

                    {selectedParentForChildren && (
                        <div className="p-2 overflow-y-auto flex-1 custom-scrollbar mb-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {selectedParentForChildren.students?.map((student: any, idx: number) => (
                                    <div key={idx} className="bg-white/5 border border-white/10 p-5 rounded-2xl flex items-center justify-center text-center shadow-lg shadow-black/20">
                                        <span className="font-bold text-foreground text-lg tracking-wide">{student.first_name} {student.last_name}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            <ClassAccountsWizard open={wizardOpen} onClose={() => setWizardOpen(false)} onDone={fetchParents} />
        </div>
    );
};

export default ParentsMgmt;
