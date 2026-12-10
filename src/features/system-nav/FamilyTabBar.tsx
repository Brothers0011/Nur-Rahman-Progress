/**
 * الشريط السفلي لولي الأمر والطالب: الرئيسية، الحضور، التسميع، النقاط، المزيد.
 * بنفس شكل شريط المعلم (TeacherTabBar). على الحاسوب العريض تكفي بطاقات الرئيسية فيُخفى.
 */
import { BookOpen, Calendar, Home, MoreHorizontal, Trophy } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { BottomTabBar } from '@/components/app/BottomTabBar';
import { useLanguage } from '@/hooks/useLanguage';

export type FamilyTab = 'home' | 'attendance' | 'recitation' | 'points-record' | 'more';

/** أي قسم يُحسب تحت أي تبويب (الأقسام التي ليست في الشريط تحت "المزيد") */
export const familyTabOf = (section: string | null): FamilyTab => {
  if (!section) return 'home';
  if (section === 'attendance' || section === 'recitation' || section === 'points-record') return section;
  return 'more';
};

interface Props {
  active: FamilyTab;
  onSelect: (tab: FamilyTab) => void;
  moreBadge?: number;
  /** عنوان تبويب النقاط: "نقاطي" للطالب و"نقاط ابني" لولي الأمر */
  pointsLabel?: string;
}

export const FamilyTabBar = ({ active, onSelect, moreBadge = 0, pointsLabel }: Props) => {
  const { t } = useLanguage();
  const tabs: { id: FamilyTab; label: string; icon: LucideIcon }[] = [
    { id: 'home', label: t('home'), icon: Home },
    { id: 'attendance', label: t('attendanceRecord'), icon: Calendar },
    { id: 'recitation', label: t('recitationRecord'), icon: BookOpen },
    { id: 'points-record', label: pointsLabel || t('pointsManagement'), icon: Trophy },
    { id: 'more', label: t('tabMore'), icon: MoreHorizontal },
  ];
  return (
    <BottomTabBar
      label={t('tabsLabel')}
      className="z-nav"
      data-testid="family-tabs"
      items={tabs.map(tab => ({ ...tab, active: tab.id === active, badge: tab.id === 'more' ? moreBadge : 0, onSelect: () => onSelect(tab.id) }))}
    />
  );
};

export default FamilyTabBar;
