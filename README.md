# Dip Das — Interactive 3D Birthday Experience

An ultra-premium, cinematic interactive 3D birthday gift crafted by **Krishna** for **Dear Dip Das**.

## Quick Customization Guide

Everything is centralized inside **`src/config/birthdayConfig.ts`**.

### 1. Add Your 10 Real Photographs
For permanent deployment (so Dip Das sees all real photos immediately when opening the link):
1. Copy your 10 real photos into `public/memories/` named:
   - `photo-01.jpg` through `photo-10.jpg`
   - Both **portrait** and **landscape** photographs are supported.
2. Update captions, titles, filenames, and `aspectHint` (`'portrait'` or `'landscape'`) inside `src/config/birthdayConfig.ts`.
3. You can also click **Manage Photos** inside the live Memories gallery to upload photos from your device for instant local preview.

### 2. Edit Messages & the Secret Letter
Open `src/config/birthdayConfig.ts` to customize:
- `recipientName`, `creatorName`, `mainTitle`, `subtitle`
- `storyMessages` and `storyFinalMessage`
- `wishes` (the 4 interactive balloons)
- `secretLetterParagraphs` (also editable inside the live app via **Edit** on the letter)

### 3. Add Custom Background Music (Optional)
By default, the app plays a built-in zero-dependency celestial Web Audio API soundtrack with tactile sound effects (gift open, chimes, candle wish, balloon pop, letter unfold, and fireworks).
To use your own royalty-free MP3:
1. Place the file at `public/music/birthday-theme.mp3`
2. Set `musicFile: '/music/birthday-theme.mp3'` inside `src/config/birthdayConfig.ts`.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

## Deployment (Vercel or Netlify)

- **Vercel**: Import this repository in Vercel, keep Framework Preset as **Vite**, Build Command `npm run build`, Output Directory `dist`.
- **Netlify**: Connect this repository in Netlify, set Build Command `npm run build`, Publish Directory `dist`.
