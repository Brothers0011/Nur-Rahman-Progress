import * as React from 'react';
import type { LucideIcon } from 'lucide-react';
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface StateProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: LucideIcon;
  className?: string;
}

/** "لا توجد بيانات بعد": هادئة، بإطار متقطع، ومعها عادةً زر للخطوة الأولى. */
export const EmptyState = ({ title, description, icon: Icon = Inbox, action, className }: StateProps & { action?: React.ReactNode }) => (
  <div className={cn('flex flex-col items-center gap-3 rounded-card border border-dashed border-primary/25 bg-surface-2/40 px-6 py-12 text-center', className)}>
    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 text-primary ring-1 ring-primary/15">
      <Icon className="h-6 w-6" aria-hidden />
    </div>
    <div>
      <p className="text-h3 text-foreground">{title}</p>
      {description && <p className="mt-1 text-body text-muted-foreground">{description}</p>}
    </div>
    {action}
  </div>
);

/** "تعذر التحميل": مختلفة بوضوح عن الحالة الفارغة (لون الخطر وزر إعادة المحاولة). */
export const ErrorState = ({
  title,
  description,
  icon: Icon = AlertTriangle,
  onRetry,
  retryLabel,
  className,
}: StateProps & { onRetry?: () => void; retryLabel?: string }) => (
  <div
    role="alert"
    className={cn('flex flex-col items-center gap-3 rounded-card border border-danger/30 bg-danger/5 px-6 py-10 text-center', className)}
  >
    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-danger/10 text-danger ring-1 ring-danger/20">
      <Icon className="h-6 w-6" aria-hidden />
    </div>
    <div>
      <p className="text-h3 text-foreground">{title}</p>
      {description && <p className="mt-1 text-body text-muted-foreground">{description}</p>}
    </div>
    {onRetry && retryLabel && (
      <Button variant="secondary" onClick={onRetry}>
        <RefreshCw aria-hidden />
        {retryLabel}
      </Button>
    )}
  </div>
);

/**
 * هيكل قائمة أثناء التحميل بنفس شكل الصفوف: الصفحة تظهر كاملة من البداية ولا تقفز عند وصول البيانات.
 */
export const ListSkeleton = ({ rows = 6, label, className }: { rows?: number; label?: string; className?: string }) => (
  <ul className={cn('grid grid-cols-1 gap-2 md:grid-cols-2', className)} role="status" aria-label={label}>
    {Array.from({ length: rows }, (_, i) => (
      <li key={i} className="flex min-h-14 items-center gap-3 rounded-card border border-border/80 bg-surface-2 px-3 py-2.5 shadow-paper">
        <span className="min-w-0 flex-1 space-y-2">
          <span className="block h-4 w-1/2 animate-pulse rounded-md bg-muted" />
          <span className="block h-3 w-1/3 animate-pulse rounded-md bg-muted/70" />
        </span>
        <span className="h-4 w-4 animate-pulse rounded bg-muted/70" />
      </li>
    ))}
  </ul>
);
