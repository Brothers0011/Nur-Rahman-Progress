import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useLanguage } from '@/hooks/useLanguage';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Users, GraduationCap, ChevronRight, ChevronLeft, ArrowRight, ArrowLeft, PenTool, Scroll, Award } from 'lucide-react';
import SEO from '@/components/SEO';

import {
  course1,
  course2,
  course3,
  course4,
  course5,
  course6,
  course7,
  course8,
  course9,
  course10,
  course11,
  course12
} from '@/utils/courseImages';


const Courses = () => {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [selectedAge, setSelectedAge] = React.useState<string | null>(null);
  const [selectedType, setSelectedType] = React.useState<string | null>(null);

  const courses = [
    {
      id: 1,
      name: {
        ar: 'الماهر بالقرآن | أشبال',
        en: 'Quran Skilled | Ashbal',
        tr: 'Kur\'an Mahiri | Çocuklar',
        de: 'Koran-Experte | Kinder',
        ru: 'Мастер Корана | Дети'
      },
      image: course8,
      icon: BookOpen,
      ageRange: '7-12',
      subjects: {
        ar: 'لضبط وإتقان تلاوة القرآن الكريم',
        en: 'To adjust and master the recitation of the Holy Quran',
        tr: 'Kur\'an-ı Kerim tilavetini düzeltmek ve ustalaşmak için',
        de: 'Zur Korrektur und Beherrschung der Rezitation des Heiligen Koran',
        ru: 'Для исправления и совершенствования чтения Священного Корана'
      },
      gradient: 'from-emerald-500/20 to-teal-500/20 text-emerald-500'
    },
    {
      id: 2,
      name: {
        ar: 'الماهر بالقرآن | يافعين',
        en: 'Quran Skilled | Youth',
        tr: 'Kur\'an Mahiri | Gençler',
        de: 'Koran-Experte | Jugendliche',
        ru: 'Мастер Корана | Подростки'
      },
      image: course2,
      icon: BookOpen,
      ageRange: '13-18',
      subjects: {
        ar: 'لضبط وإتقان تلاوة القرآن الكريم',
        en: 'To adjust and master the recitation of the Holy Quran',
        tr: 'Kur\'an-ı Kerim tilavetini düzeltmek ve ustalaşmak için',
        de: 'Zur Korrektur und Beherrschung der Rezitation des Heiligen Koran',
        ru: 'Для исправления и совершенствования чтения Священного Корана'
      },
      gradient: 'from-blue-500/20 to-cyan-500/20 text-blue-500'
    },
    {
      id: 3,
      name: {
        ar: 'الماهر بالقرآن | شباب',
        en: 'Quran Skilled | Young Adults',
        tr: 'Kur\'an Mahiri | Genç Yetişkinler',
        de: 'Koran-Experte | Junge Erwachsene',
        ru: 'Мастер Корана | Молодежь'
      },
      image: course1,
      icon: BookOpen,
      ageRange: '19-30',
      subjects: {
        ar: 'لضبط وإتقان تلاوة القرآن الكريم',
        en: 'To adjust and master the recitation of the Holy Quran',
        tr: 'Kur\'an-ı Kerim tilavetini düzeltmek ve ustalaşmak için',
        de: 'Zur Korrektur und Beherrschung der Rezitation des Heiligen Koran',
        ru: 'Для исправления и совершенствования чтения Священного Корана'
      },
      gradient: 'from-amber-500/20 to-orange-500/20 text-amber-500'
    },
    {
      id: 4,
      name: {
        ar: 'حلة الكرامة | شباب',
        en: 'Hulyat Al-Karama | Young Adults',
        tr: 'Onur Elbisesi | Genç Yetişkinler',
        de: 'Gewand der Würde | Junge Erwachsene',
        ru: 'Одеяние Достоинства | Молодежь'
      },
      image: course6,
      icon: GraduationCap,
      ageRange: '19-30',
      subjects: {
        ar: 'لحفظ القرآن الكريم',
        en: 'To memorize the Holy Quran',
        tr: 'Kur\'an-ı Kerim\'i ezberlemek için',
        de: 'Zum Auswendiglernen des Heiligen Koran',
        ru: 'Для заучивания Священного Корана'
      },
      gradient: 'from-amber-500/20 to-orange-500/20 text-amber-500'
    },
    {
      id: 5,
      name: {
        ar: 'حلة الكرامة | رجال',
        en: 'Hulyat Al-Karama | Men',
        tr: 'Onur Elbisesi | Yetişkinler',
        de: 'Gewand der Würde | Männer',
        ru: 'Одеяние Достоинства | Мужчины'
      },
      image: course5,
      icon: GraduationCap,
      ageRange: '31+',
      subjects: {
        ar: 'لحفظ القرآن الكريم',
        en: 'To memorize the Holy Quran',
        tr: 'Kur\'an-ı Kerim\'i ezberlemek için',
        de: 'Zum Auswendiglernen des Heiligen Koran',
        ru: 'Для заучивания Священного Корана'
      },
      gradient: 'from-indigo-500/20 to-violet-500/20 text-indigo-500'
    },
    {
      id: 11,
      name: {
        ar: 'الماهر بالقرآن | رجال',
        en: 'Quran Skilled | Men',
        tr: 'Kur\'an Mahiri | Yetişkinler',
        de: 'Koran-Experte | Männer',
        ru: 'Мастер Корана | Мужчины'
      },
      image: course4,
      icon: BookOpen,
      ageRange: '31+',
      subjects: {
        ar: 'لضبط وإتقان تلاوة القرآن الكريم',
        en: 'To adjust and master the recitation of the Holy Quran',
        tr: 'Kur\'an-ı Kerim tilavetini düzeltmek ve ustalaشmak için',
        de: 'Zur Korrektur und Beherrschung der Rezitation des Heiligen Koran',
        ru: 'Для исправления и совершенствования чтения Священного Корана'
      },
      gradient: 'from-indigo-500/20 to-violet-500/20 text-indigo-500'
    },

    {
      id: 6,
      name: {
        ar: 'على بصيرة | يافعين',
        en: 'Ala Basira | Youth',
        tr: 'Basiret Üzere | Gençler',
        de: 'Mit Einsicht | Jugendliche',
        ru: 'На основе знаний | Подростки'
      },
      image: course10,
      icon: Users,
      ageRange: '13-18',
      subjects: {
        ar: 'لتدبر نفس المؤمن و معرفة الله',
        en: 'To reflect on the believer\'s soul and know Allah',
        tr: 'Müminin nefsini tefekkür etmek ve Allah\'ı tanımak için',
        de: 'Zur Reflexion über die Seele des Gläubigen und zur Erkenntnis Allahs',
        ru: 'Для размышления о душе верующего и познания Аллаха'
      },
      gradient: 'from-blue-500/20 to-cyan-500/20 text-blue-500'
    },
    {
      id: 7,
      name: {
        ar: 'منيع | يافعين',
        en: 'Maneea | Youth',
        tr: 'Maneea | Gençler',
        de: 'Maneea | Jugendliche',
        ru: 'Маниа | Подростки'
      },
      image: course7,
      icon: Users,
      ageRange: '13-18',
      subjects: {
        ar: 'لتحصين الإيمان وتعزيز اليقين',
        en: 'To fortify faith and enhance certainty',
        tr: 'İmanı güçlendirmek ve yakini artırmak için',
        de: 'Um den Glauben zu festigen und die Gewissheit zu stärken',
        ru: 'Для укрепления веры и усиления убежденности'
      },
      gradient: 'from-blue-500/20 to-cyan-500/20 text-blue-500'
    },
    {
      id: 8,
      name: {
        ar: 'قصص الأنبياء | أشبال',
        en: 'Stories of Prophets | Ashbal',
        tr: 'Peygamberler Tarihi | Çocuklar',
        de: 'Geschichten der Propheten | Kinder',
        ru: 'Истории Пророков | Дети'
      },
      image: course11,
      icon: Users,
      ageRange: '7-12',
      subjects: {
        ar: 'لتعلم العبر والقيم من سير الأنبياء',
        en: 'To learn lessons and values from the prophets\' lives.',
        tr: 'Peygamberlerin hayatlarından dersler ve değerler öğrenmek için.',
        de: 'Um Lehren und Werte aus dem Leben der Propheten zu ziehen.',
        ru: 'Чтобы извлечь уроки и ценности из жизни пророков.'
      },
      gradient: 'from-emerald-500/20 to-teal-500/20 text-emerald-500'
    },
    {
      id: 9,
      name: {
        ar: 'اقرأ | أشبال',
        en: 'Iqra | Ashbal',
        tr: 'Oku | Çocuklar',
        de: 'Lies | Kinder',
        ru: 'Читай | Дети'
      },
      image: course3,
      icon: PenTool,
      ageRange: '7-12',
      subjects: {
        ar: 'لتعلم القراءة العربية السليمة (الرشيدي)',
        en: 'To learn sound Arabic reading (Al-Rashidi)',
        tr: 'Doğru Arapça okumayı öğrenmek için (El-Reşidi)',
        de: 'Zum Erlernen des korrekten arabischen Lesens (Al-Rashidi)',
        ru: 'Для обучения правильному арабскому чтению (Ар-Рашиди)'
      },
      gradient: 'from-emerald-500/20 to-teal-500/20 text-emerald-500'
    },
    {
      id: 10,
      name: {
        ar: 'خذ الكتاب بقوة',
        en: 'Khudh Al-Kitab Bi-Quwwa',
        tr: 'Kitabı Kuvvetle Al',
        de: 'Nimm das Buch mit Kraft',
        ru: 'Возьми Писание с силой'
      },
      image: course9,
      icon: Award,
      ageRange: '',
      subjects: {
        ar: 'للإجازة بالسند المتصل إلى رسول الله صلى الله عليه وسلم',
        en: 'For Ijazah with a connected chain to the Prophet (PBUH)',
        tr: 'Resûlullah\'a (s.a.v.) ulaşan sened ile icazet için',
        de: 'Für Ijazah mit verbundener Überlieferungskette zum Propheten (PBUH)',
        ru: 'Для Иджазы с непрерывной цепью до Пророка (с.а.с.)'
      },
      gradient: 'from-rose-500/20 to-pink-500/20 text-rose-500'
    },
    {
      id: 12,
      name: {
        ar: 'المناقشة النحوية',
        en: 'Grammar Discussion',
        tr: 'Nahiv Tartışması',
        de: 'Grammatik-Diskussion',
        ru: 'Грамматическая дискуссия'
      },
      image: course12,
      icon: Scroll,
      ageRange: '',
      subjects: {
        ar: 'لمناقشة قواعد النحو والإعراب واللغة العربية',
        en: 'For discussing grammar, parsing, and Arabic language.',
        tr: 'Dilbilgisi, irab ve Arapça tartışmaları için.',
        de: 'Für Diskussionen über Grammatik, Syntax und Arabisch.',
        ru: 'Для обсуждения грамматики, ираба и арабского языка.'
      },
      gradient: 'from-blue-500/20 to-indigo-500/20 text-blue-500'
    }
  ];

  // Extract unique age ranges and Types
  const ageRanges = Array.from(new Set(courses.map(c => c.ageRange))).filter(age => age);

  // Define course types manually to map them correctly for filtering
  const courseTypes = [
    { key: 'iqra', label: { ar: 'اقرأ', en: 'Iqra', tr: 'Oku', de: 'Lies', ru: 'Читай' } },
    { key: 'quran', label: { ar: 'الماهر بالقرآن', en: 'Quran Skilled', tr: 'Kur\'an Mahiri', de: 'Koran-Experte', ru: 'Мастер Корана' } },
    { key: 'karama', label: { ar: 'حلة الكرامة', en: 'Hulyat Al-Karama', tr: 'Onur Elbisesi', de: 'Gewand der Würde', ru: 'Одеяние Достоинства' } },
    { key: 'prophets', label: { ar: 'قصص الأنبياء', en: 'Stories of Prophets', tr: 'Peygamberler Tarihi', de: 'Geschichten der Propheten', ru: 'Истории Пророков' } },
    { key: 'maneea', label: { ar: 'منيع', en: 'Maneea', tr: 'Maneea', de: 'Maneea', ru: 'Маниа' } },
    { key: 'basira', label: { ar: 'على بصيرة', en: 'Ala Basira', tr: 'Basiret Üzere', de: 'Mit Einsicht', ru: 'На основе знаний' } },
    { key: 'khudh', label: { ar: 'خذ الكتاب بقوة', en: 'Khudh Al-Kitab Bi-Quwwa', tr: 'Kitabı Kuvvetle Al', de: 'Nimm das Buch mit Kraft', ru: 'Возьми Писание с силой' } },
    { key: 'arabic', label: { ar: 'اللغة العربية', en: 'Arabic Language', tr: 'Arapça', de: 'Arabisch', ru: 'Арабский язык' } },
  ];

  // Helper to check if a course matches a type key
  const getCourseTypeKey = (courseNameAr: string) => {
    if (courseNameAr.includes('الماهر بالقرآن')) return 'quran';
    if (courseNameAr.includes('حلة الكرامة')) return 'karama';
    if (courseNameAr.includes('خذ الكتاب بقوة')) return 'khudh';
    if (courseNameAr.includes('على بصيرة')) return 'basira';
    if (courseNameAr.includes('منيع')) return 'maneea';
    if (courseNameAr.includes('قصص الأنبياء')) return 'prophets';
    if (courseNameAr.includes('اقرأ')) return 'iqra';
    if (courseNameAr.includes('المناقشة النحوية')) return 'arabic';
    return '';
  };

  const filteredCourses = courses.filter(course => {
    const matchesAge = selectedAge ? (course.ageRange === selectedAge || course.id === 10 || (course.id === 12 && selectedAge !== '7-12')) : true;
    const matchesType = selectedType ? getCourseTypeKey(course.name.ar) === selectedType : true;
    return matchesAge && matchesType;
  });

  const handleContactClick = () => {
    navigate('/about');
    setTimeout(() => {
      const socialSection = document.getElementById('social-media-section');
      if (socialSection) {
        socialSection.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  const ArrowIcon = language === 'Ar' ? ArrowLeft : ArrowRight;

  const formatAge = (age: string) => {
    if (language === 'Ar' && age.includes('-')) {
      const [start, end] = age.split('-');
      return `${end}-${start}`;
    }
    return age;
  };

  const courseSchemas = courses.map(course => ({
    "@context": "https://schema.org",
    "@type": "Course",
    "name": course.name[language as keyof typeof course.name] || course.name.ar,
    "description": course.subjects[language as keyof typeof course.subjects] || course.subjects.ar,
    "provider": {
      "@type": "EducationalOrganization",
      "name": t('companyName'),
      "sameAs": "https://nur-rahman.com"
    },
    "image": `https://nur-rahman.com${course.image}`,
    "educationalLevel": course.ageRange ? `${course.ageRange} ${t('years')}` : t('allAges')
  }));

  return (
    <div className="min-h-screen hero-gradient flex flex-col">
      <SEO
        title={t('coursesTitle')}
        description={t('coursesMetaDesc')}
        additionalSchema={courseSchemas}
      />
      <Navbar />

      <main className="flex-1 pt-32 pb-20 relative overflow-hidden">
        {/* Abstract Background Shapes */}
        <div className="absolute top-20 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[100px] -z-10 animate-pulse"></div>
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-secondary/5 rounded-full blur-[100px] -z-10 animate-pulse" style={{ animationDelay: '2s' }}></div>

        <div className="container mx-auto px-4 relative z-10">
          {/* Header Section */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-20 max-w-3xl mx-auto"
          >
            <h1 className="text-5xl md:text-7xl font-extrabold font-ibm bg-gradient-to-r from-primary via-primary/80 to-primary bg-clip-text text-transparent py-4 mb-6">
              {t('coursesTitle')}
            </h1>

            <div className="h-1 w-24 bg-gradient-to-r from-transparent via-primary to-transparent mx-auto rounded-full"></div>
          </motion.div>

          {/* Filters Section */}
          <div className="mb-12 space-y-6">
            {/* Age Filter */}
            <div className="flex flex-wrap justify-center gap-3">
              <Button
                variant={selectedAge === null ? "default" : "outline"}
                onClick={() => setSelectedAge(null)}
                className="rounded-full"
              >
                {t('all')}
              </Button>
              {ageRanges.map(age => (
                <Button
                  key={age}
                  variant={selectedAge === age ? "default" : "outline"}
                  onClick={() => setSelectedAge(selectedAge === age ? null : age)}
                  className="rounded-full"
                >
                  {formatAge(age)} {t('years')}
                </Button>
              ))}
            </div>

            {/* Type Filter */}
            <div className="flex flex-wrap justify-center gap-3">
              <Button
                variant={selectedType === null ? "default" : "outline"}
                onClick={() => setSelectedType(null)}
                className="rounded-full"
              >
                {t('all')}
              </Button>
              {courseTypes.map(type => (
                <Button
                  key={type.key}
                  variant={selectedType === type.key ? "default" : "outline"}
                  onClick={() => setSelectedType(selectedType === type.key ? null : type.key)}
                  className="rounded-full"
                >
                  {type.label[language as keyof typeof type.label] || type.label.ar}
                </Button>
              ))}
            </div>
          </div>

          {/* Courses Grid */}
          <div className="min-h-[400px]">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-24">
              {filteredCourses.length > 0 ? (
                filteredCourses.map((course) => {
                  const Icon = course.icon;
                  return (
                    <motion.div
                      key={`${selectedAge}-${selectedType}-${course.id}`}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.4 }}
                      whileHover={{ y: -10 }}
                      className="group relative h-full"
                    >
                      <div className="relative h-full bg-card/30 backdrop-blur-xl border border-white/10 rounded-[2.5rem] p-8 transition-all duration-300 group-hover:border-primary/30 flex flex-col overflow-hidden">
                        {/* Background Decor - Multi-directional Lighting */}
                        <div className={`absolute -top-24 -right-24 w-48 h-48 bg-gradient-to-br ${course.gradient.split(' ')[0]} rounded-full blur-3xl opacity-0 group-hover:opacity-60 transition-opacity duration-700`}></div>
                        <div className={`absolute -bottom-24 -left-24 w-48 h-48 bg-gradient-to-tr ${course.gradient.split(' ')[0]} rounded-full blur-3xl opacity-0 group-hover:opacity-60 transition-opacity duration-700 delay-100`}></div>

                        <div className="relative z-10 flex flex-col h-full">
                          {/* Card Header & Icon */}
                          <div className="mb-8 flex items-start justify-between">
                            <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${course.gradient} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                              <Icon className="w-8 h-8" />
                            </div>
                            {course.ageRange && (
                              <div className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-muted-foreground backdrop-blur-sm">
                                {formatAge(course.ageRange)} {t('years')}
                              </div>
                            )}
                          </div>


                          <div className="mb-6 rounded-2xl overflow-hidden h-48 bg-black/5 relative transition-all duration-300 border border-white/5">
                            <img
                              src={course.image}
                                alt={course.name[language as keyof typeof course.name] || course.name.ar}
                              className="w-full h-full object-cover group-hover:scale-105 transition-all duration-700"
                            />

                          </div>

                          {/* Content */}
                          <div className="flex-1 space-y-6">
                            <h3 className="text-2xl font-bold font-ibm group-hover:text-primary transition-colors">
                              {course.name[language as keyof typeof course.name] || course.name.ar}
                            </h3>

                            <div className="space-y-4">
                              <div className="flex items-start gap-3 text-sm text-muted-foreground bg-white/5 p-4 rounded-xl border border-white/5">
                                <BookOpen className="w-5 h-5 mt-0.5 shrink-0 text-primary/70" />
                                <span className="leading-relaxed">
                                  {course.subjects[language as keyof typeof course.subjects] || course.subjects.ar}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Action Button */}
                          <div className="mt-8 pt-6 border-t border-white/5">
                            <Button
                              variant="ghost"
                              className="w-full justify-between hover:bg-primary/10 hover:text-primary group/btn rounded-xl h-12"
                              onClick={handleContactClick}
                            >
                              <span className="font-semibold">{t('contactBtn')}</span>
                              <ArrowIcon className="w-4 h-4 transition-transform group-hover/btn:translate-x-1 rtl:group-hover/btn:-translate-x-1" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              ) : (
                <motion.div
                  key="no-results"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="col-span-full text-center py-20 text-muted-foreground"
                >
                  {t('noClassesFound')}
                </motion.div>
              )}
            </div>
          </div>

          {/* Bottom CTA Section */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            viewport={{ once: true, margin: "-100px" }}
            className="relative rounded-[3rem] overflow-hidden bg-gradient-to-br from-primary/20 via-primary/10 to-transparent border border-primary/20 p-12 text-center"
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/2"></div>

            <div className="relative z-10 max-w-2xl mx-auto space-y-8">
              <h2 className="text-3xl md:text-4xl font-bold font-ibm">
                {t('ctaTitle')}
              </h2>
              <p className="text-muted-foreground text-lg">
                {t('philosophyDesc')}
              </p>
              <Button
                onClick={handleContactClick}
                size="lg"
                className="h-14 px-10 rounded-full text-lg shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all duration-300"
              >
                {t('contactBtn')}
              </Button>
            </div>
          </motion.div>
        </div>
      </main >
      <Footer />
    </div >
  );
};

export default Courses;
