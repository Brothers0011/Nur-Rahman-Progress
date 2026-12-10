import React from 'react';
import { SA, US, TR, DE, RU } from 'country-flag-icons/react/3x2';

const FlagContainer = ({ children }: { children: React.ReactNode }) => (
  <div className="w-[24px] h-[16px] overflow-hidden rounded-[2px] shadow-[0_1px_3px_rgba(0,0,0,0.5)] shrink-0 flex items-center justify-center bg-transparent relative">
    {children}
    {/* Highlight overlay for premium feel */}
    <div className="absolute inset-0 pointer-events-none rounded-[2px] border border-white/10" />
  </div>
);

export const FlagAr = () => (
  <FlagContainer>
    <SA className="w-full h-full object-cover" />
  </FlagContainer>
);

export const FlagEn = () => (
  <FlagContainer>
    <US className="w-full h-full object-cover" />
  </FlagContainer>
);

export const FlagTr = () => (
  <FlagContainer>
    <TR className="w-full h-full object-cover" />
  </FlagContainer>
);

export const FlagDe = () => (
  <FlagContainer>
    <DE className="w-full h-full object-cover" />
  </FlagContainer>
);

export const FlagRu = () => (
  <FlagContainer>
    <RU className="w-full h-full object-cover" />
  </FlagContainer>
);
