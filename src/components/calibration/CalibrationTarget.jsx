import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check } from "lucide-react";

const ARROWS = { right: ArrowRight, left: ArrowLeft, up: ArrowUp, down: ArrowDown };

/** دائرة الهدف فوق الكاميرا: حلقة تُملأ بنسبة إنجاز الاتجاه الحالي. */
export function CalibrationTarget({ direction, progress = 0, done }) {
  const Icon = done ? Check : direction ? ARROWS[direction.key] : Check;
  const circumference = 2 * Math.PI * 86;

  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center">
      <div className="relative grid h-[11.5rem] w-[11.5rem] place-items-center rounded-full bg-[#062a2a]/40">
        <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="100" cy="100" r="86" fill="none" stroke="rgba(169,207,201,0.25)" strokeWidth="8" />
          <circle
            cx="100"
            cy="100"
            r="86"
            fill="none"
            stroke="#5eead4"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - Math.min(1, progress))}
          />
        </svg>
        <span className="grid h-20 w-20 place-items-center rounded-full border-2 border-dashed border-[#5eead4]/70 bg-[#062a2a]/55 text-[#5eead4]">
          <Icon className="h-9 w-9" aria-hidden="true" />
        </span>
        <span className="absolute -bottom-1 rounded-full bg-[#062a2a] px-3 py-1 text-[0.7rem] font-semibold text-[#bff3e8]">
          {done ? "تم بنجاح" : direction?.label ?? "هدف المعايرة"}
        </span>
      </div>
    </div>
  );
}