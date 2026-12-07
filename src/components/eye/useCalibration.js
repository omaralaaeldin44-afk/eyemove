import { useCallback, useEffect, useRef, useState } from "react";
import { averageHeadFeatures } from "@/lib/headTracking";

export const CALIBRATION_POINTS = [
  { key: "center", label: "المنتصف", axis: null, position: { x: 0.5, y: 0.5 } },
  { key: "right", label: "إلى اليمين", axis: "x", position: { x: 0.9, y: 0.5 } },
  { key: "left", label: "إلى اليسار", axis: "x", position: { x: 0.1, y: 0.5 } },
  { key: "up", label: "إلى أعلى", axis: "y", position: { x: 0.5, y: 0.1 } },
  { key: "down", label: "إلى أسفل", axis: "y", position: { x: 0.5, y: 0.9 } },
];

const CENTER_SAMPLES = 24;
const HOLD_SAMPLES = 12;
const MIN_MOVEMENT = { x: 0.04, y: 0.035 };
const STILL_THRESHOLD = 0.0025;
const EMPTY = {
  index: 0,
  progress: [0, 0, 0, 0, 0],
  phase: "center",
  percent: 0,
  frames: 0,
  movingRatio: 0,
  complete: false,
  points: {},
  rangeX: 0,
  rangeY: 0,
  message: "",
};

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

export function useCalibration({ enabled }) {
  const ref = useRef(freshState());
  const [snapshot, setSnapshot] = useState(EMPTY);

  const onSample = useCallback((sample) => {
    const state = ref.current;
    if (!sample.faceDetected || !sample.features) return;
    state.frames = sample.frames ?? state.frames + 1;
    if (sample.mag > STILL_THRESHOLD) state.moving += 1;

    const point = CALIBRATION_POINTS[state.index];
    if (!point) return;

    if (state.index === 0) {
      if (sample.mag <= STILL_THRESHOLD) {
        state.centerSamples.push(sample.features);
        state.centerSamples = state.centerSamples.slice(-CENTER_SAMPLES);
      } else {
        state.centerSamples = [];
      }
      state.message = state.centerSamples.length < CENTER_SAMPLES
        ? "ثبّت رأسك في وضع مريح أمام الكاميرا."
        : "";
      if (state.centerSamples.length >= CENTER_SAMPLES) {
        state.points.center = averageHeadFeatures(state.centerSamples);
        state.index = 1;
        state.stableSamples = [];
        state.maxMovement = 0;
        state.message = "";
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
    state.message = "";

    const distance = Math.abs(offset);
    state.maxMovement = Math.max(state.maxMovement, distance);
    if (distance < MIN_MOVEMENT[point.axis]) {
      state.stableSamples = [];
      return;
    }

    if (sample.mag <= STILL_THRESHOLD) {
      state.stableSamples.push(sample.features);
      state.stableSamples = state.stableSamples.slice(-HOLD_SAMPLES);
    } else {
      state.stableSamples = [];
    }
    if (state.stableSamples.length >= HOLD_SAMPLES) {
      const measured = averageHeadFeatures(state.stableSamples);
      const measuredOffset = measured[point.axis] - center[point.axis];
      if (Math.abs(measuredOffset) >= MIN_MOVEMENT[point.axis] && (oppositeOffset === null || measuredOffset * oppositeOffset < 0)) {
        state.points[point.key] = measured;
        state.index += 1;
        state.stableSamples = [];
        state.maxMovement = 0;
        state.message = "";
      }
    }
  }, []);

  const reset = useCallback(() => {
    ref.current = freshState();
    setSnapshot(EMPTY);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setSnapshot(EMPTY);
      return undefined;
    }
    const id = setInterval(() => {
      const state = ref.current;
      const progress = CALIBRATION_POINTS.map((point, index) => {
        if (state.points[point.key]) return 1;
        if (index === 0) return Math.min(1, state.centerSamples.length / CENTER_SAMPLES);
        if (index !== state.index) return 0;
        const required = MIN_MOVEMENT[point.axis];
        const movementProgress = Math.min(0.8, (state.maxMovement / required) * 0.8);
        const holdProgress = Math.min(0.2, (state.stableSamples.length / HOLD_SAMPLES) * 0.2);
        return movementProgress + holdProgress;
      });
      const percent = Math.round(progress.reduce((sum, value) => sum + value, 0) / CALIBRATION_POINTS.length * 100);
      const complete = state.index >= CALIBRATION_POINTS.length;
      setSnapshot({
        index: state.index,
        progress,
        phase: state.index === 0 ? "center" : state.stableSamples.length ? "settle" : "move",
        percent,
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
      });
    }, 160);
    return () => clearInterval(id);
  }, [enabled]);

  return { ...snapshot, onSample, reset };
}
