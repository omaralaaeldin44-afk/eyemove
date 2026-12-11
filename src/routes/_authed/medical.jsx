import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LifeBuoy, Stethoscope, Volume2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { PHRASE_SEED } from "@/lib/defaults";
import { useOwned } from "@/lib/useOwned";
import { useProfile } from "@/lib/useProfile";
import { speak } from "@/lib/speak";

export const Route = createFileRoute("/_authed/medical")({
  head: () => ({ meta: [{ title: "EyeMove — الوضع الطبي" }] }),
  component: MedicalPage,
});

function MedicalPage() {
  const { profile } = useProfile();
  const { items, isLoading } = useOwned("Phrase", { seed: PHRASE_SEED });
  const rate = profile?.voice_rate ?? 0.9;
  const volume = profile?.voice_volume ?? 1;
  const voiceGender = profile?.voice_gender ?? "auto";

  const medical = useMemo(() => items.filter((p) => p.category === "medical"), [items]);

  return (
    <div className="space-y-5">
      <PageHeader title="الوضع الطبي" subtitle="عبارات جاهزة ينطقها الهاتف بوضوح — ثبّت نظرك على العبارة فقط." />

      <div className="flex items-center gap-3 rounded-2xl bg-secondary/60 px-4 py-3">
        <Stethoscope className="h-5 w-5 text-primary" aria-hidden="true" />
        <p className="text-xs leading-relaxed text-muted-foreground">اضغط أو ثبّت نظرك، وسيُنطق الطلب بصوت مسموع لمن حولك.</p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-2.5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          {medical.map((phrase) => (
            <button
              key={phrase.id}
              type="button"
              onClick={() => speak(phrase.text, { rate, volume, voiceGender })}
              className="tile-surface flex min-h-[6.25rem] flex-col items-start justify-between gap-2 p-4 text-start transition-transform active:scale-[0.97]"
            >
              <Volume2 className="h-5 w-5 text-primary" aria-hidden="true" />
              <span className="text-[1rem] font-semibold leading-snug">{phrase.text}</span>
            </button>
          ))}
        </div>
      )}

      <Link
        to="/emergency"
        className="flex items-center justify-center gap-2 rounded-[1.3rem] border border-destructive/30 bg-destructive/[0.06] px-4 py-4 text-sm font-semibold text-destructive"
      >
        <LifeBuoy className="h-5 w-5" aria-hidden="true" />
        حالة طارئة — اطلب المساعدة الآن
      </Link>
    </div>
  );
}