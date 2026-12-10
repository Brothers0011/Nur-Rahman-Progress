import * as React from 'react';
import type { LucideIcon } from 'lucide-react';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/hooks/useLanguage';

export interface PageHeaderProps {
  /** أيقونة القسم (من lucide) داخل مربع 48 */
  icon?: LucideIcon;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** أزرار في جهة النهاية (يسار الصفحة العربية) */
  actions?: React.ReactNode;
  /** يُظهر زر رجوع قبل الأيقونة */
  onBack?: () => void;
  backLabel?: string;
  className?: string;
  /** مستوى العنوان (h1 للصفحة، h2 داخل لوحة) */
  as?: 'h1' | 'h2';
}

/** رأس كل شاشة: مربع أيقونة + عنوان بخط النسخ + وصف + أزرار. DESIGN_SYSTEM.md القسم 6. */
export const PageHeader = ({
  icon: Icon,
  title,
  description,
  actions,
  onBack,
  backLabel,
  className,
  as: Heading = 'h2',
}: PageHeaderProps) => {
  const { t } = useLanguage();
  return (
    <header className={cn('flex flex-wrap items-center gap-3 md:gap-4', className)}>
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label={backLabel || t('back')}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-2 text-foreground shadow-sm transition-colors hover:border-primary/40 hover:text-primary"
        >
          <ArrowLeft className="h-5 w-5 rtl:rotate-180" aria-hidden />
        </button>
      )}
      {Icon && (
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/25 to-primary/5 text-primary shadow-sm ring-1 ring-primary/20 md:h-14 md:w-14">
          <Icon className="h-6 w-6 md:h-7 md:w-7" aria-hidden />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <Heading className="font-display text-h2 font-bold leading-tight text-foreground md:text-display">{title}</Heading>
        <span className="mt-1.5 block h-[3px] w-10 rounded-full bg-gradient-to-r from-gold to-gold/20 rtl:bg-gradient-to-l" aria-hidden />
        {description && <p className="mt-1.5 text-body text-muted-foreground">{description}</p>}
      </div>
      {/* على الهاتف تنزل الأزرار إلى سطر خاص بعرض كامل حتى لا يضيق العنوان */}
      {actions && (
        <div className="flex basis-full flex-wrap items-center gap-2 sm:basis-auto sm:shrink-0 [&>*]:flex-1 sm:[&>*]:flex-none">{actions}</div>
      )}
    </header>
  );
};

export default PageHeader;
