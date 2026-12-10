import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, Volume2, VolumeX, Download, X, SkipBack, SkipForward, Repeat, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useGlobalAudio } from '@/context/GlobalAudioContext';
import { useLanguage } from '@/hooks/useLanguage';
import { toast } from 'sonner';

export const GlobalAudioPlayer: React.FC = () => {
  const { language, t } = useLanguage();
  const isRTL = language === 'Ar';
  const {
    activeTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    isRepeat,
    isShuffle,
    isLoading,
    togglePlayPause,
    seek,
    changeVolume,
    toggleMute,
    toggleRepeat,
    toggleShuffle,
    closePlayer,
    playNextTrack,
    playPrevTrack,
  } = useGlobalAudio();

  if (!activeTrack) return null;

  const formatTime = (seconds: number) => {
    if (!seconds || isNaN(seconds)) return '00:00';
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hours > 0) {
      return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    seek(val);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    changeVolume(val);
  };

  const handleDownload = async () => {
    if (!activeTrack?.downloadUrl && !activeTrack?.src) return;
    const targetUrl = activeTrack.downloadUrl || activeTrack.src;
    
    try {
      toast.info(t('downloadingSermon') || 'جاري تحميل الخطبة...');
      const response = await fetch(targetUrl, { mode: 'cors' });
      if (!response.ok) throw new Error('Network response was not ok');
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${activeTrack.title.replace(/[/\\?%*:|"<>]/g, '-')}.mp3`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

      toast.success(t('downloadSuccess') || 'تم تحميل الخطبة بنجاح');
    } catch (err) {
      console.warn('Blob download fallback attempt:', err);
      // Direct force download link click without opening a blank browser window
      const link = document.createElement('a');
      link.href = targetUrl;
      link.download = `${activeTrack.title.replace(/[/\\?%*:|"<>]/g, '-')}.mp3`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success(t('downloadSuccess') || 'تم تحميل الخطبة بنجاح');
    }
  };

  return (
    <AnimatePresence>
      {activeTrack && (
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="fixed bottom-[calc(var(--nr-bottom-nav-h,0px)+0.75rem)] sm:bottom-[calc(var(--nr-bottom-nav-h,0px)+1rem)] left-3 right-3 sm:left-6 sm:right-6 md:left-8 md:right-8 z-[100] max-w-5xl mx-auto"
        >
          <div className="bg-card/95 backdrop-blur-2xl border border-primary/40 shadow-2xl rounded-2xl p-3 sm:p-4 flex flex-col md:flex-row items-center gap-3 sm:gap-4">
            {/* Controls, Info & Play Toggle */}
            <div className="flex items-center gap-2.5 sm:gap-3 w-full md:w-auto min-w-0">
              {isRTL ? (
                <>
                  {/* في اللغة العربية (من اليمين لليسار):
                      يمين التشغيل: زر "السابق" (سهم لليمين)
                      وسط: زر التشغيل
                      يسار التشغيل: زر "التالي" (سهم لليسار) */}
                  <Button
                    onClick={playPrevTrack}
                    disabled={activeTrack.isLive || !playPrevTrack}
                    size="icon"
                    variant="ghost"
                    className={`w-8 h-8 rounded-xl transition-colors shrink-0 ${
                      activeTrack.isLive || !playPrevTrack
                        ? 'opacity-20 text-muted-foreground/30 cursor-not-allowed pointer-events-none'
                        : 'text-muted-foreground hover:text-primary'
                    }`}
                    title={activeTrack.isLive ? (isRTL ? 'غير متاح في البث المباشر' : 'Not available in Live') : 'السابق'}
                  >
                    <SkipBack className="w-4 h-4 scale-x-[-1]" />
                  </Button>

                  <Button
                    onClick={togglePlayPause}
                    disabled={isLoading}
                    size="icon"
                    className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-primary text-primary-foreground shadow-md shrink-0 transition-transform active:scale-95"
                  >
                    {isLoading ? (
                      <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                    ) : isPlaying ? (
                      <Pause className="w-5 h-5 fill-current" />
                    ) : (
                      <Play className="w-5 h-5 fill-current rtl:translate-x-0.5 ltr:-translate-x-0.5" />
                    )}
                  </Button>

                  <Button
                    onClick={playNextTrack}
                    disabled={activeTrack.isLive || !playNextTrack}
                    size="icon"
                    variant="ghost"
                    className={`w-8 h-8 rounded-xl transition-colors shrink-0 ${
                      activeTrack.isLive || !playNextTrack
                        ? 'opacity-20 text-muted-foreground/30 cursor-not-allowed pointer-events-none'
                        : 'text-muted-foreground hover:text-primary'
                    }`}
                    title={activeTrack.isLive ? (isRTL ? 'غير متاح في البث المباشر' : 'Not available in Live') : 'التالي'}
                  >
                    <SkipForward className="w-4 h-4 scale-x-[-1]" />
                  </Button>
                </>
              ) : (
                <>
                  {/* في LTR: السابق على اليسار، التشغيل بالمفرد، التالي على اليمين */}
                  <Button
                    onClick={playPrevTrack}
                    disabled={activeTrack.isLive || !playPrevTrack}
                    size="icon"
                    variant="ghost"
                    className={`w-8 h-8 rounded-xl transition-colors shrink-0 ${
                      activeTrack.isLive || !playPrevTrack
                        ? 'opacity-20 text-muted-foreground/30 cursor-not-allowed pointer-events-none'
                        : 'text-muted-foreground hover:text-primary'
                    }`}
                    title={activeTrack.isLive ? 'Not available in Live' : 'Previous'}
                  >
                    <SkipBack className="w-4 h-4" />
                  </Button>

                  <Button
                    onClick={togglePlayPause}
                    disabled={isLoading}
                    size="icon"
                    className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-primary text-primary-foreground shadow-md shrink-0 transition-transform active:scale-95"
                  >
                    {isLoading ? (
                      <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                    ) : isPlaying ? (
                      <Pause className="w-5 h-5 fill-current" />
                    ) : (
                      <Play className="w-5 h-5 fill-current rtl:translate-x-0.5 ltr:-translate-x-0.5" />
                    )}
                  </Button>

                  <Button
                    onClick={playNextTrack}
                    disabled={activeTrack.isLive || !playNextTrack}
                    size="icon"
                    variant="ghost"
                    className={`w-8 h-8 rounded-xl transition-colors shrink-0 ${
                      activeTrack.isLive || !playNextTrack
                        ? 'opacity-20 text-muted-foreground/30 cursor-not-allowed pointer-events-none'
                        : 'text-muted-foreground hover:text-primary'
                    }`}
                    title={activeTrack.isLive ? 'Not available in Live' : 'Next'}
                  >
                    <SkipForward className="w-4 h-4" />
                  </Button>
                </>
              )}

              <div className="min-w-0 flex-1 ml-1 rtl:mr-1">
                <h4 className="text-xs sm:text-sm font-bold text-foreground truncate">
                  {activeTrack.title}
                </h4>
                <p className="text-[11px] sm:text-xs text-muted-foreground truncate">
                  {activeTrack.subtitle}
                </p>
              </div>

              {/* Close Button on Mobile */}
              <button
                onClick={closePlayer}
                className="md:hidden text-muted-foreground hover:text-foreground p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                title={isRTL ? 'إغلاق الصوت' : 'Close player'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Enhanced Progress Slider */}
            <div className="flex items-center gap-2.5 sm:gap-3 w-full md:flex-1">
              <span className="text-xs text-muted-foreground font-mono w-10 text-center shrink-0">
                {activeTrack.isLive ? (isRTL ? 'مباشر' : 'Live') : formatTime(currentTime)}
              </span>

              <div className="relative w-full flex items-center">
                <input
                  type="range"
                  min={0}
                  max={activeTrack.isLive ? 100 : (duration || 100)}
                  value={activeTrack.isLive ? 100 : currentTime}
                  onChange={handleSeekChange}
                  disabled={activeTrack.isLive || !duration}
                  className="audio-progress-slider w-full cursor-pointer disabled:cursor-not-allowed"
                  style={{
                    background: activeTrack.isLive
                      ? 'linear-gradient(to right, #10b981 100%, #10b981 100%)'
                      : `linear-gradient(to ${isRTL ? 'left' : 'right'}, #10b981 ${progressPercent}%, rgba(255, 255, 255, 0.15) ${progressPercent}%)`,
                  }}
                />
              </div>

              <span className="text-xs text-muted-foreground font-mono w-10 text-center shrink-0">
                {activeTrack.isLive ? '--:--' : formatTime(duration)}
              </span>
            </div>

            {/* Volume & Actions */}
            <div className="flex items-center gap-2.5 shrink-0 hidden sm:flex">
              {!activeTrack.isLive && (
                <>
                  {activeTrack.type === 'sermon' && (
                    <button
                      onClick={handleDownload}
                      className="p-1 transition-colors text-muted-foreground hover:text-foreground"
                      title={isRTL ? 'تحميل' : 'Download'}
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    onClick={toggleRepeat}
                    className={`p-1 transition-colors ${isRepeat ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                    title={isRTL ? 'تكرار' : 'Repeat'}
                  >
                    <Repeat className="w-4 h-4" />
                  </button>

                  <button
                    onClick={toggleShuffle}
                    className={`p-1 transition-colors ${isShuffle ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                    title={isRTL ? 'عشوائي' : 'Shuffle'}
                  >
                    <Shuffle className="w-4 h-4" />
                  </button>
                </>
              )}

              <button
                onClick={toggleMute}
                className="text-muted-foreground hover:text-foreground transition-colors p-1"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4 text-destructive" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>

              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="audio-progress-slider w-16 cursor-pointer"
                style={{
                  background: `linear-gradient(to ${isRTL ? 'left' : 'right'}, #10b981 ${(isMuted ? 0 : volume) * 100}%, rgba(255, 255, 255, 0.15) ${(isMuted ? 0 : volume) * 100}%)`,
                }}
              />



              <button
                onClick={closePlayer}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-white/10 transition-colors ml-1"
                title={isRTL ? 'إغلاق الصوت' : 'Close player'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default GlobalAudioPlayer;
