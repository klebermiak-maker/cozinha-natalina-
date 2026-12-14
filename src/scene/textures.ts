import * as THREE from 'three';
import type { Fraction } from '../types/game.ts';
import { formatFractionText } from '../data/recipes.ts';

function configureColorTexture(tex: THREE.CanvasTexture, maxAniso: number, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso || 1);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/** Procedural Carrara Marble countertop texture */
export function createMarbleTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm ivory marble base
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#f4f0e8');
  grad.addColorStop(0.5, '#ede7dc');
  grad.addColorStop(1, '#f6f2eb');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft cloudy mineral patches
  for (let i = 0; i < 45; i++) {
    const x = (Math.sin(i * 12.9898) * 0.5 + 0.5) * 512;
    const y = (Math.cos(i * 78.233) * 0.5 + 0.5) * 512;
    const r = 35 + (i % 5) * 24;
    const rg = ctx.createRadialGradient(x, y, 2, x, y, r);
    rg.addColorStop(0, 'rgba(192, 184, 174, 0.14)');
    rg.addColorStop(1, 'rgba(192, 184, 174, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle organic diagonal veins
  for (let v = 0; v < 14; v++) {
    ctx.beginPath();
    let x = ((v * 67) % 512) - 60;
    let y = (v * 39) % 120;
    ctx.moveTo(x, y);
    for (let s = 0; s < 16; s++) {
      x += 34 + Math.sin(v + s * 1.3) * 14;
      y += 28 + Math.cos(v * 2.1 + s) * 12;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = v % 3 === 0 ? 'rgba(176, 152, 118, 0.18)' : 'rgba(148, 144, 140, 0.22)';
    ctx.lineWidth = v % 4 === 0 ? 2.2 : 1.0;
    ctx.stroke();
  }

  return configureColorTexture(new THREE.CanvasTexture(canvas), maxAniso, 2, 1);
}

/** Procedural rich dark walnut wood texture for cabinetry */
export function createWalnutWoodTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4e3322';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 180; i++) {
    const y = (i / 180) * 512;
    const shade = Math.sin(i * 0.45) * 14;
    ctx.fillStyle = `rgb(${Math.round(74 + shade)}, ${Math.round(48 + shade * 0.7)}, ${Math.round(31 + shade * 0.5)})`;
    ctx.fillRect(0, y, 512, 3.2);
  }

  // Fine horizontal grain streaks
  for (let s = 0; s < 65; s++) {
    const y = (s * 7.9) % 512;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.02 + s) * 2.5);
    }
    ctx.strokeStyle = s % 2 === 0 ? 'rgba(38, 22, 12, 0.25)' : 'rgba(122, 85, 58, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  return configureColorTexture(new THREE.CanvasTexture(canvas), maxAniso, 2, 2);
}

/** Procedural ceramic subway tile backsplash */
export function createTileBacksplashTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d4cabd'; // Grout
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const tileH = 512 / rows;
  const tileW = 512 / cols;
  const gap = 3;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : tileW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * tileW + offset + gap;
      const y = r * tileH + gap;
      const tint = ((r * 7 + c * 13) % 5) * 2;
      ctx.fillStyle = `rgb(${241 - tint}, ${235 - tint}, ${225 - tint})`;
      ctx.fillRect(x, y, tileW - gap * 2, tileH - gap * 2);

      // Subtle glossy highlight along top edge of each glazed tile
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(x + 2, y + 2, tileW - gap * 2 - 4, 5);
    }
  }

  return configureColorTexture(new THREE.CanvasTexture(canvas), maxAniso, 4, 2);
}

/** Procedural warm kitchen floor planks */
export function createFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#362318';
  ctx.fillRect(0, 0, 512, 512);

  const planks = 6;
  const h = 512 / planks;
  for (let p = 0; p < planks; p++) {
    const base = 52 + (p % 3) * 8;
    ctx.fillStyle = `rgb(${base + 14}, ${base - 4}, ${base - 18})`;
    ctx.fillRect(0, p * h + 2, 512, h - 3);
    ctx.fillStyle = 'rgba(20, 12, 6, 0.4)';
    ctx.fillRect(0, p * h, 512, 2);
  }

  return configureColorTexture(new THREE.CanvasTexture(canvas), maxAniso, 5, 5);
}

