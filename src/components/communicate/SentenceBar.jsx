import { Eraser, Volume2, VolumeX } from "lucide-react";

export function SentenceBar({ text, onSpeak, onStop, onClear }) {
  return (
    <div className="sticky top-3 z-20 rounded-[1.4rem] border border-border/70 bg-card/95 p-4 shadow-[0_18px_40px_-30px_rgba(16,42,42,0.6)] backdrop-blur">
      <p
        className="min-h-[3.2rem] text-pretty text-[1.15rem] font-medium leading-relaxed"
        aria-live="polite"
      >
        {text || <span className="text-muted-foreground">اختر كلمة أو جملة...</span>}
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={onSpeak}
          disabled={!text}
          className="flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-primary px-3 py-3.5 text-sm font-semibold text-primary-foreground disabled:opacity-40"
        >
          <Volume2 className="h-5 w-5" aria-hidden="true" />
          أعد النطق
        </button>
        <button
          type="button"
          onClick={onStop}
          className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-border bg-secondary/60 px-3 py-3.5 text-sm font-semibold"
          aria-label="إيقاف الصوت"
        >
          <VolumeX className="h-5 w-5" aria-hidden="true" />
          إيقاف
        </button>
        <button
          type="button"
          onClick={onClear}
          className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-border bg-secondary/60 px-3 py-3.5 text-sm font-medium"
        >
          <Eraser className="h-5 w-5" aria-hidden="true" />
          امسح
        </button>
      </div>
    </div>
  );
}