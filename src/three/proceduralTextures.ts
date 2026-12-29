import * as THREE from 'three';
import type { PhotoMemory } from '../config/birthdayConfig';

/**
 * Generates crisp soft radial glow sprites for stars, fireworks, dust, and warm amber halos.
 */
export function createGlowTexture(innerColor = '#FFF1D6', midColor = '#D6A84B', size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, innerColor);
  grad.addColorStop(0.24, midColor);
  grad.addColorStop(0.58, 'rgba(184, 117, 37, 0.16)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a soft warm espresso-dark radial contact shadow plane texture.
 */
export function createContactShadowTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, size * 0.05, half, half, half);
  grad.addColorStop(0, 'rgba(14, 7, 4, 0.78)');
  grad.addColorStop(0.5, 'rgba(18, 9, 5, 0.36)');
  grad.addColorStop(1, 'rgba(18, 9, 5, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Subtle luxury linen / fine chocolate packaging texture with soft woven bump map.
 */
export function createVelvetTexture(baseHex: string, size = 256): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle matte paper / suede micro-grain
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const alpha = Math.random() * 0.055;
    const bright = Math.random() > 0.5 ? 255 : 0;
    cCtx.fillStyle = `rgba(${bright}, ${Math.floor(bright * 0.9)}, ${Math.floor(bright * 0.7)}, ${alpha})`;
    cCtx.fillRect(x, y, 2, 1);

    const bv = Math.floor(110 + Math.random() * 35);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, 2, 2);
  }

  // Fine diagonal champagne silk weave
  cCtx.strokeStyle = 'rgba(244, 213, 138, 0.04)';
  cCtx.lineWidth = 1;
  for (let d = -size; d < size * 2; d += 12) {
    cCtx.beginPath();
    cCtx.moveTo(d, 0);
    cCtx.lineTo(d + size, size);
    cCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * Rich dark walnut wood grain texture for luxury gallery & memory universe frames.
 */
export function createWalnutWoodTexture(size = 256): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  ctx.fillStyle = '#472a18';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const wave = Math.sin(y * 0.11) * 0.5 + Math.sin(y * 0.037) * 0.5;
    const tone = Math.round(wave * 18);
    const r = Math.min(255, Math.max(0, 82 + tone));
    const g = Math.min(255, Math.max(0, 50 + Math.round(tone * 0.7)));
    const b = Math.min(255, Math.max(0, 29 + Math.round(tone * 0.5)));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, y, size, 1);

    const bv = Math.min(255, Math.max(0, 128 + tone * 2));
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, size, 1);
  }

  // Fine dark pore streaks
  ctx.fillStyle = 'rgba(28, 15, 9, 0.35)';
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 14 + Math.random() * 44;
    ctx.fillRect(x, y, len, 1);
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

/**
 * Brushed royal metallic gold roughness map for horology-grade specular reflections.
 */
export function createBrushedGoldRoughness(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#404040';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const shade = 44 + Math.floor(Math.random() * 42);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Bespoke luxury espresso/walnut/gold placeholder artwork for memory frames where real photos
 * have not yet been uploaded. Never invents personal photographs.
 */
export function createMemoryPlaceholderTexture(photo: PhotoMemory, maxAnisotropy = 4): THREE.CanvasTexture {
  const isPortrait = photo.aspectHint === 'portrait';
  const width = isPortrait ? 600 : 800;
  const height = isPortrait ? 780 : 560;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const palette: Record<PhotoMemory['accentTone'], [string, string, string]> = {
    gold: ['#382317', '#21130e', '#f4d58a'],
    amber: ['#3f2614', '#21130e', '#d6a84b'],
    walnut: ['#4c2f1c', '#21130e', '#e9c779'],
    chocolate: ['#2f1c12', '#190e0a', '#d6a84b'],
  };
  const [c1, c2, accent] = palette[photo.accentTone];

  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, c1);
  bgGrad.addColorStop(0.55, '#2b1a12');
  bgGrad.addColorStop(1, c2);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle warm amber ambient glow in center-upper area
  const glow = ctx.createRadialGradient(width * 0.5, height * 0.4, 20, width * 0.5, height * 0.4, width * 0.52);
  glow.addColorStop(0, 'rgba(214, 168, 75, 0.14)');
  glow.addColorStop(0.55, 'rgba(184, 117, 37, 0.06)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Architectural brushed-gold inner border
  const pad = 34;
  ctx.strokeStyle = 'rgba(214, 168, 75, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

  // Corner diamonds
  const corners = [
    [pad, pad],
    [width - pad, pad],
    [pad, height - pad],
    [width - pad, height - pad],
  ];
  ctx.fillStyle = accent;
  corners.forEach(([cx, cy]) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
  });

  // Minimalist luxury watch-dial emblem
  ctx.save();
  ctx.translate(width / 2, height * 0.37);
  ctx.strokeStyle = 'rgba(214, 168, 75, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 50, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(244, 213, 138, 0.25)';
  ctx.stroke();

  // Slot numeral
  ctx.fillStyle = '#FFF1D6';
  ctx.font = '500 44px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(photo.slot).padStart(2, '0'), 0, 2);
  ctx.restore();

  // Title & Caption
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`MEMORY ${String(photo.slot).padStart(2, '0')}`, width / 2, height * 0.62);

  ctx.fillStyle = '#FFF1D6';
  ctx.font = 'italic 500 32px "Cormorant Garamond", Georgia, serif';
  wrapCanvasText(ctx, photo.caption, width / 2, height * 0.71, width - 130, 38);

  ctx.fillStyle = 'rgba(206, 188, 158, 0.76)';
  ctx.font = '400 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Tap to view or add your photo', width / 2, height - 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
): void {
  const words = text.split(' ');
  let line = '';
  const lines: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const testLine = line + words[i] + ' ';
    if (ctx.measureText(testLine).width > maxWidth && i > 0) {
      lines.push(line.trim());
      line = words[i] + ' ';
    } else {
      line = testLine;
    }
  }
  if (line.trim()) lines.push(line.trim());
  lines.slice(0, 3).forEach((ln, idx) => {
    ctx.fillText(ln, centerX, startY + idx * lineHeight);
  });
}

