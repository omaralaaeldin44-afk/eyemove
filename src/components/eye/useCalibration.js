import { useCallback, useEffect, useRef, useState } from "react";
import {
  CALIBRATION_POINTS,
  createCalibrationState,
  getCalibrationSnapshot,
  processCalibrationSample,
} from "@/lib/headCalibration";

export { CALIBRATION_POINTS };

export function useCalibration({ enabled }) {
  const ref = useRef(null);
  if (!ref.current) ref.current = createCalibrationState();
  const [snapshot, setSnapshot] = useState(() => getCalibrationSnapshot(ref.current));

  const onSample = useCallback((sample) => processCalibrationSample(ref.current, sample), []);

  const reset = useCallback(() => {
    ref.current = createCalibrationState();
    setSnapshot(getCalibrationSnapshot(ref.current));
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    setSnapshot(getCalibrationSnapshot(ref.current));
    const id = setInterval(() => setSnapshot(getCalibrationSnapshot(ref.current)), 160);
    return () => clearInterval(id);
  }, [enabled]);

  return { ...snapshot, onSample, reset };
}
