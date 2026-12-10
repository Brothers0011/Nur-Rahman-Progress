import React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { Button } from '@/components/ui/button';
import { ArrowRight, Sparkles } from 'lucide-react';

const CTASection = () => {
    const { t, language } = useLanguage();

    return (
        <section className="py-20 relative overflow-hidden">
            <div className="container mx-auto px-4">
                <div className="relative z-10 bg-primary/10 rounded-[3rem] p-12 md:p-20 overflow-hidden border border-primary/20">
                    {/* Background shapes */}
                    <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 w-[500px] h-[500px] bg-primary/20 rounded-full blur-[100px]"></div>
                    <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/4 w-[500px] h-[500px] bg-secondary/20 rounded-full blur-[100px]"></div>

                    <div className="relative z-10 text-center max-w-3xl mx-auto space-y-8">
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/20 text-primary font-semibold text-sm animate-pulse">
                            <Sparkles className="w-4 h-4" />
                            <span>{t('joinUsNow')}</span>
                        </div>

                        <h2 className="text-4xl md:text-6xl font-extrabold font-ibm leading-tight">
                            {t('ctaTitle')}
                        </h2>

                        <p className="text-xl text-muted-foreground">
                            {t('centerDescription')}
                        </p>

                        <div className="pt-8">
                            <Button size="lg" className="h-16 px-10 rounded-2xl text-lg font-bold group" asChild>
                                <a href="/about#social-media-section">
                                    {t('contactBtn')}
                                    <ArrowRight className={`h-5 w-5 transition-transform ms-1.5 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 rtl:rotate-180`} />
                                </a>
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default CTASection;
