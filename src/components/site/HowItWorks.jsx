import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Check, Eye, Phone } from "lucide-react";
import { Image } from "@/components/ui/image";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";
import { IMAGES } from "./images";

function DwellVisual() {
  const reduce = useReducedMotion();
  return (
    <div className="relative grid h-44 place-items-center overflow-hidden rounded-2xl bg-secondary/60">
      <svg viewBox="0 0 120 120" className="h-32 w-32 -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r="48" fill="none" stroke="hsl(var(--border))" strokeWidth="9" />
        <motion.circle
          cx="60"
          cy="60"
          r="48"
          fill="none"
          stroke="hsl(var(--primary))"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={301.6}
          initial={{ strokeDashoffset: 301.6 }}
          whileInView={{ strokeDashoffset: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 3, ease: "easeInOut", repeat: reduce ? 0 : Infinity, repeatDelay: 0.8 }}
        />
      </svg>
      <Eye className="absolute h-9 w-9 text-primary" aria-hidden="true" />
    </div>
  );
}

function CommandVisual() {
  const reduce = useReducedMotion();
  return (
    <div className="grid h-44 place-items-center overflow-hidden rounded-2xl bg-secondary/60">
      <motion.div
        className="relative grid h-20 w-20 place-items-center rounded-3xl bg-primary text-primary-foreground shadow-lg"
        animate={reduce ? {} : { y: [0, -7, 0] }}
        transition={{ duration: 3.6, repeat: reduce ? 0 : Infinity, ease: "easeInOut" }}
      >
        <Phone className="h-8 w-8" aria-hidden="true" />
        <span className="absolute -end-2 -top-2 grid h-8 w-8 place-items-center rounded-full bg-brand text-brand-foreground ring-4 ring-background">
          <Check className="h-4 w-4" aria-hidden="true" />
        </span>
      </motion.div>
    </div>
  );
}

const STEPS = [
  {
    slug: "eye-control",
    number: "١",
    title: "تتبع العين",
    text: "الكاميرا الأمامية تتعرف على اتجاه نظرك وتتابع موضع عينيك على الشاشة.",
    visual: <Image src={IMAGES.eye} alt="عين يتتبّعها نظام التحكم" className="h-44 w-full" />,
  },
  {
    slug: "target-lock",
    number: "٢",
    title: "تحديد الهدف",
    text: "المؤشر يتحرك تلقائيًا إلى العنصر الذي تنظر إليه، بسلاسة ودون قفزات.",
    visual: <Image src={IMAGES.phone} alt="مؤشر يتحرك على شاشة الهاتف بين التطبيقات" className="h-44 w-full" />,
  },
  {
    slug: "dwell-select",
    number: "٣",
    title: "تثبيت النظر",
    text: "عند تثبيت النظر لفترة قصيرة تكتمل الدائرة حول العنصر ويتم تحديده.",
    visual: <DwellVisual />,
  },
  {
    slug: "run-command",
    number: "٤",
    title: "تنفيذ الأمر",
    text: "فتح التطبيق، الضغط، التمرير أو الرجوع — كل ذلك يتم بالنظر فقط.",
    visual: <CommandVisual />,
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-24 border-y border-border/60 bg-card/50 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="كيف يعمل؟"
          title="أربع خطوات بسيطة من النظر إلى التنفيذ"
          description="كل خطوة مصممة لتكون واضحة وبطيئة بما يكفي لتكون مريحة — لا تحتاج إلى سرعة أو دقة عالية. اضغط على أي خطوة لقراءة الشرح الكامل."
        />

        <div className="mt-12 grid gap-5 sm:grid-cols-2">
          {STEPS.map((step, index) => (
            <Reveal key={step.title} delay={index * 0.07}>
              <Link
                to="/features/$slug"
                params={{ slug: step.slug }}
                className="group block h-full rounded-[1.6rem] border border-border/70 bg-card p-5 shadow-[0_2px_4px_rgba(16,42,42,0.03),0_18px_40px_-30px_rgba(16,42,42,0.4)] transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0_2px_4px_rgba(16,42,42,0.04),0_26px_50px_-30px_rgba(16,42,42,0.45)] active:scale-[0.985] sm:p-6"
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary/10 font-heading text-lg font-semibold text-primary">
                    {step.number}
                  </span>
                  <h3 className="text-[1.2rem] font-semibold">{step.title}</h3>
                </div>
                <p className="mt-3 text-[0.95rem] leading-relaxed text-muted-foreground">{step.text}</p>
                <div className="mt-5 overflow-hidden rounded-2xl border border-border/60">
                  <div className="transition-transform duration-500 group-hover:scale-[1.03]">{step.visual}</div>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[0.82rem] font-semibold text-primary">
                  اقرأ التفاصيل
                  <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}