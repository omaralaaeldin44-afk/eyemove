import { Link } from "@tanstack/react-router";
import { ArrowLeft, HeartPulse, LifeBuoy, PhoneCall, ShieldAlert, Stethoscope } from "lucide-react";
import { Image } from "@/components/ui/image";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";
import { IMAGES } from "./images";

const OPTIONS = [
  { slug: "emergency-help", label: "أحتاج مساعدة", icon: LifeBuoy },
  { slug: "emergency-family", label: "اتصل بأحد أفراد أسرتي", icon: PhoneCall },
  { slug: "emergency-doctor", label: "أحتاج طبيبًا", icon: Stethoscope },
  { slug: "emergency-danger", label: "أنا في خطر", icon: ShieldAlert },
];

export function EmergencySection() {
  return (
    <section id="help" className="scroll-mt-24 border-y border-destructive/15 bg-destructive/5 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_0.85fr]">
          <div>
            <SectionHeading
              align="start"
              eyebrow="الطوارئ"
              title="اطلب المساعدة بدون استخدام يديك"
              description="تثبيت النظر على زر واحد يكفي لبدء العد التنازلي ثم إطلاق التنبيه — دون الحاجة إلى كتابة أو تمرير. اضغط على أي خيار لقراءة خطواته."
              className="max-w-xl"
            />

            <Reveal delay={0.06}>
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {OPTIONS.map((option) => {
                  const Icon = option.icon;
                  return (
                    <Link
                      key={option.slug}
                      to="/features/$slug"
                      params={{ slug: option.slug }}
                      className="group flex items-center gap-3 rounded-2xl border border-border/70 bg-card px-4 py-4 text-start text-[0.95rem] font-semibold transition-all duration-300 hover:-translate-y-0.5 hover:border-destructive/40 hover:shadow-md active:scale-[0.98]"
                    >
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-destructive/10 text-destructive">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="flex-1">{option.label}</span>
                      <ArrowLeft
                        className="h-4 w-4 shrink-0 text-destructive/70 transition-transform group-hover:-translate-x-1"
                        aria-hidden="true"
                      />
                    </Link>
                  );
                })}
              </div>
            </Reveal>

            <Reveal delay={0.12}>
              <div className="mt-6 rounded-2xl border border-destructive/20 bg-card/80 px-4 py-4">
                <p className="flex items-center gap-2 text-[0.85rem] font-semibold text-destructive">
                  <HeartPulse className="h-4 w-4" aria-hidden="true" />
                  كيف يعمل التنبيه؟
                </p>
                <p className="mt-2 text-[0.82rem] leading-relaxed text-muted-foreground">
                  هذه الصفحة توضيحية ولا تُجري مكالمة من الموقع. داخل التطبيق يُسجَّل التنبيه ويُنطق بصوت عالٍ،
                  ويظهر زر الاتصال بعد إضافة جهة الطوارئ في الإعدادات.
                </p>
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.08}>
            <Link
              to="/features/$slug"
              params={{ slug: "emergency-help" }}
              className="group block overflow-hidden rounded-[2rem] border border-destructive/20 bg-card shadow-[0_35px_70px_-50px_rgba(120,30,30,0.5)] transition-transform active:scale-[0.99]"
            >
              <div className="relative">
                <Image
                  src={IMAGES.emergency}
                  alt="زر طوارئ كبير يتم اختياره بتثبيت النظر"
                  className="aspect-square w-full transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <span className="absolute bottom-3 end-3 inline-flex items-center gap-1.5 rounded-full bg-card/95 px-3 py-1.5 text-[0.72rem] font-semibold text-destructive shadow-sm">
                  اضغط لخطوات الطوارئ
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}