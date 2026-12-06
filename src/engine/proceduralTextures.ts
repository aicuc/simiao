import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** Weathered bluestone courtyard paving + matching bump texture */
export function createFlagstoneTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const [bc, bctx] = makeCanvas(size, size);

  ctx.fillStyle = '#1b1d20';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#202020';
  bctx.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 4;
  const tileW = size / cols;
  const tileH = size / rows;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (tileW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * tileW + offset;
      const y = r * tileH;
      const shade = 88 + Math.floor(Math.random() * 24);
      const blueTint = shade + 6;
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${blueTint})`;
      ctx.fillRect(x + 4, y + 4, tileW - 8, tileH - 8);

      bctx.fillStyle = `rgb(${180 + Math.floor(Math.random() * 40)}, 180, 180)`;
      bctx.fillRect(x + 4, y + 4, tileW - 8, tileH - 8);

      // Subtle mineral speckles & damp patches
      for (let i = 0; i < 95; i++) {
        const sx = x + 6 + Math.random() * (tileW - 12);
        const sy = y + 6 + Math.random() * (tileH - 12);
        const rad = 1 + Math.random() * 4;
        const dark = Math.random() > 0.5;
        ctx.fillStyle = dark ? 'rgba(18, 22, 24, 0.24)' : 'rgba(110, 120, 125, 0.14)';
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle moss hint near seams
      if (Math.random() > 0.45) {
        ctx.fillStyle = 'rgba(42, 68, 44, 0.22)';
        ctx.fillRect(x + 3, y + 3, tileW - 6, 4);
      }
    }
  }

  return {
    map: finalizeTexture(c, 12, 12, true),
    bumpMap: finalizeTexture(bc, 12, 12, false),
  };
}

/** Traditional dark Chinese tiled roof texture */
export function createRoofTileTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const [bc, bctx] = makeCanvas(size, size);

  ctx.fillStyle = '#2d343c';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#303030';
  bctx.fillRect(0, 0, size, size);

  const ridges = 12;
  const ridgeW = size / ridges;
  for (let i = 0; i < ridges; i++) {
    const x = i * ridgeW;
    const grad = ctx.createLinearGradient(x, 0, x + ridgeW, 0);
    grad.addColorStop(0, '#283038');
    grad.addColorStop(0.5, '#5c6a79');
    grad.addColorStop(1, '#232a32');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, ridgeW, size);

    const bgrad = bctx.createLinearGradient(x, 0, x + ridgeW, 0);
    bgrad.addColorStop(0, '#202020');
    bgrad.addColorStop(0.5, '#e8e8e8');
    bgrad.addColorStop(1, '#202020');
    bctx.fillStyle = bgrad;
    bctx.fillRect(x, 0, ridgeW, size);
  }

  // Horizontal tile overlap lines
  for (let y = 0; y < size; y += 32) {
    ctx.fillStyle = 'rgba(10, 10, 12, 0.55)';
    ctx.fillRect(0, y, size, 3);
    bctx.fillStyle = '#101010';
    bctx.fillRect(0, y, size, 3);
  }

  return {
    map: finalizeTexture(c, 6, 3, true),
    bumpMap: finalizeTexture(bc, 6, 3, false),
  };
}

/** Rich rosewood / vermilion lacquer wood grain texture */
export function createWoodTexture(baseHex: string, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 160; i++) {
    const x = Math.random() * 256;
    const w = 1 + Math.random() * 3;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0, 0, 0, 0.14)' : 'rgba(255, 210, 155, 0.13)';
    ctx.fillRect(x, 0, w, 256);
  }

  return finalizeTexture(c, repeatX, repeatY, true);
}

/** Interior hall polished dark stone/wood floor */
export function createHallFloorTexture(accentHex: string): THREE.CanvasTexture {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#1d1410';
  ctx.fillRect(0, 0, size, size);

  const grid = 4;
  const step = size / grid;
  for (let r = 0; r < grid; r++) {
    for (let col = 0; col < grid; col++) {
      const v = 26 + Math.floor(Math.random() * 10);
      ctx.fillStyle = `rgb(${v + 8}, ${v}, ${v - 4})`;
      ctx.fillRect(col * step + 2, r * step + 2, step - 4, step - 4);
    }
  }

  // Faint warm border sheen
  ctx.strokeStyle = accentHex;
  ctx.globalAlpha = 0.08;
  ctx.lineWidth = 2;
  for (let i = 0; i <= grid; i++) {
    ctx.beginPath();
    ctx.moveTo(i * step, 0);
    ctx.lineTo(i * step, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * step);
    ctx.lineTo(size, i * step);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  return finalizeTexture(c, 3, 3, true);
}

/** Carved gilded wooden Hall Name Plaque (匾额) */
export function createPlaqueTexture(hallName: string, subtitle: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(768, 256);

  // Lacquer background
  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, '#1e0e0a');
  bg.addColorStop(0.5, '#2b130d');
  bg.addColorStop(1, '#140906');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 256);

  // Outer & inner golden carved border
  ctx.strokeStyle = '#d9aa4e';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, 744, 232);
  ctx.strokeStyle = '#9c6e23';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, 712, 200);

  // Corner cloud accents
  const corners = [
    [36, 36],
    [732, 36],
    [36, 220],
    [732, 220],
  ];
  ctx.fillStyle = '#e5b95c';
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Main golden calligraphy text
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255, 196, 80, 0.45)';
  ctx.shadowBlur = 16;
  const textGrad = ctx.createLinearGradient(0, 65, 0, 165);
  textGrad.addColorStop(0, '#fff4cc');
  textGrad.addColorStop(0.5, '#ecc165');
  textGrad.addColorStop(1, '#b68027');
  ctx.fillStyle = textGrad;
  ctx.font = 'bold 92px "Noto Serif SC", "Songti SC", "STSong", serif';
  ctx.fillText(hallName, 384, 118);

  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(235, 198, 122, 0.78)';
  ctx.font = '500 24px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText(subtitle, 384, 192);

  return finalizeTexture(c, 1, 1, true);
}

/** Vertical crimson-gold couplet banner beside hall entrance */
export function createCoupletTexture(text: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(160, 768);
  const grad = ctx.createLinearGradient(0, 0, 0, 768);
  grad.addColorStop(0, '#4f1111');
  grad.addColorStop(0.5, '#681616');
  grad.addColorStop(1, '#3b0c0c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 160, 768);

  ctx.strokeStyle = '#d4a34a';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 144, 752);

  ctx.fillStyle = '#f5d484';
  ctx.font = 'bold 62px "Noto Serif SC", "Songti SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const chars = Array.from(text);
  const startY = 92;
  const stepY = (768 - 160) / Math.max(chars.length - 1, 1);
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, 80, startY + idx * stepY);
  });

  return finalizeTexture(c, 1, 1, true);
}

/** Sacred silk hanging banner (幢幡) / side wall mural scroll */
export function createTapestryTexture(accentColor: string, deityTitle: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 640);
  const bg = ctx.createLinearGradient(0, 0, 0, 640);
  bg.addColorStop(0, '#2c1510');
  bg.addColorStop(0.5, '#421a12');
  bg.addColorStop(1, '#1d0d09');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 640);

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, 228, 612);
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 208, 592);

  // Lotus / Mandala geometric crest at top
  ctx.save();
  ctx.translate(128, 140);
  ctx.strokeStyle = accentColor;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * 30, Math.sin(a) * 30, 18, 8, a, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Subtle vertical auspicious pattern lines
  ctx.fillStyle = accentColor;
  ctx.globalAlpha = 0.55;
  ctx.font = 'bold 34px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  const chars = Array.from(deityTitle.slice(0, 6));
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, 128, 260 + idx * 52);
  });
  ctx.globalAlpha = 1;

  return finalizeTexture(c, 1, 1, true);
}

/** Braided woven straw kneeling cushion (蒲团) texture */
export function createCushionTexture(): THREE.CanvasTexture {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#9a7a47';
  ctx.fillRect(0, 0, size, size);

  // Concentric woven straw rings
  for (let r = 8; r < size * 0.52; r += 7) {
    const hueShift = Math.sin(r * 0.25) * 14;
    ctx.strokeStyle = `rgb(${Math.round(166 + hueShift)}, ${Math.round(132 + hueShift * 0.8)}, ${Math.round(78 + hueShift * 0.4)})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Radial reed stitch marks
    ctx.strokeStyle = 'rgba(65, 45, 22, 0.32)';
    ctx.lineWidth = 2;
    const count = Math.max(12, Math.floor((2 * Math.PI * r) / 14));
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (r % 14) * 0.1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
      ctx.lineTo(cx + Math.cos(a) * (r + 3), cy + Math.sin(a) * (r + 3));
      ctx.stroke();
    }
  }

  return finalizeTexture(c, 1, 1, true);
}

