import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Image } from "@/components/ui/image";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";
import { IMAGES } from "./images";

const METHODS = [
  {
    slug: "eye-control",
    image: IMAGES.eye,
    title: "التحكم بالنظر",
    text: "عيناك توجّهان المؤشر إلى ما تريد اختياره، دون أي حركة يد.",
  },
  {
    slug: "face-control",
    image: IMAGES.face,
    title: "التحكم بحركة الوجه",
    text: "حركات بسيطة في الوجه تُستخدم كأوامر للتأكيد والتنقل.",
  },
  {
    slug: "head-control",
    image: IMAGES.head,
    title: "تحريك المؤشر بالرأس",
    text: "أمِل رأسك برفق فيتحرك المؤشر معك على الشاشة.",
  },
  {
    slug: "blink-click",
    image: IMAGES.blink,
    title: "الرمش أو إشارة العين",
    text: "رمشة مقصودة تُستخدم كضغطة، بدل لمس الشاشة.",
  },
  {
    slug: "smile-confirm",
    image: IMAGES.smile,
    title: "الابتسامة",
    text: "إشارة واضحة ومريحة يمكن استخدامها للتأكيد.",
  },
  {
    slug: "dwell-select",
    image: IMAGES.phone,
    title: "التحديد بدون لمس",
    text: "ثبّت نظرك على الزر حتى تكتمل الدائرة، فيتم الاختيار.",
  },
];

export function ControlMethods() {
  return (
    <section id="control" className="scroll-mt-24 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="طرق التحكم"
          title="أكثر من طريقة تناسب قدرتك"
          description="يمكنك الاختيار بين عدة أساليب للتحكم، وتبديلها في أي وقت من إعدادات التطبيق. اضغط على أي طريقة لمعرفة خطوات استخدامها."
        />

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {METHODS.map((method, index) => (
            <Reveal key={method.title} delay={index * 0.05}>
              <Link
                to="/features/$slug"
                params={{ slug: method.slug }}
                className="group block h-full overflow-hidden rounded-[1.6rem] border border-border/70 bg-card shadow-[0_2px_4px_rgba(16,42,42,0.03)] transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/25 hover:shadow-[0_26px_50px_-32px_rgba(16,42,42,0.5)] active:scale-[0.985]"
              >
                <div className="relative overflow-hidden bg-secondary/40">
                  <Image
                    src={method.image}
                    alt={method.title}
                    className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-[1.06]"
                  />
                  <span className="absolute bottom-2 end-2 inline-flex items-center gap-1 rounded-full bg-card/95 px-2.5 py-1 text-[0.7rem] font-semibold text-primary opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
                    اضغط للتفاصيل
                    <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="text-[1.1rem] font-semibold">{method.title}</h3>
                  <p className="mt-2 text-[0.92rem] leading-relaxed text-muted-foreground">{method.text}</p>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-[0.82rem] font-semibold text-primary">
                    خطوات الاستخدام
                    <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <p className="mx-auto mt-8 max-w-2xl text-center text-[0.85rem] leading-relaxed text-muted-foreground">
            تتوفر هذه الطرق داخل التطبيق حسب جهازك وإعدادات التحكم. هذا الموقع يشرحها ويعرضها تجريبيًا، ولا يشغّل
            الكاميرا من تلقاء نفسه.
          </p>
        </Reveal>
      </div>
    </section>
  );
}