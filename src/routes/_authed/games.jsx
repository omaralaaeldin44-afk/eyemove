import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Brain, Gamepad2, Image as ImageIcon, Palette, Puzzle, Shapes, Star, Target, Timer, Trophy } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { useLearningProgress } from "@/lib/useLearningProgress";
import { createImageQuestionRound, IMAGE_QUESTION_BANK, IMAGE_QUESTION_COUNTS } from "@/lib/gameQuestionBank";

export const Route = createFileRoute("/_authed/games")({
  head: () => ({ meta: [{ title: "EyeMove — مركز الألعاب" }] }),
  component: GamesPage,
});

const MODES = [
  { id: "balloons", title: "فرقعة البالونات", hint: "اختر لون البالون المطلوب", icon: Gamepad2, kind: "quiz" },
  { id: "targets", title: "إصابة الأهداف", hint: "ركّز على الرمز المطابق", icon: Target, kind: "quiz" },
  { id: "memory", title: "الذاكرة والصور", hint: "اكشف صورتين متشابهتين", icon: Brain, kind: "memory" },
  { id: "puzzle", title: "تركيب الصور", hint: "ضع كل قطعة في مكانها", icon: Puzzle, kind: "puzzle" },
  { id: "shapes", title: "اختيار الأشكال", hint: "ميّز الشكل المطلوب", icon: Shapes, kind: "quiz" },
  { id: "animals", title: "التعرّف على الحيوانات", hint: "اختر الحيوان المذكور", icon: Brain, kind: "quiz" },
  { id: "colors", title: "لعبة الألوان", hint: "طابق اللون واسمه", icon: Palette, kind: "quiz" },
  { id: "pictures", title: "اختيار الصورة الصحيحة", hint: "ابحث عن الصورة المطابقة", icon: ImageIcon, kind: "quiz" },
  { id: "focus", title: "التركيز والانتباه", hint: "تابع الرمز المطلوب وسط الخيارات", icon: Star, kind: "quiz" },
  { id: "speed", title: "السرعة والاستجابة", hint: "اختر الهدف عند ظهوره", icon: Timer, kind: "speed" },
];

const QUESTIONS = {
  balloons: [
    { prompt: "اختر البالون الأزرق", answer: "🔵", options: ["🔴", "🔵", "🟡", "🟢"] },
    { prompt: "اختر البالون الأحمر", answer: "🔴", options: ["🟣", "🟡", "🔴", "🔵"] },
    { prompt: "اختر البالون الأخضر", answer: "🟢", options: ["🟠", "🟢", "🔵", "🔴"] },
  ],
  targets: [
    { prompt: "أصب الهدف: اختر النجمة", answer: "⭐", options: ["⭐", "🌙", "☀️", "💧"] },
    { prompt: "أصب الهدف: اختر القلب", answer: "❤️", options: ["🌸", "💧", "❤️", "⭐"] },
    { prompt: "أصب الهدف: اختر الدائرة", answer: "⚪", options: ["🔺", "⚪", "⬛", "🔷"] },
  ],
  shapes: [
    { prompt: "اختر الدائرة", answer: "⚪", options: ["⚪", "🔺", "⬛", "🔶"] },
    { prompt: "اختر المثلث", answer: "🔺", options: ["⬜", "🔷", "🔺", "⚪"] },
    { prompt: "اختر المربع", answer: "⬛", options: ["⬛", "🔺", "⚪", "🔶"] },
  ],
  animals: [
    { prompt: "أين القطة؟", answer: "🐱", options: ["🐶", "🐱", "🐰", "🐦"] },
    { prompt: "أين السمكة؟", answer: "🐟", options: ["🐢", "🐟", "🦋", "🐈"] },
    { prompt: "أين العصفور؟", answer: "🐦", options: ["🐦", "🐕", "🐠", "🐇"] },
  ],
  colors: [
    { prompt: "اختر اللون الأصفر", answer: "🟡", options: ["🟢", "🟡", "🔵", "🔴"] },
    { prompt: "اختر اللون البنفسجي", answer: "🟣", options: ["🟠", "🟣", "🟢", "🔵"] },
    { prompt: "اختر اللون البرتقالي", answer: "🟠", options: ["🔴", "🟠", "🟣", "🟡"] },
  ],
  pictures: [
    { prompt: "اختر صورة التفاحة", answer: "🍎", options: ["🍎", "🍌", "🥛", "🍞"] },
    { prompt: "اختر صورة الشمس", answer: "☀️", options: ["🌙", "☀️", "⭐", "☁️"] },
    { prompt: "اختر صورة الهاتف", answer: "📱", options: ["📺", "📱", "📷", "⌚"] },
  ],
  focus: [
    { prompt: "ركّز على الوردة واخترها", answer: "🌷", options: ["🌷", "⭐", "🍎", "🌙"] },
    { prompt: "انتبه للنجمة واخترها", answer: "⭐", options: ["🐟", "⭐", "☀️", "🍀"] },
    { prompt: "تابع القلب واختره", answer: "💚", options: ["🔷", "🌸", "💚", "🐦"] },
  ],
};

