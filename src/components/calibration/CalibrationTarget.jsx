import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, LocateFixed } from "lucide-react";

const ARROWS = { right: ArrowRight, left: ArrowLeft, up: ArrowUp, down: ArrowDown };

export function CalibrationTarget({ point, progress = 0, done }) {
  const Icon = done ? Check : point?.key === "center" ? LocateFixed : ARROWS[point?.key];
  const position = point?.position ?? { x: 0.5, y: 0.5 };
  const circumference = 2 * Math.PI * 44;

  return (
    <div
      className="pointer-events-none absolute z-10 grid h-24 w-24 -translate-x-1/2 -translate-y-1/2 place-items-center transition-[left,top] duration-500"
      style={{ left: `${position.x * 100}%`, top: `${position.y * 100}%` }}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r="44" fill="rgba(6,42,42,0.65)" stroke="rgba(169,207,201,0.35)" strokeWidth="5" />
        <circle
          cx="50"
          cy="50"
          r="44"
          fill="none"
          stroke="#5eead4"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - Math.min(1, progress))}
        />
      </svg>
      <span className="grid h-12 w-12 place-items-center rounded-full bg-[#062a2a]/85 text-[#5eead4]">
        {Icon && <Icon className="h-7 w-7" aria-hidden="true" />}
      </span>
      <span className="absolute -bottom-2 max-w-36 rounded-full bg-[#062a2a]/90 px-2.5 py-1 text-center text-[0.68rem] font-semibold text-[#bff3e8]">
        {done ? "تم القياس" : point?.label ?? "هدف المعايرة"}
      </span>
    </div>
  );
}
