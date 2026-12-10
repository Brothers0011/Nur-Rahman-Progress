import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { secureQuery } from '@/utils/supabase-secure';
import { Bell } from 'lucide-react';
import { Loader2 } from 'lucide-react';
import { PageHeader, ListSkeleton } from '@/components/app';

const AnnouncementsList = () => {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const { t, language } = useLanguage();

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);

      try {
        const className = user?.class_name || '';

        // جلب الإعلانات للكل أو للحلقة المحددة عبر المحمي
        const { data, error: announcementsError } = await secureQuery(user)
          .from('announcements')
          .select('id, title, content, target_class, pic_url, created_at')
          .order('created_at', { ascending: false });

        // التصفية المحلية لا تزال مهمة (لاحظ أن select هنا لا تدعم .or حالياً في الـ wrapper البسيط)
        const finalData = (data as any[])?.filter((a: any) => a.target_class === 'الكل' || a.target_class === className) || [];

        if (announcementsError) setError(announcementsError.message);
        else setAnnouncements(finalData || []);
      } catch (err) {
        console.error('Error:', err);
        setError('حدث خطأ في تحميل البيانات');
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchData();
    }
  }, [user]);

  // دالة لتنسيق التاريخ حسب اللغة
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const localeMap = {
      ar: 'ar-EG',
      en: 'en-US',
      tr: 'tr-TR',
      de: 'de-DE'
    };
    return date.toLocaleString(localeMap[language] || 'ar-EG');
  };

  if (loading) {
    // الرأس يظهر فورًا وهيكل القائمة مكان البيانات: لا قفز عند وصولها
    return (
      <div className="space-y-4">
        <PageHeader as="h1" icon={Bell} title={t('announcements')} className="mb-2" />
        <ListSkeleton rows={5} label={t('loading')} className="md:grid-cols-1" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader as="h1" icon={Bell} title={t('announcements')} className="mb-2" />

      {error ? (
        <Card className="bg-card/90 backdrop-blur-sm border-border/30">
          <CardContent className="p-8 text-center">
            <p className="text-red-500">{error}</p>
          </CardContent>
        </Card>
      ) : announcements.length === 0 ? (
        <Card className="bg-card/90 backdrop-blur-sm border-border/30">
          <CardContent className="p-8 text-center">
            <Bell className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground text-lg">{t('noAnnouncements')}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {announcements.map(a => (
            <Card key={a.id} className="bg-card/90 backdrop-blur-sm border-border/30 overflow-hidden rounded-xl md:rounded-2xl shadow-lg">
              <CardContent className="p-6 flex flex-col items-center">
                <div className="w-full text-center mb-4">
                  <h3 className="text-2xl md:text-3xl font-extrabold text-primary mb-2">{a.title}</h3>
                  {a.target_class && (
                    <span className="text-xs text-muted-foreground bg-primary/10 rounded px-2 py-1 inline-block mb-2">
                      {t('classLabel')}: {a.target_class}
                    </span>
                  )}
                </div>

                <div className="w-full text-center text-foreground mb-4 whitespace-pre-line break-words">
                  {a.content}
                </div>

                {a.pic_url && (
                  <div className="w-full max-w-2xl mb-4">
                    <div className="relative rounded-lg overflow-hidden shadow-lg">
                      <img
                        src={a.pic_url}
                        alt={a.title}
                        className="w-full rounded-lg object-contain"
                      />
                    </div>
                  </div>
                )}

                <div className="w-full pt-2 mt-auto border-t border-border text-xs text-muted-foreground text-center">
                  {t('publishedOn')} {formatDate(a.created_at)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default AnnouncementsList;