const PUZZLE_PIECES = ["🍉", "🌈", "🐠", "🌞"];
const MEMORY_VALUES = ["🍎", "🐟", "🍎", "🐟"];
const EMPTY_RESULT = { score: 0, mistakes: 0, completed: 0 };

function shuffle(values) {
  const shuffled = [...values];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
}

function GamesPage() {
  const { progress, recordSession } = useLearningProgress();
  const [modeId, setModeId] = useState("");
  const [phase, setPhase] = useState("idle");
  const [round, setRound] = useState(0);
  const [result, setResult] = useState(EMPTY_RESULT);
  const [message, setMessage] = useState("");
  const [recordError, setRecordError] = useState("");
  const [memoryCards, setMemoryCards] = useState([]);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState([]);
  const [selectedPiece, setSelectedPiece] = useState(null);
  const [placed, setPlaced] = useState([]);
  const [pieceOrder, setPieceOrder] = useState([0, 1, 2, 3]);
  const [pictureQuestions, setPictureQuestions] = useState([]);
  const [pictureDifficulty, setPictureDifficulty] = useState("easy");
  const [pictureCount, setPictureCount] = useState(10);
  const [revealedAnswer, setRevealedAnswer] = useState(null);
  const speedStart = useRef(0);

  const mode = MODES.find((item) => item.id === modeId);
  const questions = modeId === "pictures" ? pictureQuestions : QUESTIONS[modeId] ?? [];
  const question = questions[round % Math.max(questions.length, 1)];

  useEffect(() => {
    if (phase !== "waiting") return undefined;
    const timeout = window.setTimeout(() => {
      speedStart.current = performance.now();
      setPhase("ready");
      setMessage("اختر الهدف الآن.");
    }, 1700 + Math.random() * 1000);
    return () => window.clearTimeout(timeout);
  }, [phase, modeId]);

  useEffect(() => {
    if (phase !== "mismatch") return undefined;
    const timeout = window.setTimeout(() => {
      setFlipped([]);
      setPhase("running");
      setMessage("حاول العثور على الزوج التالي.");
    }, 1000);
    return () => window.clearTimeout(timeout);
  }, [phase]);

  const startGame = (id) => {
    setModeId(id);
    setRound(0);
    setResult(EMPTY_RESULT);
    setMessage("");
    setRecordError("");
    setFlipped([]);
    setMatched([]);
    setSelectedPiece(null);
    setPlaced([]);
    setPictureQuestions([]);
    setRevealedAnswer(null);
    setPieceOrder(shuffle([0, 1, 2, 3]));
    if (id === "pictures") {
      setPhase("configure");
      return;
    }
    const selected = MODES.find((item) => item.id === id);
    setMemoryCards(id === "memory"
      ? shuffle(MEMORY_VALUES).map((value, index) => ({ id: `${value}-${index}`, value }))
      : []);
    setPhase(selected?.kind === "speed" ? "waiting" : "running");
  };

  const beginPictureGame = (difficulty = pictureDifficulty) => {
    setPictureQuestions(createImageQuestionRound({ difficulty, count: pictureCount }));
    setRound(0);
    setResult(EMPTY_RESULT);
    setRevealedAnswer(null);
    setMessage("");
    setRecordError("");
    setPhase("running");
  };

  const finishGame = (completed, mistakes) => {
    const score = Math.round((completed / (completed + mistakes || 1)) * 100);
    setResult({ completed, mistakes, score });
    setPhase("complete");
    setMessage(`أحسنت! أتممت اللعبة بنتيجة ${score}٪.`);
    recordSession({ kind: "game", activity: modeId, score }).catch(() => {
      setRecordError("اكتملت اللعبة، لكن تعذّر حفظ النتيجة. تحقّق من الاتصال.");
    });
  };

  const answerQuiz = (value) => {
    if (mode?.kind === "speed") {
      if (phase !== "ready") {
        setResult((current) => ({ ...current, mistakes: current.mistakes + 1 }));
        setMessage("انتظر ظهور الهدف ثم اختره.");
        return;
      }
      const elapsed = Math.round(performance.now() - speedStart.current);
      const score = Math.max(60, Math.min(100, 100 - Math.max(0, elapsed - 650) / 40));
      setResult({ completed: 1, mistakes: result.mistakes, score: Math.round(score) });
      setPhase("complete");
      setMessage(`زمن استجابتك ${elapsed} ملي ثانية.`);
      recordSession({ kind: "game", activity: modeId, score: Math.round(score) }).catch(() => {
        setRecordError("تعذّر حفظ نتيجة الاستجابة.");
      });
      return;
    }

    setRevealedAnswer(null);
    if (value !== question.answer) {
      setResult((current) => ({ ...current, mistakes: current.mistakes + 1 }));
      setRevealedAnswer(modeId === "pictures" ? question : null);
      setMessage(modeId === "pictures"
        ? `الإجابة الصحيحة: ${question.answerLabel} ${question.answer}. حاول مرة أخرى.`
        : "ليس هذا الاختيار. خذ وقتك وحاول مجددًا.");
      return;
    }
    setResult((current) => ({ ...current, completed: current.completed + 1 }));
    setPhase("answered");
    setMessage("إجابة صحيحة. اختر «التالي» عندما تكون مستعدًا.");
  };

  const continueQuiz = () => {
    if (round + 1 >= questions.length) {
      finishGame(result.completed, result.mistakes);
      return;
    }
    setRound((current) => current + 1);
    setRevealedAnswer(null);
    setPhase("running");
    setMessage("");
  };

  const startNextPictureLevel = () => {
    const nextDifficulty = pictureDifficulty === "easy" ? "medium" : pictureDifficulty === "medium" ? "advanced" : null;
    if (!nextDifficulty) return;
    setPictureDifficulty(nextDifficulty);
    beginPictureGame(nextDifficulty);
  };

  const chooseMemoryCard = (index) => {
    if (phase !== "running" || flipped.includes(index) || matched.includes(memoryCards[index].value)) return;
    const next = [...flipped, index];
    setFlipped(next);
    if (next.length < 2) return;
    const [first, second] = next.map((cardIndex) => memoryCards[cardIndex]);
    if (first.value === second.value) {
      const nextMatched = [...matched, first.value];
      setMatched(nextMatched);
      setResult((current) => ({ ...current, completed: current.completed + 1 }));
      setPhase("answered");
      setMessage(nextMatched.length === 2 ? "وجدت كل الأزواج. أحسنت!" : "وجدت زوجًا متطابقًا. اختر «التالي» للمتابعة.");
    } else {
      setResult((current) => ({ ...current, mistakes: current.mistakes + 1 }));
      setPhase("mismatch");
      setMessage("الصورتان مختلفتان؛ ستُخفَيان ثم حاول مرة أخرى.");
    }
  };

  const continueMemory = () => {
    if (matched.length >= 2) {
      finishGame(result.completed, result.mistakes);
      return;
    }
    setFlipped([]);
    setPhase("running");
    setMessage("");
  };

  const choosePiece = (pieceIndex, slotIndex) => {
    if (phase !== "running") return;
    if (selectedPiece === null) {
      setSelectedPiece(pieceIndex);
      setMessage("اختر الآن مكان القطعة.");
      return;
    }
    if (slotIndex !== selectedPiece) {
      setResult((current) => ({ ...current, mistakes: current.mistakes + 1 }));
      setMessage("هذا ليس مكان القطعة المحددة. حاول مرة أخرى.");
      return;
    }
    const nextPlaced = [...placed, selectedPiece];
    setPlaced(nextPlaced);
    setSelectedPiece(null);
    setResult((current) => ({ ...current, completed: current.completed + 1 }));
    setPhase("answered");
    setMessage(nextPlaced.length === PUZZLE_PIECES.length ? "اكتملت الصورة!" : "مكان صحيح. اختر «التالي» للقطعة التالية.");
  };

  const selectPiece = (pieceIndex) => {
    if (phase !== "running" || placed.includes(pieceIndex)) return;
    setSelectedPiece(pieceIndex);
    setMessage("اختر مكان القطعة المحددة.");
  };

  const continuePuzzle = () => {
    if (placed.length >= PUZZLE_PIECES.length) {
      finishGame(result.completed, result.mistakes);
      return;
    }
    setPhase("running");
    setMessage("اختر قطعة ثم مكانها.");
  };

  const reset = () => {
    setModeId("");
    setPhase("idle");
    setMessage("");
    setRecordError("");
  };

  return (
    <div className="space-y-5">
      <PageHeader title="مركز الألعاب" subtitle="ألعاب الاختيار والتركيز والذاكرة — كل الأزرار تعمل باللمس أو بتثبيت المؤشر عليها." />

      <section className="grid grid-cols-3 gap-2">
        <SummaryCard icon={Gamepad2} label="ألعاب مكتملة" value={progress?.games_played ?? 0} />
        <SummaryCard icon={Star} label="نجومك" value={progress?.stars ?? 0} />
        <SummaryCard icon={Trophy} label="أفضل نتيجة" value={`${progress?.best_score ?? 0}%`} />
      </section>

      {phase === "idle" && (
        <section className="space-y-3">
          <h2 className="font-semibold">اختر لعبة</h2>
          {MODES.map(({ id, title, hint, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => startGame(id)}
              className="tile-surface flex min-h-16 w-full items-center gap-3 p-4 text-start"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="flex-1">
                <span className="block font-semibold">{title}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>
              </span>
            </button>
          ))}
        </section>
      )}

      {mode && phase !== "idle" && (
        <section className="tile-surface space-y-4 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{mode.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">النقاط الصحيحة: {result.completed} · المحاولات غير الصحيحة: {result.mistakes}</p>
            </div>
            <Button variant="outline" onClick={reset}>إنهاء</Button>
          </div>

          {modeId === "pictures" && phase === "configure" && (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-muted-foreground">
                اختَر إعدادات الجولة من بنك يضم {IMAGE_QUESTION_BANK.length} سؤالًا فريدًا. لا يتكرر السؤال داخل الجولة.
              </p>
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold">مستوى الصعوبة</legend>
                <div className="grid grid-cols-3 gap-2">
                  {[["easy", "سهل"], ["medium", "متوسط"], ["advanced", "متقدم"]].map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={pictureDifficulty === value}
                      onClick={() => setPictureDifficulty(value)}
                      className={`min-h-12 rounded-xl border px-2 text-sm font-semibold ${pictureDifficulty === value ? "border-primary bg-primary/10 text-primary" : "border-border bg-card"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold">عدد الأسئلة</legend>
                <div className="grid grid-cols-3 gap-2">
                  {IMAGE_QUESTION_COUNTS.map((count) => (
                    <button
                      key={count}
                      type="button"
                      aria-pressed={pictureCount === count}
                      onClick={() => setPictureCount(count)}
                      className={`min-h-12 rounded-xl border px-2 text-sm font-semibold ${pictureCount === count ? "border-primary bg-primary/10 text-primary" : "border-border bg-card"}`}
                    >
                      {count === "all" ? `الكل (${IMAGE_QUESTION_BANK.length})` : `${count} سؤال`}
                    </button>
                  ))}
                </div>
              </fieldset>
              <Button className="min-h-14 w-full text-base" onClick={() => beginPictureGame()}>
                ابدأ الجولة
              </Button>
            </div>
          )}

          {mode.kind === "quiz" && modeId !== "speed" && phase !== "configure" && (
            <div className="space-y-3">
              <p className="text-center text-lg font-semibold">{question.prompt}</p>
              <div className="grid grid-cols-2 gap-3">
                {question.options.map((option, index) => (
                  <button
                    key={`${option}-${index}`}
                    type="button"
                    disabled={phase !== "running"}
                    onClick={() => answerQuiz(option)}
                    className={`grid min-h-24 place-items-center rounded-2xl border border-border bg-card text-5xl transition-transform active:scale-95 disabled:opacity-70 ${modeId === "balloons" ? "rounded-[50%] shadow-lg" : ""}`}
                    aria-label={`اختيار ${option}`}
                  >
                    <span aria-hidden="true">{option}</span>
                    <span className="sr-only">{option}</span>
                  </button>
                ))}
              </div>
              {revealedAnswer && modeId === "pictures" && (
                <p role="status" aria-live="polite" className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-center text-sm font-semibold">
                  الإجابة الصحيحة: {revealedAnswer.answer} {revealedAnswer.answerLabel}
                </p>
              )}
              <p className="text-center text-xs text-muted-foreground">السؤال {round + 1} من {questions.length}</p>
            </div>
          )}

          {mode.kind === "speed" && (
            <div className="grid min-h-56 place-items-center rounded-2xl bg-secondary/50 p-4">
              {phase === "waiting" && <p className="text-center text-lg font-semibold">انتظر ظهور الهدف...</p>}
              {phase === "ready" && (
                <button type="button" onClick={() => answerQuiz("⭐")} className="grid h-36 w-36 place-items-center rounded-full bg-amber-300 text-6xl" aria-label="اختر النجمة">
                  ⭐
                </button>
              )}
              {phase === "complete" && <p className="text-center text-lg font-semibold">{message}</p>}
            </div>
          )}

          {mode.kind === "memory" && (
            <div className="grid grid-cols-2 gap-3">
              {memoryCards.map((card, index) => {
                const visible = flipped.includes(index) || matched.includes(card.value);
                return (
                  <button
                    key={card.id}
                    type="button"
                    disabled={phase !== "running" || visible}
                    onClick={() => chooseMemoryCard(index)}
                    className="grid min-h-24 place-items-center rounded-2xl border border-border bg-card text-4xl disabled:opacity-80"
                    aria-label={visible ? `صورة ${card.value}` : `بطاقة مخفية ${index + 1}`}
                  >
                    {visible ? card.value : "❔"}
                  </button>
                );
              })}
            </div>
          )}

          {mode.kind === "puzzle" && (
            <div className="space-y-4">
              <p className="text-center text-sm font-semibold">اختر قطعة الصورة، ثم اختر رقم المكان المطابق لها.</p>
              <div className="grid grid-cols-2 gap-3">
                {pieceOrder.map((pieceIndex) => (
                  <button
                    key={pieceIndex}
                    type="button"
                    disabled={placed.includes(pieceIndex) || phase !== "running"}
                    onClick={() => selectPiece(pieceIndex)}
                    className={`grid min-h-20 place-items-center rounded-2xl border border-border bg-card text-4xl ${selectedPiece === pieceIndex ? "ring-4 ring-primary" : ""}`}
                    aria-label={`قطعة ${pieceIndex + 1} ${PUZZLE_PIECES[pieceIndex]}`}
                  >
                    {placed.includes(pieceIndex) ? "✅" : PUZZLE_PIECES[pieceIndex]}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                {PUZZLE_PIECES.map((piece, index) => (
                  <button
                    key={`slot-${index}`}
                    type="button"
                    disabled={selectedPiece === null || phase !== "running" || placed.includes(index)}
                    onClick={() => choosePiece(selectedPiece, index)}
                    className="min-h-12 rounded-xl border border-dashed border-primary/50 bg-primary/5 text-sm font-semibold disabled:opacity-50"
                  >
                    {placed.includes(index) ? piece : `مكان ${index + 1}`}
                  </button>
                ))}
              </div>
            </div>
          )}

          {message && mode.kind !== "speed" && (
            <p role="status" aria-live="polite" className="rounded-xl bg-secondary/70 p-3 text-center text-sm">{message}</p>
          )}
          {phase === "answered" && mode.kind === "quiz" && (
            <Button className="min-h-12 w-full" onClick={continueQuiz}>التالي عندما تكون مستعدًا</Button>
          )}
          {phase === "answered" && mode.kind === "memory" && (
            <Button className="min-h-12 w-full" onClick={continueMemory}>التالي عندما تكون مستعدًا</Button>
          )}
          {phase === "answered" && mode.kind === "puzzle" && (
            <Button className="min-h-12 w-full" onClick={continuePuzzle}>التالي عندما تكون مستعدًا</Button>
          )}
          {phase === "complete" && (
            <div className="space-y-3 text-center">
              <p className="text-lg font-bold">النتيجة: {result.score}%</p>
              {modeId === "pictures" && (
                <>
                  <p className="text-lg" aria-label={`${result.score >= 90 ? 3 : result.score >= 70 ? 2 : 1} نجوم`}>
                    {"⭐".repeat(result.score >= 90 ? 3 : result.score >= 70 ? 2 : 1)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    إجابات صحيحة: {result.completed} · إجابات خاطئة: {result.mistakes}
                  </p>
                  <Button variant="outline" className="min-h-12 w-full" onClick={() => beginPictureGame()}>
                    إعادة اللعب بأسئلة جديدة
                  </Button>
                  {pictureDifficulty !== "advanced" && (
                    <Button className="min-h-12 w-full" onClick={startNextPictureLevel}>
                      الانتقال إلى المستوى {pictureDifficulty === "easy" ? "المتوسط" : "المتقدم"}
                    </Button>
                  )}
                </>
              )}
              <Button className="min-h-12 w-full" onClick={reset}>اختر لعبة أخرى</Button>
            </div>
          )}
          {recordError && <p role="alert" className="text-sm text-destructive">{recordError}</p>}
        </section>
      )}

      <Link to="/academy" className="block rounded-xl border border-border p-4 text-center text-sm font-semibold">
        انتقل إلى أكاديمية التدريب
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
