import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Check, RotateCcw, ScanFace, Sparkles, Volume2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { TrackerStage } from "@/components/eye/TrackerStage";
import { useEyeControl } from "@/components/eye/EyeControlContext";
import { CALIBRATION_POINTS, useCalibration } from "@/components/eye/useCalibration";
import { useHeadTracker } from "@/components/eye/useHeadTracker";
import FadeIn from "@/components/motion/FadeIn";
import FloatingImage from "@/components/motion/FloatingImage";
import { IMAGES } from "@/components/site/images";
import { CalibrationTarget } from "@/components/calibration/CalibrationTarget";
import { CalibrationProgress } from "@/components/calibration/CalibrationProgress";
import { useProfile } from "@/lib/useProfile";
import { saveCalibration } from "@/lib/eyeCalibration";
import { primeVoices, say, stopSpeaking } from "@/lib/speak";
import { stepChime, successChime } from "@/lib/sound";
import { SPEECH_PROMPTS } from "@/lib/speech-clip-texts";

export const Route = createFileRoute("/_authed/calibration")({
  head: () => ({ meta: [{ title: "EyeMove — معايرة الرأس" }] }),
  component: CalibrationPage,
});

function CalibrationPage() {
  const navigate = useNavigate();
  const { disable } = useEyeControl();
  const { profile, update } = useProfile();
  const [step, setStep] = useState("intro");
  const [result, setResult] = useState(null);
  const [saveError, setSaveError] = useState("");

  const calibration = useCalibration({ enabled: step === "run" });
  const tracker = useHeadTracker({
    enabled: step === "run",
    gain: profile?.sensitivity ?? 1,
    smoothing: profile?.head_smoothing ?? 0.7,
    deviceId: profile?.camera_device_id ?? "",
    onSample: calibration.onSample,
  });
  const rate = profile?.voice_rate ?? 0.9;
  const volume = profile?.voice_volume ?? 1;
  const voiceGender = profile?.voice_gender ?? "auto";
  const spoken = useRef({ index: -1, complete: false });

  useEffect(() => {
    disable();
    primeVoices();
    return () => stopSpeaking();
  }, [disable]);

  useEffect(() => {
    if (step !== "run" || calibration.complete) return;
    const point = CALIBRATION_POINTS[calibration.index];
    if (!point || spoken.current.index === calibration.index) return;
    spoken.current = { index: calibration.index, complete: false };
    if (calibration.index > 1) stepChime();
    const prompt = calibration.index === 0
      ? SPEECH_PROMPTS.calibrationReturn
      : SPEECH_PROMPTS.calibrationDirections[calibration.index - 1];
    say(prompt, { rate, volume, voiceGender });
  }, [step, calibration.index, calibration.complete, rate, volume, voiceGender]);

  useEffect(() => {
    if (step !== "run" || !calibration.complete || spoken.current.complete) return;
    spoken.current.complete = true;
    successChime();
    say(SPEECH_PROMPTS.calibrationComplete, { rate, volume, voiceGender });
  }, [step, calibration.complete, rate, volume, voiceGender]);

  const point = CALIBRATION_POINTS[calibration.index];

  const restart = () => {
    stopSpeaking();
    spoken.current = { index: -1, complete: false };
    setSaveError("");
    setResult(null);
    calibration.reset();
    tracker.resetStats();
    tracker.recenter();
  };

  const finish = async () => {
    if (!calibration.complete) return;
    let saved;
    try {
      saved = saveCalibration({ points: calibration.points, percent: calibration.percent });
    } catch (error) {
      setSaveError(error.message || "تعذّر حفظ نقاط المعايرة على هذا الجهاز.");
      return;
    }

    setResult({ ...saved, frames: calibration.frames });
    setStep("done");
    try {
      await update({
        calibrated: true,
        calibration_note: `نجاح ${saved.percent}% — مدى أفقي ${(saved.rangeX * 100).toFixed(0)} ورأسي ${(saved.rangeY * 100).toFixed(0)}`,
      });
    } catch {
      setSaveError("حُفظت المعايرة على هذا الجهاز، لكن تعذّر تحديث ملاحظة الحساب.");
    }
  };

  return (
    <div>
      <PageHeader
        title="معايرة حركة الرأس"
        subtitle="نقيس نقاط وجهك الحقيقية من الكاميرا، ثم نربط حركة رأسك بمؤشر الشاشة."
      />

      {step === "intro" && (
        <div className="space-y-4">
          <FadeIn>
            <div className="tile-surface overflow-hidden">
              <div className="relative">
                <FloatingImage src={IMAGES.face} alt="" className="h-40 w-full rounded-none border-0" />
                <span className="absolute bottom-3 start-3 inline-flex items-center gap-1.5 rounded-full bg-[#062a2a]/80 px-3 py-1 text-[0.7rem] font-medium text-[#bff3e8]">
                  <ScanFace className="h-3.5 w-3.5" aria-hidden="true" />
                  تتبع وجه داخل الجهاز
                </span>
              </div>
              <div className="p-5">
                <h2 className="text-[1.05rem] font-semibold">قبل أن نبدأ</h2>
                <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-muted-foreground">
                  <li>• اجلس براحة في مكان جيد الإضاءة، وأبقِ وجهك كاملًا داخل الكاميرا.</li>
                  <li>• سنسجل المنتصف ثم اليمين واليسار والأعلى والأسفل؛ حرّك رأسك بقدر مريح وثبته عند كل هدف.</li>
                  <li>• لا تُحسب أي نقطة حتى يكتشف النظام حركة الوجه ثم ثباتها فعلًا.</li>
                  <li>• تُعالج نقاط الوجه على جهازك، ولا تُرسل صورة الكاميرا إلى الخادم.</li>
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
            <p className="text-center text-xs text-muted-foreground">إعادة المعايرة تستبدل قياسات هذا الجهاز بالنقاط الخمس الجديدة.</p>
          )}
        </div>
      )}

      {step === "run" && (
        <div className="space-y-4">
          <TrackerStage
            videoRef={tracker.videoRef}
            pointRef={null}
            active={tracker.cameraReady}
            fit="contain"
            className="aspect-[4/3] w-full"
          >
            {tracker.status === "live" && tracker.faceDetected && (
              <CalibrationTarget
                point={point}
                progress={calibration.progress[calibration.index]}
                done={calibration.complete}
              />
            )}
            <span className="absolute inset-x-3 top-3 flex items-center justify-between rounded-full bg-[#062a2a]/80 px-3 py-1.5 text-[0.7rem] font-medium text-[#bff3e8]">
              <span>
                {tracker.status === "starting"
                  ? tracker.startupStage === "model"
                    ? "الكاميرا تعمل — جارٍ تحميل نموذج الوجه..."
                    : "جارٍ تشغيل الكاميرا — اسمح باستخدامها..."
                  : tracker.status === "error"
                    ? "تعذّر التشغيل — راجع رسالة الخطأ"
                  : tracker.faceDetected
                    ? `اكتُشف الوجه — ${tracker.landmarksCount} نقطة`
                    : "النموذج جاهز — نبحث عن الوجه"}
              </span>
              {calibration.frames > 0 && <span>{calibration.percent}%</span>}
            </span>
          </TrackerStage>

          <div className="rounded-2xl border border-border/70 bg-card px-4 py-4 text-center">
            <p className="text-[0.78rem] font-medium text-muted-foreground">
              {calibration.complete
                ? "اكتملت النقاط الخمس"
                : `النقطة ${calibration.index + 1} من ${CALIBRATION_POINTS.length}`}
            </p>
            <p className="mt-1 text-[1.15rem] font-semibold">
              {calibration.complete
                ? "تم قياس الاتجاهات الحقيقية"
                : calibration.index === 0
                  ? "اجلس بوضع مريح وثبّت رأسك في المنتصف"
                  : `حرّك رأسك ${point?.label} ثم اثبته`}
            </p>
            <p className="mt-1.5 text-[0.8rem] leading-relaxed text-muted-foreground">
              {tracker.status === "starting"
                ? tracker.startupStage === "model"
                  ? "نحمّل نموذج الوجه بالكامل قبل تسجيل أي نقطة."
                  : "اسمح باستخدام الكاميرا؛ ستبدأ المعايرة بعد جاهزية النموذج."
                : tracker.status === "error"
                  ? "أصلح السبب الموضح ثم اختر إعادة المحاولة."
                  : !tracker.faceDetected
                    ? "لم يرصد النموذج وجهًا واضحًا بعد."
                    : calibration.message || (calibration.phase === "center"
                      ? "ننتظر ثبات الوجه لاختيار نقطة المنتصف."
                      : calibration.phase === "settle"
                        ? "رصدنا الحركة المطلوبة. ابقَ ثابتًا لحظة حتى نحفظ القياس."
                        : "حرّك رأسك ببطء حتى يتقدم المؤشر، ثم اثبته؛ لا تنتقل النقطة قبل نجاح القياس.")}
            </p>
          </div>

          {tracker.status === "live" && (tracker.faceDetected || calibration.frames > 0) && (
            <CalibrationProgress
              percent={calibration.percent}
              progress={calibration.progress}
              index={calibration.index}
              frames={calibration.frames}
              phase={calibration.phase}
              message={calibration.message}
            />
          )}

          {tracker.error && (
            <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {tracker.error}
            </p>
          )}
          {tracker.status === "live" && !tracker.faceDetected && (
            <p role="status" className="rounded-2xl bg-secondary/70 px-4 py-3 text-[0.8rem] leading-relaxed text-secondary-foreground">
              لم يكتشف النموذج نقاط الوجه. حسّن الإضاءة الأمامية، واجعل وجهك كاملًا داخل الإطار وعلى مسافة مناسبة، وتأكد من ظهور العينين والأنف دون حجب.
            </p>
          )}
          {tracker.status === "error" && (
            <button
              type="button"
              onClick={tracker.retry}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[1.3rem] border border-border bg-card px-5 py-3.5 text-sm font-semibold text-foreground"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              إعادة محاولة الكاميرا والنموذج
            </button>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={restart}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[1.3rem] border border-border bg-card px-5 py-3.5 text-sm font-semibold text-foreground"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              إعادة المعايرة
            </button>
            <button
              type="button"
              onClick={finish}
              disabled={!calibration.complete}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[1.3rem] bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground disabled:bg-muted disabled:text-muted-foreground"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              حفظ المعايرة
            </button>
          </div>
          {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
        </div>
      )}

      {step === "done" && (
        <div className="space-y-4">
          <div className="rounded-[1.5rem] bg-[#0c2b2b] p-5 text-[#eafaf7]">
            <div className="flex items-center gap-4">
              <FloatingImage src={IMAGES.smile} alt="" className="h-24 w-24 shrink-0 rounded-2xl border-white/20" />
              <div>
                <h2 className="text-xl font-semibold">حُفظت معايرة الرأس</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#a9cfc9]">
                  سُجلت نقاط المنتصف والاتجاهات الأربعة من {result?.frames} إطارًا حقيقيًا. يمكن إعادة المعايرة إذا تغيّر موضع الكاميرا أو الجلوس.
                </p>
              </div>
            </div>
          </div>
          {saveError && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{saveError}</p>}
          <button
            type="button"
            onClick={() => say(SPEECH_PROMPTS.calibrationComplete, { rate, volume, voiceGender })}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-[1.3rem] border border-border bg-card px-5 py-3.5 text-sm font-semibold"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            استمع للنتيجة
          </button>
          <Link
            to="/control"
            search={{ start: 1 }}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-[1.3rem] bg-primary px-5 py-4 text-[1rem] font-semibold text-primary-foreground"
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
            className="min-h-12 w-full rounded-[1.3rem] border border-border bg-card px-5 py-3.5 text-sm font-medium"
          >
            إعادة المعايرة
          </button>
          <button
            type="button"
            onClick={() => navigate({ to: "/app" })}
            className="min-h-12 w-full rounded-[1.3rem] border border-border bg-card px-5 py-3.5 text-sm font-medium"
          >
            رجوع للرئيسية
          </button>
        </div>
      )}
    </div>
  );
}
