import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { endOfDay, isHelperUsername } from '@/utils/assistantAccess';
import { supabase } from '@/integrations/supabase/client';

export interface User {
  id: string;
  auth_user_id?: string;
  username: string;
  name?: string;
  first_name?: string;
  last_name?: string;
  age?: number;
  class_name?: string;
  parent_id?: string;
  classes?: string[];
  student_number?: number;
  type: 'teacher' | 'student' | 'parent';
  password_changed?: boolean;
  can_manage_attendance?: boolean;
  can_manage_points?: boolean;
  can_manage_homework?: boolean;
  can_manage_students?: boolean;
  can_manage_classes?: boolean;
  can_manage_permissions?: boolean;
  can_manage_parents?: boolean;
  can_manage_teachers?: boolean;
  can_manage_announcements?: boolean;
  can_manage_reports?: boolean;
  can_manage_admin?: boolean;
}

interface StoredSession {
  user: User;
  expiresAt: number;
}

interface AuthContextType {
  user: User | null;
  activeUserType: string | null;
  login: (username: string, password: string, userType: string, rememberMe: boolean) => Promise<{ success: boolean; error?: string; mustUpdatePassword?: boolean }>;
  logout: () => Promise<void>;
  logoutFromType: (userType: string) => Promise<void>;
  setActiveUserType: (userType: string) => void;
  isLoggedInAs: (userType: string) => boolean;
  getUserByType: (userType: string) => User | null;
  updatePasswordChangedStatus: (userType: string) => Promise<void>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * يحذف كلمة المرور (وأي حقل سري) من بيانات المستخدم قبل وضعها في الذاكرة أو في ذاكرة المتصفح.
 * جداول المستخدمين ما زالت تحتوي عمود كلمة المرور القديم، والاستعلام select('*') يعيده.
 */
const SECRET_FIELDS = ['password'] as const;
const withoutSecrets = <T extends object>(profile: T): T => {
  const clean = { ...profile } as Record<string, unknown>;
  for (const field of SECRET_FIELDS) delete clean[field];
  return clean as T;
};

const STORAGE_KEY_PREFIX = 'auth_user_';
const ACTIVE_TYPE_KEY = 'auth_active_type';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const TWELVE_MONTHS_MS = 365 * 24 * 60 * 60 * 1000;
/** نهاية جلسة الأستاذ المساعد (منتصف ليلة يوم دخوله). جلسة Supabase تتجدد وحدها، فنتحقق من هذا عند كل استعادة */
const HELPER_UNTIL_KEY = 'auth_helper_until';
const helperSessionOver = (u: { username?: string | null } | null) => {
  if (!u || !isHelperUsername(u.username)) return false;
  const until = Number(localStorage.getItem(HELPER_UNTIL_KEY) || 0);
  return !until || Date.now() > until;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [activeUserType, setActiveUserTypeState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const userTypes = ['student', 'teacher', 'parent'] as const;

  const clearLocalSessions = () => {
    for (const type of userTypes) {
      localStorage.removeItem(`${STORAGE_KEY_PREFIX}${type}`);
    }
    localStorage.removeItem(ACTIVE_TYPE_KEY);
  };

  // Get session from storage for a specific type
  const getStoredSession = (userType: string): User | null => {
    const stored = localStorage.getItem(`${STORAGE_KEY_PREFIX}${userType}`);
    if (!stored) return null;

    try {
      const session: StoredSession = JSON.parse(stored);
      if (Date.now() > session.expiresAt) {
        // Session expired
        localStorage.removeItem(`${STORAGE_KEY_PREFIX}${userType}`);
        return null;
      }
      // جلسات قديمة حُفظت مع كلمة المرور: تُنظَّف وتُعاد كتابتها
      if (session.user && SECRET_FIELDS.some(f => f in session.user)) {
        session.user = withoutSecrets(session.user);
        localStorage.setItem(`${STORAGE_KEY_PREFIX}${userType}`, JSON.stringify(session));
      }
      return session.user;
    } catch {
      return null;
    }
  };

  // Save session to storage
  const saveSession = (userData: User, rememberMe: boolean) => {
    try {
      // الأستاذ المساعد: تنتهي جلسته في منتصف الليل، مع نهاية يوم الحلقة (قرار المعلم 2026-12-06)
      const helper = isHelperUsername(userData.username);
      const expiresAt = helper ? Number(localStorage.getItem(HELPER_UNTIL_KEY) || 0) || endOfDay() : Date.now() + (rememberMe ? TWELVE_MONTHS_MS : ONE_DAY_MS);
      const session: StoredSession = { user: withoutSecrets(userData), expiresAt };
      localStorage.setItem(`${STORAGE_KEY_PREFIX}${userData.type}`, JSON.stringify(session));
    } catch (e) {
      console.warn('Failed to save session to localStorage (likely Private Browsing):', e);
    }
  };

  // Check if logged in as a specific type
  const isLoggedInAs = (userType: string): boolean => {
    return getStoredSession(userType) !== null;
  };

  // Get user by type
  const getUserByType = (userType: string): User | null => {
    return getStoredSession(userType);
  };

  // Set active user type and load that user
  const setActiveUserType = (userType: string) => {
    const storedUser = getStoredSession(userType);
    if (storedUser) {
      setUser(storedUser);
      setActiveUserTypeState(userType);
      localStorage.setItem(ACTIVE_TYPE_KEY, userType);
    }
  };

  useEffect(() => {
    // Shared logic to resolve and return user data from Supabase session
    const resolveUserFromSession = async (): Promise<{ foundUser: User | null; savedActiveType: string | null }> => {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session || !session.user) return { foundUser: null, savedActiveType: null };

      let savedActiveType = localStorage.getItem(ACTIVE_TYPE_KEY);
      let foundUser: User | null = null;

      if (savedActiveType) {
        const table = (savedActiveType === 'teacher' ? 'teachers' :
          savedActiveType === 'student' ? 'students' : 'parents') as 'teachers' | 'students' | 'parents';
        const { data, error } = await supabase
          .from(table)
          .select('*')
          .eq('auth_user_id', session.user.id)
          .single();
        if (data && !error) {
          foundUser = withoutSecrets({ ...data, type: savedActiveType as 'teacher' | 'student' | 'parent' }) as User;
        }
      }

      if (!foundUser) {
        const userTypes = ['student', 'teacher', 'parent'] as const;
        for (const type of userTypes) {
          if (type === savedActiveType) continue;
          const table = (type === 'teacher' ? 'teachers' :
            type === 'student' ? 'students' : 'parents') as 'teachers' | 'students' | 'parents';
          const { data, error } = await supabase
            .from(table)
            .select('*')
            .eq('auth_user_id', session.user.id)
            .single();
          if (data && !error) {
            foundUser = withoutSecrets({ ...data, type: type as 'teacher' | 'student' | 'parent' }) as User;
            savedActiveType = type;
            localStorage.setItem(ACTIVE_TYPE_KEY, type);
            break;
          }
        }
      }

      // جلسة المساعد تنتهي مع نهاية يوم الحلقة، ولو بقيت جلسة Supabase صالحة
      if (helperSessionOver(foundUser)) {
        localStorage.removeItem(HELPER_UNTIL_KEY);
        await supabase.auth.signOut().catch(() => undefined);
        return { foundUser: null, savedActiveType: null };
      }
      return { foundUser, savedActiveType };
    };

    // Initial load — shows the global loader
    const initializeAuth = async () => {
      try {
        setLoading(true);
        const { foundUser, savedActiveType } = await resolveUserFromSession();
        if (foundUser && savedActiveType) {
          setUser(foundUser);
          setActiveUserTypeState(savedActiveType);
          saveSession(foundUser, true);
        } else {
          clearLocalSessions();
          setUser(null);
          setActiveUserTypeState(null);
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
        clearLocalSessions();
        setUser(null);
        setActiveUserTypeState(null);
      } finally {
        setLoading(false);
      }
    };

    // Silent re-validation on focus — does NOT touch loading state to avoid UI flash
    const revalidateSessionSilently = async () => {
      try {
        const { foundUser, savedActiveType } = await resolveUserFromSession();
        if (foundUser && savedActiveType) {
          setUser(foundUser);
          setActiveUserTypeState(savedActiveType);
          saveSession(foundUser, true);
        } else {
          // Session expired or revoked — clear state without loader
          clearLocalSessions();
          setUser(null);
          setActiveUserTypeState(null);
        }
      } catch (err) {
        console.error('Silent re-validation error:', err);
      }
    };

    initializeAuth();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT') {
        setUser(null);
        setActiveUserTypeState(null);
        clearLocalSessions();
      }
    });

    // Re-validate session only if user was away for more than 30 minutes
    const REVALIDATE_AFTER_MS = 30 * 60 * 1000; // 30 minutes
    let blurTimestamp: number | null = null;

    const handleBlur = () => {
      blurTimestamp = Date.now();
    };

    const handleFocus = () => {
      if (blurTimestamp !== null && Date.now() - blurTimestamp > REVALIDATE_AFTER_MS) {
        revalidateSessionSilently();
      }
      blurTimestamp = null;
    };

    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  const login = async (username: string, password: string, userType: string, rememberMe: boolean = true) => {
    try {
      setLoading(true);

      // Construct email based on user type
      const email = `${username.toLowerCase()}@${userType}.nur-rahman.com`;

      // 1. Sign in with Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError || !authData.user) {
        return { 
          success: false, 
          error: authError?.message === 'Invalid login credentials' 
            ? 'اسم المستخدم أو كلمة المرور غير صحيحة' 
            : 'حدث خطأ في تسجيل الدخول' 
        };
      }

      const table = (userType === 'teacher' ? 'teachers' :
        userType === 'student' ? 'students' : 'parents') as 'teachers' | 'students' | 'parents';

      // 2. Fetch user data from their specific table using auth_user_id
      const { data: profile, error: profileError } = await supabase
        .from(table)
        .select('*')
        .eq('auth_user_id', authData.user.id)
        .single();

      if (profileError || !profile) {
        // If not found by auth_user_id, try fallback to username (for migration period)
        const { data: fallbackProfile, error: fallbackError } = await supabase
          .from(table)
          .select('*')
          .eq('username', username.toUpperCase())
          .single();

        if (fallbackError || !fallbackProfile) {
          return { success: false, error: 'تعذر العثور على بيانات الملف الشخصي' };
        }

        // Update profile with auth_user_id if missing
        const typedFallbackProfile = fallbackProfile as any;
        if (!typedFallbackProfile.auth_user_id) {
          await supabase.from(table).update({ auth_user_id: authData.user.id } as any).eq('id', typedFallbackProfile.id);
        }
        
        const userData: User = withoutSecrets({
          ...fallbackProfile,
          auth_user_id: authData.user.id,
          type: userType as 'teacher' | 'student' | 'parent'
        }) as User;

        const mustUpdate = !userData.password_changed && !isHelperUsername(userData.username);

        setUser(userData);
        setActiveUserTypeState(userType);
        if (isHelperUsername(userData.username)) localStorage.setItem(HELPER_UNTIL_KEY, String(endOfDay()));
        saveSession(userData, rememberMe);
        localStorage.setItem(ACTIVE_TYPE_KEY, userType);

        return { success: true, mustUpdatePassword: mustUpdate };
      }

      const userData: User = withoutSecrets({
        ...profile,
        type: userType as 'teacher' | 'student' | 'parent'
      }) as User;

      const mustUpdate = !userData.password_changed && !isHelperUsername(userData.username);

      setUser(userData);
      setActiveUserTypeState(userType);
      if (isHelperUsername(userData.username)) localStorage.setItem(HELPER_UNTIL_KEY, String(endOfDay()));
      saveSession(userData, rememberMe);
      localStorage.setItem(ACTIVE_TYPE_KEY, userType);

      return { success: true, mustUpdatePassword: mustUpdate };
    } catch (err) {
      console.error('Login error:', err);
      return { success: false, error: 'حدث خطأ في تسجيل الدخول' };
    } finally {
      setLoading(false);
    }
  };

