import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Gift,
  Heart,
  ImagePlus,
  LayoutGrid,
  Mail,
  RotateCcw,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  DEFAULT_BIRTHDAY_CONFIG,
  SCENE_ORDER,
  STORAGE_KEYS,
  type CustomOverrides,
  type PhotoMemory,
  type SceneId,
} from './config/birthdayConfig';
import { SoundEngine } from './audio/SoundEngine';
import { BirthdayStage } from './three/BirthdayStage';
import { TopNav } from './components/TopNav';
import { BottomDock } from './components/BottomDock';
import { PhotoLightboxModal } from './components/PhotoLightboxModal';
import { CustomizeModal } from './components/CustomizeModal';
import { LetterOverlay } from './components/LetterOverlay';
import { FallbackBackdrop } from './components/FallbackBackdrop';
import { GalleryShowcaseOverlay } from './components/GalleryShowcaseOverlay';

function loadOverrides(): CustomOverrides {
  try {
    const rawPhotos = window.localStorage.getItem(STORAGE_KEYS.photosOverride);
    const rawLetter = window.localStorage.getItem(STORAGE_KEYS.letterOverride);
    return {
      photos: rawPhotos ? JSON.parse(rawPhotos) : undefined,
      letterParagraphs: rawLetter ? JSON.parse(rawLetter) : undefined,
    };
  } catch {
    return {};
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<BirthdayStage | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);
  const giftTimerRef = useRef<number | null>(null);
  const letterTimerRef = useRef<number | null>(null);

  const [overrides, setOverrides] = useState<CustomOverrides>(() => loadOverrides());
  const [scene, setScene] = useState<SceneId>('intro');
  const [webglError, setWebglError] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  // Audio UI state
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.65);

  // Chapter-specific interactive states
  const [introStep, setIntroStep] = useState<0 | 1>(0);
  const [giftOpened, setGiftOpened] = useState(false);

  const [storyIndex, setStoryIndex] = useState(0);
  const [celebrationLaunched, setCelebrationLaunched] = useState(false);
  const [wishGranted, setWishGranted] = useState(false);

  const [poppedWishIds, setPoppedWishIds] = useState<string[]>([]);
  const [latestWishId, setLatestWishId] = useState<string | null>(null);

  const [envelopeOpened, setEnvelopeOpened] = useState(false);
  const [letterModalOpen, setLetterModalOpen] = useState(false);

  const [galleryActiveIndex, setGalleryActiveIndex] = useState(0);
  const [galleryViewMode, setGalleryViewMode] = useState<'3d' | 'hero' | 'grid'>('3d');
  const [lightboxPhotoId, setLightboxPhotoId] = useState<string | null>(null);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [customizeTab, setCustomizeTab] = useState<'photos' | 'letter'>('photos');
  const [customizePhotoId, setCustomizePhotoId] = useState<string | null>(null);

  // Derived merged config with user customizations
  const photos: PhotoMemory[] = useMemo(() => {
    const customMap = overrides.photos ?? {};
    return DEFAULT_BIRTHDAY_CONFIG.photos.map((base) => {
      const ov = customMap[base.id];
      if (!ov) return base;
      return {
        ...base,
        src: ov.dataUrl ?? base.src,
        title: ov.title ?? base.title,
        caption: ov.caption ?? base.caption,
        dateLabel: ov.dateLabel ?? base.dateLabel,
        aspectHint: ov.aspectHint ?? base.aspectHint,
      };
    });
  }, [overrides.photos]);

  const letterParagraphs = useMemo(
    () => overrides.letterParagraphs ?? DEFAULT_BIRTHDAY_CONFIG.secretLetterParagraphs,
    [overrides.letterParagraphs],
  );

  // Keep latest callbacks accessible to imperative Three.js stage
  const handlePopBalloon = useCallback((balloonId: string) => {
    const didPop = stageRef.current?.popWishBalloon(balloonId);
    if (!didPop) return;
    soundRef.current?.playBalloonPop();
    setPoppedWishIds((prev) => (prev.includes(balloonId) ? prev : [...prev, balloonId]));
    setLatestWishId(balloonId);
  }, []);

  const handleSelectPhoto = useCallback((photoId: string) => {
    soundRef.current?.playStoryChime();
    setLightboxPhotoId(photoId);
  }, []);

  const callbacksRef = useRef({ handlePopBalloon, handleSelectPhoto });
  callbacksRef.current = { handlePopBalloon, handleSelectPhoto };

  // Initialize SoundEngine & Three.js Stage once
  useEffect(() => {
    const sound = new SoundEngine();
    sound.setCustomMusicFile(DEFAULT_BIRTHDAY_CONFIG.musicFile);
    soundRef.current = sound;

    const mount = canvasMountRef.current;
    if (mount) {
      try {
        const stage = new BirthdayStage(mount, DEFAULT_BIRTHDAY_CONFIG, {
          onSelectPhoto: (id) => callbacksRef.current.handleSelectPhoto(id),
          onPopBalloon: (id) => callbacksRef.current.handlePopBalloon(id),
          onFireworkBurst: () => soundRef.current?.playFireworkPop(),
          onContextLost: () => setWebglError(true),
          onContextRestored: () => setWebglError(false),
        });
        stageRef.current = stage;
      } catch {
        setWebglError(true);
      }
    }

    return () => {
      if (giftTimerRef.current !== null) window.clearTimeout(giftTimerRef.current);
      if (letterTimerRef.current !== null) window.clearTimeout(letterTimerRef.current);
      stageRef.current?.dispose();
      stageRef.current = null;
      sound.dispose();
      soundRef.current = null;
    };
  }, []);

  // Push updated photos into the 3D gallery & memory universe
  useEffect(() => {
    stageRef.current?.updatePhotos(photos);
  }, [photos]);

  // Intro line reveal pause ("Hey, Dip Das..." -> "Krishna Has Something Special For You.")
  useEffect(() => {
    if (scene !== 'intro' || giftOpened) return;
    setIntroStep(0);
    const timer = window.setTimeout(() => setIntroStep(1), 1900);
    return () => window.clearTimeout(timer);
  }, [scene, giftOpened]);

  // Story gentle auto-advance timer (can also click manually)
  const totalStorySteps = DEFAULT_BIRTHDAY_CONFIG.storyMessages.length + 1;
  useEffect(() => {
    if (scene !== 'story') return;
    if (storyIndex >= totalStorySteps - 1) return;
    const timer = window.setTimeout(() => {
      setStoryIndex((i) => Math.min(totalStorySteps - 1, i + 1));
      soundRef.current?.playStoryChime();
    }, 3900);
    return () => window.clearTimeout(timer);
  }, [scene, storyIndex, totalStorySteps]);

  // Keyboard shortcut H to toggle bottom control dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Chapter navigation helper
  const goToScene = useCallback((next: SceneId) => {
    if (giftTimerRef.current !== null) {
      window.clearTimeout(giftTimerRef.current);
      giftTimerRef.current = null;
    }
    if (letterTimerRef.current !== null) {
      window.clearTimeout(letterTimerRef.current);
      letterTimerRef.current = null;
    }
    setScene(next);
    stageRef.current?.setScene(next);
    if (next === 'story') {
      setStoryIndex(0);
      soundRef.current?.setIntensity('warm');
    } else if (next === 'finale') {
      soundRef.current?.setIntensity('finale');
    } else if (next === 'reveal') {
      soundRef.current?.setIntensity('warm');
    } else {
      soundRef.current?.setIntensity('calm');
    }
    if (next !== 'letter') setLetterModalOpen(false);
    if (next !== 'gallery') setGalleryViewMode('3d');
  }, []);

  const currentSceneIdx = SCENE_ORDER.findIndex((s) => s.id === scene);
  const goPrevScene = () => {
    if (currentSceneIdx > 0) goToScene(SCENE_ORDER[currentSceneIdx - 1].id);
  };
  const goNextScene = () => {
    if (currentSceneIdx < SCENE_ORDER.length - 1) goToScene(SCENE_ORDER[currentSceneIdx + 1].id);
  };

  // Audio controls
  const ensureMusicStarted = () => {
    if (!soundRef.current) return;
    if (!soundRef.current.getState().isPlaying) {
      soundRef.current.startMusic();
      setMusicPlaying(true);
    }
  };

  const handleToggleMusic = () => {
    if (!soundRef.current) return;
    const playing = soundRef.current.toggleMusic();
    setMusicPlaying(playing);
    if (playing && isMuted) {
      soundRef.current.setMuted(false);
      setIsMuted(false);
    }
  };

  const handleTopAudioClick = () => {
    if (!soundRef.current) return;
    if (!musicPlaying) {
      soundRef.current.startMusic();
      soundRef.current.setMuted(false);
      setMusicPlaying(true);
      setIsMuted(false);
    } else {
      const nextMuted = !isMuted;
      soundRef.current.setMuted(nextMuted);
      setIsMuted(nextMuted);
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    soundRef.current?.setMuted(nextMuted);
    setIsMuted(nextMuted);
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    soundRef.current?.setVolume(val);
    if (val > 0 && isMuted) {
      soundRef.current?.setMuted(false);
      setIsMuted(false);
    }
  };

  // Scene interactions
  const handleOpenGift = () => {
    if (giftOpened) return;
    setGiftOpened(true);
    ensureMusicStarted();
    soundRef.current?.playGiftOpen();
    stageRef.current?.setGiftOpened(true);
    if (giftTimerRef.current !== null) window.clearTimeout(giftTimerRef.current);
    giftTimerRef.current = window.setTimeout(() => {
      giftTimerRef.current = null;
      goToScene('story');
    }, 2400);
  };

  const handleLaunchCelebration = () => {
    ensureMusicStarted();
    setCelebrationLaunched(true);
    soundRef.current?.playCelebrationBurst();
    stageRef.current?.triggerCelebrationBurst();
  };

  const handleMakeWish = () => {
    ensureMusicStarted();
    setWishGranted(true);
    soundRef.current?.playWishChime();
    stageRef.current?.setWishGranted(true);
  };

  const handleRelightCandles = () => {
    setWishGranted(false);
    stageRef.current?.setWishGranted(false);
  };

  const handleRestoreBalloons = () => {
    setPoppedWishIds([]);
    setLatestWishId(null);
    stageRef.current?.restoreWishBalloons();
  };

  const handleOpenLetter = () => {
    ensureMusicStarted();
    setEnvelopeOpened(true);
    soundRef.current?.playEnvelopeOpen();
    stageRef.current?.setEnvelopeOpened(true);
    if (letterTimerRef.current !== null) window.clearTimeout(letterTimerRef.current);
    letterTimerRef.current = window.setTimeout(() => {
      letterTimerRef.current = null;
      setLetterModalOpen(true);
    }, 1450);
  };

  const handleGalleryStep = (delta: number) => {
    setGalleryActiveIndex((prev) => {
      const next = (prev + delta + photos.length) % photos.length;
      stageRef.current?.focusGallerySlot(next);
      return next;
    });
  };

  const handleReplay = () => {
    if (giftTimerRef.current !== null) {
      window.clearTimeout(giftTimerRef.current);
      giftTimerRef.current = null;
    }
    if (letterTimerRef.current !== null) {
      window.clearTimeout(letterTimerRef.current);
      letterTimerRef.current = null;
    }
    soundRef.current?.playStoryChime();
    setGiftOpened(false);
    setIntroStep(0);
    setStoryIndex(0);
    setCelebrationLaunched(false);
    setWishGranted(false);
    setPoppedWishIds([]);
    setLatestWishId(null);
    setEnvelopeOpened(false);
    setLetterModalOpen(false);
    setGalleryActiveIndex(0);
    setGalleryViewMode('3d');
    stageRef.current?.resetAll();
    setScene('intro');
    soundRef.current?.setIntensity('calm');
  };

  // Customization persistence helpers
  const persistPhotos = (nextPhotos: NonNullable<CustomOverrides['photos']>) => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.photosOverride, JSON.stringify(nextPhotos));
    } catch {
      // Ignore quota exceeded gracefully
    }
  };

  const handleUpdatePhoto = (
    photoId: string,
    patch: { dataUrl?: string; title?: string; caption?: string; dateLabel?: string; aspectHint?: 'portrait' | 'landscape' },
  ) => {
    setOverrides((prev) => {
      const nextMap = {
        ...(prev.photos ?? {}),
        [photoId]: {
          ...(prev.photos?.[photoId] ?? {}),
          ...patch,
        },
      };
      persistPhotos(nextMap);
      return { ...prev, photos: nextMap };
    });
  };

  const handleClearPhoto = (photoId: string) => {
    setOverrides((prev) => {
      const nextMap = { ...(prev.photos ?? {}) };
      if (nextMap[photoId]) {
        const { dataUrl: _removed, ...rest } = nextMap[photoId];
        nextMap[photoId] = rest;
      }
      persistPhotos(nextMap);
      return { ...prev, photos: nextMap };
    });
  };

  const handleUpdateLetter = (paragraphs: string[]) => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.letterOverride, JSON.stringify(paragraphs));
    } catch {
      // Ignore storage error
    }
    setOverrides((prev) => ({ ...prev, letterParagraphs: paragraphs }));
  };

  const handleResetCustomizations = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.photosOverride);
      window.localStorage.removeItem(STORAGE_KEYS.letterOverride);
    } catch {
      // Ignore
    }
    setOverrides({});
  };

  const activeGalleryPhoto = photos[galleryActiveIndex] ?? photos[0];
  const latestWish = DEFAULT_BIRTHDAY_CONFIG.wishes.find((w) => w.id === latestWishId);
  const currentStoryText =
    storyIndex < DEFAULT_BIRTHDAY_CONFIG.storyMessages.length
      ? DEFAULT_BIRTHDAY_CONFIG.storyMessages[storyIndex]
      : DEFAULT_BIRTHDAY_CONFIG.storyFinalMessage;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#21130E] text-[#FFF1D6] select-none">
      {/* Persistent isolated WebGL 3D canvas container */}
      <div ref={canvasMountRef} className="absolute inset-0 z-0" />
      {webglError && <FallbackBackdrop message="WebGL is unavailable — showing birthday card view." />}

      {/* Subtle atmospheric top & bottom readability vignette (non-blocking) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 bg-gradient-to-t from-[#21130E]/74 via-transparent to-[#21130E]/38"
      />

      {/* Minimal 3-zone top bar */}
      <TopNav
        activeScene={scene}
        musicPlaying={musicPlaying}
        isMuted={isMuted}
        onNavigate={goToScene}
        onToggleAudio={handleTopAudioClick}
      />

      {/* Chapter-tailored semantic DOM overlays (zero obstruction of hero 3D focal anchors) */}
      <main className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between pt-16 sm:pt-20 pb-24 sm:pb-28 px-4 sm:px-8">
        {/* 01. CINEMATIC INTRODUCTION — THE SPECIAL GIFT */}
        {scene === 'intro' && (
          <>
            <div className="max-w-2xl mx-auto text-center pt-1 sm:pt-3 animate-fade-rise">
              <p className="text-xs tracking-[0.2em] uppercase text-[#D6A84B] mb-2">
                {DEFAULT_BIRTHDAY_CONFIG.mainTitle}
              </p>
              <h1 className="font-display text-4xl sm:text-6xl font-medium leading-[1.06] text-balance gold-text">
                {introStep === 0
                  ? DEFAULT_BIRTHDAY_CONFIG.introLines[0]
                  : DEFAULT_BIRTHDAY_CONFIG.introLines[1]}
              </h1>
              <p className="mt-2 text-sm text-[#CEBC9E]">
                {DEFAULT_BIRTHDAY_CONFIG.subtitle}
              </p>
            </div>

            <div className="flex flex-col items-center gap-3 pb-1">
              <button
                type="button"
                onClick={handleOpenGift}
                disabled={giftOpened}
                className="pointer-events-auto inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-semibold tracking-wide rounded-lg bg-[#D6A84B] text-[#21130E] hover:bg-[#F4D58A] shadow-[0_6px_26px_rgba(184,117,37,0.32)] transition-all disabled:opacity-60 cursor-pointer min-h-[46px]"
              >
                <Gift className="w-4 h-4" />
                <span>{giftOpened ? 'Opening Your Surprise...' : 'Open Your Special Gift'}</span>
              </button>
              <p className="text-xs text-[#CEBC9E]/85 text-center">
                {DEFAULT_BIRTHDAY_CONFIG.signature}
              </p>
            </div>
          </>
        )}

        {/* 02. EMOTIONAL STORYTELLING SEQUENCE */}
        {scene === 'story' && (
          <>
            <div className="h-4" />
            <div className="max-w-3xl mx-auto text-center px-2 animate-fade-rise" key={storyIndex}>
              <p className="text-xs tracking-[0.22em] uppercase text-[#D6A84B] mb-5 tabular-nums">
                Chapter 02 · {storyIndex + 1} of {totalStorySteps}
              </p>
              <h2
                className={`font-display text-balance leading-[1.15] ${
                  storyIndex === totalStorySteps - 1
                    ? 'text-4xl sm:text-6xl font-semibold gold-text'
                    : 'text-3xl sm:text-5xl italic text-[#FFF1D6]'
                }`}
              >
                {currentStoryText}
              </h2>
              <div className="w-28 h-px mx-auto mt-7 gold-rule" />
            </div>

            <div className="flex items-center justify-center gap-3">
              {storyIndex < totalStorySteps - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    soundRef.current?.playStoryChime();
                    setStoryIndex((i) => Math.min(totalStorySteps - 1, i + 1));
                  }}
                  className="pointer-events-auto px-6 py-2.5 text-xs font-medium rounded-lg border border-[#D6A84B]/42 bg-[#382317]/90 text-[#FFF1D6] hover:border-[#F4D58A] hover:text-[#F4D58A] transition-colors cursor-pointer min-h-[42px]"
                >
                  Next Message
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => goToScene('reveal')}
                  className="pointer-events-auto px-7 py-3 text-sm font-semibold rounded-lg bg-[#D6A84B] text-[#21130E] hover:bg-[#F4D58A] transition-colors cursor-pointer min-h-[44px]"
                >
                  See Your Birthday Reveal
                </button>
              )}
            </div>
          </>
        )}

        {/* 03. GRAND 3D BIRTHDAY REVEAL */}
        {scene === 'reveal' && (
          <>
            <div className="text-center max-w-xl mx-auto pt-1 animate-fade-in">
              <p className="text-xs tracking-[0.2em] uppercase text-[#F4D58A]">
                {DEFAULT_BIRTHDAY_CONFIG.mainGreeting}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleLaunchCelebration}
                className="pointer-events-auto inline-flex items-center gap-2 px-7 py-3 text-sm font-semibold rounded-lg bg-[#D6A84B] text-[#21130E] hover:bg-[#F4D58A] shadow-[0_6px_24px_rgba(184,117,37,0.28)] transition-colors cursor-pointer min-h-[44px]"
              >
                <Sparkles className="w-4 h-4" />
                <span>{celebrationLaunched ? 'Launch More Confetti' : 'Let the Celebration Begin'}</span>
              </button>
              <button
                type="button"
                onClick={() => goToScene('gallery')}
                className="pointer-events-auto px-5 py-3 text-xs font-medium rounded-lg border border-[#D6A84B]/38 bg-[#382317]/90 text-[#FFF1D6] hover:border-[#F4D58A] transition-colors cursor-pointer min-h-[44px]"
              >
                Open Our Memories
              </button>
            </div>
          </>
        )}

        {/* 04. OUR MEMORIES — PERSONAL 3D PHOTO GALLERY */}
        {scene === 'gallery' && (
          <>
            <div className="max-w-2xl mx-auto text-center pt-0.5 sm:pt-1 animate-fade-rise shrink-0">
              <h2 className="font-display text-2xl sm:text-4xl lg:text-5xl font-medium gold-text text-balance">
                {DEFAULT_BIRTHDAY_CONFIG.galleryTitle}
              </h2>
              {galleryViewMode === '3d' && (
                <p className="mt-1 text-xs sm:text-sm text-[#CEBC9E]">
                  Tap any floating frame to zoom in · {activeGalleryPhoto.title}: {activeGalleryPhoto.caption}
                </p>
              )}
            </div>

            {galleryViewMode !== '3d' && (
              <GalleryShowcaseOverlay
                mode={galleryViewMode}
                photos={photos}
                onSelectPhoto={(id) => {
                  soundRef.current?.playStoryChime();
                  setLightboxPhotoId(id);
                }}
                onSwitchMode={(nextMode) => setGalleryViewMode(nextMode)}
              />
            )}

            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 shrink-0 pt-2">
              {/* View Mode Switcher: 3D Ring | Hero Photo | All Photos */}
              <div
                role="tablist"
                aria-label="Gallery view mode"
                className="pointer-events-auto inline-flex items-center gap-1 p-1 rounded-lg bg-[#2B1A12]/94 border border-[#D6A84B]/32"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={galleryViewMode === '3d'}
                  onClick={() => setGalleryViewMode('3d')}
                  className={`px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer min-h-[36px] whitespace-nowrap ${
                    galleryViewMode === '3d'
                      ? 'bg-[#D6A84B] text-[#21130E] font-semibold'
                      : 'text-[#CEBC9E] hover:text-[#FFF1D6]'
                  }`}
                >
                  3D Gallery
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={galleryViewMode === 'hero'}
                  onClick={() => setGalleryViewMode('hero')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer min-h-[36px] whitespace-nowrap ${
                    galleryViewMode === 'hero'
                      ? 'bg-[#D6A84B] text-[#21130E] font-semibold'
                      : 'text-[#CEBC9E] hover:text-[#FFF1D6]'
                  }`}
                >
                  <Star className="w-3 h-3" />
                  <span>Hero Photo</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={galleryViewMode === 'grid'}
                  onClick={() => setGalleryViewMode('grid')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer min-h-[36px] whitespace-nowrap ${
                    galleryViewMode === 'grid'
                      ? 'bg-[#D6A84B] text-[#21130E] font-semibold'
                      : 'text-[#CEBC9E] hover:text-[#FFF1D6]'
                  }`}
                >
                  <LayoutGrid className="w-3 h-3" />
                  <span>All {photos.length}</span>
                </button>
              </div>

              {galleryViewMode === '3d' && (
                <>
                  <button
                    type="button"
                    onClick={() => handleGalleryStep(-1)}
                    aria-label="Rotate gallery left"
                    className="pointer-events-auto inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#D6A84B]/34 bg-[#382317]/92 text-[#FFF1D6] hover:border-[#F4D58A] hover:text-[#F4D58A] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setLightboxPhotoId(activeGalleryPhoto.id)}
                    className="pointer-events-auto px-5 py-2.5 text-xs font-semibold rounded-lg bg-[#D6A84B] text-[#21130E] hover:bg-[#F4D58A] transition-colors cursor-pointer min-h-[44px]"
                  >
                    View Photo {String(activeGalleryPhoto.slot).padStart(2, '0')}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleGalleryStep(1)}
                    aria-label="Rotate gallery right"
                    className="pointer-events-auto inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#D6A84B]/34 bg-[#382317]/92 text-[#FFF1D6] hover:border-[#F4D58A] hover:text-[#F4D58A] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  setCustomizeTab('photos');
                  setCustomizePhotoId(activeGalleryPhoto.id);
                  setCustomizeOpen(true);
                }}
                className="pointer-events-auto inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-lg border border-[#D6A84B]/38 bg-[#382317]/92 text-[#F4D58A] hover:bg-[#593820]/70 transition-colors cursor-pointer min-h-[44px]"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Manage Photos</span>
              </button>
            </div>
          </>
        )}

        {/* 05. THE MAGICAL BIRTHDAY CAKE */}
        {scene === 'cake' && (
          <>
            <div className="max-w-2xl mx-auto text-center pt-1 animate-fade-rise">
              <p className="text-xs tracking-[0.2em] uppercase text-[#D6A84B] mb-1">
                {wishGranted ? 'Wish Sent to the Stars' : 'Drag to Admire the Cake'}
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-medium text-balance text-[#FFF1D6]">
                {wishGranted
                  ? DEFAULT_BIRTHDAY_CONFIG.cakeWishGranted
                  : 'Close Your Eyes and Make a Wish'}
              </h2>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              {!wishGranted ? (
                <button
                  type="button"
                  onClick={handleMakeWish}
                  className="pointer-events-auto inline-flex items-center gap-2 px-7 py-3 text-sm font-semibold rounded-lg bg-[#D6A84B] text-[#21130E] hover:bg-[#F4D58A] shadow-[0_6px_24px_rgba(184,117,37,0.28)] transition-colors cursor-pointer min-h-[44px]"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Make a Wish</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleRelightCandles}
                    className="pointer-events-auto inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium rounded-lg border border-[#D6A84B]/38 bg-[#382317]/92 text-[#FFF1D6] hover:border-[#F4D58A] transition-colors cursor-pointer min-h-[44px]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Relight Candles</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => goToScene('wishes')}
                    className="pointer-events-auto px-6 py-2.5 text-xs font-semibold rounded-lg bg-[#D6A84B] text-[#21130E] hover:bg-[#F4D58A] transition-colors cursor-pointer min-h-[44px]"
                  >
                    Reveal Four Wishes
                  </button>
                </>
              )}
            </div>
          </>
        )}

        {/* 06. THE FOUR MAGICAL WISHES */}
        {scene === 'wishes' && (
          <>
            <div className="max-w-2xl mx-auto text-center pt-1 animate-fade-rise">
              <p className="text-xs tracking-[0.2em] uppercase text-[#D6A84B] mb-1 tabular-nums">
                {poppedWishIds.length} of 4 Wishes Revealed
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#FFF1D6] text-balance">
                Tap Each Balloon to Pop a Wish
              </h2>
            </div>

            <div className="flex flex-col items-center gap-3 max-w-2xl mx-auto w-full">
              {latestWish && (
                <div
                  key={latestWish.id}
                  className="pointer-events-auto w-full max-w-lg px-6 py-4 rounded-xl bg-[#2E1C12]/94 border border-[#D6A84B]/42 text-center shadow-2xl animate-gentle-scale"
                >
                  <p className="text-[11px] tracking-[0.18em] uppercase text-[#D6A84B] mb-1">
                    {latestWish.label}
                  </p>
                  <p className="font-display italic text-2xl sm:text-[26px] text-[#FFF1D6] leading-snug">
                    “{latestWish.wish}”
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2">
                {DEFAULT_BIRTHDAY_CONFIG.wishes.map((w) => {
                  const isPopped = poppedWishIds.includes(w.id);
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => (isPopped ? setLatestWishId(w.id) : handlePopBalloon(w.id))}
                      className={`pointer-events-auto px-3.5 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer min-h-[40px] ${
                        isPopped
                          ? 'bg-[#593820]/70 border-[#D6A84B]/60 text-[#F4D58A]'
                          : 'bg-[#2E1C12]/90 border-[#D6A84B]/24 text-[#FFF1D6] hover:border-[#D6A84B]'
                      }`}
                    >
                      {isPopped ? `Read Wish ${w.number}` : `Pop Balloon ${w.number}`}
                    </button>
                  );
                })}
                {poppedWishIds.length === 4 && (
                  <button
                    type="button"
                    onClick={handleRestoreBalloons}
                    className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#D6A84B] text-[#21130E] hover:bg-[#F4D58A] transition-colors cursor-pointer min-h-[40px]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore</span>
                  </button>
                )}
              </div>
            </div>
          </>
        )}

        {/* 07. THE SECRET LETTER FROM KRISHNA */}
        {scene === 'letter' && (
          <>
            <div className="max-w-xl mx-auto text-center pt-1 animate-fade-rise">
              <h2 className="font-display text-3xl sm:text-5xl font-medium gold-text text-balance">
                {DEFAULT_BIRTHDAY_CONFIG.letterHeading}
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-[#CEBC9E]">
                Sealed specially for {DEFAULT_BIRTHDAY_CONFIG.shortName}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={envelopeOpened ? () => setLetterModalOpen(true) : handleOpenLetter}
                className="pointer-events-auto inline-flex items-center gap-2 px-7 py-3 text-sm font-semibold rounded-lg bg-[#D6A84B] text-[#21130E] hover:bg-[#F4D58A] shadow-[0_6px_24px_rgba(184,117,37,0.28)] transition-colors cursor-pointer min-h-[44px]"
              >
                <Mail className="w-4 h-4" />
                <span>{envelopeOpened ? 'Read the Letter Again' : 'Open the Letter'}</span>
              </button>
            </div>
          </>
        )}

        {/* 08. THE ROYAL MEMORY UNIVERSE */}
        {scene === 'universe' && (
          <>
            <div className="max-w-2xl mx-auto text-center pt-1 animate-fade-rise">
              <h2 className="font-display text-3xl sm:text-5xl font-medium gold-text text-balance">
                {DEFAULT_BIRTHDAY_CONFIG.universeLines[0]}
              </h2>
              <p className="mt-1.5 font-display italic text-xl sm:text-2xl text-[#F4D58A]">
                {DEFAULT_BIRTHDAY_CONFIG.universeLines[1]}
              </p>
              <p className="mt-1 text-xs text-[#CEBC9E]/82">
                Drag to orbit the galaxy · Tap any glowing frame to view
              </p>
            </div>

            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={() => goToScene('finale')}
                className="pointer-events-auto px-7 py-3 text-sm font-semibold rounded-lg bg-[#D6A84B] text-[#21130E] hover:bg-[#F4D58A] transition-colors cursor-pointer min-h-[44px]"
              >
                Enter the Grand Finale
              </button>
            </div>
          </>
        )}

        {/* 09. THE FINAL CINEMATIC SURPRISE */}
        {scene === 'finale' && (
          <>
            <div className="max-w-xl mx-auto text-center pt-1 animate-fade-in">
              <p className="text-xs tracking-[0.22em] uppercase text-[#F4D58A]">
                With Best Wishes · {DEFAULT_BIRTHDAY_CONFIG.creatorName}
              </p>
            </div>

            <div className="flex flex-col items-center gap-3 text-center">
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm sm:text-base font-medium text-[#FFF1D6]">
                {DEFAULT_BIRTHDAY_CONFIG.finaleWishes.map((w, idx) => (
                  <span key={w} className="inline-flex items-center gap-3">
                    <span>{w}</span>
                    {idx < DEFAULT_BIRTHDAY_CONFIG.finaleWishes.length - 1 && (
                      <span aria-hidden="true" className="text-[#D6A84B]">·</span>
                    )}
                  </span>
                ))}
              </div>
              <p className="inline-flex items-center gap-1.5 font-display italic text-2xl text-[#F4D58A]">
                <span>{DEFAULT_BIRTHDAY_CONFIG.finaleSignature}</span>
                <Heart className="w-4 h-4 fill-[#B87525] text-[#D6A84B]" />
              </p>
              <button
                type="button"
                onClick={handleReplay}
                className="pointer-events-auto mt-1 inline-flex items-center gap-2 px-7 py-3 text-sm font-semibold rounded-lg bg-[#D6A84B] text-[#21130E] hover:bg-[#F4D58A] shadow-[0_6px_26px_rgba(184,117,37,0.3)] transition-colors cursor-pointer min-h-[44px]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Replay Your Surprise</span>
              </button>
            </div>
          </>
        )}
      </main>

      {/* Collapsible Bottom Dock */}
      <BottomDock
        activeScene={scene}
        collapsed={dockCollapsed}
        musicPlaying={musicPlaying}
        isMuted={isMuted}
        volume={volume}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        onPrev={goPrevScene}
        onNext={goNextScene}
        onSelectScene={goToScene}
        onToggleMusic={handleToggleMusic}
        onToggleMute={handleToggleMute}
        onVolumeChange={handleVolumeChange}
      />

      {/* Fullscreen Lightbox for Memory Photos */}
      <PhotoLightboxModal
        photos={photos}
        activeId={lightboxPhotoId}
        onClose={() => setLightboxPhotoId(null)}
        onSelect={(id) => setLightboxPhotoId(id)}
        onOpenCustomize={(photoId) => {
          setLightboxPhotoId(null);
          setCustomizeTab('photos');
          setCustomizePhotoId(photoId);
          setCustomizeOpen(true);
        }}
      />

      {/* Unfolding Secret Letter Parchment Reader */}
      <LetterOverlay
        open={letterModalOpen}
        salutation={DEFAULT_BIRTHDAY_CONFIG.letterSalutation}
        paragraphs={letterParagraphs}
        closing={DEFAULT_BIRTHDAY_CONFIG.letterClosing}
        signature={DEFAULT_BIRTHDAY_CONFIG.letterSignature}
        onClose={() => setLetterModalOpen(false)}
        onContinue={() => {
          setLetterModalOpen(false);
          goToScene('universe');
        }}
        onEditLetter={() => {
          setLetterModalOpen(false);
          setCustomizeTab('letter');
          setCustomizeOpen(true);
        }}
      />

      {/* Photo & Letter Customization Modal */}
      <CustomizeModal
        open={customizeOpen}
        initialTab={customizeTab}
        focusPhotoId={customizePhotoId}
        photos={photos}
        letterParagraphs={letterParagraphs}
        onClose={() => setCustomizeOpen(false)}
        onUpdatePhoto={handleUpdatePhoto}
        onClearPhoto={handleClearPhoto}
        onUpdateLetter={handleUpdateLetter}
        onResetAllCustomizations={handleResetCustomizations}
      />
    </div>
  );
}
