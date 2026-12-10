import React from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useLanguage } from '@/hooks/useLanguage';
import { Button } from '@/components/ui/button';
import { GraduationCap, Users, BookOpen, ArrowLeft, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import SEO from '@/components/SEO';

const ELearning = () => {
  const { t, language } = useLanguage();
  const navigate = useNavigate();

  const systems = [
    {
      id: 'student',
      title: t('studentSystem'),
      desc: t('studentSystemDesc'),
      icon: GraduationCap,
      path: '/login/student',
      color: 'from-blue-500/20 to-cyan-500/20',
      iconColor: 'text-blue-500',
      bgIcon: 'bg-blue-500/10'
    },
    {
      id: 'parent',
      title: t('parentSystem'),
      desc: t('parentSystemDesc'),
      icon: Users,
      path: '/login/parent',
      color: 'from-purple-500/20 to-pink-500/20',
      iconColor: 'text-purple-500',
      bgIcon: 'bg-purple-500/10'
    },
    {
      id: 'teacher',
      title: t('teacherSystem'),
      desc: t('teacherSystemDesc'),
      icon: BookOpen,
      path: '/login/teacher',
      color: 'from-amber-500/20 to-orange-500/20',
      iconColor: 'text-amber-500',
      bgIcon: 'bg-amber-500/10'
    }
  ];

  const elearningSchema = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      "name": language === 'Ar' ? 'النظام الإلكتروني' : 'E-Learning System',
      "description": t('elearningMetaDesc'),
      "applicationCategory": "EducationalApplication",
      "operatingSystem": "All"
    },
    ...systems.map(system => ({
      "@context": "https://schema.org",
      "@type": "Service",
      "name": system.title,
      "description": system.desc,
      "provider": {
        "@type": "EducationalOrganization",
        "name": t('companyName')
      }
    }))
  ];

  return (
    <div className="min-h-screen min-h-[100dvh] hero-gradient flex flex-col">
      <SEO
        title={language === 'Ar' ? 'النظام الإلكتروني' : 'E-Learning System'}
        description={t('elearningMetaDesc')}
        additionalSchema={elearningSchema}
      />
      <Navbar />

      <main className="flex-1 flex flex-col items-center pt-32 pb-20">
        <div className="container mx-auto px-4">
          {/* Hero Section */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16 space-y-4"
          >
            <h1 className="text-5xl md:text-7xl font-extrabold font-ibm bg-gradient-to-r from-primary via-primary/80 to-primary bg-clip-text text-transparent py-4 mb-6">
              {language === 'Ar' ? 'النظام الإلكتروني' : 'E-Learning System'}
            </h1>
            <div className="h-1 w-24 bg-gradient-to-r from-transparent via-primary to-transparent mx-auto rounded-full mb-6"></div>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              {language === 'Ar'
                ? 'اختر بوابتك الخاصة للدخول إلى عالم نور الرحمن التعليمي الرقمي'
                : 'Choose your portal to enter Nur Rahman Digital Educational World'}
            </p>
          </motion.div>

          {/* Systems Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {systems.map((system, index) => {
              const IconComponent = system.icon;
              return (
                <motion.div
                  key={system.id}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  whileHover={{ y: -10 }}
                  className="group"
                >
                  <div
                    onClick={() => navigate(system.path)}
                    className={`relative h-full p-8 rounded-[2.5rem] bg-card/40 backdrop-blur-xl border border-white/10 shadow-lg hover:shadow-2xl transition-all duration-500 cursor-pointer overflow-hidden group`}
                  >
                    {/* Background Decor - Multi-directional Lighting */}
                    <div className={`absolute -top-24 -right-24 w-48 h-48 bg-gradient-to-br ${system.color} rounded-full blur-3xl opacity-0 group-hover:opacity-80 transition-opacity duration-700`}></div>
                    <div className={`absolute -bottom-24 -left-24 w-48 h-48 bg-gradient-to-tr ${system.color} rounded-full blur-3xl opacity-0 group-hover:opacity-80 transition-opacity duration-700 delay-100`}></div>
                    <div className={`absolute -top-24 -left-24 w-48 h-48 bg-gradient-to-bl ${system.color} rounded-full blur-3xl opacity-0 group-hover:opacity-40 transition-opacity duration-1000`}></div>
                    <div className={`absolute -bottom-24 -right-24 w-48 h-48 bg-gradient-to-tl ${system.color} rounded-full blur-3xl opacity-0 group-hover:opacity-40 transition-opacity duration-1000`}></div>

                    <div className="relative z-10 flex flex-col items-center text-center h-full">
                      {/* Icon Container */}
                      <div className={`mb-8 p-6 ${system.bgIcon} rounded-3xl group-hover:scale-110 transition-transform duration-500 shadow-inner`}>
                        <IconComponent className={`w-12 h-12 ${system.iconColor}`} />
                      </div>

                      <h3 className="text-3xl font-bold mb-4 font-ibm group-hover:text-primary transition-colors">
                        {system.title}
                      </h3>

                      <p className="text-muted-foreground mb-8 line-clamp-3 leading-relaxed">
                        {system.desc}
                      </p>

                      <div className="mt-auto pt-4 w-full">
                        <Button
                          variant="outline"
                          className="w-full h-14 rounded-2xl border-primary/30 text-foreground font-bold hover:bg-primary hover:text-white group-hover:border-primary transition-all duration-300 flex items-center justify-center gap-2 shadow-sm"
                        >
                          <span className="text-lg">{t('login')}</span>
                          {language === 'Ar' ? <ArrowLeft className="w-5 h-5" /> : <ArrowRight className="w-5 h-5" />}
                        </Button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ELearning;
