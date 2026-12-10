import React, { useState, useRef, useEffect } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Navbar from '@/components/Navbar';
import {
    Play,
    Pause,
    Volume2,
    VolumeX,
    SkipBack,
    SkipForward,
    Settings,
    X,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import SEO from '@/components/SEO';

// قائمة الشيوخ
const sheikhs = [
    { id: 'ar_osmanSahin', name: 'عثمان شاهين', nameEn: 'Osman Sahin' },
    { id: 'ar_mehmetcevik', name: 'محمد جيفيك', nameEn: 'Mehmet Cevik' },
    { id: 'ar_ishakdemir', name: 'إسحاق دانيش', nameEn: 'Ishak Danis' },
    { id: 'ar_cuheyni', name: 'عبد الله الجهني', nameEn: 'Abdullah Al-Juhany' },
    { id: 'ar_minshawy', name: 'محمد صديق المنشاوي', nameEn: 'Mohamed Siddiq Al-Minshawi' },
    { id: 'ar_abdussamet', name: 'عبد الباسط عبد الصمد', nameEn: 'Abdul Basit Abdul Samad' },
    { id: 'ar_mikail', name: 'ماهر المعيقلي', nameEn: 'Maher Al-Muqly' },
    { id: 'ar_shureym', name: 'سعود الشريم', nameEn: 'Saud Al-Shuraim' },
];

// قائمة السور الكاملة مع عدد الآيات
const surahs = [
    { id: 1, name: 'الفاتحة', nameEn: 'Al-Fatiha', verses: 7 },
    { id: 2, name: 'البقرة', nameEn: 'Al-Baqarah', verses: 286 },
    { id: 3, name: 'آل عمران', nameEn: 'Aal-e-Imran', verses: 200 },
    { id: 4, name: 'النساء', nameEn: 'An-Nisa', verses: 176 },
    { id: 5, name: 'المائدة', nameEn: 'Al-Maidah', verses: 120 },
    { id: 6, name: 'الأنعام', nameEn: 'Al-Anam', verses: 165 },
    { id: 7, name: 'الأعراف', nameEn: 'Al-Araf', verses: 206 },
    { id: 8, name: 'الأنفال', nameEn: 'Al-Anfal', verses: 75 },
    { id: 9, name: 'التوبة', nameEn: 'At-Tawbah', verses: 129 },
    { id: 10, name: 'يونس', nameEn: 'Yunus', verses: 109 },
    { id: 11, name: 'هود', nameEn: 'Hud', verses: 123 },
    { id: 12, name: 'يوسف', nameEn: 'Yusuf', verses: 111 },
    { id: 13, name: 'الرعد', nameEn: 'Ar-Rad', verses: 43 },
    { id: 14, name: 'إبراهيم', nameEn: 'Ibrahim', verses: 52 },
    { id: 15, name: 'الحجر', nameEn: 'Al-Hijr', verses: 99 },
    { id: 16, name: 'النحل', nameEn: 'An-Nahl', verses: 128 },
    { id: 17, name: 'الإسراء', nameEn: 'Al-Isra', verses: 111 },
    { id: 18, name: 'الكهف', nameEn: 'Al-Kahf', verses: 110 },
    { id: 19, name: 'مريم', nameEn: 'Maryam', verses: 98 },
    { id: 20, name: 'طه', nameEn: 'Ta-Ha', verses: 135 },
    { id: 21, name: 'الأنبياء', nameEn: 'Al-Anbiya', verses: 112 },
    { id: 22, name: 'الحج', nameEn: 'Al-Hajj', verses: 78 },
    { id: 23, name: 'المؤمنون', nameEn: 'Al-Muminun', verses: 118 },
    { id: 24, name: 'النور', nameEn: 'An-Nur', verses: 64 },
    { id: 25, name: 'الفرقان', nameEn: 'Al-Furqan', verses: 77 },
    { id: 26, name: 'الشعراء', nameEn: 'Ash-Shuara', verses: 227 },
    { id: 27, name: 'النمل', nameEn: 'An-Naml', verses: 93 },
    { id: 28, name: 'القصص', nameEn: 'Al-Qasas', verses: 88 },
    { id: 29, name: 'العنكبوت', nameEn: 'Al-Ankabut', verses: 69 },
    { id: 30, name: 'الروم', nameEn: 'Ar-Rum', verses: 60 },
    { id: 31, name: 'لقمان', nameEn: 'Luqman', verses: 34 },
    { id: 32, name: 'السجدة', nameEn: 'As-Sajdah', verses: 30 },
    { id: 33, name: 'الأحزاب', nameEn: 'Al-Ahzab', verses: 73 },
    { id: 34, name: 'سبأ', nameEn: 'Saba', verses: 54 },
    { id: 35, name: 'فاطر', nameEn: 'Fatir', verses: 45 },
    { id: 36, name: 'يس', nameEn: 'Ya-Sin', verses: 83 },
    { id: 37, name: 'الصافات', nameEn: 'As-Saffat', verses: 182 },
    { id: 38, name: 'ص', nameEn: 'Sad', verses: 88 },
    { id: 39, name: 'الزمر', nameEn: 'Az-Zumar', verses: 75 },
    { id: 40, name: 'غافر', nameEn: 'Ghafir', verses: 85 },
    { id: 41, name: 'فصلت', nameEn: 'Fussilat', verses: 54 },
    { id: 42, name: 'الشورى', nameEn: 'Ash-Shuraa', verses: 53 },
    { id: 43, name: 'الزخرف', nameEn: 'Az-Zukhruf', verses: 89 },
    { id: 44, name: 'الدخان', nameEn: 'Ad-Dukhan', verses: 59 },
    { id: 45, name: 'الجاثية', nameEn: 'Al-Jathiya', verses: 37 },
    { id: 46, name: 'الأحقاف', nameEn: 'Al-Ahqaf', verses: 35 },
    { id: 47, name: 'محمد', nameEn: 'Muhammad', verses: 38 },
    { id: 48, name: 'الفتح', nameEn: 'Al-Fath', verses: 29 },
    { id: 49, name: 'الحجرات', nameEn: 'Al-Hujurat', verses: 18 },
    { id: 50, name: 'ق', nameEn: 'Qaf', verses: 45 },
    { id: 51, name: 'الذاريات', nameEn: 'Adh-Dhariyat', verses: 60 },
    { id: 52, name: 'الطور', nameEn: 'At-Tur', verses: 49 },
    { id: 53, name: 'النجم', nameEn: 'An-Najm', verses: 62 },
    { id: 54, name: 'القمر', nameEn: 'Al-Qamar', verses: 55 },
    { id: 55, name: 'الرحمن', nameEn: 'Ar-Rahman', verses: 78 },
    { id: 56, name: 'الواقعة', nameEn: 'Al-Waqiah', verses: 96 },
    { id: 57, name: 'الحديد', nameEn: 'Al-Hadid', verses: 29 },
    { id: 58, name: 'المجادلة', nameEn: 'Al-Mujadila', verses: 22 },
    { id: 59, name: 'الحشر', nameEn: 'Al-Hashr', verses: 24 },
    { id: 60, name: 'الممتحنة', nameEn: 'Al-Mumtahanah', verses: 13 },
    { id: 61, name: 'الصف', nameEn: 'As-Saff', verses: 14 },
    { id: 62, name: 'الجمعة', nameEn: 'Al-Jumuah', verses: 11 },
    { id: 63, name: 'المنافقون', nameEn: 'Al-Munafiqun', verses: 11 },
    { id: 64, name: 'التغابن', nameEn: 'At-Taghabun', verses: 18 },
    { id: 65, name: 'الطلاق', nameEn: 'At-Talaq', verses: 12 },
    { id: 66, name: 'التحريم', nameEn: 'At-Tahrim', verses: 12 },
    { id: 67, name: 'الملك', nameEn: 'Al-Mulk', verses: 30 },
    { id: 68, name: 'القلم', nameEn: 'Al-Qalam', verses: 52 },
    { id: 69, name: 'الحاقة', nameEn: 'Al-Haqqah', verses: 52 },
    { id: 70, name: 'المعارج', nameEn: 'Al-Maarij', verses: 44 },
    { id: 71, name: 'نوح', nameEn: 'Nuh', verses: 28 },
    { id: 72, name: 'الجن', nameEn: 'Al-Jinn', verses: 28 },
    { id: 73, name: 'المزمل', nameEn: 'Al-Muzzammil', verses: 20 },
    { id: 74, name: 'المدثر', nameEn: 'Al-Muddaththir', verses: 56 },
    { id: 75, name: 'القيامة', nameEn: 'Al-Qiyamah', verses: 40 },
    { id: 76, name: 'الإنسان', nameEn: 'Al-Insan', verses: 31 },
    { id: 77, name: 'المرسلات', nameEn: 'Al-Mursalat', verses: 50 },
    { id: 78, name: 'النبأ', nameEn: 'An-Naba', verses: 40 },
    { id: 79, name: 'النازعات', nameEn: 'An-Naziat', verses: 46 },
    { id: 80, name: 'عبس', nameEn: 'Abasa', verses: 42 },
    { id: 81, name: 'التكوير', nameEn: 'At-Takwir', verses: 29 },
    { id: 82, name: 'الانفطار', nameEn: 'Al-Infitar', verses: 19 },
    { id: 83, name: 'المطففين', nameEn: 'Al-Mutaffifin', verses: 36 },
    { id: 84, name: 'الانشقاق', nameEn: 'Al-Inshiqaq', verses: 25 },
    { id: 85, name: 'البروج', nameEn: 'Al-Buruj', verses: 22 },
    { id: 86, name: 'الطارق', nameEn: 'At-Tariq', verses: 17 },
    { id: 87, name: 'الأعلى', nameEn: 'Al-Ala', verses: 19 },
    { id: 88, name: 'الغاشية', nameEn: 'Al-Ghashiyah', verses: 26 },
    { id: 89, name: 'الفجر', nameEn: 'Al-Fajr', verses: 30 },
    { id: 90, name: 'البلد', nameEn: 'Al-Balad', verses: 20 },
    { id: 91, name: 'الشمس', nameEn: 'Ash-Shams', verses: 15 },
    { id: 92, name: 'الليل', nameEn: 'Al-Layl', verses: 21 },
    { id: 93, name: 'الضحى', nameEn: 'Ad-Duhaa', verses: 11 },
    { id: 94, name: 'الشرح', nameEn: 'Ash-Sharh', verses: 8 },
    { id: 95, name: 'التين', nameEn: 'At-Tin', verses: 8 },
    { id: 96, name: 'العلق', nameEn: 'Al-Alaq', verses: 19 },
    { id: 97, name: 'القدر', nameEn: 'Al-Qadr', verses: 5 },
    { id: 98, name: 'البينة', nameEn: 'Al-Bayyinah', verses: 8 },
    { id: 99, name: 'الزلزلة', nameEn: 'Az-Zalzalah', verses: 8 },
    { id: 100, name: 'العاديات', nameEn: 'Al-Adiyat', verses: 11 },
    { id: 101, name: 'القارعة', nameEn: 'Al-Qariah', verses: 11 },
    { id: 102, name: 'التكاثر', nameEn: 'At-Takathur', verses: 8 },
    { id: 103, name: 'العصر', nameEn: 'Al-Asr', verses: 3 },
    { id: 104, name: 'الهمزة', nameEn: 'Al-Humazah', verses: 9 },
    { id: 105, name: 'الفيل', nameEn: 'Al-Fil', verses: 5 },
    { id: 106, name: 'قريش', nameEn: 'Quraysh', verses: 4 },
    { id: 107, name: 'الماعون', nameEn: 'Al-Maun', verses: 7 },
    { id: 108, name: 'الكوثر', nameEn: 'Al-Kawthar', verses: 3 },
    { id: 109, name: 'الكافرون', nameEn: 'Al-Kafirun', verses: 6 },
    { id: 110, name: 'النصر', nameEn: 'An-Nasr', verses: 3 },
    { id: 111, name: 'المسد', nameEn: 'Al-Masad', verses: 5 },
    { id: 112, name: 'الإخلاص', nameEn: 'Al-Ikhlas', verses: 4 },
    { id: 113, name: 'الفلق', nameEn: 'Al-Falaq', verses: 5 },
    { id: 114, name: 'الناس', nameEn: 'An-Nas', verses: 6 }
];

interface Ayah {
    id: number;
    verse_number: number;
    verse_key: string;
    text_qpc_hafs: string;
    page_number: number;
    juz_number: number;
}

interface PageData {
    verses: Ayah[];
    pagination: {
        per_page: number;
        current_page: number;
        next_page: number | null;
        total_pages: number;
        total_records: number;
    };
}

const EducationalRadio = () => {
    const { t, language } = useLanguage();
    const [selectedSheikh, setSelectedSheikh] = useState('ar_minshawy');
    const [selectedSurah, setSelectedSurah] = useState<number | ''>('');
    const [startVerse, setStartVerse] = useState<number | ''>('');
    const [endVerse, setEndVerse] = useState<number | ''>('');
    const [pageNumber, setPageNumber] = useState<number | ''>(1);
    const [pageData, setPageData] = useState<PageData | null>(null);
    const [loadingPage, setLoadingPage] = useState(false);
    const [currentVerse, setCurrentVerse] = useState<number | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [volume, setVolume] = useState(1);
    const [isMuted, setIsMuted] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const [showSettings, setShowSettings] = useState(false);
    const [fontSource, setFontSource] = useState<'primary' | 'fallback'>('primary');
    const [isPrimaryFailed, setIsPrimaryFailed] = useState(false);
    const [fontsReady, setFontsReady] = useState(false);
    const [isFontSwitching, setIsFontSwitching] = useState(false);

    const audioRef = useRef(new Audio());
    const selectedSurahRef = useRef(selectedSurah);
    const selectedSheikhRef = useRef(selectedSheikh);
    const endVerseRef = useRef(endVerse);
    const currentVerseRef = useRef(currentVerse);

    // Keep refs in sync with state
    useEffect(() => {
        selectedSurahRef.current = selectedSurah;
        selectedSheikhRef.current = selectedSheikh;
        currentVerseRef.current = currentVerse;
        endVerseRef.current = endVerse;
    }, [selectedSurah, selectedSheikh, currentVerse, endVerse]);

    // Configure audio element
    useEffect(() => {
        audioRef.current.preload = 'metadata';
        audioRef.current.crossOrigin = 'anonymous';

        // Initial load for Page 1 (Al-Fatiha)
        fetchPageData(1);

        // Check for specific Quranic font loading to prevent FOUT and handle failover
        const checkFonts = async () => {
            if ('fonts' in document) {
                try {
                    // Try primary source
                    await document.fonts.load('1em UthmanicHafs_Primary');
                    if (document.fonts.check('1em UthmanicHafs_Primary')) {
                        setFontSource('primary');
                    } else {
                        throw new Error('Primary font failed to load');
                    }
                } catch (e) {
                    console.warn('Primary font source failed, switching to fallback...');
                    setIsPrimaryFailed(true);
                    setFontSource('fallback');
                    try {
                        await document.fonts.load('1em UthmanicHafs_Fallback');
                    } catch (err) {
                        console.error('All font sources failed');
                    }
                }
            }
            setFontsReady(true);
        };

        checkFonts();

        return () => {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current.src = '';
            }
        };
    }, []);

    // Update data when page number changes
    useEffect(() => {
        if (pageNumber && pageNumber >= 1 && pageNumber <= 604) {
            fetchPageData(pageNumber as number);
        }
    }, [pageNumber]);

    // Set default verse values when surah is selected
    useEffect(() => {
        if (selectedSurah) {
            const surah = getSelectedSurah();
            if (surah) {
                setStartVerse(1);
                setEndVerse(surah.verses);

                if (isPlaying) {
                    selectedSurahRef.current = selectedSurah;
                    endVerseRef.current = surah.verses;
                    loadAndPlayVerse(1);
                }
            }
        }
    }, [selectedSurah]);

    // Update audio when sheikh changes
    useEffect(() => {
        if (currentVerse && selectedSheikh && selectedSurah) {
            audioRef.current.pause();
            const url = getAudioUrl(selectedSurah, currentVerse);
            if (url) {
                audioRef.current.src = url;
                if (isPlaying) {
                    audioRef.current.play().catch(console.error);
                }
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedSheikh]);

    // Fetch page data from Quran.com API
    const fetchPageData = async (page: number) => {
        if (page < 1 || page > 604) {
            setErrorMessage(t('pageBetween1And604'));
            return;
        }

        setLoadingPage(true);
        setErrorMessage('');
        try {
            const response = await fetch(`https://api.quran.com/api/v4/verses/by_page/${page}?fields=juz_number,text_qpc_hafs&per_page=100`);
            const data = await response.json();
            if (data.verses && data.verses.length > 0) {
                setPageData(data);
            } else {
                throw new Error('Failed to fetch page data');
            }
        } catch (error) {
            console.error('Error fetching page data:', error);
            setErrorMessage(t('errorLoadingPage'));
        } finally {
            setLoadingPage(false);
        }
    };

    // Handle page number change
    const handlePageNumberChange = (value: string) => {
        const num = Number(value);
        if (value === '' || (num >= 1 && num <= 604)) {
            setPageNumber(num || '');
        }
    };

    // Get surah info
    const getSelectedSurah = () => {
        return surahs.find(s => s.id === selectedSurah);
    };

    const getSurahName = (surah: any) => {
        return language === 'Ar' ? surah.name : surah.nameEn;
    };

    const getSheikhName = (sheikh: any) => {
        return language === 'Ar' ? sheikh.name : sheikh.nameEn;
    };

    // Build audio URL
    const getAudioUrl = (surahId: number, verseNum: number) => {
        const sheikhId = selectedSheikhRef.current || selectedSheikh;
        if (!sheikhId) return null;
        return `https://webdosya.diyanet.gov.tr/kuran/kuranikerim/Sound/${sheikhId}/${surahId}_${verseNum}.mp3`;
    };

    // Handle start verse change
    const handleStartVerseChange = (value: string) => {
        const num = Number(value);
        const maxVerses = getSelectedSurah()?.verses || 0;
        if (value === '' || (num >= 1 && num <= maxVerses)) {
            setStartVerse(num || '');
            setErrorMessage('');
        }
    };

    // Handle end verse change
    const handleEndVerseChange = (value: string) => {
        const num = Number(value);
        const maxVerses = getSelectedSurah()?.verses || 0;
        if (value === '' || (num >= 1 && num <= maxVerses)) {
            setEndVerse(num || '');
            setErrorMessage('');
        }
    };

    // Load and play verse
    const loadAndPlayVerse = (verseNum: number, surahId?: number) => {
        const currentSurahId = surahId || selectedSurahRef.current;
        if (!currentSurahId) return;

        const url = getAudioUrl(currentSurahId as number, verseNum);
        if (!url) return;

        if (surahId && surahId !== selectedSurah) {
            setSelectedSurah(surahId);
            selectedSurahRef.current = surahId;
        }

        setIsLoading(true);
        setCurrentVerse(verseNum);

        audioRef.current.pause();
        audioRef.current.src = url;
        audioRef.current.load();

        const handleCanPlay = () => {
            setIsLoading(false);
            audioRef.current.play().then(() => {
                setIsPlaying(true);
            }).catch(console.error);
        };

        audioRef.current.oncanplay = handleCanPlay;

        audioRef.current.onloadedmetadata = () => {
            setDuration(audioRef.current.duration);
        };

        audioRef.current.onerror = () => {
            setIsLoading(false);
            console.error('خطأ في تحميل الملف الصوتي');
            setErrorMessage(t('errorLoadingAudio'));

            const end = endVerseRef.current;
            if (end && typeof end === 'number' && verseNum < end && (!surahId || surahId === selectedSurah)) {
                setTimeout(() => loadAndPlayVerse(verseNum + 1), 500);
            } else {
                setIsPlaying(false);
                setCurrentVerse(null);
            }
        };

        audioRef.current.onended = () => {
            const currentS = surahId || Number(selectedSurahRef.current);
            handleNext(verseNum, currentS);
        };
    };

    // Validate verse range
    const validateVerseRange = (): boolean => {
        const surah = getSelectedSurah();
        if (!surah || !startVerse) return false;

        if (typeof startVerse === 'number' && (startVerse < 1 || startVerse > surah.verses)) {
            setErrorMessage(t('invalidVerseRange'));
            return false;
        }

        if (endVerse && typeof endVerse === 'number') {
            if (endVerse < 1 || endVerse > surah.verses) {
                setErrorMessage(language === 'Ar' ? 'نطاق الآيات غير صحيح' : 'Invalid verse range');
                return false;
            }
            if (typeof startVerse === 'number' && startVerse > endVerse) {
                setErrorMessage(t('verseRangeError'));
                return false;
            }
        }

        setErrorMessage('');
        return true;
    };

    // Handle play/pause
    const handlePlayPause = () => {
        if (!selectedSheikh || !selectedSurah || !startVerse) return;

        if (!validateVerseRange()) return;

        if (isPlaying) {
            audioRef.current.pause();
            setIsPlaying(false);
        } else {
            if (currentVerse === null) {
                loadAndPlayVerse(startVerse as number);
            } else {
                audioRef.current.play().then(() => {
                    setIsPlaying(true);
                }).catch(console.error);
            }
        }
    };

    // Handle previous verse
    const handlePrevious = () => {
        const currentV = currentVerseRef.current;
        if (!currentV || !selectedSurah) return;

        let targetSurah = Number(selectedSurah);
        let targetVerse = currentV - 1;

        if (targetVerse < 1) {
            targetSurah = targetSurah - 1;
            if (targetSurah < 1) {
                return;
            }
            const prevSurahData = surahs.find(s => s.id === targetSurah);
            if (prevSurahData) {
                targetVerse = prevSurahData.verses;
            } else {
                return;
            }
        }
        loadAndPlayVerse(targetVerse, targetSurah);
    };

    // Handle next verse
    const handleNext = (specificVerse?: number, specificSurah?: number) => {
        const currentV = specificVerse || currentVerseRef.current;
        const currentS = specificSurah || Number(selectedSurah);
        
        if (!currentV || !currentS) return;

        let targetSurah = currentS;
        let targetVerse = currentV + 1;
        const currentSurahData = surahs.find(s => s.id === targetSurah);

        if (!currentSurahData) return;

        if (targetVerse > currentSurahData.verses) {
            targetSurah = targetSurah + 1;
            if (targetSurah > 114) {
                setIsPlaying(false);
                setCurrentVerse(null);
                return;
            }
            targetVerse = 1;
        }

        loadAndPlayVerse(targetVerse, targetSurah);
    };

    // Get page number for a specific verse
    const fetchPageForVerse = async (surah: number, verse: number) => {
        if (pageData && pageData.verses) {
            const isOnCurrentPage = pageData.verses.some(
                a => {
                    const [s, v] = a.verse_key.split(':');
                    return Number(s) === surah && Number(v) === verse;
                }
            );
            if (isOnCurrentPage) return;
        }

        try {
            const response = await fetch(`https://api.quran.com/api/v4/verses/by_key/${surah}:${verse}?fields=page_number`);
            const data = await response.json();
            if (data.verse && data.verse.page_number) {
                const newPage = data.verse.page_number;
                if (newPage !== pageNumber) {
                    setPageNumber(newPage);
                }
            }
        } catch (error) {
            console.error('Error determining page for verse:', error);
        }
    };

    // Update page when verse changes
    useEffect(() => {
        const surahId = Number(selectedSurah);
        const verseNum = currentVerse || Number(startVerse);

        if (surahId && verseNum) {
            const timer = setTimeout(() => {
                fetchPageForVerse(surahId, verseNum);
            }, 500);
            return () => clearTimeout(timer);
        }
    }, [currentVerse, startVerse, selectedSurah]);

    // Update current time
    useEffect(() => {
        const interval = setInterval(() => {
            if (audioRef.current && !audioRef.current.paused) {
                setCurrentTime(audioRef.current.currentTime);
            }
        }, 50);

        return () => clearInterval(interval);
    }, []);

    // Handle volume
    useEffect(() => {
        audioRef.current.volume = isMuted ? 0 : volume;
    }, [volume, isMuted]);

    const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = parseFloat(e.target.value);
        audioRef.current.currentTime = value;
        setCurrentTime(value);
    };

    const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = parseFloat(e.target.value);
        setVolume(value);
        setIsMuted(false);
    };

    const toggleMute = () => {
        setIsMuted(!isMuted);
    };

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

    const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

    return (
        <>
            {/* Load Quran Fonts */}


            <SEO
                title={language === 'Ar' ? 'الإذاعة التعليمية' : 'Educational Radio'}
                description={language === 'Ar' ? 'استمع إلى آيات القرآن الكريم وتدرب على التلاوة الصحيحة مع الإذاعة التعليمية من نور الرحمن.' : 'Listen to Quranic verses and practice correct recitation with Nur Rahman Educational Radio.'}
                additionalSchema={{
                    "@context": "https://schema.org",
                    "@type": "BroadcastService",
                    "name": t('educationalRadio'),
                    "description": language === 'Ar' ? 'إذاعة تعليمية لتحفيظ القرآن وتصحيح التلاوة' : 'Educational radio for Quran memorization and recitation correction',
                    "broadcaster": {
                        "@type": "EducationalOrganization",
                        "name": t('companyName')
                    }
                }}
            />
            <Navbar />

            <div className="min-h-screen hero-gradient flex flex-col pb-24 pt-16">
                <main className="flex-1 pt-2 pb-4">
                    <div className="container mx-auto px-4 max-w-6xl">
                        <motion.div
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6 }}
                            className="text-center mb-8"
                        >
                        </motion.div>

                        {/* Quran Page Display */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5 }}
                            className="mb-2"
                        >
                            <Card className="bg-card/95 backdrop-blur-xl border-border shadow-2xl">
                                <CardContent className="p-2 sm:p-4 md:p-8">
                                    <div className="flex justify-between items-center mb-2 pb-2 border-b-2 border-primary/20" dir="ltr">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => {
                                                const nextPage = Number(pageNumber) + 1;
                                                if (nextPage <= 604) {
                                                    setPageNumber(nextPage);
                                                }
                                            }}
                                            disabled={Number(pageNumber) >= 604 || loadingPage}
                                            className="hover:bg-primary/10 rounded-full"
                                        >
                                            <ChevronLeft className="w-5 h-5" />
                                        </Button>

                                        <div className="text-center">
                                            <p className="text-primary font-semibold">
                                                {pageData?.verses[0]?.juz_number
                                                    ? `${t('page')} ${pageNumber} - ${t('juz')} ${pageData.verses[0].juz_number}`
                                                    : `${t('page')} ${pageNumber}`
                                                }
                                            </p>
                                        </div>

                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => {
                                                const prevPage = Number(pageNumber) - 1;
                                                if (prevPage >= 1) {
                                                    setPageNumber(prevPage);
                                                }
                                            }}
                                            disabled={Number(pageNumber) <= 1 || loadingPage}
                                            className="hover:bg-primary/10 rounded-full"
                                        >
                                            <ChevronRight className="w-5 h-5" />
                                        </Button>
                                    </div>

                                    {/* Quran Text Container */}
                                    <div className="quran-page-container bg-card dark:bg-card/50 p-2 sm:p-4 md:p-8 rounded-lg border-2 border-primary/20 shadow-inner">
                                        { (loadingPage || !fontsReady) ? (
                                            <div className="py-6 animate-pulse px-2 sm:px-6" dir="rtl">
                                                {/* Initial Loading Skeleton */}
                                                <div className="h-4 sm:h-5 bg-primary/20 rounded-full w-24 mx-auto mb-10 opacity-60"></div>
                                                <div className="h-8 sm:h-12 bg-primary/25 rounded-xl w-48 mx-auto mb-12 opacity-80"></div>
                                                
                                                {/* Full Page Lines Skeleton */}
                                                <div className="space-y-12 sm:space-y-16">
                                                    {[...Array(6)].map((_, i) => (
                                                        <div key={i} className="flex items-center gap-4">
                                                            <div className="h-5 sm:h-7 md:h-8 bg-primary/15 rounded-full flex-1 opacity-70"></div>
                                                            <div className="w-6 h-6 sm:w-10 sm:h-10 bg-primary/20 rounded-full shrink-0 opacity-80"></div>
                                                            <div className="h-5 sm:h-7 md:h-8 bg-primary/15 rounded-full flex-[0.8] opacity-70"></div>
                                                            <div className="w-6 h-6 sm:w-10 sm:h-10 bg-primary/20 rounded-full shrink-0 opacity-80"></div>
                                                            <div className="h-5 sm:h-7 md:h-8 bg-primary/15 rounded-full flex-1 opacity-70"></div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ) : pageData && pageData.verses.length > 0 ? (
                                            <div className={`text-justify leading-loose font-uthmani ${isFontSwitching ? 'animate-pulse pointer-events-none' : ''}`} style={{ textJustify: 'inter-word' }} dir="rtl">
                                                {pageData.verses.map((ayat) => {
                                                    const [surahNumStr, verseNumStr] = ayat.verse_key.split(':');
                                                    const surahNum = Number(surahNumStr);
                                                    const verseNum = Number(verseNumStr);
                                                    const isSurahStart = verseNum === 1;
                                                    const isFatiha = surahNum === 1;
                                                    const isTawbah = surahNum === 9;

                                                    const surahName = surahs.find(s => s.id === surahNum)?.name || `Surah ${surahNum}`;

                                                    return (
                                                        <React.Fragment key={ayat.id}>
                                                            {/* Show Surah Header with Basmala */}
                                                            {isSurahStart && (
                                                                <div className="text-center mt-4 mb-2 relative">
                                                                    <p className="text-xl sm:text-2xl font-bold text-primary mb-1 font-arabic border-b-2 border-primary/30 inline-block px-8 pb-1">
                                                                        {surahName}
                                                                    </p>
                                                                    {!isFatiha && !isTawbah && (
                                                                        <div className="text-xl sm:text-3xl md:text-4xl text-primary/80 leading-tight mt-1 mb-6" style={{ fontFamily: "'UthmanicHafs', 'Amiri', serif" }}>
                                                                            ﷽
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            )}

                                                            {/* Ayat Text - Inline Format */}
                                                            <span
                                                                onClick={() => loadAndPlayVerse(verseNum, surahNum)}
                                                                className={`inline text-xl sm:text-2xl md:text-4xl leading-[3rem] sm:leading-[3.5rem] md:leading-[4.5rem] transition-all duration-300 rounded-lg px-2 box-decoration-clone cursor-pointer hover:bg-primary/5
                                                                    ${selectedSurah === surahNum && verseNum === currentVerse
                                                                        ? 'text-primary bg-primary/10 shadow-sm'
                                                                        : 'text-foreground'
                                                                    }
                                                                    ${isFontSwitching ? 'text-transparent bg-primary/10 rounded select-none' : ''}`}
                                                                style={{ fontFamily: fontSource === 'primary' ? "'UthmanicHafs_Primary', 'Amiri', serif" : "'UthmanicHafs_Fallback', 'Amiri', serif" }}
                                                            >
                                                                {ayat.text_qpc_hafs}
                                                                {' '}
                                                                {' '}
                                                            </span>
                                                        </React.Fragment>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <div className="text-center py-12">
                                                <p className="text-muted-foreground">
                                                    {t('noDataToDisplay')}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>
                    </div>
                </main>

                {/* Fixed Audio Player at Bottom */}
                <div className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-xl border-t border-border shadow-[0_-4px_20px_-5px_rgba(0,0,0,0.1)] z-50 transition-all duration-300">
                    <div className="container mx-auto px-3 sm:px-4 py-3 max-w-6xl">

                        {/* Progress Bar */}
                        <div className="relative h-1.5 w-full mb-3 cursor-pointer group">
                            <div className="absolute top-0 left-0 right-0 h-full bg-secondary rounded-full overflow-hidden">
                                <div
                                    className="absolute top-0 h-full bg-primary rounded-full transition-all duration-75 ease-linear"
                                    style={{
                                        width: `${progress}%`,
                                        [language === 'Ar' ? 'right' : 'left']: 0
                                    }}
                                />
                            </div>

                            <input
                                type="range"
                                min="0"
                                max={duration || 1}
                                step="0.01"
                                value={currentTime}
                                onChange={handleSeek}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                disabled={!duration || isLoading}
                                style={{ direction: language === 'Ar' ? 'rtl' : 'ltr' }}
                            />
                        </div>

                        <div className="flex flex-col md:flex-row items-center justify-between gap-2">

                            {/* Main Controls Row */}
                            <div className="flex items-center justify-between w-full md:w-auto gap-2 sm:gap-4 order-2 md:order-1">
                                {/* Playback Buttons */}
                                <div className="flex items-center gap-1 sm:gap-2">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={handlePrevious}
                                        disabled={!selectedSurah || !currentVerse || (Number(selectedSurah) === 1 && currentVerse === 1)}
                                        className="rounded-full hover:bg-primary/10 w-8 h-8 sm:w-10 sm:h-10 disabled:opacity-30"
                                    >
                                        <SkipBack className={`w-4 h-4 sm:w-5 sm:h-5 ${language === 'Ar' ? 'scale-x-[-1]' : ''}`} />
                                    </Button>

                                    <Button
                                        onClick={handlePlayPause}
                                        disabled={!selectedSheikh || !selectedSurah || !startVerse || isLoading}
                                        className="w-10 h-10 sm:w-12 sm:h-12 rounded-full shadow-lg shadow-primary/20 bg-primary hover:bg-primary/90 text-primary-foreground p-0 flex items-center justify-center disabled:opacity-50 disabled:shadow-none transition-all scale-100 hover:scale-105 active:scale-95"
                                    >
                                        {isLoading ? (
                                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                        ) : isPlaying ? (
                                            <Pause className="w-5 h-5" />
                                        ) : (
                                            <Play className="w-5 h-5 ml-0.5" />
                                        )}
                                    </Button>

                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => handleNext()}
                                        disabled={!selectedSurah || !currentVerse || (Number(selectedSurah) === 114 && currentVerse === 6)}
                                        className="rounded-full hover:bg-primary/10 w-8 h-8 sm:w-10 sm:h-10 disabled:opacity-30"
                                    >
                                        <SkipForward className={`w-4 h-4 sm:w-5 sm:h-5 ${language === 'Ar' ? 'scale-x-[-1]' : ''}`} />
                                    </Button>
                                </div>

                                {/* Current Info */}
                                <div className="flex-1 text-center md:text-start md:mx-4 overflow-hidden">
                                    {selectedSurah && currentVerse ? (
                                        <div className="whitespace-nowrap overflow-hidden text-ellipsis">
                                            <span className="text-sm font-bold block sm:inline text-foreground">
                                                {getSurahName(getSelectedSurah())} - {currentVerse}
                                            </span>
                                            <span className="text-xs text-muted-foreground hidden sm:inline mx-1">|</span>
                                            <span className="text-xs text-muted-foreground block sm:inline font-mono dir-ltr">
                                                {formatTime(currentTime)} / {formatTime(duration)}
                                            </span>
                                        </div>
                                    ) : (
                                        <span className="text-xs text-muted-foreground">
                                            {t('selectToStart')}
                                        </span>
                                    )}
                                </div>

                                {/* Settings Toggle for Mobile */}
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="md:hidden text-foreground"
                                    onClick={() => setShowSettings(!showSettings)}
                                >
                                    {showSettings ? <X className="w-5 h-5" /> : <Settings className="w-5 h-5" />}
                                </Button>
                            </div>

                            {/* Secondary Controls */}
                            <div className={`flex items-center gap-2 sm:gap-4 order-3 md:order-2 w-full md:w-auto ${showSettings ? 'flex justify-between md:justify-end' : 'hidden md:flex'}`}>

                                {/* Volume */}
                                <div className="flex items-center gap-2 group flex-1 md:flex-none">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={toggleMute}
                                        className="h-8 w-8 text-muted-foreground hover:text-primary"
                                    >
                                        {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                                    </Button>

                                    <div className="relative w-full md:w-20 h-1.5 rounded-full bg-secondary overflow-hidden cursor-pointer">
                                        <div
                                            className="absolute top-0 bottom-0 bg-primary rounded-full transition-all duration-100"
                                            style={{
                                                width: `${isMuted ? 0 : volume * 100}%`,
                                                [language === 'Ar' ? 'right' : 'left']: 0
                                            }}
                                        />
                                        <input
                                            type="range"
                                            min="0"
                                            max="1"
                                            step="0.01"
                                            value={volume}
                                            onChange={handleVolumeChange}
                                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                            style={{ direction: language === 'Ar' ? 'rtl' : 'ltr' }}
                                        />
                                    </div>
                                </div>

                                {/* Page Number Input */}
                                <div className="flex items-center gap-1 bg-muted/30 p-1 rounded-md">
                                    <span className="text-[10px] text-muted-foreground px-1">{t('pageShort')}</span>
                                    <input
                                        type="number"
                                        min="1"
                                        max="604"
                                        className="w-12 bg-transparent text-sm text-center focus:outline-none text-foreground"
                                        value={pageNumber}
                                        onChange={(e) => handlePageNumberChange(e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Collapsible Settings Section */}
                        <AnimatePresence>
                            {(showSettings || (typeof window !== 'undefined' && window.innerWidth >= 768)) && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    className="overflow-hidden md:h-auto md:opacity-100 block md:mt-0 mt-2 border-t md:border-t-0 p-2 md:p-0"
                                >
                                    <div className="grid grid-cols-2 md:grid-cols-5 gap-2 pt-2 md:pt-0 w-full">
                                        <select
                                            className="select-radio-style text-sm py-2 px-3 w-full"
                                            value={selectedSheikh}
                                            onChange={(e) => setSelectedSheikh(e.target.value)}
                                        >
                                            <option value="">{t('sheikh')}</option>
                                            {sheikhs.map(s => <option key={s.id} value={s.id}>{getSheikhName(s)}</option>)}
                                        </select>
                                        <select
                                            className="select-radio-style text-sm py-2 px-3 w-full"
                                            value={selectedSurah}
                                            onChange={(e) => { setSelectedSurah(Number(e.target.value)); setErrorMessage(''); }}
                                        >
                                            <option value="">{t('surah')}</option>
                                            {surahs.map(s => <option key={s.id} value={s.id}>{s.id}. {getSurahName(s)}</option>)}
                                        </select>

                                        <input
                                            type="number"
                                            placeholder={t('fromVerse')}
                                            className="select-radio-style text-sm py-2 px-3 w-full"
                                            value={startVerse}
                                            onChange={(e) => handleStartVerseChange(e.target.value)}
                                        />
                                        <input
                                            type="number"
                                            placeholder={t('toVerse')}
                                            className="select-radio-style text-sm py-2 px-3 w-full"
                                            value={endVerse}
                                            onChange={(e) => handleEndVerseChange(e.target.value)}
                                        />


                                        <select
                                            className={`select-radio-style text-sm py-2 px-3 w-full ${isPrimaryFailed && fontSource === 'fallback' ? 'border-amber-500 bg-amber-500/10' : ''}`}
                                            value={fontSource}
                                            onChange={async (e) => {
                                                const newSource = e.target.value as 'primary' | 'fallback';
                                                const fontName = newSource === 'primary' ? 'UthmanicHafs_Primary' : 'UthmanicHafs_Fallback';
                                                
                                                if ('fonts' in document) {
                                                    // Check if font is already loaded and ready
                                                    const isLoaded = document.fonts.check(`1em ${fontName}`);
                                                    
                                                    if (isLoaded) {
                                                        setFontSource(newSource);
                                                        return;
                                                    }

                                                    // Only show skeleton if not loaded
                                                    setIsFontSwitching(true);
                                                    setFontSource(newSource);
                                                    
                                                    try {
                                                        await document.fonts.load(`1em ${fontName}`);
                                                        await document.fonts.ready;
                                                    } catch (err) {
                                                        console.error('Error loading font:', err);
                                                    } finally {
                                                        setIsFontSwitching(false);
                                                    }
                                                } else {
                                                    setFontSource(newSource);
                                                }
                                            }}
                                        >
                                            <option value="primary" disabled={isPrimaryFailed}>
                                                {t('primaryFont')} {isPrimaryFailed ? t('fontFailed') : ''}
                                            </option>
                                            <option value="fallback">
                                                {t('fallbackFont')}
                                            </option>
                                        </select>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>
        </>
    );
};

export default EducationalRadio;
