# Floating Flower Garden

A night-sky, heart-shaped flower garden built with Three.js. Twinkling fairy-light blossoms and glowing butterflies fill the meadow, the camera spirals down from a moonlit sky, and the flowers lift off the heart to weave themselves into a living, gently rippling portrait.

**Live site:** https://priyanshu6861.github.io/floating-flower-garden/

## Features

- **Colorful heart garden** with detailed layered rose, peony, daisy, and camellia blossoms in ruby, hot pink, violet, blue, orange, gold, and ivory, plus two flower borders, leafy vines, a rose arch, warm lanterns, and a petal path.
- **Moonlit starry sky** with a custom sky dome gradient, softly twinkling multi-size stars, and a haloed moon.
- **Animated butterflies** that flutter over the heart and ascend around the floating portrait once it forms.
- **Edge-aware flower-to-portrait reconstruction**:
  - Uses stratified jittered sampling weighted by Sobel edge contrast so eyes, glasses, eyebrows, bindi, smile, and earring stay sharp as individual floating blossoms.
  - Preserves dark hair and shadows with a luminance floor rather than cutting holes.
  - Uses a dedicated ivory blossom atlas for accurate, warm skin tones without yellow-center speckling.
  - Launches every petal from an actual point inside the heart contour along a swirling lift-off arc with a soft floral vignette halo.
- **Interactive controls**: Replay the entrance, smoothly gather or scatter between Garden and Portrait views, switch blossom detail (`Soft` / `Balanced` / `Detailed`), or drag to orbit in 3D. The supplied portrait is the fixed default image and uses the detailed setting at launch.

## Local Development

Requires Node.js 20+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

### Commands

- `npm run dev` — Start the local Vite dev server
- `npm test` — Run unit tests for heart geometry and portrait sampling
- `npm run build` — Build the production bundle into `dist/`
- `npm run preview` — Preview the production build locally

## Customizing

- **Change the bundled portrait**: Replace `public/images/partner-photo.jpg` (vertical `3:4` or `4:5` portrait works best).
- **Personalize the reveal**: Edit `STORY_CONFIG` in `src/config.js` to change the title, dedication, closing line, or title timing.
- **Tune garden colors, counts, and timing**: Edit `src/config.js`.

## GitHub Pages Setup

This repository deploys automatically via `.github/workflows/deploy.yml` on pushes to `main`. If Pages is not yet active on the repository, enable it once under **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Credits

Inspired by [Argupta99/creative-code-reels (`floating-flower-garden`)](https://github.com/Argupta99/creative-code-reels/tree/main/floating-flower-garden) by **@arpita_techai**.
