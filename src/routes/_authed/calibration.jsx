import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Check, RotateCcw, ScanFace, Sparkles, Volume2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { TrackerStage } from "@/components/eye/TrackerStage";
import { useEyeControl } from "@/components/eye/EyeControlContext";
import { useHeadTracker } from "@/components/eye/useHeadTracker";
import { DIRECTIONS, useCalibration } from "@/components/eye/useCalibration";
import FadeIn from "@/components/motion/FadeIn";
import FloatingImage from "@/components/motion/FloatingImage";
import { IMAGES } from "@/components/site/images";
import { CalibrationTarget } from "@/components/calibration/CalibrationTarget";
import { CalibrationProgress } from "@/components/calibration/CalibrationProgress";
import { useProfile } from "@/lib/useProfile";
import { saveCalibration } from "@/lib/eyeCalibration";
import { primeVoices, say, stopSpeaking } from "@/lib/speak";
import { stepChime, successChime } from "@/lib/sound";

export const Route = createFileRoute("/_authed/calibration")({
  head: () => ({ meta: [{ title: "EyeMove — المعايرة" }] }),
  component: CalibrationPage,
});

function CalibrationPage() {
  const navigate = useNavigate();
  const { disable } = useEyeControl();
  const { profile, update } = useProfile();
  const [step, setStep] = useState("intro");
  const [result, setResult] = useState(null);

  const calibration = useCalibration({ enabled: step === "run" });
  const tracker = useHeadTracker({ enabled: step === "run", gain: 1, onSample: calibration.onSample });
  const rate = profile?.voice_rate ?? 0.9;
  const volume = profile?.voice_volume ?? 1;
  const voiceGender = profile?.voice_gender ?? "auto";
  const spoken = useRef({ index: -1, complete: false });

  useEffect(() => {
    disable();
    primeVoices();
    return () => stopSpeaking();
  }, [disable]);

  // تعليمة صوتية عند بدء كل اتجاه.
  useEffect(() => {
    if (step !== "run" || calibration.complete) return;
    const dir = DIRECTIONS[calibration.index];
    if (!dir || spoken.current.index === calibration.index) return;
    spoken.current.index = calibration.index;
    if (calibration.index > 0) stepChime();
    say(`حرّك رأسك ${dir.label} ببطء`, { rate, volume, voiceGender });
  }, [step, calibration.index, calibration.complete, rate, volume, voiceGender]);

  // نغمة نجاح ونطق النتيجة عند إتمام كل الاتجاهات.
  useEffect(() => {
    if (step !== "run" || !calibration.complete || spoken.current.complete) return;
    spoken.current.complete = true;
    successChime();
    say(`تم قياس كل الاتجاهات. نسبة النجاح ${calibration.percent} بالمئة. اضغط إنهاء المعايرة.`, { rate, volume, voiceGender });
  }, [step, calibration.complete, calibration.percent, rate, volume, voiceGender]);

  const direction = DIRECTIONS[calibration.index];

  const restart = () => {
    stopSpeaking();
    spoken.current = { index: -1, complete: false };
    calibration.reset();
    tracker.resetStats();
  };

  const finish = () => {
    if (!calibration.complete) return;
    const rangeX = Math.max(0.1, calibration.rangeX || 0.3);
    const rangeY = Math.max(0.08, calibration.rangeY || 0.26);
    saveCalibration({ rangeX, rangeY, percent: calibration.percent });
    update({
      calibrated: true,
      calibration_note: `نجاح ${calibration.percent}% — مدى أفقي ${(rangeX * 100).toFixed(0)} ورأسي ${(rangeY * 100).toFixed(0)}`,
    });
    setResult({ rangeX, rangeY, percent: calibration.percent, frames: calibration.frames });
    setStep("done");
    say(`تمّت المعايرة بنجاح. نسبة النجاح ${calibration.percent} بالمئة`, { rate, volume, voiceGender });
  };

  return (
    <div>
      <PageHeader
        title="المعايرة"
        subtitle="نقيس حركة رأسك الحقيقية عبر الكاميرا، ثم يضبط التطبيق حساسية المؤشر وسرعته تلقائيًا حسب قدرتك."
      />

      {step === "intro" && (
        <div className="space-y-4">
          <FadeIn>
            <div className="tile-surface overflow-hidden">
              <div className="relative">
                <FloatingImage src={IMAGES.face} alt="" className="h-40 w-full rounded-none border-0" />
                <span className="absolute bottom-3 start-3 inline-flex items-center gap-1.5 rounded-full bg-[#062a2a]/80 px-3 py-1 text-[0.7rem] font-medium text-[#bff3e8]">
                  <ScanFace className="h-3.5 w-3.5" aria-hidden="true" />
                  الكاميرا الأمامية فقط
                </span>
              </div>
              <div className="p-5">
                <h2 className="text-[1.05rem] font-semibold">قبل أن نبدأ</h2>
                <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-muted-foreground">
                  <li>• اجلس على مسافة ذراع من الهاتف في مكان جيد الإضاءة.</li>
                  <li>• تأكد أن وجهك يظهر كاملًا داخل إطار الكاميرا.</li>
                  <li>• سنطلب منك تحريك رأسك يمينًا ويسارًا ثم أعلى وأسفل.</li>
                  <li>• كل خطوة تظهر مكتوبة، ويصلك تنبيه صوتي ونطق للنتيجة عند إتمامها.</li>
                </ul>
              </div>
            </div>
          </FadeIn>
          <button
            type="button"
            onClick={() => setStep("run")}
            className="w-full rounded-[1.3rem] bg-primary px-5 py-4 text-[1rem] font-semibold text-primary-foreground transition-transform active:scale-[0.99]"
          >
            ابدأ المعايرة
          </button>
          {profile?.calibrated && (
            <p className="text-center text-xs text-muted-foreground">أنت مُعاير بالفعل — إعادة المعايرة تستغرق أقل من دقيقة.</p>
          )}
        </div>
      )}

      {step === "run" && (
        <div className="space-y-4">
          <TrackerStage
            videoRef={tracker.videoRef}
            pointRef={tracker.pointRef}
            active={tracker.status === "live"}
            fit="contain"
            className="aspect-[4/3] w-full"
          >
            <CalibrationTarget
              direction={direction}
              progress={calibration.progress[calibration.index]}
              done={calibration.complete}
            />
            <span className="absolute inset-x-3 top-3 flex items-center justify-between rounded-full bg-[#062a2a]/75 px-3 py-1.5 text-[0.7rem] font-medium text-[#bff3e8]">
              <span>{tracker.status === "live" ? "الكاميرا تعمل — أبقِ وجهك داخل الإطار" : "جارٍ تشغيل الكاميرا..."}</span>
              <span>{calibration.percent}%</span>
            </span>
          </TrackerStage>

          <div className="rounded-2xl border border-border/70 bg-card px-4 py-4 text-center">
            <p className="text-[0.78rem] font-medium text-muted-foreground">
              الخطوة {Math.min(calibration.index + 1, DIRECTIONS.length)} من {DIRECTIONS.length}
            </p>
            <p className="mt-1 text-[1.15rem] font-semibold">
              {calibration.complete ? "تم قياس كل الاتجاهات بنجاح" : `حرّك رأسك ${direction?.label} ببطء`}
            </p>
            <p className="mt-1.5 text-[0.8rem] leading-relaxed text-muted-foreground">
              حرّك رأسك ببطء وبراحة حتى تكتمل دائرة الهدف، ثم عد إلى الوسط.
            </p>
          </div>

          <CalibrationProgress
            percent={calibration.percent}
            progress={calibration.progress}
            index={calibration.index}
            frames={calibration.frames}
            movingRatio={calibration.movingRatio}
          />

          {tracker.error && (
            <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {tracker.error}
            </p>
          )}
          {!tracker.error && tracker.status === "live" && calibration.frames < 30 && (
            <p className="rounded-2xl bg-secondary/70 px-4 py-3 text-[0.8rem] leading-relaxed text-secondary-foreground">
              لم نكتشف حركة بعد — تأكد من الإضاءة ومن ظهور وجهك كاملًا داخل الإطار.
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={restart}
              className="inline-flex items-center justify-center gap-2 rounded-[1.3rem] border border-border bg-card px-5 py-3.5 text-sm font-semibold text-foreground transition-transform active:scale-[0.99]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              إعادة المعايرة
            </button>
            <button
              type="button"
              onClick={finish}
              disabled={!calibration.complete}
              className="inline-flex items-center justify-center gap-2 rounded-[1.3rem] bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground transition-transform active:scale-[0.99] disabled:bg-muted disabled:text-muted-foreground"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              إنهاء المعايرة
            </button>
          </div>
          {!calibration.complete && (
            <p className="text-center text-[0.72rem] text-muted-foreground">
              زر «إنهاء المعايرة» يعمل بعد إكمال الاتجاهات الأربعة والتأكد من عمل التتبع.
            </p>
          )}
        </div>
      )}

      {step === "done" && (
        <div className="space-y-4">
          <div className="rounded-[1.5rem] bg-[#0c2b2b] p-5 text-[#eafaf7]">
            <div className="flex items-center gap-4">
              <FloatingImage src={IMAGES.smile} alt="" className="h-24 w-24 shrink-0 rounded-2xl border-white/20" />
              <div>
                <h2 className="text-xl font-semibold">تمّت المعايرة بنجاح</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#a9cfc9]">
                  نسبة نجاح المعايرة {result?.percent}% بعد تحليل {result?.frames} إطارًا من حركة رأسك. حفظنا مدى حركتك (أفقي{" "}
                  {Math.round((result?.rangeX ?? 0) * 100)}% ورأسي {Math.round((result?.rangeY ?? 0) * 100)}%) ليصل المؤشر إلى كل
                  زاوية من الشاشة بدقة.
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              say(`تم حفظ معايرة هذا الجهاز بنسبة نجاح ${result?.percent} بالمئة`, { rate, volume, voiceGender })
            }
            className="flex w-full items-center justify-center gap-2 rounded-[1.3rem] border border-border bg-card px-5 py-3.5 text-sm font-semibold"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            استمع للنتيجة
          </button>
          <Link
            to="/control"
            search={{ start: 1 }}
            className="flex w-full items-center justify-center gap-2 rounded-[1.3rem] bg-primary px-5 py-4 text-[1rem] font-semibold text-primary-foreground"
          >
            <Sparkles className="h-5 w-5" aria-hidden="true" />
            ابدأ جلسة التحكم
          </Link>
          <button
            type="button"
            onClick={() => {
              restart();
              setStep("run");
            }}
            className="w-full rounded-[1.3rem] border border-border bg-card px-5 py-3.5 text-sm font-medium"
          >
            إعادة المعايرة
          </button>
          <button
            type="button"
            onClick={() => navigate({ to: "/app" })}
            className="w-full rounded-[1.3rem] border border-border bg-card px-5 py-3.5 text-sm font-medium"
          >
            رجوع للرئيسية
          </button>
        </div>
      )}
    </div>
  );
}