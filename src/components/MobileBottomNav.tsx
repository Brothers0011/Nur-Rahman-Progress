import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { BookOpen, Home, Info, LayoutDashboard, Mic, Radio } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import { BottomTabBar } from '@/components/app/BottomTabBar';

/**
 * القائمة السفلية للهاتف والتابلت (أقل من 1024): أيقونة واسم لكل صفحة، وتحل محل قائمة الهمبرغر.
 * في لوحة التحكم (/dashboard) للنظام الإلكتروني شريطها الخاص، فلا تظهر هذه.
 */
const ITEMS: { key: string; href: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'home', href: '/', icon: Home },
  { key: 'about', href: '/about', icon: Info },
  { key: 'services', href: '/courses', icon: BookOpen },
  { key: 'contact', href: '/e-learning', icon: LayoutDashboard },
  { key: 'radio', href: '/radio', icon: Radio },
  { key: 'jumaa', href: '/jumaa', icon: Mic },
];

const MobileBottomNav = () => {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const hidden = pathname.startsWith('/dashboard');

  // يترك مكاناً أسفل الصفحة حتى لا يغطي الشريط آخر المحتوى (انظر .has-bottom-nav في index.css)
  useEffect(() => {
    if (hidden) return;
    document.body.classList.add('has-bottom-nav');
    return () => document.body.classList.remove('has-bottom-nav');
  }, [hidden]);

  if (hidden) return null;

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/e-learning') return pathname === '/e-learning' || pathname.startsWith('/login');
    if (href === '/radio') return pathname === '/radio' || pathname === '/educational-radio';
    return pathname === href;
  };

  return (
    <BottomTabBar
      label="Pages"
      className="nr-bottom-nav z-[60]"
      items={ITEMS.map(({ key, href, icon }) => ({ id: key, label: t(key), icon, href, active: isActive(href), highlight: key === 'contact' }))}
    />
  );
};

export default MobileBottomNav;
