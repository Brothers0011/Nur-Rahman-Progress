import React, { useState, useEffect } from 'react';
import banner1 from '@/assets/banner1.webp';
import banner2 from '@/assets/banner2.webp';
import banner3 from '@/assets/banner3.webp';
import banner4 from '@/assets/banner4.webp';

const ImageCarousel = () => {
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    { id: 1, image: banner1, alt: 'مؤسسة نور الرحمن لتعليم القرآن' },
    { id: 2, image: banner2, alt: 'تحفيظ القرآن الكريم والعلوم الشرعية' },
    { id: 3, image: banner3, alt: 'نظام تعليم إلكتروني متطور' },
    { id: 4, image: banner4, alt: 'دورات إسلامية متميزة للطلاب' },
  ];

  // Auto-advance slides every 3 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 4500);

    return () => clearInterval(timer);
  }, [slides.length]);

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  return (
    <div className="relative w-[96%] md:w-[98%] mx-auto h-[60vh] sm:h-[65vh] md:h-[75vh] overflow-hidden mt-20 md:mt-24 animate-fade-in rounded-2xl md:rounded-3xl border border-white/10 shadow-2xl">
      {/* Slides */}
      <div className="relative w-full h-full">
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-[opacity,transform] duration-1000 ease-in-out ${index === currentSlide
              ? 'opacity-100 scale-100'
              : 'opacity-0 scale-105'
              }`}
          >
            <img
              src={slide.image}
              alt={slide.alt}
              width="850"
              height="554"
              className="w-full h-full object-cover"
              loading={index === 0 ? "eager" : "lazy"}
              // @ts-ignore
              fetchpriority={index === 0 ? "high" : "auto"}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          </div>
        ))}
      </div>

      {/* Slide Indicators */}
      <div className="absolute bottom-4 md:bottom-6 left-1/2 transform -translate-x-1/2 flex space-x-2 md:space-x-3 rtl:space-x-reverse">
        {slides.map((_, index) => (
          <button
            key={index}
            onClick={() => goToSlide(index)}
            className={`w-8 h-2 md:w-12 md:h-3 rounded-full transition-all duration-300 ${index === currentSlide
              ? 'bg-golden shadow-golden'
              : 'bg-white/50 hover:bg-white/70'
              }`}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>

    </div>
  );
};

export default ImageCarousel;
