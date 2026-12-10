import * as React from 'react';
import { cn } from '@/lib/utils';

export interface PaperCardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** بطاقة قابلة للضغط: تأثير مرور وتركيز */
  interactive?: boolean;
  /** حشوة أصغر لصفوف القوائم */
  dense?: boolean;
}

/**
 * بطاقة على طراز الكراسة: سطح 2، إطار رفيع، وظل الكراسة المزاح في النمط النهاري.
 * لصفوف القوائم وبطاقات الطلاب وأقسام صفحة ولي الأمر.
 */
export const PaperCard = React.forwardRef<HTMLDivElement, PaperCardProps>(
  ({ className, interactive, dense, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'rounded-card border border-border/80 bg-surface-2 text-foreground shadow-paper transition-[border-color,box-shadow,transform] duration-200',
        dense ? 'p-3' : 'p-4',
        interactive &&
          'cursor-pointer hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-e2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
      {...props}
    />
  ),
);
PaperCard.displayName = 'PaperCard';

export default PaperCard;
