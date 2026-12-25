import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import './styles.css';
import {
  BLOOM_CONFIG,
  BUTTERFLY_CONFIG,
  CAMERA_CONFIG,
  DEFAULT_PRESET_INDEX,
  GARDEN_CONFIG,
  PHOTO_URL,
  QUALITY_PRESETS,
  STORY_CONFIG,
  TIMELINE,
} from './config.js';
import { createButterflies } from './scene/butterflies.js';
import { createCameraDirector } from './scene/cameraDirector.js';
import { createGardenDecor } from './scene/gardenDecor.js';
import { createHeartGarden } from './scene/heartGarden.js';
import { createPhotoReconstruction } from './scene/photoReconstruction.js';
import { createSkyAndGround } from './scene/skyAndGround.js';

const canvas = document.getElementById('scene');
const replayBtn = document.getElementById('replay');
const toggleBtn = document.getElementById('toggle-mode');
const detailBtn = document.getElementById('detail-btn');
const statusEl = document.getElementById('status');
const hintEl = document.getElementById('hint');
const fallbackEl = document.getElementById('fallback');
const storyEl = document.getElementById('story');
const storyTitleEl = document.getElementById('story-title');
const storyMessageEl = document.getElementById('story-message');

let statusTimer = null;
let storyTimer = null;
let storyStage = 'title';
function showStatus(message, autoHideMs = 4200) {
  if (statusTimer) {
    window.clearTimeout(statusTimer);
    statusTimer = null;
  }
  statusEl.textContent = message;
  statusEl.hidden = false;
  if (autoHideMs > 0) {
    statusTimer = window.setTimeout(() => {
      statusEl.hidden = true;
    }, autoHideMs);
  }
}

function startStory() {
  if (storyTimer) {
    window.clearTimeout(storyTimer);
  }

  storyStage = 'title';
  storyTitleEl.textContent = STORY_CONFIG.title;
  storyMessageEl.textContent = '';
  storyEl.dataset.stage = storyStage;
  storyTimer = window.setTimeout(() => {
    if (storyStage === 'title') {
      storyStage = 'dedication';
      storyMessageEl.textContent = STORY_CONFIG.dedication;
      storyEl.dataset.stage = storyStage;
    }
  }, STORY_CONFIG.titleSeconds * 1000);
}

function finishStory() {
  if (storyStage === 'closing') {
    return;
  }

  if (storyTimer) {
    window.clearTimeout(storyTimer);
    storyTimer = null;
  }
  storyStage = 'closing';
  storyTitleEl.textContent = STORY_CONFIG.title;
  storyMessageEl.textContent = STORY_CONFIG.closing;
  storyEl.dataset.stage = storyStage;
}

