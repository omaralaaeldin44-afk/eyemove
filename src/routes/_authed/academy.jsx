import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Crosshair, Focus, Image as ImageIcon, Move, Sparkles, Timer, Trophy } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { useEyeControl } from "@/components/eye/EyeControlContext";
import { useLearningProgress } from "@/lib/useLearningProgress";
import { useProfile } from "@/lib/useProfile";
import { say } from "@/lib/speak";

export const Route = createFileRoute("/_authed/academy")({
  head: () => ({ meta: [{ title: "EyeMove — أكاديمية التدريب" }] }),
  component: AcademyPage,
});

const LEVELS = {
  easy: { label: "سهل", threshold: 0.66, holdMs: 550 },
  medium: { label: "متوسط", threshold: 0.74, holdMs: 700 },
  advanced: { label: "متقدم", threshold: 0.82, holdMs: 900 },
};

const EXERCISES = [
  { id: "horizontal", title: "يمينًا ويسارًا", hint: "حرّك المؤشر بين جهتي الشاشة", icon: Move, kind: "direction", directions: ["right", "left"] },
  { id: "vertical", title: "أعلى وأسفل", hint: "تدرّب على التحكم الرأسي", icon: Move, kind: "direction", directions: ["up", "down"] },
  { id: "targets", title: "الوصول إلى الأهداف", hint: "وجّه المؤشر إلى أربع نقاط", icon: Crosshair, kind: "targets" },
  { id: "images", title: "اختيار الصور", hint: "اختر الصورة المطابقة للسؤال", icon: ImageIcon, kind: "quiz" },
  { id: "fixation", title: "تثبيت الرأس", hint: "اثبت على الهدف حتى يُختار", icon: Focus, kind: "fixation" },
  { id: "sequence", title: "الانتقال بين الأزرار", hint: "اختر العناصر بالترتيب المطلوب", icon: ArrowLeft, kind: "sequence" },
  { id: "speed", title: "سرعة الاستجابة", hint: "استجب عندما يظهر الهدف", icon: Timer, kind: "speed" },
];

const TARGETS = [
  { x: 0.12, y: 0.18, label: "أعلى اليسار" },
  { x: 0.88, y: 0.18, label: "أعلى اليمين" },
  { x: 0.12, y: 0.82, label: "أسفل اليسار" },
  { x: 0.88, y: 0.82, label: "أسفل اليمين" },
];

const PICTURE_QUESTIONS = [
  { prompt: "أين التفاحة؟", answer: "🍎", options: ["🍎", "🍌", "🥛", "🍞"] },
  { prompt: "أين القطة؟", answer: "🐱", options: ["🐶", "🐱", "🐰", "🐦"] },
  { prompt: "أين كوب الماء؟", answer: "🥛", options: ["🍎", "🥛", "🍞", "🍌"] },
];

const SEQUENCE = [
  { id: "blue", label: "الأزرق", color: "bg-sky-500" },
  { id: "green", label: "الأخضر", color: "bg-emerald-500" },
  { id: "amber", label: "الأصفر", color: "bg-amber-400" },
  { id: "rose", label: "الأحمر", color: "bg-rose-500" },
];

