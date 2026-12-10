import React from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { motion } from 'framer-motion';

const EducationPhilosophy = () => {
    const { t } = useLanguage();

    return (
        <section className="py-20">
            <div className="container mx-auto px-4">
                <div className="flex flex-col lg:flex-row items-center gap-12">
                    <motion.div
                        initial={{ opacity: 0, x: -50 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6 }}
                        className="lg:w-1/2 space-y-4 md:space-y-6 text-center lg:text-start"
                    >
                        <h2 className="text-2xl sm:text-3xl md:text-5xl font-bold font-ibm leading-tight">
                            {t('philosophyTitle')}
                        </h2>
                        <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
                            {t('philosophyDesc')}
                        </p>
                        <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 py-4">
                            <div className="flex -space-x-3 rtl:space-x-reverse">
                                {[1, 2, 3, 4].map((i) => (
                                    <div key={i} className="w-10 h-10 md:w-12 md:h-12 rounded-full border-4 border-background bg-muted flex items-center justify-center overflow-hidden">
                                        <img
                                            src="/media/Nur-Rahman.webp"
                                            alt="Nur Rahman Logo"
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                ))}
                            </div>
                            <div className="text-sm">
                                <span className="font-bold text-primary text-base">+65</span>
                                <span className="text-muted-foreground ml-1 rtl:mr-1">{t('registeredStudent')}</span>
                            </div>
                        </div>
                    </motion.div>
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6, delay: 0.2 }}
                        className="lg:w-1/2 relative"
                    >
                        <div className="relative z-10 transition-transform duration-700 hover:scale-105">
                            <img
                                src="/media/Nur-Rahman.webp"
                                alt="Nur Rahman Foundation Logo"
                                className="w-full h-auto drop-shadow-2xl"
                                loading="lazy"
                                width="500"
                                height="500"
                            />
                        </div>
                        <div className="absolute -top-6 -right-6 w-32 h-32 bg-primary/20 rounded-full blur-3xl"></div>
                        <div className="absolute -bottom-6 -left-6 w-48 h-48 bg-secondary/20 rounded-full blur-3xl"></div>
                    </motion.div>
                </div>
            </div>
        </section>
    );
};

export default EducationPhilosophy;

