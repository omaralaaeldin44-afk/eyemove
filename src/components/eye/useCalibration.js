import { useCallback, useEffect, useRef, useState } from "react";

// اتجاهات المعايرة بالترتيب المطلوب: يمين، يسار، أعلى، أسفل.
// القياس يعتمد على موضع الرأس المتراكم من إزاحة الصورة الحقيقية في الكاميرا.
export const DIRECTIONS = [
  { key: "right", label: "إلى اليمين", axis: "x", sign: 1 },
  { key: "left", label: "إلى اليسار", axis: "x", sign: -1 },
  { key: "up", label: "إلى أعلى", axis: "y", sign: -1 },
  { key: "down", label: "إلى أسفل", axis: "y", sign: 1 },
];

// أقصى مدى يجب الوصول إليه في كل محور لإتمام الاتجاه.
const TARGET = { x: 0.09, y: 0.08 };
const EMPTY = {
  index: 0,
  progress: [0, 0, 0, 0],
  percent: 0,
  frames: 0,
  movingRatio: 0,
  complete: false,
  rangeX: 0,
  rangeY: 0,
};

export function useCalibration({ enabled }) {
  const ref = useRef({ reach: [0, 0, 0, 0], index: 0, frames: 0, moving: 0 });
  const [snapshot, setSnapshot] = useState(EMPTY);

  // تُستدعى من متتبع الرأس عند كل إطار مُقاس.
  const onSample = useCallback(({ hx, hy, mag, frames }) => {
    const st = ref.current;
    st.frames = frames;
    if (mag > 0.0016) st.moving += 1;

    // أقصى وصول لكل اتجاه: يمين، يسار، أعلى، أسفل
    const values = [hx, -hx, -hy, hy];
    for (let i = 0; i < DIRECTIONS.length; i++) {
      if (values[i] > st.reach[i]) st.reach[i] = values[i];
    }

    const dir = DIRECTIONS[st.index];
    if (!dir) return;
    if (st.reach[st.index] >= TARGET[dir.axis] && st.index < DIRECTIONS.length - 1) st.index += 1;
  }, []);

  const reset = useCallback(() => {
    ref.current = { reach: [0, 0, 0, 0], index: 0, frames: 0, moving: 0 };
    setSnapshot(EMPTY);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setSnapshot(EMPTY);
      return;
    }
    const id = setInterval(() => {
      const st = ref.current;
      const progress = DIRECTIONS.map((dir, i) => Math.min(1, st.reach[i] / TARGET[dir.axis]));
      const percent = Math.round((progress.reduce((sum, value) => sum + value, 0) / DIRECTIONS.length) * 100);
      setSnapshot({
        index: st.index,
        progress,
        percent,
        frames: st.frames,
        movingRatio: st.frames ? Math.min(1, st.moving / st.frames) : 0,
        complete: percent >= 95 && st.frames > 30,
        rangeX: Math.max(st.reach[0], st.reach[1]),
        rangeY: Math.max(st.reach[2], st.reach[3]),
      });
    }, 160);
    return () => clearInterval(id);
  }, [enabled]);

  return { ...snapshot, onSample, reset };
}