import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ImagePlus, X } from 'lucide-react';
import type { PhotoMemory } from '../config/birthdayConfig';

interface PhotoLightboxModalProps {
  photos: PhotoMemory[];
  activeId: string | null;
  onClose: () => void;
  onSelect: (id: string) => void;
  onOpenCustomize: (photoId: string) => void;
}

export const PhotoLightboxModal: React.FC<PhotoLightboxModalProps> = ({
  photos,
  activeId,
  onClose,
  onSelect,
  onOpenCustomize,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const index = photos.findIndex((p) => p.id === activeId);
  const photo = index >= 0 ? photos[index] : null;

  useEffect(() => {
    setImgFailed(false);
  }, [activeId, photo?.src]);

  useEffect(() => {
    if (!photo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        const next = photos[(index + 1) % photos.length];
        onSelect(next.id);
      }
      if (e.key === 'ArrowLeft') {
        const prev = photos[(index - 1 + photos.length) % photos.length];
        onSelect(prev.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [photo, index, photos, onClose, onSelect]);

  if (!photo) return null;

  const goPrev = () => onSelect(photos[(index - 1 + photos.length) % photos.length].id);
  const goNext = () => onSelect(photos[(index + 1) % photos.length].id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#140B08]/92 p-4 sm:p-6 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={`Memory ${String(photo.slot).padStart(2, '0')} — ${photo.title}`}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-[#2E1C12] border border-[#D6A84B]/35 rounded-xl overflow-hidden shadow-2xl animate-gentle-scale"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#D6A84B]/18">
          <div className="flex items-center gap-2 text-xs text-[#CEBC9E] tabular-nums">
            <span className="text-[#F4D58A] font-medium">
              Memory {String(photo.slot).padStart(2, '0')} of {String(photos.length).padStart(2, '0')}
            </span>
            <span aria-hidden="true">·</span>
            <span>{photo.aspectHint === 'portrait' ? 'Portrait Frame' : 'Landscape Frame'}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenCustomize(photo.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#F4D58A] border border-[#D6A84B]/35 rounded-md hover:bg-[#593820]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>Replace Photo</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close memory view"
              className="inline-flex items-center justify-center w-9 h-9 text-[#FFF1D6]/80 hover:text-[#FFF1D6] border border-[#D6A84B]/18 rounded-md hover:bg-[#593820]/50 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Image canvas supporting both portrait and landscape naturally without cropping */}
        <div className="perspective-stage relative flex items-center justify-center bg-[#1C100B] min-h-[280px] max-h-[60vh] p-4 sm:p-7">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous photo"
            className="absolute left-3 sm:left-4 z-10 inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#382317]/92 border border-[#D6A84B]/32 text-[#FFF1D6] hover:border-[#F4D58A] hover:text-[#F4D58A] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {photo.src && !imgFailed ? (
            <div
              key={photo.id}
              className="relative p-2.5 bg-gradient-to-br from-[#593820] via-[#3A2215] to-[#26160E] border border-[#D6A84B]/70 rounded-sm shadow-2xl animate-card-reveal"
            >
              <span aria-hidden="true" className="absolute -top-0.5 -left-0.5 w-3 h-3 border-t-2 border-l-2 border-[#F4D58A]" />
              <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 w-3 h-3 border-t-2 border-r-2 border-[#F4D58A]" />
              <span aria-hidden="true" className="absolute -bottom-0.5 -left-0.5 w-3 h-3 border-b-2 border-l-2 border-[#F4D58A]" />
              <span aria-hidden="true" className="absolute -bottom-0.5 -right-0.5 w-3 h-3 border-b-2 border-r-2 border-[#F4D58A]" />
              <img
                src={photo.src}
                alt={photo.caption}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="max-h-[50vh] w-auto max-w-full object-contain border border-[#D6A84B]/40"
              />
            </div>
          ) : (
            <div className="w-full max-w-md aspect-[4/3] sm:aspect-[16/11] flex flex-col items-center justify-center text-center px-8 py-10 border-[6px] border-[#593820] outline outline-1 outline-[#D6A84B]/55 rounded-sm bg-gradient-to-br from-[#382317] via-[#2B1A12] to-[#21130E]">
              <div className="w-16 h-16 rounded-full border border-[#D6A84B]/48 flex items-center justify-center mb-5">
                <span className="font-display text-2xl text-[#F4D58A] tabular-nums">
                  {String(photo.slot).padStart(2, '0')}
                </span>
              </div>
              <p className="text-xs tracking-[0.2em] uppercase text-[#D6A84B] mb-2">
                {photo.title}
              </p>
              <p className="font-display italic text-2xl text-[#FFF1D6] leading-snug mb-3 text-balance">
                {photo.caption}
              </p>
              <p className="text-xs text-[#CEBC9E]/82">
                Click Replace Photo above to upload a photograph for this frame.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={goNext}
            aria-label="Next photo"
            className="absolute right-3 sm:right-4 z-10 inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#382317]/92 border border-[#D6A84B]/32 text-[#FFF1D6] hover:border-[#F4D58A] hover:text-[#F4D58A] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Caption footer + quick thumbnail strip */}
        <div className="px-5 sm:px-6 py-4 border-t border-[#D6A84B]/18 text-center">
          <h3 className="font-display text-2xl sm:text-[26px] text-[#FFF1D6] leading-snug text-balance">
            {photo.caption}
          </h3>
          <p className="mt-1 text-xs text-[#CEBC9E]/80">
            {photo.title} · {photo.dateLabel}
          </p>
          <div className="mt-3.5 flex items-center justify-center gap-2 overflow-x-auto pb-0.5 luxury-scroll">
            {photos.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelect(p.id)}
                aria-label={`Select ${p.title}`}
                className={`shrink-0 w-9 sm:w-10 aspect-[3/4] rounded-sm overflow-hidden border transition-all cursor-pointer ${
                  p.id === photo.id
                    ? 'border-[#F4D58A] scale-105 ring-1 ring-[#D6A84B]/60'
                    : 'border-[#D6A84B]/28 opacity-70 hover:opacity-100 hover:border-[#D6A84B]'
                }`}
              >
                <img
                  src={p.src}
                  alt={p.caption}
                  className="w-full h-full object-cover object-top"
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
