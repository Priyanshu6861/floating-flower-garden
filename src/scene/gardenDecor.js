import * as THREE from 'three';
import { heartPoint } from '../math/heart.js';
import { createGlowTexture, createRoseBloomTexture } from './textures.js';

function makeHeartCurve(scale, height) {
  const points = [];
  for (let i = 0; i < 180; i++) {
    const [x, z] = heartPoint((i / 180) * Math.PI * 2, scale);
    points.push(new THREE.Vector3(x, height, z));
  }
  return new THREE.CatmullRomCurve3(points, true, 'centripetal');
}

function makePathCurve(side) {
  const points = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    points.push(new THREE.Vector3(
      side * (0.72 + t * 0.38 + Math.sin(t * Math.PI) * 0.2),
      0.075,
      5.65 + t * 5.9,
    ));
  }
  return new THREE.CatmullRomCurve3(points, false, 'centripetal');
}

export function createGardenDecor(scene, config) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  const objects = [];
  const flowerColours = config.flowerColours;

  const add = (object) => {
    scene.add(object);
    objects.push(object);
    if (object.geometry) geometries.add(object.geometry);
    if (object.material) {
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        materials.add(material);
      }
    }
    return object;
  };

  // A pair of winding rose-colored path edges leads toward the heart.
  for (const side of [-1, 1]) {
    const path = new THREE.TubeGeometry(makePathCurve(side), 48, 0.035, 5, false);
    add(new THREE.Mesh(path, new THREE.MeshBasicMaterial({
      color: side < 0 ? '#a64e63' : '#c16b78',
      transparent: true,
      opacity: 0.78,
    })));
  }

  // Leafy stems run just outside the two rose borders.
  const vineCurve = makeHeartCurve(config.heartSize + 0.96, 0.12);
  const vineGeometry = new THREE.TubeGeometry(vineCurve, 220, 0.045, 5, true);
  add(new THREE.Mesh(vineGeometry, new THREE.MeshBasicMaterial({ color: '#365b3d' })));

  const leafGeometry = new THREE.SphereGeometry(1, 8, 6);
  const leafMaterial = new THREE.MeshBasicMaterial({ color: '#698355' });
  const leafCount = 180;
  const leaves = new THREE.InstancedMesh(leafGeometry, leafMaterial, leafCount);
  const leafDummy = new THREE.Object3D();
  for (let i = 0; i < leafCount; i++) {
    const t = i / leafCount;
    const point = vineCurve.getPointAt(t);
    const tangent = vineCurve.getTangentAt(t);
    const side = i % 2 === 0 ? -1 : 1;
    const angle = Math.atan2(tangent.x, tangent.z) + side * 0.85;
    leafDummy.position.set(
      point.x + Math.cos(angle) * 0.15,
      point.y + 0.04 + (i % 3) * 0.018,
      point.z - Math.sin(angle) * 0.15,
    );
    leafDummy.rotation.set(0, -angle, side * 0.28);
    leafDummy.scale.set(0.105, 0.035, 0.24);
    leafDummy.updateMatrix();
    leaves.setMatrixAt(i, leafDummy.matrix);
    leaves.setColorAt(i, new THREE.Color(i % 4 === 0 ? '#8a9b60' : '#567647'));
  }
  leaves.instanceMatrix.needsUpdate = true;
  if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  add(leaves);

  // A rose-covered arch frames the far side of the garden.
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.25, 0.14, -6.15),
    new THREE.Vector3(-3.25, 2.1, -6.15),
    new THREE.Vector3(-2.55, 3.65, -6.15),
    new THREE.Vector3(-1.25, 4.55, -6.15),
    new THREE.Vector3(0, 4.8, -6.15),
    new THREE.Vector3(1.25, 4.55, -6.15),
    new THREE.Vector3(2.55, 3.65, -6.15),
    new THREE.Vector3(3.25, 2.1, -6.15),
    new THREE.Vector3(3.25, 0.14, -6.15),
  ], false, 'centripetal');
  add(new THREE.Mesh(
    new THREE.TubeGeometry(archCurve, 120, 0.105, 8, false),
    new THREE.MeshBasicMaterial({ color: '#765247' }),
  ));

  const roseTexture = createRoseBloomTexture();
  textures.add(roseTexture);
  for (let i = 0; i < 34; i++) {
    const t = 0.04 + (i / 33) * 0.92;
    const point = archCurve.getPointAt(t);
    const spriteMaterial = new THREE.SpriteMaterial({
      map: roseTexture,
      color: flowerColours[i % flowerColours.length],
      transparent: true,
      depthWrite: false,
      fog: true,
    });
    materials.add(spriteMaterial);
    const rose = new THREE.Sprite(spriteMaterial);
    rose.position.copy(point);
    const size = 0.31 + (i % 4) * 0.035;
    rose.scale.set(size, size, 1);
    add(rose);
  }

  // Warm lanterns sit in pairs along the petal path.
  const glowTexture = createGlowTexture();
  textures.add(glowTexture);
  const postGeometry = new THREE.CylinderGeometry(0.035, 0.055, 1.2, 8);
  const baseGeometry = new THREE.CylinderGeometry(0.14, 0.18, 0.1, 8);
  const lampGeometry = new THREE.SphereGeometry(0.16, 12, 10);
  const capGeometry = new THREE.ConeGeometry(0.2, 0.2, 6);
  const metalMaterial = new THREE.MeshBasicMaterial({ color: '#74553b' });
  const lampMaterial = new THREE.MeshBasicMaterial({ color: '#ffd58b' });
  const glowMaterial = new THREE.SpriteMaterial({
    map: glowTexture,
    color: '#ffc875',
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  materials.add(metalMaterial);
  materials.add(lampMaterial);
  materials.add(glowMaterial);
  geometries.add(postGeometry);
  geometries.add(baseGeometry);
  geometries.add(lampGeometry);
  geometries.add(capGeometry);

  for (const z of [7.2, 9.4]) {
    for (const x of [-1.55, 1.55]) {
      const lantern = new THREE.Group();
      lantern.position.set(x, 0, z);
      const post = new THREE.Mesh(postGeometry, metalMaterial);
      post.position.y = 0.63;
      lantern.add(post);
      const base = new THREE.Mesh(baseGeometry, metalMaterial);
      base.position.y = 1.25;
      lantern.add(base);
      const lamp = new THREE.Mesh(lampGeometry, lampMaterial);
      lamp.position.y = 1.47;
      lantern.add(lamp);
      const cap = new THREE.Mesh(capGeometry, metalMaterial);
      cap.position.y = 1.68;
      lantern.add(cap);
      const glow = new THREE.Sprite(glowMaterial);
      glow.position.y = 1.47;
      glow.scale.set(1.05, 1.05, 1);
      lantern.add(glow);
      add(lantern);
    }
  }

  return {
    dispose() {
      for (const object of objects) scene.remove(object);
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
      for (const texture of textures) texture.dispose();
    },
  };
}
