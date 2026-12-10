import * as React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export type SegmentTone = 'primary' | 'success' | 'warning' | 'danger';

export interface SegmentOption<V extends string> {
  value: V;
  label: React.ReactNode;
  icon?: LucideIcon;
  /** لون الخيار المختار. الافتراضي primary. للحضور: success/danger/warning */
  tone?: SegmentTone;
}

export interface SegmentedProps<V extends string> {
  options: SegmentOption<NoInfer<V>>[];
  value: V | null | undefined;
  onChange: (value: NoInfer<V>) => void;
  label?: string;
  /** md = 44 (الافتراضي)، sm = 36 */
  size?: 'md' | 'sm';
  fullWidth?: boolean;
  disabled?: boolean;
  className?: string;
  /** عدد الأعمدة إن كثرت الخيارات فتلتف على سطرين. الافتراضي: كل الخيارات في سطر */
  columns?: number;
  /** أعمدة تختلف حسب الشاشة بأصناف Tailwind (مثل "grid-cols-3 sm:grid-cols-5")، بدل columns */
  columnsClassName?: string;
}

const SELECTED: Record<SegmentTone, string> = {
  primary: 'bg-primary text-primary-foreground shadow-e1',
  success: 'bg-success text-success-foreground shadow-e1',
  warning: 'bg-warning text-warning-foreground shadow-e1',
  danger: 'bg-danger text-danger-foreground shadow-e1',
};

/** اختيار واحد من 2 إلى 4 (حاضر/غائب/معذور، الحفظ/التلاوة). */
export function Segmented<V extends string>({
  options,
  value,
  onChange,
  label,
  size = 'md',
  fullWidth,
  disabled,
  className,
  columns,
  columnsClassName,
}: SegmentedProps<V>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        'gap-1 rounded-control border border-border bg-surface-2 p-1',
        fullWidth ? 'grid' : 'inline-grid',
        columnsClassName,
        className,
      )}
      style={columnsClassName ? undefined : { gridTemplateColumns: `repeat(${columns ?? options.length}, minmax(0, 1fr))` }}
    >
      {options.map(o => {
        const selected = o.value === value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(o.value)}
            className={cn(
              'relative inline-flex items-center justify-center gap-1.5 rounded-control px-3 text-label transition-colors before:absolute before:inset-x-0 before:content-[""] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
              // مع حشوة الإطار: الزر 36 ومساحة لمسه 44 (sm: 28 ومساحة 44)
              size === 'md' ? 'min-h-9 before:-inset-y-1' : 'min-h-7 before:-inset-y-2',
              selected ? SELECTED[o.tone ?? 'primary'] : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden />}
            <span className="truncate">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default Segmented;
