import React from 'react';
import Navbar from '@/components/Navbar';
import ImageCarousel from '@/components/ImageCarousel';
import CounterSection from '@/components/CounterSection';
import Footer from '@/components/Footer';
import { useLanguage } from '@/hooks/useLanguage';
import Features from '@/components/Features';
import GreatestMessage from '@/components/GreatestMessage';
import EducationPhilosophy from '@/components/EducationPhilosophy';
import CTASection from '@/components/CTASection';
import SEO from '@/components/SEO';
import { courseImages } from '@/utils/courseImages';
import { useEffect } from 'react';

const Index = () => {
  const { t } = useLanguage();

  useEffect(() => {
    // Preload course images for smoother transition to the courses page
    // Using setTimeout to avoid impacting initial page load performance
    const timer = setTimeout(() => {
      courseImages.forEach((src) => {
        const img = new Image();
        img.src = src;
      });
    }, 1000);

    return () => clearTimeout(timer);
  }, []);


  return (
    <div className="min-h-screen hero-gradient flex flex-col">
      <SEO
        description={t('centerDescription')}
      />
      <Navbar />
      <main className="flex-1">
        <h1 className="sr-only">{t('companyName')} - {t('centerDescription')}</h1>
        <ImageCarousel />
        <CounterSection />
        <Features />
        <GreatestMessage />
        <EducationPhilosophy />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
};
export default Index;
