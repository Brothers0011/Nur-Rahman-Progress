import React, { useState, useRef, useEffect } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useNavigate } from 'react-router-dom';
import {
    Radio as RadioIcon,
    Play,
    Pause,
    Volume2,
    VolumeX,
    SkipBack,
    SkipForward,
    Repeat,
    Shuffle,
    GraduationCap,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import SEO from '@/components/SEO';

// قائمة شاملة من القراء من mp3quran.net
const reciters = [
    { id: 'huri_zada', name: 'محمد حوري زاده', nameEn: 'Muhammad Huri Zada', customUrl: 'https://archive.org/download/Nur-Rahman-Quran-Audio-MHZ/xxx.mp3' },
    { id: 'akdr', name: 'إبراهيم الأخضر', nameEn: 'Ibrahim Al-Akhdar', folder: 'akdr', server: 6 },
    { id: 'jormy', name: 'إبراهيم الجرمي', nameEn: 'Ibrahim Al-Jormy', folder: 'jormy', server: 11 },
    { id: 'abkr', name: 'إدريس أبكر', nameEn: 'Idris Abkar', folder: 'abkr', server: 6 },
    { id: 'ahmad_huth', name: 'أحمد الحذيفي', nameEn: 'Ahmad Al-Hudify', folder: 'ahmad_huth', server: 8 },
    { id: 'ajm', name: 'أحمد بن علي العجمي', nameEn: 'Ahmad Bin Ali Al-Ajmi', folder: 'ajm', server: 10 },
    { id: 'akrm', name: 'أكرم العلاقمي', nameEn: 'Akram Alaqmi', folder: 'akrm', server: 9 },
    { id: 'twfeeq', name: 'توفيق الصايغ', nameEn: 'Tawfiq Al-Sayegh', folder: 'twfeeq', server: 6 },
    { id: 'jamal', name: 'جمال شاكر عبدالله', nameEn: 'Jamal Shaker Abdullah', folder: 'jamal', server: 6 },
    { id: 'jaman', name: 'جمعان العصيمي', nameEn: 'Jaman Al-Osaimi', folder: 'jaman', server: 6 },
    { id: 'hatem', name: 'حاتم فريد الواعر', nameEn: 'Hatem Farid Al-Waer', folder: 'hatem', server: 11 },
    { id: 'mohna', name: 'خالد المهنا', nameEn: 'Khaled Al-Mohanna', folder: 'mohna', server: 11 },
    { id: 'alzain', name: 'الزين محمد أحمد', nameEn: 'Al-Zain Mohammed Ahmed', folder: 'alzain', server: 9 },
    { id: 'salamah', name: 'ياسر سلامة', nameEn: 'Yasser Salamah', folder: 'salamah', server: 12 },
    { id: 'a_klb', name: 'عادل الكلباني', nameEn: 'Adel Al-Kalbani', folder: 'a_klb', server: 8 },
    { id: 'basit', name: 'عبد الباسط عبد الصمد', nameEn: 'Abdul Basit', folder: 'basit', server: 7 },
    { id: 'a_binaoun', name: 'عبدالإله بن عون', nameEn: 'Abdullah Bin Aoun', folder: 'a_binaoun', server: 16 },
    { id: 'a_jbr', name: 'علي جابر', nameEn: 'Ali Jaber', folder: 'a_jbr', server: 11 },
    { id: 'maher', name: 'ماهر المعيقلي', nameEn: 'Maher Al Muaiqly', folder: 'maher', server: 12 },
    { id: 'shaksh', name: 'ماهر شخاشيرو', nameEn: 'Maher Shakhashiro', folder: 'shaksh', server: 10 },
    { id: 'zaml', name: 'ماجد الزامل', nameEn: 'Majed Al-Zamil', folder: 'zaml', server: 9 },
    { id: 'ayyub', name: 'محمد أيوب', nameEn: 'Mohammed Ayyub', folder: 'ayyub', server: 8 },
    { id: 'tblawi', name: 'محمد الطبلاوي', nameEn: 'Mohammed Al-Tablawi', folder: 'tblawi', server: 12 },
    { id: 'jbrl', name: 'محمد جبريل', nameEn: 'Mohammed Jibril', folder: 'jbrl', server: 8 },
    { id: 'lhdan', name: 'محمد اللحيدان', nameEn: 'Mohammed Alluhaidan', folder: 'lhdan', server: 8 },
    { id: 'mhsny', name: 'محمد المحيسني', nameEn: 'Mohammed Al-Mohisny', folder: 'mhsny', server: 11 },
    { id: 'minsh', name: 'محمد صديق المنشاوي', nameEn: 'Mohamed Siddiq Al-Minshawi', folder: 'minsh', server: 10 },
    { id: 'shah', name: 'محمد صالح عالم شاه', nameEn: 'Mohammed Saleh Alem Shah', folder: 'shah', server: 12 },
    { id: 'm_krm', name: 'محمد عبدالكريم', nameEn: 'Mohammed Abdulkarim', folder: 'm_krm', server: 12 },
    { id: 'bna', name: 'محمود علي البنا', nameEn: 'Mahmoud Ali Al-Banna', folder: 'bna', server: 8 },
    { id: 'husr', name: 'محمود خليل الحصري', nameEn: 'Mahmoud Khalil Al-Hussary', folder: 'husr', server: 13 },
    { id: 'mrifai', name: 'محمود الرفاعي', nameEn: 'Mahmoud Al-Rifai', folder: 'mrifai', server: 11 },
    { id: 'mustafa', name: 'مصطفى إسماعيل', nameEn: 'Mustafa Ismail', folder: 'mustafa', server: 8 },
    { id: 'lahoni', name: 'مصطفى اللاهوني', nameEn: 'Mustafa Al-Lahoni', folder: 'lahoni', server: 6 },
    { id: 'ra3ad', name: 'مصطفى رعد العزاوي', nameEn: 'Mustafa Raad Al-Azawi', folder: 'ra3ad', server: 8 },
    { id: 'bilal', name: 'موسى بلال', nameEn: 'Musa Bilal', folder: 'bilal', server: 11 },
    { id: 'qtm', name: 'ناصر القطامي', nameEn: 'Nasser Al-Qatami', folder: 'qtm', server: 6 },
    { id: 'shatri', name: 'أبوبكر الشاطري', nameEn: 'Abu Bakr Al-Shatri', folder: 'shatri', server: 11 },
    { id: 'shur', name: 'سعود الشريم', nameEn: 'Saud Al-Shuraim', folder: 'shur', server: 7 },
];

// قائمة محطات الإذاعة المباشرة
const radioStations =
    [
        { id: 'GeneralQuranRadio', name: 'إذاعة القرآن الكريم العامة', nameEn: 'Holy Quran General Radio', url: 'https://qurango.net/radio/mix' },
        { id: 'SurahAlBaqarahRadio', name: 'إذاعة سورة البقرة', nameEn: 'Surah Al-Baqarah Radio', url: 'https://qurango.net/radio/albaqarah' },
        { id: 'SheikhAlAjmyRadio', name: 'إذاعة الشيخ أحمد العجمي', nameEn: 'Sheikh Ahmad Al-Ajmy Radio', url: 'https://qurango.net/radio/ahmad_alajmy' },
        { id: 'MorningAthkarRadio', name: 'إذاعة أذكار الصباح', nameEn: 'Morning Athkar Radio', url: 'https://qurango.net/radio/athkar_sabah' },
        { id: 'ProphetBiographyRadio', name: 'إذاعة السيرة النبوية', nameEn: 'Prophet Biography Radio', url: 'https://qurango.net/radio/fi_zilal_alsiyra' },
        { id: 'SahabaStoriesRadio', name: 'إذاعة صور من حياة الصحابة', nameEn: 'Sahaba Stories Radio', url: 'https://qurango.net/radio/sahabah' },
    ];
// قائمة السور الكاملة
const surahs = [
    { id: '001', name: 'الفاتحة', nameEn: 'Al-Fatiha' },
    { id: '002', name: 'البقرة', nameEn: 'Al-Baqarah' },
    { id: '003', name: 'آل عمران', nameEn: 'Aal-e-Imran' },
    { id: '004', name: 'النساء', nameEn: 'An-Nisa' },
    { id: '005', name: 'المائدة', nameEn: 'Al-Maidah' },
    { id: '006', name: 'الأنعام', nameEn: 'Al-Anam' },
    { id: '007', name: 'الأعراف', nameEn: 'Al-Araf' },
    { id: '008', name: 'الأنفال', nameEn: 'Al-Anfal' },
    { id: '009', name: 'التوبة', nameEn: 'At-Tawbah' },
    { id: '010', name: 'يونس', nameEn: 'Yunus' },
    { id: '011', name: 'هود', nameEn: 'Hud' },
    { id: '012', name: 'يوسف', nameEn: 'Yusuf' },
    { id: '013', name: 'الرعد', nameEn: 'Ar-Rad' },
    { id: '014', name: 'إبراهيم', nameEn: 'Ibrahim' },
    { id: '015', name: 'الحجر', nameEn: 'Al-Hijr' },
    { id: '016', name: 'النحل', nameEn: 'An-Nahl' },
    { id: '017', name: 'الإسراء', nameEn: 'Al-Isra' },
    { id: '018', name: 'الكهف', nameEn: 'Al-Kahf' },
    { id: '019', name: 'مريم', nameEn: 'Maryam' },
    { id: '020', name: 'طه', nameEn: 'Ta-Ha' },
    { id: '021', name: 'الأنبياء', nameEn: 'Al-Anbiya' },
    { id: '022', name: 'الحج', nameEn: 'Al-Hajj' },
    { id: '023', name: 'المؤمنون', nameEn: 'Al-Muminun' },
    { id: '024', name: 'النور', nameEn: 'An-Nur' },
    { id: '025', name: 'الفرقان', nameEn: 'Al-Furqan' },
    { id: '026', name: 'الشعراء', nameEn: 'Ash-Shuara' },
    { id: '027', name: 'النمل', nameEn: 'An-Naml' },
    { id: '028', name: 'القصص', nameEn: 'Al-Qasas' },
    { id: '029', name: 'العنكبوت', nameEn: 'Al-Ankabut' },
    { id: '030', name: 'الروم', nameEn: 'Ar-Rum' },
    { id: '031', name: 'لقمان', nameEn: 'Luqman' },
    { id: '032', name: 'السجدة', nameEn: 'As-Sajdah' },
    { id: '033', name: 'الأحزاب', nameEn: 'Al-Ahzab' },
    { id: '034', name: 'سبأ', nameEn: 'Saba' },
    { id: '035', name: 'فاطر', nameEn: 'Fatir' },
    { id: '036', name: 'يس', nameEn: 'Ya-Sin' },
    { id: '037', name: 'الصافات', nameEn: 'As-Saffat' },
    { id: '038', name: 'ص', nameEn: 'Sad' },
    { id: '039', name: 'الزمر', nameEn: 'Az-Zumar' },
    { id: '040', name: 'غافر', nameEn: 'Ghafir' },
    { id: '041', name: 'فصلت', nameEn: 'Fussilat' },
    { id: '042', name: 'الشورى', nameEn: 'Ash-Shuraa' },
    { id: '043', name: 'الزخرف', nameEn: 'Az-Zukhruf' },
    { id: '044', name: 'الدخان', nameEn: 'Ad-Dukhan' },
    { id: '045', name: 'الجاثية', nameEn: 'Al-Jathiya' },
    { id: '046', name: 'الأحقاف', nameEn: 'Al-Ahqaf' },
    { id: '047', name: 'محمد', nameEn: 'Muhammad' },
    { id: '048', name: 'الفتح', nameEn: 'Al-Fath' },
    { id: '049', name: 'الحجرات', nameEn: 'Al-Hujurat' },
    { id: '050', name: 'ق', nameEn: 'Qaf' },
    { id: '051', name: 'الذاريات', nameEn: 'Adh-Dhariyat' },
    { id: '052', name: 'الطور', nameEn: 'At-Tur' },
    { id: '053', name: 'النجم', nameEn: 'An-Najm' },
    { id: '054', name: 'القمر', nameEn: 'Al-Qamar' },
    { id: '055', name: 'الرحمن', nameEn: 'Ar-Rahman' },
    { id: '056', name: 'الواقعة', nameEn: 'Al-Waqiah' },
    { id: '057', name: 'الحديد', nameEn: 'Al-Hadid' },
    { id: '058', name: 'المجادلة', nameEn: 'Al-Mujadila' },
    { id: '059', name: 'الحشر', nameEn: 'Al-Hashr' },
    { id: '060', name: 'الممتحنة', nameEn: 'Al-Mumtahanah' },
    { id: '061', name: 'الصف', nameEn: 'As-Saff' },
    { id: '062', name: 'الجمعة', nameEn: 'Al-Jumuah' },
    { id: '063', name: 'المنافقون', nameEn: 'Al-Munafiqun' },
    { id: '064', name: 'التغابن', nameEn: 'At-Taghabun' },
    { id: '065', name: 'الطلاق', nameEn: 'At-Talaq' },
    { id: '066', name: 'التحريم', nameEn: 'At-Tahrim' },
    { id: '067', name: 'الملك', nameEn: 'Al-Mulk' },
    { id: '068', name: 'القلم', nameEn: 'Al-Qalam' },
    { id: '069', name: 'الحاقة', nameEn: 'Al-Haqqah' },
    { id: '070', name: 'المعارج', nameEn: 'Al-Maarij' },
    { id: '071', name: 'نوح', nameEn: 'Nuh' },
    { id: '072', name: 'الجن', nameEn: 'Al-Jinn' },
    { id: '073', name: 'المزمل', nameEn: 'Al-Muzzammil' },
    { id: '074', name: 'المدثر', nameEn: 'Al-Muddaththir' },
    { id: '075', name: 'القيامة', nameEn: 'Al-Qiyamah' },
    { id: '076', name: 'الإنسان', nameEn: 'Al-Insan' },
    { id: '077', name: 'المرسلات', nameEn: 'Al-Mursalat' },
    { id: '078', name: 'النبأ', nameEn: 'An-Naba' },
    { id: '079', name: 'النازعات', nameEn: 'An-Naziat' },
    { id: '080', name: 'عبس', nameEn: 'Abasa' },
    { id: '081', name: 'التكوير', nameEn: 'At-Takwir' },
    { id: '082', name: 'الانفطار', nameEn: 'Al-Infitar' },
    { id: '083', name: 'المطففين', nameEn: 'Al-Mutaffifin' },
    { id: '084', name: 'الانشقاق', nameEn: 'Al-Inshiqaq' },
    { id: '085', name: 'البروج', nameEn: 'Al-Buruj' },
    { id: '086', name: 'الطارق', nameEn: 'At-Tariq' },
    { id: '087', name: 'الأعلى', nameEn: 'Al-Ala' },
    { id: '088', name: 'الغاشية', nameEn: 'Al-Ghashiyah' },
    { id: '089', name: 'الفجر', nameEn: 'Al-Fajr' },
    { id: '090', name: 'البلد', nameEn: 'Al-Balad' },
    { id: '091', name: 'الشمس', nameEn: 'Ash-Shams' },
    { id: '092', name: 'الليل', nameEn: 'Al-Layl' },
    { id: '093', name: 'الضحى', nameEn: 'Ad-Duhaa' },
    { id: '094', name: 'الشرح', nameEn: 'Ash-Sharh' },
    { id: '095', name: 'التين', nameEn: 'At-Tin' },
    { id: '096', name: 'العلق', nameEn: 'Al-Alaq' },
    { id: '097', name: 'القدر', nameEn: 'Al-Qadr' },
    { id: '098', name: 'البينة', nameEn: 'Al-Bayyinah' },
    { id: '099', name: 'الزلزلة', nameEn: 'Az-Zalzalah' },
    { id: '100', name: 'العاديات', nameEn: 'Al-Adiyat' },
    { id: '101', name: 'القارعة', nameEn: 'Al-Qariah' },
    { id: '102', name: 'التكاثر', nameEn: 'At-Takathur' },
    { id: '103', name: 'العصر', nameEn: 'Al-Asr' },
    { id: '104', name: 'الهمزة', nameEn: 'Al-Humazah' },
    { id: '105', name: 'الفيل', nameEn: 'Al-Fil' },
    { id: '106', name: 'قريش', nameEn: 'Quraysh' },
    { id: '107', name: 'الماعون', nameEn: 'Al-Maun' },
    { id: '108', name: 'الكوثر', nameEn: 'Al-Kawthar' },
    { id: '109', name: 'الكافرون', nameEn: 'Al-Kafirun' },
    { id: '110', name: 'النصر', nameEn: 'An-Nasr' },
    { id: '111', name: 'المسد', nameEn: 'Al-Masad' },
    { id: '112', name: 'الإخلاص', nameEn: 'Al-Ikhlas' },
    { id: '113', name: 'الفلق', nameEn: 'Al-Falaq' },
    { id: '114', name: 'الناس', nameEn: 'An-Nas' }
];

import { useGlobalAudio, AudioTrack } from '@/context/GlobalAudioContext';

const Radio = () => {
    const { t, language } = useLanguage();
    const navigate = useNavigate();
    const [selectedReciter, setSelectedReciter] = useState('');
    const [selectedSurah, setSelectedSurah] = useState('');
    const [selectedRadio, setSelectedRadio] = useState('');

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
        playTrack,
        togglePlayPause,
        seek,
        changeVolume,
        toggleMute,
        toggleRepeat,
        toggleShuffle,
        setPlayNextHandler,
        setPlayPrevHandler,
    } = useGlobalAudio();

    // Handle mode switching
    const handleRadioChange = (radioId: string) => {
        setSelectedRadio(radioId);
        if (radioId) {
            setSelectedReciter('');
            setSelectedSurah('');
            const station = radioStations.find(s => s.id === radioId);
            if (station) {
                const track: AudioTrack = {
                    id: station.id,
                    title: language === 'Ar' ? station.name : station.nameEn,
                    subtitle: language === 'Ar' ? 'بث مباشر' : 'Live Stream',
                    src: station.url,
                    type: 'radio',
                    isLive: true,
                    radioId: station.id,
                };
                playTrack(track);
            }
        }
    };

    const handleReciterChange = (reciterId: string) => {
        setSelectedReciter(reciterId);
        if (reciterId) {
            setSelectedRadio('');
            if (selectedSurah) {
                const url = getAudioUrl(reciterId, selectedSurah);
                const reciter = reciters.find(r => r.id === reciterId);
                const surah = surahs.find(s => s.id === selectedSurah);
                if (url && reciter && surah) {
                    const track: AudioTrack = {
                        id: `${reciterId}-${selectedSurah}`,
                        title: language === 'Ar' ? surah.name : surah.nameEn,
                        subtitle: language === 'Ar' ? reciter.name : reciter.nameEn,
                        src: url,
                        type: 'radio',
                        reciterId,
                        surahId: selectedSurah,
                    };
                    playTrack(track);
                }
            }
        }
    };

    const handleSurahChange = (surahId: string) => {
        setSelectedSurah(surahId);
        if (surahId) {
            setSelectedRadio('');
            if (selectedReciter) {
                const url = getAudioUrl(selectedReciter, surahId);
                const reciter = reciters.find(r => r.id === selectedReciter);
                const surah = surahs.find(s => s.id === surahId);
                if (url && reciter && surah) {
                    const track: AudioTrack = {
                        id: `${selectedReciter}-${surahId}`,
                        title: language === 'Ar' ? surah.name : surah.nameEn,
                        subtitle: language === 'Ar' ? reciter.name : reciter.nameEn,
                        src: url,
                        type: 'radio',
                        reciterId: selectedReciter,
                        surahId,
                    };
                    playTrack(track);
                }
            }
        }
    };

    // Auto-sync local selection with activeTrack from GlobalAudioContext (e.g. after page refresh or navigation)
    useEffect(() => {
        if (activeTrack && activeTrack.type === 'radio') {
            if (activeTrack.radioId) {
                setSelectedRadio(activeTrack.radioId);
                setSelectedReciter('');
                setSelectedSurah('');
            } else if (activeTrack.reciterId && activeTrack.surahId) {
                setSelectedReciter(activeTrack.reciterId);
                setSelectedSurah(activeTrack.surahId);
                setSelectedRadio('');
            }
        }
    }, [activeTrack]);

    const getSurahName = (surah: any) => {
        return language === 'Ar' ? surah.name : surah.nameEn;
    };

    const getReciterName = (reciter: any) => {
        return language === 'Ar' ? reciter.name : reciter.nameEn;
    };

    const getAudioUrl = (reciterId: string, surahId: string) => {
        const reciter = reciters.find(r => r.id === reciterId);
        if (!reciter) return null;
        if ('customUrl' in reciter && reciter.customUrl) {
            return reciter.customUrl.replace('xxx', surahId);
        }
        return `https://server${reciter.server}.mp3quran.net/${reciter.folder}/${surahId}.mp3`;
    };

    const getRadioStationName = (station: any) => {
        return language === 'Ar' ? station.name : station.nameEn;
    };

    const handlePlayPause = () => {
        if (!activeTrack) {
            // If the user closed the bar (activeTrack is null), resume playing the currently selected radio or reciter/surah
            if (selectedRadio) {
                const station = radioStations.find(s => s.id === selectedRadio);
                if (station) {
                    const track: AudioTrack = {
                        id: station.id,
                        title: language === 'Ar' ? station.name : station.nameEn,
                        subtitle: language === 'Ar' ? 'بث مباشر' : 'Live Stream',
                        src: station.url,
                        type: 'radio',
                        isLive: true,
                        radioId: station.id,
                    };
                    playTrack(track);
                    return;
                }
            } else if (selectedReciter && selectedSurah) {
                const url = getAudioUrl(selectedReciter, selectedSurah);
                const reciter = reciters.find(r => r.id === selectedReciter);
                const surah = surahs.find(s => s.id === selectedSurah);
                if (url && reciter && surah) {
                    const track: AudioTrack = {
                        id: `${selectedReciter}-${selectedSurah}`,
                        title: language === 'Ar' ? surah.name : surah.nameEn,
                        subtitle: language === 'Ar' ? reciter.name : reciter.nameEn,
                        src: url,
                        type: 'radio',
                        reciterId: selectedReciter,
                        surahId: selectedSurah,
                    };
                    playTrack(track);
                    return;
                }
            }
        }
        togglePlayPause();
    };

    const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = parseFloat(e.target.value);
        if (!activeTrack?.isLive) {
            seek(value);
        }
    };

    const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = parseFloat(e.target.value);
        changeVolume(value);
    };

    const handlePrevious = () => {
        if (!selectedSurah || selectedRadio) return;
        const currentIndex = surahs.findIndex(s => s.id === selectedSurah);
        if (currentIndex > 0) {
            handleSurahChange(surahs[currentIndex - 1].id);
        }
    };

    const handleNext = () => {
        if (!selectedSurah || selectedRadio) return;
        const currentIndex = surahs.findIndex(s => s.id === selectedSurah);
        if (currentIndex < surahs.length - 1) {
            handleSurahChange(surahs[currentIndex + 1].id);
        }
    };

    const handleAutoNext = () => {
        if (!selectedSurah || selectedRadio) return; // تعطيل للبث المباشر

        if (isShuffle) {
            let randomIndex = Math.floor(Math.random() * surahs.length);
            while (randomIndex === surahs.findIndex(s => s.id === selectedSurah) && surahs.length > 1) {
                randomIndex = Math.floor(Math.random() * surahs.length);
            }
            handleSurahChange(surahs[randomIndex].id);
        } else {
            handleNext();
        }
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

    const radioSchema = [
        {
            "@context": "https://schema.org",
            "@type": "BroadcastService",
            "name": t('radioPlayer'),
            "description": t('radioDescription'),
            "broadcaster": {
                "@type": "EducationalOrganization",
                "name": t('companyName')
            },
            "liveStreamLanguage": "Arabic"
        },
        {
            "@context": "https://schema.org",
            "@type": "RadioSeries",
            "name": language === 'Ar' ? 'تلاوات القرآن الكريم' : 'Quran Recitations',
            "description": t('radioDescription'),
            "author": {
                "@type": "Organization",
                "name": t('companyName')
            }
        }
    ];

    const currentRadioId = selectedRadio || (activeTrack?.type === 'radio' ? activeTrack.radioId : '');
    const currentReciterId = selectedReciter || (activeTrack?.type === 'radio' ? activeTrack.reciterId : '');
    const currentSurahId = selectedSurah || (activeTrack?.type === 'radio' ? activeTrack.surahId : '');

    return (
        <div className="min-h-screen hero-gradient flex flex-col">
            <SEO
                title={language === 'Ar' ? 'إذاعة القرآن الكريم' : 'Holy Quran Radio'}
                description={t('radioMetaDesc')}
                additionalSchema={radioSchema}
            />
            <Navbar />
            <main className="flex-1 pt-24 pb-12">
                <div className="container mx-auto px-4 max-w-5xl">
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        className="text-center mb-12"
                    >
                        <div className="inline-block p-4 bg-primary/10 rounded-full mb-4">
                            <RadioIcon className="w-16 h-16 text-primary animate-pulse" />
                        </div>
                        <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-3 bg-gradient-to-r from-primary via-primary/80 to-primary bg-clip-text text-transparent py-4 leading-relaxed">
                            {t('radioPlayer') || 'إذاعة القرآن الكريم'}
                        </h1>
                        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                            {t('radioDescription') || 'استمع إلى القرآن الكريم بأصوات أشهر القراء'}
                        </p>
                    </motion.div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.5 }}
                            className="lg:col-span-2"
                        >
                            <Card className="bg-gradient-to-br from-card/95 via-card/90 to-card/95 backdrop-blur-xl border-border/50 shadow-2xl overflow-hidden">
                                <CardContent className="p-8">
                                    <div className="mb-8 min-h-[200px] flex items-center justify-center">
                                        <AnimatePresence mode="wait">
                                            {currentRadioId ? (
                                                <motion.div
                                                    key={`radio-${currentRadioId}`}
                                                    initial={{ opacity: 0, y: 20 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -20 }}
                                                    transition={{ duration: 0.3 }}
                                                    className="w-full"
                                                >
                                                    <div className="relative p-8 rounded-2xl bg-gradient-to-br from-green-500/20 via-green-500/10 to-transparent border border-green-500/20 overflow-hidden">
                                                        <div className="absolute inset-0 bg-gradient-to-r from-green-500/5 via-transparent to-green-500/5 animate-pulse"></div>

                                                        <div className="relative z-10">
                                                            <div className="flex items-center justify-center mb-4">
                                                                <div className={`w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center ${isPlaying ? 'animate-pulse' : ''}`}>
                                                                    <RadioIcon className="w-10 h-10 text-green-500" />
                                                                </div>
                                                            </div>
                                                            <h3 className="text-2xl font-bold text-center text-foreground mb-2">
                                                                {getRadioStationName(radioStations.find(s => s.id === currentRadioId))}
                                                            </h3>
                                                            <p className="text-center text-muted-foreground">
                                                                {t('liveBroadcastQuran')}
                                                                {!isPlaying && (
                                                                    <span className="block text-sm text-yellow-500 mt-1">
                                                                        {t('pausedPressPlay')}
                                                                    </span>
                                                                )}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            ) : currentReciterId && currentSurahId ? (
                                                <motion.div
                                                    key={`${currentReciterId}-${currentSurahId}`}
                                                    initial={{ opacity: 0, y: 20 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -20 }}
                                                    transition={{ duration: 0.3 }}
                                                    className="w-full"
                                                >
                                                    <div className="relative p-8 rounded-2xl bg-gradient-to-br from-primary/20 via-primary/10 to-transparent border border-primary/20 overflow-hidden">
                                                        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-primary/5 animate-pulse"></div>

                                                        <div className="relative z-10">
                                                            <div className="flex items-center justify-center mb-4">
                                                                <div className={`w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center ${isPlaying ? 'animate-pulse' : ''}`}>
                                                                    <RadioIcon className="w-10 h-10 text-primary" />
                                                                </div>
                                                            </div>
                                                            <h3 className="text-2xl font-bold text-center text-foreground mb-2">
                                                                {getSurahName(surahs.find(s => s.id === currentSurahId))}
                                                            </h3>
                                                            <p className="text-center text-muted-foreground">
                                                                {getReciterName(reciters.find(r => r.id === currentReciterId))}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            ) : (
                                                <motion.div
                                                    key="empty"
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    exit={{ opacity: 0 }}
                                                    className="text-center"
                                                >
                                                    <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
                                                        <RadioIcon className="w-10 h-10 text-muted-foreground" />
                                                    </div>
                                                    <p className="text-muted-foreground">
                                                        {t('selectReciterAndSurah')}
                                                    </p>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>

                                    <div className="mb-6">
                                        <div className="relative h-2 bg-muted rounded-full overflow-visible">
                                            <motion.div
                                                className="absolute inset-y-0 bg-gradient-to-r from-primary via-primary/80 to-primary rounded-full pointer-events-none"
                                                style={{
                                                    width: `${progress}%`,
                                                    left: language === 'Ar' ? 'auto' : 0,
                                                    right: language === 'Ar' ? 0 : 'auto',
                                                }}
                                                initial={{ width: 0 }}
                                                animate={{ width: `${progress}%` }}
                                                transition={{ duration: 0.1 }}
                                            />
                                            <input
                                                type="range"
                                                min="0"
                                                max={duration || 1}
                                                step="0.1"
                                                value={currentTime}
                                                onChange={handleSeek}
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                                disabled={!duration || isLoading || selectedRadio !== ''} style={{
                                                    margin: 0,
                                                    direction: language === 'Ar' ? 'rtl' : 'ltr'
                                                }}
                                            />
                                        </div>
                                        <div className={`flex ${language === 'Ar' ? 'flex-row-reverse' : 'flex-row'} justify-between text-sm text-muted-foreground mt-2`}>
                                            <span className="font-mono">
                                                {selectedRadio ? t('live') : formatTime(duration)}
                                            </span>
                                            <span className="font-mono">
                                                {selectedRadio ? '--:--' : formatTime(currentTime)}
                                            </span>
                                        </div>
                                    </div>

                                    <div className={`flex items-center justify-center gap-3 sm:gap-4 mb-6 ${language === 'Ar' ? 'flex-row' : 'flex-row'}`}>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={toggleRepeat}
                                            className={`rounded-full transition-all ${isRepeat ? 'text-primary bg-primary/10' : 'text-muted-foreground'} ${selectedRadio ? 'opacity-50 cursor-not-allowed' : ''}`}
                                            disabled={!!selectedRadio}
                                            title={selectedRadio ? (language === 'Ar' ? t('notAvailableInLive') || 'غير متاح في البث المباشر' : t('notAvailableInLive') || 'Not available in live broadcast') : ''}
                                        >
                                            <Repeat className="w-5 h-5" />
                                        </Button>

                                        {language === 'Ar' ? (
                                            <>
                                                {/* في اللغة العربية (من اليمين لليسار):
                                                    يمين التشغيل: زر "السابق" (تراجع للخلف)
                                                    وسط: زر التشغيل
                                                    يسار التشغيل: زر "التالي" (تقديم للأمام) */}
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={handlePrevious}
                                                    disabled={!selectedSurah || surahs.findIndex(s => s.id === selectedSurah) === 0 || !!selectedRadio || !!activeTrack?.isLive}
                                                    className={`rounded-full transition-all ${!!selectedRadio || !!activeTrack?.isLive || !selectedSurah
                                                        ? 'opacity-20 text-muted-foreground/30 cursor-not-allowed pointer-events-none'
                                                        : 'hover:bg-primary/10 hover:text-primary'
                                                        }`}
                                                    title={selectedRadio || activeTrack?.isLive ? 'غير متاح في البث المباشر' : (t('previous') || 'السابق')}
                                                >
                                                    <SkipBack className="w-6 h-6 scale-x-[-1]" />
                                                </Button>

                                                <Button
                                                    onClick={handlePlayPause}
                                                    disabled={(!selectedReciter || !selectedSurah) && !selectedRadio && !activeTrack || isLoading}
                                                    size="lg"
                                                    className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg hover:shadow-xl transition-all disabled:opacity-50"
                                                >
                                                    {isLoading ? (
                                                        <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                    ) : isPlaying ? (
                                                        <Pause className="w-7 h-7" />
                                                    ) : (
                                                        <Play className="w-7 h-7 ml-1" />
                                                    )}
                                                </Button>

                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={handleNext}
                                                    disabled={!selectedSurah || surahs.findIndex(s => s.id === selectedSurah) === surahs.length - 1 || !!selectedRadio || !!activeTrack?.isLive}
                                                    className={`rounded-full transition-all ${!!selectedRadio || !!activeTrack?.isLive || !selectedSurah
                                                        ? 'opacity-20 text-muted-foreground/30 cursor-not-allowed pointer-events-none'
                                                        : 'hover:bg-primary/10 hover:text-primary'
                                                        }`}
                                                    title={selectedRadio || activeTrack?.isLive ? 'غير متاح في البث المباشر' : (t('next') || 'التالي')}
                                                >
                                                    <SkipForward className="w-6 h-6 scale-x-[-1]" />
                                                </Button>
                                            </>
                                        ) : (
                                            <>
                                                {/* في اللغات الأجنبية (LTR): السابق على اليسار، التشغيل بالمفرد، التالي على اليمين */}
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={handlePrevious}
                                                    disabled={!selectedSurah || surahs.findIndex(s => s.id === selectedSurah) === 0 || !!selectedRadio || !!activeTrack?.isLive}
                                                    className={`rounded-full transition-all ${!!selectedRadio || !!activeTrack?.isLive || !selectedSurah
                                                        ? 'opacity-20 text-muted-foreground/30 cursor-not-allowed pointer-events-none'
                                                        : 'hover:bg-primary/10 hover:text-primary'
                                                        }`}
                                                    title={selectedRadio || activeTrack?.isLive ? 'Not available in Live' : (t('previous') || 'Previous')}
                                                >
                                                    <SkipBack className="w-6 h-6" />
                                                </Button>

                                                <Button
                                                    onClick={handlePlayPause}
                                                    disabled={(!selectedReciter || !selectedSurah) && !selectedRadio && !activeTrack || isLoading}
                                                    size="lg"
                                                    className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg hover:shadow-xl transition-all disabled:opacity-50"
                                                >
                                                    {isLoading ? (
                                                        <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                    ) : isPlaying ? (
                                                        <Pause className="w-7 h-7" />
                                                    ) : (
                                                        <Play className="w-7 h-7 ml-1" />
                                                    )}
                                                </Button>

                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={handleNext}
                                                    disabled={!selectedSurah || surahs.findIndex(s => s.id === selectedSurah) === surahs.length - 1 || !!selectedRadio || !!activeTrack?.isLive}
                                                    className={`rounded-full transition-all ${!!selectedRadio || !!activeTrack?.isLive || !selectedSurah
                                                        ? 'opacity-20 text-muted-foreground/30 cursor-not-allowed pointer-events-none'
                                                        : 'hover:bg-primary/10 hover:text-primary'
                                                        }`}
                                                    title={selectedRadio || activeTrack?.isLive ? 'Not available in Live' : (t('next') || 'Next')}
                                                >
                                                    <SkipForward className="w-6 h-6" />
                                                </Button>
                                            </>
                                        )}

                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={toggleShuffle}
                                            className={`rounded-full transition-all ${isShuffle ? 'text-primary bg-primary/10' : 'text-muted-foreground hover:text-primary hover:bg-primary/10'} ${selectedRadio ? 'opacity-50 cursor-not-allowed' : ''}`}
                                            disabled={!!selectedRadio}
                                            title={selectedRadio ? (language === 'Ar' ? t('notAvailableInLive') || 'غير متاح في البث المباشر' : t('notAvailableInLive') || 'Not available in live broadcast') : ''}
                                        >
                                            <Shuffle className="w-5 h-5" />
                                        </Button>
                                    </div>

                                    <div className="flex items-center gap-3 px-4">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={toggleMute}
                                            className="rounded-full hover:bg-primary/10 flex-shrink-0"
                                        >
                                            {isMuted || volume === 0 ? (
                                                <VolumeX className="w-5 h-5" />
                                            ) : (
                                                <Volume2 className="w-5 h-5" />
                                            )}
                                        </Button>
                                        <div className="flex-1 relative h-2 bg-muted rounded-full overflow-visible">
                                            <div
                                                className="absolute inset-y-0 bg-primary rounded-full pointer-events-none"
                                                style={{
                                                    width: `${isMuted ? 0 : volume * 100}%`,
                                                    left: language === 'Ar' ? 'auto' : 0,
                                                    right: language === 'Ar' ? 0 : 'auto',
                                                }}
                                            />
                                            <input
                                                type="range"
                                                min="0"
                                                max="1"
                                                step="0.01"
                                                value={volume}
                                                onChange={handleVolumeChange}
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                                style={{
                                                    margin: 0,
                                                    direction: language === 'Ar' ? 'rtl' : 'ltr'
                                                }}
                                            />
                                        </div>
                                        <span className="text-xs text-muted-foreground w-10 text-right font-mono flex-shrink-0">
                                            {Math.round((isMuted ? 0 : volume) * 100)}%
                                        </span>
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.5, delay: 0.2 }}
                            className="space-y-4"
                        >
                            <Card className="bg-card/90 backdrop-blur-sm border-border/50 hover:border-primary/30 transition-all">
                                <CardContent className="p-6">
                                    <label className="block text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-green-500"></div>
                                        {t('selectLiveRadio')}
                                    </label>
                                    <select
                                        className="w-full bg-white/5 text-foreground p-3 rounded-xl border border-white/10 focus:border-green-500 focus:ring-2 focus:ring-green-500/20 focus:outline-none transition-all"
                                        value={currentRadioId}
                                        onChange={(e) => handleRadioChange(e.target.value)}
                                    >
                                        <option value="" className="bg-zinc-900 text-white">{t('selectLiveRadioPlaceholder')}</option>
                                        {radioStations.map((station) => (
                                            <option key={station.id} value={station.id} className="bg-zinc-900 text-white">
                                                {getRadioStationName(station)}
                                            </option>
                                        ))}
                                    </select>
                                    {currentRadioId && (
                                        <div className="mt-3 p-2 bg-green-500/10 rounded-lg">
                                            <p className="text-xs text-green-600 dark:text-green-400">
                                                {t('liveRadioHint')}
                                            </p>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            <Card className="bg-card/90 backdrop-blur-sm border-border/50 hover:border-primary/30 transition-all">
                                <CardContent className="p-6">
                                    <label className="block text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-primary"></div>
                                        {t('selectReciter') || 'اختر القارئ'}
                                    </label>
                                    <select
                                        className="w-full bg-white/5 text-foreground p-3 rounded-xl border border-white/10 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                        value={currentReciterId}
                                        onChange={(e) => handleReciterChange(e.target.value)}
                                    >
                                        <option value="" className="bg-zinc-900 text-white">{t('selectReciterPlaceholder') || '-- اختر قارئًا --'}</option>
                                        {reciters.map((reciter) => (
                                            <option key={reciter.id} value={reciter.id} className="bg-zinc-900 text-white">
                                                {getReciterName(reciter)}
                                            </option>
                                        ))}
                                    </select>
                                </CardContent>
                            </Card>

                            <Card className="bg-card/90 backdrop-blur-sm border-border/50 hover:border-primary/30 transition-all">
                                <CardContent className="p-6">
                                    <label className="block text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-primary"></div>
                                        {t('selectSurah') || 'اختر السورة'}
                                    </label>
                                    <select
                                        className="w-full bg-white/5 text-foreground p-3 rounded-xl border border-white/10 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all max-h-60 disabled:opacity-50 disabled:cursor-not-allowed"
                                        value={currentSurahId}
                                        onChange={(e) => handleSurahChange(e.target.value)}
                                    >
                                        <option value="" className="bg-zinc-900 text-white">{t('selectSurahPlaceholder') || '-- اختر سورة --'}</option>
                                        {surahs.map((surah) => (
                                            <option key={surah.id} value={surah.id} className="bg-zinc-900 text-white">
                                                {surah.id}. {getSurahName(surah)}
                                            </option>
                                        ))}
                                    </select>
                                </CardContent>
                            </Card>

                            <Card className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent backdrop-blur-sm border-primary/30 hover:border-primary/50 transition-all shadow-lg hover:shadow-xl">
                                <CardContent className="p-6">
                                    <div className="flex items-center gap-3 mb-3">
                                        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                                            <GraduationCap className="w-5 h-5 text-primary" />
                                        </div>
                                        <div>
                                            <h3 className="font-semibold text-foreground">
                                                {t('educationalRadio')}
                                            </h3>
                                            <p className="text-xs text-muted-foreground">
                                                {t('listenSpecificVerses')}
                                            </p>
                                        </div>
                                    </div>
                                    <Button
                                        onClick={() => navigate('/educational-radio')}
                                        className="w-full bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white font-semibold py-2 rounded-lg transition-all shadow-md hover:shadow-lg"
                                    >
                                        {language === 'Ar' ? 'انتقل للإذاعة التعليمية' : 'Go to Educational Radio'}
                                    </Button>
                                </CardContent>
                            </Card>
                        </motion.div>
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
};

export default Radio;
