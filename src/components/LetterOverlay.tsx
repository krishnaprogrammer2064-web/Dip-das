import React from 'react';
import { Pencil, X } from 'lucide-react';

interface LetterOverlayProps {
  open: boolean;
  salutation: string;
  paragraphs: string[];
  closing: string;
  signature: string;
  onClose: () => void;
  onContinue: () => void;
  onEditLetter: () => void;
}

export const LetterOverlay: React.FC<LetterOverlayProps> = ({
  open,
  salutation,
  paragraphs,
  closing,
  signature,
  onClose,
  onContinue,
  onEditLetter,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#140B08]/78 p-4 sm:p-6 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Secret Letter from Krishna"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[82vh] flex flex-col bg-[#FFF1D6] text-[#2A180F] rounded-lg shadow-2xl border border-[#D6A84B]/70 overflow-hidden animate-gentle-scale"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle royal gold & warm amber top hairline */}
        <div className="h-1 w-full bg-gradient-to-r from-[#593820] via-[#D6A84B] to-[#B87525]" />

        {/* Header */}
        <div className="flex items-center justify-between px-6 sm:px-9 pt-5 pb-3 border-b border-[#D6A84B]/32 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#382317] border border-[#D6A84B] flex items-center justify-center">
              <span className="font-display text-sm font-semibold text-[#F4D58A]">K</span>
            </div>
            <span className="text-xs font-medium tracking-[0.14em] uppercase text-[#593820]">
              Personal Letter
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onEditLetter}
              aria-label="Edit letter"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#593820] hover:bg-[#593820]/10 rounded-md transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Edit</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close letter"
              className="inline-flex items-center justify-center w-8 h-8 text-[#593820] hover:bg-[#593820]/10 rounded-md transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable handwritten-style cream parchment content */}
        <div className="flex-1 overflow-y-auto luxury-scroll px-6 sm:px-10 py-6 sm:py-8 space-y-4">
          <p
            className="font-display italic text-3xl text-[#382317] animate-fade-rise"
            style={{ animationDelay: '80ms' }}
          >
            {salutation}
          </p>

          {paragraphs.map((text, idx) => (
            <p
              key={idx}
              className="font-display italic text-[21px] sm:text-[23px] leading-[1.55] text-[#2D1B11] animate-fade-rise"
              style={{ animationDelay: `${160 + idx * 110}ms` }}
            >
              {text}
            </p>
          ))}

          <div
            className="pt-5 animate-fade-rise"
            style={{ animationDelay: `${160 + paragraphs.length * 110}ms` }}
          >
            <p className="font-display italic text-xl text-[#593820]">{closing}</p>
            <p className="font-display font-semibold text-2xl sm:text-3xl text-[#382317] mt-1">
              {signature}
            </p>
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 sm:px-9 py-4 border-t border-[#D6A84B]/30 bg-[#F4E3C2] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-[#593820] hover:text-[#21130E] transition-colors cursor-pointer"
          >
            Fold Envelope
          </button>
          <button
            type="button"
            onClick={onContinue}
            className="px-5 py-2.5 text-xs font-semibold bg-[#382317] text-[#FFF1D6] rounded-md hover:bg-[#593820] transition-colors whitespace-nowrap cursor-pointer"
          >
            Explore Memory Universe
          </button>
        </div>
      </div>
    </div>
  );
};
