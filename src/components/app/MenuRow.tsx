import type { ComponentType } from 'react';
import { ChevronLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface MenuRowProps {
  icon: ComponentType<{ className?: string }>;
  title: string;
  unread?: number;
  onClick: () => void;
  danger?: boolean;
}

/** صف قائمة موحد (شاشات "المزيد" للمعلم وولي الأمر): أيقونة في مربع، عنوان، عداد، وسهم. يوضع داخل <ul> في PaperCard. */
export const MenuRow = ({ icon: Icon, title, unread, onClick, danger }: MenuRowProps) => (
  <li>
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group flex min-h-[60px] w-full items-center gap-3 px-4 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
        danger ? 'hover:bg-danger/5' : 'hover:bg-primary/5',
      )}
    >
      <span
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform duration-200 group-hover:scale-105',
          danger ? 'bg-danger/10 text-danger ring-danger/20' : 'bg-gradient-to-br from-primary/20 to-primary/5 text-primary ring-primary/15',
        )}
      >
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <span className={cn('min-w-0 flex-1 text-body font-semibold', danger ? 'text-danger' : 'text-foreground')}>{title}</span>
      {!!unread && (
        <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-meta font-bold text-primary-foreground">{unread}</span>
      )}
      {!danger && (
        <ChevronLeft
          className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:-translate-x-0.5 group-hover:text-primary ltr:rotate-180 ltr:group-hover:translate-x-0.5"
          aria-hidden
        />
      )}
    </button>
  </li>
);

export default MenuRow;
