import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Hand, Move } from "lucide-react";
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
  "[draggable='true']",
  "[data-rfd-drag-handle-draggable-id]",
  "[data-rfd-draggable-id]",
  "[data-eye-drag-toggle]",
  "[data-dwell]",
].join(", ");
// هامش داخل حدود الزر: التثبيت يُلغى عند الاقتراب من الحافة لمنع الضغط بالخطأ.
const EDGE_INSET = 5;
// سرعة قصوى (بكسل/إطار) يُعتبر بعدها المؤشر غير مستقر فيتوقف عدّ التثبيت.
const STILL_SPEED = 7;

function findHorizontalScroller(x, y) {
  let element = document.elementFromPoint(x * window.innerWidth, y * window.innerHeight);
  while (element && element !== document.body) {
    const overflowX = window.getComputedStyle(element).overflowX;
    if (
      element.scrollWidth > element.clientWidth + 2
      && ["auto", "scroll", "hidden", "overlay"].includes(overflowX)
    ) return element;
    element = element.parentElement;
  }
  const root = document.scrollingElement;
  return root && root.scrollWidth > root.clientWidth + 2 ? root : null;
}

function DirectionButton({ icon: Icon, label, onClick, pressed, tone = "primary" }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      onClick={onClick}
      className={cn(
        "grid h-7 w-7 place-items-center rounded-lg border text-[#5eead4] shadow-lg backdrop-blur-md transition active:scale-95 sm:h-16 sm:w-16 sm:rounded-2xl",
        pressed && tone === "primary"
          ? "border-primary/60 bg-primary text-primary-foreground"
          : pressed && tone === "amber"
            ? "border-amber-300/50 bg-amber-950/95 text-amber-100"
            : "border-primary/30 bg-[#0c2b2b]/95 hover:border-primary/70 hover:bg-[#123b3b]",
      )}
    >
      <Icon className="h-4 w-4 sm:h-8 sm:w-8" aria-hidden="true" />
    </button>
  );
}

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
  const [scrollMode, setScrollMode] = useState(false);
  const [dragMode, setDragMode] = useState(false);
  const [dragging, setDragging] = useState(false);
  const cursorEl = useRef(null);
  const ringEl = useRef(null);
  const engineRef = useRef({ el: null, elapsed: 0, cooldown: 0, consumed: null, px: 0, py: 0, lastTickAt: 0 });
  const blinkRef = useRef(null);
  const dragRef = useRef(false);
  const enable = useCallback(() => setActive(true), []);
  const disable = useCallback(() => {
    setActive(false);
    setScrollMode(false);
    setDragMode(false);
  }, []);
  const toggle = useCallback(() => {
    setActive((v) => !v);
    setScrollMode(false);
    setDragMode(false);
  }, []);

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

  const scrollByDirection = useCallback((direction) => {
    if (direction === "up" || direction === "down") {
      window.scrollBy({
        top: (direction === "up" ? -1 : 1) * Math.round(window.innerHeight * 0.6),
        behavior: "smooth",
      });
      return;
    }

    const scroller = findHorizontalScroller(pointRef.current.x, pointRef.current.y);
    if (!scroller) return;
    const rtl = window.getComputedStyle(scroller).direction === "rtl";
    const directionSign = direction === "right" ? 1 : -1;
    scroller.scrollBy({
      left: directionSign * Math.round(window.innerWidth * 0.6) * (rtl ? -1 : 1),
      behavior: "smooth",
    });
  }, []);

  const dispatchPointer = useCallback((type, target, x, y, buttons) => {
    const element = target ?? document.elementFromPoint(x * window.innerWidth, y * window.innerHeight) ?? document;
    const clientX = x * window.innerWidth;
    const clientY = y * window.innerHeight;
    element.dispatchEvent(new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      pointerType: "mouse",
      isPrimary: true,
      clientX,
      clientY,
      buttons,
    }));
    element.dispatchEvent(new MouseEvent(type.replace("pointer", "mouse"), {
      bubbles: true,
      cancelable: true,
      clientX,
      clientY,
      buttons,
    }));
  }, []);

  const endDrag = useCallback(() => {
    if (dragRef.current) {
      dispatchPointer("pointerup", null, pointRef.current.x, pointRef.current.y, 0);
      dragRef.current = false;
    }
    setDragging(false);
    setDragMode(false);
  }, [dispatchPointer]);

  const toggleDragMode = () => {
    if (dragMode) {
      endDrag();
    } else {
      setScrollMode(false);
      setDragMode(true);
    }
  };

  const toggleScrollMode = () => {
    if (scrollMode) {
      setScrollMode(false);
    } else {
      endDrag();
      setScrollMode(true);
    }
  };

  useEffect(() => {
    if (!active || !trackingReady) {
      setScrollMode(false);
      endDrag();
    }
  }, [active, endDrag, trackingReady]);

  blinkRef.current = () => {
    if (scrollMode) {
      setScrollMode(false);
      return;
    }
    if (dragMode) {
      endDrag();
      return;
    }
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
      const deltaMs = engine.lastTickAt ? Math.min(60, ts - engine.lastTickAt) : 16;
      engine.lastTickAt = ts;
      if (cursorEl.current) {
        cursorEl.current.style.opacity = trackingReady && !dragMode ? "1" : "0";
        cursorEl.current.style.transform = `translate3d(${px}px, ${py}px, 0)`;
      }

      if (!trackingReady) {
        clearTarget();
        paintRing(0);
        engine.px = px;
        engine.py = py;
        return;
      }

      if (scrollMode) {
        clearTarget();
        const xOffset = x - 0.5;
        const yOffset = y - 0.5;
        const xIntensity = Math.max(0, Math.abs(xOffset) - 0.08);
        const yIntensity = Math.max(0, Math.abs(yOffset) - 0.08);
        const xVelocity = Math.sign(xOffset) * xIntensity * 1800;
        const yVelocity = Math.sign(yOffset) * yIntensity * 1800;
        if (yVelocity) window.scrollBy({ top: yVelocity * deltaMs / 1000, behavior: "instant" });
        if (xVelocity) {
          const scroller = findHorizontalScroller(x, y);
          if (scroller) {
            const rtl = window.getComputedStyle(scroller).direction === "rtl";
            scroller.scrollBy({ left: xVelocity * deltaMs / 1000 * (rtl ? -1 : 1), behavior: "instant" });
          }
        }
        engine.px = px;
        engine.py = py;
        paintRing(0);
        return;
      }

      if (dragging && dragRef.current) {
        dispatchPointer("pointermove", null, x, y, 1);
        engine.px = px;
        engine.py = py;
        paintRing(0);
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

      if (dragMode) {
        const dragTarget = document.elementFromPoint(px, py)?.closest(
          "[draggable='true'], [data-rfd-drag-handle-draggable-id], [data-rfd-draggable-id]",
        );
        if (clickMethods.dwell && dragTarget && inside && engine.consumed !== dragTarget && ts > engine.cooldown) {
          engine.elapsed = moved < STILL_SPEED ? engine.elapsed + deltaMs : Math.max(0, engine.elapsed - deltaMs / 2);
          if (engine.elapsed >= dwellMs) {
            engine.elapsed = 0;
            engine.cooldown = ts + 900;
            engine.consumed = dragTarget;
            dragRef.current = true;
            setDragging(true);
            dispatchPointer("pointerdown", dragTarget, x, y, 1);
          }
        } else {
          engine.elapsed = 0;
        }
      } else if (clickMethods.dwell && engine.el && inside && engine.consumed !== engine.el && ts > engine.cooldown) {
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
  }, [active, dragMode, dragging, dispatchPointer, dwellMs, scrollMode, status, trackingReady, targetAt, clickMethods.dwell]);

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
    scrollMode,
    toggleScrollMode: toggleScrollMode,
    scrollByDirection,
    dragging: dragMode,
    toggleDragMode,
    videoRef,
    flash,
    profile,
  };

  return (
    <EyeControlContext.Provider value={value}>
      {children}

      {active && (
        <div
          role="group"
          aria-label="اتجاهات الشاشة"
          className="pointer-events-auto fixed bottom-auto top-1/2 right-1 z-[68] -translate-y-1/2 rounded-xl border border-primary/20 bg-[#071b25]/85 p-1 shadow-xl backdrop-blur-md sm:bottom-6 sm:left-6 sm:right-auto sm:top-auto sm:translate-y-0 sm:rounded-3xl sm:p-2"
        >
          <div dir="ltr" className="grid grid-cols-1 gap-0.5 sm:grid-cols-3 sm:gap-2">
            <span aria-hidden="true" className="hidden h-16 w-16 sm:block" />
            <DirectionButton icon={ArrowUp} label="أعلى" onClick={() => scrollByDirection("up")} />
            <span aria-hidden="true" className="hidden h-16 w-16 sm:block" />
            <span aria-hidden="true" className="hidden h-16 w-16 sm:block" />
            <DirectionButton
              icon={Move}
              label="تحكم شامل بالاتجاهات"
              onClick={toggleScrollMode}
              pressed={scrollMode}
            />
            <span aria-hidden="true" className="hidden h-16 w-16 sm:block" />
            <span aria-hidden="true" className="hidden h-16 w-16 sm:block" />
            <DirectionButton icon={ArrowDown} label="أسفل" onClick={() => scrollByDirection("down")} />
            <span aria-hidden="true" className="hidden h-16 w-16 sm:block" />
            <span aria-hidden="true" className="hidden h-16 w-16 sm:block" />
            <DirectionButton
              icon={Hand}
              label={dragging ? "إيقاف السحب والإفلات" : dragMode ? "إلغاء السحب" : "السحب والإفلات"}
              onClick={toggleDragMode}
              pressed={dragMode}
              tone="amber"
            />
            <span aria-hidden="true" className="hidden h-16 w-16 sm:block" />
          </div>
        </div>
      )}

      {/* مؤشر العين */}
      <div
        ref={cursorEl}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[70] h-0 w-0 opacity-0 transition-opacity duration-300"
      >
        <div className="absolute -left-4 -top-4 h-8 w-8 rounded-full border-2 border-primary/60 bg-primary/10 shadow-[0_0_0_3px_rgba(94,234,212,0.18)] backdrop-blur-[1px] sm:-left-7 sm:-top-7 sm:h-14 sm:w-14 sm:shadow-[0_0_0_6px_rgba(94,234,212,0.18)]">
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