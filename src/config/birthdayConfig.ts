/**
 * Centralized customization file for Dip Das's 3D Birthday Experience.
 *
 * HOW TO ADD YOUR REAL PHOTOS:
 * 1. Place your real images inside `/public/memories/` named:
 *    photo-01.jpg, photo-02.jpg, ... photo-10.jpg (or .png / .webp)
 * 2. Update the `src`, `caption`, and `dateLabel` fields in the `photos` array below.
 * 3. You can also preview and replace photos directly inside the live website using
 *    the "Customize" button inside the Memories section.
 *
 * HOW TO ADD CUSTOM BACKGROUND MUSIC (OPTIONAL):
 * Place a royalty-free MP3 file at `/public/music/birthday-theme.mp3` and set
 * `musicFile: '/music/birthday-theme.mp3'`. Leave empty ('') to use the built-in
 * procedural celestial piano & ambient synth soundtrack.
 */

export type SceneId =
  | 'intro'
  | 'story'
  | 'reveal'
  | 'gallery'
  | 'cake'
  | 'wishes'
  | 'letter'
  | 'universe'
  | 'finale';

export interface PhotoMemory {
  id: string;
  slot: number;
  src: string;
  title: string;
  caption: string;
  dateLabel: string;
  aspectHint: 'portrait' | 'landscape';
  accentTone: 'gold' | 'amber' | 'walnut' | 'chocolate';
  isHero?: boolean;
}

export interface WishBalloon {
  id: string;
  number: string;
  label: string;
  wish: string;
  color: string;
  highlight: string;
}

export interface BirthdayConfig {
  recipientName: string;
  shortName: string;
  relationship: string;
  creatorName: string;
  mainTitle: string;
  subtitle: string;
  mainGreeting: string;
  signature: string;
  introLines: [string, string];
  storyMessages: string[];
  storyFinalMessage: string;
  revealHeadline: string[];
  cakeWishGranted: string;
  galleryTitle: string;
  gallerySubtitle: string;
  universeLines: [string, string];
  letterHeading: string;
  letterSalutation: string;
  secretLetterParagraphs: string[];
  letterClosing: string;
  letterSignature: string;
  finaleHeadline: string[];
  finaleWishes: string[];
  finaleSignature: string;
  wishes: WishBalloon[];
  photos: PhotoMemory[];
  musicFile: string;
  theme: {
    deepEspresso: string;
    darkChocolate: string;
    richWalnut: string;
    warmAmber: string;
    royalGold: string;
    champagneGold: string;
    warmIvory: string;
  };
}

export const SCENE_ORDER: { id: SceneId; number: string; title: string; navLabel: string }[] = [
  { id: 'intro', number: '01', title: 'The Special Gift', navLabel: 'Gift' },
  { id: 'story', number: '02', title: 'Our Story', navLabel: 'Story' },
  { id: 'reveal', number: '03', title: 'Grand Reveal', navLabel: 'Reveal' },
  { id: 'gallery', number: '04', title: 'Our Memories', navLabel: 'Memories' },
  { id: 'cake', number: '05', title: 'Birthday Cake', navLabel: 'Cake' },
  { id: 'wishes', number: '06', title: 'Four Wishes', navLabel: 'Wishes' },
  { id: 'letter', number: '07', title: 'Secret Letter', navLabel: 'Letter' },
  { id: 'universe', number: '08', title: 'Memory Universe', navLabel: 'Universe' },
  { id: 'finale', number: '09', title: 'Grand Finale', navLabel: 'Finale' },
];

