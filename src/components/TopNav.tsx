import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import type { SceneId } from '../config/birthdayConfig';

interface TopNavProps {
  activeScene: SceneId;
  musicPlaying: boolean;
  isMuted: boolean;
  onNavigate: (scene: SceneId) => void;
  onToggleAudio: () => void;
}

const NAV_ITEMS: Array<{ label: string; target: SceneId; matches: SceneId[] }> = [
  { label: 'Gift', target: 'intro', matches: ['intro', 'story', 'reveal'] },
  { label: 'Memories', target: 'gallery', matches: ['gallery', 'universe'] },
  { label: 'Wishes', target: 'wishes', matches: ['cake', 'wishes'] },
  { label: 'Letter', target: 'letter', matches: ['letter'] },
  { label: 'Finale', target: 'finale', matches: ['finale'] },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeScene,
  musicPlaying,
  isMuted,
  onNavigate,
  onToggleAudio,
}) => {
  const audioActive = musicPlaying && !isMuted;

  return (
    <header className="fixed top-0 inset-x-0 z-30 flex items-center justify-between gap-4 sm:gap-8 px-4 sm:px-8 h-14 sm:h-16 bg-gradient-to-b from-[#21130E]/92 via-[#21130E]/55 to-transparent pointer-events-none">
      {/* Zone 1: Single-line display wordmark */}
      <button
        type="button"
        onClick={() => onNavigate('intro')}
        className="pointer-events-auto font-display text-xl sm:text-2xl font-semibold tracking-wide text-[#FFF1D6] hover:text-[#F4D58A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        Dip Das
      </button>

      {/* Zone 2: 5 concise single-line nav links */}
      <nav
        aria-label="Birthday chapters"
        className="hidden md:flex items-center gap-7 pointer-events-auto"
      >
        {NAV_ITEMS.map((item) => {
          const active = item.matches.includes(activeScene);
          return (
            <button
              key={item.target}
              type="button"
              onClick={() => onNavigate(item.target)}
              className={`relative py-1 text-xs font-medium tracking-[0.06em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'text-[#F4D58A]' : 'text-[#FFF1D6]/78 hover:text-[#FFF1D6]'
              }`}
            >
              {item.label}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 -bottom-0.5 h-[1px] bg-[#D6A84B]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single primary action button (Audio control) */}
      <button
        type="button"
        onClick={onToggleAudio}
        aria-label={audioActive ? 'Mute music' : 'Play music'}
        className="pointer-events-auto inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs font-medium rounded-md border border-[#D6A84B]/38 bg-[#382317]/90 text-[#FFF1D6] hover:border-[#F4D58A] hover:text-[#F4D58A] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
      >
        {audioActive ? <Volume2 className="w-3.5 h-3.5 text-[#D6A84B]" /> : <VolumeX className="w-3.5 h-3.5 text-[#CEBC9E]" />}
        <span>{audioActive ? 'Sound On' : 'Play Music'}</span>
      </button>
    </header>
  );
};
