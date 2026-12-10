/**
 * بيانات المصحف: السور، وعدد آياتها، وحدود الأجزاء (مصحف المدينة).
 * هذا هو المصدر الوحيد لقائمة السور في الموقع. وحدة نقية بلا React ولا Supabase.
 */

export interface Surah {
  number: number;
  /** الاسم كما يظهر للمستخدم ويُحفظ في قاعدة البيانات، مثل "الفاتحة" */
  name: string;
  englishName: string;
  ayahs: number;
}

export const SURAH_NAMES: readonly string[] = [
  'الفاتحة', 'البقرة', 'آل عمران', 'النساء', 'المائدة', 'الأنعام', 'الأعراف', 'الأنفال', 'التوبة', 'يونس',
  'هود', 'يوسف', 'الرعد', 'إبراهيم', 'الحجر', 'النحل', 'الإسراء', 'الكهف', 'مريم', 'طه',
  'الأنبياء', 'الحج', 'المؤمنون', 'النور', 'الفرقان', 'الشعراء', 'النمل', 'القصص', 'العنكبوت', 'الروم',
  'لقمان', 'السجدة', 'الأحزاب', 'سبأ', 'فاطر', 'يس', 'الصافات', 'ص', 'الزمر', 'غافر',
  'فصلت', 'الشورى', 'الزخرف', 'الدخان', 'الجاثية', 'الأحقاف', 'محمد', 'الفتح', 'الحجرات', 'ق',
  'الذاريات', 'الطور', 'النجم', 'القمر', 'الرحمن', 'الواقعة', 'الحديد', 'المجادلة', 'الحشر', 'الممتحنة',
  'الصف', 'الجمعة', 'المنافقون', 'التغابن', 'الطلاق', 'التحريم', 'الملك', 'القلم', 'الحاقة', 'المعارج',
  'نوح', 'الجن', 'المزمل', 'المدثر', 'القيامة', 'الإنسان', 'المرسلات', 'النبأ', 'النازعات', 'عبس',
  'التكوير', 'الانفطار', 'المطففين', 'الانشقاق', 'البروج', 'الطارق', 'الأعلى', 'الغاشية', 'الفجر', 'البلد',
  'الشمس', 'الليل', 'الضحى', 'الشرح', 'التين', 'العلق', 'القدر', 'البينة', 'الزلزلة', 'العاديات',
  'القارعة', 'التكاثر', 'العصر', 'الهمزة', 'الفيل', 'قريش', 'الماعون', 'الكوثر', 'الكافرون', 'النصر',
  'المسد', 'الإخلاص', 'الفلق', 'الناس',
];

const AYAH_COUNTS: readonly number[] = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
  14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
  11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
];

const ENGLISH_NAMES: readonly string[] = [
  'Al-Faatiha', 'Al-Baqara', 'Aal-i-Imraan', 'An-Nisaa', 'Al-Maaida', "Al-An'aam", "Al-A'raaf", 'Al-Anfaal', 'At-Tawba', 'Yunus',
  'Hud', 'Yusuf', "Ar-Ra'd", 'Ibrahim', 'Al-Hijr', 'An-Nahl', 'Al-Israa', 'Al-Kahf', 'Maryam', 'Taa-Haa',
  'Al-Anbiyaa', 'Al-Hajj', 'Al-Muminoon', 'An-Noor', 'Al-Furqaan', "Ash-Shu'araa", 'An-Naml', 'Al-Qasas', 'Al-Ankaboot', 'Ar-Room',
  'Luqman', 'As-Sajda', 'Al-Ahzaab', 'Saba', 'Faatir', 'Yaseen', 'As-Saaffaat', 'Saad', 'Az-Zumar', 'Ghafir',
  'Fussilat', 'Ash-Shura', 'Az-Zukhruf', 'Ad-Dukhaan', 'Al-Jaathiya', 'Al-Ahqaf', 'Muhammad', 'Al-Fath', 'Al-Hujuraat', 'Qaaf',
  'Adh-Dhaariyat', 'At-Tur', 'An-Najm', 'Al-Qamar', 'Ar-Rahmaan', 'Al-Waaqia', 'Al-Hadid', 'Al-Mujaadila', 'Al-Hashr', 'Al-Mumtahana',
  'As-Saff', "Al-Jumu'a", 'Al-Munaafiqoon', 'At-Taghaabun', 'At-Talaaq', 'At-Tahrim', 'Al-Mulk', 'Al-Qalam', 'Al-Haaqqa', "Al-Ma'aarij",
  'Nooh', 'Al-Jinn', 'Al-Muzzammil', 'Al-Muddaththir', 'Al-Qiyaama', 'Al-Insaan', 'Al-Mursalaat', 'An-Naba', "An-Naazi'aat", 'Abasa',
  'At-Takwir', 'Al-Infitaar', 'Al-Mutaffifin', 'Al-Inshiqaaq', 'Al-Burooj', 'At-Taariq', "Al-A'laa", 'Al-Ghaashiya', 'Al-Fajr', 'Al-Balad',
  'Ash-Shams', 'Al-Lail', 'Ad-Dhuhaa', 'Ash-Sharh', 'At-Tin', 'Al-Alaq', 'Al-Qadr', 'Al-Bayyina', 'Az-Zalzala', 'Al-Aadiyaat',
  "Al-Qaari'a", 'At-Takaathur', 'Al-Asr', 'Al-Humaza', 'Al-Fil', 'Quraish', "Al-Maa'un", 'Al-Kawthar', 'Al-Kaafiroon', 'An-Nasr',
  'Al-Masad', 'Al-Ikhlaas', 'Al-Falaq', 'An-Naas',
];

