import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Check, Eye, MousePointerClick, Play } from "lucide-react";
import { Image } from "@/components/ui/image";
import { PWAInstallCard } from "@/components/PWAInstallCard";
import { Reveal } from "./Reveal";
import { IMAGES } from "./images";

const DOTS = [
  { left: "16%", top: "24%", size: "h-2.5 w-2.5", delay: 0 },
  { left: "29%", top: "17%", size: "h-1.5 w-1.5", delay: 0.9 },
  { left: "11%", top: "43%", size: "h-2 w-2", delay: 1.7 },
  { left: "37%", top: "33%", size: "h-1.5 w-1.5", delay: 2.4 },
];

const CHIPS = [
  { label: "بدون لمس", slug: "dwell-select" },
  { label: "تحكم بالعين", slug: "eye-control" },
  { label: "حركة الرأس", slug: "head-control" },
  { label: "تقنية مساعدة", slug: "audience" },
];

function OrbitDots() {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {DOTS.map((dot, index) => (
        <motion.span
          key={index}
          className={`absolute rounded-full bg-brand ${dot.size}`}
          style={{ left: dot.left, top: dot.top }}
          animate={reduce ? { opacity: 0.7 } : { opacity: [0.35, 0.95, 0.35], scale: [1, 1.35, 1] }}
          transition={{ duration: 5.5, delay: dot.delay, repeat: reduce ? 0 : Infinity, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -end-32 -top-40 h-[32rem] w-[32rem] rounded-full bg-[radial-gradient(circle,hsl(var(--brand)/0.35),transparent_65%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -start-40 top-24 h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,hsl(var(--secondary)),transparent_70%)]"
      />

      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:pb-24 lg:pt-20">
        <div>
          <Reveal>
            <Link
              to="/features/$slug"
              params={{ slug: "eye-control" }}
              className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/5 px-4 py-2 text-[0.8rem] font-semibold text-primary transition-colors hover:bg-primary/10"
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              تقنية مساعدة للتحكم بدون لمس
            </Link>
          </Reveal>

          <Reveal delay={0.06}>
            <h1 className="mt-6 text-[2.5rem] font-semibold leading-[1.12] tracking-tight sm:text-[3.2rem] lg:text-[3.5rem]">
              تحكم في هاتفك
              <span className="block text-primary">بدون لمس</span>
            </h1>
          </Reveal>

          <Reveal delay={0.12}>
            <p className="mt-4 text-[1.2rem] font-medium text-foreground/80 sm:text-[1.35rem]">
              بعينيك أو بحركة رأسك ووجهك
            </p>
            <p className="mt-4 max-w-xl text-[1rem] leading-relaxed text-muted-foreground sm:text-[1.08rem]">
              نظام واحد يجعل الهاتف يستجيب لنظرك وحركة رأسك: مؤشر يتحرك معك، وتثبيت بسيط للنظر يكفي لفتح تطبيق
              أو إرسال رسالة أو طلب المساعدة — دون الحاجة إلى استخدام اليدين.
            </p>
          </Reveal>

          <Reveal delay={0.18}>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                to="/"
                hash="try"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-7 py-4 text-[1rem] font-semibold text-primary-foreground shadow-[0_18px_35px_-20px_hsl(var(--primary))] transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
              >
                جرّب EyeMove
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </Link>
              <Link
                to="/"
                hash="how"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-border bg-card px-7 py-4 text-[1rem] font-semibold text-foreground transition-colors hover:bg-secondary"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                كيف يعمل؟
              </Link>
            </div>
          </Reveal>

          <Reveal delay={0.21}>
            <div className="mt-5 max-w-md">
              <PWAInstallCard />
            </div>
          </Reveal>

          <Reveal delay={0.24}>
            <ul className="mt-8 flex flex-wrap gap-x-3 gap-y-3 text-[0.9rem] font-medium text-muted-foreground">
              {CHIPS.map((chip) => (
                <li key={chip.slug}>
                  <Link
                    to="/features/$slug"
                    params={{ slug: chip.slug }}
                    className="inline-flex items-center gap-2 rounded-full px-2 py-1 transition-colors hover:bg-secondary hover:text-foreground"
                  >
                    <Check className="h-4 w-4 text-primary" aria-hidden="true" />
                    {chip.label}
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <Reveal delay={0.1} className="relative">
          <div className="absolute -inset-3 rounded-[2.6rem] bg-brand/20 blur-2xl" aria-hidden="true" />
          <Link
            to="/features/$slug"
            params={{ slug: "eye-control" }}
            aria-label="تفاصيل التحكم بالعين"
            className="cinematic-hero-card group relative block overflow-hidden rounded-[2rem] border border-border/70 bg-card shadow-[0_45px_90px_-55px_rgba(10,45,45,0.65)] transition-transform active:scale-[0.99]"
          >
            <Image
              src={IMAGES.hero}
              alt="شخص يستخدم هاتفًا بالتحكم بالعين وحركة الرأس دون لمس الشاشة"
              className="aspect-[4/3] w-full"
            />
            <OrbitDots />
            <span className="absolute bottom-3 end-3 inline-flex items-center gap-1.5 rounded-full bg-card/95 px-3 py-1.5 text-[0.72rem] font-semibold text-primary opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
              <MousePointerClick className="h-3.5 w-3.5" aria-hidden="true" />
              اضغط للتفاصيل
            </span>
          </Link>

          <Link
            to="/features/$slug"
            params={{ slug: "dwell-select" }}
            className="absolute -bottom-6 start-4 flex items-center gap-3 rounded-2xl border border-border/70 bg-card/95 px-4 py-3 shadow-lg backdrop-blur transition-transform hover:-translate-y-0.5 active:scale-[0.98] sm:start-6"
          >
            <span className="grid h-10 w-10 place-items-center rounded-full bg-primary/10">
              <Eye className="h-5 w-5 text-primary" aria-hidden="true" />
            </span>
            <span className="text-[0.78rem] font-medium leading-snug">
              ثبّت نظرك ثانيتين
              <span className="mt-0.5 block font-normal text-muted-foreground">يتم اختيار العنصر تلقائيًا</span>
            </span>
          </Link>
        </Reveal>
      </div>
    </section>
  );
}