import React, { useEffect } from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/hooks/useLanguage';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { motion } from 'framer-motion';
import SEO from '@/components/SEO';

const About = () => {
  const { t } = useLanguage();
  const [loadMap, setLoadMap] = React.useState(false);
  const mapRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setLoadMap(true);
          observer.disconnect();
        }
      },
      { rootMargin: '100px' }
    );

    if (mapRef.current) {
      observer.observe(mapRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const handleSocialClick = (platform: string) => {
    const urls = {
      facebook: 'https://www.facebook.com/rahmaninnuru/',
      instagram: 'https://www.instagram.com/rahmaninnuru/?igshid=OGQ2MjdiOTE%3D',
      telegram: 'https://t.me/Rahmaninnuru',
      whatsapp: 'https://wa.me/905333802460'
    };

    window.open(urls[platform as keyof typeof urls], '_blank');
  };

  const aboutSchema = [
    {
      "@context": "https://schema.org",
      "@type": "AboutPage",
      "name": t('about'),
      "description": t('aboutLongDescription'),
      "mainEntity": {
        "@type": "EducationalOrganization",
        "name": t('companyName'),
        "description": t('centerDescription'),
        "logo": "https://nur-rahman.com/media/Nur-Rahman.webp",
        "url": "https://nur-rahman.com",
        "address": {
          "@type": "PostalAddress",
          "addressLocality": "Istanbul",
          "addressCountry": "TR"
        }
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      "name": t('companyName'),
      "image": "https://nur-rahman.com/media/Embed-image.webp",
      "@id": "https://nur-rahman.com/#localbusiness",
      "url": "https://nur-rahman.com",
      "telephone": "+90-533-380-2460",
      "priceRange": "$$",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "Başakşehir",
        "addressLocality": "Istanbul",
        "postalCode": "34480",
        "addressCountry": "TR"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": 41.0756,
        "longitude": 28.6926
      },
      "openingHoursSpecification": {
        "@type": "OpeningHoursSpecification",
        "dayOfWeek": [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday"
        ],
        "opens": "09:00",
        "closes": "21:00"
      }
    }
  ];

  return (
    <div className="min-h-screen hero-gradient flex flex-col">
      <SEO
        title={t('about')}
        description={t('aboutMetaDesc')}
        additionalSchema={aboutSchema}
      />
      <Navbar />

      <main className="flex-1 pt-32 pb-20">
        <div className="container mx-auto px-4 max-w-6xl">
          {/* Header Section */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-6"
          >
            <h1 className="text-5xl md:text-7xl font-extrabold font-ibm bg-gradient-to-r from-primary via-primary/80 to-primary bg-clip-text text-transparent py-4 mb-6">
              {t('about')}
            </h1>
            <div className="h-1 w-24 bg-gradient-to-r from-transparent via-primary to-transparent mx-auto rounded-full"></div>
          </motion.div>

          {/* Image and Description Side by Side */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-center mb-16">
            {/* Center Image */}
            <div className="lg:col-span-3 flex justify-center items-center animate-fade-in">
              <div className="relative w-full">
                <img
                  src="/media/Nur-Rahman.webp"
                  alt={t('companyName')}
                  className="w-full h-auto object-contain animate-fade-in scale-125"
                />
              </div>
            </div>

            <div className="lg:col-span-2 flex items-center justify-center text-center animate-fade-in" style={{ animationDelay: '200ms' }}>
              <div className="max-w-2xl">
                <p className="text-2xl leading-relaxed text-foreground">
                  {t('aboutLongDescription')}
                </p>
              </div>
            </div>
          </div>

          {/* Social Media Buttons */}
          <div id="social-media-section" className="mb-16 animate-fade-in" style={{ animationDelay: '400ms' }}>
            <h3 className="text-3xl font-bold text-center mb-10 font-ibm text-primary">
              {t('followUs')}
            </h3>
            <div className="flex justify-center items-center gap-8 flex-wrap">
              {[
                {
                  id: 'facebook',
                  icon: (
                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                  ),
                  label: 'Facebook',
                  color: '#1877F2'
                },
                {
                  id: 'instagram',
                  icon: (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                    </svg>
                  ),
                  label: 'Instagram',
                  color: '#E4405F'
                },
                {
                  id: 'telegram',
                  icon: (
                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7">
                      <path d="M11.944 0C5.324 0 0 5.324 0 11.944c0 6.62 5.324 11.944 11.944 11.944 6.62 0 11.944-5.324 11.944-11.944C23.888 5.324 18.564 0 11.944 0zm5.492 8.223l-1.897 8.941c-.143.633-.518.788-1.048.491l-2.888-2.129-1.393 1.34c-.154.154-.284.284-.582.284l.207-2.937 5.347-4.831c.232-.207-.05-.322-.36-.116l-6.61 4.162-2.845-.889c-.619-.193-.63-.619.129-.915l11.109-4.28c.514-.193.963.111.733.939z" />
                    </svg>
                  ),
                  label: 'Telegram',
                  color: '#26A5E4'
                },
                {
                  id: 'whatsapp',
                  icon: (
                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                    </svg>
                  ),
                  label: 'WhatsApp',
                  color: '#25D366'
                }
              ].map((social) => (
                <motion.button
                  key={social.id}
                  onClick={() => handleSocialClick(social.id)}
                  whileHover={{
                    y: -5,
                    boxShadow: `0 10px 25px -5px ${social.color}44`,
                    borderColor: social.color,
                    color: social.color,
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  }}
                  whileTap={{ scale: 0.98 }}
                  className="w-16 h-16 rounded-2xl flex items-center justify-center bg-white/5 backdrop-blur-md border border-primary/20 text-primary transition-all duration-300 group relative"
                  aria-label={social.label}
                >
                  <div className="transition-transform duration-300 group-hover:scale-110">
                    {social.icon}
                  </div>
                  <span className="absolute -bottom-8 opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-sm font-medium text-foreground whitespace-nowrap">
                    {social.label}
                  </span>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Location Section */}
          <div className="animate-fade-in" style={{ animationDelay: '600ms' }}>
            <h3 className="text-2xl font-bold text-center mb-8 text-primary">
              {t('location')}
            </h3>

            {/* Google Maps Embed - Lazy Loaded */}
            <div className="mx-auto max-w-6xl px-4" ref={mapRef}>
              <div className="relative rounded-2xl overflow-hidden shadow-golden border border-accent min-h-[400px] bg-white/5 flex items-center justify-center">
                {loadMap ? (
                  <>
                    <iframe
                      src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3007.69380632653!2d28.692602174776727!3d41.07568521527352!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x14caa7d6120e22bd%3A0xc5c483aa7772b78c!2z2YXYpNiz2LPYqSDZhtmI2LEg2KfZhNix2K3ZhdmG!5e0!3m2!1sen!2str!4v1760806216664!5m2!1sen!2str"
                      width="100%"
                      height="400"
                      style={{ border: 0 }}
                      allowFullScreen
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      className="w-full animate-fade-in"
                      title={t('location')}
                    ></iframe>
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background/5 pointer-events-none"></div>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-2 text-muted-foreground/50 animate-pulse">
                    <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                    <span>{t('loadingMap') || 'Loading Map...'}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default About;
