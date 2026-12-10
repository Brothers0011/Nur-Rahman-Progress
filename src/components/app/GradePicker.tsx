import * as React from 'react';
import { cn } from '@/lib/utils';
import { GRADES, gradeOf } from '@/lib/grades';
import { useLanguage } from '@/hooks/useLanguage';
import { gradeLabel } from './gradeLabel';

export interface GradePickerProps {
  /** القيمة المحفوظة الحالية أو null */
  value: string | null | undefined;
  /** يُعطى الاسم المحفوظ المعتمد (stored) للتقدير المختار، أو null عند إلغاء الاختيار */
  onChange: (stored: string | null) => void;
  /** يسمح بإلغاء الاختيار بالضغط مرة ثانية */
  allowClear?: boolean;
  label?: string;
  disabled?: boolean;
  className?: string;
}

/** منتقي التقدير: خمسة أزرار بارتفاع 44 بالألوان الموحدة. */
export const GradePicker = ({ value, onChange, allowClear = true, label, disabled, className }: GradePickerProps) => {
  const { t } = useLanguage();
  const current = gradeOf(value)?.key ?? null;
  return (
    <div role="radiogroup" aria-label={label} className={cn('grid grid-cols-5 gap-1.5', className)}>
      {GRADES.map(g => {
        const selected = current === g.key;
        return (
          <button
            key={g.key}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(selected && allowClear ? null : g.stored)}
            className={cn(
              'min-h-11 rounded-control border px-1 text-label transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
              selected ? g.selectedClass : 'border-border bg-surface-2 text-muted-foreground hover:text-foreground',
            )}
          >
            {gradeLabel(t, g)}
          </button>
        );
      })}
    </div>
  );
};

export default GradePicker;
