import React, { useState } from 'react';
import { Expand, Sparkles } from 'lucide-react';
import type { PhotoMemory } from '../config/birthdayConfig';

interface GalleryShowcaseOverlayProps {
  mode: 'hero' | 'grid';
  photos: PhotoMemory[];
  onSelectPhoto: (photoId: string) => void;
  onSwitchMode: (mode: '3d' | 'hero' | 'grid') => void;
}

export const GalleryShowcaseOverlay: React.FC<GalleryShowcaseOverlayProps> = ({
  mode,
  photos,
  onSelectPhoto,
  onSwitchMode,
}) => {
  const heroPhoto = photos.find((p) => p.isHero) ?? photos[0];
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 8, ry: nx * 10 });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  if (mode === 'hero' && heroPhoto) {
    return (
      <div className="pointer-events-auto flex-1 min-h-0 flex items-center justify-center w-full overflow-y-auto luxury-scroll py-2 px-1 sm:px-4">
        <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-[minmax(0,360px)_1fr] gap-6 md:gap-10 items-center bg-[#23140E]/88 border border-[#D6A84B]/28 rounded-2xl p-4 sm:p-7 shadow-[0_24px_70px_rgba(0,0,0,0.65)] animate-hero-reveal">
          {/* Cinematic Hero Portrait Frame with subtle interactive 3D tilt */}
          <div className="perspective-stage flex justify-center">
            <button
              type="button"
              onClick={() => onSelectPhoto(heroPhoto.id)}
              onPointerMove={handleHeroPointerMove}
              onPointerLeave={resetTilt}
              aria-label={`Open ${heroPhoto.caption} fullscreen`}
              style={{
                transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                transition: tilt.rx === 0 && tilt.ry === 0 ? 'transform 0.55s cubic-bezier(0.16, 1, 0.3, 1)' : 'transform 0.08s linear',
              }}
              className="group relative w-full max-w-[320px] sm:max-w-[350px] p-2.5 sm:p-3 bg-gradient-to-br from-[#593820] via-[#3A2215] to-[#26160E] border border-[#D6A84B]/70 rounded-sm shadow-[0_20px_55px_rgba(0,0,0,0.75)] cursor-pointer text-left"
            >
              {/* Sculpted royal gold corner accents */}
              <span aria-hidden="true" className="absolute -top-0.5 -left-0.5 w-3.5 h-3.5 border-t-2 border-l-2 border-[#F4D58A]" />
              <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 border-t-2 border-r-2 border-[#F4D58A]" />
              <span aria-hidden="true" className="absolute -bottom-0.5 -left-0.5 w-3.5 h-3.5 border-b-2 border-l-2 border-[#F4D58A]" />
              <span aria-hidden="true" className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 border-b-2 border-r-2 border-[#F4D58A]" />

              <div className="relative w-full aspect-[3/4] overflow-hidden border border-[#D6A84B]/45 bg-[#1B100B]">
                <img
                  src={heroPhoto.src}
                  alt={heroPhoto.caption}
                  className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#1A0E0A]/75 via-transparent to-transparent pointer-events-none" />
                <span className="absolute bottom-2.5 right-2.5 inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#21130E]/82 border border-[#D6A84B]/55 text-[#F4D58A] opacity-90 group-hover:opacity-100 transition-opacity">
                  <Expand className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          </div>

          {/* Editorial caption & direct navigation */}
          <div className="flex flex-col items-center md:items-start text-center md:text-left min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.22em] uppercase text-[#D6A84B] mb-2">
              <Sparkles className="w-3 h-3" />
              <span>{heroPhoto.title}</span>
            </p>
            <h3 className="font-display text-3xl sm:text-5xl font-medium gold-text leading-[1.08] text-balance">
              {heroPhoto.caption}
            </h3>
            <p className="mt-2 text-sm text-[#F4D58A]/90 tracking-wide">
              {heroPhoto.dateLabel}
            </p>
            <div className="w-20 h-px gold-rule my-5" />

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 mb-6">
              <button
                type="button"
                onClick={() => onSelectPhoto(heroPhoto.id)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-[#D6A84B] text-[#21130E] hover:bg-[#F4D58A] transition-colors cursor-pointer min-h-[42px]"
              >
                <Expand className="w-3.5 h-3.5" />
                <span>Inspect Full Portrait</span>
              </button>
              <button
                type="button"
                onClick={() => onSwitchMode('grid')}
                className="px-4 py-2.5 text-xs font-medium rounded-lg border border-[#D6A84B]/40 bg-[#382317]/85 text-[#FFF1D6] hover:border-[#F4D58A] hover:text-[#F4D58A] transition-colors cursor-pointer min-h-[42px]"
              >
                Browse All {photos.length} Photos
              </button>
            </div>

            {/* Thumbnail strip of all uploaded photographs */}
            <div className="w-full">
              <p className="text-[11px] tracking-[0.16em] uppercase text-[#CEBC9E]/75 mb-2.5">
                All {photos.length} Photographs
              </p>
              <div className="flex items-center justify-center md:justify-start gap-2 overflow-x-auto pb-1 luxury-scroll">
                {photos.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPhoto(p.id)}
                    aria-label={`View ${p.title}: ${p.caption}`}
                    className={`relative shrink-0 w-12 sm:w-14 aspect-[3/4] rounded-sm overflow-hidden border transition-transform duration-300 hover:-translate-y-0.5 cursor-pointer ${
                      p.id === heroPhoto.id
                        ? 'border-[#F4D58A] ring-1 ring-[#D6A84B]/60'
                        : 'border-[#D6A84B]/32 hover:border-[#F4D58A]'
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
      </div>
    );
  }

  // Responsive 3D-framed grid of all uploaded photographs (exact 3:4 portrait aspect ratio)
  return (
    <div className="pointer-events-auto flex-1 min-h-0 w-full max-w-6xl mx-auto overflow-y-auto luxury-scroll py-2 px-1 sm:px-3">
      <div className="perspective-stage grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5 pb-4">
        {photos.map((photo, idx) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => onSelectPhoto(photo.id)}
            style={{ animationDelay: `${idx * 65}ms` }}
            className="group relative flex flex-col text-left rounded-lg bg-[#2B1A12]/92 border border-[#D6A84B]/30 p-2 sm:p-2.5 shadow-[0_14px_38px_rgba(0,0,0,0.55)] transition-all duration-500 hover:-translate-y-1.5 hover:border-[#F4D58A]/75 hover:shadow-[0_22px_50px_rgba(0,0,0,0.72)] cursor-pointer animate-card-reveal"
          >
            {/* Dark walnut inner molding + royal gold fillet */}
            <div className="relative w-full aspect-[3/4] overflow-hidden rounded-sm bg-[#1A0E0A] border border-[#D6A84B]/48">
              <img
                src={photo.src}
                alt={photo.caption}
                loading="lazy"
                className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]"
              />
              {photo.isHero && (
                <span className="absolute top-2 left-2 px-2 py-0.5 text-[10px] tracking-[0.14em] uppercase font-medium bg-[#21130E]/86 text-[#F4D58A] border border-[#D6A84B]/55 rounded-sm">
                  Hero
                </span>
              )}
              <span className="absolute bottom-2 right-2 inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#21130E]/80 border border-[#D6A84B]/45 text-[#F4D58A] opacity-0 group-hover:opacity-100 transition-opacity">
                <Expand className="w-3 h-3" />
              </span>
            </div>

            <div className="pt-2.5 px-1 pb-0.5">
              <p className="text-[10px] tracking-[0.16em] uppercase text-[#D6A84B] tabular-nums">
                {photo.title}
              </p>
              <p className="mt-0.5 font-display text-base sm:text-lg leading-snug text-[#FFF1D6] line-clamp-2">
                {photo.caption}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
