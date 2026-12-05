import { Check } from "lucide-react";
import { DIRECTIONS } from "@/components/eye/useCalibration";
import { cn } from "@/lib/utils";

/** نسبة نجاح المعايرة + حالة كل اتجاه + مؤشر جودة التتبع. */
export function CalibrationProgress({ percent, progress, index, frames, movingRatio }) {
  return (
    <div className="tile-surface p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">نسبة نجاح المعايرة</span>
        <span className="font-heading text-2xl font-semibold text-primary">{percent}%</span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-secondary">
        <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
      </div>

      <div className="mt-4 grid grid-cols-4 gap-2">
        {DIRECTIONS.map((dir, i) => {
          const complete = progress[i] >= 1;
          const active = i === index && !complete;
          return (
            <div
              key={dir.key}
              className={cn(
                "flex items-center justify-center gap-1 rounded-xl border px-1 py-2 text-[0.72rem] font-medium",
                complete
                  ? "border-primary/30 bg-primary/10 text-primary"
                  : active
                    ? "border-primary/40 bg-card text-foreground"
                    : "border-border/70 bg-card/60 text-muted-foreground",
              )}
            >
              {complete && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
              {dir.label.replace("إلى ", "")}
            </div>
          );
        })}
      </div>

      <p className="mt-3 text-[0.72rem] leading-relaxed text-muted-foreground">
        تم تحليل {frames} إطارًا من الكاميرا — حركة مكتشفة في {Math.round(movingRatio * 100)}% منها.
      </p>
    </div>
  );
}