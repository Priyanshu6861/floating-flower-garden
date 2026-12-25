/**
 * Deterministic PRNG (Mulberry32) so floral layouts remain balanced across runs.
 */
export function createSeededRandom(seed = 20261225) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Parametric heart curve scaled to world units on the XZ ground plane.
 */
export function heartPoint(angle, scale = 5) {
  const s = Math.sin(angle);
  const rawX = 16 * s * s * s;
  const rawZ = -(
    13 * Math.cos(angle)
    - 5 * Math.cos(2 * angle)
    - 2 * Math.cos(3 * angle)
    - Math.cos(4 * angle)
  );
  const factor = scale / 16;
  return [rawX * factor, rawZ * factor];
}

/**
 * Generates a closed polygon approximation of the heart outline.
 */
export function buildHeartRim(segments = 200, scale = 5) {
  const rim = [];
  for (let i = 0; i < segments; i++) {
    rim.push(heartPoint((i / segments) * Math.PI * 2, scale));
  }
  return rim;
}

/**
 * Ray-casting point-in-polygon check against a precomputed heart rim.
 */
export function isPointInHeart(x, z, rim) {
  let inside = false;
  for (let i = 0, j = rim.length - 1; i < rim.length; j = i++) {
    const [xi, zi] = rim[i];
    const [xj, zj] = rim[j];
    const intersects = (zi > z) !== (zj > z)
      && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi;
    if (intersects) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * Samples a uniformly distributed point inside the heart boundary.
 */
export function samplePointInHeart(rng, scale, rim, maxAttempts = 64) {
  const span = scale * 2.15;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const x = (rng() - 0.5) * span;
    const z = (rng() - 0.5) * span;
    if (isPointInHeart(x, z, rim)) {
      return [x, z];
    }
  }
  const [hx, hz] = heartPoint(rng() * Math.PI * 2, scale * 0.55);
  return [hx, hz];
}
