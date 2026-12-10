import * as React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface DashedNoteProps {
  title?: React.ReactNode;
  icon?: LucideIcon;
  children: React.ReactNode;
  className?: string;
}

/** صندوق بإطار متقطع للواجب والتعليمات، كما في البطاقة. */
export const DashedNote = ({ title, icon: Icon, children, className }: DashedNoteProps) => (
  <div className={cn('rounded-card border-2 border-dashed border-gold/50 bg-gold/5 p-4 text-body text-foreground', className)}>
    {title && (
      <div className="mb-1.5 flex items-center gap-2 font-display text-h3 font-bold text-foreground">
        {Icon && <Icon className="h-5 w-5 shrink-0 text-gold" aria-hidden />}
        {title}
      </div>
    )}
    <div className="leading-7">{children}</div>
  </div>
);

export default DashedNote;
