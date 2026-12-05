import { useState } from "react";
import { Heart, Volume2 } from "lucide-react";

const COMBINATIONS = {
  أريد: [
    { action: "أن أشرب", endings: ["الماء", "العصير", "الحليب"] },
    { action: "أن أذهب إلى", endings: ["الحمام", "الحديقة", "السرير"] },
    { action: "أن آكل", endings: ["وجبة", "الخبز", "الفاكهة"] },
    { action: "أن أتصل بـ", endings: ["أمي", "أبي", "أسرتي"] },
    { action: "أن أرتاح", endings: ["قليلًا", "الآن", "بعد قليل"] },
  ],
  أحتاج: [
    { action: "إلى", endings: ["مساعدة", "طبيب", "دواء", "ماء"] },
    { action: "أن أشرب", endings: ["ماء", "الماء الآن", "العصير"] },
    { action: "أن أذهب إلى", endings: ["الحمام", "الطبيب", "السرير"] },
    { action: "إلى شخص", endings: ["يبقى بجانبي", "يساعدني", "يتصل بأسرتي"] },
  ],
  أشعر: [
    { action: "بألم في", endings: ["رأسي", "بطني", "ظهري", "صدري"] },
    { action: "بالبرد", endings: ["الآن", "اليوم", "منذ الصباح"] },
    { action: "بالحر", endings: ["الآن", "اليوم", "منذ الصباح"] },
    { action: "بالتعب", endings: ["الآن", "اليوم", "منذ الصباح"] },
    { action: "بالقلق", endings: ["الآن", "اليوم", "منذ الصباح"] },
    { action: "بالعطش", endings: ["الآن", "اليوم", "منذ الصباح"] },
  ],
};

const STARTERS = Object.keys(COMBINATIONS);
const CHIP_CLASS = "min-h-12 rounded-2xl border px-4 py-3 text-start text-sm font-medium transition-colors";

function ChoiceGroup({ label, options, value, onChange }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={value === option}
            onClick={() => onChange(option)}
            className={`${CHIP_CLASS} ${value === option ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}
          >
            {option}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function PhraseComposer({ onSpeak, onSave }) {
  const [starter, setStarter] = useState("أريد");
  const [action, setAction] = useState(COMBINATIONS["أريد"][0].action);
  const [ending, setEnding] = useState(COMBINATIONS["أريد"][0].endings[0]);
  const actions = COMBINATIONS[starter];
  const currentAction = actions.find((option) => option.action === action) || actions[0];
  const endings = currentAction.endings;
  const selectedEnding = endings.includes(ending) ? ending : endings[0];
  const text = `${starter} ${currentAction.action} ${selectedEnding}.`;

  const selectStarter = (nextStarter) => {
    const firstAction = COMBINATIONS[nextStarter][0];
    setStarter(nextStarter);
    setAction(firstAction.action);
    setEnding(firstAction.endings[0]);
  };

  const selectAction = (nextAction) => {
    const next = actions.find((option) => option.action === nextAction);
    setAction(nextAction);
    setEnding(next.endings[0]);
  };

  return (
    <section className="tile-surface space-y-4 p-4" aria-labelledby="phrase-composer-title">
      <div>
        <h2 id="phrase-composer-title" className="text-base font-semibold">كوّن جملة</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          اختر أجزاء الجملة بأزرار كبيرة، ثم انطقها أو احفظها في المفضلة.
        </p>
      </div>
      <ChoiceGroup label="ابدأ بـ" options={STARTERS} value={starter} onChange={selectStarter} />
      <ChoiceGroup label="اختر الفعل أو الطلب" options={actions.map((option) => option.action)} value={currentAction.action} onChange={selectAction} />
      <ChoiceGroup label="أكمل الجملة" options={endings} value={selectedEnding} onChange={setEnding} />
      <p className="rounded-2xl bg-secondary/60 px-4 py-4 text-lg font-semibold leading-relaxed" aria-live="polite">
        {text}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onSpeak(text)}
          className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-primary px-3 py-3 text-sm font-semibold text-primary-foreground"
        >
          <Volume2 className="h-5 w-5" aria-hidden="true" />
          انطق الجملة
        </button>
        <button
          type="button"
          onClick={() => onSave(text)}
          className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-border bg-card px-3 py-3 text-sm font-semibold"
        >
          <Heart className="h-5 w-5" aria-hidden="true" />
          احفظ المفضلة
        </button>
      </div>
    </section>
  );
}
