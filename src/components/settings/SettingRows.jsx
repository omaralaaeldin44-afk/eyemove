import { useEffect, useState } from "react";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";

export function SettingCard({ title, hint, children }) {
  return (
    <section className="tile-surface p-5">
      <h2 className="text-[0.98rem] font-semibold">{title}</h2>
      {hint && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{hint}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

export function SliderRow({ label, value, min, max, step, format, onCommit }) {
  const [local, setLocal] = useState(value ?? min);

  useEffect(() => {
    setLocal(value ?? min);
  }, [value, min]);

  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">{format(local)}</span>
      </div>
      <Slider
        value={[local]}
        min={min}
        max={max}
        step={step}
        onValueChange={([next]) => setLocal(next)}
        onValueCommit={([next]) => onCommit(next)}
      />
    </div>
  );
}

export function ToggleRow({ label, hint, checked, onChange }) {
  return (
    <label className="flex items-start justify-between gap-4">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{hint}</span>}
      </span>
      <Switch checked={!!checked} onCheckedChange={onChange} />
    </label>
  );
}

export function ChoiceRow({ options, value, onChange }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={
            value === option.value
              ? "rounded-2xl bg-primary px-2 py-3 text-xs font-semibold text-primary-foreground"
              : "rounded-2xl border border-border bg-secondary/50 px-2 py-3 text-xs font-medium text-muted-foreground"
          }
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}