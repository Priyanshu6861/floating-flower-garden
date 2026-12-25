import * as THREE from 'three';

function easeOutPow(k, p) {
  return 1 - (1 - k) ** p;
}

function smoothstep01(k) {
  const c = THREE.MathUtils.clamp(k, 0, 1);
  return c * c * (3 - 2 * c);
}

/**
 * Computes responsive camera distance so the entire portrait and glowing heart base
 * stay framed across both widescreen desktops and narrow vertical phones.
 */
export function computePortraitFraming(camera, dimensions, centerY) {
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const tanHalfV = Math.tan(vFov / 2);
  const tanHalfH = tanHalfV * Math.max(camera.aspect, 0.35);

  const distV = (dimensions.height * 1.44) / (2 * tanHalfV);
  const distH = (dimensions.width * 1.48) / (2 * tanHalfH);
  const z = Math.max(distV, distH, 10.8);

  return {
    position: new THREE.Vector3(0, centerY - 0.15, z),
    target: new THREE.Vector3(0, centerY - 0.28, 0),
  };
}

export function createCameraDirector(camera, controls, cameraConfig, timeline, prefersReduced) {
  const spiralDuration = prefersReduced ? timeline.reducedSpiralSeconds : timeline.spiralSeconds;
  const gatherDuration = prefersReduced ? timeline.reducedGatherSeconds : timeline.gatherSeconds;

  const spiralPos = new THREE.Vector3();
  const targetLook = new THREE.Vector3();

  let phase = 'spiral'; // 'spiral' | 'rising' | 'free'
  let phaseStart = performance.now();
  let gather = 0;
  let desiredGather = 1;
  let lastFrame = phaseStart;
  let portraitDimensions = {
    width: cameraConfig.portraitHeight * 0.75,
    height: cameraConfig.portraitHeight,
  };
  let onControlReady = null;

  function applySpiral(t) {
    const k = THREE.MathUtils.clamp(t / spiralDuration, 0, 1);
    const e = easeOutPow(k, 2.2);
    const angle = -Math.PI * 2 * (1 - e);
    const radius = 1.2 + 9.2 * e;
    const height = 1.35 + 32 * (1 - e) ** 1.5;

    spiralPos.set(Math.sin(angle) * radius, height, Math.cos(angle) * radius);
    camera.position.copy(spiralPos);
    camera.lookAt(0, 0.45 * e, 0);
  }

  function startReplay(hasPortrait) {
    phase = 'spiral';
    phaseStart = performance.now();
    gather = 0;
    desiredGather = hasPortrait ? 1 : 0;
    controls.enabled = false;
  }

  function setMode(showPortrait) {
    desiredGather = showPortrait ? 1 : 0;
  }

  function setPortraitDimensions(dims) {
    portraitDimensions = dims;
  }

  function setOnControlReady(cb) {
    onControlReady = cb;
  }

  function update(now, hasPortrait) {
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    const elapsedPhase = (now - phaseStart) / 1000;

    if (phase === 'spiral') {
      applySpiral(elapsedPhase);
      gather = 0;
      if (elapsedPhase >= spiralDuration) {
        if (hasPortrait && desiredGather > 0.5) {
          phase = 'rising';
          phaseStart = now;
        } else {
          phase = 'free';
          controls.target.set(0, 0.45, 0);
          controls.enabled = true;
          onControlReady?.();
        }
      }
      return gather;
    }

    if (phase === 'rising') {
      applySpiral(spiralDuration);
      const k = THREE.MathUtils.clamp(elapsedPhase / gatherDuration, 0, 1);
      const e = smoothstep01(k);
      const framing = computePortraitFraming(camera, portraitDimensions, cameraConfig.portraitCenterY);

      camera.position.copy(spiralPos).lerp(framing.position, e);
      targetLook.set(0, 0.45, 0).lerp(framing.target, e);
      camera.lookAt(targetLook);
      gather = k;

      if (k >= 1) {
        phase = 'free';
        camera.position.copy(framing.position);
        controls.target.copy(framing.target);
        controls.enabled = true;
        onControlReady?.();
      }
      return gather;
    }

    // Smoothly transition between Garden (0) and Portrait (1) while keeping OrbitControls active.
    const rate = dt / (prefersReduced ? 0.6 : timeline.toggleSeconds);
    if (gather < desiredGather) {
      gather = Math.min(desiredGather, gather + rate);
    } else if (gather > desiredGather) {
      gather = Math.max(desiredGather, gather - rate);
    }

    controls.update();
    return gather;
  }

  return {
    startReplay,
    setMode,
    setPortraitDimensions,
    setOnControlReady,
    update,
    getDesiredMode() {
      return desiredGather > 0.5;
    },
    isFree() {
      return phase === 'free';
    },
  };
}
