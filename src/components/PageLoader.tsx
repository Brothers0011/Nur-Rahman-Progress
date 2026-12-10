import React from 'react';
import { isIOS } from '@/utils/deviceDetection';

const PageLoader = () => {
  const ios = isIOS();

  return (
    <div className={`flex items-center justify-center min-h-screen fixed inset-0 z-[9999] ${ios ? 'bg-[#0a0e14]' : 'hero-gradient bg-background'}`}>
      <div className="relative w-[166px] h-[166px] md:w-[208px] md:h-[208px] flex items-center justify-center">
        {/* Subtle static inner ring */}
        <div className="absolute inset-0 border border-primary/10 rounded-full"></div>
        
        {/* Animated Spinning outer Ring with Glow */}
        <div className={`absolute -inset-2.5 border-2 border-t-primary border-r-transparent border-b-transparent border-l-transparent rounded-full ${ios ? '' : 'animate-spin'} filter drop-shadow-[0_0_8px_rgba(20,184,166,0.4)]`}></div>
        
        {/* Animated Pulsing Logo with POP effect */}
        <div className="w-[154px] h-[154px] md:w-[221px] md:h-[221px] flex items-center justify-center">
          <img 
            src="/media/Nur-Rahman-md.webp" 
            alt="Loading" 
            className={`w-full h-full object-contain brightness-110 drop-shadow-[0_0_15px_rgba(20,184,166,0.2)] ${ios ? '' : 'animate-pulse'}`} 
          />
        </div>
      </div>
    </div>
  );
};

export default PageLoader;