export const DEFAULT_BIRTHDAY_CONFIG: BirthdayConfig = {
  recipientName: 'Dear Dip Das',
  shortName: 'Dip Das',
  relationship: 'Friend',
  creatorName: 'Krishna',
  mainTitle: 'The World Is More Beautiful Today...',
  subtitle: 'Because Someone Special Was Born.',
  mainGreeting: 'Happy Birthday, Dear Dip Das',
  signature: 'An unforgettable surprise, specially created by Krishna.',
  introLines: ['Hey, Dip Das...', 'Krishna Has Something Special For You.'],
  storyMessages: [
    'Some people make ordinary moments special.',
    'Some friendships create beautiful memories.',
    'And some people deserve an extraordinary celebration.',
  ],
  storyFinalMessage: 'Today, This Celebration Is For You, Dip Das.',
  revealHeadline: ['Happy', 'Birthday', 'Dear Dip Das'],
  cakeWishGranted: 'May All Your Dreams Come True, Dip Das!',
  galleryTitle: 'Beautiful Memories, Special Moments.',
  gallerySubtitle:
    'Seven personal photographs framed in dark walnut and royal gold. Select any frame to inspect it up close.',
  universeLines: [
    'Memories Are Priceless.',
    'And Good Friends Make Them Even More Special.',
  ],
  letterHeading: 'A Little Message From Krishna...',
  letterSalutation: 'Dear Dip Das,',
  secretLetterParagraphs: [
    'First of all, a very Happy Birthday to you!',
    'Today is a special day, and I wanted to create something different for you.',
    'Life gives us many people, but some friendships make our journey more beautiful.',
    'I hope your coming days are filled with happiness, success, unforgettable experiences and countless reasons to smile.',
    'Never stop believing in yourself. Keep moving forward, keep growing and always stay the wonderful person you are.',
    'May this new chapter of your life bring you everything you are working towards.',
    'Thank you for being a wonderful friend.',
    'Once again, Happy Birthday, Dip Das!',
  ],
  letterClosing: 'With best wishes,',
  letterSignature: 'Your Friend, Krishna',
  finaleHeadline: ['Happy Birthday', 'Dear Dip Das!'],
  finaleWishes: ['Stay Happy.', 'Stay Blessed.', 'Keep Shining.'],
  finaleSignature: 'With Best Wishes, Krishna',
  wishes: [
    {
      id: 'wish-1',
      number: '01',
      label: 'Balloon 01',
      wish: 'May happiness always find its way to you.',
      color: '#593820', // rich walnut chocolate
      highlight: '#f4d58a',
    },
    {
      id: 'wish-2',
      number: '02',
      label: 'Balloon 02',
      wish: 'May your dreams become your reality.',
      color: '#d6a84b', // royal metallic gold
      highlight: '#fff1d6',
    },
    {
      id: 'wish-3',
      number: '03',
      label: 'Balloon 03',
      wish: 'May success accompany every step you take.',
      color: '#b87525', // warm amber
      highlight: '#f4d58a',
    },
    {
      id: 'wish-4',
      number: '04',
      label: 'Balloon 04',
      wish: 'May your smile never fade.',
      color: '#382317', // dark satin chocolate
      highlight: '#d6a84b',
    },
  ],
  photos: [
    {
      id: 'mem-01',
      slot: 1,
      src: '/assets/aistudio/WhatsApp_Image_2026-12-29_at_9.09.07_PM_e7499666.jpeg',
      title: 'Featured Portrait',
      caption: 'Kalinchowk Bhagwati Temple, Dolakha',
      dateLabel: 'Altitude 3,842m',
      aspectHint: 'portrait',
      accentTone: 'gold',
      isHero: true,
    },
    {
      id: 'mem-02',
      slot: 2,
      src: '/assets/aistudio/WhatsApp_Image_2026-12-29_at_9.09.05_PM_8a6f2700.jpeg',
      title: 'Photo 02',
      caption: 'Smiling side by side on the hillside walkway.',
      dateLabel: 'Personal Photograph',
      aspectHint: 'portrait',
      accentTone: 'amber',
    },
    {
      id: 'mem-03',
      slot: 3,
      src: '/assets/aistudio/WhatsApp_Image_2026-12-29_at_9.09.08_PM_a0641eaa.jpeg',
      title: 'Photo 03',
      caption: 'Seated together in the mountain mist.',
      dateLabel: 'Personal Photograph',
      aspectHint: 'portrait',
      accentTone: 'walnut',
    },
    {
      id: 'mem-04',
      slot: 4,
      src: '/assets/aistudio/WhatsApp_Image_2026-12-29_at_9.09.11_PM_45891952.jpeg',
      title: 'Photo 04',
      caption: 'Along the mountain town road.',
      dateLabel: 'Personal Photograph',
      aspectHint: 'portrait',
      accentTone: 'chocolate',
    },
    {
      id: 'mem-05',
      slot: 5,
      src: '/assets/aistudio/WhatsApp_Image_2026-12-29_at_9.37.23_PM_dd5a0478.jpeg',
      title: 'Photo 05',
      caption: 'Above the pines in the fog.',
      dateLabel: 'Personal Photograph',
      aspectHint: 'portrait',
      accentTone: 'gold',
    },
    {
      id: 'mem-06',
      slot: 6,
      src: '/assets/aistudio/WhatsApp_Image_2026-12-29_at_9.09.06_PM_84589f93.jpeg',
      title: 'Photo 06',
      caption: 'Standing together under open skies.',
      dateLabel: 'Personal Photograph',
      aspectHint: 'portrait',
      accentTone: 'amber',
    },
    {
      id: 'mem-07',
      slot: 7,
      src: '/assets/aistudio/WhatsApp_Image_2026-12-29_at_9.09.06_PM__1__f3d3194e.jpeg',
      title: 'Photo 07',
      caption: 'Under the cloudy hills together.',
      dateLabel: 'Personal Photograph',
      aspectHint: 'portrait',
      accentTone: 'walnut',
    },
  ],
  musicFile: '',
  theme: {
    deepEspresso: '#21130e',
    darkChocolate: '#382317',
    richWalnut: '#593820',
    warmAmber: '#b87525',
    royalGold: '#d6a84b',
    champagneGold: '#f4d58a',
    warmIvory: '#fff1d6',
  },
};

export const STORAGE_KEYS = {
  photosOverride: 'dipdas_birthday_photos_v2',
  letterOverride: 'dipdas_birthday_letter_v1',
};

export interface CustomOverrides {
  photos?: Record<string, { dataUrl?: string; title?: string; caption?: string; dateLabel?: string; aspectHint?: 'portrait' | 'landscape' }>;
  letterParagraphs?: string[];
}
