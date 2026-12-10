import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog';
import { sanitizeInput } from '@/utils/security';
import { useLanguage } from '@/hooks/useLanguage';
import { createNotification } from '@/hooks/useNotifications';
import { supabase } from '@/integrations/supabase/client';
import { useConfirm } from '@/components/app';
import { useToast } from '@/hooks/use-toast';

// الكود يكتب اسم الجدول بحرف كبير كما في القاعدة الحية، بينما الأنواع المولّدة تكتبه بحرف صغير.
// لم يُغيَّر الاسم الفعلي حتى يتأكد مسؤول القاعدة منه (انظر docs/program/audit/engineering.md، B2).
const PERMISSION_TABLE = 'Permission_requests' as 'permission_requests';

const PermissionForm = ({ user }) => {
  const { t, language } = useLanguage();
  const [confirm, confirmDialog] = useConfirm();
  const { toast } = useToast();
  const [reasonType, setReasonType] = useState('illness');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [debugInfo, setDebugInfo] = useState('');
  const [requests, setRequests] = useState([]);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [currentEdit, setCurrentEdit] = useState(null);

  const fetchRequests = async () => {
    if (!user?.username) return;
    try {
      const { data, error } = await supabase
        .from(PERMISSION_TABLE)
        .select('*')
        .eq('student_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setRequests(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [user]);

  const handleSubmit = async () => {
    if (!user?.username) {
      setMessage({ type: 'error', text: t('userNotFound') });
      setDebugInfo('Error: user or user.id is undefined');
      return;
    }

    if (!description.trim() || description.trim().length < 10) {
      setMessage({ type: 'error', text: t('minCharError') });
      return;
    }

    setLoading(true);
    setMessage({ type: '', text: '' });
    setDebugInfo('');

    try {
      if (currentEdit) {
        // تعديل الطلب في الـ Dialog
        const { error } = await supabase
          .from(PERMISSION_TABLE)
          .update({
            reason_type: sanitizeInput(reasonType),
            description: sanitizeInput(description.trim())
          })
          .eq('id', currentEdit.id);
        if (error) throw error;
        setMessage({ type: 'success', text: t('editSuccess') });
        setEditDialogOpen(false);
        setCurrentEdit(null);
      } else {
        // التحقق من وجود طلب قيد الانتظار
        const { data: pendingRequests, error: checkError } = await supabase
          .from(PERMISSION_TABLE)
          .select('*')
          .eq('student_id', user.id)
          .eq('status', 'pending');

        if (checkError) throw checkError;

        if (pendingRequests && pendingRequests.length > 0) {
          setMessage({ type: 'error', text: t('pendingRequestError') });
          setLoading(false);
          return;
        }

        // إرسال طلب جديد
        const { data, error } = await supabase
          .from(PERMISSION_TABLE)
          .insert([{
            student_id: user.id,
            reason_type: sanitizeInput(reasonType),
            description: sanitizeInput(description.trim()),
            status: 'pending'
          }])
          .select();
        if (error) throw error;
        
        // Notify all administrators/teachers with management permissions
        await createNotification({
          user_id: null, 
          target_role: 'teacher',
          target_class: null,
          title: language === 'Ar' ? 'طلب إذن جديد' : 'New Permission Request',
          message: `${user.name || user.first_name}: ${description.substring(0, 50)}...`,
          type: 'permission',
          section_id: 'PermissionFormmgmt'
        });

        setMessage({ type: 'success', text: t('sendSuccess') });
      }

      setDescription('');
      setReasonType('illness');
      fetchRequests();
    } catch (error) {
      console.error(error);
      setMessage({ type: 'error', text: t('errorSending') });
      setDebugInfo(JSON.stringify(error, null, 2));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setDescription('');
    setReasonType('illness');
    setMessage({ type: '', text: '' });
    setDebugInfo('');
    setCurrentEdit(null);
  };

  const openEditDialog = (req) => {
    setCurrentEdit(req);
    setReasonType(req.reason_type);
    setDescription(req.description);
    setEditDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (!(await confirm({ title: t('confirmDeleteRequest'), description: t('dlgCannotUndo'), tone: 'danger', confirmLabel: t('delete') }))) return;
    try {
      const { error } = await supabase.from(PERMISSION_TABLE).delete().eq('id', id);
      if (error) throw error;
      setRequests((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      console.error(err);
      toast({ title: t('error'), variant: 'destructive' });
    }
  };

  const getReasonLabel = (type) => {
    switch (type) {
      case 'illness': return t('illness');
      case 'emergency': return t('emergency');
      case 'personal': return t('personal');
      case 'academic': return t('academic');
      default: return type;
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'pending': return t('pending');
      case 'approved': return t('approved');
      case 'rejected': return t('rejected');
      default: return status;
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-6 bg-card dark:bg-card/95 rounded-lg shadow-lg border border-border">
{confirmDialog}

      <div className={`space-y-4 ${language === 'Ar' ? 'text-right' : 'text-left'}`}>
        {/* نموذج الإرسال */}
        <div>
          <label className="block text-sm font-medium mb-2 text-foreground">{t('reasonType')}</label>
          <select
            value={reasonType}
            onChange={(e) => setReasonType(e.target.value)}
            className="select-radio-style text-sm"
            disabled={loading}
          >
            <option value="illness">{t('illness')}</option>
            <option value="emergency">{t('emergency')}</option>
            <option value="personal">{t('personal')}</option>
            <option value="academic">{t('academic')}</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2 text-foreground">
            {t('description')}
            <span className={`text-xs text-muted-foreground ${language === 'Ar' ? 'mr-2' : 'ml-2'}`}>
              ({description.length}/500 {language === 'Ar' ? 'حرف' : 'chars'})
            </span>
          </label>
          <Textarea
            placeholder={t('description') + '...'}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={loading}
            className="min-h-[120px] resize-none focus:ring-primary focus:border-primary"
            maxLength={500}
          />
        </div>

        <div className="flex gap-2">
          <Button onClick={handleSubmit} disabled={loading || description.trim().length < 10} className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90">
            {loading ? t('sending') : t('submitRequest')}
          </Button>
          <Button variant="outline" onClick={handleReset} disabled={loading} className="flex-1 border-primary/20 hover:bg-primary/10 hover:text-primary">
            {t('reset')}
          </Button>
        </div>

        {message.text && (
          <Alert variant={message.type === 'success' ? 'default' : 'destructive'} className={message.type === 'success' ? 'border-primary/50 bg-primary/10 text-primary-foreground' : ''}>
            {message.type === 'success' ? <CheckCircle2 className="h-4 w-4 text-primary" /> : <AlertCircle className="h-4 w-4" />}
            <AlertDescription className={`${language === 'Ar' ? 'text-right' : 'text-left'} text-foreground`}>{message.text}</AlertDescription>
          </Alert>
        )}

        {debugInfo && (
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              <pre className={`text-xs whitespace-pre-wrap ${language === 'Ar' ? 'text-right' : 'text-left'} mt-2 bg-muted p-2 rounded text-foreground`}>
                {debugInfo}
              </pre>
            </AlertDescription>
          </Alert>
        )}

        {/* عرض الطلبات الخاصة بالمستخدم */}
        <div className="mt-6">
          <h3 className={`text-xl font-semibold mb-4 ${language === 'Ar' ? 'text-right' : 'text-left'} text-foreground`}>{t('previousRequests')}</h3>
          {requests.length === 0 ? (
            <p className={`${language === 'Ar' ? 'text-right' : 'text-left'} text-muted-foreground`}>{t('noRequests')}</p>
          ) : (
            <ul className={`space-y-2 ${language === 'Ar' ? 'text-right' : 'text-left'}`}>
              {requests.map((req) => (
                <li key={req.id} className="border border-border rounded p-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 bg-card/50">
                  <div className="text-foreground">
                    <p><strong>{t('reason')}:</strong> {getReasonLabel(req.reason_type)}</p>
                    <p><strong className={`${language === 'Ar' ? 'ml-1' : 'mr-1'}`}>{t('description')}:</strong><span className="text-muted-foreground">{req.description}</span></p>
                    <p><strong>{t('requestStatus')}:</strong> {getStatusLabel(req.status)}</p>
                  </div>
                  <div className="flex gap-2 self-end sm:self-center w-full sm:w-auto">
                    <Button size="sm" variant="outline" onClick={() => openEditDialog(req)} className="flex-1 sm:flex-none">{t('edit')}</Button>
                    <Button size="sm" variant="destructive" onClick={() => handleDelete(req.id)} className="flex-1 sm:flex-none">{t('delete')}</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Dialog للتعديل */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-md bg-card border-border">
            <DialogHeader>
              <DialogTitle className={`text-foreground ${language === 'Ar' ? 'text-right' : 'text-left'}`}>{t('editRequest')}</DialogTitle>
            </DialogHeader>
            <div className={`space-y-4 mt-2 ${language === 'Ar' ? 'text-right' : 'text-left'}`}>
              <div>
                <label className="block text-sm font-medium mb-2 text-foreground">{t('reasonType')}</label>
                <select
                  value={reasonType}
                  onChange={(e) => setReasonType(e.target.value)}
                  className="select-radio-style text-sm"
                  disabled={loading}
                >
                  <option value="illness">{t('illness')}</option>
                  <option value="emergency">{t('emergency')}</option>
                  <option value="personal">{t('personal')}</option>
                  <option value="academic">{t('academic')}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 text-foreground">{t('description')}</label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={loading}
                  className="min-h-[120px] resize-none focus:ring-primary focus:border-primary"
                  maxLength={500}
                />
              </div>
            </div>
            <DialogFooter className="flex justify-between mt-4 gap-2">
              <Button variant="outline" onClick={() => setEditDialogOpen(false)} className="flex-1">{t('cancel')}</Button>
              <Button onClick={handleSubmit} disabled={loading || description.trim().length < 10} className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90">
                {loading ? t('updating') : t('update')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default PermissionForm;
