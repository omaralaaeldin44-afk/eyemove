import { useEffect, useRef } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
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
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        "tile-surface grid min-h-20 place-items-center rounded-2xl p-4 transition-transform active:scale-[0.96]",
        tone === "alert" && "border-destructive/30 bg-destructive/[0.05] text-destructive",
      )}
    >
      <Icon className="h-8 w-8" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </button>
  );
}

function ControlPage() {
  const eye = useEyeControl();
  const navigate = useNavigate();
  const { profile } = useProfile();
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

  return (
    <div>
      <PageHeader
        title="التحكم بدون لمس"
        subtitle="حرّك رأسك وثبّت نظرك للاختيار."
      />

      <button
        type="button"
        aria-label={
          eye.active
            ? "إيقاف التحكم"
            : eye.calibrated
              ? "تشغيل التحكم"
              : "معايرة التحكم"
        }
        title={eye.active ? "إيقاف التحكم" : eye.calibrated ? "تشغيل التحكم" : "معايرة التحكم"}
        aria-pressed={eye.active}
        onClick={toggleControl}
        className={cn(
          "mx-auto grid h-20 w-20 place-items-center rounded-3xl border transition-colors active:scale-95",
          eye.active
            ? "border-primary/50 bg-primary text-primary-foreground shadow-lg shadow-primary/20"
            : "border-primary/30 bg-[#0c2b2b] text-[#5eead4]",
        )}
      >
        {eye.active ? (
          <EyeOff className="h-9 w-9" aria-hidden="true" />
        ) : eye.calibrated ? (
          <Eye className="h-9 w-9" aria-hidden="true" />
        ) : (
          <ScanFace className="h-9 w-9" aria-hidden="true" />
        )}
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
                  ? "التتبع جاهز"
                  : eye.signalLost
                    ? "الوجه غير واضح"
                    : "ثبّت وجهك أمام الكاميرا"
                : eye.status === "error"
                  ? "الكاميرا متوقفة"
                  : "جارٍ الاتصال"}
            </span>
            <span className="flex items-center gap-2">
              <Link
                to="/calibration"
                aria-label="إعادة المعايرة"
                title="إعادة المعايرة"
                className="grid h-11 w-11 place-items-center rounded-full border border-border text-foreground"
              >
                <ScanFace className="h-5 w-5" aria-hidden="true" />
              </Link>
              <button
                type="button"
                aria-label="توسيط المؤشر"
                title="توسيط المؤشر"
                onClick={eye.recenter}
                className="grid h-11 w-11 place-items-center rounded-full bg-secondary text-secondary-foreground"
              >
                <LocateFixed className="h-5 w-5" aria-hidden="true" />
              </button>
            </span>
          </div>
          {!eye.calibrated && (
            <p className="mt-2 text-[0.72rem] leading-relaxed text-muted-foreground">
              المعايرة مطلوبة لضبط حركة المؤشر.
            </p>
          )}
        </div>
      )}

      <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-4">
        <ActionButton icon={ArrowUp} label="أعلى" onClick={() => eye.scrollByDirection("up")} />
        <ActionButton icon={ArrowDown} label="أسفل" onClick={() => eye.scrollByDirection("down")} />
        <ActionButton icon={ArrowLeft} label="يسار" onClick={() => eye.scrollByDirection("left")} />
        <ActionButton icon={ArrowRight} label="يمين" onClick={() => eye.scrollByDirection("right")} />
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
        aria-label="مساعدة عاجلة"
        title="مساعدة عاجلة"
        onClick={() => navigate({ to: "/emergency" })}
        className="mt-3 grid h-16 w-full place-items-center rounded-[1.3rem] border border-destructive/30 bg-destructive/[0.06] text-destructive transition-transform active:scale-[0.99]"
      >
        <LifeBuoy className="h-7 w-7" aria-hidden="true" />
      </button>

      <p className="mt-5 rounded-2xl border border-border/60 bg-card/60 px-4 py-3 text-[0.72rem] leading-relaxed text-muted-foreground">
        ثبّت نظرك للاختيار · الإعدادات للتخصيص
      </p>
    </div>
  );
}