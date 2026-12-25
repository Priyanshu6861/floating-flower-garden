import * as THREE from 'three';
import {
  buildHeartRim,
  createSeededRandom,
  heartPoint,
  isPointInHeart,
  samplePointInHeart,
} from '../math/heart.js';
import { createGardenFlowerAtlas } from './textures.js';

export function createHeartGarden(scene, config) {
  const {
    heartSize,
    rimCount,
    heartFlowers,
    meadowFlowers,
    blinkSpeed,
    rimColour,
    flowerColours,
  } = config;

  const rng = createSeededRandom(442019);
  const rim = buildHeartRim(220, heartSize);
  const pos = [];
  const col = [];
  const dat = []; // size, atlasCell, phaseSeed, role (-1 meadow, 0 heart, 1 rim)

  const addFlower = (x, y, z, hex, size, role, variant = Math.floor(rng() * 4)) => {
    const color = new THREE.Color(hex);
    pos.push(x, y, z);
    col.push(color.r, color.g, color.b);
    dat.push(size, variant, rng(), role);
  };

  // White luminous border following the heart curve.
  for (let i = 0; i < rimCount; i++) {
    const [hx, hz] = heartPoint((i / rimCount) * Math.PI * 2, heartSize);
    addFlower(
      hx + (rng() - 0.5) * 0.18,
      0.28 + rng() * 0.08,
      hz + (rng() - 0.5) * 0.18,
      rimColour,
      0.48 + rng() * 0.1,
      1,
      2,
    );
  }

  // Two rose-rich rows echo the heart shape just beyond its luminous inner rim.
  for (let row = 0; row < 2; row++) {
    const scale = heartSize + 0.38 + row * 0.36;
    const count = 360 + row * 48;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const [hx, hz] = heartPoint(angle, scale);
      const color = flowerColours[Math.floor(rng() * flowerColours.length)];
      addFlower(
        hx + (rng() - 0.5) * 0.14,
        0.25 + rng() * 0.12,
        hz + (rng() - 0.5) * 0.14,
        color,
        0.34 + rng() * 0.13,
        1,
        row === 0 ? 1 : 3,
      );
    }
  }

  // Colorful fairy-light flowers inside the heart contour.
  for (let n = 0; n < heartFlowers; n++) {
    const [x, z] = samplePointInHeart(rng, heartSize, rim);
    addFlower(
      x,
      0.14 + rng() * 0.28,
      z,
      flowerColours[Math.floor(rng() * flowerColours.length)],
      0.32 + rng() * 0.2,
      0,
      rng() < 0.56 ? (rng() < 0.55 ? 1 : 3) : (rng() < 0.5 ? 0 : 2),
    );
  }

  // A loose trail of rose petals leads from the foreground to the heart's tip.
  for (let n = 0; n < 220; n++) {
    const t = rng();
    const x = Math.sin(t * Math.PI) * 0.18 + (rng() - 0.5) * (0.38 + t * 0.7);
    const z = heartSize + 0.35 + t * 5.4 + (rng() - 0.5) * 0.45;
    addFlower(
      x,
      0.12 + rng() * 0.06,
      z,
      flowerColours[Math.floor(rng() * flowerColours.length)],
      0.12 + rng() * 0.12,
      -1,
      rng() < 0.7 ? 1 : 3,
    );
  }

  // Dimmer outer meadow extending softly into the night fog.
  for (let n = 0; n < meadowFlowers;) {
    const angle = rng() * Math.PI * 2;
    const radius = heartSize * 1.28 + Math.pow(rng(), 0.85) * 24;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (isPointInHeart(x, z, rim)) {
      continue;
    }
    addFlower(
      x,
      0.12 + rng() * 0.22,
      z,
      flowerColours[Math.floor(rng() * flowerColours.length)],
      0.28 + rng() * 0.16,
      -1,
      rng() < 0.5 ? 2 : 0,
    );
    n++;
  }

  const atlas = createGardenFlowerAtlas();
  const uniforms = {
    uTime: { value: 0 },
    uTex: { value: atlas },
    uScale: { value: 900 },
    uGather: { value: 0 },
  };

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geometry.setAttribute('aDat', new THREE.Float32BufferAttribute(dat, 4));

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 aDat;
      uniform float uTime;
      uniform float uScale;
      uniform float uGather;
      varying vec3 vColor;
      varying vec2 vCell;
      varying float vBright;
      varying float vRot;

      void main() {
        vec3 p = position;
        float sway = sin(uTime * 0.9 + aDat.z * 25.0 + p.x * 0.4) * 0.035;
        p.x += sway;
        p.y += cos(uTime * 1.1 + aDat.z * 19.0) * 0.018;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;

        float isRim = step(0.5, aDat.w);
        float isMeadow = step(aDat.w, -0.5);
        float isInterior = (1.0 - isRim) * (1.0 - isMeadow);

        // Smooth dual-wave fairy-light sparkle without harsh binary strobe.
        float speed = ${blinkSpeed.toFixed(2)} * (0.7 + aDat.z * 0.8);
        float w1 = sin(uTime * speed + aDat.z * 62.83);
        float w2 = sin(uTime * (speed * 1.73) + aDat.z * 31.41);
        float fairy = smoothstep(-0.35, 0.92, w1 * 0.62 + w2 * 0.38);
        float twinkle = 0.2 + 0.98 * fairy;

        // Rim blooms breathe steadily and glow brighter than inner meadow.
        float rimGlow = 0.88 + 0.22 * sin(uTime * 2.1 + aDat.z * 22.0);
        float bright = mix(twinkle, rimGlow, isRim);
        bright *= mix(1.0, 0.56, isMeadow);

        // Subtle pulse as flowers lend their petals upward, then settle softly below.
        float pulse = sin(clamp(uGather, 0.0, 1.0) * 3.14159265) * 0.24 * isInterior;
        float gatherDim = mix(1.0, mix(0.46, 0.8, isRim), uGather);
        vBright = (bright + pulse) * gatherDim;

        vColor = color;
        vCell = vec2(mod(aDat.y, 2.0), floor(aDat.y / 2.0));
        vRot = aDat.z * 6.28318 + sin(uTime * 0.35 + aDat.z * 12.0) * 0.14;

        float sizePulse = 0.92 + 0.14 * fairy * isInterior;
        gl_PointSize = clamp(aDat.x * sizePulse * uScale / max(-mv.z, 0.4), 1.5, 76.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uTex;
      varying vec3 vColor;
      varying vec2 vCell;
      varying float vBright;
      varying float vRot;

      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float cs = cos(vRot);
        float sn = sin(vRot);
        vec2 rc = vec2(cs * c.x - sn * c.y, sn * c.x + cs * c.y) + 0.5;
        if (rc.x < 0.0 || rc.x > 1.0 || rc.y < 0.0 || rc.y > 1.0) discard;
        vec2 uv = (vCell + vec2(0.02 + rc.x * 0.96, 0.98 - rc.y * 0.96)) * 0.5;
        vec4 tex = texture2D(uTex, uv);
        if (tex.a < 0.06) discard;
        gl_FragColor = vec4(vColor * tex.rgb * vBright, tex.a);
      }
    `,
  });

  const points = new THREE.Points(geometry, material);
  scene.add(points);

  return {
    update(elapsed, gather, pixelScale) {
      uniforms.uTime.value = elapsed;
      uniforms.uGather.value = gather;
      uniforms.uScale.value = pixelScale;
    },
    dispose() {
      scene.remove(points);
      geometry.dispose();
      material.dispose();
      atlas.dispose();
    },
  };
}
