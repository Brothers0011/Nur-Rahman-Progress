import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { isIOS } from '@/utils/deviceDetection';


export interface Notification {
  id: string;
  user_id: string | null;
  target_role: string | null;
  target_class: string | null;
  title: string;
  message: string;
  type: string;
  section_id: string;
  is_read: boolean;
  created_at: string;
}

interface NotificationsContextType {
  notifications: Notification[];
  unreadCount: number;
  unreadCountPerSection: Record<string, number>;
  loading: boolean;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  clearAll: () => Promise<void>;
  refresh: () => Promise<void>;
  enableNotifications: () => Promise<void>;
}

const NotificationsContext = createContext<NotificationsContextType | undefined>(undefined);

export const NotificationsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { language } = useLanguage();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const translateNotif = (rawText: string, currentLang: string) => {
    if (!rawText) return '';
    try {
      if (rawText.startsWith('{')) {
        const obj = JSON.parse(rawText);
        return obj[currentLang] || obj['Ar'] || obj['En'] || Object.values(obj)[0] || '';
      }
      return rawText;
    } catch {
      return rawText;
    }
  };

  const fetchNotifications = useCallback(async () => {
    if (!user || isIOS()) return;
    try {
      const { data, error } = await (supabase
        .from('notifications' as any) as any)
        .select('*')
        .or(`user_id.eq.${user.id},target_role.eq.${user.type},target_class.eq.${(user as any).class_name},user_id.is.null`)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setNotifications(data || []);
      setUnreadCount((data || []).filter((n: any) => !n.is_read).length);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const requestNotificationPermission = useCallback(async () => {
    if (isIOS() || typeof window === 'undefined' || !("Notification" in window) || !window.Notification) return;

    
    try {
      if (Notification.permission === "default") {
        await Notification.requestPermission();
      }
    } catch (e) {
      console.warn('Failed to request notification permission:', e);
    }
  }, []);

  useEffect(() => {
    if (isIOS()) {
      setLoading(false);
      return;
    }

    fetchNotifications();
    
    if (!user) return;

    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on(
        'postgres_changes' as any,
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        (payload) => {
          try {
            const n = payload.new as Notification;
            const isTargeted = n.user_id === user.id || 
                               n.target_role === user.type || 
                               n.target_class === (user as any).class_name ||
                               (!n.user_id && !n.target_role && !n.target_class);
            if (isTargeted) {
              setNotifications(prev => [n, ...prev]);
              if (!n.is_read) setUnreadCount(prev => prev + 1);

              // Trigger Browser Native Notification with strict Safari/iOS safety
              if (!isIOS() && 
                  typeof window !== 'undefined' && 
                  "Notification" in window && 
                  window.Notification !== undefined &&
                  // Safari on iOS may have the object but permission might be the old way or undefined
                  (window.Notification as any).permission === "granted") {

                
                const title = translateNotif(n.title, language);
                const message = translateNotif(n.message, language);
                
                // Safari on iOS often only allows notifications if triggered by user gesture.
                // Doing it here (async callback) might fail on iOS, so we wrap in try-catch.
                try {
                  new window.Notification(title, {
                    body: message,
                    icon: '/media/Nur-Rahman.webp'
                  });
                } catch (e) {
                  console.warn('Native notification failed (expected on some iOS versions):', e);
                }
              }
            }
          } catch (err) {
            console.error('Error processing new notification:', err);
          }
        }
      )
      .on(
        'postgres_changes' as any,
        { event: 'UPDATE', schema: 'public', table: 'notifications' },
        (payload) => {
          const n = payload.new as Notification;
          setNotifications(prev => prev.map(item => item.id === n.id ? { ...item, ...n } : item));
        }
      )
      .on(
        'postgres_changes' as any,
        { event: 'DELETE', schema: 'public', table: 'notifications' },
        (payload) => {
          const old = payload.old as any;
          setNotifications(prev => prev.filter(item => item.id !== old.id));
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, fetchNotifications]);

  // Update unread count whenever notifications change
  useEffect(() => {
    setUnreadCount(notifications.filter(n => !n.is_read).length);
  }, [notifications]);

  const markAsRead = async (id: string) => {
    const { error } = await (supabase.from('notifications' as any) as any).update({ is_read: true }).eq('id', id);
    if (!error) {
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    }
  };

  const markAllAsRead = async () => {
    if (!user) return;
    const { error } = await (supabase
      .from('notifications' as any) as any)
      .update({ is_read: true })
      .or(`user_id.eq.${user.id},target_role.eq.${user.type},target_class.eq.${(user as any).class_name},user_id.is.null`)
      .eq('is_read', false);
    if (!error) {
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    }
  };

  const clearAll = async () => {
    if (!user) return;

    // Only delete notifications that are personally addressed to this user.
    // Public notifications (user_id IS NULL) and role-based ones must NOT be
    // deleted from the DB — they belong to all users. We only hide them locally.
    const { error } = await (supabase
      .from('notifications' as any) as any)
      .delete()
      .eq('user_id', user.id);

    // Regardless of DB result, clear the local UI state for this user
    if (!error) {
      setNotifications([]);
    }
  };

  const translatedNotifications = notifications.map(n => ({
    ...n,
    title: translateNotif(n.title, language),
    message: translateNotif(n.message, language)
  }));

  const unreadCountPerSection = notifications.reduce((acc, n) => {
    if (!n.is_read && n.section_id) {
      acc[n.section_id] = (acc[n.section_id] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  return (
    <NotificationsContext.Provider value={{
      notifications: translatedNotifications,
      unreadCount,
      unreadCountPerSection,
      loading,
      markAsRead,
      markAllAsRead,
      clearAll,
      refresh: fetchNotifications,
      enableNotifications: requestNotificationPermission
    }}>
      {children}
    </NotificationsContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationsContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationsProvider');
  }
  return context;
};

export const createNotification = async (notif: any) => {
  const titleValue = typeof notif.title === 'string' ? notif.title : JSON.stringify(notif.title);
  const messageValue = typeof notif.message === 'string' ? notif.message : JSON.stringify(notif.message);

  await (supabase
    .from('notifications' as any) as any)
    .insert([{
      ...notif,
      title: titleValue,
      message: messageValue,
      is_read: false
    }]);
};
