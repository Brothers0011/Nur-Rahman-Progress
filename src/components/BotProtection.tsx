import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Turnstile from 'react-turnstile';
import { useLanguage } from '@/hooks/useLanguage';
import { ShieldCheck, Lock, AlertTriangle } from 'lucide-react';

const BotProtection = ({ children }: { children: React.ReactNode }) => {
    const [isBotChecked, setIsBotChecked] = useState(false);
    const { language } = useLanguage();

    useEffect(() => {
        // Check if user already verified in this session
        const verified = sessionStorage.getItem('bot_verified');
        if (verified === 'true') {
            setIsBotChecked(true);
        }
    }, []);

    const handleVerify = (token: string) => {
        if (token) {
            sessionStorage.setItem('bot_verified', 'true');
            setIsBotChecked(true);
        }
    };

    if (isBotChecked) {
        return <>{children}</>;
    }

    return (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center hero-gradient font-ibm overflow-hidden">
            {/* Background Orbs */}
            <div className="absolute top-1/4 -left-20 w-80 h-80 bg-primary/20 rounded-full blur-[120px] animate-pulse"></div>
            <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-primary/10 rounded-full blur-[120px] animate-pulse delay-1000"></div>

            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="relative z-10 max-w-lg w-full px-6"
            >
                <div className="bg-card/40 backdrop-blur-3xl border border-white/10 shadow-2xl rounded-[3rem] p-12 text-center overflow-hidden relative">
                    {/* Top Glow Overlay */}
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent"></div>

                    <div className="mb-8 flex justify-center">
                        <div className="relative">
                            <div className="absolute inset-0 bg-primary/20 rounded-full blur-2xl animate-pulse"></div>
                            <div className="relative p-6 bg-primary/10 rounded-full border border-primary/20">
                                <ShieldCheck className="w-16 h-16 text-primary" />
                            </div>
                        </div>
                    </div>

                    <h2 className="text-4xl font-extrabold text-foreground mb-4">
                        {language === 'Ar' ? 'تحقق من الهوية' : 'Identity Verification'}
                    </h2>

                    <p className="text-lg text-muted-foreground mb-12 leading-relaxed">
                        {language === 'Ar'
                            ? 'يرجى تأكيد هويتك للمتابعة. نستخدم هذا الإجراء لحماية الموقع من البوتات والهجمات الآلية.'
                            : 'Please confirm your identity to continue. We use this to protect our site from bots and automated attacks.'}
                    </p>

                    <div className="flex justify-center mb-8">
                        <div className="p-4 bg-white/5 rounded-3xl border border-white/10 shadow-inner">
                            <Turnstile
                                sitekey="0x4AAAAAACFMQRbKLvtDQNrP"
                                onSuccess={handleVerify}
                                theme="dark"
                                language={language.toLowerCase()}
                            />
                        </div>
                    </div>

                    <div className="pt-6 border-t border-white/5 flex items-center justify-center gap-2 text-sm text-muted-foreground/60">
                        <Lock className="w-4 h-4" />
                        <span>{language === 'Ar' ? 'اتصال آمن ومحميCloudflare' : 'Secure & Protected by Cloudflare'}</span>
                    </div>
                </div>

                {/* Branding Footer */}
                <div className="mt-8 text-center">
                    <p className="text-muted-foreground/40 font-inter tracking-[0.2em] text-xs uppercase">
                        Nur Rahman Foundation &copy; 2026
                    </p>
                </div>
            </motion.div>
        </div>
    );
};

export default BotProtection;

