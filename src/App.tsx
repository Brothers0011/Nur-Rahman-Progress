import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "@/hooks/useTheme";
import { LanguageProvider } from '@/hooks/useLanguage';
import { AuthProvider } from "@/hooks/useAuth";
import { NotificationsProvider } from "@/hooks/useNotifications";
import React, { lazy, Suspense, useEffect } from "react";
import { HelmetProvider } from "react-helmet-async";
import ScrollToTop from "@/components/ScrollToTop";

import PageLoader from "@/components/PageLoader";

// Lazy loading
// الصفحات تُحمَّل عند الحاجة، ثم تُجلب الأخرى في وقت فراغ المتصفح بعد ظهور الصفحة الأولى،
// فيصير التنقل بينها فورياً بلا شاشة تحميل.
const pages = {
  index: () => import("./pages/Index"),
  about: () => import("./pages/About"),
  courses: () => import("./pages/Courses"),
  eLearning: () => import("./pages/ELearning"),
  login: () => import("./pages/Login"),
  dashboard: () => import("./pages/Dashboard"),
  radio: () => import("./pages/Radio"),
  educationalRadio: () => import("./pages/EducationalRadio"),
  updatePassword: () => import("./pages/UpdatePassword"),
  jumaa: () => import("./pages/JumaaSermons"),
};
/** شاشات النظام الأكثر استعمالاً: تُجلب مع لوحة التحكم لمن سجّل دخوله، فتظهر دفعة واحدة بلا تحميل متتالٍ */
const systemScreens = [
  () => import("./features/teacher-home/TodayHome"),
  () => import("./components/ParentHome"),
  () => import("./features/teacher-students/MyStudents"),
  () => import("./features/teacher-home/LessonsLog"),
  () => import("./features/teacher-home/HalaqaRoute"),
];
const Index = lazy(pages.index);
const About = lazy(pages.about);
const Courses = lazy(pages.courses);
const ELearning = lazy(pages.eLearning);
const Login = lazy(pages.login);
const Dashboard = lazy(pages.dashboard);
const Radio = lazy(pages.radio);
const EducationalRadio = lazy(pages.educationalRadio);
const UpdatePassword = lazy(pages.updatePassword);
const JumaaSermons = lazy(pages.jumaa);

/** يجلب صفحات الموقع الرئيسية في الخلفية (لا يعمل مع "توفير البيانات" أو الاتصال البطيء) */
const prefetchPages = () => {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (conn?.saveData || /2g/.test(conn?.effectiveType || '')) return;
  const loggedIn = (() => {
    try {
      return !!localStorage.getItem('auth_active_type');
    } catch {
      return false;
    }
  })();
  const queue: Array<() => Promise<unknown>> = [pages.index, pages.about, pages.courses, pages.eLearning, pages.radio, pages.jumaa, pages.educationalRadio];
  if (loggedIn) queue.unshift(pages.dashboard, ...systemScreens);
  const idle = (cb: () => void) =>
    'requestIdleCallback' in window
      ? (window as Window & { requestIdleCallback: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback(cb, { timeout: 3000 })
      : setTimeout(cb, 1200);
  const next = () => {
    const load = queue.shift();
    if (!load) return;
    load().catch(() => {}).finally(() => idle(next));
  };
  idle(next);
};
const NotFound = lazy(() => import("./pages/NotFound"));

import { GlobalAudioProvider } from "@/context/GlobalAudioContext";
import GlobalAudioPlayer from "@/components/GlobalAudioPlayer";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 دقائق
      gcTime: 1000 * 60 * 10, // 10 دقائق
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const App = () => {
  useEffect(() => {
    // Add iOS class to body for specific CSS targeting
    if (typeof window !== 'undefined' && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))) {
      document.body.classList.add('is-ios');
    }
  }, []);

  useEffect(() => {
    const start = () => setTimeout(prefetchPages, 1500);
    if (document.readyState === 'complete') {
      const id = start();
      return () => clearTimeout(id);
    }
    window.addEventListener('load', start, { once: true });
    return () => window.removeEventListener('load', start);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LanguageProvider>
          <GlobalAudioProvider>
            <AuthProvider>
              <NotificationsProvider>
                <TooltipProvider>
                  <Toaster />
                  <Sonner />
                  <BrowserRouter>
                    <ScrollToTop />
                    <HelmetProvider>
                      <Suspense fallback={<PageLoader />}>
                        <Routes>
                          <Route path="/" element={<Index />} />
                          <Route path="/about" element={<About />} />
                          <Route path="/courses" element={<Courses />} />
                          <Route path="/e-learning" element={<ELearning />} />
                          <Route path="/login/:type" element={<Login />} />
                          <Route path="/dashboard" element={<Dashboard />} />
                          <Route path="/radio" element={<Radio />} />
                          <Route path="/educational-radio" element={<EducationalRadio />} />
                          <Route path="/jumaa" element={<JumaaSermons />} />
                          <Route path="/update-password" element={<UpdatePassword />} />
                          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                          <Route path="*" element={<NotFound />} />
                        </Routes>
                      </Suspense>
                    </HelmetProvider>
                    <GlobalAudioPlayer />
                  </BrowserRouter>
                </TooltipProvider>
              </NotificationsProvider>
            </AuthProvider>
          </GlobalAudioProvider>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
