import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '@/hooks/useLanguage';

interface CounterProps {
  target: number;
  label: string;
  duration?: number;
}

const Counter: React.FC<CounterProps> = ({ target, label, duration = 2000 }) => {
  const [count, setCount] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const counterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isVisible) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1 }
    );

    if (counterRef.current) {
      observer.observe(counterRef.current);
    }

    return () => observer.disconnect();
  }, [isVisible]);

  useEffect(() => {
    if (!isVisible) return;

    let startTime: number;
    let animationFrame: number;

    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);

      // Easing function for smooth animation
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      const currentCount = Math.floor(easeOutQuart * target);

      setCount(currentCount);

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);

    return () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }
    };
  }, [isVisible, target, duration]);

  return (
    <div ref={counterRef} className="text-center p-4">
      <div className="text-5xl sm:text-5xl md:text-6xl font-bold golden-gradient bg-clip-text text-transparent mb-1 md:mb-2">
        {count.toLocaleString()}
      </div>
      <p className="text-muted-foreground text-xs sm:text-sm md:text-base font-medium uppercase tracking-wider">{label}</p>
    </div>
  );
};

const CounterSection = () => {
  const { t } = useLanguage();

  const counters = [
    { target: 11, label: t('projects') },
    { target: 65, label: t('students') },
    { target: 150, label: t('memorizedParts') },
  ];

  return (
    <section className="pt-8 pb-12 md:py-24 animate-fade-in" style={{ animationDelay: '500ms' }}>
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
          {counters.map((counter, index) => (
            <Counter
              key={index}
              target={counter.target}
              label={counter.label}
              duration={2500 + index * 200} // Stagger the animations slightly
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default CounterSection;
