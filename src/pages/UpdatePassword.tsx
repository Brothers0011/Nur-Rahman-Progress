import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useLanguage } from '@/hooks/useLanguage';
import { useAuth } from '@/hooks/useAuth';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ShieldCheck, Lock, Eye, EyeOff, Save, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { motion } from 'framer-motion';
import SEO from '@/components/SEO';
import { supabase } from '@/integrations/supabase/client';

const UpdatePassword = () => {
  const { t, language } = useLanguage();
  const { user, activeUserType, updatePasswordChangedStatus, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  // If not logged in, redirect to login
  if (!user) {
    return <Navigate to="/e-learning" replace />;
  }

  // If already changed password, redirect to dashboard
  if (user && user.password_changed) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword.length < 6) {
      toast({
        title: language === 'Ar' ? 'كلمة مرور ضعيفة' : 'Weak Password',
        description: language === 'Ar' ? 'يجب أن تكون كلمة المرور 6 أحرف على الأقل' : 'Password must be at least 6 characters long',
        variant: "destructive"
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      toast({
        title: language === 'Ar' ? 'خطأ' : 'Error',
        description: language === 'Ar' ? 'كلمات المرور غير متطابقة' : 'Passwords do not match',
        variant: "destructive"
      });
      return;
    }

    setIsUpdating(true);

    try {
      // 1. Update password in Supabase Auth
      const { error: authError } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (authError) throw authError;

      // 2. Update password_changed status in the specific table
      if (!activeUserType) {
        throw new Error(language === 'Ar' ? 'فشل تحديد نوع المستخدم' : 'Failed to determine user type');
      }

      await updatePasswordChangedStatus(activeUserType);

      toast({
        title: language === 'Ar' ? 'تم التحديث بنجاح' : 'Updated Successfully',
        description: language === 'Ar' ? 'تم تغيير كلمة المرور وتفعيل حسابك' : 'Password changed and account activated',
      });

      // 3. Navigate to dashboard
      navigate('/dashboard', { replace: true });
    } catch (error: any) {
      console.error('Update password error:', error);
      
      // If the password is already the same, we can consider the auth part "done" 
      // and proceed to update the database status if it's still false
      if (error.message?.includes('New password should be different')) {
        try {
          if (activeUserType) {
            await updatePasswordChangedStatus(activeUserType);
            toast({
              title: language === 'Ar' ? 'تم التحديث بنجاح' : 'Updated Successfully',
              description: language === 'Ar' ? 'تم تفعيل حسابك بنجاح' : 'Account activated successfully',
            });
            navigate('/dashboard', { replace: true });
            return;
          }
        } catch (dbError) {
          console.error('Database update error after auth skip:', dbError);
        }
      }

      toast({
        title: language === 'Ar' ? 'حدث خطأ' : 'Error Occurred',
        description: error.message === 'RLS_BLOCK_OR_NOT_FOUND' 
          ? (language === 'Ar' ? 'فشل تحديث البيانات في قاعدة البيانات. يرجى التحقق من سياسات RLS في Supabase.' : 'Failed to update database. Please check RLS policies in Supabase.') 
          : (error.message || 'Error updating password'),
        variant: "destructive"
      });
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="min-h-screen hero-gradient flex flex-col">
      <SEO
        title={language === 'Ar' ? 'تحديث كلمة المرور' : 'Update Password'}
        noindex={true}
      />
      <Navbar />

      <main className="flex-1 pt-24 pb-12 flex items-center justify-center relative overflow-hidden">
        <div className="absolute top-1/4 -right-20 w-80 h-80 bg-primary/10 rounded-full blur-[100px] animate-pulse"></div>
        <div className="absolute bottom-1/4 -left-20 w-80 h-80 bg-accent/10 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: '1s' }}></div>

        <div className="w-full max-w-[500px] px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="bg-card/40 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] shadow-2xl overflow-hidden shadow-black/20 p-8 md:p-10">
              <div className="text-center mb-8">
                <div className="inline-flex p-4 rounded-3xl bg-primary/10 text-primary mb-6 shadow-inner">
                  <ShieldCheck className="w-10 h-10" />
                </div>
                <h1 className="text-3xl font-extrabold font-ibm text-foreground mb-3">
                  {language === 'Ar' ? 'تأمين الحساب' : 'Secure Your Account'}
                </h1>
                <p className="text-muted-foreground">
                  {language === 'Ar'
                    ? 'يجب عليك تغيير كلمة المرور المؤقتة قبل المتابعة'
                    : 'You must change your temporary password before continuing'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2.5">
                  <Label htmlFor="newPassword" className="text-sm font-semibold text-foreground/80">
                    {language === 'Ar' ? 'كلمة المرور الجديدة' : 'New Password'}
                  </Label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors">
                      <Lock className="w-5 h-5" />
                    </div>
                    <Input
                      id="newPassword"
                      type={showPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full h-14 pl-24 bg-white/5 border-white/10 focus:border-primary/50 focus:ring-primary/20 rounded-2xl transition-all"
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

                <div className="space-y-2.5">
                  <Label htmlFor="confirmPassword" className="text-sm font-semibold text-foreground/80">
                    {language === 'Ar' ? 'تأكيد كلمة المرور' : 'Confirm Password'}
                  </Label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <Input
                      id="confirmPassword"
                      type={showPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full h-14 pl-12 bg-white/5 border-white/10 focus:border-primary/50 focus:ring-primary/20 rounded-2xl transition-all"
                      placeholder="••••••••"
                      required
                    />
                  </div>
                </div>

                <div className="bg-primary/5 border border-primary/10 rounded-2xl p-4 text-xs text-muted-foreground">
                  <ul className="list-disc list-inside space-y-1 rtl:text-right">
                    <li>{language === 'Ar' ? 'يجب أن تحتوي على 6 أحرف على الأقل' : 'Must be at least 6 characters'}</li>
                    <li>{language === 'Ar' ? 'استخدم مزيجاً من الحروف والأرقام' : 'Use a mix of letters and numbers'}</li>
                  </ul>
                </div>

                <Button
                  type="submit"
                  className="w-full h-14 rounded-2xl bg-primary hover:bg-primary/90 text-white font-bold text-lg shadow-lg shadow-primary/20 transition-all flex items-center justify-center gap-3 group"
                  disabled={isUpdating}
                >
                  {isUpdating ? (
                    <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <span>{language === 'Ar' ? 'حفظ وتأمين الحساب' : 'Save & Secure Account'}</span>
                      <Save className="w-5 h-5 group-hover:scale-110 transition-transform" />
                    </>
                  )}
                </Button>

                <button
                  type="button"
                  onClick={() => logout()}
                  className="w-full text-center text-sm text-muted-foreground hover:text-destructive transition-colors mt-4"
                >
                  {language === 'Ar' ? 'تسجيل الخروج' : 'Logout'}
                </button>
              </form>
            </div>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default UpdatePassword;