/** Soft radial smoke puff sprite */
export function createSmokeSprite(): THREE.CanvasTexture {
  const size = 128;
  const [c, ctx] = makeCanvas(size, size);
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(235, 232, 226, 0.55)');
  grad.addColorStop(0.45, 'rgba(215, 212, 206, 0.22)');
  grad.addColorStop(1, 'rgba(200, 198, 192, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return finalizeTexture(c, 1, 1, true);
}

/** Soft warm golden halo / candle glow sprite */
export function createGlowSprite(innerRgba = 'rgba(255, 226, 150, 0.9)'): THREE.CanvasTexture {
  const size = 128;
  const [c, ctx] = makeCanvas(size, size);
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.35, 'rgba(255, 190, 90, 0.35)');
  grad.addColorStop(1, 'rgba(255, 160, 60, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return finalizeTexture(c, 1, 1, true);
}

/** Intricate carved Mandala Halo texture (背光轮) */
export function createMandalaHaloTexture(hexColor: string): THREE.CanvasTexture {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  const radGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 250);
  radGrad.addColorStop(0, 'rgba(255, 236, 175, 0.42)');
  radGrad.addColorStop(0.55, 'rgba(240, 188, 92, 0.16)');
  radGrad.addColorStop(1, 'rgba(240, 188, 92, 0)');
  ctx.fillStyle = radGrad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = hexColor;
  ctx.lineWidth = 3;
  [215, 196, 152, 114].forEach((r, idx) => {
    ctx.globalAlpha = idx === 0 ? 0.72 : 0.48;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 24 lotus petal rays
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 114, cy + Math.sin(a) * 114);
    ctx.lineTo(cx + Math.cos(a) * 212, cy + Math.sin(a) * 212);
    ctx.stroke();

    // Outer flame cusp
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 224, cy + Math.sin(a) * 224, 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 12 outer flame petals
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * 174, cy + Math.sin(a) * 174);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.globalAlpha = 1;
  return finalizeTexture(c, 1, 1, true);
}

/** Fine antique sculptural patina & subtle bump texture for 3D bronze/jade statues */
export function createSculpturePatinaTexture(baseHex: string, patinaHex: string): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const [bc, bctx] = makeCanvas(size, size);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 650; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 2 + Math.random() * 14;
    ctx.fillStyle = patinaHex;
    ctx.globalAlpha = 0.03 + Math.random() * 0.06;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const gVal = 110 + Math.floor(Math.random() * 40);
    bctx.fillStyle = `rgb(${gVal},${gVal},${gVal})`;
    bctx.globalAlpha = 0.14;
    bctx.beginPath();
    bctx.arc(x, y, r * 0.6, 0, Math.PI * 2);
    bctx.fill();
  }

  ctx.globalAlpha = 1;
  bctx.globalAlpha = 1;
  return {
    map: finalizeTexture(c, 2, 2, true),
    bumpMap: finalizeTexture(bc, 2, 2, false),
  };
}
