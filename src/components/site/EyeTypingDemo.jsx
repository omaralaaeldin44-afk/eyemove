import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Delete, RotateCcw, Volume2 } from "lucide-react";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";
import { speak } from "@/lib/speak";

const LETTERS = ["ا", "ب", "ت", "ث", "ج", "ح", "خ", "د", "ذ", "ر", "ز", "س", "ش", "ص", "ض", "ط", "ظ", "ع", "غ", "ف", "ق", "ك", "ل", "م", "ن", "ه", "و", "ي"];
const DWELL_MS = 1100;

export function EyeTypingDemo() {
  const timer = useRef(null);
  const [active, setActive] = useState(-1);
  const [progress, setProgress] = useState(0);
  const [text, setText] = useState("أحتاج مساعدة");

  useEffect(() => () => clearInterval(timer.current), []);

  const startDwell = (index, letter) => {
    clearInterval(timer.current);
    const started = performance.now();
    setActive(index);
    setProgress(0);
    timer.current = setInterval(() => {
      const value = Math.min(1, (performance.now() - started) / DWELL_MS);
      setProgress(value);
      if (value >= 1) {
        clearInterval(timer.current);
        setActive(-1);
        setProgress(0);
        setText((current) => current + letter);
      }
    }, 50);
  };

  const stopDwell = () => {
    clearInterval(timer.current);
    setActive(-1);
    setProgress(0);
  };

  return (
    <section id="typing" className="scroll-mt-24 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="الكتابة بالعين"
          title="اكتب كلمة كاملة بنظرة"
          description="ثبّت نظرك على الحرف ليُضاف إلى النص، ثم استمع إليه بصوت جهازك — نفس فكرة لوحة التواصل داخل التطبيق."
        />

        <div className="mt-12 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <Reveal>
            <div className="rounded-[1.6rem] border border-border/70 bg-card p-4 shadow-sm sm:p-6">
              <div
                aria-live="polite"
                className="mb-4 flex min-h-[5.5rem] items-center justify-between gap-3 rounded-2xl border border-dashed border-border bg-secondary/40 px-4 py-4"
              >
                <p className="text-[1.35rem] font-semibold leading-relaxed sm:text-[1.6rem]">
                  {text || <span className="text-muted-foreground">ابدأ باختيار حرف…</span>}
                </p>
                <span className="shrink-0 text-[0.7rem] font-medium text-muted-foreground">{text.length} حرفًا</span>
              </div>

              <div className="grid grid-cols-6 gap-2 sm:grid-cols-7 lg:grid-cols-10">
                {LETTERS.map((letter, index) => (
                  <button
                    key={`${letter}-${index}`}
                    type="button"
                    onPointerEnter={() => startDwell(index, letter)}
                    onPointerLeave={stopDwell}
                    onFocus={() => startDwell(index, letter)}
                    onBlur={stopDwell}
                    onClick={() => setText((current) => current + letter)}
                    className="relative aspect-square overflow-hidden rounded-xl border border-border/70 bg-background text-lg font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-primary/5"
                  >
                    {letter}
                    {active === index ? (
                      <span className="absolute inset-x-1 bottom-1 h-1 overflow-hidden rounded-full bg-border">
                        <span className="block h-full rounded-full bg-primary" style={{ width: `${progress * 100}%` }} />
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setText((current) => `${current} `)}
                  className="rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium"
                >
                  مسافة
                </button>
                <button
                  type="button"
                  onClick={() => setText((current) => current.slice(0, -1))}
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium"
                >
                  <Delete className="h-4 w-4" aria-hidden="true" />
                  مسح حرف
                </button>
                <button
                  type="button"
                  onClick={() => setText("")}
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  مسح الكل
                </button>
                <button
                  type="button"
                  onClick={() => speak(text, { rate: 0.9 })}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  انطق النص
                </button>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="flex h-full flex-col justify-center gap-4 rounded-[1.6rem] border border-border/70 bg-card p-6">
              <p className="text-[0.78rem] font-semibold uppercase tracking-wide text-primary">مثال</p>
              <p className="text-[1.5rem] font-semibold leading-snug">«أحتاج مساعدة»</p>
              <p className="text-[0.92rem] leading-relaxed text-muted-foreground">
                النظر إلى الحرف ← تثبيت النظر ← إضافة الحرف ← تكوين كلمة كاملة، ثم تحويلها إلى صوت مسموع.
              </p>
              <button
                type="button"
                onClick={() => setText("أحتاج مساعدة")}
                className="mt-1 self-start rounded-full bg-secondary px-4 py-2.5 text-sm font-semibold text-secondary-foreground"
              >
                استخدم المثال
              </button>
              <Link
                to="/features/$slug"
                params={{ slug: "typing" }}
                className="inline-flex items-center gap-1.5 self-start text-[0.85rem] font-semibold text-primary"
              >
                تفاصيل الكتابة بالعين
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}