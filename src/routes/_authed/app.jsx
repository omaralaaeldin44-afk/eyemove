import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Eye,
  LifeBuoy,
  MessageCircle,
  Phone,
  ScanFace,
  SlidersHorizontal,
  Sparkles,
  Stethoscope,
  Volume2,
} from "lucide-react";
import { ActionTile } from "@/components/home/ActionTile";
import { Image } from "@/components/ui/image";
import FadeIn from "@/components/motion/FadeIn";
import FloatingImage from "@/components/motion/FloatingImage";
import { IMAGES } from "@/components/site/images";
import { useAuth } from "@/lib/AuthContext";
import { PHRASE_SEED } from "@/lib/defaults";
import { useOwned } from "@/lib/useOwned";
import { useProfile } from "@/lib/useProfile";
import { speak } from "@/lib/speak";
import { useEyeControl } from "@/components/eye/EyeControlContext";

export const Route = createFileRoute("/_authed/app")({
  head: () => ({ meta: [{ title: "EyeMove — الرئيسية" }] }),
  component: HomePage,
});

const TILES = [
  { to: "/communicate", label: "التواصل بالكلمات", hint: "لوحة كبيرة تنطق ما تختاره", icon: MessageCircle, image: IMAGES.smile },
  { to: "/emergency", label: "زر الطوارئ", hint: "استغاثة بتثبيت النظر", icon: LifeBuoy, tone: "alert", image: IMAGES.emergency },
  { to: "/contacts", label: "الاتصال بالعين", hint: "اختر اسمًا ثم ثبّت نظرك", icon: Phone, image: IMAGES.phone },
  { to: "/medical", label: "الوضع الطبي", hint: "ألم، دواء، أريد الطبيب", icon: Stethoscope, image: IMAGES.face },
  { to: "/apps", label: "التطبيقات", hint: "افتح واتساب أو الكاميرا", icon: Sparkles, image: IMAGES.keyboard },
  { to: "/settings", label: "الإعدادات", hint: "الحساسية، سرعة المؤشر، الصوت", icon: SlidersHorizontal, image: IMAGES.eye },
];

const PHRASE_CHIPS = [IMAGES.smile, IMAGES.eye, IMAGES.phone, IMAGES.keyboard, IMAGES.head, IMAGES.blink];

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "صباح الخير" : "مساء الخير";
}

function HomePage() {
  const { user } = useAuth();
  const eye = useEyeControl();
  const { profile } = useProfile();
  const { items } = useOwned("Phrase", { seed: PHRASE_SEED });
  const firstName = (user?.full_name || "").split(" ")[0];

  const phrases = useMemo(
    () =>
      items
        .filter((p) => p.category !== "medical")
        .sort((a, b) => (b.use_count || 0) - (a.use_count || 0) || (a.order_index || 0) - (b.order_index || 0))
        .slice(0, 8),
    [items],
  );

  return (
    <div className="space-y-7">
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium tracking-wide text-muted-foreground">{greeting()}</p>
          <h1 className="mt-1 text-[1.9rem] font-semibold sm:text-[2.1rem]">{firstName || "أهلًا بك"}</h1>
        </div>
        <Link
          to="/calibration"
          className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3.5 py-2 text-xs font-medium text-muted-foreground"
        >
          <ScanFace className="h-4 w-4" aria-hidden="true" />
          {eye.calibrated ? "معاير" : "غير معاير بعد"}
        </Link>
      </header>

      <FadeIn>
        <section className="cinematic-dashboard-hero relative overflow-hidden rounded-[1.75rem] p-6 text-[#f4fbf9] shadow-[0_30px_60px_-40px_rgba(6,40,40,0.9)] sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -end-16 -top-20 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(94,234,212,0.35),transparent_65%)]"
        />
        <div className="relative flex flex-col-reverse gap-5 sm:flex-row sm:items-center">
          <div className="flex-1">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[0.72rem] font-medium text-[#bff3e8]">
            <Eye className="h-4 w-4" aria-hidden="true" />
            وضع الوجه والعين
          </span>
          <h2 className="mt-5 max-w-md text-[1.65rem] font-semibold leading-snug sm:text-[2.1rem]">
            هاتفك يستجيب لحركة رأسك ونظرك
          </h2>
          <p className="mt-3 max-w-sm text-[0.95rem] leading-relaxed text-[#a9cfc9]">
            حرّك رأسك لتحريك المؤشر، وثبّت نظرك لثانيتين لاختيار أي زر — بدون لمس الشاشة.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to={eye.calibrated ? "/control" : "/calibration"}
              search={eye.calibrated ? { start: 1 } : undefined}
              className="inline-flex items-center gap-2 rounded-full bg-[#5eead4] px-6 py-3.5 text-[0.95rem] font-semibold text-[#062a2a] transition-transform active:scale-[0.98]"
            >
              {eye.calibrated ? "ابدأ جلسة التحكم" : "ابدأ بمعايرة التحكم"}
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/calibration"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3.5 text-sm font-medium text-[#d9f2ee] transition-colors hover:bg-white/10"
            >
              معايرة سريعة
            </Link>
          </div>
          </div>
          <FloatingImage src={IMAGES.hero} alt="" className="h-32 w-full shrink-0 sm:h-44 sm:w-44" />
        </div>
        </section>
      </FadeIn>

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-[0.95rem] font-semibold">جمل سريعة</h2>
          <Link to="/communicate" className="text-xs font-medium text-primary">
            كل الكلمات
          </Link>
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1">
          {phrases.map((phrase, i) => (
            <FadeIn key={phrase.id} delay={i * 0.04} className="shrink-0">
              <button
                type="button"
                onClick={() => speak(phrase.text, {
                  rate: profile?.voice_rate ?? 0.9,
                  volume: profile?.voice_volume ?? 1,
                  voiceGender: profile?.voice_gender ?? "auto",
                })}
                className="tile-surface flex h-full items-center gap-2 px-3.5 py-3 text-[0.95rem] font-medium transition-transform active:scale-[0.97]"
              >
                <span className="h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-border/60">
                  <Image src={PHRASE_CHIPS[i % PHRASE_CHIPS.length]} alt="" className="h-full w-full" />
                </span>
                {phrase.text}
                <Volume2 className="h-4 w-4 text-primary" aria-hidden="true" />
              </button>
            </FadeIn>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {TILES.map((tile, i) => (
          <FadeIn key={tile.to} delay={i * 0.05} className="h-full">
            <ActionTile {...tile} />
          </FadeIn>
        ))}
      </section>

      <p className="rounded-2xl border border-border/60 bg-card/60 px-4 py-3 text-[0.75rem] leading-relaxed text-muted-foreground">
        خصوصيتك أولًا: تُعالج صورة الكاميرا داخل هاتفك لحظيًا، ولا تُحفظ ولا تُرسل إلى أي خادم.
      </p>
    </div>
  );
}