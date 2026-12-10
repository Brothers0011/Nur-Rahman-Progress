import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '@/integrations/supabase/client';
import { useFormat, useLanguage } from '@/hooks/useLanguage';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  GraduationCap,
  Plus,
  Pencil,
  Trash2,
  CheckCircle,
  RefreshCw,
  Star,
  X,
  Save,
  Layers,
  Calendar,
  BookOpen,
  Clock
} from 'lucide-react';
import { useConfirm } from '@/components/app';
import { useToast } from '@/hooks/use-toast';

interface Semester {
  id: string;
  name: string;
  is_current: boolean;
  created_at: string;
}

const SemestersMgmt = () => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const fmt = useFormat();
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSemester, setEditingSemester] = useState<Semester | null>(null);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  // States for Confirm Current
  const [confirmCurrentOpen, setConfirmCurrentOpen] = useState(false);
  const [semesterToSetCurrent, setSemesterToSetCurrent] = useState<Semester | null>(null);

  const ar = language === 'Ar';

  useEffect(() => {
    fetchSemesters();
  }, []);

  const fetchSemesters = async () => {
    setLoading(true);
    try {
      const { data, error } = await (supabase as any)
        .from('semesters')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setSemesters(data || []);
    } catch (err: any) {
      console.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const openAdd = () => {
    setEditingSemester(null);
    setName('');
    setModalOpen(true);
  };

  const openEdit = (sem: Semester) => {
    setEditingSemester(sem);
    setName(sem.name);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      if (editingSemester) {
        const { error } = await (supabase as any)
          .from('semesters')
          .update({ name: name.trim() }) // We don't change is_current here anymore
          .eq('id', editingSemester.id);
        if (error) throw error;
      } else {
        const { error } = await (supabase as any)
          .from('semesters')
          .insert([{ name: name.trim(), is_current: false }]); // New semesters are never current by default
        if (error) throw error;
      }

      setModalOpen(false);
      await fetchSemesters();
    } catch (err: any) {
      toast({ title: t('error'), description: err.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const promptSetCurrent = (sem: Semester) => {
    setSemesterToSetCurrent(sem);
    setConfirmCurrentOpen(true);
  };

  const confirmSetCurrent = async () => {
    if (!semesterToSetCurrent) return;

    try {
      await (supabase as any)
        .from('semesters')
        .update({ is_current: false })
        .neq('id', '00000000-0000-0000-0000-000000000000');
      await (supabase as any)
        .from('semesters')
        .update({ is_current: true })
        .eq('id', semesterToSetCurrent.id);
      
      await fetchSemesters();
      setConfirmCurrentOpen(false);
      setSemesterToSetCurrent(null);
    } catch (err: any) {
      toast({ title: t('error'), description: err.message, variant: 'destructive' });
    }
  };

  const handleDelete = async (sem: Semester) => {
    if (!(await confirm({ title: t('dlgDeleteSemester', { name: sem.name }), description: t('dlgDeleteSemesterHint'), tone: 'danger', confirmLabel: t('delete') }))) return;
    try {
      // Remove FK references first to avoid constraint violation
      const tables = [
        'attendance_lessons',
        'homeworks',
        'reports',
        'recitations',
        'student_points'
      ];
      for (const table of tables) {
        await (supabase as any)
          .from(table)
          .update({ semester_id: null })
          .eq('semester_id', sem.id);
      }

      const { error } = await (supabase as any)
        .from('semesters')
        .delete()
        .eq('id', sem.id);
      if (error) throw error;
      await fetchSemesters();
    } catch (err: any) {
      toast({ title: t('error'), description: err.message, variant: 'destructive' });
    }
  };

  const currentSemester = semesters.find(s => s.is_current);

  const getSemesterStatus = (sem: Semester) => {
    if (sem.is_current) return 'current';
    if (!currentSemester) return 'scheduled';
    
    const semDate = new Date(sem.created_at).getTime();
    const currentDate = new Date(currentSemester.created_at).getTime();
    
    return semDate > currentDate ? 'scheduled' : 'ended';
  };

  return (
    <div className="space-y-6">
      {confirmDialog}
      <Card className="bg-card/40 backdrop-blur-xl border border-white/10 shadow-2xl overflow-hidden rounded-2xl md:rounded-[2.5rem]">
        <CardContent className="p-4 md:p-8">

          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
            <div className="flex items-center gap-3 md:gap-4">
              <div className="p-2 md:p-3 bg-primary/10 rounded-xl md:rounded-2xl">
                <Layers className="w-6 h-6 md:w-8 md:h-8 text-primary" />
              </div>
              <div>
                <h2 className="text-xl md:text-3xl font-extrabold font-ibm text-foreground">
                  {ar ? 'إدارة الفصول الدراسية' : 'Semester Management'}
                </h2>
                <p className="text-muted-foreground text-sm mt-0.5">
                  {ar ? `${semesters.length} فصل دراسي` : `${semesters.length} semester(s)`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="rounded-xl border-white/10 bg-white/5 hover:bg-white/10 h-10 px-3"
                onClick={fetchSemesters}
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
              <Button
                className="bg-primary hover:bg-primary/90 text-white font-bold rounded-xl md:rounded-2xl px-4 md:px-6 h-10 md:h-11 shadow-lg shadow-primary/20 transition-all"
                onClick={openAdd}
              >
                <Plus className="w-4 h-4 md:w-5 md:h-5 me-2" />
                {ar ? 'إضافة فصل' : 'Add Semester'}
              </Button>
            </div>
          </div>

          {/* Content */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 gap-4">
              <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
              <p className="text-muted-foreground animate-pulse">{ar ? 'جاري التحميل...' : 'Loading...'}</p>
            </div>
          ) : semesters.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 gap-5 text-muted-foreground">
              <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center">
                <Layers className="w-10 h-10 opacity-30" />
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-foreground/60 mb-1">
                  {ar ? 'لا توجد فصول دراسية بعد' : 'No semesters yet'}
                </p>
                <p className="text-sm opacity-60">
                  {ar ? 'ابدأ بإضافة أول فصل دراسي' : 'Start by adding your first semester'}
                </p>
              </div>
              <Button
                className="bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 rounded-xl mt-2"
                onClick={openAdd}
              >
                <Plus className="w-4 h-4 me-2" />
                {ar ? 'إضافة فصل الآن' : 'Add Now'}
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {semesters.map((sem, idx) => {
                const status = getSemesterStatus(sem);
                let cardColorClass = '';
                let iconClass = '';
                let IconComponent = GraduationCap;
                let statusLabel = '';

                if (status === 'scheduled') {
                  cardColorClass = 'from-blue-500/20 to-blue-500/5 border-blue-500/30';
                  iconClass = 'text-blue-400 bg-blue-500/20';
                  IconComponent = Clock;
                  statusLabel = ar ? 'مجدول' : 'Scheduled';
                } else if (status === 'current') {
                  cardColorClass = 'from-emerald-500/20 to-emerald-500/5 border-emerald-500/30';
                  iconClass = 'text-emerald-400 bg-emerald-500/20';
                  IconComponent = BookOpen;
                  statusLabel = ar ? 'الحالي' : 'Current';
                } else {
                  cardColorClass = 'from-gray-500/20 to-gray-500/5 border-gray-500/30';
                  iconClass = 'text-gray-400 bg-gray-500/20';
                  IconComponent = GraduationCap;
                  statusLabel = ar ? 'منتهي' : 'Ended';
                }

                return (
                  <div
                    key={sem.id}
                    className={`relative rounded-2xl border bg-gradient-to-br ${cardColorClass} p-5 flex flex-col gap-0 transition-all duration-300`}
                  >
                    {/* Icon + Name */}
                    <div className="flex items-center gap-3 mb-4">
                      <div className={`p-2.5 rounded-xl ${iconClass}`}>
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-base text-foreground truncate">{sem.name}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3" />
                          {fmt.date(sem.created_at)}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 pt-3 border-t border-white/10 mt-auto">
                      {!sem.is_current && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 h-8 rounded-xl border-white/20 hover:border-primary/50 hover:bg-primary/10 hover:text-primary text-xs font-bold transition-all"
                          onClick={() => promptSetCurrent(sem)}
                        >
                          <CheckCircle className="w-3.5 h-3.5 me-1" />
                          {ar ? 'جعله الحالي' : 'Set Current'}
                        </Button>
                      )}
                      {sem.is_current && (
                        <div className="flex-1 h-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center gap-1.5 text-xs font-bold text-primary">
                          <CheckCircle className="w-3.5 h-3.5" />
                          {ar ? 'الفصل الحالي' : 'Active'}
                        </div>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 rounded-xl hover:text-blue-400 hover:bg-blue-500/10 flex-shrink-0 transition-all"
                        onClick={() => openEdit(sem)}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 rounded-xl hover:text-red-400 hover:bg-red-500/10 flex-shrink-0 transition-all"
                        onClick={() => handleDelete(sem)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Modal — always mounted portal */}
      {createPortal(
        <div
          className="fixed inset-0 flex items-center justify-center z-[100] p-4"
          style={{
            opacity: modalOpen ? 1 : 0,
            pointerEvents: modalOpen ? 'auto' : 'none',
            transition: 'opacity 0.18s ease',
          }}
        >
          <div className="absolute inset-0 bg-black/60" />
          <div
            className="relative bg-card/95 border border-white/10 rounded-[2rem] shadow-2xl w-full max-w-md p-8"
            style={{
              transform: modalOpen ? 'translateY(0) scale(1)' : 'translateY(14px) scale(0.97)',
              transition: 'transform 0.18s ease',
            }}
          >
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-4 left-4 rounded-full hover:bg-destructive/10 hover:text-destructive"
              onClick={() => setModalOpen(false)}
            >
              <X className="w-5 h-5" />
            </Button>

            <div className="flex items-center justify-center mb-6">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Layers className="w-7 h-7 text-primary" />
              </div>
            </div>
            <h3 className="text-2xl font-bold font-ibm text-foreground text-center mb-1">
              {editingSemester ? (ar ? 'تعديل الفصل' : 'Edit Semester') : (ar ? 'فصل دراسي جديد' : 'New Semester')}
            </h3>
            <p className="text-sm text-muted-foreground text-center mb-6">
              {ar ? 'أدخل اسم الفصل الدراسي (سيتم إضافته كفصل مجدول)' : 'Enter semester name (will be added as scheduled)'}
            </p>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">
                  {ar ? 'اسم الفصل الدراسي' : 'Semester Name'}
                </label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={ar ? 'مثال: الفصل الأول 2024/2025' : 'e.g. Semester 1 2024/2025'}
                  className="bg-white/5 border-white/10 rounded-xl focus:border-primary/50 h-11"
                  onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                  autoFocus
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <Button
                variant="outline"
                className="flex-1 rounded-xl border-white/10 hover:bg-white/10 h-11"
                onClick={() => setModalOpen(false)}
              >
                {ar ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button
                className="flex-1 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl shadow-lg shadow-primary/20 h-11"
                onClick={handleSave}
                disabled={saving || !name.trim()}
              >
                {saving ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Save className="w-4 h-4 me-2" />
                    {ar ? 'حفظ' : 'Save'}
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Confirmation Modal — always mounted portal */}
      {createPortal(
        <div
          className="fixed inset-0 flex items-center justify-center z-[100] p-4"
          style={{
            opacity: confirmCurrentOpen ? 1 : 0,
            pointerEvents: confirmCurrentOpen ? 'auto' : 'none',
            transition: 'opacity 0.18s ease',
          }}
        >
          <div className="absolute inset-0 bg-black/60" onClick={() => setConfirmCurrentOpen(false)} />
          <div
            className="relative bg-card/95 border border-white/10 rounded-[2rem] shadow-2xl w-full max-w-md p-8"
            style={{
              transform: confirmCurrentOpen ? 'translateY(0) scale(1)' : 'translateY(14px) scale(0.97)',
              transition: 'transform 0.18s ease',
            }}
          >
            <div className="flex items-center justify-center mb-6">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/10 flex items-center justify-center">
                <CheckCircle className="w-7 h-7 text-amber-500" />
              </div>
            </div>
            <h3 className="text-2xl font-bold font-ibm text-foreground text-center mb-2">
              {ar ? 'تأكيد التعيين' : 'Confirm Action'}
            </h3>
            <p className="text-sm text-muted-foreground text-center mb-8">
              {ar
                ? `هل أنت متأكد أنك تريد تعيين الفصل "${semesterToSetCurrent?.name}" كالفصل الحالي؟ سيصبح هو الافتراضي للجميع.`
                : `Are you sure you want to set "${semesterToSetCurrent?.name}" as active? It will be default for all.`}
            </p>
            
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1 rounded-xl border-white/10 hover:bg-white/10 h-11"
                onClick={() => setConfirmCurrentOpen(false)}
              >
                {ar ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button
                className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl shadow-lg shadow-amber-500/20 h-11"
                onClick={confirmSetCurrent}
              >
                {ar ? 'تأكيد التعيين' : 'Confirm'}
              </Button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default SemestersMgmt;
