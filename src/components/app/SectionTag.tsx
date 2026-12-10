import * as React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SectionTagProps {
  children: React.ReactNode;
  /** tag: الطوبي كما في البطاقة، primary: الفيروزي */
  tone?: 'tag' | 'primary';
  icon?: LucideIcon;
  className?: string;
  as?: 'span' | 'h3' | 'h4';
}

/** شريط عنوان قسم على طريقة الكراسة، مثل "ماذا سمّعتُ اليوم؟" في البطاقة. */
export const SectionTag = ({ children, tone = 'tag', icon: Icon, className, as: Comp = 'span' }: SectionTagProps) => (
  <Comp
    className={cn(
      'inline-flex min-h-8 items-center gap-1.5 rounded-control px-3 py-1 font-display text-body font-bold',
      tone === 'tag' ? 'bg-tag text-tag-foreground' : 'bg-primary text-primary-foreground',
      className,
    )}
  >
    {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden />}
    {children}
  </Comp>
);

export default SectionTag;