/** Crisp transparent graduation markings wrapped onto the 3D Glass Pitcher (0 to 1.5 cups) */
export function createPitcherScaleTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 1024, 512);

  // Place graduation ruler centered on the front-facing UV band (u ~ 0.5)
  const centerX = 512;
  const maxCups = 1.6;
  const bottomY = 472;
  const topY = 44;
  const span = bottomY - topY;

  const yForCup = (val: number) => bottomY - (val / maxCups) * span;

  // Vertical backbone hairline
  ctx.strokeStyle = 'rgba(185, 28, 28, 0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(centerX - 68, topY + 10);
  ctx.lineTo(centerX - 68, bottomY);
  ctx.stroke();

  const marks: Array<{ val: number; label: string; major: boolean; side: 'left' | 'right' }> = [
    { val: 0.25, label: '1/4', major: false, side: 'right' },
    { val: 1 / 3, label: '1/3', major: false, side: 'left' },
    { val: 0.5, label: '1/2', major: true, side: 'right' },
    { val: 2 / 3, label: '2/3', major: false, side: 'left' },
    { val: 0.75, label: '3/4', major: false, side: 'right' },
    { val: 1.0, label: '1 XÍC', major: true, side: 'right' },
    { val: 1.25, label: '1 1/4', major: false, side: 'right' },
    { val: 1.5, label: '1 1/2', major: true, side: 'right' },
  ];

  // Fine 1/8 and 1/5 ticks
  for (let k = 1; k <= 12; k++) {
    const val = k / 8;
    const y = yForCup(val);
    ctx.strokeStyle = 'rgba(255, 248, 238, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX - 68, y);
    ctx.lineTo(centerX - 42, y);
    ctx.stroke();
  }

  ctx.textBaseline = 'middle';
  marks.forEach((m) => {
    const y = yForCup(m.val);
    ctx.strokeStyle = m.major ? '#dc2626' : '#f8fafc';
    ctx.lineWidth = m.major ? 5 : 3;
    ctx.beginPath();
    if (m.side === 'right') {
      ctx.moveTo(centerX - 68, y);
      ctx.lineTo(centerX + (m.major ? 12 : -8), y);
    } else {
      ctx.moveTo(centerX - 110, y);
      ctx.lineTo(centerX - 68, y);
    }
    ctx.stroke();

    // High contrast shadow for readability against any liquid color
    ctx.font = m.major ? '700 34px "JetBrains Mono", monospace' : '600 26px "JetBrains Mono", monospace';
    const textX = m.side === 'right' ? centerX + 24 : centerX - 185;
    ctx.fillStyle = 'rgba(18, 16, 14, 0.75)';
    ctx.fillText(m.label, textX + 2, y + 2);
    ctx.fillStyle = m.major ? '#fef08a' : '#ffffff';
    ctx.fillText(m.label, textX, y);
  });

  // Title header at top
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('MEDIDOR DE FRAÇÕES', centerX - 112, 24);

  return configureColorTexture(new THREE.CanvasTexture(canvas), maxAniso);
}

/** Engraved metallic label for each interactive 3D measuring cup */
export function createCupLabelTexture(cup: Fraction, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Rich holiday burgundy plaque with brass frame
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 112);

  const label = formatFractionText(cup, false);
  ctx.fillStyle = '#fffbeb';
  ctx.font = '700 66px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 66);

  return configureColorTexture(new THREE.CanvasTexture(canvas), maxAniso);
}

/** Festive vintage mechanical kitchen timer face */
export function createTimerDialTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fdf8ee';
  ctx.beginPath();
  ctx.arc(256, 256, 250, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(256, 256, 232, 0, Math.PI * 2);
  ctx.stroke();

  // Ticks for 0..12 seconds/minutes
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2 - Math.PI / 2;
    const isMajor = i % 2 === 0;
    const r0 = isMajor ? 175 : 194;
    const r1 = 216;
    ctx.strokeStyle = isMajor ? '#1f2937' : '#9ca3af';
    ctx.lineWidth = isMajor ? 7 : 3;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(angle) * r0, 256 + Math.sin(angle) * r0);
    ctx.lineTo(256 + Math.cos(angle) * r1, 256 + Math.sin(angle) * r1);
    ctx.stroke();
  }

  ctx.fillStyle = '#1f2937';
  ctx.font = '700 34px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let n = 0; n < 12; n += 3) {
    const angle = (n / 12) * Math.PI * 2 - Math.PI / 2;
    const txt = n === 0 ? '0' : `${n}s`;
    ctx.fillText(txt, 256 + Math.cos(angle) * 138, 256 + Math.sin(angle) * 138);
  }

  // Festive holly dot center label
  ctx.fillStyle = '#15803d';
  ctx.font = '700 24px "Fraunces", serif';
  ctx.fillText('NATAL', 256, 336);

  return configureColorTexture(new THREE.CanvasTexture(canvas), maxAniso);
}

/** Soft radial contact shadow decal texture */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(12, 8, 5, 0.58)');
  grad.addColorStop(0.55, 'rgba(12, 8, 5, 0.24)');
  grad.addColorStop(1, 'rgba(12, 8, 5, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Floating crisp nameplate + optional live reaction sprite above a 3D chef avatar */
export function createAvatarLabelTexture(
  name: string,
  score: number,
  isLocal: boolean,
  reaction?: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 160);

  if (reaction) {
    // Festive cheer bubble above nameplate
    ctx.fillStyle = 'rgba(185, 28, 28, 0.94)';
    roundRect(ctx, 136, 8, 240, 52, 26);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(reaction, 256, 35);
  }

  // Main nameplate bar
  ctx.fillStyle = isLocal ? 'rgba(20, 42, 30, 0.92)' : 'rgba(24, 24, 28, 0.9)';
  roundRect(ctx, 56, 76, 400, 72, 16);
  ctx.fill();
  ctx.strokeStyle = isLocal ? '#34d399' : 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 3;
  ctx.stroke();

  const cleanName = (name || 'Chef').slice(0, 14);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isLocal ? `${cleanName} (Você)` : cleanName, 256, 102);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(`${score} pts`, 256, 131);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
