// معايرة التحكم بالعين — تُحفظ على هذا الجهاز لأن زاوية الكاميرا ومسافة الجلوس تختلف من جهاز لآخر.
const KEY = "eyemove.calibration.v2";

const DEFAULT = { rangeX: 0.3, rangeY: 0.26, percent: 0, at: 0 };

function clamp(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/** مدى حركة الرأس المطلوب للوصول إلى حافة الشاشة، ونسبة نجاح آخر معايرة. */
export function loadCalibration() {
  if (typeof window === "undefined") return { ...DEFAULT };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT };
    const saved = JSON.parse(raw) || {};
    return {
      rangeX: clamp(saved.rangeX, 0.1, 0.9, DEFAULT.rangeX),
      rangeY: clamp(saved.rangeY, 0.08, 0.9, DEFAULT.rangeY),
      percent: clamp(saved.percent, 0, 100, 0),
      at: Number(saved.at) || 0,
    };
  } catch {
    return { ...DEFAULT };
  }
}

export function saveCalibration({ rangeX, rangeY, percent }) {
  const value = {
    rangeX: clamp(rangeX, 0.1, 0.9, DEFAULT.rangeX),
    rangeY: clamp(rangeY, 0.08, 0.9, DEFAULT.rangeY),
    percent: clamp(percent, 0, 100, 0),
    at: Date.now(),
  };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    /* التخزين غير متاح — نكمل بالقيم الافتراضية */
  }
  return value;
}

export function isCalibrated() {
  return loadCalibration().at > 0;
}