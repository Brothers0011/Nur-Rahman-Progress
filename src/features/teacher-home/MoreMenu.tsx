/**
 * تبويب "المزيد": كل ما لا يُستعمل في يوم الحلقة نفسه (الإدارة، والإعلانات، والتقارير، والإحصائيات، والإعدادات).
 * كان هذا كله 11 بطاقة متساوية في رئيسية المعلم، والتسميع مخفي بينها تحت "إدارة الحضور" (غ1).
 * صار قائمة صفوف واضحة، والتسميع في "اليوم".
 */
import type * as React from 'react';
import type { ComponentType } from 'react';
import { LogOut, Mail, MoreHorizontal, Settings } from 'lucide-react';
import { MenuRow, PageHeader, PaperCard } from '@/components/app';
import { useT } from '@/hooks/useLanguage';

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

/** ما يخص حلقات المعلم نفسه، والباقي إدارة المؤسسة */
const HALAQA_IDS = ['points-mgmt', 'PermissionFormmgmt', 'messages'];

const Group = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-2">
    <h2 className="px-1 text-label text-muted-foreground">{title}</h2>
    <PaperCard className="overflow-hidden p-0">
      <ul className="divide-y divide-border">{children}</ul>
    </PaperCard>
  </section>
);

export const MoreMenu = ({ items, onOpen, onSettings, onEmail, onLogout }: Props) => {
  const t = useT();
  const mine = items.filter(i => HALAQA_IDS.includes(i.id));
  const admin = items.filter(i => !HALAQA_IDS.includes(i.id));
  const row = (item: MoreItem) => (
    <MenuRow key={item.id} icon={item.icon} title={item.title} unread={item.unread} onClick={() => onOpen(item.id)} />
  );
  return (
    <div className="space-y-4" data-testid="teacher-more">
      <PageHeader as="h1" icon={MoreHorizontal} title={t('tabMore')} />
      {/* الهاتف: حلقاتي ثم الإدارة ثم حسابي (الخروج آخراً). الشاشة الكبيرة: الإدارة في عمود وحدها */}
      <div className="grid items-start gap-4 md:grid-cols-2">
        {mine.length > 0 && <Group title={t('moreGroupHalaqas')}>{mine.map(row)}</Group>}
        {admin.length > 0 && (
          <div data-testid="more-sections" className="md:col-start-2 md:row-span-2 md:row-start-1">
            <Group title={t('moreGroupAdmin')}>{admin.map(row)}</Group>
          </div>
        )}
        <Group title={t('moreGroupAccount')}>
          <MenuRow icon={Mail} title={t('moreEmail')} onClick={onEmail} />
          <MenuRow icon={Settings} title={t('moreSettings')} onClick={onSettings} />
          <MenuRow icon={LogOut} title={t('moreLogout')} onClick={onLogout} danger />
        </Group>
      </div>
    </div>
  );
};

export default MoreMenu;
