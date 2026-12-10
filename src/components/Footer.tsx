import React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { motion } from 'framer-motion';

const Footer = () => {
  const { t, language } = useLanguage();

  const socialLinks = [
    {
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.469h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      ),
      url: 'https://www.facebook.com/rahmaninnuru',
      label: 'Facebook',
      brandColor: '#1877F2'
    },
    {
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
        </svg>
      ),
      url: 'https://www.instagram.com/rahmaninnuru',
      label: 'Instagram',
      brandColor: '#E4405F'
    },
    {
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
          <path d="M11.944 0C5.324 0 0 5.324 0 11.944c0 6.62 5.324 11.944 11.944 11.944 6.62 0 11.944-5.324 11.944-11.944C23.888 5.324 18.564 0 11.944 0zm5.492 8.223l-1.897 8.941c-.143.633-.518.788-1.048.491l-2.888-2.129-1.393 1.34c-.154.154-.284.284-.582.284l.207-2.937 5.347-4.831c.232-.207-.05-.322-.36-.116l-6.61 4.162-2.845-.889c-.619-.193-.63-.619.129-.915l11.109-4.28c.514-.193.963.111.733.939z" />
        </svg>
      ),
      url: 'https://t.me/Rahmaninnuru',
      label: 'Telegram',
      brandColor: '#26A5E4'
    },
    {
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
      ),
      url: 'https://wa.me/905333802460',
      label: 'WhatsApp',
      brandColor: '#25D366'
    }
  ];

  return (
    <footer className="border-t border-border py-8 mt-auto relative z-10">
      <div className="container mx-auto px-4">
        <div className="flex flex-col items-center gap-6">
          {/* Quick Links */}
          <div className="flex flex-wrap justify-center gap-x-8 gap-y-3">
            {[
              { key: 'home', href: '/' },
              { key: 'about', href: '/about' },
              { key: 'services', href: '/courses' },
              { key: 'contact', href: '/e-learning' },
              { key: 'radio', href: '/radio' },
              { key: 'educationalRadio', href: '/educational-radio' },
              { key: 'jumaa', href: '/jumaa' },
            ].map((link) => (
              <a
                key={link.key}
                href={link.href}
                className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors duration-300"
              >
                {t(link.key)}
              </a>
            ))}
          </div>

          {/* Social Media Icons */}
          <div className="flex items-center gap-4">
            {socialLinks.map((social, index) => (
              <motion.a
                key={index}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{
                  y: -4,
                  boxShadow: `0 8px 20px -5px ${social.brandColor}33`,
                  borderColor: social.brandColor,
                  color: social.brandColor,
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                }}
                whileTap={{ scale: 0.98 }}
                className="w-10 h-10 rounded-full flex items-center justify-center bg-background border border-border text-muted-foreground transition-all duration-300 group"
                aria-label={social.label}
              >
                <div className="transition-transform duration-300 group-hover:scale-110 flex items-center justify-center">
                  {social.icon}
                </div>
              </motion.a>
            ))}
          </div>

          {/* Copyright */}
          <div className="text-center">
            <p className="text-sm text-muted-foreground mb-4">
              {t('copyright')}
            </p>
            <div className="flex justify-center items-center gap-4 text-xs text-muted-foreground/60">
              <a href="/privacy-policy.html" className="hover:text-primary transition-colors">
                {language === 'Ar' ? 'سياسة الخصوصية' : 'Privacy Policy'}
              </a>
              <span className="h-3 w-px bg-white/10"></span>
              <a href="/sitemap.xml" className="hover:text-primary transition-colors">
                {language === 'Ar' ? 'خريطة الموقع' : 'Sitemap'}
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
