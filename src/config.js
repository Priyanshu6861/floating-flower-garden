export const PHOTO_URL = `${import.meta.env.BASE_URL}images/partner-photo.jpg`;

export const GARDEN_CONFIG = {
  heartSize: 5.2,
  rimCount: 460,
  heartFlowers: 3600,
  meadowFlowers: 2600,
  blinkSpeed: 2.2,
  rimColour: '#fff8fc',
  flowerColours: [
    '#ff5d96',
    '#ffba4f',
    '#be6eff',
    '#5c98ff',
    '#ff86df',
    '#fff1c8',
  ],
};

export const BUTTERFLY_CONFIG = {
  desktopCount: 74,
  mobileCount: 48,
  colours: [
    '#ff7cb4',
    '#ffd178',
    '#c88dff',
    '#8ac4ff',
    '#ffa6e4',
    '#fff6dc',
  ],
};

export const TIMELINE = {
  spiralSeconds: 6.4,
  reducedSpiralSeconds: 1.8,
  gatherSeconds: 3.8,
  reducedGatherSeconds: 1.2,
  toggleSeconds: 2.6,
};

export const CAMERA_CONFIG = {
  fov: 45,
  near: 0.08,
  far: 320,
  portraitCenterY: 4.45,
  portraitHeight: 6.6,
};

export const BLOOM_CONFIG = {
  strength: 0.36,
  radius: 0.42,
  threshold: 0.84,
};

export const QUALITY_PRESETS = [
  {
    id: 'soft',
    label: 'Soft',
    desktopBudget: 10500,
    mobileBudget: 7200,
    haloPetals: 260,
  },
  {
    id: 'balanced',
    label: 'Balanced',
    desktopBudget: 18500,
    mobileBudget: 11800,
    haloPetals: 420,
  },
  {
    id: 'detailed',
    label: 'Detailed',
    desktopBudget: 28000,
    mobileBudget: 16500,
    haloPetals: 560,
  },
];

export const DEFAULT_PRESET_INDEX = 1;
