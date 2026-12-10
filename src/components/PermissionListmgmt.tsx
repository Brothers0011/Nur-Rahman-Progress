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
import { Trash2, FileText, CheckCircle2, XCircle, Eye, RefreshCw } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import { useToast } from '@/hooks/use-toast';
import { createNotification } from '@/hooks/useNotifications';
import { motion, AnimatePresence } from 'framer-motion';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useConfirm } from '@/components/app';

interface PermissionRequest {
  id: string;
  student_id: number;
  reason_type: string;
  description: string;
  status: string;
  created_at: string;
  students?: {
    first_name: string;
    last_name: string;
    username: string;
  };
}

const PermissionListmgmt = () => {
  const { t, language } = useLanguage();
  const [confirm, confirmDialog] = useConfirm();
  const { toast } = useToast();
  const [requests, setRequests] = useState<PermissionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedRequest, setSelectedRequest] = useState<PermissionRequest | null>(null);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      // Fetch requests and students separately to avoid relationship/schema cache issues
      const [requestsRes, studentsRes] = await Promise.all([
        supabase
          .from('Permission_requests' as any)
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('students')
          .select('id, first_name, last_name, username')
      ]);

      if (requestsRes.error) throw requestsRes.error;
      if (studentsRes.error) throw studentsRes.error;

      const studentsMap = new Map(studentsRes.data.map(s => [s.id, s]));

      const combinedData = requestsRes.data.map((req: any) => ({
        ...req,
        students: studentsMap.get(req.student_id)
      }));

      setRequests(combinedData as any || []);
    } catch (err: any) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const updateStatus = async (id: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('Permission_requests' as any)
        .update({ status: newStatus })
        .eq('id', id);

      if (error) throw error;

      toast({
        title: t('saveSuccess'),
        description: t('statusUpdated')
      });

      // Send notification to student
      const req = requests.find(r => r.id === id);
      if (req) {
        const statusText = newStatus === 'approved' ? (language === 'Ar' ? 'مقبول' : 'Approved') : (language === 'Ar' ? 'مرفوض' : 'Rejected');
        const msg = language === 'Ar' ? `تم تحديث حالة طلب الإذن إلى: ${statusText}` : `Permission request status updated to: ${statusText}`;
        
        await createNotification({
          user_id: req.student_id as any,
          title: language === 'Ar' ? 'تحديث طلب الإذن' : 'Permission Request Update',
          message: msg,
          type: 'permission',
          section_id: 'permissions'
        });
      }

      setRequests((prev) =>
        prev.map((req) => (req.id === id ? { ...req, status: newStatus } : req))
      );
      if (selectedRequest?.id === id) {
        setSelectedRequest({ ...selectedRequest, status: newStatus });
      }
    } catch (err: any) {
      toast({
        title: t('error'),
        description: err.message,
        variant: 'destructive'
      });
    }
  };

  const deleteRequest = async (id: string) => {
    if (!(await confirm({ title: t('confirmDeleteRequest'), description: t('dlgCannotUndo'), tone: 'danger', confirmLabel: t('delete') }))) return;
    try {
      const { error } = await supabase
        .from('Permission_requests' as any)
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({ title: t('deleteSuccess') });
      setRequests((prev) => prev.filter((req) => req.id !== id));
    } catch (err: any) {
      toast({
        title: t('error'),
        description: err.message,
        variant: 'destructive'
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <span className="px-3 py-1 rounded-full bg-yellow-500/10 text-yellow-500 text-xs font-bold border border-yellow-500/20">{t('pending')}</span>;
      case 'approved':
      case 'مقبول':
        return <span className="px-3 py-1 rounded-full bg-green-500/10 text-green-500 text-xs font-bold border border-green-500/20">{t('approved')}</span>;
      case 'rejected':
      case 'مرفوض':
        return <span className="px-3 py-1 rounded-full bg-red-500/10 text-red-500 text-xs font-bold border border-red-500/20">{t('rejected')}</span>;
      default:
        return <span className="px-3 py-1 rounded-full bg-gray-500/10 text-gray-500 text-xs font-bold border border-gray-500/20">{status}</span>;
    }
  };

  const getReasonText = (type: string) => {
    const reasons: any = {
      illness: t('illness'),
      emergency: t('emergency'),
      personal: t('personal'),
      academic: t('academic')
    };
    return reasons[type] || type;
  };

  return (
    <div className="space-y-6">
      {confirmDialog}
      <Card className="bg-card/40 backdrop-blur-xl border border-white/10 shadow-2xl overflow-hidden rounded-[2.5rem]">
        <CardContent className="p-8">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-8">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <FileText className="w-8 h-8 text-primary" />
                </div>
                <h2 className="text-3xl font-extrabold font-ibm text-foreground">{t('permissionsManagementTitle')}</h2>
              </div>

              <Button
                variant="outline"
                className="rounded-2xl border-white/10 bg-white/5 hover:bg-white/10 h-11 px-4"
                onClick={fetchRequests}
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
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
          ) : requests.length === 0 ? (
            <div className="text-center py-20 text-muted-foreground bg-white/5 rounded-3xl border border-dashed border-white/10">
              <p className="text-xl">{t('noRequests')}</p>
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
                        <TableHead className={`${language === 'Ar' ? 'text-right' : 'text-left'} px-6 py-4 font-bold text-foreground/70`}>{t('studentName')}</TableHead>
                        <TableHead className={`${language === 'Ar' ? 'text-right' : 'text-left'} px-6 py-4 font-bold text-foreground/70`}>{t('reason')}</TableHead>
                        <TableHead className="text-center px-6 py-4 font-bold text-foreground/70">{t('requestStatus')}</TableHead>
                        <TableHead className="text-center px-6 py-4 font-bold text-foreground/70">{t('actions')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {requests.map((req, index) => (
                        <TableRow key={req.id} className="border-white/10 transition-colors group">
                          <TableCell className="px-6 py-4 text-center font-bold text-primary/50">
                            {index + 1}
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <div className="font-bold text-foreground group-hover:text-primary transition-colors">
                              {req.students ? `${req.students.first_name} ${req.students.last_name}` : `ID: ${req.student_id}`}
                            </div>
                            <div className="text-xs text-muted-foreground opacity-70">
                              {req.students?.username || '-'}
                            </div>
                          </TableCell>
                          <TableCell className="px-6 py-4 font-medium">
                            {getReasonText(req.reason_type)}
                          </TableCell>
                          <TableCell className="px-6 py-4 text-center">
                            {getStatusBadge(req.status)}
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <div className="flex justify-center items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-9 px-3 rounded-xl hover:bg-white/10 border border-transparent hover:border-white/10 flex items-center gap-2 transition-all"
                                onClick={() => setSelectedRequest(req)}
                              >
                                <Eye className="w-4 h-4 text-cyan-400" />
                                <span className="text-xs">{language === 'Ar' ? 'التفاصيل' : 'Details'}</span>
                              </Button>

                              <div className="w-px h-4 bg-white/10 mx-1" />

                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-9 h-9 rounded-xl hover:text-green-500 hover:bg-green-500/10"
                                onClick={() => updateStatus(req.id, 'approved')}
                                disabled={req.status === 'approved' || req.status === 'مقبول'}
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-9 h-9 rounded-xl hover:text-red-500 hover:bg-red-500/10"
                                onClick={() => updateStatus(req.id, 'rejected')}
                                disabled={req.status === 'rejected' || req.status === 'مرفوض'}
                              >
                                <XCircle className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-9 h-9 rounded-xl hover:text-red-600 hover:bg-red-600/10"
                                onClick={() => deleteRequest(req.id)}
                              >
                                <Trash2 className="w-4 h-4" />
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
                {requests.map((req, index) => (
                  <div key={req.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col gap-4 animate-fade-in shadow-sm">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20 font-bold text-primary">
                          {index + 1}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-bold text-foreground">
                            {req.students ? `${req.students.first_name} ${req.students.last_name}` : `ID: ${req.student_id}`}
                          </span>
                          <span className="text-[10px] text-muted-foreground font-mono">@{req.students?.username || '-'}</span>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-8 h-8 rounded-lg hover:text-cyan-400 hover:bg-cyan-500/10"
                          onClick={() => setSelectedRequest(req)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-8 h-8 rounded-lg hover:text-red-600 hover:bg-red-600/10"
                          onClick={() => deleteRequest(req.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 items-center">
                      <div className="space-y-1">
                        <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">{t('reason')}</span>
                        <div className="text-sm font-medium">{getReasonText(req.reason_type)}</div>
                      </div>
                      <div className={`flex flex-col ${language === 'Ar' ? 'items-start' : 'items-end'} gap-1`}>
                        <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">{t('requestStatus')}</span>
                        {getStatusBadge(req.status)}
                      </div>
                    </div>

                    <div className="flex gap-2 pt-1">
                      <Button
                        variant="outline"
                        className="flex-1 h-9 rounded-xl border-green-500/20 text-green-500 bg-green-500/5 hover:bg-green-500 hover:text-white transition-all text-xs font-bold"
                        onClick={() => updateStatus(req.id, 'approved')}
                        disabled={req.status === 'approved' || req.status === 'مقبول'}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 me-2" />
                        {t('approved')}
                      </Button>
                      <Button
                        variant="outline"
                        className="flex-1 h-9 rounded-xl border-red-500/20 text-red-500 bg-red-500/5 hover:bg-red-500 hover:text-white transition-all text-xs font-bold"
                        onClick={() => updateStatus(req.id, 'rejected')}
                        disabled={req.status === 'rejected' || req.status === 'مرفوض'}
                      >
                        <XCircle className="w-3.5 h-3.5 me-2" />
                        {t('rejected')}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Details Dialog */}
      <Dialog open={!!selectedRequest} onOpenChange={(open) => !open && setSelectedRequest(null)}>
        <DialogContent className="max-w-md backdrop-blur-2xl bg-card/90 border-white/10 rounded-[2rem]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold font-ibm text-center mb-4">
              {t('requestDetails')}
            </DialogTitle>
          </DialogHeader>

          {selectedRequest && (
            <div className="space-y-6">
              <div className="flex items-center gap-4 bg-white/5 p-4 rounded-3xl border border-white/10">
                <div className="w-12 h-12 rounded-2xl bg-primary/20 flex items-center justify-center font-bold text-primary">
                  {selectedRequest.students?.first_name?.[0] || 'S'}
                </div>
                <div>
                  <div className="font-bold text-lg">
                    {selectedRequest.students ? `${selectedRequest.students.first_name} ${selectedRequest.students.last_name}` : 'Student'}
                  </div>
                  <div className="text-sm text-muted-foreground">@{selectedRequest.students?.username}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground block px-2">{t('reason')}</span>
                  <div className="p-3 bg-white/5 rounded-2xl border border-white/10 font-medium capitalize">
                    {getReasonText(selectedRequest.reason_type)}
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground block px-2">{t('requestStatus')}</span>
                  <div className="flex justify-center p-2 bg-white/5 rounded-2xl border border-white/10">
                    {getStatusBadge(selectedRequest.status)}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs text-muted-foreground block px-2">{t('description')}</span>
                <div className="p-4 bg-white/5 rounded-2xl border border-white/10 text-sm leading-relaxed whitespace-pre-wrap min-h-[100px]">
                  {selectedRequest.description}
                </div>
              </div>

              <div className="flex justify-between items-center px-2 text-xs text-muted-foreground">
                <span>{t('requestDate')}:</span>
                <span>{new Date(selectedRequest.created_at).toLocaleString(language === 'Ar' ? 'ar-EG' : 'en-US')}</span>
              </div>

              <DialogFooter className="flex flex-col sm:flex-row gap-2">
                <Button
                  variant="ghost"
                  className="rounded-2xl hover:bg-white/10 flex-1 h-12"
                  onClick={() => setSelectedRequest(null)}
                >
                  {t('back')}
                </Button>

                {selectedRequest.status === 'pending' && (
                  <>
                    <Button
                      className="bg-red-500 hover:bg-red-600 text-white rounded-2xl flex-1 h-12"
                      onClick={() => updateStatus(selectedRequest.id, 'rejected')}
                    >
                      <XCircle className="w-4 h-4 me-2" />
                      {t('rejected')}
                    </Button>
                    <Button
                      className="bg-green-500 hover:bg-green-600 text-white rounded-2xl flex-1 h-12"
                      onClick={() => updateStatus(selectedRequest.id, 'approved')}
                    >
                      <CheckCircle2 className="w-4 h-4 me-2" />
                      {t('approved')}
                    </Button>
                  </>
                )}
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PermissionListmgmt;

