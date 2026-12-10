import React, { useState, useEffect, Suspense } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage, SystemI18nScope } from '@/hooks/useLanguage';
import { useSystemTheme } from '@/hooks/useTheme';
import PageLoader from '@/components/PageLoader';
import { isIOS } from '@/utils/deviceDetection';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Navbar, { type SystemTab } from '@/components/Navbar';
import Footer from '@/components/Footer';
import { SECTIONS, MENU, ParentHome, TodayHome } from '@/app/sections';
import { isHelperUsername } from '@/utils/assistantAccess';
import { canAccess, isHelper as isHelperUser, TEACHER_MORE } from '@/lib/permissions';
import { TeacherTabBar } from '@/features/teacher-home/TeacherTabBar';
import { MoreMenu } from '@/features/teacher-home/MoreMenu';
import { TAB_OF_SECTION, type TeacherTab } from '@/features/teacher-home/nav';
import { FamilyTabBar, familyTabOf, type FamilyTab } from '@/features/system-nav/FamilyTabBar';
import { FamilyMore } from '@/features/system-nav/FamilyMore';
import { useNotifications } from '@/hooks/useNotifications';

import { LogOut, Settings, Mail, ArrowRight, ArrowLeft, Loader2, CalendarDays, Users, History, MoreHorizontal, Home, Calendar, BookOpen, Trophy } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import SEO from '@/components/SEO';

/** مؤشر صغير أثناء تحميل قسم لأول مرة (كل قسم ملف منفصل يُنزَّل عند فتحه) */
// يظهر بعد لحظة فقط: إن حُمِّل القسم بسرعة لا يومض مؤشر ثم يختفي
const SectionLoading = ({ label }: { label: string }) => (
  <div className="flex justify-center py-16 animate-in fade-in fill-mode-both duration-300 delay-300" role="status" aria-label={label}>
    <Loader2 className="w-8 h-8 animate-spin text-primary" />
  </div>
);

/** روابط قديمة: أسماء أقسام تغيّرت. "إدارة الحضور" صارت "اليوم" (رئيسية المعلم) */
const normalizeSection = (section: string | null) => {
  if (section === 'attendance-record') return 'attendance';
  if (section === 'attendance-mgmt') return null;
  return section;
};

