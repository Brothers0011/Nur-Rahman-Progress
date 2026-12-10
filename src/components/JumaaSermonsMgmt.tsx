import React, { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  Radio,
  Plus,
  Trash2,
  Edit,
  Calendar,
  UploadCloud,
  Loader2,
  Clock,
  Play,
  Pause,
  Users,
  Mic,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { PaginationControl } from '@/components/ui/PaginationControl';

import { useLanguage } from '@/hooks/useLanguage';
import {
  getSpeakers,
  addSpeaker,
  updateSpeaker,
  deleteSpeaker,
  getSermons,
  saveSermon,
  updateSermon,
  deleteSermon,
  Speaker,
  Sermon,
} from '@/services/jumaaService';
import { uploadToStorage, deleteFromStorage } from '@/services/storageService';
import { useConfirm } from '@/components/app';

export const JumaaSermonsMgmt: React.FC = () => {
  const { t, language } = useLanguage();
  const [confirm, confirmDialog] = useConfirm();
  const isRTL = language === 'Ar';

  const [sermons, setSermons] = useState<Sermon[]>([]);
  const [totalSermonsCount, setTotalSermonsCount] = useState(0);
  const [speakers, setSpeakers] = useState<Speaker[]>([]);
  const [loading, setLoading] = useState(true);

  // Dialog States
  const [isAddSermonOpen, setIsAddSermonOpen] = useState(false);
  const [isEditSermonOpen, setIsEditSermonOpen] = useState(false);
  const [isAddSpeakerOpen, setIsAddSpeakerOpen] = useState(false);
  const [isEditSpeakerOpen, setIsEditSpeakerOpen] = useState(false);

  // Form States for Sermon
  const [editingSermon, setEditingSermon] = useState<Sermon | null>(null);
  const [sermonTitle, setSermonTitle] = useState('');
  const [sermonDate, setSermonDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedSpeakerId, setSelectedSpeakerId] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileDuration, setFileDuration] = useState<number>(0);

  // Form States for Speaker
  const [editingSpeaker, setEditingSpeaker] = useState<Speaker | null>(null);
  const [speakerName, setSpeakerName] = useState('');

  // Upload Progress & Action States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Currently playing audio tracking
  const [currentlyPlayingId, setCurrentlyPlayingId] = useState<number | null>(null);
  const audioRefs = useRef<{ [key: number]: HTMLAudioElement | null }>({});
  const [audioProgress, setAudioProgress] = useState<{ [key: number]: { current: number; total: number } }>({});

  // Pagination for sermons tab
  const [sermonsPage, setSermonsPage] = useState(1);
  const SERMONS_PAGE_SIZE = 20;

  useEffect(() => {
    getSpeakers().then(setSpeakers).catch(console.error);
  }, []);

  useEffect(() => {
    fetchSermons();
  }, [sermonsPage]);

  const fetchSermons = async () => {
    setLoading(true);
    try {
      const res = await getSermons({
        page: sermonsPage,
        pageSize: SERMONS_PAGE_SIZE,
      });
      setSermons(res.data);
      setTotalSermonsCount(res.totalCount);
    } catch (err) {
      console.error('Error loading sermons data:', err);
      toast.error(t('errorSending') || 'Error loading data');
    } finally {
      setLoading(false);
    }
  };

  // Helper to format duration in seconds to MM:SS or HH:MM:SS
  const formatDuration = (seconds?: number | null) => {
    if (!seconds || seconds <= 0) return '--:--';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    if (hrs > 0) {
      return `${hrs}:${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Handle Audio Selection & Duration calculation
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);

    // Calculate audio/video duration
    const tempUrl = URL.createObjectURL(file);
    const audioEl = new Audio(tempUrl);
    audioEl.onloadedmetadata = () => {
      setFileDuration(Math.round(audioEl.duration));
      URL.revokeObjectURL(tempUrl);
    };
  };

  // Handle Add New Speaker
  const handleAddSpeakerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!speakerName.trim()) {
      toast.error(t('fillAllFields') || 'Please fill all fields');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await addSpeaker(speakerName);
      setSpeakers((prev) => [...prev, created]);
      setSpeakerName('');
      setIsAddSpeakerOpen(false);
      toast.success(t('saveSuccess') || 'Saved successfully');
    } catch (err: any) {
      toast.error(err?.message || t('errorSending'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Edit Speaker
  const handleEditSpeakerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSpeaker || !speakerName.trim()) return;

    setIsSubmitting(true);
    try {
      const updated = await updateSpeaker(editingSpeaker.id, speakerName);
      setSpeakers((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setSermons((prev) =>
        prev.map((ser) =>
          ser.speaker_id === updated.id
            ? { ...ser, speakers: { id: updated.id, name: updated.name } }
            : ser
        )
      );
      setEditingSpeaker(null);
      setSpeakerName('');
      setIsEditSpeakerOpen(false);
      toast.success(t('saveSuccess') || 'Updated successfully');
    } catch (err: any) {
      toast.error(err?.message || t('errorSending'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete Speaker
  const handleDeleteSpeakerClick = async (speaker: Speaker) => {
    if (!(await confirm({ title: t('dlgDeleteNamed', { name: speaker.name }), description: t('dlgCannotUndo'), tone: 'danger', confirmLabel: t('delete') }))) return;

    try {
      await deleteSpeaker(speaker.id);
      setSpeakers((prev) => prev.filter((s) => s.id !== speaker.id));
      toast.success(t('deleteSuccess') || 'Deleted successfully');
    } catch (err: any) {
      toast.error(t('unknownError'));
    }
  };

  // Handle Add Sermon Submit
  const handleAddSermonSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sermonTitle.trim() || !selectedFile) {
      toast.error(t('fillAllFields'));
      return;
    }

    // Check for duplicate title before uploading
    const isDuplicate = sermons.some(
      (s) => s.title.trim().toLowerCase() === sermonTitle.trim().toLowerCase()
    );
    if (isDuplicate) {
      toast.error(t('sermonTitleExists') || 'هذا الاسم مستخدم مسبقاً، يرجى اختيار عنوان مختلف');
      return;
    }

    // Enforce maximum file size (250MB) to protect performance and prevent browser crashes
    const MAX_FILE_SIZE = 250 * 1024 * 1024; // 250MB
    if (selectedFile.size > MAX_FILE_SIZE) {
      toast.error('حجم الملف كبير جداً، الحد الأقصى المسموح به هو 250 ميجابايت');
      return;
    }

    if (selectedFile.size < 50 * 1024) {
      toast.error('الملف الصوتي المحدد صغير جداً أو قد يكون تالفاً');
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(10);

    try {
      // Check if another sermon already exists with the same date
      const existingWithSameDate = sermons.filter((s) => s.date === sermonDate);
      const uniqueSuffix = existingWithSameDate.length > 0 ? `-${existingWithSameDate.length + 1}` : '';
      const desiredFileName = `jumaa-${sermonDate}${uniqueSuffix}.mp3`;
      toast.info(t('publishing') || 'Uploading...');

      const uploadRes = await uploadToStorage(selectedFile, desiredFileName, (pct) => {
        setUploadProgress(pct);
      });

      setUploadProgress(90);

      const newSermon = await saveSermon({
        title: sermonTitle,
        date: sermonDate,
        speakerId: selectedSpeakerId || null,
        audioUrl: uploadRes.url,
        duration: fileDuration,
      });

      setSermons((prev) => [newSermon, ...prev]);

      setSermonTitle('');
      setSermonDate(new Date().toISOString().split('T')[0]);
      setSelectedSpeakerId('');
      setSelectedFile(null);
      setFileDuration(0);
      setIsAddSermonOpen(false);

      toast.success(t('saveSuccess'));
    } catch (err: any) {
      console.error('Error creating sermon:', err);
      toast.error(err?.message || t('errorPublishing'));
    } finally {
      setIsSubmitting(false);
      setUploadProgress(0);
    }
  };

  // Open Edit Sermon Modal
  const openEditSermon = (sermon: Sermon) => {
    setEditingSermon(sermon);
    setSermonTitle(sermon.title);
    setSermonDate(sermon.date);
    setSelectedSpeakerId(sermon.speaker_id || '');
    setSelectedFile(null);
    setFileDuration(sermon.duration || 0);
    setIsEditSermonOpen(true);
  };

  // Handle Edit Sermon Submit
  const handleEditSermonSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSermon || !sermonTitle.trim()) return;

    setIsSubmitting(true);
    try {
      let audioUrl = editingSermon.audio_url;
      let duration = fileDuration;

      if (selectedFile) {
        const MAX_FILE_SIZE = 250 * 1024 * 1024; // 250MB
        if (selectedFile.size > MAX_FILE_SIZE) {
          toast.error('حجم الملف كبير جداً، الحد الأقصى المسموح به هو 250 ميجابايت');
          setIsSubmitting(false);
          return;
        }

        toast.info(t('publishing'));
        const existingWithSameDate = sermons.filter(
          (s) => s.date === sermonDate && s.id !== editingSermon.id
        );
        const uniqueSuffix = existingWithSameDate.length > 0 ? `-${existingWithSameDate.length + 1}` : '';
        const desiredFileName = `jumaa-${sermonDate}${uniqueSuffix}.mp3`;
        const uploadRes = await uploadToStorage(selectedFile, desiredFileName);
        audioUrl = uploadRes.url;

        if (editingSermon.audio_url && editingSermon.audio_url !== uploadRes.url) {
          await deleteFromStorage(editingSermon.audio_url).catch(() => {});
        }
      }

      const updated = await updateSermon(editingSermon.id, {
        title: sermonTitle,
        date: sermonDate,
        speakerId: selectedSpeakerId || null,
        audioUrl,
        duration,
      });

      setSermons((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setIsEditSermonOpen(false);
      setEditingSermon(null);
      toast.success(t('saveSuccess'));
    } catch (err: any) {
      toast.error(err?.message || t('errorSending'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete Sermon
  const handleDeleteSermon = async (sermon: Sermon) => {
    if (!(await confirm({ title: t('dlgDeleteNamed', { name: sermon.title }), description: t('dlgCannotUndo'), tone: 'danger', confirmLabel: t('delete') }))) return;

    // Immediately stop audio if this sermon was currently playing
    if (currentlyPlayingId === sermon.id) {
      audioRefs.current[sermon.id]?.pause();
      setCurrentlyPlayingId(null);
    }

    // Optimistically update UI so the user experiences zero delay
    setSermons((prev) => prev.filter((s) => s.id !== sermon.id));

    try {
      await deleteSermon(sermon.id);
      if (sermon.audio_url) {
        deleteFromStorage(sermon.audio_url).catch((e) => {
          console.warn('Storage cleanup non-fatal warning:', e);
        });
      }
      toast.success(t('deleteSuccess'));
    } catch (err: any) {
      // Revert in case database deletion failed
      setSermons((prev) => [sermon, ...prev]);
      toast.error(err?.message || t('errorDeleting') || 'فشل حذف الخطبة');
    }
  };

  // Handle Audio Play / Pause
  const togglePlayAudio = (id: number) => {
    const audioEl = audioRefs.current[id];
    if (!audioEl) return;

    if (currentlyPlayingId === id) {
      audioEl.pause();
      setCurrentlyPlayingId(null);
    } else {
      if (currentlyPlayingId !== null && audioRefs.current[currentlyPlayingId]) {
        audioRefs.current[currentlyPlayingId]?.pause();
      }
      audioEl.play().catch(() => {});
      setCurrentlyPlayingId(id);
    }
  };

  const handleTimeUpdate = (id: number) => {
    const audioEl = audioRefs.current[id];
    if (!audioEl) return;
    setAudioProgress(prev => ({
      ...prev,
      [id]: { current: audioEl.currentTime, total: audioEl.duration || 0 },
    }));
  };

  const seekToProgress = (id: number, e: React.MouseEvent<HTMLDivElement>) => {
    const audioEl = audioRefs.current[id];
    if (!audioEl || !audioEl.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = isRTL ? 1 - clickX / rect.width : clickX / rect.width;
    audioEl.currentTime = ratio * audioEl.duration;
  };

  const sermonsTotalPages = Math.ceil(totalSermonsCount / SERMONS_PAGE_SIZE);

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6 text-start">
      {confirmDialog}
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-card/80 backdrop-blur-sm p-6 rounded-2xl border border-border/30 shadow-md">
        <div className="text-start">
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-3">
            <Radio className="w-8 h-8 text-primary animate-pulse shrink-0" />
            <span>{t('jumaaSermonsTitle') || 'إدارة خطب الجمعة والأرشيف'}</span>
          </h2>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            {t('jumaaSermonsDesc') || 'إضافة وإدارة خطب الجمعة، رفع التسجيلات الصوتية، وإدارة قائمة الخطباء.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          {/* Add Speaker Dialog */}
          <Dialog open={isAddSpeakerOpen} onOpenChange={setIsAddSpeakerOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex-1 sm:flex-none gap-2 font-semibold">
                <Mic className="w-4 h-4 text-primary" />
                {t('addSpeaker') || 'إضافة خطيب'}
              </Button>
            </DialogTrigger>
            <DialogContent dir={isRTL ? 'rtl' : 'ltr'} className="sm:max-w-md text-start">
              <DialogHeader className="text-start">
                <DialogTitle className="flex items-center gap-2">
                  <Mic className="w-5 h-5 text-primary" />
                  {t('addSpeakerTitle')}
                </DialogTitle>
                <DialogDescription>
                  {t('speakerNameDesc')}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleAddSpeakerSubmit} className="space-y-4 pt-2">
                <div className="space-y-2">
                  <Label htmlFor="speaker-name" className="block text-start">
                    {t('speakerName')}
                  </Label>
                  <Input
                    id="speaker-name"
                    placeholder={t('speakerName')}
                    value={speakerName}
                    onChange={(e) => setSpeakerName(e.target.value)}
                    required
                  />
                </div>
                <DialogFooter className="gap-2 sm:gap-0">
                  <Button type="button" variant="ghost" onClick={() => setIsAddSpeakerOpen(false)}>
                    {t('cancel')}
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin me-2" /> : null}
                    {t('save')}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          {/* Add Sermon Dialog */}
          <Dialog open={isAddSermonOpen} onOpenChange={setIsAddSermonOpen}>
            <DialogTrigger asChild>
              <Button className="flex-1 sm:flex-none gap-2 font-bold bg-primary hover:bg-primary/90">
                <Plus className="w-5 h-5" />
                {t('addNewSermon')}
              </Button>
            </DialogTrigger>
            <DialogContent dir={isRTL ? 'rtl' : 'ltr'} className="sm:max-w-lg text-start">
              <DialogHeader className="text-start">
                <DialogTitle className="flex items-center gap-2 text-xl">
                  <Radio className="w-6 h-6 text-primary" />
                  {t('addNewSermonTitle')}
                </DialogTitle>
                <DialogDescription>
                  {t('uploadAndPublishDesc')}
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleAddSermonSubmit} className="space-y-4 pt-2">
                <div className="space-y-2">
                  <Label htmlFor="sermon-title" className="block text-start">
                    {t('sermonTitle')} *
                  </Label>
                  <Input
                    id="sermon-title"
                    placeholder={t('sermonTitle')}
                    value={sermonTitle}
                    onChange={(e) => setSermonTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="sermon-date" className="block text-start">
                      {t('sermonDate')} *
                    </Label>
                    <Input
                      id="sermon-date"
                      type="date"
                      value={sermonDate}
                      onChange={(e) => setSermonDate(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="sermon-speaker" className="block text-start">
                      {t('speaker')}
                    </Label>
                    <select
                      id="sermon-speaker"
                      value={selectedSpeakerId}
                      onChange={(e) => setSelectedSpeakerId(e.target.value)}
                      className="select-radio-style text-sm h-11 py-2 px-3"
                    >
                      <option value="">{t('selectSpeaker') || 'اختر الخطيب'}</option>
                      {speakers.map((sp) => (
                        <option key={sp.id} value={sp.id}>
                          {sp.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sermon-file" className="block text-start">
                    {t('audioFile') || 'ملف الصوت'} *
                  </Label>
                  <div className="border-2 border-dashed border-border/60 hover:border-primary/50 rounded-xl p-4 text-center cursor-pointer transition-colors bg-muted/20">
                    <input
                      id="sermon-file"
                      type="file"
                      accept="audio/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <label htmlFor="sermon-file" className="cursor-pointer space-y-2 block">
                      <UploadCloud className="w-8 h-8 text-primary mx-auto" />
                      <div className="text-sm font-medium text-foreground">
                        {selectedFile ? selectedFile.name : t('chooseAudioFile')}
                      </div>
                      {fileDuration > 0 && (
                        <div className="text-xs text-primary font-semibold">
                          {formatDuration(fileDuration)}
                        </div>
                      )}
                    </label>
                  </div>
                </div>

                {isSubmitting && uploadProgress > 0 && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{t('publishing')}</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-primary h-full transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                <DialogFooter className="gap-2 sm:gap-0 pt-2">
                  <Button type="button" variant="ghost" onClick={() => setIsAddSermonOpen(false)}>
                    {t('cancel')}
                  </Button>
                  <Button type="submit" disabled={isSubmitting} className="font-bold">
                    {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin me-2" /> : null}
                    {t('uploadAndPublish')}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Main Content Tabs */}
      <Tabs dir={isRTL ? 'rtl' : 'ltr'} defaultValue="sermons" className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-sm sm:max-w-md mx-auto mb-6 p-1.5 h-auto bg-card/80 backdrop-blur-md border border-border/40 rounded-2xl shadow-sm">
          <TabsTrigger
            value="sermons"
            className="group gap-2 text-sm sm:text-base font-bold py-2.5 rounded-xl transition-all duration-300 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md data-[state=active]:shadow-primary/25 text-muted-foreground hover:text-foreground"
          >
            <Radio className="w-4 h-4 shrink-0" />
            <span>{t('sermons')}</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-bold transition-colors bg-primary/15 text-primary group-data-[state=active]:bg-black/25 group-data-[state=active]:text-white">
              {sermons.length}
            </span>
          </TabsTrigger>
          <TabsTrigger
            value="speakers"
            className="group gap-2 text-sm sm:text-base font-bold py-2.5 rounded-xl transition-all duration-300 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md data-[state=active]:shadow-primary/25 text-muted-foreground hover:text-foreground"
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>{t('speakers')}</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-bold transition-colors bg-primary/15 text-primary group-data-[state=active]:bg-black/25 group-data-[state=active]:text-white">
              {speakers.length}
            </span>
          </TabsTrigger>
        </TabsList>

        {/* Sermons Tab */}
        <TabsContent value="sermons" className="space-y-2">
          {loading ? (
            <div className="py-12 text-center text-muted-foreground flex flex-col items-center gap-2">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <span>{t('loading')}</span>
            </div>
          ) : sermons.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">
              <Radio className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-lg font-bold text-foreground">{t('noSermonsAvailable')}</p>
              <p className="text-sm mt-1">{t('noSermonsDesc')}</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {sermons.map((sermon, idx) => {
                const speakerObj = typeof sermon.speakers === 'object' ? sermon.speakers : null;
                const isPlaying = currentlyPlayingId === sermon.id;
                const prog = audioProgress[sermon.id];
                const progressPct = prog && prog.total > 0 ? (prog.current / prog.total) * 100 : 0;

                return (
                  <motion.div
                    key={sermon.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, delay: idx * 0.04 }}
                    className="bg-card/80 backdrop-blur-sm border border-border/30 hover:border-primary/40 rounded-xl overflow-hidden transition-all duration-200 shadow-sm hover:shadow-md"
                  >
                    {/* hidden audio element - only rendered for playing sermon */}
                    {currentlyPlayingId === sermon.id && (
                      <audio
                        ref={(el) => (audioRefs.current[sermon.id] = el)}
                        src={sermon.audio_url}
                        autoPlay
                        onEnded={() => { setCurrentlyPlayingId(null); }}
                        onPause={() => setCurrentlyPlayingId(null)}
                        onPlay={() => setCurrentlyPlayingId(sermon.id)}
                        onTimeUpdate={() => handleTimeUpdate(sermon.id)}
                        className="hidden"
                      />
                    )}

                    {/* Main row with consistent columnar grid alignment */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3 px-5 py-3.5">
                      {/* Sermon Title */}
                      <div className="sm:col-span-4 min-w-0 flex items-center gap-2">
                        <h4 className="font-bold text-foreground text-sm sm:text-base truncate" title={sermon.title}>
                          {sermon.title}
                        </h4>
                        {idx === 0 && (
                          <span className="bg-emerald-500/15 text-emerald-400 font-bold px-2 py-0.5 rounded text-[11px] shrink-0 border border-emerald-500/30 animate-pulse">
                            {t('latestSermonBadge')}
                          </span>
                        )}
                      </div>

                      {/* Speaker Badge */}
                      <div className="sm:col-span-3 min-w-0">
                        <span className="inline-flex items-center gap-1.5 bg-primary/10 text-primary font-semibold px-2.5 py-1 rounded-md text-xs truncate max-w-full">
                          <Mic className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{speakerObj?.name || t('unspecifiedSpeaker')}</span>
                        </span>
                      </div>

                      {/* Date & Duration Badges */}
                      <div className="sm:col-span-2 flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 bg-muted/40 px-2 py-1 rounded-md text-xs text-muted-foreground whitespace-nowrap">
                          <Calendar className="w-3.5 h-3.5 shrink-0" />
                          <span>{sermon.date}</span>
                        </span>

                        {sermon.duration ? (
                          <span className="inline-flex items-center gap-1 bg-muted/40 px-2 py-1 rounded-md text-xs text-muted-foreground whitespace-nowrap">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <span>{formatDuration(sermon.duration)}</span>
                          </span>
                        ) : null}
                      </div>

                      {/* Controls Group */}
                      <div className="sm:col-span-3 flex items-center justify-end gap-1.5 shrink-0">
                        <Button
                          variant={isPlaying ? 'secondary' : 'default'}
                          size="sm"
                          onClick={() => togglePlayAudio(sermon.id)}
                          className="gap-1.5 font-bold text-xs px-3 min-w-[80px]"
                        >
                          {isPlaying ? (
                            <><Pause className="w-3.5 h-3.5" />{t('stop')}</>
                          ) : (
                            <><Play className="w-3.5 h-3.5" />{t('listen')}</>
                          )}
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditSermon(sermon)}
                          className="w-8 h-8 text-muted-foreground hover:text-primary"
                          title={t('edit')}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteSermon(sermon)}
                          className="w-8 h-8 text-muted-foreground hover:text-destructive"
                          title={t('delete')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Progress bar row — same height always, only visible when playing */}
                    <div
                      className={`transition-all duration-300 overflow-hidden ${
                        isPlaying ? 'max-h-10 opacity-100' : 'max-h-0 opacity-0'
                      }`}
                    >
                      <div className="flex items-center gap-2 px-4 pb-2.5">
                        <span className="text-[10px] text-muted-foreground w-9 shrink-0 text-end tabular-nums">
                          {prog ? formatDuration(Math.floor(prog.current)) : '0:00'}
                        </span>
                        {/* Seek bar */}
                        <div
                          className="flex-1 h-1.5 bg-border/60 rounded-full cursor-pointer overflow-hidden relative"
                          onClick={(e) => seekToProgress(sermon.id, e)}
                        >
                          <div
                            className={`absolute top-0 h-full bg-primary rounded-full transition-all duration-100 ${
                              isRTL ? 'right-0' : 'left-0'
                            }`}
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-muted-foreground w-9 shrink-0 tabular-nums">
                          {prog?.total ? formatDuration(Math.floor(prog.total)) : (sermon.duration ? formatDuration(sermon.duration) : '--:--')}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
          {!loading && totalSermonsCount > 0 && (
            <PaginationControl
              currentPage={sermonsPage}
              totalPages={sermonsTotalPages}
              totalItems={totalSermonsCount}
              pageSize={SERMONS_PAGE_SIZE}
              onPageChange={setSermonsPage}
            />
          )}
        </TabsContent>

        {/* Speakers Tab */}
        <TabsContent value="speakers" className="space-y-4">
          <Card className="bg-card/80 backdrop-blur-sm border-border/30 p-6 text-start">

            {speakers.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground text-sm">
                {t('noSpeakersDefined') || 'لا يوجد خطباء مضافون حالياً.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {speakers.map((speaker, idx) => (
                  <motion.div
                    key={speaker.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, delay: idx * 0.04 }}
                    className="flex justify-between items-center bg-muted/20 border border-border/20 rounded-xl p-3.5 hover:border-primary/30 transition-all text-start"
                  >
                    <span className="font-semibold text-foreground text-sm flex items-center gap-2">
                      <Mic className="w-4 h-4 text-primary shrink-0" />
                      {speaker.name}
                    </span>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setEditingSpeaker(speaker);
                          setSpeakerName(speaker.name);
                          setIsEditSpeakerOpen(true);
                        }}
                        className="w-7 h-7 text-muted-foreground hover:text-primary"
                        title={t('edit')}
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteSpeakerClick(speaker)}
                        className="w-7 h-7 text-muted-foreground hover:text-destructive"
                        title={t('delete')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Speaker Dialog */}
      <Dialog open={isEditSpeakerOpen} onOpenChange={setIsEditSpeakerOpen}>
        <DialogContent dir={isRTL ? 'rtl' : 'ltr'} className="sm:max-w-md text-start">
          <DialogHeader className="text-start">
            <DialogTitle>{t('editSpeakerTitle') || 'تعديل بيانات الخطيب'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditSpeakerSubmit} className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label htmlFor="edit-speaker-name" className="block text-start">
                {t('speakerName')}
              </Label>
              <Input
                id="edit-speaker-name"
                value={speakerName}
                onChange={(e) => setSpeakerName(e.target.value)}
                required
              />
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="ghost" onClick={() => setIsEditSpeakerOpen(false)}>
                {t('cancel')}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {t('edit')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Sermon Dialog */}
      <Dialog open={isEditSermonOpen} onOpenChange={setIsEditSermonOpen}>
        <DialogContent dir={isRTL ? 'rtl' : 'ltr'} className="sm:max-w-lg text-start">
          <DialogHeader className="text-start">
            <DialogTitle>{t('editSermonTitle') || 'تعديل بيانات الخطبة'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditSermonSubmit} className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label htmlFor="edit-sermon-title" className="block text-start">
                {t('sermonTitle')}
              </Label>
              <Input
                id="edit-sermon-title"
                value={sermonTitle}
                onChange={(e) => setSermonTitle(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-sermon-date" className="block text-start">
                  {t('sermonDate')}
                </Label>
                <Input
                  id="edit-sermon-date"
                  type="date"
                  value={sermonDate}
                  onChange={(e) => setSermonDate(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-sermon-speaker" className="block text-start">
                  {t('speaker')}
                </Label>
                <select
                  id="edit-sermon-speaker"
                  value={selectedSpeakerId}
                  onChange={(e) => setSelectedSpeakerId(e.target.value)}
                  className="select-radio-style text-sm h-11 py-2 px-3"
                >
                  <option value="">{t('selectSpeaker') || 'اختر الخطيب'}</option>
                  {speakers.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-sermon-file" className="block text-start">
                {t('updateAudioFileOptional') || 'تحديث ملف الصوت (اختياري)'}
              </Label>
              <Input id="edit-sermon-file" type="file" accept="audio/*" onChange={handleFileChange} />
              <p className="text-xs text-muted-foreground">
                {t('leaveEmptyToKeepAudio') || 'اتركه فارغاً للإبقاء على ملف الصوت الحالي.'}
              </p>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button type="button" variant="ghost" onClick={() => setIsEditSermonOpen(false)}>
                {t('cancel')}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin me-2" /> : null}
                {t('save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default JumaaSermonsMgmt;
