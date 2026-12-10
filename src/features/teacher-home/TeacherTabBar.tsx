/**
 * تبويبات المعلم أسفل الشاشة: اليوم، طلابي، السجل، المزيد (ق6).
 * ثابتة أسفل الشاشة على الهاتف والتابلت فقط (على الشاشات الكبيرة في الشريط العلوي)، بأزرار 56 في متناول الإبهام، وتترك مكان حافة الهاتف السفلية.
 * المساعد لا يرى التبويبات: له "اليوم" وحده.
 */
import { CalendarDays, History, MoreHorizontal, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { BottomTabBar } from '@/components/app/BottomTabBar';
import { useT } from '@/hooks/useLanguage';
import type { TranslationKey } from '@/i18n';
import type { TeacherTab } from './nav';

const TABS: { id: TeacherTab; label: TranslationKey; icon: LucideIcon }[] = [
  { id: 'today', label: 'tabToday', icon: CalendarDays },
  { id: 'my-students', label: 'tabMyStudents', icon: Users },
  { id: 'lessons-log', label: 'tabLog', icon: History },
  { id: 'more', label: 'tabMore', icon: MoreHorizontal },
];

interface Props {
  active: TeacherTab;
  onSelect: (tab: TeacherTab) => void;
  /** عدد الإشعارات غير المقروءة في أقسام "المزيد" */
  moreBadge?: number;
}

export const TeacherTabBar = ({ active, onSelect, moreBadge = 0 }: Props) => {
  const t = useT();
  return (
    <BottomTabBar
      label={t('tabsLabel')}
      className="z-nav"
      data-testid="teacher-tabs"
      items={TABS.map(tab => ({
        id: tab.id,
        label: t(tab.label),
        icon: tab.icon,
        active: tab.id === active,
        badge: tab.id === 'more' ? moreBadge : 0,
        onSelect: () => onSelect(tab.id),
      }))}
    />
  );
};

export default TeacherTabBar;
