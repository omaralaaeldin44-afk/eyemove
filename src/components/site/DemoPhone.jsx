import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Camera, Check, Globe, LifeBuoy, MessageSquare, Music, Phone, Play, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const APPS = [
  { name: "الاتصال", icon: Phone, slug: "app-call" },
  { name: "الرسائل", icon: MessageSquare, slug: "app-messages" },
  { name: "المتصفح", icon: Globe, slug: "app-browser" },
  { name: "الفيديو", icon: Play, slug: "app-video" },
  { name: "الكاميرا", icon: Camera, slug: "app-camera" },
  { name: "الموسيقى", icon: Music, slug: "app-music" },
  { name: "الإعدادات", icon: Settings, slug: "app-settings" },
  { name: "الطوارئ", icon: LifeBuoy, slug: "app-emergency", danger: true },
];

const DWELL_MS = 1500;

export function DemoPhone() {
  const reduce = useReducedMotion();
  const screenRef = useRef(null);
  const timer = useRef(null);
  const [pos, setPos] = useState(null);
  const [dwell, setDwell] = useState({ index: -1, progress: 0 });
  const [selected, setSelected] = useState(null);

  useEffect(() => () => clearInterval(timer.current), []);

  useEffect(() => {
    if (selected === null) return undefined;
    const timeout = setTimeout(() => setSelected(null), 6000);
    return () => clearTimeout(timeout);
  }, [selected]);

  const startDwell = (index) => {
    clearInterval(timer.current);
    setSelected(null);
    const started = performance.now();
    setDwell({ index, progress: 0 });
    timer.current = setInterval(() => {
      const progress = Math.min(1, (performance.now() - started) / DWELL_MS);
      setDwell({ index, progress });
      if (progress >= 1) {
        clearInterval(timer.current);
        setSelected(index);
      }
    }, 50);
  };

  const stopDwell = () => {
    clearInterval(timer.current);
    setDwell({ index: -1, progress: 0 });
  };

  const move = (event) => {
    const rect = screenRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPos({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    });
  };

  const cursorAnimate = pos
    ? { left: `${pos.x}%`, top: `${pos.y}%` }
    : reduce
      ? { left: "50%", top: "40%" }
      : { left: ["50%", "24%", "70%", "46%", "50%"], top: ["40%", "58%", "26%", "54%", "40%"] };

  return (
    <div className="relative mx-auto w-full max-w-[21rem]">
      <div className="rounded-[2.5rem] border-[0.5rem] border-primary bg-primary p-1.5 shadow-[0_40px_80px_-45px_rgba(8,45,45,0.7)]">
        <div
          ref={screenRef}
          onPointerMove={move}
          onPointerLeave={() => {
            setPos(null);
            stopDwell();
          }}
          className="relative aspect-[9/16] overflow-hidden rounded-[2rem] bg-gradient-to-b from-secondary/80 to-background p-4"
        >
          <div className="mb-4 flex items-center justify-between text-[0.6rem] font-medium text-muted-foreground">
            <span>٩:٤١</span>
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-primary/60" />
              <span className="h-1.5 w-1.5 rounded-full bg-primary/40" />
              <span className="h-1.5 w-1.5 rounded-full bg-primary/20" />
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {APPS.map((app, index) => {
              const Icon = app.icon;
              const active = dwell.index === index;
              const isSelected = selected === index;
              return (
                <button
                  key={app.name}
                  type="button"
                  onPointerEnter={() => startDwell(index)}
                  onPointerLeave={stopDwell}
                  onFocus={() => startDwell(index)}
                  onBlur={stopDwell}
                  onClick={() => setSelected(index)}
                  className={cn(
                    "relative flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl border border-border/70 bg-card text-[0.62rem] font-medium text-foreground transition-all duration-300",
                    active && "scale-[1.05] border-primary/60 bg-primary/5",
                    isSelected && "border-primary bg-primary/10",
                    app.danger && "text-destructive",
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span>{app.name}</span>
                  {isSelected ? (
                    <Check className="absolute end-1 top-1 h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  ) : null}
                  {active && !isSelected ? (
                    <span className="absolute inset-x-2 bottom-1 h-1 overflow-hidden rounded-full bg-border">
                      <span
                        className="block h-full rounded-full bg-primary"
                        style={{ width: `${dwell.progress * 100}%` }}
                      />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute z-20 grid place-items-center"
            style={{ marginLeft: -22, marginTop: -22 }}
            animate={cursorAnimate}
            transition={
              pos
                ? { duration: 0.12, ease: "linear" }
                : { duration: 14, repeat: reduce ? 0 : Infinity, ease: "easeInOut" }
            }
          >
            <div
              className="grid h-11 w-11 place-items-center rounded-full"
              style={{
                background: `conic-gradient(hsl(var(--primary)) ${dwell.progress * 360}deg, hsl(var(--primary) / 0.18) 0deg)`,
              }}
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-card/95 shadow-sm">
                <span className="h-2 w-2 rounded-full bg-primary" />
              </span>
            </div>
          </motion.div>

          {selected !== null ? (
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute inset-x-3 bottom-4 z-30 rounded-2xl bg-primary px-3 py-2.5 text-center text-[0.78rem] font-semibold text-primary-foreground shadow-lg"
            >
              <span className="block">تم اختيار التطبيق «{APPS[selected].name}»</span>
              <Link
                to="/features/$slug"
                params={{ slug: APPS[selected].slug }}
                className="mt-1 inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[0.7rem] font-semibold"
              >
                طريقة الاستخدام
                <ArrowLeft className="h-3 w-3" aria-hidden="true" />
              </Link>
            </motion.div>
          ) : null}
        </div>
      </div>
      <span className="absolute -top-3 start-1/2 -translate-x-1/2 rounded-full border border-border/70 bg-card px-3 py-1 text-[0.62rem] font-medium text-muted-foreground shadow-sm">
        محاكاة تفاعلية
      </span>
    </div>
  );
}