/**
 * Generates an embossed circular royal gold wax seal texture bearing Krishna's initial "K".
 */
export function createWaxSealTexture(initial = 'K', size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  const grad = ctx.createRadialGradient(half - 20, half - 20, 12, half, half, half);
  grad.addColorStop(0, '#f4d58a');
  grad.addColorStop(0.55, '#d6a84b');
  grad.addColorStop(1, '#7a4d17');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255, 241, 214, 0.55)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(half, half, half * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(72, 43, 12, 0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(half, half, half * 0.71, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#382317';
  ctx.font = '600 108px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initial, half + 2, half + 6);

  ctx.fillStyle = '#fff1d6';
  ctx.fillText(initial, half, half + 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates delicate drifting golden leaf / warm amber silk flecks for ambient atmosphere.
 */
export function createPetalTexture(size = 64): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#fff1d6');
  grad.addColorStop(0.5, '#d6a84b');
  grad.addColorStop(1, '#8c581c');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.08);
  ctx.bezierCurveTo(size * 0.88, size * 0.18, size * 0.9, size * 0.78, size * 0.5, size * 0.92);
  ctx.bezierCurveTo(size * 0.1, size * 0.78, size * 0.12, size * 0.18, size * 0.5, size * 0.08);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a crisp, luxury metallic champagne-gold 3D typography plaque texture for reveal / finale.
 */
export function createGoldTitleTexture(
  lines: string[],
  subtitle?: string,
  width = 1024,
  height = 512,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, width, height);

  // Restrained warm golden aura behind text
  const aura = ctx.createRadialGradient(width / 2, height / 2, 30, width / 2, height / 2, width * 0.44);
  aura.addColorStop(0, 'rgba(214, 168, 75, 0.24)');
  aura.addColorStop(0.55, 'rgba(184, 117, 37, 0.09)');
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, width, height);

  const grad = ctx.createLinearGradient(0, height * 0.18, 0, height * 0.85);
  grad.addColorStop(0, '#FFF1D6');
  grad.addColorStop(0.42, '#F4D58A');
  grad.addColorStop(0.74, '#D6A84B');
  grad.addColorStop(1, '#B87525');

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const count = lines.length;
  const fontSize = count >= 3 ? 112 : 124;
  const lineSpacing = count >= 3 ? 122 : 138;
  const totalHeight = (count - 1) * lineSpacing;
  const startY = height / 2 - totalHeight / 2 - (subtitle ? 26 : 0);

  lines.forEach((line, idx) => {
    const y = startY + idx * lineSpacing;
    ctx.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillStyle = 'rgba(24, 13, 9, 0.82)';
    ctx.fillText(line, width / 2 + 4, y + 6);
    ctx.strokeStyle = 'rgba(255, 241, 214, 0.32)';
    ctx.lineWidth = 1.8;
    ctx.strokeText(line, width / 2, y);
    ctx.fillStyle = grad;
    ctx.fillText(line, width / 2, y);
  });

  if (subtitle) {
    ctx.font = '500 30px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#F4D58A';
    ctx.fillText(subtitle, width / 2, startY + totalHeight + 92);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Loads a photo URL into a Three.js texture while maintaining aspect ratio metadata.
 */
export function loadImageTexture(
  src: string,
  maxAnisotropy = 4,
): Promise<{ texture: THREE.Texture; aspect: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAnisotropy;
      tex.needsUpdate = true;
      const aspect = img.naturalWidth > 0 && img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1.33;
      resolve({ texture: tex, aspect });
    };
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}
