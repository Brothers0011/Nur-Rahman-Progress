import * as React from 'react';
import { cn } from '@/lib/utils';
import { gradeOf } from '@/lib/grades';
import { useLanguage } from '@/hooks/useLanguage';
import { gradeLabel } from './gradeLabel';

export interface GradeChipProps {
  /** التقدير كما حُفظ ("ممتاز"، "جيد جداً" ...) */
  grade: string | null | undefined;
  size?: 'sm' | 'md';
  className?: string;
}

/** شريحة تقدير بألوان الجدول الموحد (src/lib/grades.ts). نص غير معروف يظهر شريحة محايدة. */
export const GradeChip = ({ grade, size = 'sm', className }: GradeChipProps) => {
  const { t } = useLanguage();
  const g = gradeOf(grade);
  if (!grade) return null;
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full border px-3 text-label',
        size === 'sm' ? 'h-8' : 'h-9',
        g ? g.chipClass : 'border-border bg-surface-2 text-foreground',
        className,
      )}
    >
      {g ? gradeLabel(t, g) : grade}
    </span>
  );
};

export default GradeChip;
