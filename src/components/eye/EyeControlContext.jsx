import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useHeadTracker } from "@/components/eye/useHeadTracker";
import { useProfile } from "@/lib/useProfile";
import { isCalibrated } from "@/lib/eyeCalibration";
import { cn } from "@/lib/utils";
import { getClickMethods } from "@/lib/headTracking";

const EyeControlContext = createContext(null);

export function useEyeControl() {
  return useContext(EyeControlContext) ?? { active: false, toggle: () => {}, disable: () => {} };
}

const TARGET_SELECTOR = [
  "button:not([disabled]):not([aria-disabled='true'])",
  "a[href]:not([aria-disabled='true'])",
  "input:not([type='hidden']):not([disabled]):not([readonly])",
  "textarea:not([disabled]):not([readonly])",
  "select:not([disabled])",
  "[role='button']:not([aria-disabled='true'])",
  "[role='checkbox']:not([aria-disabled='true'])",
  "[role='menuitem']:not([aria-disabled='true'])",
  "[role='option']:not([aria-disabled='true'])",
  "[role='radio']:not([aria-disabled='true'])",
  "[role='slider']:not([aria-disabled='true'])",
  "[role='switch']:not([aria-disabled='true'])",
  "[role='tab']:not([aria-disabled='true'])",
  "[contenteditable='true']",
  "[data-dwell]",
].join(", ");
// هامش داخل حدود الزر: التثبيت يُلغى عند الاقتراب من الحافة لمنع الضغط بالخطأ.
const EDGE_INSET = 5;
// سرعة قصوى (بكسل/إطار) يُعتبر بعدها المؤشر غير مستقر فيتوقف عدّ التثبيت.
const STILL_SPEED = 7;

/**
 * محرك التحكم الواحد لكل التطبيق: المؤشر + تثبيت النظر + الرمش.
 * يعمل على مستوى الشاشة، لذا تعمل كل الأزرار الكبيرة تلقائيًا بالعين.
 */
