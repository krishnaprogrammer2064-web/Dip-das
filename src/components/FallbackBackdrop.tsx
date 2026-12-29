import React from 'react';

interface FallbackBackdropProps {
  message?: string;
}

export const FallbackBackdrop: React.FC<FallbackBackdropProps> = ({
  message = 'Preparing your celebration stage...',
}) => (
  <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-[#21130E] via-[#382317] to-[#21130E] text-center p-6">
    <div className="w-16 h-16 rounded-full border border-[#D6A84B]/45 flex items-center justify-center mb-5">
      <span className="font-display text-2xl text-[#F4D58A]">D</span>
    </div>
    <p className="font-display italic text-2xl text-[#FFF1D6]">{message}</p>
    <p className="mt-2 text-xs text-[#CEBC9E]">
      Interactive 3D visuals automatically adapt to your device.
    </p>
  </div>
);
