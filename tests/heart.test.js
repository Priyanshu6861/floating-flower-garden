import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHeartRim,
  createSeededRandom,
  heartPoint,
  isPointInHeart,
  samplePointInHeart,
} from '../src/math/heart.js';

test('heartPoint produces symmetric finite coordinates', () => {
  const [leftX, leftZ] = heartPoint(-Math.PI / 2, 5);
  const [rightX, rightZ] = heartPoint(Math.PI / 2, 5);
  assert.ok(Number.isFinite(leftX) && Number.isFinite(leftZ));
  assert.ok(Math.abs(leftX + rightX) < 1e-9);
  assert.ok(Math.abs(leftZ - rightZ) < 1e-9);
});

test('isPointInHeart classifies center as inside and far points as outside', () => {
  const rim = buildHeartRim(200, 5);
  assert.equal(isPointInHeart(0, 0, rim), true);
  assert.equal(isPointInHeart(10, 10, rim), false);
  assert.equal(isPointInHeart(0, -10, rim), false);
});

test('samplePointInHeart always returns points inside the heart rim', () => {
  const rng = createSeededRandom(42);
  const rim = buildHeartRim(200, 5);
  for (let i = 0; i < 500; i++) {
    const [x, z] = samplePointInHeart(rng, 5, rim);
    assert.ok(Number.isFinite(x) && Number.isFinite(z));
    assert.equal(isPointInHeart(x, z, rim), true);
  }
});