  const updatePasswordChangedStatus = async (userType: string) => {
    if (!user) {
      console.error('No user found to update password status');
      return;
    }
    
    try {
      const table = (userType === 'teacher' ? 'teachers' :
        userType === 'student' ? 'students' : 'parents') as 'teachers' | 'students' | 'parents';
      
      console.log(`Updating password_changed status for ${userType} in table ${table} for ID ${user.id}`);
      
      const { error, count } = await supabase
        .from(table)
        .update({ 
          password_changed: true
        } as any, { count: 'exact' })
        .eq('id', user.id);
      
      if (error) {
        console.error('Database update error:', error);
        throw error;
      }

      if (count === 0) {
        console.warn('Update successful but 0 rows affected. This usually means RLS is blocking the update or the ID is incorrect.');
        // Try falling back to auth_user_id if id failed for some reason
        const { error: retryError, count: retryCount } = await supabase
          .from(table)
          .update({ password_changed: true } as any, { count: 'exact' })
          .eq('auth_user_id', (await supabase.auth.getUser()).data.user?.id);
          
        if (retryError || retryCount === 0) {
          throw new Error('RLS_BLOCK_OR_NOT_FOUND');
        }
      }
      
      // Update local state and storage
      const updatedUser = { ...user, password_changed: true };
      setUser(updatedUser);
      saveSession(updatedUser, true);
      
      console.log('Password status updated successfully in DB and local state');
    } catch (err) {
      console.error('Failed to update password changed status:', err);
      throw err;
    }
  };

  // Logout from specific type only
  const logoutFromType = async (userType: string) => {
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}${userType}`);

    // Logging out from the active account must end Supabase session too.
    if (activeUserType === userType || user?.type === userType) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Supabase sign out failed:', error);
        // Fallback to local cleanup so UI does not keep stale session state.
      }

      setUser(null);
      setActiveUserTypeState(null);
      clearLocalSessions();
    }
  };

  // Logout from all
  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('Supabase sign out failed:', error);
    }

    clearLocalSessions();
    setUser(null);
    setActiveUserTypeState(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      activeUserType,
      login,
      logout,
      logoutFromType,
      setActiveUserType,
      isLoggedInAs,
      getUserByType,
      updatePasswordChangedStatus,
      loading
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
