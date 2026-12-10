import React, { createContext, useContext, useState, useRef, useEffect } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { toast } from 'sonner';

export interface AudioTrack {
  id: string | number;
  title: string;
  subtitle: string;
  src: string;
  type: 'radio' | 'sermon';
  isLive?: boolean;
  reciterId?: string;
  surahId?: string;
  radioId?: string;
  sermonId?: number;
  downloadUrl?: string;
}

interface GlobalAudioContextType {
  activeTrack: AudioTrack | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isRepeat: boolean;
  isShuffle: boolean;
  isLoading: boolean;
  playTrack: (track: AudioTrack) => void;
  togglePlayPause: () => void;
  seek: (time: number) => void;
  changeVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleRepeat: () => void;
  toggleShuffle: () => void;
  stopAudio: () => void;
  closePlayer: () => void;
  playNextTrack?: () => void;
  playPrevTrack?: () => void;
  setPlayNextHandler: (handler: (() => void) | null) => void;
  setPlayPrevHandler: (handler: (() => void) | null) => void;
}

const GlobalAudioContext = createContext<GlobalAudioContextType | undefined>(undefined);

export const GlobalAudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { language } = useLanguage();
  const [activeTrack, setActiveTrack] = useState<AudioTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isRepeat, setIsRepeat] = useState<boolean>(false);
  const [isShuffle, setIsShuffle] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [hasNextTrack, setHasNextTrack] = useState<boolean>(false);
  const [hasPrevTrack, setHasPrevTrack] = useState<boolean>(false);

  const nextHandlerRef = useRef<(() => void) | null>(null);
  const prevHandlerRef = useRef<(() => void) | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  if (!audioRef.current) {
    audioRef.current = new Audio();
  }

  // Configure Audio element
  useEffect(() => {
    const audio = audioRef.current as HTMLAudioElement;
    audio.preload = 'metadata';

    const handleLoadedMetadata = () => {
      if (activeTrack?.isLive) {
        setDuration(0);
      } else {
        setDuration(audio.duration || 0);
      }
      setIsLoading(false);
    };

    const handleCanPlay = () => {
      setIsLoading(false);
    };

    const handlePlay = () => {
      setIsPlaying(true);
      setIsLoading(false);
    };

    const handlePause = () => {
      setIsPlaying(false);
    };

    const handleWaiting = () => {
      setIsLoading(true);
    };

    const handleEnded = () => {
      if (isRepeat && !activeTrack?.isLive) {
        audio.currentTime = 0;
        audio.play().catch(console.error);
      } else if (nextHandlerRef.current) {
        nextHandlerRef.current();
      } else {
        setIsPlaying(false);
        setCurrentTime(0);
      }
    };

    const handleError = (e: any) => {
      setIsLoading(false);
      setIsPlaying(false);
      console.error('Audio playback error:', e);
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
    };
  }, [activeTrack, isRepeat]);

  // Sync current time via interval when playing
  useEffect(() => {
    const interval = setInterval(() => {
      if (audioRef.current && !audioRef.current.paused) {
        setCurrentTime(audioRef.current.currentTime);
      }
    }, 150);

    return () => clearInterval(interval);
  }, []);

  // Sync volume and mute
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  // Sync loop setting
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.loop = isRepeat && !activeTrack?.isLive;
    }
  }, [isRepeat, activeTrack]);

  const playTrack = (track: AudioTrack) => {
    const audio = audioRef.current as HTMLAudioElement;

    if (!track || !track.src) {
      toast.error('رابط تشغيل الصوت غير متاح');
      return;
    }
    
    // If same track is passed and it's already active
    if (activeTrack && (activeTrack.src === track.src || (track.id && activeTrack.id === track.id))) {
      if (audio.paused) {
        setIsLoading(true);
        audio.play().then(() => {
          setIsPlaying(true);
          setIsLoading(false);
        }).catch((err) => {
          console.error('Play error:', err);
          setIsPlaying(false);
          setIsLoading(false);
          toast.error('تعذر تشغيل الصوت. يرجى محاولة الضغط مجدداً');
        });
      } else {
        audio.pause();
        setIsPlaying(false);
      }
      return;
    }

    setIsLoading(true);
    setActiveTrack(track);
    audio.src = track.src;
    audio.currentTime = 0;
    setCurrentTime(0);
    audio.load();

    audio.play().then(() => {
      setIsPlaying(true);
      setIsLoading(false);
    }).catch((err) => {
      console.error('Play error:', err);
      setIsPlaying(false);
      setIsLoading(false);
      // Notice: Browsers might block autoplay until user clicks
    });
  };

  const togglePlayPause = () => {
    const audio = audioRef.current as HTMLAudioElement;
    if (!activeTrack) return;

    if (!audio.src && activeTrack.src) {
      audio.src = activeTrack.src;
      audio.load();
    }

    if (isPlaying || (!audio.paused && !audio.ended)) {
      audio.pause();
      setIsPlaying(false);
    } else {
      setIsLoading(true);
      audio.play().then(() => {
        setIsPlaying(true);
        setIsLoading(false);
      }).catch(err => {
        console.error('Play error:', err);
        setIsPlaying(false);
        setIsLoading(false);
        toast.error('تعذر تشغيل الصوت');
      });
    }
  };

  const seek = (time: number) => {
    if (!activeTrack || activeTrack.isLive) return;
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const changeVolume = (vol: number) => {
    setVolume(vol);
    if (isMuted && vol > 0) {
      setIsMuted(false);
    }
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  const toggleRepeat = () => {
    if (activeTrack?.isLive) return;
    setIsRepeat(!isRepeat);
  };

  const toggleShuffle = () => {
    if (activeTrack?.isLive) return;
    setIsShuffle(!isShuffle);
  };

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    setIsPlaying(false);
    setActiveTrack(null);
    setCurrentTime(0);
    setDuration(0);
  };

  const closePlayer = () => {
    stopAudio();
  };

  const setPlayNextHandler = (handler: (() => void) | null) => {
    nextHandlerRef.current = handler;
    setHasNextTrack(!!handler);
  };

  const setPlayPrevHandler = (handler: (() => void) | null) => {
    prevHandlerRef.current = handler;
    setHasPrevTrack(!!handler);
  };

  const playNextTrack = () => {
    if (nextHandlerRef.current) {
      nextHandlerRef.current();
    }
  };

  const playPrevTrack = () => {
    if (prevHandlerRef.current) {
      prevHandlerRef.current();
    }
  };

  return (
    <GlobalAudioContext.Provider
      value={{
        activeTrack,
        isPlaying,
        currentTime,
        duration,
        volume,
        isMuted,
        isRepeat,
        isShuffle,
        isLoading,
        playTrack,
        togglePlayPause,
        seek,
        changeVolume,
        toggleMute,
        toggleRepeat,
        toggleShuffle,
        stopAudio,
        closePlayer,
        playNextTrack: hasNextTrack ? playNextTrack : undefined,
        playPrevTrack: hasPrevTrack ? playPrevTrack : undefined,
        setPlayNextHandler,
        setPlayPrevHandler,
      }}
    >
      {children}
    </GlobalAudioContext.Provider>
  );
};

export const useGlobalAudio = () => {
  const context = useContext(GlobalAudioContext);
  if (!context) {
    throw new Error('useGlobalAudio must be used within a GlobalAudioProvider');
  }
  return context;
};