const Dashboard = () => {
  const { user, logoutFromType, loading: authLoading } = useAuth();
  const { tSystem: t, language } = useLanguage();
  // النمط النهاري (إن اختاره المستخدم) داخل لوحة التحكم فقط
  useSystemTheme();
  // مشغّل الصوت العام يعلو الشريط السفلي للنظام على الهاتف والتابلت (انظر has-system-nav في index.css)
  useEffect(() => {
    document.body.classList.add('has-system-nav');
    return () => document.body.classList.remove('has-system-nav');
  }, []);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { notifications, markAsRead, unreadCountPerSection, loading: notifLoading } = useNotifications();
  const [selected, setSelected] = useState(normalizeSection(searchParams.get('section')));
  const [isPermissionMgmtVisible, setIsPermissionMgmtVisible] = useState(false);
  const [isReady, setIsReady] = useState(false);


  // Mark as ready as soon as auth loading finishes
  useEffect(() => {
    if (!authLoading) {
      setIsReady(true);
    }
  }, [authLoading]);

  useEffect(() => {
    // أسماء أقسام قديمة في الإشعارات والروابط
    const section = normalizeSection(searchParams.get('section'));
    if (section !== selected) {
      setSelected(section);
    }
  }, [searchParams]);

  // Show global loader during auth check or initial stability delay
  if (authLoading || !isReady) {
    return <PageLoader />;
  }

  // Redirect if no user found after loading stabilizes
  if (!user) {
    return <Navigate to="/e-learning" replace />;
  }

  // ولي الأمر لا يُجبر على تغيير كلمة المرور (يغيّرها من الإعدادات متى شاء)،
  // ولا حساب الأستاذ المساعد (يدخل بمسح رمز QR)
  if (!user.password_changed && user.type !== 'parent' && !isHelperUsername(user.username)) {
    return <Navigate to="/update-password" replace />;
  }

  // رابط قديم باسم قسم تغيّر: نكتب الاسم الجديد في العنوان
  const rawSection = searchParams.get('section');
  if (rawSection && normalizeSection(rawSection) !== rawSection) {
    const renamed = normalizeSection(rawSection);
    return <Navigate to={renamed ? `/dashboard?section=${renamed}` : '/dashboard'} replace />;
  }

  // حارس الصلاحيات: من يكتب عنوان قسم لا يملك صلاحيته (?section=...) يعود إلى الرئيسية
  if (selected && !canAccess(user, selected)) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleLogout = async () => {
    await logoutFromType(user.type);
    navigate('/e-learning');
  };

  const handleClick = (item: { id: string }) => {
    setSelected(item.id);
    setSearchParams({ section: item.id });
  };

  // المعلم يرجع من أقسام "المزيد" إلى "المزيد"، والأسرة إلى الرئيسية
  const handleBackToDashboard = () => {
    if (user.type === 'teacher' && !isHelperUser(user)) {
      setSelected(TEACHER_MORE);
      setSearchParams({ section: TEACHER_MORE });
      return;
    }
    setSelected(null);
    setSearchParams({});
  };

  const selectTab = (tab: TeacherTab) => {
    const section = tab === 'today' ? null : tab;
    setSelected(section);
    setSearchParams(section ? { section } : {});
    window.scrollTo({ top: 0 });
  };

  const getSystemTitle = () => {
    switch (user.type) {
      case 'student':
        return t('studentSystemTitle');
      case 'teacher':
        return t('teacherSystemTitle');
      case 'parent':
        return t('parentSystemTitle');
      default:
        return '';
    }
  };

  // أزرار الرئيسية من سجل الأقسام (src/app/sections.tsx). من لا يملك صلاحية القسم لا يراه
  // (والمساعد يرى إدارة الحضور فقط): انظر src/lib/permissions.ts
  const getMenuItems = () => {
    const items = (MENU[user.type as keyof typeof MENU] || []).map((item) => ({
      ...item,
      title: item.title ? item.title(language) : t(item.titleKey),
    }));
    return user.type === 'teacher' ? items.filter((item) => canAccess(user, item.id)) : items;
  };

  const menuItems = getMenuItems();
  const BackArrow = language === 'Ar' ? ArrowRight : ArrowLeft;

  // [م6] شاشات المعلم: "اليوم" والتبويبات وشاشة الحلقة (docs/TEACHER_DAY.md)
  const isTeacher = user.type === 'teacher';
  const helper = isHelperUser(user);
  const teacherLayout = isTeacher && selected ? SECTIONS[selected]?.layout : undefined;
  const isTeacherScreen =
    isTeacher && (!selected || selected === TEACHER_MORE || teacherLayout === 'teacher-tab' || teacherLayout === 'teacher-focus');
  const isFocus = teacherLayout === 'teacher-focus';
  const showTabs = isTeacherScreen && !helper && !isFocus;
  const activeTab: TeacherTab = selected ? TAB_OF_SECTION[selected] ?? 'more' : 'today';
  const unreadOf = (id: string) => (isIOS() ? 0 : unreadCountPerSection[id] || 0);
  const moreItems = isTeacher ? menuItems.map(item => ({ id: item.id, title: item.title, icon: item.icon, unread: unreadOf(item.id) })) : [];

  // ولي الأمر والطالب: شريط سفلي (الرئيسية، الحضور، التسميع، النقاط، المزيد) بدل قائمة الهمبرغر
  const isFamily = user.type === 'parent' || user.type === 'student';
  const familyMoreIds = ['announcements', 'permissions'];
  const familyMoreItems = menuItems
    .filter(item => familyMoreIds.includes(item.id))
    .map(item => ({ id: item.id, title: item.title, icon: item.icon, unread: unreadOf(item.id) }));
  const familyPointsLabel = menuItems.find(item => item.id === 'points-record')?.title;
  const selectFamilyTab = (tab: FamilyTab) => {
    const section = tab === 'home' ? null : tab;
    setSelected(section);
    setSearchParams(section ? { section } : {});
    window.scrollTo({ top: 0 });
  };
  const openFamilySection = (id: string) => {
    handleClick({ id });
    if (!isIOS()) notifications.filter(n => n.section_id === id && !n.is_read).forEach(n => markAsRead(n.id));
  };

  // شريط واحد لكل مقاس: على الشاشات الكبيرة تظهر هذه التبويبات في الشريط العلوي،
  // وعلى الهاتف والتابلت في الشريط السفلي (TeacherTabBar / FamilyTabBar).
  const teacherMoreBadge = moreItems.reduce((sum, item) => sum + (item.unread || 0), 0);
  const familyMoreBadge = familyMoreItems.reduce((sum, item) => sum + (item.unread || 0), 0);
  // تبويبات المعلم تبقى ظاهرة في كل أقسامه (ما عدا شاشة الحلقة والمساعد)، وأقسام "المزيد" تُحسب تحت "المزيد"
  const showTeacherNav = isTeacher && !helper && !isFocus;
  const systemTabs: SystemTab[] | undefined = showTeacherNav
    ? [
        { id: 'today', label: t('tabToday'), icon: CalendarDays, active: activeTab === 'today', onSelect: () => selectTab('today') },
        { id: 'my-students', label: t('tabMyStudents'), icon: Users, active: activeTab === 'my-students', onSelect: () => selectTab('my-students') },
        { id: 'lessons-log', label: t('tabLog'), icon: History, active: activeTab === 'lessons-log', onSelect: () => selectTab('lessons-log') },
        { id: 'more', label: t('tabMore'), icon: MoreHorizontal, active: activeTab === 'more', badge: teacherMoreBadge, onSelect: () => selectTab('more') },
      ]
    : isFamily
      ? [
          { id: 'home', label: t('home'), icon: Home, active: familyTabOf(selected) === 'home', onSelect: () => selectFamilyTab('home') },
          { id: 'attendance', label: t('attendanceRecord'), icon: Calendar, active: familyTabOf(selected) === 'attendance', onSelect: () => selectFamilyTab('attendance') },
          { id: 'recitation', label: t('recitationRecord'), icon: BookOpen, active: familyTabOf(selected) === 'recitation', onSelect: () => selectFamilyTab('recitation') },
          { id: 'points-record', label: familyPointsLabel || t('pointsManagement'), icon: Trophy, active: familyTabOf(selected) === 'points-record', onSelect: () => selectFamilyTab('points-record') },
          { id: 'more', label: t('tabMore'), icon: MoreHorizontal, active: familyTabOf(selected) === 'more', badge: familyMoreBadge, onSelect: () => selectFamilyTab('more') },
        ]
      : undefined;

  const renderTeacher = () => {
    let content: React.ReactNode;
    if (!selected) content = <TodayHome />;
    else if (selected === TEACHER_MORE)
      content = (
        <MoreMenu
          items={moreItems}
          onOpen={id => {
            handleClick({ id });
            if (!isIOS()) notifications.filter(n => n.section_id === id && !n.is_read).forEach(n => markAsRead(n.id));
          }}
          onSettings={() => handleClick({ id: 'settings' })}
          onEmail={() => window.open('https://mail.nur-rahman.com', '_blank')}
          onLogout={handleLogout}
        />
      );
    else content = SECTIONS[selected].render({ user, t, onBack: handleBackToDashboard });
    return (
      <motion.main
        key={`${selected || 'today'}-teacher`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, transition: { duration: 0.06 } }}
        transition={{ duration: 0.16, ease: 'easeOut' }}
        className={`flex-1 pt-[104px] md:pt-[124px] ${showTabs ? 'pb-24 lg:pb-12' : 'pb-8'}`}
      >
        <Suspense fallback={<SectionLoading label={t('loading')} />}>
          {isFocus ? content : <div className="container mx-auto max-w-6xl px-4">{content}</div>}
        </Suspense>
      </motion.main>
    );
  };

  const renderContent = () => {
    if (isTeacherScreen) return renderTeacher();
    if (isFamily && selected === TEACHER_MORE) {
      return (
        <motion.main
          key="family-more"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.06 } }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className={`flex-1 pt-[104px] md:pt-[124px] pb-24 lg:pb-12`}
        >
          <div className="container mx-auto px-4">
            <FamilyMore
              items={familyMoreItems}
              onOpen={openFamilySection}
              onSettings={() => handleClick({ id: 'settings' })}
              onLogout={handleLogout}
            />
          </div>
        </motion.main>
      );
    }
    if (!selected) {
      return (
        <motion.main
          key="dashboard-main"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.06 } }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className={`flex-1 pt-[110px] pb-12 max-lg:pb-24`}
        >
          <div className="container mx-auto px-4">
            <div className={`flex flex-col sm:flex-row flex-wrap justify-between items-stretch mb-8 gap-4 sm:gap-6 ${isFamily ? 'max-w-5xl mx-auto' : ''}`}>
              <div className="text-center sm:text-start lg:rtl:text-right order-1 sm:order-1 flex flex-col justify-center">
                <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold leading-tight text-foreground">
                  {t('welcome')} <span className="text-primary">{user.name || user.first_name || t('userNumber')}</span>
                </h1>
                <span className="mx-auto sm:mx-0 mt-2 mb-2 block h-[3px] w-12 rounded-full bg-gradient-to-r from-gold to-gold/20 rtl:bg-gradient-to-l" aria-hidden />
                <p className="text-base sm:text-lg text-muted-foreground font-medium">
                  {getSystemTitle()}
                </p>
              </div>

              {!isFamily && (
              <div className="flex flex-wrap justify-center items-center gap-3 w-full sm:w-auto order-2 sm:order-3">
                {user.type === 'teacher' && (
                  <Button
                    onClick={() => window.open('https://mail.nur-rahman.com', '_blank')}
                    variant="outline"
                    size="default"
                    className="relative overflow-hidden group flex-1 sm:flex-none bg-gradient-to-r from-primary/10 to-primary/0 border border-primary/30 hover:border-primary text-primary hover:text-primary-foreground transition-all duration-500 shadow-sm hover:shadow-[0_0_20px_hsl(var(--primary)/0.3)] min-w-[140px] font-bold order-3 sm:order-1"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-primary to-primary/90 opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-in-out"></div>
                    <Mail className="w-4 h-4 me-2 relative z-10" />
                    <span className="relative z-10">{t('organizationEmail')}</span>
                  </Button>
                )}
                <Button
                  onClick={() => setSelected('settings')}
                  variant="outline"
                  size="default"
                  className="flex-1 sm:flex-none transition-all duration-300 shadow-sm order-1 sm:order-2 hover:bg-primary/5 hover:text-primary hover:border-primary/40 hover:shadow-md"
                >
                  <Settings className="w-4 h-4 me-2" />
                  {t('settings') || 'الإعدادات'}
                </Button>
                <Button
                  onClick={handleLogout}
                  variant="outline"
                  size="default"
                  className="flex-1 sm:flex-none hover:bg-destructive hover:text-white transition-all duration-300 shadow-sm order-2 sm:order-3"
                >
                  <LogOut className="w-4 h-4 me-2" />
                  {t('logout')}
                </Button>
              </div>
              )}
            </div>

            {(user.type === 'parent' || user.type === 'student') && (
              <div className="max-w-5xl mx-auto mb-10">
                <Suspense fallback={<SectionLoading label={t('loading')} />}>
                <ParentHome
                  parentId={user.type === 'parent' ? user.id : undefined}
                  student={user.type === 'student' && user.student_number ? {
                    id: user.id,
                    student_number: user.student_number,
                    first_name: user.first_name || user.name || '',
                    last_name: user.last_name || '',
                    class_name: user.class_name || '',
                  } : undefined}
                  onOpenSection={(id) => handleClick({ id })}
                />
                </Suspense>
              </div>
            )}
            {/* الأسرة: كل الأقسام في التبويبات، فلا تتكرر بطاقاتها هنا */}
            {!isFamily && (
            <div className={`grid ${user.type === 'teacher' ? 'grid-cols-1' : 'grid-cols-2'} sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6 max-w-7xl mx-auto`}>
              {menuItems.map((item) => {
                const IconComponent = item.icon;
                const unreadCount = isIOS() ? 0 : (unreadCountPerSection[item.id] || 0);
                const hasUnread = unreadCount > 0;

                return (
                  <Card
                    key={item.id}
                    className={`group cursor-pointer rounded-card bg-surface-2 border-border/80 shadow-paper hover:border-primary/40 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-e2 relative ${hasUnread ? 'border-primary/50 ring-1 ring-primary/20' : ''}`}
                    onClick={() => {
                      handleClick(item);
                      // Mark relevant notifications as read
                      if (!isIOS()) {
                        notifications
                          .filter(n => n.section_id === item.id && !n.is_read)
                          .forEach(n => markAsRead(n.id));
                      }
                    }}
                  >
                    {hasUnread && !isIOS() && (
                      <div className="absolute -top-2 -right-2 w-6 h-6 bg-primary text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-lg z-10">
                        {unreadCount}
                      </div>
                    )}
                    <CardContent className={`text-center h-full flex flex-col justify-center ${user.type === 'teacher' ? 'p-6 min-h-[140px]' : 'p-4 min-h-[110px]'}`}>
                      <div className="mb-4 flex justify-center">
                        <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/25 to-primary/5 ring-1 ring-primary/20 shadow-sm flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${hasUnread ? 'from-primary/40' : ''}`}>
                          <IconComponent className="w-7 h-7 text-primary" />
                        </div>
                      </div>
                      <h3 className="font-display text-[15px] sm:text-lg font-bold text-foreground group-hover:text-primary transition-colors duration-200 leading-relaxed py-1">
                        {item.title}
                      </h3>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
            )}
          </div>
        </motion.main>
      );
    }

    // common wrapper for all sub-sections
    const sectionWrapper = (id, content, maxWidth = "max-w-7xl") => (
      <motion.div
        key={`${id}-page`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, transition: { duration: 0.06 } }}
        transition={{ duration: 0.16, ease: 'easeOut' }}
        className={`flex-1 pt-[110px] pb-12 max-lg:pb-24`}
      >
        <div className={`container mx-auto px-4 ${maxWidth}`}>
          {/* أقسام الأسرة التي لها تبويب لا تحتاج زر رجوع */}
          {!(isFamily && familyTabOf(id) !== 'more') && (
          <Button
            onClick={handleBackToDashboard}
            variant="outline"
            className="mb-6 flex items-center gap-2 hover:bg-accent hover:text-accent-foreground transition-colors"
          >
            <BackArrow className="w-4 h-4" />
            {t('backToDashboard')}
          </Button>
          )}
          {content}
        </div>
      </motion.div>
    );

    const section = SECTIONS[selected];
    if (!section) return null;
    const content = (
      <Suspense fallback={<SectionLoading label={t('loading')} />}>
        {section.render({ user, t, onBack: handleBackToDashboard })}
      </Suspense>
    );
    if (section.layout === 'bare') {
      return (
        <motion.div
          key={`${selected}-page`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.06 } }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className={`flex-1 pt-24 pb-12 max-lg:pb-24`}
        >
          {content}
        </motion.div>
      );
    }
    return sectionWrapper(selected, content, section.maxWidth);
  };

  return (
    <SystemI18nScope.Provider value={true}>
    <div className="min-h-screen min-h-[100dvh] hero-gradient flex flex-col">
      <SEO
        title={language === 'Ar'
          ? `نظام ${user.type === 'student' ? 'الطالب' : user.type === 'teacher' ? 'المعلم' : 'ولي الأمر'}`
          : `${user.type.charAt(0).toUpperCase() + user.type.slice(1)} System`
        }
        noindex={true}
      />
      <Navbar systemTabs={systemTabs} />
      {isIOS() ? (
        renderContent()
      ) : (
        <AnimatePresence mode="wait">
          {renderContent()}
        </AnimatePresence>
      )}
            {!(showTeacherNav || isFamily) ? (
        <Footer />
      ) : (
        // داخل النظام: الفوتر نفسه على الشاشات الكبيرة حتى لا يبدو منفصلاً عن الموقع (على الهاتف يكفي الشريط السفلي)
        <div className="hidden lg:block">
          <Footer />
        </div>
      )}
      {showTeacherNav && (
        <TeacherTabBar
          active={activeTab}
          onSelect={selectTab}
          moreBadge={teacherMoreBadge}
        />
      )}
      {isFamily && (
        <FamilyTabBar
          active={familyTabOf(selected)}
          onSelect={selectFamilyTab}
          moreBadge={familyMoreBadge}
          pointsLabel={familyPointsLabel}
        />
      )}
    </div>
    </SystemI18nScope.Provider>
  );
};

export default Dashboard;
