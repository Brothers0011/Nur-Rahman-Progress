import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useLanguage, Language } from '@/hooks/useLanguage';
import { useLocation } from 'react-router-dom';

interface SEOProps {
    title?: string;
    description?: string;
    keywords?: string;
    image?: string;
    type?: 'website' | 'article';
    lang?: Language;
    noindex?: boolean;
    additionalSchema?: any | any[];
}

const SEO = ({
    title,
    description,
    keywords,
    image,
    type = 'website',
    lang: propLang,
    noindex = false,
    additionalSchema
}: SEOProps) => {
    const location = useLocation();
    const { t, language } = useLanguage();

    const activeLanguage = propLang || language;
    const langParam = activeLanguage.toLowerCase();

    // Dynamic values based on language
    const siteName = t('companyName');
    const slogan = t('siteSlogan');
    const displayName = `${siteName} | Nur Al Rahman`;

    const defaultDescription = t('centerDescription') || "مؤسسة نور الرحمن التعليمية في إسطنبول: مركز متخصص في تحفيظ القرآن الكريم وتعليم التجويد والعلوم الشرعية ببرامج تربوية حديثة.";
    const defaultKeywords = `نور الرحمن, تحفيظ القرآن في إسطنبول, دورات قرآنية باشاك شهير, تعليم التجويد, العلوم الشرعية للناشئة, إجازة متصلة السند, nur rahman, quran istanbul, basaksehir quran course, ${t('companyName')}, Islamic Education Turkey`;
    const defaultImage = "https://nur-rahman.com/media/Embed-image.webp";
    const siteUrl = "https://nur-rahman.com";
    const currentPath = location.pathname;
    
    // Fix: Canonical URL should include the language parameter to prevent consolidation into the Arabic version
    const currentUrl = `${siteUrl}${currentPath === '/' ? '/' : currentPath}${activeLanguage === 'Ar' ? '' : `?lang=${langParam}`}`;

    const fullTitle = title ? `${title} | ${siteName}` : `${siteName} | ${slogan}`;

    // Supported languages for hreflang
    const languages: Language[] = ['Ar', 'En', 'Tr', 'De', 'Ru'];
    const languageLocales: Record<Language, string> = {
        'Ar': 'ar_SA',
        'En': 'en_US',
        'Tr': 'tr_TR',
        'De': 'de_DE',
        'Ru': 'ru_RU'
    };

    // JSON-LD Structured Data - Organization
    const organizationSchema = {
        "@context": "https://schema.org",
        "@type": "EducationalOrganization",
        "@id": `${siteUrl}/#organization`,
        "name": siteName,
        "alternateName": "Nur Al Rahman",
        "url": siteUrl,
        "logo": {
            "@type": "ImageObject",
            "url": `${siteUrl}/media/Nur-Rahman.webp`,
            "width": "512",
            "height": "512"
        },
        "image": defaultImage,
        "description": defaultDescription,
        "address": {
            "@type": "PostalAddress",
            "addressCountry": "TR",
            "addressLocality": "Istanbul",
            "addressRegion": "Basaksehir"
        },
        "contactPoint": {
            "@type": "ContactPoint",
            "telephone": "+90-533-380-2460",
            "contactType": "Customer Service",
            "availableLanguage": ["Arabic", "Turkish", "English", "German", "Russian"]
        },
        "keywords": defaultKeywords,
        "sameAs": [
            "https://www.facebook.com/rahmaninnuru/",
            "https://www.instagram.com/rahmaninnuru/",
            "https://t.me/Rahmaninnuru",
            "https://www.youtube.com/@rahmaninnuru"
        ]
    };

    // JSON-LD Structured Data - Website
    const websiteSchema = {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        "url": siteUrl,
        "name": siteName,
        "publisher": { "@id": `${siteUrl}/#organization` },
        "inLanguage": langParam,
        "potentialAction": {
            "@type": "SearchAction",
            "target": `${siteUrl}/?lang=${langParam}&q={search_term_string}`,
            "query-input": "required name=search_term_string"
        }
    };

    // Dynamic Breadcrumb Schema
    const pathSegments = location.pathname.split('/').filter(Boolean);
    const breadcrumbItems = [
        {
            "@type": "ListItem",
            "position": 1,
            "name": t('home'),
            "item": siteUrl
        }
    ];

    // Map URL segments to translation keys
    const segmentTranslationMap: Record<string, string> = {
        'about': 'about',
        'courses': 'services',
        'e-learning': 'contact',
        'radio': 'radio',
        'educational-radio': 'educationalRadio',
        'dashboard': 'backToDashboard',
        'login': 'login',
        'update-password': 'changePassword'
    };

    let accumulatedPath = '';
    pathSegments.forEach((segment, index) => {
        accumulatedPath += `/${segment}`;
        const isLast = index === pathSegments.length - 1;
        
        // Find translation key or use capitalized segment
        const translationKey = segmentTranslationMap[segment] || segment;
        let segmentName = t(translationKey);
        
        // Fallback if translation is same as key (meaning not found usually) or contains raw segment
        if (segmentName === translationKey || !segmentName) {
            segmentName = segment.charAt(0).toUpperCase() + segment.slice(1);
        }

        // Always use the explicitly provided title for the last segment if available
        if (isLast && title) {
            segmentName = title;
        }

        breadcrumbItems.push({
            "@type": "ListItem",
            "position": index + 2,
            "name": segmentName,
            "item": `${siteUrl}${accumulatedPath}`
        });
    });

    const breadcrumbSchema = breadcrumbItems.length > 1 ? {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": breadcrumbItems
    } : null;

    const isHomePage = location.pathname === '/';

    // JSON-LD Structured Data - WebPage
    const webPageSchema = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "@id": `${currentUrl}/#webpage`,
        "url": currentUrl,
        "name": fullTitle,
        "description": description || defaultDescription,
        "isPartOf": { "@id": `${siteUrl}/#website` },
        "breadcrumb": breadcrumbSchema ? { "@id": `${currentUrl}/#breadcrumb` } : undefined,
        "inLanguage": activeLanguage.toLowerCase(),
        "publisher": { "@id": `${siteUrl}/#organization` }
    };

    return (
        <Helmet>
            {/* Standard Meta Tags */}
            <html lang={activeLanguage.toLowerCase()} dir={activeLanguage === 'Ar' ? 'rtl' : 'ltr'} />
            <title>{fullTitle}</title>
            <meta name="description" content={description || defaultDescription} />
            <meta name="keywords" content={keywords || defaultKeywords} />
            <link rel="canonical" href={currentUrl} />
            <meta name="robots" content={noindex ? "noindex, nofollow" : "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1"} />
            <meta name="googlebot" content={noindex ? "noindex, nofollow" : "index, follow"} />
            <meta name="bingbot" content={noindex ? "noindex, nofollow" : "index, follow"} />

            {/* Language Hreflang Tags */}
            {languages.map((lang) => {
                const l = lang.toLowerCase();
                // For the default language (Ar), we use the clean URL as the primary version
                const langUrl = `${siteUrl}${currentPath}${l === 'ar' ? '' : `?lang=${l}`}`;
                return (
                    <link
                        key={lang}
                        rel="alternate"
                        hrefLang={l}
                        href={langUrl}
                    />
                );
            })}
            <link rel="alternate" hrefLang="x-default" href={`${siteUrl}${currentPath}`} />

            {/* Verification Tags */}
            <meta name="yandex-verification" content="ac2a90c617042393" />
            <meta name="google-site-verification" content="fdb209a1-e2af-4943-bb98-e4848a566343" />

            {/* Geo Tags */}
            <meta name="geo.region" content="TR-34" />
            <meta name="geo.placename" content="Istanbul" />
            <meta name="geo.position" content="41.0756;28.6926" />
            <meta name="ICBM" content="41.0756, 28.6926" />

            {/* Open Graph / Facebook */}
            <meta property="og:type" content={type} />
            <meta property="og:url" content={currentUrl} />
            <meta property="og:title" content={fullTitle} />
            <meta property="og:description" content={description || defaultDescription} />
            <meta property="og:image" content={image || defaultImage} />
            <meta property="og:image:alt" content={fullTitle} />
            <meta property="og:image:width" content="1200" />
            <meta property="og:image:height" content="630" />
            <meta property="og:site_name" content={siteName} />
            <meta property="og:locale" content={languageLocales[activeLanguage]} />

            {/* Twitter */}
            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:url" content={currentUrl} />
            <meta name="twitter:title" content={fullTitle} />
            <meta name="twitter:description" content={description || defaultDescription} />
            <meta name="twitter:image" content={image || defaultImage} />
            <meta name="twitter:image:alt" content={fullTitle} />

            {/* PWA / App Meta */}
            <meta name="theme-color" content="#14b8a6" />
            <meta name="mobile-web-app-capable" content="yes" />
            <meta name="apple-mobile-web-app-status-bar-style" content="default" />
            <meta name="apple-mobile-web-app-title" content={siteName} />

            {/* Structured Data */}
            <script type="application/ld+json">{JSON.stringify(webPageSchema)}</script>
            {isHomePage && (
                <>
                    <script type="application/ld+json">{JSON.stringify(organizationSchema)}</script>
                    <script type="application/ld+json">{JSON.stringify(websiteSchema)}</script>
                </>
            )}
            {breadcrumbSchema && (
                <script type="application/ld+json">
                    {JSON.stringify({
                        ...breadcrumbSchema,
                        "@id": `${currentUrl}/#breadcrumb`
                    })}
                </script>
            )}
            {additionalSchema && (
                Array.isArray(additionalSchema)
                    ? additionalSchema.map((schema, i) => (
                        <script key={i} type="application/ld+json">{JSON.stringify(schema)}</script>
                    ))
                    : <script type="application/ld+json">{JSON.stringify(additionalSchema)}</script>
            )}
        </Helmet>
    );
};

export default SEO;



