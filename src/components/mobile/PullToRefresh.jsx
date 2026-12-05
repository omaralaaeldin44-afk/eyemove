import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowDown, Loader2 } from "lucide-react";

// مسافة السحب المطلوبة (بكسل) قبل تنفيذ التحديث.
const THRESHOLD = 70;
// أقصى ارتفاع للمؤشر حتى لا يبتعد المحتوى كثيرًا.
const MAX_PULL = 96;

/**
 * سحب لأسفل لتحديث البيانات — يعمل على شاشات اللمس فقط وعندما تكون الصفحة في أعلاها.
 * لا يحرّك الشريط السفلي ولا شريط الجملة: المؤشر يُضاف أعلى المحتوى فقط.
 */
export function PullToRefresh({ children }) {
  const queryClient = useQueryClient();
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(null);
  const dragging = useRef(false);
  const touch = useRef(false);

  useEffect(() => {
    touch.current = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  }, []);

  const atTop = () => (window.scrollY || document.documentElement.scrollTop || 0) <= 0;

  const onTouchStart = (event) => {
    if (!touch.current || refreshing || event.touches.length !== 1 || !atTop()) {
      dragging.current = false;
      return;
    }
    dragging.current = true;
    startY.current = event.touches[0].clientY;
  };

  const onTouchMove = (event) => {
    if (!dragging.current || startY.current === null) return;
    const delta = event.touches[0].clientY - startY.current;
    if (delta <= 0) {
      setPull(0);
      return;
    }
    // مقاومة تدريجية: السحب يبطؤ كلما زادت المسافة.
    setPull(Math.min(MAX_PULL, delta * 0.6));
  };

  const finish = async () => {
    if (!dragging.current) return;
    dragging.current = false;
    startY.current = null;
    if (pull < THRESHOLD) {
      setPull(0);
      return;
    }
    setRefreshing(true);
    setPull(56);
    try {
      await queryClient.invalidateQueries();
    } finally {
      setRefreshing(false);
      setPull(0);
    }
  };

  const ready = pull >= THRESHOLD;

  return (
    <div onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={finish} onTouchCancel={finish}>
      <div
        aria-hidden={pull === 0}
        className="flex items-center justify-center gap-2 overflow-hidden text-sm font-medium text-muted-foreground"
        style={{ height: pull }}
      >
        {refreshing ? (
          <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
        ) : (
          <ArrowDown className="h-4 w-4" aria-hidden="true" />
        )}
        <span>{refreshing ? "جارٍ التحديث..." : ready ? "أفلت للتحديث" : "اسحب للتحديث"}</span>
      </div>
      {children}
    </div>
  );
}