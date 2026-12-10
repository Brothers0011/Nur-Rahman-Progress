/**
 * تبويب "المزيد": كل ما لا يُستعمل في يوم الحلقة نفسه (الإدارة، والإعلانات، والتقارير، والإحصائيات، والإعدادات).
 * كان هذا كله 11 بطاقة متساوية في رئيسية المعلم، والتسميع مخفي بينها تحت "إدارة الحضور" (غ1).
 * صار قائمة صفوف واضحة، والتسميع في "اليوم".
 */
import { useEffect, useState, type ComponentType } from 'react';
import { BarChart3, LogOut, Mail, MoreHorizontal, Settings } from 'lucide-react';
import { MenuRow, PageHeader, PaperCard } from '@/components/app';
import { useT } from '@/hooks/useLanguage';
import { useAuth } from '@/hooks/useAuth';
import { StudentStatsDialog } from '@/features/teacher-stats/StudentStatsDialog';
import { fetchClasses, myClassNamesOf } from './lessons';

export interface MoreItem {
  id: string;
  title: string;
  icon: ComponentType<{ className?: string }>;
  unread?: number;
}

interface Props {
  items: MoreItem[];
  onOpen: (id: string) => void;
  onSettings: () => void;
  onEmail: () => void;
  onLogout: () => void;
}

export const MoreMenu = ({ items, onOpen, onSettings, onEmail, onLogout }: Props) => {
  const t = useT();
  const { user } = useAuth();
  const [statsClasses, setStatsClasses] = useState<string[]>([]);
  const [statsOpen, setStatsOpen] = useState(false);

  // الإحصائيات: المدير يرى كل الحلقات، والمعلم حلقاته
  useEffect(() => {
    fetchClasses()
      .then(classes =>
        setStatsClasses(user?.can_manage_admin === true ? classes.map(c => c.class_name).filter(Boolean) : myClassNamesOf(user, classes)),
      )
      .catch(() => setStatsClasses([]));
  }, [user]);

  return (
    <div className="space-y-4" data-testid="teacher-more">
      <PageHeader as="h1" icon={MoreHorizontal} title={t('tabMore')} />
      <div className="grid gap-4 md:grid-cols-2">
        <PaperCard className="overflow-hidden p-0">
          <ul className="divide-y divide-border" data-testid="more-sections">
            {items.map(item => (
              <MenuRow key={item.id} icon={item.icon} title={item.title} unread={item.unread} onClick={() => onOpen(item.id)} />
            ))}
          </ul>
        </PaperCard>
        <PaperCard className="h-fit overflow-hidden p-0">
          <ul className="divide-y divide-border">
            {/* ظاهر من البداية حتى لا تقفز الصفوف عند وصول الحلقات */}
            <MenuRow icon={BarChart3} title={t('studentStats')} onClick={() => setStatsOpen(true)} />
            <MenuRow icon={Mail} title={t('moreEmail')} onClick={onEmail} />
            <MenuRow icon={Settings} title={t('moreSettings')} onClick={onSettings} />
            <MenuRow icon={LogOut} title={t('moreLogout')} onClick={onLogout} danger />
          </ul>
        </PaperCard>
      </div>
      {statsOpen && <StudentStatsDialog open={statsOpen} onOpenChange={setStatsOpen} classNames={statsClasses} />}
    </div>
  );
};

export default MoreMenu;
