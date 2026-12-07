// معايرة التحكم بالعين — تُحفظ على هذا الجهاز لأن زاوية الكاميرا ومسافة الجلوس تختلف من جهاز لآخر.
import { isValidHeadCalibration } from "@/lib/headTracking";

const KEY = "eyemove.calibration.v3";
const DEFAULT = { points: null, rangeX: 0, rangeY: 0, percent: 0, at: 0 };

function normalizeCalibration(saved) {
  if (!isValidHeadCalibration(saved?.points)) return { ...DEFAULT };
  return {
    points: saved.points,
    rangeX: Math.max(Math.abs(saved.points.right.x - saved.points.center.x), Math.abs(saved.points.left.x - saved.points.center.x)),
    rangeY: Math.max(Math.abs(saved.points.up.y - saved.points.center.y), Math.abs(saved.points.down.y - saved.points.center.y)),
    percent: Math.min(100, Math.max(0, Number(saved.percent) || 0)),
    at: Number(saved.at) || 0,
  };
}

export function loadCalibration() {
  if (typeof window === "undefined") return { ...DEFAULT };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT };
    return normalizeCalibration(JSON.parse(raw));
  } catch {
    return { ...DEFAULT };
  }
}

export function saveCalibration({ points, percent }) {
  if (!isValidHeadCalibration(points)) {
    throw new Error("يجب قياس النقاط الخمس واتجاهاتها قبل حفظ المعايرة.");
  }
  const value = normalizeCalibration({
    points,
    percent,
    at: Date.now(),
  });
  window.localStorage.setItem(KEY, JSON.stringify(value));
  return value;
}

export function isCalibrated() {
  const calibration = loadCalibration();
  return calibration.at > 0 && isValidHeadCalibration(calibration.points);
}