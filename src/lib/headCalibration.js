import { averageHeadFeatures } from "./headTracking.js";

export const CALIBRATION_POINTS = [
  { key: "center", label: "المنتصف", axis: null, position: { x: 0.5, y: 0.5 } },
  { key: "right", label: "إلى اليمين", axis: "x", position: { x: 0.9, y: 0.5 } },
  { key: "left", label: "إلى اليسار", axis: "x", position: { x: 0.1, y: 0.5 } },
  { key: "up", label: "إلى أعلى", axis: "y", position: { x: 0.5, y: 0.1 } },
  { key: "down", label: "إلى أسفل", axis: "y", position: { x: 0.5, y: 0.9 } },
];

const CENTER_SAMPLES = 24;
const HOLD_SAMPLES = 12;
const CENTER_SPREAD = 0.035;
const HOLD_SPREAD = 0.025;
const MIN_MOVEMENT = { x: 0.04, y: 0.035 };
const STILL_THRESHOLD = 0.0025;

function isStableWindow(samples, maxSpread) {
  if (samples.length < 2) return false;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const sample of samples) {
    if (!Number.isFinite(sample.x) || !Number.isFinite(sample.y)) return false;
    minX = Math.min(minX, sample.x);
    maxX = Math.max(maxX, sample.x);
    minY = Math.min(minY, sample.y);
    maxY = Math.max(maxY, sample.y);
  }

  return maxX - minX <= maxSpread && maxY - minY <= maxSpread;
}

function freshState() {
  return {
    points: {},
    index: 0,
    centerSamples: [],
    stableSamples: [],
    maxMovement: 0,
    frames: 0,
    moving: 0,
    message: "",
  };
}

function oppositeDirection(key) {
  return ({ left: "right", down: "up" })[key] ?? null;
}

export function createCalibrationState() {
  return freshState();
}

export function processCalibrationSample(state, sample) {
  if (!sample.faceDetected || !sample.features) return;
  state.frames = sample.frames ?? state.frames + 1;
  if (sample.mag > STILL_THRESHOLD) state.moving += 1;

  const point = CALIBRATION_POINTS[state.index];
  if (!point) return;

  if (state.index === 0) {
    state.centerSamples.push(sample.features);
    state.centerSamples = state.centerSamples.slice(-CENTER_SAMPLES);
    if (
      state.centerSamples.length >= CENTER_SAMPLES
      && isStableWindow(state.centerSamples, CENTER_SPREAD)
    ) {
      state.points.center = averageHeadFeatures(state.centerSamples);
      state.index = 1;
      state.stableSamples = [];
      state.maxMovement = 0;
      state.message = "";
    } else {
      state.message = "ثبّت رأسك في وضع مريح أمام الكاميرا.";
    }
    return;
  }

  const center = state.points.center;
  const offset = sample.features[point.axis] - center[point.axis];
  const oppositeKey = oppositeDirection(point.key);
  const oppositePoint = oppositeKey ? state.points[oppositeKey] : null;
  const oppositeOffset = oppositePoint ? oppositePoint[point.axis] - center[point.axis] : null;
  if (oppositeOffset !== null && offset * oppositeOffset >= 0) {
    state.stableSamples = [];
    state.message = "اتجاه الحركة لم ينعكس. حرّك رأسك إلى الجهة المقابلة.";
    return;
  }

  const distance = Math.abs(offset);
  state.maxMovement = Math.max(state.maxMovement, distance);
  if (distance < MIN_MOVEMENT[point.axis]) {
    state.stableSamples = [];
    state.message = "حرّك رأسك ببطء نحو الاتجاه المطلوب.";
    return;
  }

  state.stableSamples.push(sample.features);
  state.stableSamples = state.stableSamples.slice(-HOLD_SAMPLES);
  state.message = "رصدنا الحركة المطلوبة. ابقَ ثابتًا لحظة حتى نحفظ القياس.";

  if (
    state.stableSamples.length < HOLD_SAMPLES
    || !isStableWindow(state.stableSamples, HOLD_SPREAD)
  ) return;

  const measured = averageHeadFeatures(state.stableSamples);
  const measuredOffset = measured[point.axis] - center[point.axis];
  if (
    Math.abs(measuredOffset) < MIN_MOVEMENT[point.axis]
    || (oppositeOffset !== null && measuredOffset * oppositeOffset >= 0)
  ) return;

  state.points[point.key] = measured;
  state.index += 1;
  state.stableSamples = [];
  state.maxMovement = 0;
  state.message = "";
}

export function getCalibrationSnapshot(state) {
  const progress = CALIBRATION_POINTS.map((point, index) => {
    if (state.points[point.key]) return 1;
    if (index === 0) {
      return Math.min(0.95, (state.centerSamples.length / CENTER_SAMPLES) * 0.95);
    }
    if (index !== state.index) return 0;
    const required = MIN_MOVEMENT[point.axis];
    const movementProgress = Math.min(0.8, (state.maxMovement / required) * 0.8);
    const holdProgress = Math.min(0.18, (state.stableSamples.length / HOLD_SAMPLES) * 0.18);
    return movementProgress + holdProgress;
  });
  const complete = state.index >= CALIBRATION_POINTS.length;

  return {
    index: state.index,
    progress,
    phase: complete ? "complete" : state.index === 0 ? "center" : state.stableSamples.length ? "settle" : "move",
    percent: Math.round(progress.reduce((sum, value) => sum + value, 0) / CALIBRATION_POINTS.length * 100),
    frames: state.frames,
    movingRatio: state.frames ? Math.min(1, state.moving / state.frames) : 0,
    complete,
    points: { ...state.points },
    rangeX: state.points.center ? Math.max(
      Math.abs((state.points.right?.x ?? state.points.center.x) - state.points.center.x),
      Math.abs((state.points.left?.x ?? state.points.center.x) - state.points.center.x),
    ) : 0,
    rangeY: state.points.center ? Math.max(
      Math.abs((state.points.up?.y ?? state.points.center.y) - state.points.center.y),
      Math.abs((state.points.down?.y ?? state.points.center.y) - state.points.center.y),
    ) : 0,
    message: state.message,
  };
}
