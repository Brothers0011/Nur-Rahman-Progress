import * as React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ChipTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

// الأصناف مكتوبة كاملة حتى يبنيها Tailwind
const TONES: Record<ChipTone, string> = {
  neutral: 'border-border bg-surface-2 text-foreground',
  primary: 'border-primary/30 bg-primary-soft text-primary',
  success: 'border-success/30 bg-success/10 text-success',
  warning: 'border-warning/30 bg-warning/10 text-warning',
  danger: 'border-danger/30 bg-danger/10 text-danger',
  info: 'border-info/30 bg-info/10 text-info',
};

export interface ChipProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  children: React.ReactNode;
  /** محايد أو primary عادةً. الألوان الدلالية للحالات فقط (DESIGN_SYSTEM.md) */
  tone?: ChipTone;
  icon?: LucideIcon;
  /** sm = 32، md = 36. الشريحة القابلة للضغط لها مساحة لمس 44 */
  size?: 'sm' | 'md';
  /** شريحة قابلة للضغط مختارة (aria-pressed) */
  selected?: boolean;
}

/** شريحة دائرية. تصبح زراً إن أُعطيت onClick. */
export const Chip = ({ children, tone = 'neutral', icon: Icon, size = 'sm', selected, onClick, className, ...rest }: ChipProps) => {
  const classes = cn(
    'relative inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-label',
    size === 'sm' ? 'h-8' : 'h-9',
    TONES[selected ? 'primary' : tone],
    selected && 'border-primary',
    className,
  );
  const content = (
    <>
      {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden />}
      <span className="truncate">{children}</span>
    </>
  );
  if (!onClick) return <span className={classes}>{content}</span>;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        classes,
        // مساحة لمس 44 دون تكبير الشكل
        'transition-colors before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-[""] hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      )}
      {...rest}
    >
      {content}
    </button>
  );
};

export default Chip;
