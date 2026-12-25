import { buildHeartRim, createSeededRandom, samplePointInHeart } from '../math/heart.js';

function clamp01(value) {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Exact piecewise sRGB -> Linear conversion so raw ShaderMaterial matches OutputPass.
 */
export function srgbToLinear(c) {
  const v = clamp01(c);
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

/**
 * Computes luminance, Sobel edge magnitude, and soft oval portrait mask for every pixel.
 */
export function computeImportanceField(rgba, width, height, options = {}) {
  const { vignette = true } = options;
  const total = width * height;
  const luma = new Float32Array(total);
  const edge = new Float32Array(total);
  const mask = new Float32Array(total);

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    luma[i] = (0.2126 * rgba[p] + 0.7152 * rgba[p + 1] + 0.0722 * rgba[p + 2]) / 255;
  }

  for (let y = 0; y < height; y++) {
    const ny = (y + 0.5) / height;
    const y0 = y > 0 ? y - 1 : 0;
    const y2 = y < height - 1 ? y + 1 : height - 1;

    for (let x = 0; x < width; x++) {
      const nx = (x + 0.5) / width;
      const x0 = x > 0 ? x - 1 : 0;
      const x2 = x < width - 1 ? x + 1 : width - 1;

      const gx = (
        -luma[y0 * width + x0] + luma[y0 * width + x2]
        - 2 * luma[y * width + x0] + 2 * luma[y * width + x2]
        - luma[y2 * width + x0] + luma[y2 * width + x2]
      );
      const gy = (
        -luma[y0 * width + x0] - 2 * luma[y0 * width + x] - luma[y0 * width + x2]
        + luma[y2 * width + x0] + 2 * luma[y2 * width + x] + luma[y2 * width + x2]
      );

      const idx = y * width + x;
      edge[idx] = clamp01(Math.hypot(gx, gy) * 1.45);

      if (vignette) {
        const dx = (nx - 0.5) / 0.49;
        const dy = (ny - 0.52) / 0.51;
        const radial = Math.hypot(dx, dy);
        mask[idx] = 1 - smoothstep(0.76, 1.07, radial);
      } else {
        mask[idx] = 1;
      }
    }
  }

  return { luma, edge, mask };
}

/**
 * Samples pixel color via bilinear interpolation for smooth sub-pixel floral fidelity.
 */
function sampleColorBilinear(rgba, width, height, u, v) {
  const fx = clamp01(u) * (width - 1);
  const fy = clamp01(v) * (height - 1);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(x0 + 1, width - 1);
  const y1 = Math.min(y0 + 1, height - 1);
  const tx = fx - x0;
  const ty = fy - y0;

  const i00 = (y0 * width + x0) * 4;
  const i10 = (y0 * width + x1) * 4;
  const i01 = (y1 * width + x0) * 4;
  const i11 = (y1 * width + x1) * 4;

  const mix = (channel) => {
    const top = rgba[i00 + channel] * (1 - tx) + rgba[i10 + channel] * tx;
    const bot = rgba[i01 + channel] * (1 - tx) + rgba[i11 + channel] * tx;
    return (top * (1 - ty) + bot * ty) / 255;
  };

  return [mix(0), mix(1), mix(2)];
}

/**
 * Shapes sRGB portrait colors so skin tones stay warm and dark hair reads softly
 * against the night sky instead of disappearing into black holes.
 */
function shapePortraitColor(r, g, b, isHalo = false) {
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // Subtle vibrancy boost counters ACES desaturation in soft highlights.
  const sat = isHalo ? 1.18 : 1.09;
  let sr = luma + (r - luma) * sat;
  let sg = luma + (g - luma) * sat;
  let sb = luma + (b - luma) * sat;

  // Lift very dark hair/shadow petals with a delicate moonlit espresso-plum tint.
  const shadowLift = Math.max(0, 0.2 - luma) * 0.42;
  sr = clamp01(sr + shadowLift * 0.96);
  sg = clamp01(sg + shadowLift * 0.82);
  sb = clamp01(sb + shadowLift * 0.98);

  // Softly prevent bright background highlights from crossing bloom washout threshold.
  const peak = Math.max(sr, sg, sb);
  const scale = peak > 0.93 ? 0.93 / peak : 1;

  return [
    srgbToLinear(sr * scale),
    srgbToLinear(sg * scale),
    srgbToLinear(sb * scale),
  ];
}

/**
 * Generates stratified, edge-weighted, painter-ordered floating flower attributes.
 * Every petal originates inside the parametric heart contour.
 */
export function samplePhotoPetals(rgba, width, height, options = {}) {
  const {
    budget = 18500,
    haloCount = 420,
    portraitHeight = 6.6,
    portraitCenterY = 4.45,
    heartSize = 5.2,
    vignette = true,
    seed = 20261225,
  } = options;

  const rng = createSeededRandom(seed);
  const rim = buildHeartRim(200, heartSize);
  const aspect = width / height;
  const portraitWidth = portraitHeight * aspect;
  const baseY = portraitCenterY - portraitHeight / 2;

  const { luma, edge, mask } = computeImportanceField(rgba, width, height, { vignette });

  // Reserve ~24% of the budget for crisp extra blossoms along facial/edge features.
  const baseBudget = Math.max(400, Math.round(budget * 0.76));
  const detailBudget = Math.max(0, budget - baseBudget);

  // Scale lattice so accepted cells inside the soft vignette approach baseBudget.
  const vignetteFill = vignette ? 0.74 : 1;
  const estimatedCells = baseBudget / vignetteFill;
  const cols = Math.max(24, Math.round(Math.sqrt(estimatedCells * aspect)));
  const rows = Math.max(24, Math.round(cols / aspect));

  const cellSpan = portraitHeight / rows;
  const records = [];

  const pushRecord = (u, v, layer, isHalo = false) => {
    const px = Math.min(width - 1, Math.max(0, Math.floor(u * width)));
    const py = Math.min(height - 1, Math.max(0, Math.floor(v * height)));
    const idx = py * width + px;
    const e = edge[idx];
    const k = luma[idx];
    const m = mask[idx];

    const [rawR, rawG, rawB] = sampleColorBilinear(rgba, width, height, u, v);
    const [cr, cg, cb] = shapePortraitColor(rawR, rawG, rawB, isHalo);

    let x = (u - 0.5) * portraitWidth;
    let y = baseY + (1 - v) * portraitHeight;
    // Delicate 3D sculptural relief so orbiting reveals layered floating petals.
    let z = (k - 0.45) * 0.42 + e * 0.14 + (rng() - 0.5) * 0.08;

    let size;
    let alpha;
    let waveDamp;

    if (isHalo) {
      const pushOut = 0.28 + rng() * 0.75;
      const angle = Math.atan2(y - portraitCenterY, x);
      x += Math.cos(angle) * pushOut;
      y += Math.sin(angle) * pushOut * 0.85;
      z += (rng() - 0.5) * 1.4;
      size = cellSpan * (2.6 + rng() * 2.1);
      alpha = 0.3 + rng() * 0.32;
      waveDamp = 1.65;
    } else if (layer === 2) {
      // Micro detail accent blossoms drawn last over edges (eyes, glasses, bindi, lips, earring).
      size = cellSpan * (1.75 + (1 - e) * 0.45 + rng() * 0.3);
      alpha = (0.86 + rng() * 0.14) * clamp01(m * 1.15);
      waveDamp = 0.28;
      z += 0.05;
    } else {
      // Smooth backdrop/base tapestry blossoms; smaller near edges for crispness.
      const sizeFactor = 3.25 - e * 1.15 + (1 - m) * 0.85;
      size = cellSpan * (sizeFactor + (rng() - 0.5) * 0.35);
      alpha = (0.76 + 0.2 * clamp01(k * 1.2 + 0.25)) * smoothstep(0.02, 0.42, m);
      // Keep the central face region steadier while letting outer petals ripple more freely.
      const centerDist = Math.hypot((u - 0.5) / 0.38, (v - 0.48) / 0.38);
      waveDamp = 0.22 + smoothstep(0.35, 1.25, centerDist) * 0.95;
    }

    const [fx, fz] = samplePointInHeart(rng, heartSize, rim);
    const fy = 0.2 + rng() * 0.25;
    const radialHeart = clamp01(Math.hypot(fx, fz) / (heartSize * 1.15));
    // Stagger lift-off smoothly so inner heart blooms rise slightly ahead of outer petals.
    const delay = clamp01(radialHeart * 0.36 + (1 - v) * 0.2 + rng() * 0.28);

    records.push({
      layer,
      x,
      y,
      z,
      fx,
      fy,
      fz,
      cr,
      cg,
      cb,
      size,
      alpha,
      delay,
      cell: Math.floor(rng() * 4),
      rot: rng() * Math.PI * 2,
      waveDamp,
      seed: rng(),
    });
  };

  const detailCandidates = [];

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const u = clamp01((col + 0.14 + rng() * 0.72) / cols);
      const v = clamp01((row + 0.14 + rng() * 0.72) / rows);
      const px = Math.min(width - 1, Math.floor(u * width));
      const py = Math.min(height - 1, Math.floor(v * height));
      const idx = py * width + px;
      const m = mask[idx];
      const e = edge[idx];

      if (m <= 0.015) {
        continue;
      }

      // Soft organic dissolution along the outer floral vignette border.
      if (m < 0.65 && rng() > Math.pow(m / 0.65, 0.85)) {
        continue;
      }

      const layer = e > 0.26 && m > 0.35 ? 1 : 0;
      pushRecord(u, v, layer, false);

      // Candidate pool for crisp extra blossoms along eyes, glasses, lips, and earring.
      if (e > 0.19 && m > 0.38) {
        detailCandidates.push({ u, v, score: e * (0.65 + 0.35 * m) + rng() * 0.08 });
      }
    }
  }

  detailCandidates.sort((a, b) => b.score - a.score);
  const actualDetail = Math.min(detailBudget, detailCandidates.length);
  for (let i = 0; i < actualDetail; i++) {
    const c = detailCandidates[i];
    const ju = clamp01(c.u + (rng() - 0.5) / cols * 0.55);
    const jv = clamp01(c.v + (rng() - 0.5) / rows * 0.55);
    pushRecord(ju, jv, 2, false);
  }

  // Dreamy stray blossoms drifting around the outer floral halo.
  for (let i = 0; i < haloCount; i++) {
    const angle = rng() * Math.PI * 2;
    const rad = 0.74 + rng() * 0.2;
    const u = clamp01(0.5 + Math.cos(angle) * rad * 0.49);
    const v = clamp01(0.52 + Math.sin(angle) * rad * 0.51);
    pushRecord(u, v, -1, true);
  }

  // Painter's order: halo -> smooth base blooms -> edge base blooms -> micro detail on top.
  records.sort((a, b) => a.layer - b.layer);

  const count = records.length;
  const positions = new Float32Array(count * 3);
  const from = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4); // size, atlasCell, delay, alpha
  const extra = new Float32Array(count * 4); // rotation, waveDamp, seed, isHalo

  for (let i = 0; i < count; i++) {
    const r = records[i];
    const i3 = i * 3;
    const i4 = i * 4;

    positions[i3] = r.x;
    positions[i3 + 1] = r.y;
    positions[i3 + 2] = r.z;

    from[i3] = r.fx;
    from[i3 + 1] = r.fy;
    from[i3 + 2] = r.fz;

    colors[i3] = r.cr;
    colors[i3 + 1] = r.cg;
    colors[i3 + 2] = r.cb;

    meta[i4] = r.size;
    meta[i4 + 1] = r.cell;
    meta[i4 + 2] = r.delay;
    meta[i4 + 3] = r.alpha;

    extra[i4] = r.rot;
    extra[i4 + 1] = r.waveDamp;
    extra[i4 + 2] = r.seed;
    extra[i4 + 3] = r.layer === -1 ? 1 : 0;
  }

  return {
    count,
    positions,
    from,
    colors,
    meta,
    extra,
    width: portraitWidth,
    height: portraitHeight,
  };
}
