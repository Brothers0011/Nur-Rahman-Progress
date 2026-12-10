import * as React from 'react';
import * as AlertPrimitive from '@radix-ui/react-alert-dialog';
import { AlertTriangle, HelpCircle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';
import { useLanguage } from '@/hooks/useLanguage';

export interface ConfirmOptions {
  title: React.ReactNode;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** danger للحذف والإيقاف (زر طوبي محدد)، primary لغيره */
  tone?: 'danger' | 'primary';
}

export interface ConfirmDialogProps extends ConfirmOptions {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** يمكن أن تكون async: يبقى الزر في حالة انتظار حتى تنتهي */
  onConfirm: () => void | Promise<void>;
}

/** بديل confirm() الأصلي في المتصفح: نافذة وسطى بلغة الموقع وشكله. */
export const ConfirmDialog = ({
  open,
  onOpenChange,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel,
  tone = 'primary',
}: ConfirmDialogProps) => {
  const { t } = useLanguage();
  const [busy, setBusy] = React.useState(false);
  const Icon = tone === 'danger' ? AlertTriangle : HelpCircle;

  const handleConfirm = async (e: React.MouseEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AlertPrimitive.Root open={open} onOpenChange={o => !busy && onOpenChange(o)}>
      <AlertPrimitive.Portal>
        <AlertPrimitive.Overlay className="fixed inset-0 z-dialog bg-overlay/70 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <AlertPrimitive.Content className="fixed left-1/2 top-1/2 z-dialog w-[92%] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-panel border border-border bg-card p-5 text-card-foreground shadow-e3 outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 sm:p-6">
          <div className="flex items-start gap-3">
            <div
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-control',
                tone === 'danger' ? 'bg-danger/10 text-danger' : 'bg-primary-soft text-primary',
              )}
            >
              <Icon className="h-5 w-5" aria-hidden />
            </div>
            <div className="min-w-0 flex-1 pt-1">
              <AlertPrimitive.Title className="font-display text-h3 font-bold text-foreground">{title}</AlertPrimitive.Title>
              {description && (
                <AlertPrimitive.Description className="mt-1 text-body text-muted-foreground">{description}</AlertPrimitive.Description>
              )}
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <AlertPrimitive.Cancel disabled={busy} className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'px-3')}>
              {cancelLabel || t('cancel')}
            </AlertPrimitive.Cancel>
            <AlertPrimitive.Action
              disabled={busy}
              onClick={handleConfirm}
              className={cn(
                buttonVariants({ variant: tone === 'danger' ? 'danger-outline' : 'primary', size: 'lg' }),
                'px-3',
                tone === 'danger' && 'border-danger bg-danger/10',
              )}
            >
              {busy ? (
                <>
                  <Loader2 className="animate-spin" aria-hidden />
                  <span className="sr-only">{t('loading')}</span>
                </>
              ) : (
                confirmLabel || t('confirm')
              )}
            </AlertPrimitive.Action>
          </div>
        </AlertPrimitive.Content>
      </AlertPrimitive.Portal>
    </AlertPrimitive.Root>
  );
};

export default ConfirmDialog;
