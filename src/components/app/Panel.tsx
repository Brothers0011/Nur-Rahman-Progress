import * as React from 'react';
import { cn } from '@/lib/utils';

/** اللوحة الزجاجية الكبيرة: واحدة في كل شاشة، تحمل رأس الصفحة والمحتوى. */
export const Panel = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement> & { as?: 'section' | 'div' }>(
  ({ className, as: Comp = 'section', ...props }, ref) => (
    <Comp
      ref={ref as React.Ref<HTMLDivElement>}
      className={cn(
        'rounded-panel border border-border/70 bg-card/95 p-4 text-card-foreground shadow-e3 md:rounded-panel-lg md:bg-card/80 md:p-8 md:backdrop-blur-xl',
        className,
      )}
      {...props}
    />
  ),
);
Panel.displayName = 'Panel';

export default Panel;
