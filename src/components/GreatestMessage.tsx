import React from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/hooks/useLanguage';

const GreatestMessage = () => {
    const { language } = useLanguage();
    const isAr = language === 'Ar';

    const title = isAr ? 'أعظم رسالة' : 'The Greatest Message';
    const description = isAr
        ? "إن حفظ القرآن الكريم وتدارس علوم الدين ليس مجرد تحصيل معرفي، بل هو اتصال بأسمى رسالة عرفتها البشرية؛ الرسالة الخالدة التي تكفل الله عز وجل بحفظها في محكم تنزيله حين قال: 'إنا نحن نزلنا الذكر وإنا له لحافظون'. هي نور الله الذي لا ينطفئ، ومنار الهدى الذي أشرق في مكة واستفاض نوره ليغمر بقاع الأرض قاطبة، وستبقى هذه الرسالة محفوظة بحروفها ومعانيها، يتوارثها الأجيال بالحق والصدق إلى أن يرث الله الأرض ومن عليها، حاملةً قيم الحق والخير والجمال لكل العالمين."
        : "Memorizing the Holy Quran and studying religious sciences is not merely an intellectual pursuit, but a connection to the loftiest message known to humanity—the eternal message that Allah Almighty has undertaken to preserve, as He stated: 'Indeed, it is We who sent down the message and indeed, We will be its guardian.' It is the unquenchable light of Allah and the beacon of guidance that shone in Makkah and spread its radiance to encompass every corner of the earth. This message shall remain preserved in its letters and meanings, inherited by generations in truth and sincerity until Allah inherits the earth and all upon it, carrying the values of truth, goodness, and beauty to all the worlds.";

    return (
        <section className="py-24 relative overflow-hidden bg-transparent">
            <div className="container mx-auto px-4 lg:px-8">
                <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16 max-w-7xl mx-auto">
                    
                    {/* Header & Text Section */}
                    <motion.div
                        initial={{ opacity: 0, x: isAr ? 30 : -30 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className="flex-1 space-y-6 lg:mb-0 mb-8 text-center lg:text-start"
                    >
                        <div className="inline-block relative">
                            <h2 className="text-4xl md:text-5xl lg:text-6xl font-black font-ibm text-primary relative z-10 leading-tight">
                                {title}
                            </h2>
                            <motion.div 
                                initial={{ width: 0 }}
                                whileInView={{ width: '100%' }}
                                viewport={{ once: true }}
                                transition={{ duration: 1, delay: 0.5 }}
                                className="h-4 bg-primary/20 -mt-4 md:-mt-6 rounded-full relative z-0"
                            />
                        </div>
                        
                        <div className="relative group mt-6">
                            <div className="absolute -inset-1 bg-gradient-to-r from-primary/10 via-transparent to-primary/10 rounded-3xl blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
                            <blockquote className="relative p-6 md:p-8 leading-relaxed italic border-s-4 border-primary/30 rounded-3xl bg-secondary/5 backdrop-blur-sm">
                                <p className="text-lg md:text-2xl font-medium text-foreground/90 leading-extra-relaxed">
                                    "{description}"
                                </p>
                            </blockquote>
                        </div>
                    </motion.div>

                    {/* Authentic Regional Map (Seamless Faded Edges, Precise Geography & 3D Tilt) */}
                    <div 
                        className="flex-1 w-full max-w-xl lg:max-w-none relative aspect-square lg:aspect-[4/3] flex items-center justify-center rounded-xl overflow-hidden"
                        style={{
                            // Beautiful seamless fade out strictly contained within the box dimensions
                            WebkitMaskImage: 'radial-gradient(50% 50% at 50% 50%, rgba(0,0,0,1) 25%, rgba(0,0,0,0) 85%)',
                            maskImage: 'radial-gradient(50% 50% at 50% 50%, rgba(0,0,0,1) 25%, rgba(0,0,0,0) 85%)',
                            // Add 3D Depth
                            perspective: '1200px'
                        }}
                    >
                        
                        {/* 3D Tilted & Native Hi-Res Zoomed Container (Fixing GPU stretch pixelation) */}
                        <div 
                            className="absolute transition-transform duration-1000 ease-in-out"
                            style={{ 
                                // Native DOM scaling instead of `transform: scale()` ensures razor-sharp SVGs!
                                width: '280%',
                                aspectRatio: '1.8',
                                left: '50%',
                                top: '50%',
                                // Translate centers the geographical pivot, rotateX applies the inward tilt
                                // Panned slightly North (-31%) to keep Chechnya & Istanbul bright
                                transform: 'translate(-55%, -31%) rotateX(45deg)', 
                                transformOrigin: '55% 31%',
                                transformStyle: 'preserve-3d'
                            }}
                        >
                            {/* Realistic Static Map Mask */}
                            <div 
                                className="absolute inset-0 bg-primary opacity-30"
                                style={{ 
                                    WebkitMaskImage: 'url(/media/world-map.svg)', 
                                    WebkitMaskSize: 'contain', 
                                    WebkitMaskRepeat: 'no-repeat', 
                                    WebkitMaskPosition: 'center',
                                    maskImage: 'url(/media/world-map.svg)', 
                                    maskSize: 'contain', 
                                    maskRepeat: 'no-repeat', 
                                    maskPosition: 'center'
                                }}
                            />

                            {/* Interactive 3D Connection Layer Math-Aligned to World Map */}
                            <svg
                                viewBox="0 0 4378 2435"
                                className="absolute inset-0 w-full h-full text-primary z-10"
                                // Intense shadow to give the hologram elevation (scaled up for native DOM width)
                                style={{ filter: "drop-shadow(0px 60px 40px currentColor)" }}
                                xmlns="http://www.w3.org/2000/svg"
                            >
                                <defs>
                                    <linearGradient id="streamGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                                        <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
                                        <stop offset="50%" stopColor="currentColor" stopOpacity="1" />
                                        <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                                    </linearGradient>
                                </defs>

                                <g strokeLinecap="round">
                                    {/* Unmistakable Geographic Nodes */}
                                    {[
                                        { id: 'mecca', x: 2680, y: 900, main: true },     // Mecca/Riyadh (Center of Arabian Peninsula)
                                        { id: 'syria', x: 2635, y: 740 },                 // Damascus (Inland Syria)
                                        { id: 'chechnya', x: 2670, y: 590 },              // Grozny (Center of Caucasus Landmass)
                                        { id: 'turkey', x: 2550, y: 660 },                // Central Anatolia (Middle of Turkey)
                                        { id: 'spain', x: 2110, y: 650 },                 // Madrid/Toledo (Center of Iberian Peninsula)
                                        { id: 'maghreb', x: 2280, y: 780 },               // Central Algeria (Deep Inland Maghreb)
                                        { id: 'egypt', x: 2560, y: 840 }                  // Central Egypt (Deep Inland)
                                    ].map((node, i) => (
                                        <g key={node.id}>
                                            <motion.circle 
                                                cx={node.x} cy={node.y} 
                                                r={node.main ? 8 : 5} 
                                                fill="currentColor" 
                                                className="opacity-70"
                                                animate={{ opacity: [0.4, 1, 0.4], scale: [1, 1.8, 1] }} 
                                                transition={{ duration: 2 + (i % 2), repeat: Infinity, delay: i * 0.3 }} 
                                            />
                                            <circle cx={node.x} cy={node.y} r={node.main ? 3 : 2} fill="currentColor" />
                                        </g>
                                    ))}

                                    {/* Flowing 3D-effect Connection Arcs across the historical path */}
                                    {[
                                        { from: [2680, 900], to: [2635, 740], d: 4, delay: 0 },   // Mecca -> Syria
                                        { from: [2635, 740], to: [2670, 590], d: 5, delay: 0.5 }, // Syria -> Chechnya
                                        { from: [2670, 590], to: [2550, 660], d: 4.5, delay: 1 }, // Chechnya -> Turkey
                                        { from: [2550, 660], to: [2110, 650], d: 7, delay: 1.5 }, // Turkey -> Spain
                                        { from: [2110, 650], to: [2280, 780], d: 4.5, delay: 2 }, // Spain -> Maghreb
                                        { from: [2280, 780], to: [2560, 840], d: 5, delay: 2.5 }, // Maghreb -> Egypt
                                        { from: [2560, 840], to: [2680, 900], d: 4, delay: 3 },   // Egypt -> Mecca
                                    ].map((path, idx) => {
                                        const [x1, y1] = path.from;
                                        const [x2, y2] = path.to;
                                        const cx = (x1 + x2) / 2;
                                        const dist = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
                                        const cy = (y1 + y2) / 2 - (dist * 0.28); 
                                        const dPath = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
                                        const len = dist * 1.3;
                                        
                                        return (
                                            <g key={idx}>
                                                {/* Permanent Faint Track */}
                                                <path d={dPath} fill="none" stroke="currentColor" strokeWidth="1" className="opacity-10" />
                                                
                                                {/* Primary Energetic Flow (Comet Effect) */}
                                                <motion.path
                                                    d={dPath}
                                                    fill="none" 
                                                    stroke="url(#streamGrad)" 
                                                    strokeWidth="3"
                                                    strokeDasharray={`40 ${len}`}
                                                    initial={{ strokeDashoffset: len }}
                                                    animate={{ strokeDashoffset: -len }}
                                                    transition={{ 
                                                        duration: path.d, 
                                                        repeat: Infinity, 
                                                        ease: [0.4, 0, 0.2, 1], // Realistic acceleration/deceleration
                                                        delay: path.delay 
                                                    }}
                                                />

                                                {/* Secondary Faster Spark (Adding layers of depth) */}
                                                <motion.path
                                                    d={dPath}
                                                    fill="none" 
                                                    stroke="currentColor" 
                                                    strokeWidth="1.5"
                                                    className="opacity-40"
                                                    strokeDasharray={`2 ${len * 0.8}`}
                                                    initial={{ strokeDashoffset: len }}
                                                    animate={{ strokeDashoffset: -len }}
                                                    transition={{ 
                                                        duration: path.d * 0.7, 
                                                        repeat: Infinity, 
                                                        ease: "linear",
                                                        delay: path.delay + 0.5
                                                    }}
                                                />
                                            </g>
                                        );
                                    })}
                                </g>
                            </svg>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default GreatestMessage;
