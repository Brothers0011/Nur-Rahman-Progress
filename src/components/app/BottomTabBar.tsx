import * as React from 'react';
import { Link } from 'react-router-dom';
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface BottomTabItem {
  id: string;
  label: React.ReactNode;
  icon: LucideIcon | React.ComponentType<{ className?: string }>;
  active?: boolean;
  badge?: number;
  /** يُلوَّن بالذهبي وحده للفت الانتباه (رابط "الحسابات") */
  highlight?: boolean;
  /** رابط صفحة (الموقع العام) أو onSelect (أقسام النظام) */
  href?: string;
  onSelect?: () => void;
}

interface Props {
  items: BottomTabItem[];
  label: string;
  className?: string;
  'data-testid'?: string;
}

const SPRING = { type: 'spring', stiffness: 520, damping: 38, mass: 0.7 } as const;

/**
 * الشريط السفلي الموحد للهاتف والتابلت (أقل من 1024) في الموقع والنظام الإلكتروني.
 * شريط عائم بزوايا دائرية، وكبسولة الصفحة الحالية تنزلق بين الأزرار بحركة نابضية ناعمة.
 * ارتفاعه محسوب في --nr-bottom-nav-h (index.css) حتى لا يغطي آخر المحتوى.
 */
export const BottomTabBar = ({ items, label, className, 'data-testid': testId }: Props) => {
  const reduce = useReducedMotion();
  const groupId = React.useId();
  return (
    <nav
      aria-label={label}
      data-testid={testId}
      className={cn(
        'pointer-events-none fixed inset-x-0 bottom-0 px-2.5 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] lg:hidden',
        className,
      )}
    >
      <LayoutGroup id={groupId}>
        <ul
          className={cn(
            'pointer-events-auto relative mx-auto grid max-w-xl overflow-hidden rounded-[1.6rem] border border-border/70 bg-card/85 p-1.5',
            'shadow-[0_12px_40px_-12px_rgba(0,0,0,0.45)] backdrop-blur-xl backdrop-saturate-150',
            // خط ذهبي رفيع أعلى الشريط من هوية الموقع
            'before:pointer-events-none before:absolute before:inset-x-8 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-gold/60 before:to-transparent',
          )}
          style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
        >
          {items.map(item => {
            const Icon = item.icon;
            const inner = (
              <>
                {item.active && (
                  <motion.span
                    layoutId="nr-tab-pill"
                    transition={reduce ? { duration: 0 } : SPRING}
                    className="nr-glass-pill absolute inset-0 rounded-[1.2rem]"
                    aria-hidden
                  />
                )}
                <motion.span
                  className="relative flex items-center justify-center"
                  animate={reduce ? undefined : { y: item.active ? -1 : 0, scale: item.active ? 1.08 : 1 }}
                  transition={SPRING}
                >
                  <Icon className={cn('h-[22px] w-[22px]', item.active && 'stroke-[2.4]')} aria-hidden />
                  {!!item.badge && item.badge > 0 && (
                    <span className="absolute -end-2.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground ring-2 ring-card">
                      {item.badge > 9 ? '9+' : item.badge}
                    </span>
                  )}
                </motion.span>
                <span className="relative line-clamp-2 max-w-full break-words px-0.5">{item.label}</span>
              </>
            );
            const cls = cn(
              'relative flex h-[60px] w-full select-none flex-col items-center justify-center gap-1 rounded-[1.2rem] text-center font-semibold leading-[1.15]',
              'transition-colors duration-200 [-webkit-tap-highlight-color:transparent] active:scale-[0.96] motion-safe:transition-transform',
              items.length > 5 ? 'text-[10.5px]' : 'text-[11.5px]',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
              item.highlight ? 'nr-gold-link' : item.active ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
            );
            return (
              <li key={item.id} className="min-w-0">
                {item.href ? (
                  <Link to={item.href} aria-current={item.active ? 'page' : undefined} className={cls}>
                    {inner}
                  </Link>
                ) : (
                  <button type="button" onClick={item.onSelect} aria-current={item.active ? 'page' : undefined} className={cls}>
                    {inner}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </LayoutGroup>
    </nav>
  );
};

export default BottomTabBar;