export const SURAHS: readonly Surah[] = SURAH_NAMES.map((name, i) => ({
  number: i + 1,
  name,
  englishName: ENGLISH_NAMES[i],
  ayahs: AYAH_COUNTS[i],
}));

export const TOTAL_AYAHS = 6236;
export const TOTAL_PAGES = 604;
export const TOTAL_JUZ = 30;
/** صفحة بداية سورة البقرة في مصحف المدينة */
export const BAQARA_FIRST_PAGE = 2;

/** يحذف التشكيل وكلمة "سورة" ويوحّد الألف والتاء المربوطة، ليطابق "الفاتحة" مع "سُورَةُ ٱلْفَاتِحَةِ" */
export const normalizeSurahName = (name: string | null | undefined) =>
  (name || '')
    .replace(/\p{Mn}|ـ/gu, '')
    .replace(/ٱ|أ|إ|آ/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/^\s*سوره\s+/, '')
    .trim();

const NORMALIZED = SURAHS.map(s => ({ surah: s, key: normalizeSurahName(s.name) }));

/** السورة من اسمها (بتشكيل أو بدونه، مع كلمة "سورة" أو بدونها) أو من رقمها */
export const getSurah = (nameOrNumber: string | number | null | undefined): Surah | undefined => {
  if (typeof nameOrNumber === 'number') return SURAHS[nameOrNumber - 1];
  const key = normalizeSurahName(nameOrNumber);
  if (!key) return undefined;
  // المطابقة التامة أولاً، ثم الجزئية لأسماء مختصرة قديمة (لكن ليس لحرف واحد مثل "ق" أو "ص")
  const exact = NORMALIZED.find(n => n.key === key);
  if (exact) return exact.surah;
  if (key.length < 3) return undefined;
  return NORMALIZED.find(n => n.key.includes(key))?.surah;
};

/* ------------------------------------------------------------------ */
/*  الأجزاء                                                            */
/* ------------------------------------------------------------------ */

/** أول آية في كل جزء [السورة، الآية] (مصحف المدينة) */
const JUZ_STARTS: readonly [number, number][] = [
  [1, 1], [2, 142], [2, 253], [3, 93], [4, 24], [4, 148], [5, 82], [6, 111], [7, 88], [8, 41],
  [9, 93], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1], [25, 21], [27, 56],
  [29, 46], [33, 31], [36, 28], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1],
];

const AYAHS_BEFORE: number[] = AYAH_COUNTS.reduce<number[]>((acc, n, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + AYAH_COUNTS[i - 1]);
  return acc;
}, []);

/** ترتيب الآية في المصحف كله (1 إلى 6236). الآية خارج حدود السورة تُقصّ إلى أقرب حد */
export const ayahIndex = (surahNumber: number, ayah: number) => {
  const count = AYAH_COUNTS[surahNumber - 1];
  if (!count) return 0;
  return AYAHS_BEFORE[surahNumber - 1] + Math.min(Math.max(1, ayah), count);
};

/** حدود الجزء بترتيب الآيات [أول آية، آخر آية] */
export const juzAyahRange = (juz: number): [number, number] => {
  const [s, a] = JUZ_STARTS[juz - 1];
  const start = ayahIndex(s, a);
  const end = juz === TOTAL_JUZ ? TOTAL_AYAHS : ayahIndex(...JUZ_STARTS[juz]) - 1;
  return [start, end];
};

/**
 * حدود الجزء بالصفحات في مصحف المدينة: الجزء n من الصفحة 20(n-1)+2 إلى 20n+1،
 * والجزء الأول من الصفحة 1، والثلاثون إلى الصفحة 604.
 */
export const juzPageRange = (juz: number): [number, number] => [
  juz === 1 ? 1 : 20 * (juz - 1) + 2,
  juz === TOTAL_JUZ ? TOTAL_PAGES : 20 * juz + 1,
];

/** الجزء الذي فيه الصفحة */
export const juzOfPage = (page: number) => Math.min(TOTAL_JUZ, Math.max(1, Math.floor((page - 2) / 20) + 1));
