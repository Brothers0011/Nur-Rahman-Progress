import * as React from 'react';
import * as AlertPrimitive from '@radix-ui/react-alert-dialog';
import { KeyRound } from 'lucide-react';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLanguage } from '@/hooks/useLanguage';

export interface PromptOptions {
  title: React.ReactNode;
  description?: React.ReactNode;
  placeholder?: string;
  /** password يخفي ما يُكتب */
  type?: 'text' | 'password';
  confirmLabel?: string;
  tone?: 'danger' | 'primary';
}

/**
 * بديل prompt() الأصلي في المتصفح: نافذة بشكل ConfirmDialog فيها حقل واحد.
 *   const [ask, promptDialog] = usePrompt();
 *   const value = await ask({ title: '...' });   // null عند الإلغاء
 *   ... ثم ضع {promptDialog} في ما تعرضه الشاشة.
 */
export const usePrompt = (): [(opts: PromptOptions) => Promise<string | null>, React.ReactElement] => {
  const { t } = useLanguage();
  const [open, setOpen] = React.useState(false);
  const [opts, setOpts] = React.useState<PromptOptions>({ title: '' });
  const [value, setValue] = React.useState('');
  const resolver = React.useRef<((v: string | null) => void) | null>(null);

  const settle = React.useCallback((v: string | null) => {
    resolver.current?.(v);
    resolver.current = null;
  }, []);

  const ask = React.useCallback(
    (o: PromptOptions) =>
      new Promise<string | null>(resolve => {
        settle(null);
        resolver.current = resolve;
        setOpts(o);
        setValue('');
        setOpen(true);
      }),
    [settle],
  );

  const submit = (e?: React.FormEvent | React.MouseEvent) => {
    e?.preventDefault();
    settle(value);
    setOpen(false);
  };

  const tone = opts.tone ?? 'primary';

  const element = (
    <AlertPrimitive.Root
      open={open}
      onOpenChange={o => {
        if (!o) {
          settle(null);
          setOpen(false);
        }
      }}
    >
      <AlertPrimitive.Portal>
        <AlertPrimitive.Overlay className="fixed inset-0 z-dialog bg-overlay/70 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <AlertPrimitive.Content className="fixed left-1/2 top-1/2 z-dialog w-[92%] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-panel border border-border bg-card p-5 text-card-foreground shadow-e3 outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 sm:p-6">
          <form onSubmit={submit}>
            <div className="flex items-start gap-3">
              <div
                className={cn(
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-control',
                  tone === 'danger' ? 'bg-danger/10 text-danger' : 'bg-primary-soft text-primary',
                )}
              >
                <KeyRound className="h-5 w-5" aria-hidden />
              </div>
              <div className="min-w-0 flex-1 pt-1">
                <AlertPrimitive.Title className="font-display text-h3 font-bold text-foreground">{opts.title}</AlertPrimitive.Title>
                {opts.description && (
                  <AlertPrimitive.Description className="mt-1 text-body text-muted-foreground">{opts.description}</AlertPrimitive.Description>
                )}
              </div>
            </div>
            <Input
              autoFocus
              dir="auto"
              type={opts.type ?? 'text'}
              value={value}
              placeholder={opts.placeholder}
              aria-label={typeof opts.title === 'string' ? opts.title : undefined}
              onChange={e => setValue(e.target.value)}
              className="mt-4 h-12 text-lg"
              data-testid="prompt-input"
            />
            <div className="mt-5 grid grid-cols-2 gap-2">
              <AlertPrimitive.Cancel type="button" className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'px-3')}>
                {t('cancel')}
              </AlertPrimitive.Cancel>
              <button
                type="submit"
                disabled={!value.trim()}
                className={cn(
                  buttonVariants({ variant: tone === 'danger' ? 'danger-outline' : 'primary', size: 'lg' }),
                  'px-3',
                  tone === 'danger' && 'border-danger bg-danger/10',
                )}
              >
                {opts.confirmLabel || t('confirm')}
              </button>
            </div>
          </form>
        </AlertPrimitive.Content>
      </AlertPrimitive.Portal>
    </AlertPrimitive.Root>
  );
  return [ask, element];
};

export default usePrompt;
