import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { AppDialog, DashedNote, useConfirm } from '@/components/app';
import { Button } from '@/components/ui/button';
import { Loader2, RefreshCw, Trash2, Copy, QrCode, MessageCircle } from 'lucide-react';
import {
  HELPER_PERMISSIONS,
  buildHelperLoginUrl,
  endOfDay,
  helperLinkDay,
  helperLinkIsStale,
  helperUsernameFor,
  randomHelperPassword,
} from '@/utils/assistantAccess';
import { rotateHelperPassword, type HelperRow } from '@/utils/helperRotation';

interface Props {
  open: boolean;
  onClose: () => void;
  /** حلقات المعلم التي يراها المساعد */
  classNames: string[];
}

const invoke = async (body: any) => {
  const { data, error } = await supabase.functions.invoke('manage-user', { body });
  const err = error || (data?.error ? new Error(data.error) : null);
  if (err) throw err;
  return data;
};

const AssistantAccessDialog: React.FC<Props> = ({ open, onClose, classNames }) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [helper, setHelper] = useState<any>(null);
  const [qr, setQr] = useState('');
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const [confirm, confirmDialog] = useConfirm();

  const helperUsername = user?.username ? helperUsernameFor(user.username) : '';

  /** الرابط صالح حتى منتصف هذه الليلة فقط (قرار المعلم): يحمل وقت انتهائه، ويُسجَّل يوم إنشائه */
  const showQr = async (password: string) => {
    const url = buildHelperLoginUrl(window.location.origin, helperUsername, password, endOfDay());
    helperLinkDay.set(helperUsername);
    setLink(url);
    setQr(await QRCode.toDataURL(url, { width: 320, margin: 1, errorCorrectionLevel: 'M' }));
  };

  const loadHelper = async () => {
    setLoading(true);
    setError('');
    setQr('');
    try {
      const { data, error: err } = await supabase
        .from('teachers')
        .select('id, auth_user_id, username, password, classes')
        .eq('username', helperUsername)
        .maybeSingle();
      if (err) throw err;
      setHelper(data);
      // يوم جديد بعد رابط أمس من هذا الجهاز: كلمة جديدة وحدها، فلا يعمل رابط الأمس
      if (data && helperLinkIsStale(helperLinkDay.get(helperUsername))) {
        try {
          await showQr(await rotateHelperPassword(data as HelperRow, classNames));
          return;
        } catch (e) {
          console.warn('helper auto-rotate failed', e);
        }
      }
      if (data?.password) await showQr(data.password);
    } catch (e: any) {
      setError(e?.message || 'تعذر جلب حساب المساعد');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && helperUsername) loadHelper();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, helperUsername]);

  const friendlyError = (e: any) => {
    const msg = String(e?.message || '');
    if (msg.includes('non-2xx') || msg.toLowerCase().includes('forbidden') || msg.includes('permission'))
      return 'حسابك لا يملك صلاحية إنشاء حسابات المعلمين. اطلب من إدارة الموقع تفعيل صلاحية "إدارة المعلمين" لك، أو أن تنشئ حساب المساعد لك.';
    return msg || 'حدث خطأ';
  };

  const createHelper = async () => {
    setBusy(true);
    setError('');
    try {
      const password = randomHelperPassword();
      const res = await invoke({
        action: 'create',
        userType: 'teacher',
        userData: {
          username: helperUsername,
          password,
          additionalFields: {
            name: `مساعد ${user?.name || user?.first_name || ''}`.trim(),
            classes: classNames,
            password_changed: true,
            ...HELPER_PERMISSIONS,
          },
        },
      });
      setHelper(res?.data || { username: helperUsername });
      await showQr(password);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  /** كلمة مرور جديدة: الرمز القديم لا يعود صالحاً لأي دخول جديد */
  const rotate = async () => {
    if (!helper?.id) return;
    const ok = await confirm({
      title: 'رمز دخول جديد؟',
      description: 'سيتوقف الرمز القديم عن العمل لأي دخول جديد.',
      confirmLabel: 'رمز جديد',
    });
    if (!ok) return;
    setBusy(true);
    setError('');
    try {
      await showQr(await rotateHelperPassword({ ...helper, username: helperUsername }, classNames));
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  /** حذف الحساب يُخرج كل المساعدين فوراً من كل الأجهزة */
  const remove = async () => {
    if (!helper?.id) return;
    const ok = await confirm({
      title: 'إيقاف المساعد؟',
      description: 'يُحذف حساب المساعد، ويخرج كل من دخل به من كل الأجهزة فوراً.',
      confirmLabel: 'إيقاف المساعد',
      tone: 'danger',
    });
    if (!ok) return;
    setBusy(true);
    setError('');
    try {
      await invoke({ action: 'delete', userType: 'teacher', recordId: helper.id, authUserId: helper.auth_user_id });
      setHelper(null);
      setQr('');
      setLink('');
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const sendOnWhatsApp = () =>
    window.open(
      `https://wa.me/?text=${encodeURIComponent(
        `السلام عليكم، هذا رابط الدخول إلى سجلات حلقتي في موقع نور الرحمن لتسجيل التسميع:\n${link}\n(لا ترسله لغيرك)`,
      )}`,
      '_blank',
    );

  return (
    <>
      <AppDialog
        open={open}
        onOpenChange={o => !o && onClose()}
        icon={QrCode}
        title="دخول الأستاذ المساعد"
        description={`حلقاتك: ${classNames.join('، ') || 'لا توجد حلقات'}`}
        data-testid="assistant-dialog"
        footer={
          helper && !loading ? (
            <>
              <Button variant="secondary" size="lg" disabled={busy} onClick={rotate}>
                <RefreshCw aria-hidden />
                رمز جديد
              </Button>
              <Button variant="danger-outline" size="lg" disabled={busy} onClick={remove}>
                <Trash2 aria-hidden />
                إيقاف المساعد
              </Button>
            </>
          ) : undefined
        }
      >
        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-7 w-7 animate-spin text-primary" aria-label={t('loading')} />
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-body text-muted-foreground">
              المساعد يمسح الرمز بكاميرا جواله (أو يفتح الرابط الذي ترسله له على واتساب إن كان بعيداً) فيدخل مباشرة إلى حلقاتك. يستطيع
              تسجيل الحضور والتسميع والنقاط في شاشة التسميع فقط، ولا يرى بقية أقسام الموقع.
            </p>

            {qr ? (
              <div className="flex flex-col items-center gap-3">
                {/* خلفية الرمز بيضاء دائماً حتى تقرأه الكاميرا في النمطين */}
                <div className="rounded-card border border-border bg-qr-bg p-3 shadow-paper">
                  <img src={qr} alt="رمز دخول المساعد" className="h-56 w-56" data-testid="helper-qr" />
                </div>
                <div className="grid w-full grid-cols-2 gap-2">
                  <Button variant="whatsapp" size="lg" onClick={sendOnWhatsApp}>
                    <MessageCircle aria-hidden />
                    إرسال على واتساب
                  </Button>
                  <Button variant="secondary" size="lg" onClick={() => navigator.clipboard.writeText(link)}>
                    <Copy aria-hidden />
                    نسخ الرابط
                  </Button>
                </div>
              </div>
            ) : helper ? (
              <DashedNote>الحساب موجود. اضغط "رمز جديد" لعرض رمز الدخول.</DashedNote>
            ) : (
              <Button size="lg" className="w-full" disabled={busy} onClick={createHelper}>
                {busy ? <Loader2 className="animate-spin" aria-label={t('loading')} /> : 'إنشاء حساب المساعد وعرض الرمز'}
              </Button>
            )}

            {error && (
              <p role="alert" className="rounded-control border border-danger/30 bg-danger/10 p-3 text-body text-danger">
                {error}
              </p>
            )}

            {qr && (
              <p className="rounded-control bg-primary-soft px-3 py-2 text-meta text-primary" data-testid="helper-expiry">
                {t('helperLinkUntil')}
              </p>
            )}
            <p className="text-meta text-muted-foreground">
              "رمز جديد" يمنع أي دخول جديد بالرمز القديم. "إيقاف المساعد" يُخرج كل من دخل به فوراً.
            </p>
          </div>
        )}
      </AppDialog>
      {confirmDialog}
    </>
  );
};

export default AssistantAccessDialog;
