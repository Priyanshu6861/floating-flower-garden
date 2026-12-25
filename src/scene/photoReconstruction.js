import * as THREE from 'three';
import { samplePhotoPetals } from './photoSampler.js';
import { createPortraitPetalAtlas } from './textures.js';

function extractImagePixels(image, maxDimension = 512) {
  const aspect = image.naturalWidth / image.naturalHeight;
  let width;
  let height;
  if (aspect >= 1) {
    width = maxDimension;
    height = Math.max(40, Math.round(maxDimension / aspect));
  } else {
    height = maxDimension;
    width = Math.max(40, Math.round(maxDimension * aspect));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, width, height);
  return {
    data: ctx.getImageData(0, 0, width, height).data,
    width,
    height,
  };
}

export function createPhotoReconstruction(scene, cameraConfig, heartSize) {
  const atlas = createPortraitPetalAtlas();
  let points = null;
  let currentWidth = cameraConfig.portraitHeight * 0.75;
  let currentHeight = cameraConfig.portraitHeight;

  const uniforms = {
    uTime: { value: 0 },
    uTex: { value: atlas },
    uScale: { value: 900 },
    uGo: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec3 aFrom;
      attribute vec4 aMeta;
      attribute vec4 aExtra;
      uniform float uTime;
      uniform float uScale;
      uniform float uGo;
      varying vec3 vColor;
      varying vec2 vCell;
      varying float vAlpha;
      varying float vRot;

      void main() {
        float startDelay = aMeta.z * 0.44;
        float w = smoothstep(startDelay, startDelay + 0.56, uGo);
        float ease = w * w * (3.0 - 2.0 * w);
        float arc = sin(w * 3.14159265);

        // Swirling lift-off path launching from inside the heart garden contour.
        float swirl = (1.0 - ease) * (aExtra.z - 0.5) * 2.1;
        float cs = cos(swirl);
        float ss = sin(swirl);
        vec3 launch = vec3(
          cs * aFrom.x - ss * aFrom.z,
          aFrom.y,
          ss * aFrom.x + cs * aFrom.z
        );
        vec3 lift = vec3(0.0, arc * (2.4 + aExtra.z * 1.9), arc * 0.95);

        vec3 targetPos = position;
        float waveDamp = aExtra.y;
        // Living ripple wave damped over the center of the face to preserve likeness.
        targetPos.z += sin(position.x * 1.1 - uTime * 1.35 + position.y * 0.35) * 0.16 * waveDamp * ease;
        targetPos.y += cos(uTime * 0.8 + aExtra.z * 18.0) * 0.045 * waveDamp * ease;

        if (aExtra.w > 0.5) {
          targetPos.x += sin(uTime * 0.55 + aExtra.z * 31.0) * 0.28 * ease;
          targetPos.y += cos(uTime * 0.46 + aExtra.z * 23.0) * 0.24 * ease;
          targetPos.z += sin(uTime * 0.38 + aExtra.z * 17.0) * 0.26 * ease;
        }

        vec3 P = mix(launch, targetPos, ease) + lift;
        vec4 mv = modelViewMatrix * vec4(P, 1.0);
        gl_Position = projectionMatrix * mv;

        float bloomScale = mix(0.58, 1.0, ease);
        gl_PointSize = clamp(aMeta.x * bloomScale * uScale / max(-mv.z, 0.35), 1.5, 96.0);

        vColor = color;
        vCell = vec2(mod(aMeta.y, 2.0), floor(aMeta.y / 2.0));
        vAlpha = aMeta.w * smoothstep(0.0, 0.22, uGo);
        vRot = aExtra.x + sin(uTime * 0.42 + aExtra.z * 14.0) * 0.12 * ease;
      }
    `,
    fragmentShader: `
      uniform sampler2D uTex;
      varying vec3 vColor;
      varying vec2 vCell;
      varying float vAlpha;
      varying float vRot;

      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float cs = cos(vRot);
        float sn = sin(vRot);
        vec2 rc = vec2(cs * c.x - sn * c.y, sn * c.x + cs * c.y) + 0.5;
        if (rc.x < 0.0 || rc.x > 1.0 || rc.y < 0.0 || rc.y > 1.0) discard;

        vec2 uv = (vCell + vec2(0.02 + rc.x * 0.96, 0.98 - rc.y * 0.96)) * 0.5;
        vec4 tex = texture2D(uTex, uv);
        if (tex.a < 0.05) discard;

        float outAlpha = tex.a * vAlpha;
        if (outAlpha < 0.015) discard;
        gl_FragColor = vec4(vColor * tex.rgb, outAlpha);
      }
    `,
  });

  function setFromImage(image, preset, isMobile) {
    const { data, width, height } = extractImagePixels(image, 512);
    const sampled = samplePhotoPetals(data, width, height, {
      budget: isMobile ? preset.mobileBudget : preset.desktopBudget,
      haloCount: preset.haloPetals,
      portraitHeight: cameraConfig.portraitHeight,
      portraitCenterY: cameraConfig.portraitCenterY,
      heartSize,
      vignette: true,
    });

    if (points) {
      scene.remove(points);
      points.geometry.dispose();
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(sampled.positions, 3));
    geometry.setAttribute('aFrom', new THREE.BufferAttribute(sampled.from, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(sampled.colors, 3));
    geometry.setAttribute('aMeta', new THREE.BufferAttribute(sampled.meta, 4));
    geometry.setAttribute('aExtra', new THREE.BufferAttribute(sampled.extra, 4));

    points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    scene.add(points);

    currentWidth = sampled.width;
    currentHeight = sampled.height;

    return {
      width: currentWidth,
      height: currentHeight,
      count: sampled.count,
    };
  }

  return {
    setFromImage,
    hasPortrait() {
      return points !== null;
    },
    getDimensions() {
      return { width: currentWidth, height: currentHeight };
    },
    update(elapsed, gather, pixelScale) {
      uniforms.uTime.value = elapsed;
      uniforms.uGo.value = gather;
      uniforms.uScale.value = pixelScale;
    },
    dispose() {
      if (points) {
        scene.remove(points);
        points.geometry.dispose();
        points = null;
      }
      material.dispose();
      atlas.dispose();
    },
  };
}
