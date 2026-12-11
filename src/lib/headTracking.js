const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function extractHeadFeatures(landmarks) {
  if (!Array.isArray(landmarks) || landmarks.length < 264) return null;

  const nose = landmarks[1];
  const leftEye = landmarks[33];
  const rightEye = landmarks[263];
  const required = [nose, leftEye, rightEye];
  if (required.some((point) => !point || !Number.isFinite(point.x) || !Number.isFinite(point.y))) return null;

  const eyeDistance = Math.hypot(rightEye.x - leftEye.x, rightEye.y - leftEye.y);
  if (eyeDistance < 0.025 || eyeDistance > 0.8) return null;

  const eyeCenter = {
    x: (leftEye.x + rightEye.x) / 2,
    y: (leftEye.y + rightEye.y) / 2,
  };
  const noseMirroredX = 1 - nose.x;
  const centerMirroredX = 1 - eyeCenter.x;
  const faceX = centerMirroredX * 0.65 + noseMirroredX * 0.35;
  const faceY = eyeCenter.y * 0.65 + nose.y * 0.35;

  if (faceX < -0.1 || faceX > 1.1 || faceY < -0.1 || faceY > 1.1) return null;

  return {
    x: faceX,
    y: faceY,
    eyeCenter: { x: centerMirroredX, y: eyeCenter.y },
    nose: { x: noseMirroredX, y: nose.y },
    leftEye: { x: 1 - leftEye.x, y: leftEye.y },
    rightEye: { x: 1 - rightEye.x, y: rightEye.y },
    eyeDistance,
  };
}

export function isValidHeadCalibration(points) {
  if (!points || !["center", "right", "left", "up", "down"].every((key) => {
    const point = points[key];
    return point && Number.isFinite(point.x) && Number.isFinite(point.y);
  })) return false;

  const center = points.center;
  const right = points.right.x - center.x;
  const left = points.left.x - center.x;
  const up = points.up.y - center.y;
  const down = points.down.y - center.y;

  return Math.abs(right) >= 0.025
    && Math.abs(left) >= 0.025
    && right * left < 0
    && Math.abs(up) >= 0.025
    && Math.abs(down) >= 0.025
    && up * down < 0;
}

function mapAxis(value, center, positive, negative, sensitivity) {
  const positiveDelta = positive - center;
  const negativeDelta = negative - center;
  const offset = value - center;

  if (Math.abs(positiveDelta) < 0.02 || Math.abs(negativeDelta) < 0.02 || positiveDelta * negativeDelta >= 0) {
    return 0.5;
  }

  const movement = offset * positiveDelta > 0
    ? offset / positiveDelta
    : -(offset / negativeDelta);
  return clamp(0.5 + movement * 0.48 * sensitivity, 0.01, 0.99);
}

export function mapHeadToScreen(features, calibration, sensitivity = 1, invertX = false) {
  if (!features || !isValidHeadCalibration(calibration?.points)) return { x: 0.5, y: 0.5 };

  const { points } = calibration;
  const x = mapAxis(features.x, points.center.x, points.right.x, points.left.x, sensitivity);
  const y = mapAxis(features.y, points.center.y, points.down.y, points.up.y, sensitivity);
  return { x: invertX ? 1 - x : x, y };
}

export function smoothCursorPoint(current, target, deltaSeconds, speed = 1) {
  const dt = Math.min(0.2, Math.max(0, deltaSeconds));
  const response = 1 - Math.exp(-dt * 80 * clamp(speed, 0.5, 2.5));
  return {
    x: clamp(current.x + (target.x - current.x) * response, 0.01, 0.99),
    y: clamp(current.y + (target.y - current.y) * response, 0.01, 0.99),
  };
}

export function getClickMethods(controlMode) {
  const mode = ["eye", "face", "mixed"].includes(controlMode) ? controlMode : "mixed";
  return {
    dwell: mode !== "eye",
    blink: mode !== "face",
  };
}

export function averageHeadFeatures(samples) {
  if (!samples.length) return null;
  return samples.reduce((average, sample) => ({
    x: average.x + sample.x / samples.length,
    y: average.y + sample.y / samples.length,
  }), { x: 0, y: 0 });
}
