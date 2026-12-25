import * as THREE from 'three';
import { createSeededRandom } from '../math/heart.js';
import { createGlowTexture, createMoonTexture, createStarTexture } from './textures.js';

export function createSkyAndGround(scene) {
  const rng = createSeededRandom(994123);
  const disposables = [];

  // Deep midnight sky dome gradient (obsidian zenith -> soft indigo horizon).
  const skyGeo = new THREE.SphereGeometry(240, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vWorldDir;
      void main() {
        float h = clamp(vWorldDir.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 horizon = vec3(0.032, 0.028, 0.085);
        vec3 mid = vec3(0.011, 0.012, 0.038);
        vec3 zenith = vec3(0.004, 0.005, 0.015);
        vec3 col = mix(horizon, mid, smoothstep(0.45, 0.65, h));
        col = mix(col, zenith, smoothstep(0.65, 1.0, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);
  disposables.push(skyGeo, skyMat);

  // Dark meadow ground beneath the heart garden.
  const groundGeo = new THREE.CircleGeometry(72, 72);
  const groundMat = new THREE.MeshBasicMaterial({ color: 0x030806 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  disposables.push(groundGeo, groundMat);

  // Twinkling multi-size starfield with subtle cool and warm star hues.
  const starCount = 3200;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const starDat = new Float32Array(starCount * 3); // size, phase, twinkleSpeed
  const starTints = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#dce8ff'),
    new THREE.Color('#ffe9d6'),
    new THREE.Color('#f4dfff'),
  ];

  for (let i = 0; i < starCount; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(rng() * 0.94 + 0.04);
    const radius = 115 + rng() * 55;
    const sinPhi = Math.sin(phi);

    starPos[i * 3] = radius * sinPhi * Math.cos(theta);
    starPos[i * 3 + 1] = radius * Math.cos(phi) + 4;
    starPos[i * 3 + 2] = radius * sinPhi * Math.sin(theta);

    const tint = starTints[Math.floor(rng() * starTints.length)];
    starCol[i * 3] = tint.r;
    starCol[i * 3 + 1] = tint.g;
    starCol[i * 3 + 2] = tint.b;

    starDat[i * 3] = 0.65 + Math.pow(rng(), 2.4) * 2.1;
    starDat[i * 3 + 1] = rng() * Math.PI * 2;
    starDat[i * 3 + 2] = 0.7 + rng() * 1.9;
  }

  const starTex = createStarTexture();
  const starUniforms = {
    uTime: { value: 0 },
    uTex: { value: starTex },
    uScale: { value: 1 },
  };
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  starGeo.setAttribute('aStar', new THREE.BufferAttribute(starDat, 3));

  const starMat = new THREE.ShaderMaterial({
    uniforms: starUniforms,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 aStar;
      uniform float uTime;
      uniform float uScale;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.62 + 0.38 * sin(uTime * aStar.z + aStar.y);
        vTwinkle = tw;
        vColor = color;
        gl_PointSize = clamp(aStar.x * uScale / max(-mv.z, 1.0) * (0.85 + 0.25 * tw), 1.5, 16.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uTex;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec4 tex = texture2D(uTex, gl_PointCoord);
        if (tex.a < 0.02) discard;
        gl_FragColor = vec4(vColor * vTwinkle * 1.05, tex.a * vTwinkle);
      }
    `,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);
  disposables.push(starGeo, starMat, starTex);

  // Luminous cratered moon with soft halo sprite positioned behind the garden.
  const moonTex = createMoonTexture();
  const moonGeo = new THREE.CircleGeometry(4.2, 48);
  const moonMat = new THREE.MeshBasicMaterial({
    map: moonTex,
    transparent: true,
    fog: false,
  });
  const moon = new THREE.Mesh(moonGeo, moonMat);
  moon.position.set(17, 17.5, -78);
  moon.lookAt(0, 4, 0);
  scene.add(moon);

  const glowTex = createGlowTexture();
  const glowMat = new THREE.SpriteMaterial({
    map: glowTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    opacity: 0.75,
  });
  const moonGlow = new THREE.Sprite(glowMat);
  moonGlow.position.copy(moon.position);
  moonGlow.scale.set(22, 22, 1);
  scene.add(moonGlow);
  disposables.push(moonGeo, moonMat, moonTex, glowMat, glowTex);

  return {
    update(elapsed, pixelScale) {
      starUniforms.uTime.value = elapsed;
      starUniforms.uScale.value = pixelScale * 0.42;
    },
    dispose() {
      scene.remove(sky, ground, stars, moon, moonGlow);
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}
