import React, { useState, useEffect, useRef } from 'react';
import { useParams, Navigate, useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useLanguage } from '@/hooks/useLanguage';
import { useAuth } from '@/hooks/useAuth';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { ArrowLeft, ArrowRight, User, Lock, ShieldCheck, ChevronRight, ChevronLeft, Eye, EyeOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Turnstile from 'react-turnstile';
import { motion, AnimatePresence } from 'framer-motion';
import SEO from '@/components/SEO';
import { sanitizeInput } from '@/utils/security';
import { isIOS } from '@/utils/deviceDetection';
import { isHelperLinkExpired, readHelperCredentialsFromHash } from '@/utils/assistantAccess';


const Login = () => {
  const { type } = useParams<{ type: string }>();
  const { t, language } = useLanguage();
  const { login, loading, isLoggedInAs, setActiveUserType } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [userNumber, setUserNumber] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(() => !isIOS());

  const [isLogging, setIsLogging] = useState(false);
  const [attempts, setAttempts] = useState(() => {
    return parseInt(sessionStorage.getItem(`login_attempts_${type}`) || '0');
  });
  const [captchaValue, setCaptchaValue] = useState<string | null>(null);
  const [hasSolvedCaptcha, setHasSolvedCaptcha] = useState(() => {
    return sessionStorage.getItem(`has_solved_captcha_${type}`) === 'true';
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordHint, setShowPasswordHint] = useState(false);

  useEffect(() => {
    sessionStorage.setItem(`login_attempts_${type}`, attempts.toString());
  }, [attempts, type]);

  const captchaRef = useRef(null);

  // New Logic: First threshold 10, then every 20 attempts
  const firstThreshold = 10;
  const subsequentInterval = 20;

  const shouldShowCaptcha = !hasSolvedCaptcha 
    ? (attempts >= firstThreshold) 
    : (attempts >= firstThreshold && (attempts - firstThreshold) % subsequentInterval === 0);

  // دخول الأستاذ المساعد من رمز QR أو رابط واتساب: /login/teacher#a=...
  const [helperCreds] = useState(() =>
    type === 'teacher' && typeof window !== 'undefined' ? readHelperCredentialsFromHash(window.location.hash) : null
  );
  useEffect(() => {
    if (!helperCreds) return;
    // حذف بيانات الدخول من شريط العنوان فوراً
    window.history.replaceState(null, '', window.location.pathname);
    // الرابط صالح حتى نهاية يوم الحلقة فقط
    if (isHelperLinkExpired(helperCreds)) {
      toast({ title: t('helperLinkExpiredTitle'), description: t('helperLinkExpiredHint'), variant: 'destructive' });
      return;
    }
    let cancelled = false;
    (async () => {
      setIsLogging(true);
      const result = await login(helperCreds.username, helperCreds.password, 'teacher', true);
      if (cancelled) return;
      setIsLogging(false);
      if (result.success) {
        navigate('/dashboard', { replace: true });
      } else {
        toast({
          title: 'رمز الدخول غير صالح',
          description: 'ربما أنشأ المعلم رمزاً جديداً. اطلب منه الرمز الجديد.',
          variant: 'destructive'
        });
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [helperCreds]);

  // Redirect if already logged in - Optimized for Safari stability
  useEffect(() => {
    let isMounted = true;
    
    if (type && isLoggedInAs(type) && !helperCreds) {
      setActiveUserType(type);
      // Small delay ensures storage is synced on slower iOS devices
      const timer = setTimeout(() => {
        if (isMounted) navigate('/dashboard', { replace: true });
      }, 0);
      return () => {
        isMounted = false;
        clearTimeout(timer);
      };
    }
  }, [type]);

  // Validate system type
  if (!type || !['student', 'parent', 'teacher'].includes(type)) {
    return <Navigate to="/e-learning" replace />;
  }


  const getSystemTitle = () => {
    switch (type) {
      case 'student': return t('studentSystem');
      case 'parent': return t('parentSystem');
      case 'teacher': return t('teacherSystem');
      default: return '';
    }
  };

  const getSystemColors = () => {
    switch (type) {
      case 'student': return 'from-blue-500/20 to-cyan-500/20 text-blue-500';
      case 'parent': return 'from-purple-500/20 to-pink-500/20 text-purple-500';
      case 'teacher': return 'from-amber-500/20 to-orange-500/20 text-amber-500';
      default: return 'from-primary/20 to-primary/10 text-primary';
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!userNumber || !password) {
      toast({
        title: language === 'Ar' ? 'خطأ' : 'Error',
        description: t('errorTitleContent'),
        variant: "destructive"
      });
      return;
    }

    // Check if captcha is required and not solved
    if (shouldShowCaptcha && !captchaValue) {
      toast({
        title: t('securityCheck') || (language === 'Ar' ? 'تحقق من الأمان' : 'Security Check'),
        description: language === 'Ar' ? 'يجب التحقق من الأمان أولا' : 'Please complete security verification first',
        variant: "destructive"
      });
      return;
    }

    setIsLogging(true);

    // Sanitize inputs as an extra layer of defense
    const safeUserNumber = sanitizeInput(userNumber).toUpperCase();
    const safePassword = password; 

    try {
      const result = await login(safeUserNumber, safePassword, type, rememberMe);

      if (result.success) {
        // Clear Turnstile explicitly for Safari stability
        setCaptchaValue(null);
        toast({
          title: language === 'Ar' ? 'تم تسجيل الدخول بنجاح' : 'Login Successful',
          description: t('welcome')
        });
        setAttempts(0);
        sessionStorage.removeItem(`login_attempts_${type}`);
        sessionStorage.removeItem(`has_solved_captcha_${type}`);
        setCaptchaValue(null);
        setHasSolvedCaptcha(false);
        setShowPasswordHint(false);
        
        const redirectDelay = 0;
        
        setTimeout(() => {
          if (result.mustUpdatePassword) {
            navigate('/update-password', { replace: true });
          } else {
            navigate('/dashboard', { replace: true });
          }
        }, redirectDelay);
      } else {
        toast({
          title: language === 'Ar' ? 'خطأ في تسجيل الدخول' : 'Login Error',
          description: result.error || (language === 'Ar' ? 'حدث خطأ غير متوقع' : 'Unexpected error occurred'),
          variant: "destructive"
        });
        setAttempts(prev => {
          const next = prev + 1;
          if (next === 3) {
            setShowPasswordHint(true);
          }
          return next;
        });
        setCaptchaValue(null); 
      }
    } finally {
      setIsLogging(false);
    }
  };

  const isDark = typeof window !== 'undefined' && (
      window.matchMedia?.('(prefers-color-scheme: dark)').matches || 
      document.documentElement.classList.contains('dark')
  );
  const systemColors = getSystemColors();
  const BackIcon = language === 'Ar' ? ArrowRight : ArrowLeft;
  const NextIcon = language === 'Ar' ? ArrowLeft : ArrowRight;

  return (
    <div className="min-h-screen min-h-[100dvh] hero-gradient flex flex-col">
      <SEO
        title={language === 'Ar'
          ? `نظام ${type === 'student' ? 'الطالب' : type === 'teacher' ? 'المعلم' : 'ولي الأمر'}`
          : `${type.charAt(0).toUpperCase() + type.slice(1)} System`
        }
        description={language === 'Ar' ? `تسجيل الدخول إلى نظام ${getSystemTitle()}` : `Login to ${getSystemTitle()}`}
        noindex={true}
      />
      <Navbar />

      <main className="flex-1 pt-24 pb-12 flex items-center justify-center relative overflow-hidden">
        {/* Abstract Background Shapes */}
        <div className="absolute top-1/4 -right-20 w-80 h-80 bg-primary/10 rounded-full blur-[100px] animate-pulse"></div>
        <div className="absolute bottom-1/4 -left-20 w-80 h-80 bg-accent/10 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: '1s' }}></div>

        <div className="w-full max-w-[480px] px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            {/* Back Button */}
            <Button
              variant="ghost"
              onClick={() => navigate('/e-learning')}
              className="mb-6 hover:bg-white/10 text-muted-foreground hover:text-foreground transition-all flex items-center gap-2 group"
            >
              <BackIcon className="w-4 h-4 group-hover:-translate-x-1 rtl:group-hover:translate-x-1 transition-transform" />
              <span>{t('back') || (language === 'Ar' ? 'رجوع' : 'Back')}</span>
            </Button>

            <div className="bg-card/40 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] shadow-2xl overflow-hidden shadow-black/20">
              {/* Header with System Icon */}
              <div className={`h-2 bg-gradient-to-r ${systemColors.split(' ').slice(0, 2).join(' ')}`}></div>

              <div className="p-8 md:p-10">
                <div className="text-center mb-10">
                  <div className={`inline-flex p-4 rounded-3xl ${systemColors.split(' ').slice(2).join(' ')} bg-white/5 mb-6 shadow-inner`}>
                    <ShieldCheck className="w-10 h-10" />
                  </div>
                  <h1 className="text-3xl font-extrabold font-ibm text-foreground mb-3">
                    {t('systemLogin')} {getSystemTitle()}
                  </h1>
                  <p className="text-muted-foreground">
                    {language === 'Ar'
                      ? 'يرجى إدخال بيانات الاعتماد الخاصة بك للمتابعة'
                      : 'Please enter your credentials to continue'}
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* User Number Input */}
                  <div className="space-y-2.5">
                    <Label htmlFor="userNumber" className="text-sm font-semibold text-foreground/80 px-1">
                      {t('userNumber')}
                    </Label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors">
                        <User className="w-5 h-5" />
                      </div>
                      <Input
                        id="userNumber"
                        type="text"
                        value={userNumber}
                        onChange={(e) => setUserNumber(e.target.value.toUpperCase())}
                        className="w-full h-14 pl-12 bg-white/5 border-white/10 focus:border-primary/50 focus:ring-primary/20 rounded-2xl transition-all text-base"
                        placeholder={language === 'Ar' ? 'رقم المستخدم' : 'User Number'}
                        required
                      />
                    </div>
                  </div>

                  {/* Password Input */}
                  <div className="space-y-2.5">
                    <div className="flex justify-between items-center px-1">
                      <Label htmlFor="password" className="text-sm font-semibold text-foreground/80">
                        {t('uPassword')}
                      </Label>
                    </div>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors">
                        <Lock className="w-5 h-5" />
                      </div>
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full h-14 pl-24 bg-white/5 border-white/10 focus:border-primary/50 focus:ring-primary/20 rounded-2xl transition-all text-base"
                        placeholder="••••••••"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute left-14 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  {/* Remember Me Checkbox - Hidden on iOS as requested */}
                  {!isIOS() && (
                    <div className="flex items-center space-x-2 rtl:space-x-reverse px-1">
                      <Checkbox
                        id="rememberMe"
                        checked={rememberMe}
                        onCheckedChange={(checked) => setRememberMe(checked === true)}
                        className="rounded-md border-white/20 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                      />
                      <label
                        htmlFor="rememberMe"
                        className="text-sm font-medium text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors"
                      >
                        {language === 'Ar' ? 'تذكرني على هذا الجهاز' : 'Remember me on this device'}
                      </label>
                    </div>
                  )}

                  {/* Login Button */}
                  <Button
                    type="submit"
                    className="w-full h-14 rounded-2xl bg-primary hover:bg-primary/90 text-white font-bold text-lg shadow-lg shadow-primary/20 transition-all flex items-center justify-center gap-3 group"
                    disabled={isLogging || loading}
                  >
                    {isLogging ? (
                      <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <span>{t('login')}</span>
                        <NextIcon className="w-5 h-5 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" />
                      </>
                    )}
                  </Button>


                </form>
              </div>

            </div>
          </motion.div>
        </div>
      </main >

      {/* Blocking Verification Modal - Moved to root for full screen coverage */}
      {!isIOS() ? (
        <AnimatePresence>
          {shouldShowCaptcha && !captchaValue && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center bg-background/90 backdrop-blur-xl p-4"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-card border border-border rounded-3xl shadow-2xl p-8 max-w-sm w-full text-center space-y-6 relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-500 to-orange-500"></div>

                <div className="w-20 h-20 rounded-full bg-amber-500/10 flex items-center justify-center mx-auto text-amber-500 animate-pulse">
                  <ShieldCheck className="w-10 h-10" />
                </div>

                <div className="space-y-3">
                  <h3 className="text-2xl font-bold font-ibm">
                    {t('securityCheck')}
                  </h3>
                  <p className="text-muted-foreground">
                    {language === 'Ar'
                      ? 'لأسباب أمنية، يرجى تأكيد هويتك للمتابعة.'
                      : 'For security reasons, please verify your identity to continue.'}
                  </p>
                </div>

                <div className="flex justify-center rounded-2xl overflow-hidden border border-border bg-background shadow-inner p-4">
                  <Turnstile
                    sitekey="0x4AAAAAACFMQRbKLvtDQNrP"
                    onSuccess={(token) => {
                      setCaptchaValue(token);
                      setHasSolvedCaptcha(true);
                      sessionStorage.setItem(`has_solved_captcha_${type}`, 'true');
                    }}
                    theme={isDark ? 'dark' : 'light'}
                    language={language.toLowerCase()}
                  />
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      ) : (
        shouldShowCaptcha && !captchaValue && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background p-4">
            <div className="bg-card border border-border rounded-3xl p-8 max-w-sm w-full text-center space-y-6">
              <div className="w-20 h-20 rounded-full bg-amber-500/10 flex items-center justify-center mx-auto text-amber-500">
                <ShieldCheck className="w-10 h-10" />
              </div>
              <div className="space-y-3">
                <h3 className="text-2xl font-bold font-ibm">{t('securityCheck')}</h3>
                <p className="text-muted-foreground">
                  {language === 'Ar'
                    ? 'لأسباب أمنية، يرجى تأكيد هويتك للمتابعة.'
                    : 'For security reasons, please verify your identity to continue.'}
                </p>
              </div>
              <div className="flex justify-center p-4 bg-background border border-border rounded-2xl">
                <Turnstile
                  sitekey="0x4AAAAAACFMQRbKLvtDQNrP"
                  onSuccess={(token) => {
                    setCaptchaValue(token);
                    setHasSolvedCaptcha(true);
                    sessionStorage.setItem(`has_solved_captcha_${type}`, 'true');
                  }}
                  theme={isDark ? 'dark' : 'light'}
                  language={language.toLowerCase()}
                />
              </div>
            </div>
          </div>
        )
      )}

      <AnimatePresence>
        {showPasswordHint && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-background/90 backdrop-blur-xl p-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-card border border-border rounded-[2.5rem] shadow-2xl p-8 md:p-10 max-w-md w-full text-center space-y-6 relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-primary/50"></div>

              <div className="w-20 h-20 rounded-3xl bg-primary/10 flex items-center justify-center mx-auto text-primary">
                <Lock className="w-10 h-10" />
              </div>

              <div className="space-y-3">
                <h3 className="text-2xl font-bold font-ibm">
                  {language === 'Ar' ? 'تنبيه تسجيل الدخول' : 'Login Hint'}
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  {type === 'student' 
                    ? (language === 'Ar' 
                        ? 'يرجى الملاحظة أنه تم إعادة تعيين كلمات المرور لجميع حسابات الطلاب إلى 123 إذا لم يتم تغييرها من قبل.' 
                        : 'Please note that student account passwords have been reset to 123 if not previously changed.')
                    : type === 'parent'
                    ? (language === 'Ar'
                        ? 'يرجى الملاحظة أنه تم إعادة تعيين كلمات المرور لجميع حسابات أولياء الأمور إلى 12356 إذا لم يتم تغييرها من قبل.'
                        : 'Please note that parent account passwords have been reset to 12356 if not previously changed.')
                    : (language === 'Ar' ? 'يرجى التأكد من بيانات الاعتماد الخاصة بك.' : 'Please verify your credentials.')
                  }
                </p>
              </div>

              <Button 
                onClick={() => setShowPasswordHint(false)}
                className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold"
              >
                {t('confirm') || (language === 'Ar' ? 'فهمت' : 'OK')}
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div >
  );
};

export default Login;
