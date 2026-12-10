import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Moon, Sun, Globe, Bell, Megaphone, CheckCircle2, Clock, Trash2, House } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import MobileBottomNav from '@/components/MobileBottomNav';
import { useTheme } from '@/hooks/useTheme';
import { useLanguage, Language } from '@/hooks/useLanguage';
import { useAuth } from '@/hooks/useAuth';
import { useNotifications, Notification } from '@/hooks/useNotifications';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { isIOS } from '@/utils/deviceDetection';
import { FlagAr, FlagEn, FlagTr, FlagDe, FlagRu } from '@/components/ui/Flags';
// نسخة مصغّرة من الشعار للشريط (10KB بدل 96KB)
import logo from '/media/Nur-Rahman-sm.webp';
import { cn } from '@/lib/utils';

/** تبويبات النظام الإلكتروني: على الشاشات الكبيرة تحل محل روابط الموقع في الشريط العلوي (شريط واحد فقط) */
export interface SystemTab {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  badge?: number;
  onSelect: () => void;
}


const Navbar = ({ systemTabs }: { systemTabs?: SystemTab[] } = {}) => {
  const navigate = useNavigate();
  const { language, setLanguage, t } = useLanguage();
  const { user } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearAll, enableNotifications } = useNotifications();
  const location = useLocation();
  // داخل النظام الإلكتروني: زر صغير واضح في طرف الشريط للعودة إلى الموقع
  const inSystem = location.pathname.startsWith('/dashboard');
  const exitLabel: Record<string, { short: string; long: string }> = {
    Ar: { short: 'الموقع', long: 'العودة إلى الموقع' },
    En: { short: 'Website', long: 'Back to website' },
    Tr: { short: 'Site', long: 'Siteye dön' },
    De: { short: 'Website', long: 'Zur Website' },
    Ru: { short: 'Сайт', long: 'Вернуться на сайт' },
  };
  const { theme, toggleTheme } = useTheme();
  const [isLanguageMenuOpen, setIsLanguageMenuOpen] = useState(false);
  const languageMenuRef = useRef<HTMLDivElement>(null);

  const isActive = (href: string) => {
    if (href === '/') return location.pathname === '/';
    if (href === '/radio') return location.pathname === '/radio';
    if (href === '/e-learning') return location.pathname === '/e-learning' || location.pathname.startsWith('/dashboard') || location.pathname.startsWith('/login');
    return location.pathname === href;
  };

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (languageMenuRef.current && !languageMenuRef.current.contains(event.target as Node)) {
        setIsLanguageMenuOpen(false);
      }
    };

    const handleScroll = () => {
      if (isLanguageMenuOpen) {
        setIsLanguageMenuOpen(false);
      }
    };

    if (isLanguageMenuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      window.addEventListener('scroll', handleScroll, { passive: true });
    }

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [isLanguageMenuOpen]);

  const navItems = [
    { key: 'home', href: '/' },
    { key: 'about', href: '/about' },
    { key: 'services', href: '/courses' },
    { key: 'contact', href: '/e-learning' },
    { key: 'radio', href: '/radio' },
    { key: 'jumaa', href: '/jumaa' },
  ];

  const languages: { code: Language; label: string; Icon: React.ComponentType }[] = [
    { code: 'Ar', label: 'العربية', Icon: FlagAr },
    { code: 'En', label: 'English', Icon: FlagEn },
    { code: 'Tr', label: 'Türkçe', Icon: FlagTr },
    { code: 'De', label: 'Deutsch', Icon: FlagDe },
    { code: 'Ru', label: 'Русский', Icon: FlagRu },
  ];

  return (
    <>
    <style>{`
      @keyframes jumaa-glow {
        0%, 100% { text-shadow: 0 0 2px hsl(var(--primary) / 0.2); opacity: 1; }
        50% { text-shadow: 0 0 10px hsl(var(--primary) / 1), 0 0 22px hsl(var(--primary) / 0.6), 0 0 40px hsl(var(--primary) / 0.25); opacity: 0.9; }
      }
      .jumaa-glow-link {
        animation: jumaa-glow 2.4s ease-in-out infinite;
      }
    `}</style>
    <nav className="fixed top-4 inset-x-0 mx-auto w-[96%] max-w-7xl z-50">
      <div className="navbar-blur relative border border-primary/10 rounded-2xl px-2 py-[8.5px] md:px-6 md:py-[12.8px] shadow-navbar">
        <div className="flex items-center justify-between w-full gap-2">
          {/* Logo Area */}
          <div className="flex items-center shrink-0 lg:min-w-[220px]">
            <div className="flex items-center animate-fade-in transition-transform duration-500">
              <Link to="/" className="flex items-center gap-1 md:gap-1.5">
                <img
                  src={logo}
                  alt="Nur Al Rahman Logo"
                  width="120"
                  height="120"
                  className="w-[63px] h-[63px] md:w-[82px] md:h-[82px] object-contain -my-3 md:-my-4 translate-y-0.5 md:translate-y-0"
                />
                <span className={`font-bold font-ibm logo-color transition-all duration-500 whitespace-nowrap ${language === 'Ar' ? 'text-sm sm:text-lg md:text-2xl' : 'text-xs sm:text-base md:text-xl'}`}>
                  {t('companyName')}
                </span>
              </Link>
            </div>
          </div>

          {/* Desktop Navigation - Centered (Visible only on lg): داخل النظام الإلكتروني تبويباته، وخارجه روابط الموقع */}
          {systemTabs && systemTabs.length > 0 ? (
            <div className="hidden lg:flex flex-1 items-center justify-center px-2" data-testid="system-top-tabs">
              <div className="flex items-center gap-1 rounded-2xl border border-border/60 bg-muted/40 p-1">
                {systemTabs.map(tab => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={tab.onSelect}
                      aria-current={tab.active ? 'page' : undefined}
                      className={cn(
                        'relative flex items-center gap-2 rounded-xl px-3 xl:px-4 h-10 text-sm xl:text-base font-semibold whitespace-nowrap transition-colors duration-200',
                        tab.active ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {tab.active && (
                        <motion.span
                          layoutId="nr-top-tab-pill"
                          transition={{ type: 'spring', stiffness: 520, damping: 38, mass: 0.7 }}
                          className="absolute inset-0 rounded-xl bg-card shadow-sm ring-1 ring-primary/20"
                          aria-hidden
                        />
                      )}
                      <Icon className="relative w-[18px] h-[18px]" />
                      <span className="relative">{tab.label}</span>
                      {!!tab.badge && (
                        <span className="relative flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground">{tab.badge > 9 ? '9+' : tab.badge}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
          <div className="hidden lg:flex flex-1 items-center justify-center gap-4 xl:gap-7 rtl:space-x-reverse transition-language px-4">
            {navItems.map((item, index) => (
              <Link
                key={item.key}
                to={item.href}
                className={`${isActive(item.href) ? 'text-primary' : 'text-foreground hover:text-primary'
                  } transition-colors duration-200 animate-fade-in transition-language whitespace-nowrap text-sm xl:text-base font-medium${item.key === 'jumaa' && !isActive(item.href) ? ' jumaa-glow-link' : ''}`}
                style={{ animationDelay: `${index * 100 + 200}ms` }}
              >
                {t(item.key)}
              </Link>
            ))}
          </div>
          )}

          {/* Theme & Language Controls Area */}
          <div className="flex items-center justify-end space-x-1 md:space-x-2 rtl:space-x-reverse lg:min-w-[220px]">
            {/* System Actions (Visible only when logged in AND NOT on iOS) */}
            {user && !isIOS() && (
              <>
                {/* Notifications Popover */}
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="relative px-1.5 md:px-3 h-[34px] md:h-[42.8px] text-foreground hover:text-primary transition-colors"
                      onClick={() => enableNotifications()}
                    >

                      <Bell className="w-5 h-5 md:w-[22px] md:h-[22px]" />
                      {unreadCount > 0 && (
                        <span className="absolute top-1.5 right-1 md:top-2 md:right-2 flex h-3 w-3 md:h-4 md:w-4 items-center justify-center rounded-full bg-primary text-[8px] md:text-[10px] font-bold text-white ring-2 ring-background animate-in zoom-in duration-300">
                          {unreadCount > 9 ? '+9' : unreadCount}
                        </span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[calc(100vw-32px)] sm:w-80 md:w-96 p-0 bg-card border-border/30 shadow-2xl rounded-2xl overflow-hidden" align="center" sideOffset={8} collisionPadding={10}>
                    <div className="p-4 border-b border-border/30 flex justify-between items-center bg-primary/5 mr-0 ml-0" dir={language === 'Ar' ? 'rtl' : 'ltr'}>
                      <div className="flex items-center gap-2 font-ibm">
                        <Bell className="w-5 h-5 text-primary" />
                        <h4 className="font-bold text-base">
                          {language === 'Ar' ? 'الإشعارات' : 'Notifications'}
                        </h4>
                      </div>
                      <div className="flex gap-1">
                        {unreadCount > 0 && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="w-8 h-8 rounded-lg text-primary hover:bg-primary/10"
                            onClick={() => markAllAsRead()}
                            title={language === 'Ar' ? 'رؤية الكل كتمت قراءته' : 'Mark all as read'}
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </Button>
                        )}
                        {notifications.length > 0 && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="w-8 h-8 rounded-lg text-destructive hover:bg-destructive/10"
                            onClick={() => clearAll()}
                            title={language === 'Ar' ? 'تفريغ القائمة' : 'Clear list'}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                    <ScrollArea className="h-[350px] md:h-[400px]">
                      {notifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full py-12 text-muted-foreground opacity-50">
                          <Bell className="w-12 h-12 mb-3 stroke-[1px]" />
                          <p className="text-sm">{language === 'Ar' ? 'لا توجد إشعارات حالياً' : 'No notifications yet'}</p>
                        </div>
                      ) : (
                        <div className="flex flex-col">
                          {notifications.map((n) => (
                            <div 
                              key={n.id} 
                              className={`p-4 border-b border-border/20 last:border-0 hover:bg-primary/5 transition-colors cursor-pointer group flex gap-3 items-start ${language === 'Ar' ? 'flex-row-reverse' : 'flex-row'} ${!n.is_read ? 'bg-primary/5' : ''}`}
                              onClick={() => {
                                markAsRead(n.id);
                                if (n.section_id) {
                                  navigate(`/dashboard?section=${n.section_id}`);
                                } else {
                                  navigate('/dashboard');
                                }
                              }}
                            >
                              <div className="relative flex-shrink-0 mt-1">
                                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary/20 transition-colors">
                                  {n.is_read ? <CheckCircle2 className="w-5 h-5 opacity-40" /> : <Clock className="w-5 h-5" />}
                                </div>
                                {!n.is_read && (
                                  <span className={`absolute -top-1 w-3 h-3 bg-primary rounded-full border-2 border-background ${language === 'Ar' ? '-right-1' : '-left-1'}`} />
                                )}
                              </div>
                              <div className={`flex-1 flex flex-col gap-0.5 min-w-0 ${language === 'Ar' ? 'text-right pr-1' : 'text-left pl-1'}`}>
                                <h5 className="font-bold text-sm text-foreground leading-tight truncate">
                                  {n.title}
                                </h5>
                                <p className="text-xs text-muted-foreground line-clamp-2 leading-normal">
                                  {n.message}
                                </p>
                                <span className="text-[10px] text-muted-foreground/60 mt-1">
                                  {new Date(n.created_at).toLocaleString(language === 'Ar' ? 'ar-EG' : 'en-US', {
                                    month: 'long',
                                    day: 'numeric',
                                    hour: 'numeric',
                                    minute: 'numeric',
                                    hour12: true
                                  })}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </ScrollArea>
                    <div className="p-2 border-t border-border/30 bg-muted/30 text-center">
                       <Link 
                        to="/dashboard" 
                        className="text-xs text-primary hover:underline font-medium block py-1"
                       >
                         {language === 'Ar' ? 'عرض النظام الإلكتروني' : 'View E-Learning System'}
                       </Link>
                    </div>
                  </PopoverContent>
                </Popover>
              </>
            )}

            {/* تبديل الثيم: في كل صفحات الموقع */}
            {(
              <Button
                variant="ghost"
                size="sm"
                className="px-1.5 md:px-3 h-[34px] md:h-[42.8px] text-foreground hover:text-primary"
                onClick={toggleTheme}
                aria-label={theme === 'light' ? t('themeDark') : t('themeLight')}
                title={theme === 'light' ? t('themeDark') : t('themeLight')}
              >
                {theme === 'light' ? <Moon className="w-5 h-5 md:w-[22px] md:h-[22px]" /> : <Sun className="w-5 h-5 md:w-[22px] md:h-[22px]" />}
              </Button>
            )}

            {/* Language Selector */}
            <Popover open={isLanguageMenuOpen} onOpenChange={setIsLanguageMenuOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-language px-1.5 md:px-4 h-[34px] md:h-[42.8px]"
                >
                  <Globe className="w-5 h-5 md:w-[22px] md:h-[22px]" />
                  <span className="hidden sm:inline ml-1 rtl:ml-0 rtl:mr-1 uppercase font-semibold text-[10px] md:text-sm">{language}</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-36 p-1 bg-card border-border/30 shadow-2xl rounded-xl" align="center" sideOffset={8}>
                <div className="flex flex-col">
                  {languages.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => {
                        setLanguage(lang.code);
                        setIsLanguageMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-start gap-3 text-left rtl:text-right px-3 py-2.5 text-xs md:text-sm hover:bg-primary/10 transition-colors font-ibm rounded-lg ${language === lang.code ? 'text-primary font-bold bg-primary/5' : 'text-foreground'
                        }`}
                    >
                      <lang.Icon />
                      <span className="text-sm font-ibm leading-none flex items-center">{lang.label}</span>
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            {inSystem && (
              <Link
                to="/"
                title={(exitLabel[language] || exitLabel.Ar).long}
                aria-label={(exitLabel[language] || exitLabel.Ar).long}
                className="ms-1 inline-flex h-[34px] md:h-10 shrink-0 items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 md:px-3.5 text-xs md:text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                data-testid="exit-system"
              >
                <House className="h-4 w-4" aria-hidden />
                <span className="hidden min-[400px]:inline">{(exitLabel[language] || exitLabel.Ar).short}</span>
              </Link>
            )}
          </div>
        </div>

      </div>
    </nav>
    <MobileBottomNav />
    </>  
  );
};

export default Navbar;
