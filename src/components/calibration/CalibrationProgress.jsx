import { Check } from "lucide-react";
import { CALIBRATION_POINTS } from "@/components/eye/useCalibration";
import { cn } from "@/lib/utils";

export function CalibrationProgress({ percent, progress, index, frames, phase, message }) {
  return (
    <div className="tile-surface p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">قياس نقاط الرأس الخمس</span>
        <span className="font-heading text-2xl font-semibold text-primary">{percent}%</span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-secondary">
        <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
      </div>

      <div className="mt-4 grid grid-cols-5 gap-1.5">
        {CALIBRATION_POINTS.map((point, i) => {
          const complete = progress[i] >= 1;
          const active = i === index && !complete;
          return (
            <div
              key={point.key}
              className={cn(
                "flex min-h-10 items-center justify-center gap-1 rounded-xl border px-1 py-2 text-center text-[0.65rem] font-medium sm:text-xs",
                complete
                  ? "border-primary/30 bg-primary/10 text-primary"
                  : active
                    ? "border-primary/40 bg-card text-foreground"
                    : "border-border/70 bg-card/60 text-muted-foreground",
              )}
            >
              {complete && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />}
              {point.label.replace("إلى ", "")}
            </div>
          );
        })}
      </div>

      <p className="mt-3 text-[0.72rem] leading-relaxed text-muted-foreground">
        {message || (phase === "center"
          ? "ننتظر ثبات الوجه لاختيار نقطة المنتصف."
          : phase === "settle"
            ? "تم رصد الحركة المطلوبة؛ ثبّت رأسك لحظة لتسجيل النقطة."
            : `تم تحليل ${frames} إطارًا ببيانات الوجه الحقيقية.`)}
      </p>
    </div>
  );
}