function createRenderer() {
  const attempts = [
    { canvas, antialias: true, powerPreference: 'high-performance' },
    { canvas, antialias: true },
    { canvas, antialias: false, failIfMajorPerformanceCaveat: false },
  ];
  let lastError = null;
  for (const options of attempts) {
    try {
      return new THREE.WebGLRenderer(options);
    } catch (error) {
      lastError = error;
    }
  }
  console.error('WebGL initialization failed:', lastError);
  fallbackEl.hidden = false;
  return null;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Unable to load image: ${src}`));
    img.src = src;
  });
}

function startApp() {
  const renderer = createRenderer();
  if (!renderer) {
    return;
  }

  const isMobile = window.matchMedia('(max-width: 768px)').matches || navigator.maxTouchPoints > 1;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let presetIndex = DEFAULT_PRESET_INDEX;
  let loadedImage = null;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02030a);
  scene.fog = new THREE.FogExp2(0x02030a, 0.024);

  const camera = new THREE.PerspectiveCamera(
    CAMERA_CONFIG.fov,
    window.innerWidth / window.innerHeight,
    CAMERA_CONFIG.near,
    CAMERA_CONFIG.far,
  );

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 3.2;
  controls.maxDistance = 48;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.enabled = false;

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    BLOOM_CONFIG.strength,
    BLOOM_CONFIG.radius,
    BLOOM_CONFIG.threshold,
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  const skyAndGround = createSkyAndGround(scene);
  const heartGarden = createHeartGarden(scene, GARDEN_CONFIG);
  const gardenDecor = createGardenDecor(scene, GARDEN_CONFIG);
  const butterflies = createButterflies(
    scene,
    BUTTERFLY_CONFIG,
    isMobile,
    CAMERA_CONFIG.portraitCenterY,
  );
  const photoReconstruction = createPhotoReconstruction(
    scene,
    CAMERA_CONFIG,
    GARDEN_CONFIG.heartSize,
  );
  const director = createCameraDirector(
    camera,
    controls,
    CAMERA_CONFIG,
    TIMELINE,
    prefersReduced,
  );

  let pixelScale = 900;
  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(dpr);
    composer.setSize(width, height);
    bloomPass.resolution.set(width, height);

    const vFovRad = THREE.MathUtils.degToRad(camera.fov);
    pixelScale = (height * dpr) / (2 * Math.tan(vFovRad * 0.5));
    director.refreshViewFraming();
  }
  resize();
  window.addEventListener('resize', resize);

  function syncModeButton() {
    const portraitMode = director.getDesiredMode();
    toggleBtn.textContent = portraitMode ? 'Garden' : 'Portrait';
    toggleBtn.setAttribute('aria-pressed', String(portraitMode));
  }

  function rebuildPortrait(image, { replay = false } = {}) {
    const preset = QUALITY_PRESETS[presetIndex];
    const dims = photoReconstruction.setFromImage(image, preset, isMobile);
    director.setPortraitDimensions(dims);
    detailBtn.textContent = `Detail: ${preset.label}`;

    if (replay) {
      director.startReplay(true);
      syncModeButton();
    }
  }

  director.setOnControlReady(() => {
    hintEl.classList.add('visible');
    window.setTimeout(() => hintEl.classList.remove('visible'), 5200);
  });

  replayBtn.addEventListener('click', () => {
    startStory();
    director.startReplay(photoReconstruction.hasPortrait());
    syncModeButton();
  });

  toggleBtn.addEventListener('click', () => {
    if (!photoReconstruction.hasPortrait()) {
      showStatus('The portrait is still preparing. Try again in a moment.');
      return;
    }
    const nextPortrait = !director.getDesiredMode();
    director.setMode(nextPortrait);
    syncModeButton();
  });

  detailBtn.addEventListener('click', () => {
    presetIndex = (presetIndex + 1) % QUALITY_PRESETS.length;
    if (loadedImage) {
      rebuildPortrait(loadedImage, { replay: false });
      showStatus(`Switched blossom detail to ${QUALITY_PRESETS[presetIndex].label}.`, 2400);
    } else {
      detailBtn.textContent = `Detail: ${QUALITY_PRESETS[presetIndex].label}`;
    }
  });

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    showStatus('Graphics context lost. Waiting for recovery…', 0);
  });

  canvas.addEventListener('webglcontextrestored', () => {
    showStatus('Graphics context restored.', 2400);
  });

  // Start entrance spiral immediately while loading the default portrait in parallel.
  startStory();
  director.startReplay(true);
  syncModeButton();

  loadImage(PHOTO_URL)
    .then((img) => {
      loadedImage = img;
      rebuildPortrait(img, { replay: false });
    })
    .catch((error) => {
      console.error(error);
      director.setMode(false);
      syncModeButton();
      showStatus('The garden portrait could not be loaded. Check the bundled portrait image.', 0);
    });

  const startTime = performance.now();
  renderer.setAnimationLoop(() => {
    const now = performance.now();
    const elapsed = (now - startTime) / 1000;
    const gather = director.update(now, photoReconstruction.hasPortrait());
    if (director.isFree() && photoReconstruction.hasPortrait() && gather >= 0.995) {
      finishStory();
    }

    skyAndGround.update(elapsed, pixelScale);
    heartGarden.update(elapsed, gather, pixelScale);
    butterflies.update(elapsed, gather);
    photoReconstruction.update(elapsed, gather, pixelScale);

    composer.render();
  });

  window.addEventListener('beforeunload', () => {
    renderer.setAnimationLoop(null);
    window.removeEventListener('resize', resize);
    controls.dispose();
    skyAndGround.dispose();
    heartGarden.dispose();
    gardenDecor.dispose();
    butterflies.dispose();
    photoReconstruction.dispose();
    composer.dispose();
    renderer.dispose();
  });
}

startApp();
