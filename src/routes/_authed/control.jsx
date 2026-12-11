import { useEffect, useRef } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowUp,
  CornerUpLeft,
  Eye,
  EyeOff,
  Home,
  LifeBuoy,
  LocateFixed,
  ScanFace,
  Volume2,
  VolumeX,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { useEyeControl } from "@/components/eye/EyeControlContext";
import { useProfile } from "@/lib/useProfile";
import { isCalibrated } from "@/lib/eyeCalibration";
import { say, stopSpeaking } from "@/lib/speak";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/control")({
  validateSearch: (search) => ({ start: search.start === "1" || search.start === 1 ? 1 : undefined }),
  head: () => ({ meta: [{ title: "EyeMove — التحكم بدون لمس" }] }),
  component: ControlPage,
});

function ActionButton({ icon: Icon, label, onClick, tone = "default" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "tile-surface flex min-h-[7rem] flex-col items-center justify-center gap-2.5 px-3 py-4 text-center transition-transform active:scale-[0.98]",
        tone === "alert" && "border-destructive/30 bg-destructive/[0.05] text-destructive",
      )}
    >
      <Icon className="h-7 w-7" aria-hidden="true" />
      <span className="text-[0.95rem] font-semibold leading-tight">{label}</span>
    </button>
  );
}

function ControlPage() {
  const eye = useEyeControl();
  const navigate = useNavigate();
  const { profile } = useProfile();
  const dwell = ((profile?.dwell_ms ?? 2000) / 1000).toFixed(1);
  const { start } = Route.useSearch();
  const autoStarted = useRef(false);

  const toggleControl = () => {
    if (eye.active) {
      eye.disable();
    } else if (eye.calibrated) {
      eye.enable();
    } else {
      navigate({ to: "/calibration" });
    }
  };

  // ?start=1: زر «ابدأ جلسة التحكم» يفتح جلسة التحكم الفعلية مباشرة.
  useEffect(() => {
    if (start && !autoStarted.current) {
      autoStarted.current = true;
      if (isCalibrated()) {
        eye.enable();
      } else {
        navigate({ to: "/calibration" });
      }
    }
  }, [start, eye.enable, navigate]);

  const scroll = (dir) => window.scrollBy({ top: dir * Math.round(window.innerHeight * 0.65), behavior: "smooth" });

  return (
    <div>
      <PageHeader
        title="التحكم بدون لمس"
        subtitle="حرّك رأسك ببطء لتحريك المؤشر، وأبقِ نظرك على الزر حتى يكتمل الدائرة."
      />

      <button
        type="button"
        onClick={toggleControl}
        className={cn(
          "flex w-full items-center justify-between gap-4 rounded-[1.4rem] p-5 text-start transition-colors",
          eye.active ? "bg-primary text-primary-foreground" : "bg-[#0c2b2b] text-[#eafaf7]",
        )}
      >
        <span>
          <span className="flex items-center gap-2 text-[1.05rem] font-semibold">
            {eye.active ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
            {eye.active ? "إيقاف المساعدة بالرأس" : eye.calibrated ? "تشغيل المساعدة بالرأس" : "معايرة التحكم بالرأس أولًا"}
          </span>
          <span className="mt-1.5 block text-xs leading-relaxed opacity-80">
            {eye.active
              ? `المؤشر يعمل — تثبيت النظر ${dwell} ثانية للاختيار`
              : eye.calibrated
                ? "اسمح بالكاميرا أول مرة، ثم حرّك رأسك وثبّت فوق الخيار لاختياره."
                : "المعايرة مطلوبة لضبط حركة المؤشر حسب رأسك قبل بدء التحكم."}
          </span>
        </span>
        <span
          className={cn(
            "grid h-12 w-12 shrink-0 place-items-center rounded-full",
            eye.active ? "bg-white/20" : "bg-[#5eead4] text-[#062a2a]",
          )}
        >
          <Eye className="h-6 w-6" aria-hidden="true" />
        </span>
      </button>

      {eye.error && (
        <p role="alert" className="mt-3 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {eye.error}
        </p>
      )}

      {eye.active && (
        <div className="mt-3 rounded-2xl border border-border/70 bg-card/70 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  eye.trackingReady ? "bg-emerald-500" : eye.status === "error" ? "bg-destructive" : "bg-amber-500",
                )}
                aria-hidden="true"
              />
              {eye.status === "live"
                ? eye.trackingReady
                  ? "الكاميرا تعمل والتتبع نشط"
                  : eye.signalLost
                    ? "الكاميرا تعمل لكن لا نرى وجهك — تأكد من الإضاءة"
                    : "الكاميرا تعمل — ثبّت وجهك داخل الإطار"
                : eye.status === "error"
                  ? "الكاميرا متوقفة — أوقف التحكم ثم أعد تشغيله للمحاولة مرة أخرى"
                  : "جارٍ تشغيل الكاميرا..."}
            </span>
            <span className="flex items-center gap-2">
              <Link
                to="/calibration"
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-foreground"
              >
                <ScanFace className="h-3.5 w-3.5" aria-hidden="true" />
                إعادة المعايرة
              </Link>
              <button
                type="button"
                onClick={eye.recenter}
                className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-secondary-foreground"
              >
                <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
                توسيط المؤشر
              </button>
            </span>
          </div>
          {!eye.calibrated && (
            <p className="mt-2 text-[0.72rem] leading-relaxed text-muted-foreground">
              لم تُجرَ معايرة على هذا الجهاز بعد — المعايرة تجعل حركة المؤشر تطابق اتجاه نظرك على الشاشة.
            </p>
          )}
        </div>
      )}

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <ActionButton icon={ArrowUp} label="تمرير لأعلى" onClick={() => scroll(-1)} />
        <ActionButton icon={ArrowDown} label="تمرير لأسفل" onClick={() => scroll(1)} />
        <ActionButton icon={CornerUpLeft} label="الشاشة السابقة" onClick={() => window.history.back()} />
        <ActionButton icon={Home} label="الشاشة الرئيسية" onClick={() => navigate({ to: "/app" })} />
        <ActionButton
          icon={Volume2}
          label="انطق: أنا هنا"
          onClick={() => say("أنا هنا", {
            rate: profile?.voice_rate ?? 0.9,
            volume: profile?.voice_volume ?? 1,
            voiceGender: profile?.voice_gender ?? "auto",
          })}
        />
        <ActionButton icon={VolumeX} label="إيقاف الصوت" onClick={stopSpeaking} />
      </div>

      <button
        type="button"
        onClick={() => navigate({ to: "/emergency" })}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-[1.3rem] border border-destructive/30 bg-destructive/[0.06] px-4 py-4 text-[1rem] font-semibold text-destructive transition-transform active:scale-[0.99]"
      >
        <LifeBuoy className="h-5 w-5" aria-hidden="true" />
        أنا بحاجة لمساعدة عاجلة
      </button>

      <p className="mt-5 rounded-2xl border border-border/60 bg-card/60 px-4 py-3 text-[0.72rem] leading-relaxed text-muted-foreground">
        كل الأزرار في التطبيق تعمل بتثبيت النظر. لتغيير مدة التثبيت أو حساسية الحركة، افتح الإعدادات.
      </p>
    </div>
  );
}