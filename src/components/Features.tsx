import React from 'react';
import { BookOpen, Book, ShieldCheck } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import { motion } from 'framer-motion';

const Features = () => {
    const { t } = useLanguage();

    const features = [
        {
            title: t('feature1Title'),
            desc: t('feature1Desc'),
            icon: <BookOpen className="w-8 h-8" />,
        },
        {
            title: t('feature2Title'),
            desc: t('feature2Desc'),
            icon: <Book className="w-8 h-8" />,
        },
        {
            title: t('feature3Title'),
            desc: t('feature3Desc'),
            icon: <ShieldCheck className="w-8 h-8" />,
        },
    ];

    return (
        <section className="py-20 relative overflow-hidden">
            <div className="container mx-auto px-4">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                    className="text-center mb-16"
                >
                    <h2 className="text-3xl md:text-4xl font-bold font-ibm mb-4">
                        {t('featuresTitle')}
                    </h2>
                    <div className="w-24 h-1 bg-primary mx-auto rounded-full"></div>
                </motion.div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                    {features.map((feature, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: index * 0.1 }}
                            className={`${index === 2 ? 'sm:col-span-2 lg:col-span-1' : ''} p-6 md:p-8 rounded-2xl md:rounded-3xl bg-card border border-border shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-300 group`}
                        >
                            <div className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-6 group-hover:bg-primary transition-colors duration-300">
                                <div className="text-primary group-hover:text-white transition-colors duration-300">
                                    {feature.icon}
                                </div>
                            </div>
                            <h3 className="text-lg md:text-xl font-bold mb-3 md:mb-4 font-ibm">
                                {feature.title}
                            </h3>
                            <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
                                {feature.desc}
                            </p>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Features;
