import * as React from 'react';
import { ConfirmDialog, type ConfirmOptions } from './ConfirmDialog';

/**
 * لاستبدال confirm() بسطر واحد:
 *   const [confirm, confirmDialog] = useConfirm();
 *   if (!(await confirm({ title: '...', tone: 'danger' }))) return;
 *   ... ثم ضع {confirmDialog} في ما تعرضه الشاشة.
 *
 * سؤال جديد وهو مفتوح يُجيب السابق بـ"لا". النص يبقى ظاهراً أثناء حركة الإغلاق.
 */
export const useConfirm = (): [(opts: ConfirmOptions) => Promise<boolean>, React.ReactElement] => {
  const [open, setOpen] = React.useState(false);
  const [opts, setOpts] = React.useState<ConfirmOptions>({ title: '' });
  const resolver = React.useRef<((v: boolean) => void) | null>(null);

  const settle = React.useCallback((v: boolean) => {
    resolver.current?.(v);
    resolver.current = null;
  }, []);

  const confirm = React.useCallback(
    (o: ConfirmOptions) =>
      new Promise<boolean>(resolve => {
        settle(false);
        resolver.current = resolve;
        setOpts(o);
        setOpen(true);
      }),
    [settle],
  );

  const element = (
    <ConfirmDialog
      {...opts}
      open={open}
      onConfirm={() => settle(true)}
      onOpenChange={o => {
        if (!o) {
          settle(false);
          setOpen(false);
        }
      }}
    />
  );
  return [confirm, element];
};
