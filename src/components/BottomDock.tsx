import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  List,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SCENE_ORDER, type SceneId } from '../config/birthdayConfig';

interface BottomDockProps {
  activeScene: SceneId;
  collapsed: boolean;
  musicPlaying: boolean;
  isMuted: boolean;
  volume: number;
  onToggleCollapse: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSelectScene: (scene: SceneId) => void;
  onToggleMusic: () => void;
  onToggleMute: () => void;
  onVolumeChange: (val: number) => void;
}

export const BottomDock: React.FC<BottomDockProps> = ({
  activeScene,
  collapsed,
  musicPlaying,
  isMuted,
  volume,
  onToggleCollapse,
  onPrev,
  onNext,
  onSelectScene,
  onToggleMusic,
  onToggleMute,
  onVolumeChange,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const currentIdx = SCENE_ORDER.findIndex((s) => s.id === activeScene);
  const currentMeta = SCENE_ORDER[currentIdx] ?? SCENE_ORDER[0];
  const isFirst = currentIdx <= 0;
  const isLast = currentIdx >= SCENE_ORDER.length - 1;

  return (
    <div className="fixed bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center max-w-[min(860px,94vw)] w-auto pointer-events-none">
      {/* Chapter jump drawer */}
      {!collapsed && menuOpen && (
        <div className="pointer-events-auto mb-2 w-[min(320px,90vw)] bg-[#2A1911]/96 border border-[#D6A84B]/32 rounded-lg p-2 shadow-2xl animate-gentle-scale">
          <div className="grid grid-cols-1 gap-0.5 max-h-[55vh] overflow-y-auto luxury-scroll">
            {SCENE_ORDER.map((item) => {
              const active = item.id === activeScene;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectScene(item.id);
                    setMenuOpen(false);
                  }}
                  className={`flex items-center justify-between px-3 py-2 text-xs rounded-md transition-colors cursor-pointer text-left ${
                    active
                      ? 'bg-[#D6A84B] text-[#21130E] font-semibold'
                      : 'text-[#FFF1D6]/88 hover:bg-[#593820]/55'
                  }`}
                >
                  <span>
                    <span className="tabular-nums opacity-75 mr-2">{item.number}.</span>
                    {item.title}
                  </span>
                  {active && <span className="text-[11px]">Current</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Collapse handle tab */}
      <button
        type="button"
        onClick={() => {
          setMenuOpen(false);
          onToggleCollapse();
        }}
        aria-label={collapsed ? 'Show controls' : 'Hide controls'}
        className="pointer-events-auto inline-flex items-center gap-1 px-3 py-1 mb-1 text-[11px] font-medium text-[#CEBC9E] hover:text-[#FFF1D6] bg-[#2A1911]/92 border border-[#D6A84B]/24 rounded-t-md rounded-b-sm transition-colors cursor-pointer whitespace-nowrap"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3 h-3 text-[#D6A84B]" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3 h-3 text-[#D6A84B]" />
            <span>Hide</span>
          </>
        )}
      </button>

      {/* Main single-row control dock (no backdrop-blur over WebGL) */}
      {!collapsed && (
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-3 px-2.5 sm:px-4 py-1.5 sm:py-2 bg-[#2A1911]/94 border border-[#D6A84B]/30 rounded-xl shadow-2xl">
          {/* Prev chapter */}
          <button
            type="button"
            onClick={onPrev}
            disabled={isFirst}
            aria-label="Previous chapter"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#FFF1D6] hover:bg-[#593820]/60 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* Current chapter selector */}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="inline-flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg hover:bg-[#593820]/55 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            aria-expanded={menuOpen}
            aria-label="Open chapter list"
          >
            <List className="w-3.5 h-3.5 text-[#D6A84B]" />
            <span className="text-xs font-medium text-[#FFF1D6] tabular-nums">
              <span className="text-[#F4D58A]">{currentMeta.number}</span>
              <span className="text-[#CEBC9E]/60 mx-1">/</span>
              <span className="text-[#CEBC9E]/80">09</span>
              <span className="hidden sm:inline text-[#CEBC9E]/45 mx-2">·</span>
              <span className="hidden sm:inline text-[#FFF1D6]">{currentMeta.title}</span>
            </span>
          </button>

          {/* Step progress ticks (desktop) */}
          <div className="hidden lg:flex items-center gap-1.5 px-1" aria-hidden="true">
            {SCENE_ORDER.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                tabIndex={-1}
                onClick={() => onSelectScene(s.id)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === currentIdx
                    ? 'w-5 bg-[#D6A84B]'
                    : idx < currentIdx
                      ? 'w-1.5 bg-[#B87525]'
                      : 'w-1.5 bg-[#FFF1D6]/20 hover:bg-[#FFF1D6]/40'
                }`}
              />
            ))}
          </div>

          {/* Next chapter */}
          <button
            type="button"
            onClick={onNext}
            disabled={isLast}
            aria-label="Next chapter"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#FFF1D6] hover:bg-[#593820]/60 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Hairline divider */}
          <span className="h-5 w-px bg-[#D6A84B]/24 mx-0.5 shrink-0" aria-hidden="true" />

          {/* Audio Play/Pause & Volume */}
          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={musicPlaying ? 'Pause music' : 'Play music'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#D6A84B] hover:bg-[#593820]/60 transition-colors cursor-pointer shrink-0"
          >
            {musicPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
            className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#CEBC9E] hover:text-[#FFF1D6] hover:bg-[#593820]/60 transition-colors cursor-pointer shrink-0"
          >
            {isMuted || volume === 0 ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={isMuted ? 0 : volume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            aria-label="Audio volume"
            className="hidden sm:block gold-slider w-16 md:w-20 cursor-pointer shrink-0"
          />
        </div>
      )}
    </div>
  );
};
