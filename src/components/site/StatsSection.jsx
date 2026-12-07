import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useInView, useReducedMotion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { Reveal } from "./Reveal";

const STATS = [
  { value: 4, label: "خطوات للتحكم", hint: "من النظر إلى التنفيذ", to: "/", hash: "how" },
  { value: 6, label: "طرق تحكم", hint: "بالعين والوجه والرأس", to: "/", hash: "control" },
  { value: 8, label: "تطبيقات جاهزة", hint: "اتصال، رسائل، طوارئ وغيرها", to: "/", hash: "apps" },
  { value: 100, suffix: "%", label: "بدون لمس", hint: "اختيار بتثبيت النظر", slug: "dwell-select" },
];

function Counter({ value, suffix = "" }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return undefined;
    if (reduce) {
      setDisplay(value);
      return undefined;
    }
    let frame = 0;
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min(1, (now - start) / 1200);
      setDisplay(Math.round(value * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [inView, reduce, value]);

  return (
    <span ref={ref} className="font-heading text-[2.4rem] font-semibold leading-none text-primary sm:text-[2.9rem]">
      {display}
      {suffix}
    </span>
  );
}

export function StatsSection() {
  return (
    <section className="border-y border-border/60 bg-sand/70 py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="text-center">
          <h2 className="text-[1.35rem] font-semibold sm:text-[1.6rem]">ما الذي يقدّمه EVEMOVE؟</h2>
          <p className="mt-2 text-[0.92rem] text-muted-foreground">
            أرقام تعكس ما يحتويه التطبيق فعليًا، وليست نتائج دراسات أو نسبًا إعلانية.
          </p>
        </Reveal>

        <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {STATS.map((stat, index) => (
            <Reveal key={stat.label} delay={index * 0.06}>
              <Link
                to={stat.slug ? "/features/$slug" : stat.to}
                params={stat.slug ? { slug: stat.slug } : undefined}
                hash={stat.hash}
                className="group flex h-full flex-col items-center rounded-[1.4rem] border border-border/70 bg-card px-4 py-7 text-center transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0_24px_45px_-30px_rgba(16,42,42,0.45)] active:scale-[0.98]"
              >
                <Counter value={stat.value} suffix={stat.suffix} />
                <span className="mt-3 text-[0.95rem] font-semibold">{stat.label}</span>
                <span className="mt-1 text-[0.78rem] leading-relaxed text-muted-foreground">{stat.hint}</span>
                <span className="mt-3 inline-flex items-center gap-1 text-[0.72rem] font-semibold text-primary opacity-0 transition-opacity group-hover:opacity-100">
                  اضغط للمزيد
                  <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}