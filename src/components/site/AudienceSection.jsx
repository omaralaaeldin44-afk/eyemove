import { Link } from "@tanstack/react-router";
import { Accessibility, ArrowLeft, Hand, PointerOff, Sparkles, Users } from "lucide-react";
import { Image } from "@/components/ui/image";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";
import { IMAGES } from "./images";

const AUDIENCES = [
  { icon: Hand, title: "ضعف في اليدين", text: "لمن يجد صعوبة في الضغط أو السحب على الشاشة." },
  { icon: Accessibility, title: "إعاقة حركية", text: "تحكم كامل بالهاتف دون الحاجة إلى أطراف علوية." },
  { icon: PointerOff, title: "صعوبة لمس الشاشة", text: "بديل واضح عن اللمس في كل خطوة تقريبًا." },
  { icon: Users, title: "كبار السن", text: "واجهة كبيرة وبسيطة تقلّل الأخطاء والإحباط." },
  { icon: Sparkles, title: "وسائل الوصول المساعدة", text: "يُستخدم بجانب الأدوات المساندة الأخرى." },
];

export function AudienceSection() {
  return (
    <section id="about" className="scroll-mt-24 border-t border-border/60 bg-card/50 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="مناسب لمن؟"
          title="لمن صُمم EyeMove"
          description="لمن يحتاج إلى طريقة أسهل وأكثر أمانًا لاستخدام الهاتف، مع الحفاظ على استقلاليته اليومية. اضغط على أي فئة لمعرفة كيف تبدأ."
        />

        <div className="mt-12 grid items-center gap-10 lg:grid-cols-[1fr_1.05fr]">
          <Reveal>
            <Link
              to="/features/$slug"
              params={{ slug: "audience" }}
              className="group block overflow-hidden rounded-[2rem] border border-border/70 bg-background shadow-[0_35px_70px_-50px_rgba(10,45,45,0.55)] transition-transform active:scale-[0.99]"
            >
              <div className="relative">
                <Image
                  src={IMAGES.audience}
                  alt="ثلاثة أشخاص من فئات مختلفة يستخدمون الهاتف بالتحكم بدون لمس"
                  className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <span className="absolute bottom-3 end-3 inline-flex items-center gap-1.5 rounded-full bg-card/95 px-3 py-1.5 text-[0.72rem] font-semibold text-primary shadow-sm">
                  اضغط للمزيد
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          </Reveal>

          <div className="grid gap-3 sm:grid-cols-2">
            {AUDIENCES.map((item, index) => {
              const Icon = item.icon;
              return (
                <Reveal key={item.title} delay={index * 0.05}>
                  <Link
                    to="/features/$slug"
                    params={{ slug: "audience" }}
                    className="group flex h-full items-start gap-3 rounded-2xl border border-border/70 bg-card p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 active:scale-[0.98]"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-[0.95rem] font-semibold">{item.title}</span>
                      <span className="mt-1 block text-[0.85rem] leading-relaxed text-muted-foreground">
                        {item.text}
                      </span>
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}