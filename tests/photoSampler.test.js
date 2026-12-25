import test from 'node:test';
import assert from 'node:assert/strict';
import { computeImportanceField, samplePhotoPetals, srgbToLinear } from '../src/scene/photoSampler.js';

function makeSyntheticPortrait(width, height) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const inDarkHair = y < height * 0.28 && x > width * 0.2 && x < width * 0.8;
      const inEye = y > height * 0.44 && y < height * 0.5 && x > width * 0.35 && x < width * 0.65;

      if (inDarkHair) {
        data[i] = 10;
        data[i + 1] = 8;
        data[i + 2] = 9;
      } else if (inEye) {
        data[i] = 240;
        data[i + 1] = 225;
        data[i + 2] = 220;
      } else {
        data[i] = 180;
        data[i + 1] = 145;
        data[i + 2] = 128;
      }
      data[i + 3] = 255;
    }
  }
  return data;
}

test('srgbToLinear converts endpoints and midpoint accurately', () => {
  assert.equal(srgbToLinear(0), 0);
  assert.ok(Math.abs(srgbToLinear(1) - 1) < 1e-6);
  assert.ok(srgbToLinear(0.5) < 0.25 && srgbToLinear(0.5) > 0.2);
});

test('computeImportanceField gives higher edge scores to sharp boundaries', () => {
  const width = 40;
  const height = 50;
  const rgba = makeSyntheticPortrait(width, height);
  const { edge, mask } = computeImportanceField(rgba, width, height, { vignette: true });

  const flatIdx = 42 * width + 20;
  const edgeIdx = 14 * width + 20; // hair-to-skin boundary
  assert.ok(edge[edgeIdx] > edge[flatIdx] + 0.2);
  assert.ok(mask[Math.floor(height / 2) * width + Math.floor(width / 2)] > 0.99);
  assert.equal(mask[0], 0);
});

test('samplePhotoPetals preserves dark hair pixels and outputs finite aligned buffers', () => {
  const width = 48;
  const height = 64;
  const rgba = makeSyntheticPortrait(width, height);
  const result = samplePhotoPetals(rgba, width, height, {
    budget: 2400,
    haloCount: 120,
    portraitHeight: 6.4,
    portraitCenterY: 4.4,
    heartSize: 5,
    vignette: true,
    seed: 123,
  });

  assert.ok(result.count > 1200);
  assert.equal(result.positions.length, result.count * 3);
  assert.equal(result.from.length, result.count * 3);
  assert.equal(result.colors.length, result.count * 3);
  assert.equal(result.meta.length, result.count * 4);
  assert.equal(result.extra.length, result.count * 4);

  let hairPetals = 0;
  for (let i = 0; i < result.count; i++) {
    const y = result.positions[i * 3 + 1];
    const cr = result.colors[i * 3];
    assert.ok(Number.isFinite(y) && Number.isFinite(cr));
    if (y > 5.8 && cr > 0) {
      hairPetals++;
    }
  }
  assert.ok(hairPetals > 40, `Expected dark hair petals to be retained, got ${hairPetals}`);
});
