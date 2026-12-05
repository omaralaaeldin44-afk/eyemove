import { Link } from "@tanstack/react-router";
import { ArrowLeft, Camera, Lock, ShieldCheck } from "lucide-react";
import { Image } from "@/components/ui/image";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";
import { IMAGES } from "./images";

const POINTS = [
  { icon: Camera, text: "الكاميرا تُستخدم أثناء جلسة التحكم فقط، ويمكن إيقافها بضغطة واحدة." },
  { icon: Lock, text: "لا نطلب منك صورًا شخصية، ولا نستخدم صور الوجه لأي غرض آخر." },
  { icon: ShieldCheck, text: "تحكمك في بياناتك أولوية دائمة، ويمكنك إيقاف التحكم في أي وقت." },
];

export function PrivacySection() {
  return (
    <section id="privacy" className="scroll-mt-24 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1fr]">
          <Reveal>
            <Link
              to="/features/$slug"
              params={{ slug: "privacy" }}
              className="group relative block overflow-hidden rounded-[2rem] border border-border/70 bg-card shadow-[0_35px_70px_-50px_rgba(10,45,45,0.55)] transition-transform active:scale-[0.99]"
            >
              <Image
                src={IMAGES.privacy}
                alt="هاتف محمي بدرع مع رمز قفل وكاميرا، تعبيرًا عن خصوصية بيانات المستخدم"
                className="aspect-square w-full transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <span className="absolute bottom-3 end-3 inline-flex items-center gap-1.5 rounded-full bg-card/95 px-3 py-1.5 text-[0.72rem] font-semibold text-primary shadow-sm">
                تفاصيل الخصوصية
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          </Reveal>

          <div>
            <SectionHeading
              align="start"
              eyebrow="الخصوصية"
              title="خصوصيتك أولًا"
              description="يتم تصميم تجربة التحكم بحيث تكون بيانات الكاميرا محمية ولا يتم الاحتفاظ بصور المستخدم دون الحاجة إليها."
              className="max-w-xl"
            />

            <div className="mt-8 space-y-3">
              {POINTS.map((point, index) => {
                const Icon = point.icon;
                return (
                  <Reveal key={point.text} delay={index * 0.06}>
                    <Link
                      to="/features/$slug"
                      params={{ slug: "privacy" }}
                      className="group flex items-start gap-4 rounded-2xl border border-border/70 bg-card p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 active:scale-[0.99]"
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <p className="flex-1 text-[0.93rem] leading-relaxed text-foreground/85">{point.text}</p>
                      <ArrowLeft
                        className="mt-2 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-1"
                        aria-hidden="true"
                      />
                    </Link>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}