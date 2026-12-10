/** "المزيد" لولي الأمر والطالب: ما لا يظهر في الشريط السفلي (الإعلانات، الاستئذان، الإعدادات، الخروج). */
import type { ComponentType } from 'react';
import { LogOut, MoreHorizontal, Settings } from 'lucide-react';
import { MenuRow, PageHeader, PaperCard } from '@/components/app';
import { useLanguage } from '@/hooks/useLanguage';

export interface FamilyMoreItem {
  id: string;
  title: string;
  icon: ComponentType<{ className?: string }>;
  unread?: number;
}

interface Props {
  items: FamilyMoreItem[];
  onOpen: (id: string) => void;
  onSettings: () => void;
  onLogout: () => void;
}

export const FamilyMore = ({ items, onOpen, onSettings, onLogout }: Props) => {
  const { t } = useLanguage();
  return (
    <div className="mx-auto max-w-xl space-y-4" data-testid="family-more">
      <PageHeader as="h1" icon={MoreHorizontal} title={t('tabMore')} />
      <PaperCard className="overflow-hidden p-0">
        <ul className="divide-y divide-border">
          {items.map(item => (
            <MenuRow key={item.id} icon={item.icon} title={item.title} unread={item.unread} onClick={() => onOpen(item.id)} />
          ))}
          <MenuRow icon={Settings} title={t('moreSettings')} onClick={onSettings} />
          <MenuRow icon={LogOut} title={t('moreLogout')} onClick={onLogout} danger />
        </ul>
      </PaperCard>
    </div>
  );
};

export default FamilyMore;
