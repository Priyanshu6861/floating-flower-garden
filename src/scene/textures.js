import * as THREE from 'three';

/**
 * 2x2 blossom atlas with warm golden centers for the fairy-light heart garden.
 */
export function createGardenFlowerAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const shapes = [
    [5, 0.42],
    [12, 0.2],
    [8, 0.3],
    [6, 0.38],
  ];

  shapes.forEach(([petalCount, widthRatio], index) => {
    const cx = (index % 2) * 128 + 64;
    const cy = Math.floor(index / 2) * 128 + 64;

    for (let k = 0; k < petalCount; k++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((k / petalCount) * Math.PI * 2);
      const grad = ctx.createLinearGradient(0, 0, 0, -56);
      grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      grad.addColorStop(0.72, 'rgba(255, 255, 255, 0.88)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0.32)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, -30, 56 * widthRatio, 27, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const core = ctx.createRadialGradient(cx, cy, 1, cx, cy, 11);
    core.addColorStop(0, '#ffe399');
    core.addColorStop(1, '#ffd05e');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, 9.5, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 2x2 delicate neutral-ivory blossom atlas for portrait reconstruction.
 * Keeping centers soft white/ivory prevents yellow speckling over skin tones and eyes.
 */
export function createPortraitPetalAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const designs = [
    { count: 5, width: 0.44, length: 58, notch: 0.14 },
    { count: 6, width: 0.36, length: 56, notch: 0.06 },
    { count: 8, width: 0.27, length: 55, notch: 0.0 },
    { count: 5, width: 0.39, length: 54, notch: 0.08 },
  ];

  designs.forEach(({ count, width, length, notch }, index) => {
    const cell = 256;
    const cx = (index % 2) * cell + cell / 2;
    const cy = Math.floor(index / 2) * cell + cell / 2;
    const petalLen = length * 1.92;

    for (let k = 0; k < count; k++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((k / count) * Math.PI * 2 + (index === 3 ? 0.32 : 0));

      const rx = petalLen * width * 0.56;
      const ry = petalLen * 0.48;
      const grad = ctx.createRadialGradient(0, -ry * 0.72, 4, 0, -ry * 0.9, ry * 1.3);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
      grad.addColorStop(0.62, 'rgba(244, 244, 248, 0.94)');
      grad.addColorStop(1, 'rgba(226, 226, 234, 0.42)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.bezierCurveTo(-rx * 1.15, -ry * 0.52, -rx * 1.08, -ry * 1.8, -rx * notch * 1.8, -ry * 1.95);
      if (notch > 0) {
        ctx.quadraticCurveTo(0, -ry * (1.92 - notch * 1.15), rx * notch * 1.8, -ry * 1.95);
      }
      ctx.bezierCurveTo(rx * 1.08, -ry * 1.8, rx * 1.15, -ry * 0.52, 0, -4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    const center = ctx.createRadialGradient(cx, cy, 2, cx, cy, 28);
    center.addColorStop(0, 'rgba(255, 255, 255, 1)');
    center.addColorStop(0.65, 'rgba(235, 235, 242, 0.9)');
    center.addColorStop(1, 'rgba(235, 235, 242, 0)');
    ctx.fillStyle = center;
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Luminous butterfly wing silhouette with soft glowing rim.
 */
export function createButterflyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  const glow = ctx.createRadialGradient(80, 80, 6, 80, 80, 74);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
  glow.addColorStop(0.55, 'rgba(255, 255, 255, 0.72)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0.14)');
  ctx.fillStyle = glow;

  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(80 + side * 34, 58, 31, 37, side * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(80 + side * 26, 108, 21, 26, -side * 0.36, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(25, 16, 28, 0.85)';
  ctx.beginPath();
  ctx.ellipse(80, 82, 4, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft circular bokeh dot for twinkling stars.
 */
export function createStarTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.28, 'rgba(255, 250, 255, 0.82)');
  grad.addColorStop(0.65, 'rgba(210, 224, 255, 0.2)');
  grad.addColorStop(1, 'rgba(210, 224, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Textured luminous full moon with subtle maria shading.
 */
export function createMoonTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const body = ctx.createRadialGradient(112, 108, 12, 128, 128, 124);
  body.addColorStop(0, '#fffdf5');
  body.addColorStop(0.75, '#f6ebd0');
  body.addColorStop(1, '#dfd1b1');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(128, 128, 119, 0, Math.PI * 2);
  ctx.clip();

  const craters = [
    [92, 96, 28, 0.08],
    [156, 86, 24, 0.06],
    [164, 152, 34, 0.07],
    [82, 160, 22, 0.05],
    [126, 134, 18, 0.06],
  ];
  for (const [x, y, r, alpha] of craters) {
    const cg = ctx.createRadialGradient(x, y, 2, x, y, r);
    cg.addColorStop(0, `rgba(120, 108, 92, ${alpha})`);
    cg.addColorStop(1, 'rgba(120, 108, 92, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Radial atmospheric glow sprite used around the moon.
 */
export function createGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255, 244, 214, 0.55)');
  grad.addColorStop(0.35, 'rgba(218, 226, 255, 0.2)');
  grad.addColorStop(0.7, 'rgba(164, 182, 240, 0.05)');
  grad.addColorStop(1, 'rgba(164, 182, 240, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