export function EyeControlProvider({ children }) {
  const { profile } = useProfile();
  const dwellMs = profile?.dwell_ms ?? 2000;
  const clickMethods = getClickMethods(profile?.control_mode);
  const [active, setActive] = useState(false);
  const [flash, setFlash] = useState(0);
  const [calibrated, setCalibrated] = useState(false);
  const cursorEl = useRef(null);
  const ringEl = useRef(null);
  const engineRef = useRef({ el: null, elapsed: 0, cooldown: 0, consumed: null, px: 0, py: 0 });
  const blinkRef = useRef(null);
  const enable = useCallback(() => setActive(true), []);
  const disable = useCallback(() => setActive(false), []);
  const toggle = useCallback(() => setActive((v) => !v), []);

  const tracker = useHeadTracker({
    enabled: active,
    gain: profile?.sensitivity ?? 1,
    cursorSpeed: profile?.cursor_speed ?? 1,
    smoothing: profile?.head_smoothing ?? 0.7,
    invertX: !!profile?.invert_x,
    deviceId: profile?.camera_device_id ?? "",
    onBlink: () => blinkRef.current?.(),
  });
  const { videoRef, pointRef, status, error, quality, faceDetected, signalLost, recenter } = tracker;
  const trackingReady = calibrated && status === "live" && faceDetected && quality > 0.45;

  const targetAt = useCallback((x, y) => {
    const el = document.elementFromPoint(x * window.innerWidth, y * window.innerHeight);
    return el?.closest(TARGET_SELECTOR) ?? null;
  }, []);

  blinkRef.current = () => {
    if (!active || !trackingReady || !profile?.blink_click || !clickMethods.blink) return;
    const el = targetAt(pointRef.current.x, pointRef.current.y);
    if (!el) return;
    el.click();
    setFlash((n) => n + 1);
  };

  // متابعة حالة المعايرة على هذا الجهاز (تتغير بعد المعايرة مباشرة).
  useEffect(() => {
    const sync = () => setCalibrated(isCalibrated());
    sync();
    const id = setInterval(sync, 1500);
    return () => clearInterval(id);
  }, [active]);

  useEffect(() => {
    if (!active || status !== "live") return;
    const engine = engineRef.current;
    const paintRing = (progress) => {
      if (ringEl.current) ringEl.current.style.strokeDashoffset = String(132 - 132 * progress);
    };
    const clearTarget = () => {
      engine.el?.classList.remove("eye-target");
      engine.el = null;
      engine.elapsed = 0;
    };

    let raf = 0;
    const tick = (ts) => {
      raf = requestAnimationFrame(tick);
      // لا رسم ولا عدّ تثبيت أثناء خفاء التطبيق.
      if (document.hidden) return;
      const { x, y } = pointRef.current;
      const px = x * window.innerWidth;
      const py = y * window.innerHeight;
      if (cursorEl.current) {
        cursorEl.current.style.opacity = trackingReady ? "1" : "0";
        cursorEl.current.style.transform = `translate3d(${px}px, ${py}px, 0)`;
      }

      if (!trackingReady) {
        clearTarget();
        paintRing(0);
        engine.px = px;
        engine.py = py;
        return;
      }

      const el = targetAt(x, y);
      let inside = false;
      if (el) {
        const rect = el.getBoundingClientRect();
        inside = px >= rect.left + EDGE_INSET && px <= rect.right - EDGE_INSET && py >= rect.top + EDGE_INSET && py <= rect.bottom - EDGE_INSET;
      }

      if (el !== engine.el) {
        engine.el?.classList.remove("eye-target");
        engine.el = el;
        engine.elapsed = 0;
        el?.classList.add("eye-target");
      }
      if (engine.consumed && engine.consumed !== el) engine.consumed = null;

      const moved = Math.hypot(px - engine.px, py - engine.py);
      engine.px = px;
      engine.py = py;

      if (clickMethods.dwell && engine.el && inside && engine.consumed !== engine.el && ts > engine.cooldown) {
        // العد يتقدم فقط أثناء ثبات المؤشر، ويتقهقر عند الاهتزاز
        engine.elapsed = moved < STILL_SPEED ? engine.elapsed + 16 : Math.max(0, engine.elapsed - 8);
        if (engine.elapsed >= dwellMs) {
          engine.elapsed = 0;
          engine.cooldown = ts + 900;
          engine.consumed = engine.el;
          engine.el.click();
          setFlash((n) => n + 1);
        }
      } else {
        engine.elapsed = 0;
      }
      paintRing(Math.min(1, engine.elapsed / dwellMs));
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      clearTarget();
      paintRing(0);
    };
  }, [active, dwellMs, status, trackingReady, targetAt, clickMethods.dwell]);

  const value = {
    active,
    enable,
    disable,
    toggle,
    recenter,
    status,
    error,
    quality,
    signalLost,
    trackingReady,
    faceDetected,
    landmarksCount: tracker.landmarksCount,
    direction: tracker.direction,
    headPosition: tracker.headPosition,
    pointRef,
    landmarksRef: tracker.landmarksRef,
    calibrated,
    videoRef,
    flash,
    profile,
  };

  return (
    <EyeControlContext.Provider value={value}>
      {children}

      {/* مؤشر العين */}
      <div
        ref={cursorEl}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[70] h-0 w-0 opacity-0 transition-opacity duration-300"
      >
        <div className="absolute -left-7 -top-7 h-14 w-14 rounded-full border-2 border-primary/60 bg-primary/10 shadow-[0_0_0_6px_rgba(94,234,212,0.18)] backdrop-blur-[1px]">
          <svg viewBox="0 0 48 48" className="h-full w-full -rotate-90">
            <circle
              ref={ringEl}
              cx="24"
              cy="24"
              r="21"
              fill="none"
              stroke="currentColor"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="132"
              strokeDashoffset="132"
              className="text-primary"
            />
          </svg>
        </div>
      </div>

      {/* معاينة الكاميرا */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none fixed bottom-24 end-3 z-[65] overflow-hidden rounded-2xl border-2 border-primary/40 bg-black shadow-lg transition-opacity lg:bottom-6 lg:end-6",
          active ? "opacity-100" : "opacity-0",
        )}
        style={{ width: 104, height: 78 }}
      >
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="h-full w-full -scale-x-100 object-cover"
        />
        <span className="absolute bottom-1 start-1 inline-flex items-center gap-1 rounded-full bg-black/60 px-1.5 py-0.5 text-[0.55rem] font-medium text-white">
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              trackingReady ? "bg-emerald-400" : status === "live" ? "bg-amber-400" : status === "error" ? "bg-rose-400" : "bg-amber-400",
            )}
          />
          {trackingReady ? "التتبع نشط" : status === "live" ? "وجّه وجهك" : status === "starting" ? "..." : "—"}
        </span>
      </div>
    </EyeControlContext.Provider>
  );
}