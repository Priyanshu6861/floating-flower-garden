import * as THREE from 'three';
import { createSeededRandom } from '../math/heart.js';
import { createButterflyTexture } from './textures.js';

export function createButterflies(scene, config, isMobile, portraitCenterY) {
  const count = isMobile ? config.mobileCount : config.desktopCount;
  const rng = createSeededRandom(718293);
  const texture = createButterflyTexture();
  const group = new THREE.Group();
  const butterflies = [];
  const materials = [];

  for (let i = 0; i < count; i++) {
    const mat = new THREE.SpriteMaterial({
      map: texture,
      color: config.colours[i % config.colours.length],
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 0.72 + rng() * 0.25,
    });
    materials.push(mat);

    const sprite = new THREE.Sprite(mat);
    const orbitPortrait = i < Math.round(count * 0.46);
    sprite.userData = {
      orbitPortrait,
      radius: orbitPortrait ? 3.2 + rng() * 2.1 : 1.2 + rng() * 4.9,
      angle: rng() * Math.PI * 2,
      speed: (rng() < 0.25 ? -1 : 1) * (0.2 + rng() * 0.34),
      baseHeight: 1.15 + rng() * 1.45,
      portraitHeight: portraitCenterY - 2.6 + rng() * 5.8,
      flapFreq: 10 + rng() * 8,
      size: 0.26 + rng() * 0.16,
      wobble: rng() * Math.PI * 2,
    };
    group.add(sprite);
    butterflies.push(sprite);
  }

  scene.add(group);

  return {
    update(elapsed, gather) {
      const e = gather * gather * (3 - 2 * gather);
      for (const b of butterflies) {
        const u = b.userData;
        const a = u.angle + elapsed * u.speed;
        const r = u.radius + Math.sin(elapsed * 0.7 + u.wobble) * 0.38;
        const bob = Math.sin(elapsed * 1.35 + u.wobble) * 0.24;

        const targetY = u.orbitPortrait
          ? THREE.MathUtils.lerp(u.baseHeight, u.portraitHeight, e)
          : u.baseHeight + e * 0.25;

        const zStretch = u.orbitPortrait ? THREE.MathUtils.lerp(1, 0.58, e) : 1;
        b.position.set(Math.cos(a) * r, targetY + bob, Math.sin(a) * r * zStretch);

        const flap = 0.32 + 0.68 * Math.abs(Math.sin(elapsed * u.flapFreq + u.wobble));
        b.scale.set(u.size * flap, u.size * 0.88, 1);
      }
    },
    dispose() {
      scene.remove(group);
      for (const mat of materials) {
        mat.dispose();
      }
      texture.dispose();
    },
  };
}
