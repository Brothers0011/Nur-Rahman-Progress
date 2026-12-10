/**
 * أجزاء صفحة الإعدادات المشتركة بين الأدوار: الإطار، وصفوف البيانات، ونافذتا النص وكلمة المرور.
 */
import * as React from 'react';
import type { LucideIcon } from 'lucide-react';
import { Eye, EyeOff, Loader2, Settings } from 'lucide-react';
import { AppDialog, PageHeader, Panel } from '@/components/app';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useT } from '@/hooks/useLanguage';
import { cn } from '@/lib/utils';

export const SettingsFrame = ({
  description,
  onBack,
  children,
}: {
  description: string;
  onBack: () => void;
  children: React.ReactNode;
}) => {
  const t = useT();
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-6 md:space-y-6" data-testid="settings-page">
      <Panel>
        <PageHeader
          as="h1"
          icon={Settings}
          title={t('settings')}
          description={description}
          onBack={onBack}
          backLabel={t('backToDashboard')}
        />
      </Panel>
      {children}
    </div>
  );
};

/** لوحة فيها عنوان وقائمة صفوف */
export const SettingsSection = ({
  title,
  icon: Icon,
  children,
  testId,
}: {
  title: React.ReactNode;
  icon?: LucideIcon;
  children: React.ReactNode;
  testId?: string;
}) => (
  <Panel className="md:p-6" data-testid={testId}>
    <h2 className="mb-2 flex items-center gap-2 font-display text-h3 font-bold text-foreground">
      {Icon && <Icon className="h-5 w-5 text-primary" aria-hidden />}
      <span className="min-w-0 break-words">{title}</span>
    </h2>
    <dl className="divide-y divide-border">{children}</dl>
  </Panel>
);

/** صف واحد: أيقونة، والعنوان، والقيمة، وزر اختياري */
export const InfoRow = ({
  icon: Icon,
  label,
  value,
  action,
  hint,
}: {
  icon: LucideIcon;
  label: React.ReactNode;
  value?: React.ReactNode;
  action?: { label: string; onClick: () => void; testId?: string };
  hint?: React.ReactNode;
}) => (
  <div className="flex min-h-[64px] items-center gap-3 py-3">
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary">
      <Icon className="h-5 w-5" aria-hidden />
    </div>
    <div className="min-w-0 flex-1">
      <dt className="text-meta text-muted-foreground">{label}</dt>
      <dd className="break-words text-body font-semibold text-foreground">
        {value === undefined || value === null || value === '' ? '—' : value}
      </dd>
      {hint && <p className="mt-0.5 text-label text-muted-foreground">{hint}</p>}
    </div>
    {action && (
      <Button variant="secondary" className="h-11 shrink-0 px-4" onClick={action.onClick} data-testid={action.testId}>
        {action.label}
      </Button>
    )}
  </div>
);

const Footer = ({ busy, onCancel, submitLabel }: { busy: boolean; onCancel: () => void; submitLabel: string }) => {
  const t = useT();
  return (
    <>
      <Button type="button" variant="secondary" size="lg" onClick={onCancel} disabled={busy}>
        {t('cancel')}
      </Button>
      <Button type="submit" form="settings-dialog-form" variant="primary" size="lg" disabled={busy}>
        {busy && <Loader2 className="animate-spin" aria-hidden />}
        {submitLabel}
      </Button>
    </>
  );
};

/** نافذة تعديل نص واحد (الاسم، اسم المستخدم). onSubmit يرجع رسالة خطأ أو لا شيء */
export const TextFieldDialog = ({
  open,
  onOpenChange,
  title,
  icon,
  label,
  initial,
  note,
  uppercase,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  icon: LucideIcon;
  label: string;
  initial: string;
  note?: string;
  uppercase?: boolean;
  onSubmit: (value: string) => Promise<string | void>;
}) => {
  const t = useT();
  const [value, setValue] = React.useState(initial);
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setValue(initial);
      setError('');
    }
  }, [open, initial]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const err = await onSubmit(value.trim());
      if (err) setError(err);
      else onOpenChange(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppDialog
      open={open}
      onOpenChange={o => !busy && onOpenChange(o)}
      title={title}
      icon={icon}
      footer={<Footer busy={busy} onCancel={() => onOpenChange(false)} submitLabel={t('save')} />}
      data-testid="settings-text-dialog"
    >
      <form id="settings-dialog-form" onSubmit={submit} className="space-y-3">
        <Label htmlFor="settings-text">{label}</Label>
        <Input
          id="settings-text"
          dir="auto"
          value={value}
          autoFocus
          onChange={e => setValue(uppercase ? e.target.value.toUpperCase() : e.target.value)}
          className="h-12 text-lg"
          disabled={busy}
        />
        {note && <p className="rounded-control bg-warning/10 p-3 text-label text-foreground">{note}</p>}
        {error && (
          <p role="alert" className="text-label font-semibold text-danger">
            {error}
          </p>
        )}
      </form>
    </AppDialog>
  );
};

const PasswordInput = ({
  id,
  label,
  value,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  disabled: boolean;
}) => {
  const t = useT();
  const [show, setShow] = React.useState(false);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          autoComplete="new-password"
          onChange={e => onChange(e.target.value)}
          className="h-12 pe-12 text-lg"
          disabled={disabled}
        />
        <button
          type="button"
          onClick={() => setShow(s => !s)}
          aria-label={show ? t('setHidePassword') : t('setShowPassword')}
          className="absolute inset-y-0 end-0 inline-flex w-12 items-center justify-center text-muted-foreground hover:text-foreground"
        >
          {show ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
        </button>
      </div>
    </div>
  );
};

/** نافذة كلمة مرور جديدة: تتحقق من التطابق والطول ثم تستدعي onSubmit */
export const PasswordDialog = ({
  open,
  onOpenChange,
  title,
  icon,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  icon: LucideIcon;
  onSubmit: (password: string) => Promise<void>;
}) => {
  const t = useT();
  const [pw, setPw] = React.useState('');
  const [again, setAgain] = React.useState('');
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setPw('');
      setAgain('');
      setError('');
    }
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pw || !again) return setError(t('fillAllFields'));
    if (pw !== again) return setError(t('passwordsDoNotMatch'));
    if (pw.length < 6) return setError(t('authRequirement'));
    setBusy(true);
    setError('');
    try {
      await onSubmit(pw);
      onOpenChange(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setError(msg ? `${t('errorUpdatingPassword')}: ${msg}` : t('errorUpdatingPassword'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppDialog
      open={open}
      onOpenChange={o => !busy && onOpenChange(o)}
      title={title}
      icon={icon}
      description={t('authRequirement')}
      footer={<Footer busy={busy} onCancel={() => onOpenChange(false)} submitLabel={t('save')} />}
      data-testid="settings-password-dialog"
    >
      <form id="settings-dialog-form" onSubmit={submit} className="space-y-3">
        <PasswordInput id="settings-pw" label={t('newPasswordLabel')} value={pw} onChange={setPw} disabled={busy} />
        <PasswordInput id="settings-pw2" label={t('confirmPasswordLabel')} value={again} onChange={setAgain} disabled={busy} />
        <p role="alert" className={cn('min-h-[1.25rem] text-label font-semibold text-danger', !error && 'invisible')}>
          {error}
        </p>
      </form>
    </AppDialog>
  );
};
