import * as React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export type StatTone = 'primary' | 'gold' | 'success' | 'warning' | 'danger' | 'neutral';

const TONE_CHIP: Record<StatTone, string> = {
  primary: 'bg-primary/10 ring-primary/20',
  gold: 'bg-gold/10 ring-gold/25',
  success: 'bg-success/10 ring-success/20',
  warning: 'bg-warning/10 ring-warning/20',
  danger: 'bg-danger/10 ring-danger/20',
  neutral: 'bg-muted ring-border',
};

const TONE_TEXT: Record<StatTone, string> = {
  primary: 'text-primary',
  gold: 'text-gold',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
  neutral: 'text-foreground',
};

export interface StatTileProps {
  /** الرقم بعد تنسيقه (formatNumber/formatPoints من src/lib/format.ts) */
  value: React.ReactNode;
  label: React.ReactNode;
  icon?: LucideIcon;
  tone?: StatTone;
  className?: string;
}

/** رقم كبير ووصف: النقاط، عدد الحاضرين، الصفحات. */
export const StatTile = ({ value, label, icon: Icon, tone = 'primary', className }: StatTileProps) => (
  <div className={cn('flex min-w-0 flex-col gap-2 rounded-card border border-border/80 bg-surface-2 p-4 shadow-paper', className)}>
    <div className="flex items-center gap-2 text-meta text-muted-foreground">
      {Icon && (
        <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ring-1', TONE_CHIP[tone])}>
          <Icon className={cn('h-4 w-4', TONE_TEXT[tone])} aria-hidden />
        </span>
      )}
      <span className="truncate">{label}</span>
    </div>
    <div className={cn('text-display font-extrabold tabular-nums', TONE_TEXT[tone])}>{value}</div>
  </div>
);

export default StatTile;
