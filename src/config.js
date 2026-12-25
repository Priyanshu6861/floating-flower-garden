export const PHOTO_URL = `${import.meta.env.BASE_URL}images/partner-photo.jpg`;

// Keep the dedication copy here so it is simple to personalize before publishing.
export const STORY_CONFIG = {
  title: 'For you',
  dedication: 'You make every ordinary day bloom.',
  closing: 'May this little garden remind you how loved you are.',
  titleSeconds: 2.8,
};

export const GARDEN_CONFIG = {
  heartSize: 5.2,
  rimCount: 720,
  heartFlowers: 5200,
  meadowFlowers: 3200,
  blinkSpeed: 2.2,
  rimColour: '#fff8fb',
  flowerColours: [
    '#f52f58', // ruby red
    '#ff3eaa', // hot pink
    '#c044ff', // violet
    '#5b76ff', // sapphire blue
    '#ff7043', // orange coral
    '#ffad24', // amber gold
    '#fff0bd', // warm ivory
    '#d92f8e', // magenta
    '#8d4de8', // amethyst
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
    mobileBudget: 28000,
    haloPetals: 560,
  },
];

export const DEFAULT_PRESET_INDEX = 2;
