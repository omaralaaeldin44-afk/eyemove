import { Link } from "@tanstack/react-router";
import { ArrowLeft, MousePointer2, Timer, Eye } from "lucide-react";
import { DemoPhone } from "./DemoPhone";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

const STEPS = [
  { icon: MousePointer2, title: "حرّك المؤشر", text: "مرّر مؤشر الفأرة داخل شاشة الهاتف لتحاكي حركة العين." },
  { icon: Timer, title: "ثبّت عليه", text: "ابقَ على التطبيق لثانية ونصف حتى تكتمل الدائرة." },
  { icon: Eye, title: "شاهد الاختيار", text: "سيظهر لك تأكيد الاختيار داخل الشاشة." },
];

export function TryItDemo() {
  return (
    <section id="try" className="scroll-mt-24 border-y border-border/60 bg-card/50 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="جرّب بنفسك"
          title="تجربة تفاعلية لتثبيت النظر"
          description="هذه محاكاة للفكرة داخل المتصفح: المؤشر يتحرك معك، والتثبيت يختار التطبيق — دون تشغيل الكاميرا."
        />

        <div className="mt-12 grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal className="order-2 lg:order-1">
            <div className="space-y-4">
              {STEPS.map((step, index) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.title}
                    className="flex items-start gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-sm"
                  >
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-semibold">
                        <span className="text-primary">{index + 1}. </span>
                        {step.title}
                      </p>
                      <p className="mt-1 text-[0.9rem] leading-relaxed text-muted-foreground">{step.text}</p>
                    </div>
                  </div>
                );
              })}
              <p className="rounded-2xl bg-secondary/70 px-4 py-3 text-[0.82rem] leading-relaxed text-secondary-foreground">
                ملاحظة: التتبع الحقيقي بالكاميرا يتم داخل التطبيق نفسه، وليس على هذه الصفحة.
              </p>
              <Link
                to="/features/$slug"
                params={{ slug: "dwell-select" }}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-5 py-3 text-[0.88rem] font-semibold text-foreground transition-all hover:-translate-y-0.5 hover:border-primary/30 active:scale-[0.98]"
              >
                تفاصيل التحديد بتثبيت النظر
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>

          <Reveal delay={0.08} className="order-1 lg:order-2">
            <DemoPhone />
          </Reveal>
        </div>
      </div>
    </section>
  );
}