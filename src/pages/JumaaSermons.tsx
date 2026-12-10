import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '@/hooks/useLanguage';
import { usePagination } from '@/hooks/usePagination';
import PaginationControls from '@/components/ui/PaginationControls';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SEO from '@/components/SEO';
import { getSermons, getSpeakers, Sermon, Speaker } from '@/services/jumaaService';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  Calendar,
  User,
  Search,
  Filter,
  Play,
  Pause,
  Download,
  Volume2,
  VolumeX,
  Clock,
  Mic,
  Share2,
  Check,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { PaginationControl } from '@/components/ui/PaginationControl';
import { toast } from 'sonner';

import { useGlobalAudio, AudioTrack } from '@/context/GlobalAudioContext';

export default function JumaaSermons() {
  const { t, language } = useLanguage();
  const isRTL = language === 'Ar';
  const [searchParams] = useSearchParams();

  const [sermons, setSermons] = useState<Sermon[]>([]);
  const [totalSermonsCount, setTotalSermonsCount] = useState(0);
  const [speakers, setSpeakers] = useState<Speaker[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpeakerId, setSelectedSpeakerId] = useState<string>('all');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 20;

  // Copied State per Sermon ID
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Audio readiness map: sermonId -> true (ready) | false (not ready yet) | 'checking'
  const [audioReady, setAudioReady] = useState<Record<number, boolean | 'checking'>>({});
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Global Audio Context
  const { activeTrack, isPlaying, playTrack, togglePlayPause, setPlayNextHandler, setPlayPrevHandler } = useGlobalAudio();

  // Load Speakers once
  useEffect(() => {
    getSpeakers().then(setSpeakers).catch(console.error);
  }, []);

  // Fetch Sermons from Server (20 per page)
  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      setLoading(true);
      try {
        const res = await getSermons({
          page: currentPage,
          pageSize: PAGE_SIZE,
          search: searchTerm,
          speakerId: selectedSpeakerId,
        });

        if (!isCancelled) {
          setSermons(res.data);
          setTotalSermonsCount(res.totalCount);
        }
      } catch (err) {
        if (!isCancelled) {
          console.error('Error loading Friday sermons:', err);
          toast.error(t('errorLoadingSermons') || 'حدث خطأ أثناء تحميل مكتبة خطب الجمعة');
        }
      } finally {
        if (!isCancelled) setLoading(false);
      }
    }

    loadData();
    return () => { isCancelled = true; };
  }, [currentPage, searchTerm, selectedSpeakerId]);

  // Resilient check: Tests if the audio URL can actually be streamed
  const checkAudioReady = useCallback(async (sermon: Sermon): Promise<boolean> => {
    if (!sermon?.audio_url) return false;
    
    // First try: Fast Range byte check
    try {
      const res = await fetch(sermon.audio_url, {
        method: 'GET',
        headers: { Range: 'bytes=0-1' },
        cache: 'no-store',
      });
      if (res.ok || res.status === 206 || res.status === 200) {
        return true;
      }
    } catch (_) {
      // Fall through to HTMLAudioElement probe
    }

    // Second try: Native Audio probe (handles all redirect/CORS differences cleanly)
    return new Promise<boolean>((resolve) => {
      const testAudio = new Audio();
      let resolved = false;

      const cleanup = (isReady: boolean) => {
        if (resolved) return;
        resolved = true;
        testAudio.oncanplay = null;
        testAudio.onloadedmetadata = null;
        testAudio.onerror = null;
        testAudio.src = '';
        resolve(isReady);
      };

      testAudio.oncanplay = () => cleanup(true);
      testAudio.onloadedmetadata = () => cleanup(true);
      testAudio.onerror = () => cleanup(false);

      // 6 second timeout
      setTimeout(() => cleanup(false), 6000);

      testAudio.src = sermon.audio_url;
      testAudio.load();
    });
  }, []);

  // Handle next and previous sermon in list for global player
  useEffect(() => {
    if (activeTrack && activeTrack.type === 'sermon' && sermons.length > 0) {
      const currentIdx = sermons.findIndex((s) => s.id === activeTrack.sermonId);
      
      const playNext = () => {
        if (currentIdx >= 0 && currentIdx < sermons.length - 1) {
          const nextSermon = sermons[currentIdx + 1];
          handlePlayPause(nextSermon);
        }
      };

      const playPrev = () => {
        if (currentIdx > 0) {
          const prevSermon = sermons[currentIdx - 1];
          handlePlayPause(prevSermon);
        }
      };

      setPlayNextHandler(currentIdx < sermons.length - 1 ? playNext : null);
      setPlayPrevHandler(currentIdx > 0 ? playPrev : null);
    } else {
      setPlayNextHandler(null);
      setPlayPrevHandler(null);
    }
  }, [activeTrack, sermons]);

  // Reset page when filters change
  useEffect(() => { setCurrentPage(1); }, [searchTerm, selectedSpeakerId]);

  const totalPages = Math.ceil(totalSermonsCount / PAGE_SIZE);

  // Audio Controls via Global Context
  const handlePlayPause = async (sermon: Sermon) => {
    const speakerName = typeof sermon.speakers === 'object' && sermon.speakers?.name
      ? sermon.speakers.name
      : t('unspecifiedSpeaker');

    if (activeTrack?.sermonId === sermon.id) {
      togglePlayPause();
      return;
    }

    // If marked as not ready, test readiness before playing
    if (audioReady[sermon.id] === false) {
      toast.info(t('processingSermon'));
      return;
    }

    const track: AudioTrack = {
      id: sermon.id,
      title: sermon.title,
      subtitle: speakerName,
      src: sermon.audio_url,
      type: 'sermon',
      sermonId: sermon.id,
      downloadUrl: sermon.audio_url,
    };
    playTrack(track);
  };

  // Direct Inline Download Helper
  const handleDownload = async (audioUrl: string, title: string) => {
    try {
      toast.info(t('downloadingSermon') || 'جاري تحميل الخطبة...');
      const response = await fetch(audioUrl, { mode: 'cors' });
      if (!response.ok) throw new Error('Network response was not ok');
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${title.replace(/[/\\?%*:|"<>]/g, '-')}.mp3`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

      toast.success(t('downloadSuccess') || 'تم تحميل الخطبة بنجاح');
    } catch (err) {
      console.warn('Blob download fallback attempt:', err);
      // Direct force download link click without opening a blank browser window
      const link = document.createElement('a');
      link.href = audioUrl;
      link.download = `${title.replace(/[/\\?%*:|"<>]/g, '-')}.mp3`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success(t('downloadSuccess') || 'تم تحميل الخطبة بنجاح');
    }
  };

  // Share Sermon Helper
  const handleShareSermon = async (sermon: Sermon) => {
    const position = sermons.indexOf(sermon) + 1;
    const shareUrl = `${window.location.origin}/jumaa?sermon=${position}`;

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(sermon.id);
      toast.success(t('linkCopiedToast'));
      setTimeout(() => setCopiedId(null), 2500);
    } catch (err) {
      toast.error('فشل نسخ رابط الخطبة');
    }
  };

  // Format Time Helper
  const formatTime = (seconds?: number | null) => {
    if (!seconds || seconds <= 0 || isNaN(seconds)) return '00:00';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    if (hrs > 0) {
      return `${hrs}:${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };


  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-muted/20 to-background flex flex-col text-foreground">
      <SEO
        title={t('jumaaPublicTitle')}
        description={t('jumaaPublicSubTitle')}
      />
      <Navbar />


      {/* Hero Header Banner */}
      <section className="relative pt-32 sm:pt-36 pb-16 sm:pb-20 px-4 sm:px-6 md:px-8 overflow-hidden border-b border-border/40">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent pointer-events-none" />
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto text-center relative z-10 space-y-4">
          <motion.h1
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-2xl sm:text-3xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground leading-tight py-1"
          >
            {t('jumaaPublicTitle')}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-muted-foreground text-sm sm:text-base md:text-lg max-w-3xl mx-auto leading-relaxed px-2"
          >
            {t('jumaaPublicSubTitle')}
          </motion.p>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 -mt-6 relative z-20 w-full">
        <Card className="bg-card/90 backdrop-blur-xl border border-border/50 shadow-xl rounded-2xl p-4 sm:p-5 md:p-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-center">
            {/* Search Input */}
            <div className="md:col-span-7 relative">
              <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground rtl:right-3.5 rtl:left-auto ltr:left-3.5 ltr:right-auto" />
              <Input
                type="text"
                placeholder={t('jumaaSearchPlaceholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="rtl:pr-10 ltr:pl-10 bg-background/60 border-border/50 focus:border-primary rounded-xl h-11 transition-all text-sm"
              />
            </div>

            {/* Speaker Filter */}
            <div className="md:col-span-5 relative">
              <div className="flex items-center gap-2.5 w-full">
                <Filter className="w-4 h-4 text-primary shrink-0" />
                <select
                  value={selectedSpeakerId}
                  onChange={(e) => setSelectedSpeakerId(e.target.value)}
                  className="select-radio-style w-full flex-1 text-sm h-11 py-2 px-3.5 bg-background/60 border-border/50 focus:border-primary rounded-xl"
                >
                  <option value="all">{t('allSpeakersFilter')} ({speakers.length})</option>
                  {speakers.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </Card>
      </section>

      {/* Main Content: Sermons List */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-8 sm:py-12 flex-1 w-full">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-24 bg-card/40 animate-pulse rounded-2xl border border-border/20"
              />
            ))}
          </div>
        ) : sermons.length === 0 ? (
          <div className="text-center py-20 bg-card/40 rounded-3xl border border-dashed border-border/50 space-y-4">
            <BookOpen className="w-12 h-12 text-muted-foreground/40 mx-auto" />
            <h3 className="text-xl font-bold text-foreground">{t('noMatchingSermons')}</h3>
            <p className="text-muted-foreground text-sm">
              {t('noMatchingSermonsDesc')}
            </p>
          </div>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            {sermons.map((sermon, idx) => {
              const speakerName =
                typeof sermon.speakers === 'object' && sermon.speakers?.name
                  ? sermon.speakers.name
                  : t('unspecifiedSpeaker');
              const isThisPlaying = activeTrack?.sermonId === sermon.id && isPlaying;
              const isCopied = copiedId === sermon.id;
              const isSermonProcessing = audioReady[sermon.id] !== undefined && audioReady[sermon.id] !== true;

              return (
                <motion.div
                  key={sermon.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: Math.min(idx * 0.04, 0.4) }}
                >
                  <Card
                    className={`group transition-all duration-300 border rounded-2xl overflow-hidden hover:shadow-lg ${
                      isThisPlaying
                        ? 'border-primary/60 bg-primary/5 shadow-primary/10 shadow-md'
                        : 'border-border/40 hover:border-primary/30 bg-card/80 backdrop-blur-sm'
                    }`}
                  >
                    <CardContent className="p-4 sm:p-5 md:p-6">
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        {/* Left Side: Title, Badges & Info */}
                        <div className="flex items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
                          {/* Quick Play Button Avatar */}
                          <button
                            onClick={() => !isSermonProcessing && handlePlayPause(sermon)}
                            disabled={isSermonProcessing}
                            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 shadow-sm ${
                              isSermonProcessing
                                ? 'bg-amber-500/10 text-amber-500 opacity-60 cursor-not-allowed'
                                : isThisPlaying
                                ? 'bg-primary text-primary-foreground shadow-primary/30 shadow-md'
                                : 'bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground'
                            }`}
                            title={isSermonProcessing ? t('processingSermon') : isThisPlaying ? t('pauseAudio') : t('playAudio')}
                          >
                            {isSermonProcessing ? (
                              <Loader2 className="w-5 h-5 animate-spin" />
                            ) : isThisPlaying ? (
                              <Pause className="w-5 h-5 fill-current" />
                            ) : (
                              <Play className="w-5 h-5 fill-current rtl:translate-x-0.5 ltr:-translate-x-0.5" />
                            )}
                          </button>

                          <div className="space-y-1.5 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="text-base sm:text-lg md:text-xl font-bold tracking-tight text-foreground truncate group-hover:text-primary transition-colors">
                                {sermon.title}
                              </h2>

                              {/* Latest Sermon Badge (currentPage === 1 && idx === 0) */}
                              {currentPage === 1 && idx === 0 && (
                                <span className="inline-flex items-center gap-1 bg-emerald-500/15 text-emerald-400 font-bold px-2.5 py-0.5 rounded-md text-[11px] shrink-0 border border-emerald-500/30 animate-pulse">
                                  {t('latestSermonBadge')}
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-y-1 gap-x-3 sm:gap-x-4 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1.5 font-medium text-foreground/80">
                                <User className="w-3.5 h-3.5 text-primary shrink-0" />
                                {speakerName}
                              </span>

                              <span className="flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                {sermon.date}
                              </span>

                              {sermon.duration && sermon.duration > 0 ? (
                                <span className="flex items-center gap-1.5">
                                  <Clock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                  {formatTime(sermon.duration)}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        {/* Right Side: Action Buttons */}
                        <div className="flex items-center gap-2 self-end lg:self-center shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-border/30 w-full lg:w-auto justify-end">
                          {/* If sermon is not ready yet in storage, show processing badge */}
                          {audioReady[sermon.id] !== undefined && audioReady[sermon.id] !== true ? (
                            <div className="flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-500 select-none">
                              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                              <span className="text-xs sm:text-sm font-bold whitespace-nowrap">
                                {t('processingSermon')}
                              </span>
                            </div>
                          ) : (
                            <>
                              {/* Play / Pause Button */}
                              <Button
                                onClick={() => handlePlayPause(sermon)}
                                variant={isThisPlaying ? 'default' : 'outline'}
                                size="sm"
                                className="rounded-xl gap-2 text-xs sm:text-sm font-bold px-3.5 sm:px-4 h-9 sm:h-10"
                              >
                                {isThisPlaying ? (
                                  <>
                                    <Pause className="w-4 h-4" />
                                    <span>{t('pauseAudio')}</span>
                                  </>
                                ) : (
                                  <>
                                    <Play className="w-4 h-4" />
                                    <span>{t('playAudio')}</span>
                                  </>
                                )}
                              </Button>

                              {/* Download Button */}
                              <Button
                                onClick={() => handleDownload(sermon.audio_url, sermon.title)}
                                variant="secondary"
                                size="sm"
                                className="rounded-xl gap-2 text-xs sm:text-sm font-bold px-3.5 sm:px-4 h-9 sm:h-10 bg-muted hover:bg-primary/10 hover:text-primary transition-colors"
                              >
                                <Download className="w-4 h-4" />
                                <span>{t('downloadSermon')}</span>
                              </Button>

                              {/* Share Button */}
                              <Button
                                onClick={() => handleShareSermon(sermon)}
                                variant="outline"
                                size="sm"
                                className={`rounded-xl gap-2 text-xs sm:text-sm font-bold w-[100px] sm:w-[110px] justify-center h-9 sm:h-10 transition-all duration-300 ${
                                  isCopied
                                    ? 'bg-emerald-600 text-white border-emerald-500 hover:bg-emerald-700'
                                    : 'hover:border-primary/50 hover:text-primary'
                                }`}
                              >
                                {isCopied ? (
                                  <>
                                    <Check className="w-4 h-4 flex-shrink-0" />
                                    <span>{t('linkCopiedBtn')}</span>
                                  </>
                                ) : (
                                  <>
                                    <Share2 className="w-4 h-4 flex-shrink-0" />
                                    <span>{t('shareSermon')}</span>
                                  </>
                                )}
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Unified Pagination Control */}
        {!loading && totalSermonsCount > 0 && (
          <PaginationControl
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalSermonsCount}
            pageSize={PAGE_SIZE}
            onPageChange={(page) => {
              setCurrentPage(page);
              window.scrollTo({ top: 350, behavior: 'smooth' });
            }}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}
