import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Drawer as DrawerPrimitive } from 'vaul';
import type { LucideIcon } from 'lucide-react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { useLanguage } from '@/hooks/useLanguage';

export interface AppDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: LucideIcon;
  children?: React.ReactNode;
  /** أزرار ثابتة في الأسفل */
  footer?: React.ReactNode;
  /** عرض النافذة على الحاسوب */
  size?: 'sm' | 'md' | 'lg';
  /** يُجبر شكل النافذة الوسطى حتى على الهاتف (نادراً) */
  forceCentered?: boolean;
  className?: string;
  'data-testid'?: string;
}

const WIDTH = { sm: 'sm:max-w-sm', md: 'sm:max-w-md', lg: 'sm:max-w-2xl' } as const;

/**
 * النافذة الموحدة: رأس مثل PageHeader، زر الإغلاق في جهة النهاية، أزرار ثابتة في الأسفل.
 * على الهاتف (أقل من 768) تصبح لوحة من الأسفل (bottom sheet) تُسحب للإغلاق.
 */
export const AppDialog = ({
  open,
  onOpenChange,
  title,
  description,
  icon: Icon,
  children,
  footer,
  size = 'md',
  forceCentered,
  className,
  'data-testid': testId,
}: AppDialogProps) => {
  const isMobile = useIsMobile();
  const { t } = useLanguage();
  const sheet = isMobile && !forceCentered;

  const P = sheet ? DrawerPrimitive : DialogPrimitive;

  const header = (
    <div className="flex items-start gap-3 px-5 pb-3 pt-4 sm:px-6 sm:pt-6">
      {Icon && (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary">
          <Icon className="h-5 w-5" aria-hidden />
        </div>
      )}
      <div className="min-w-0 flex-1 pt-1">
        <P.Title className="font-display text-h3 font-bold text-foreground">{title}</P.Title>
        {description ? (
          <P.Description className="mt-0.5 text-body text-muted-foreground">{description}</P.Description>
        ) : (
          <P.Description className="sr-only">{typeof title === 'string' ? title : ''}</P.Description>
        )}
      </div>
      <P.Close
        aria-label={t('close')}
        className="-me-2 -mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X className="h-5 w-5" aria-hidden />
      </P.Close>
    </div>
  );

  const body = (
    <>
      {header}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4 sm:px-6">{children}</div>
      {footer && (
        <div className="flex gap-2 border-t border-border bg-card px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:justify-end sm:px-6 sm:pb-4 [&>*]:min-w-0 [&>*]:flex-1 sm:[&>*]:flex-none">
          {footer}
        </div>
      )}
    </>
  );

  if (sheet) {
    return (
      <DrawerPrimitive.Root open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
        <DrawerPrimitive.Portal>
          <DrawerPrimitive.Overlay className="fixed inset-0 z-dialog bg-overlay/70 backdrop-blur-sm" />
          <DrawerPrimitive.Content
            data-testid={testId}
            className={cn(
              // على الأجهزة اللوحية الصغيرة (iPad mini عمودياً) لا تمتد اللوحة على العرض كله
              'fixed inset-x-0 bottom-0 z-dialog mx-auto flex max-h-[92dvh] w-full flex-col rounded-t-panel border border-b-0 border-border bg-card text-card-foreground shadow-e3 outline-none sm:max-w-xl',
              className,
            )}
          >
            <div className="mx-auto mt-2.5 h-1.5 w-12 shrink-0 rounded-full bg-border" aria-hidden />
            {body}
          </DrawerPrimitive.Content>
        </DrawerPrimitive.Portal>
      </DrawerPrimitive.Root>
    );
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-dialog bg-overlay/70 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          data-testid={testId}
          className={cn(
            'fixed left-1/2 top-1/2 z-dialog flex max-h-[90dvh] w-[95%] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-panel border border-border bg-card text-card-foreground shadow-e3 outline-none duration-150 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
            WIDTH[size],
            className,
          )}
        >
          {body}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};

export default AppDialog;
