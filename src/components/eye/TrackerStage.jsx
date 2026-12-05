import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * معاينة الكاميرا الحيّة: يُعرض الوجه كاملًا داخل الإطار (fit="contain")
 * ونقطة تُبيّن موضع المؤشر الحقيقي المقاس من حركة الرأس.
 */
export function TrackerStage({ videoRef, pointRef, active, className, fit = "cover", children }) {
  const dotRef = useRef(null);

  useEffect(() => {
    if (!active || !pointRef) return;
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!dotRef.current) return;
      const { x, y } = pointRef.current;
      dotRef.current.style.left = `${x * 100}%`;
      dotRef.current.style.top = `${y * 100}%`;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, pointRef]);

  return (
    <div className={cn("relative overflow-hidden rounded-3xl bg-[#0c2b2b]", className)}>
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className={cn("h-full w-full -scale-x-100 opacity-95", fit === "contain" ? "object-contain" : "object-cover")}
      />
      {!active && (
        <div className="absolute inset-0 grid place-items-center bg-[#0c2b2b]/85 px-6 text-center text-sm text-[#a9cfc9]">
          الكاميرا متوقفة
        </div>
      )}
      {active && pointRef && (
        <div
          ref={dotRef}
          aria-hidden="true"
          className="pointer-events-none absolute h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#5eead4] bg-[#5eead4]/25 shadow-[0_0_24px_rgba(94,234,212,0.55)]"
          style={{ left: "50%", top: "50%" }}
        />
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0c2b2b]/80 to-transparent" />
      {children}
    </div>
  );
}