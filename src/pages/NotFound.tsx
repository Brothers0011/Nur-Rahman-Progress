import { useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { useLanguage } from "@/hooks/useLanguage";
import SEO from "@/components/SEO";

const NotFound = () => {
  const [displayText, setDisplayText] = useState('');
  const [typing, setTyping] = useState(true);
  const { t } = useLanguage();
  const fullText = '404';

  // Continuous typing-deleting loop (no full hide)
  useEffect(() => {
    let t: NodeJS.Timeout;
    if (typing) {
      if (displayText.length < fullText.length) {
        t = setTimeout(() => {
          setDisplayText(fullText.slice(0, displayText.length + 1));
        }, 180);
      } else {
        t = setTimeout(() => setTyping(false), 900);
      }
    } else {
      if (displayText.length > 0) {
        t = setTimeout(() => {
          setDisplayText(fullText.slice(0, displayText.length - 1));
        }, 120);
      } else {
        // short pause before typing again
        t = setTimeout(() => setTyping(true), 500);
      }
    }
    return () => clearTimeout(t);
  }, [displayText, typing]);

  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen hero-gradient flex items-center justify-center relative overflow-hidden">
      <SEO
        title={t('pageNotFound')}
        description={t('pageNotFoundDescription')}
        noindex={true}
      />
      {/* Islamic pattern animation overlays are handled by hero-gradient */}
      <div className="bg-card/90 backdrop-blur-lg rounded-2xl shadow-2xl p-10 max-w-md w-full text-center border border-border relative animate-fade-in">
        <h1
          className="text-7xl font-extrabold text-primary mb-6 drop-shadow-lg font-mono flex justify-center items-center min-h-[5rem]"
        >
          <span className="inline-block w-2 h-10 align-middle bg-primary animate-pulse ml-1" style={{ verticalAlign: 'middle' }}></span>
          <span>{displayText}</span>
        </h1>
        <p className="mb-6 text-2xl text-muted-foreground font-semibold">
          {t('pageNotFound')}
        </p>
        <p className="mb-8 text-base text-foreground">
          {t('pageNotFoundDescription')}
        </p>
        <a
          href="/"
          className="inline-block px-6 py-3 rounded-lg bg-primary text-white font-bold shadow hover:bg-primary/80 transition-all duration-200"
        >
          {t('backToHome')}
        </a>
      </div>
    </div>
  );
};

export default NotFound;
