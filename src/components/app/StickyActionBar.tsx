import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * شريط أزرار ثابت أسفل الشاشة ("حفظ والتالي"). يوضع آخر محتوى الشاشة، ويبقى ظاهراً عند التمرير.
 * يترك مكاناً لحافة الهاتف السفلية.
 */
export const StickyActionBar = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div
    className={cn(
      'sticky bottom-0 z-nav -mx-4 mt-4 flex items-center gap-2 border-t border-border bg-card/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl md:-mx-8 md:px-8',
      className,
    )}
  >
    {children}
  </div>
);

export default StickyActionBar;