function AcademyPage() {
  const eye = useEyeControl();
  const { profile } = useProfile();
  const { progress, isLoading, recordSession } = useLearningProgress();
  const [exerciseId, setExerciseId] = useState("");
  const [levelId, setLevelId] = useState("easy");
  const [phase, setPhase] = useState("idle");
  const [stepIndex, setStepIndex] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [message, setMessage] = useState("");
  const [responseMs, setResponseMs] = useState(0);
  const [pointer, setPointer] = useState({ x: 0.5, y: 0.5 });
  const [holdProgress, setHoldProgress] = useState(0);
  const [recordError, setRecordError] = useState("");
  const speedStart = useRef(0);
  const completeRef = useRef(() => {});

  const exercise = EXERCISES.find((item) => item.id === exerciseId);
  const level = LEVELS[levelId];
  const currentQuestion = PICTURE_QUESTIONS[questionIndex % PICTURE_QUESTIONS.length];
  const movementTargets = useMemo(() => exercise?.kind === "direction"
    ? exercise.directions.map((direction) => ({ direction }))
    : exercise?.kind === "targets"
      ? TARGETS.map((target) => ({ target }))
      : [], [exercise]);
  const currentMovement = movementTargets[stepIndex];

  const completeExercise = useCallback((score = 100) => {
    setPhase("complete");
    setHoldProgress(1);
    setMessage(`اكتمل التدريب — نتيجتك ${score}%`);
    recordSession({ kind: "training", activity: exerciseId, score }).catch(() => {
      setRecordError("اكتمل التدريب، لكن تعذّر حفظ النتيجة. تحقّق من الاتصال ثم أعد المحاولة.");
    });
  }, [exerciseId, recordSession]);
  completeRef.current = completeExercise;

  const startExercise = (id) => {
    const selected = EXERCISES.find((item) => item.id === id);
    setExerciseId(id);
    setStepIndex(0);
    setQuestionIndex(0);
    setMistakes(0);
    setHoldProgress(0);
    setRecordError("");
    setMessage("");
    if (selected?.kind === "direction" || selected?.kind === "targets") {
      if (!eye.trackingReady) {
        setPhase("blocked");
        setMessage("شغّل التحكم بالرأس وأكمل المعايرة قبل هذا التدريب.");
        return;
      }
      setPhase("running");
      void say(selected.kind === "targets" ? "وجّه رأسك إلى الهدف الظاهر" : `حرّك رأسك ${selected.directions[0] === "right" ? "يمينًا" : "أعلى"}`);
      return;
    }
    if (selected?.kind === "speed") {
      setPhase("waiting");
      return;
    }
    setPhase("running");
    if (selected?.kind === "quiz") void say(PICTURE_QUESTIONS[0].prompt, {
      rate: profile?.voice_rate ?? 0.9,
      volume: profile?.voice_volume ?? 1,
      voiceGender: profile?.voice_gender ?? "auto",
    });
  };

  useEffect(() => {
    if (phase !== "running" && phase !== "returning") return undefined;
    if (!movementTargets.length) return undefined;
    let raf = 0;
    let lastPointerAt = 0;
    let holdStart = 0;
    let centeredStart = 0;

    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const { x, y } = eye.pointRef.current;
      if (now - lastPointerAt >= 100) {
        lastPointerAt = now;
        setPointer({ x, y });
      }
      if (!eye.trackingReady || !currentMovement) {
        holdStart = 0;
        centeredStart = 0;
        setHoldProgress(0);
        return;
      }

      if (phase === "returning") {
        const centered = Math.abs(x - 0.5) <= 0.16 && Math.abs(y - 0.5) <= 0.16;
        centeredStart = centered ? centeredStart || now : 0;
        if (centeredStart && now - centeredStart >= 450) {
          if (stepIndex + 1 >= movementTargets.length) {
            completeRef.current(100);
          } else {
            setStepIndex((current) => current + 1);
            setPhase("running");
            setMessage("أحسنت. ارجع إلى نقطة الوسط ثم اتبع الهدف التالي.");
          }
          centeredStart = 0;
        }
        return;
      }

      const threshold = level.threshold;
      const reachedDirection = currentMovement.direction === "right" ? x >= threshold
        : currentMovement.direction === "left" ? x <= 1 - threshold
          : currentMovement.direction === "up" ? y <= 1 - threshold
            : currentMovement.direction === "down" ? y >= threshold
              : false;
      const reachedTarget = currentMovement.target
        && Math.hypot(x - currentMovement.target.x, y - currentMovement.target.y) <= 0.14;
      const reached = reachedDirection || reachedTarget;
      holdStart = reached ? holdStart || now : 0;
      setHoldProgress(holdStart ? Math.min(1, (now - holdStart) / level.holdMs) : 0);
      if (holdStart && now - holdStart >= level.holdMs) {
        setPhase("returning");
        setMessage("وصلت إلى الهدف. ارجع بالمؤشر إلى الوسط قبل الخطوة التالية.");
        holdStart = 0;
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [currentMovement, eye.pointRef, eye.trackingReady, level.holdMs, level.threshold, movementTargets.length, phase, stepIndex]);

  useEffect(() => {
    if (phase !== "waiting") return undefined;
    const timeout = window.setTimeout(() => {
      speedStart.current = performance.now();
      setPhase("ready");
      setMessage("اختر الهدف الآن.");
    }, 1600 + Math.random() * 1100);
    return () => window.clearTimeout(timeout);
  }, [phase, exerciseId]);

  const answerQuestion = (value) => {
    if (exercise?.kind === "quiz") {
      if (value !== currentQuestion.answer) {
        setMistakes((count) => count + 1);
        setMessage("ليس هذا الاختيار. خذ وقتك وحاول مرة أخرى.");
        return;
      }
      setMessage("إجابة صحيحة. اختر «متابعة» عندما تكون مستعدًا.");
      setPhase("answered");
      return;
    }
    if (exercise?.kind === "sequence") {
      const expected = SEQUENCE[stepIndex];
      if (value !== expected?.id) {
        setMistakes((count) => count + 1);
        setMessage("ليس هذا اللون في الترتيب الحالي. حاول مرة أخرى.");
        return;
      }
      setMessage("صحيح. اختر «متابعة» للعنصر التالي.");
      setPhase("answered");
      return;
    }
    if (exercise?.kind === "fixation") {
      completeExercise(100);
      return;
    }
    if (exercise?.kind === "speed" && phase === "ready") {
      const elapsed = Math.round(performance.now() - speedStart.current);
      setResponseMs(elapsed);
      completeExercise(Math.max(60, Math.min(100, 100 - Math.max(0, elapsed - 700) / 45)));
    }
  };

  const continueExercise = () => {
    if (exercise?.kind === "quiz") {
      if (questionIndex + 1 >= PICTURE_QUESTIONS.length) {
        completeExercise(Math.round((PICTURE_QUESTIONS.length / (PICTURE_QUESTIONS.length + mistakes)) * 100));
        return;
      }
      setQuestionIndex((current) => current + 1);
    } else if (exercise?.kind === "sequence") {
      if (stepIndex + 1 >= SEQUENCE.length) {
        completeExercise(Math.round((SEQUENCE.length / (SEQUENCE.length + mistakes)) * 100));
        return;
      }
      setStepIndex((current) => current + 1);
    }
    setPhase("running");
    setMessage("");
  };

  const beginAgain = () => {
    setExerciseId("");
    setPhase("idle");
    setMessage("");
    setRecordError("");
  };

  return (
    <div className="space-y-5">
      <PageHeader title="أكاديمية التدريب" subtitle="تمارين قصيرة تساعدك على التحكم بالمؤشر والتدرّب على الاختيار بحركة الرأس." />

      <section className="grid grid-cols-3 gap-2">
        <SummaryCard icon={Trophy} label="النجوم" value={progress?.stars ?? 0} />
        <SummaryCard icon={Check} label="التدريبات" value={progress?.training_sessions ?? 0} />
        <SummaryCard icon={Sparkles} label="أفضل نتيجة" value={`${progress?.best_score ?? 0}%`} />
      </section>

      <section className="tile-surface space-y-3 p-4">
        <h2 className="font-semibold">اختر مستوى الراحة</h2>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(LEVELS).map(([id, value]) => (
            <button
              key={id}
              type="button"
              aria-pressed={levelId === id}
              onClick={() => setLevelId(id)}
              className={`min-h-12 rounded-xl border px-2 text-sm font-semibold ${levelId === id ? "border-primary bg-primary/10 text-primary" : "border-border bg-card"}`}
            >
              {value.label}
            </button>
          ))}
        </div>
      </section>

      {phase === "idle" && (
        <section className="space-y-3">
          <h2 className="font-semibold">تمارين الأكاديمية</h2>
          {EXERCISES.map(({ id, title, hint, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => startExercise(id)}
              className="tile-surface flex min-h-16 w-full items-center gap-3 p-4 text-start transition-transform active:scale-[0.99]"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{title}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>
              </span>
              <ArrowLeft className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </button>
          ))}
        </section>
      )}

      {exercise && phase !== "idle" && (
        <section className="tile-surface space-y-4 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{exercise.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">المستوى: {level.label}</p>
            </div>
            <Button variant="outline" onClick={beginAgain}>إنهاء</Button>
          </div>

          {(exercise.kind === "direction" || exercise.kind === "targets") && (
            <>
              {phase === "blocked" && (
                <Link to="/calibration" className="block rounded-xl bg-primary px-4 py-3 text-center text-sm font-semibold text-primary-foreground">
                  ابدأ معايرة الرأس
                </Link>
              )}
              <div className="relative min-h-64 overflow-hidden rounded-2xl border border-border bg-secondary/50">
                <div className="absolute inset-0 grid place-items-center text-xs text-muted-foreground">نقطة الوسط</div>
                {currentMovement?.target && (
                  <div
                    className="absolute grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-primary bg-primary/15 text-primary"
                    style={{ left: `${currentMovement.target.x * 100}%`, top: `${currentMovement.target.y * 100}%` }}
                    aria-label={`الهدف: ${currentMovement.target.label}`}
                  >
                    <Crosshair className="h-7 w-7" aria-hidden="true" />
                  </div>
                )}
                {currentMovement?.direction && <DirectionTarget direction={currentMovement.direction} />}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-[#0c8278] bg-primary shadow-[0_0_20px_rgba(13,148,136,0.55)]"
                  style={{ left: `${pointer.x * 100}%`, top: `${pointer.y * 100}%`, opacity: eye.trackingReady ? 1 : 0 }}
                />
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-secondary">
                <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${holdProgress * 100}%` }} />
              </div>
              <p className="text-center text-sm font-medium">
                {!eye.trackingReady
                  ? "شغّل التحكم بالرأس واسمح للكاميرا باكتشاف وجهك."
                  : phase === "returning"
                    ? "ارجع إلى نقطة الوسط وثبّت رأسك."
                    : currentMovement?.target
                      ? `وجّه المؤشر إلى ${currentMovement.target.label} وثبته.`
                      : `حرّك رأسك ${directionLabel(currentMovement?.direction)} وثبته.`}
              </p>
            </>
          )}

          {exercise.kind === "quiz" && (
            <div className="space-y-3">
              <p className="text-center text-lg font-semibold">{currentQuestion.prompt}</p>
              <div className="grid grid-cols-2 gap-3">
                {currentQuestion.options.map((option) => (
                  <button
                    key={option}
                    type="button"
                    disabled={phase === "answered"}
                    onClick={() => answerQuestion(option)}
                    className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-card text-4xl disabled:opacity-70"
                    aria-label={`اختيار ${option}`}
                  >
                    <span aria-hidden="true">{option}</span>
                    <span className="text-sm font-semibold">{option}</span>
                  </button>
                ))}
              </div>
              <p className="text-center text-xs text-muted-foreground">السؤال {Math.min(questionIndex + 1, PICTURE_QUESTIONS.length)} من {PICTURE_QUESTIONS.length}</p>
            </div>
          )}

          {exercise.kind === "fixation" && (
            <div className="grid min-h-52 place-items-center rounded-2xl bg-primary/5 p-4">
              <button
                type="button"
                onClick={() => answerQuestion("target")}
                className="grid h-36 w-36 place-items-center rounded-full border-4 border-primary bg-primary/10 text-primary transition-transform hover:scale-105"
              >
                <Focus className="h-16 w-16" aria-hidden="true" />
                <span className="text-sm font-semibold">ثبّت هنا</span>
              </button>
            </div>
          )}

          {exercise.kind === "sequence" && (
            <div className="space-y-3">
              <p className="text-center text-sm font-semibold">اختر اللون رقم {stepIndex + 1}: {SEQUENCE[stepIndex]?.label}</p>
              <div className="grid grid-cols-2 gap-3">
                {SEQUENCE.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={phase === "answered"}
                    onClick={() => answerQuestion(item.id)}
                    className="flex min-h-20 items-center gap-3 rounded-2xl border border-border bg-card p-3 disabled:opacity-60"
                  >
                    <span className={`h-10 w-10 rounded-full ${item.color}`} aria-hidden="true" />
                    <span className="font-semibold">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {exercise.kind === "speed" && (
            <div className="grid min-h-56 place-items-center rounded-2xl bg-secondary/50 p-4">
              {phase === "waiting" && <p className="text-center text-lg font-semibold">استعد... انتظر ظهور الهدف</p>}
              {phase === "ready" && (
                <button
                  type="button"
                  onClick={() => answerQuestion("star")}
                  className="grid h-36 w-36 place-items-center rounded-full bg-amber-300 text-6xl shadow-lg"
                  aria-label="اختر النجمة"
                >
                  ⭐
                </button>
              )}
              {phase === "complete" && responseMs > 0 && <p className="text-center text-lg font-semibold">زمن الاستجابة {responseMs} ملي ثانية</p>}
            </div>
          )}

          {message && <p role="status" aria-live="polite" className="rounded-xl bg-secondary/70 p-3 text-center text-sm">{message}</p>}
          {phase === "answered" && (
            <Button className="min-h-12 w-full" onClick={continueExercise}>متابعة عندما تكون مستعدًا</Button>
          )}
          {phase === "complete" && (
            <Button className="min-h-12 w-full" onClick={beginAgain}>اختر تدريبًا آخر</Button>
          )}
          {recordError && <p role="alert" className="text-sm text-destructive">{recordError}</p>}
        </section>
      )}

      {!isLoading && progress && (
        <section className="rounded-2xl border border-border/70 bg-card p-4">
          <h2 className="flex items-center gap-2 font-semibold"><Trophy className="h-5 w-5 text-amber-500" aria-hidden="true" /> تقدمك ومكافآتك</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            أكملت {progress.training_sessions ?? 0} تدريبًا وحققت {progress.stars ?? 0} نجمة. الشارات: {(progress.badges ?? []).length}.
          </p>
        </section>
      )}

      <Link to="/tracking-test" className="block rounded-xl border border-border p-4 text-center text-sm font-semibold">
        افتح شاشة اختبار حركة الرأس الحقيقية
      </Link>
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value }) {
  return (
    <div className="tile-surface p-3 text-center">
      <Icon className="mx-auto h-5 w-5 text-primary" aria-hidden="true" />
      <p className="mt-1 text-lg font-bold">{value}</p>
      <p className="text-[0.68rem] text-muted-foreground">{label}</p>
    </div>
  );
}

function DirectionTarget({ direction }) {
  const Icon = ({ right: ArrowRight, left: ArrowLeft, up: ArrowUp, down: ArrowDown })[direction];
  const position = direction === "right" ? { left: "88%", top: "50%" }
    : direction === "left" ? { left: "12%", top: "50%" }
      : direction === "up" ? { left: "50%", top: "12%" }
        : { left: "50%", top: "88%" };
  return (
    <div className="absolute grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-primary bg-primary/15 text-primary" style={position}>
      <Icon className="h-7 w-7" aria-hidden="true" />
    </div>
  );
}

function directionLabel(direction) {
  return ({ right: "إلى اليمين", left: "إلى اليسار", up: "إلى الأعلى", down: "إلى الأسفل" })[direction] ?? "إلى الهدف";
}
