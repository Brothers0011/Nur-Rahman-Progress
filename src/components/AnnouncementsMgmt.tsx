import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Upload, X, Trash2, RefreshCw, Bell } from 'lucide-react';
import imageCompression from 'browser-image-compression';
import { useLanguage } from '@/hooks/useLanguage';
import { sanitizeInput } from '@/utils/security';
import { createNotification } from '@/hooks/useNotifications';
import { useConfirm, PageHeader } from '@/components/app';

const AnnouncementsMgmt = ({ teacherId }) => {
  const [announcements, setAnnouncements] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', target_class: 'الكل' });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [error, setError] = useState('');
  const { t, language } = useLanguage();
  const [confirm, confirmDialog] = useConfirm();

  // Fetch announcements
  const fetchAnnouncements = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('announcements')
      .select('*')
      .eq('teacher_id', teacherId)
      .order('created_at', { ascending: false });
    setLoading(false);
    if (error) setError(error.message);
    else setAnnouncements(data || []);
  };

  // Fetch classes
  const fetchClasses = async () => {
    const { data, error } = await supabase.from('classes').select('class_name').order('created_at', { ascending: false });
    // console.log('Classes data:', data, 'Error:', error);
    if (!error && data) setClasses(data);
  };

  useEffect(() => {
    if (teacherId) {
      fetchAnnouncements();
      fetchClasses();
    }
  }, [teacherId]);

  // تحديث target_class عند تغيير اللغة
  useEffect(() => {
    setForm(prev => ({ ...prev, target_class: t('all') }));
  }, [language]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError(t('errorImageFile'));
      return;
    }

    try {
      const options = {
        maxSizeMB: 0.05,
        maxWidthOrHeight: 1920,
        useWebWorker: true,
        fileType: 'image/webp',
      };
      const compressedFile = await imageCompression(file, options);
      setImageFile(compressedFile);
      setImagePreview(URL.createObjectURL(compressedFile));
      setError('');
    } catch (err) {
      console.error(err);
      setError(t('errorImageCompression'));
    }
  };

  const removeImage = () => {
    setImageFile(null);
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
      setImagePreview('');
    }
  };

  const uploadImage = async (file) => {
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.webp`;
    const filePath = `announcements/${fileName}`;

    try {
      const { error: uploadError } = await supabase.storage
        .from('announcements')
        .upload(filePath, file, { cacheControl: '3600', upsert: false });
      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('announcements')
        .getPublicUrl(filePath);
      return data.publicUrl;
    } catch (error) {
      console.error('خطأ في رفع الصورة:', error);
      throw error;
    }
  };

  const handleSubmit = async () => {
    setError('');
    if (!form.title || !form.content) {
      setError(t('errorTitleContent'));
      return;
    }

    setUploading(true);
    try {
      let imageUrl = null;
      if (imageFile) imageUrl = await uploadImage(imageFile);

      // حفظ "الكل" بالعربية دائماً في قاعدة البيانات
      const targetClassValue = form.target_class === t('all') ? 'الكل' : form.target_class;

      const { error: insertError } = await supabase.from('announcements').insert({
        teacher_id: teacherId,
        title: sanitizeInput(form.title),
        content: sanitizeInput(form.content),
        target_class: targetClassValue === 'الكل' ? null : targetClassValue,
        pic_url: imageUrl,
      });
      if (insertError) throw insertError;

      // Send notification
      await createNotification({
        user_id: null, 
        target_role: null, // We want both students and parents to see it if it's for their class
        target_class: targetClassValue === 'الكل' ? null : targetClassValue,
        title: {
          Ar: `إعلان جديد: ${form.title}`,
          En: `New Announcement: ${form.title}`,
          Tr: `Yeni Duyuru: ${form.title}`,
          De: `Neue Ankündigung: ${form.title}`,
          Ru: `Новое объявление: ${form.title}`
        },
        message: {
          Ar: form.content.substring(0, 100),
          En: form.content.substring(0, 100),
          Tr: form.content.substring(0, 100),
          De: form.content.substring(0, 100),
          Ru: form.content.substring(0, 100)
        },
        type: 'announcement',
        section_id: 'announcements'
      });

      setForm({ title: '', content: '', target_class: t('all') });
      removeImage();
      fetchAnnouncements();
    } catch (error) {
      setError(error.message || t('errorPublishing'));
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteAnnouncement = async (announcement) => {
    if (!(await confirm({ title: t('dlgDeleteAnnouncement'), description: t('dlgCannotUndo'), tone: 'danger', confirmLabel: t('delete') }))) return;

    try {
      if (announcement.pic_url) {
        const url = new URL(announcement.pic_url);
        const pathInBucket = url.pathname.split('/storage/v1/object/public/announcements/')[1];

        if (pathInBucket) {
          const { error } = await supabase.storage
            .from('announcements')
            .remove([pathInBucket]);
          if (error) throw error;
        }
      }

      const { error } = await supabase
        .from('announcements')
        .delete()
        .eq('id', announcement.id);
      if (error) throw error;

      fetchAnnouncements();
    } catch (error) {
      setError(t('errorDeleting') + ': ' + error.message);
    }
  };

  // دالة لتنسيق التاريخ حسب اللغة
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const localeMap = {
      ar: 'ar-EG',
      en: 'en-US',
      tr: 'tr-TR',
      de: 'de-DE'
    };
    return date.toLocaleString(localeMap[language] || 'ar-EG');
  };

  return (
    <div className="space-y-4">
    <PageHeader as="h1" icon={Bell} title={t('announcementsManagement')} className="mb-2" />
    <Card className="overflow-hidden rounded-panel border border-border/70 bg-card/95 shadow-e3 md:rounded-panel-lg md:bg-card/80 md:backdrop-blur-xl">
      {confirmDialog}
      <CardContent className="p-4 md:p-8">
        <h2 className="mb-4 font-display text-lg font-bold text-foreground">
          {t('publishNewAnnouncement')}
        </h2>
        <div className="space-y-4 mb-8">
          <Input
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder={t('announcementTitle')}
          />
          <Textarea
            name="content"
            value={form.content}
            onChange={handleChange}
            placeholder={t('announcementContent')}
            rows={4}
          />

          {/* Select for classes */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-foreground">
              {t('targetClass')}
            </label>
            <select
              name="target_class"
              value={form.target_class}
              onChange={handleChange}
              className="select-radio-style text-sm"
            >
              <option value={t('all')}>{t('all')}</option>
              {classes.map((c, idx) => (
                <option key={idx} value={c.class_name}>{c.class_name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-foreground">
              {t('attachImage')}
            </label>
            {!imageFile ? (
              <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary transition-colors">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                  id="image-upload"
                />
                <label htmlFor="image-upload" className="cursor-pointer">
                  <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                </label>
              </div>
            ) : (
              <div className="relative border border-border rounded-lg p-4">
                <button
                  type="button"
                  onClick={removeImage}
                  className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 z-10"
                >
                  <X className="w-4 h-4" />
                </button>
                <img
                  src={imagePreview}
                  alt={t('preview')}
                  className="w-full max-h-64 object-contain rounded"
                />
              </div>
            )}
          </div>

          <Button onClick={handleSubmit} disabled={loading || uploading} className="w-full">
            {uploading ? t('publishing') : t('publishAnnouncement')}
          </Button>
          {error && <div className="text-red-500 text-sm mt-2">{error}</div>}
        </div>

        <div className="flex items-center justify-between gap-4 mb-4">
          <h3 className="text-xl font-semibold">{t('publishedAnnouncements')}</h3>
          <Button
            variant="outline"
            className="rounded-2xl border-white/10 bg-white/5 hover:bg-white/10 h-10 px-4"
            onClick={fetchAnnouncements}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
        <div className="space-y-4">
          {announcements.map(a => (
            <div key={a.id} className="border border-border rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h4 className="font-bold text-lg">{a.title}</h4>
                  {a.target_class && (
                    <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">
                      {t('targetClass')}: {a.target_class}
                    </span>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                  onClick={() => handleDeleteAnnouncement(a)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">{a.content}</p>
              {a.pic_url && (
                <img
                  src={a.pic_url}
                  alt={a.title}
                  className="w-full max-h-64 object-contain rounded mt-2 border border-border"
                />
              )}
              <p className="text-xs text-muted-foreground">{formatDate(a.created_at)}</p>
            </div>
          ))}
          {announcements.length === 0 && (
            <p className="text-center text-muted-foreground py-8">
              {t('noAnnouncementsPublished')}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
    </div>
  );
};

export default AnnouncementsMgmt;
