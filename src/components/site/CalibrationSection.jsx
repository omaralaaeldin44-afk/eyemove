import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ScanFace } from "lucide-react";
import { Image } from "@/components/ui/image";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";
import { IMAGES } from "./images";
import { cn } from "@/lib/utils";

const STAGES = [
  { title: "ضع وجهك داخل الإطار", text: "اجلس في مكان مضيء وثبّت الهاتف أمامك على مستوى العين." },
  { title: "اتبع النقطة بعينيك", text: "تتحرك النقطة ببطء بين عدة مواضع، اتبعها بنظرك فقط." },
  { title: "تمت المعايرة بنجاح ✓", text: "يُضبط المؤشر تلقائيًا على مدى حركة عينيك ورأسك." },
];

const CORNERS = [
  "start-3 top-3 border-s-2 border-t-2",
  "end-3 top-3 border-e-2 border-t-2",
  "start-3 bottom-3 border-s-2 border-b-2",
  "end-3 bottom-3 border-e-2 border-b-2",
];

export function CalibrationSection() {
  const reduce = useReducedMotion();
  const [stage, setStage] = useState(0);

  useEffect(() => {
    if (reduce) return undefined;
    const timer = setInterval(() => setStage((value) => (value + 1) % 3), 3400);
    return () => clearInterval(timer);
  }, [reduce]);

  const current = reduce ? 2 : stage;

  return (
    <section id="calibration" className="scroll-mt-24 border-y border-border/60 bg-card/50 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="المعايرة"
          title="دقيقة واحدة ليصبح التحكم مريحًا لك"
          description="تعلّم المعايرة مدى حركة عينيك ورأسك، ثم تضبط سرعة المؤشر ومدة التثبيت بما يناسبك. اضغط على أي خطوة لمعرفة التفاصيل."
        />

        <div className="mt-12 grid items-center gap-10 lg:grid-cols-[0.85fr_1fr]">
          <Reveal>
            <Link
              to="/features/$slug"
              params={{ slug: "calibration" }}
              className="group relative mx-auto block w-full max-w-sm overflow-hidden rounded-[1.8rem] border border-border/70 bg-background shadow-[0_30px_60px_-45px_rgba(10,45,45,0.6)] transition-transform active:scale-[0.99]"
            >
              <Image src={IMAGES.face} alt="وجه داخل إطار الكاميرا أثناء المعايرة" className="aspect-[4/5] w-full" />
              <div className="pointer-events-none absolute inset-3">
                {CORNERS.map((corner) => (
                  <span key={corner} className={cn("absolute h-8 w-8 border-primary/80", corner)} />
                ))}
              </div>
              <motion.span
                aria-hidden="true"
                className="absolute h-4 w-4 rounded-full bg-primary ring-4 ring-primary/20"
                style={{ marginLeft: -8, marginTop: -8 }}
                animate={
                  reduce
                    ? { left: "50%", top: "50%" }
                    : { left: ["20%", "80%", "80%", "20%", "50%"], top: ["24%", "24%", "76%", "76%", "50%"] }
                }
                transition={{ duration: 11, repeat: reduce ? 0 : Infinity, ease: "easeInOut" }}
              />
              <div className="absolute inset-x-3 bottom-3 rounded-2xl bg-card/95 px-4 py-3 text-center shadow-sm backdrop-blur">
                <p className="text-[0.9rem] font-semibold">{STAGES[current].title}</p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-[0.7rem] font-medium text-primary">
                  اضغط للتفاصيل
                  <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                </p>
              </div>
            </Link>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="space-y-3">
              {STAGES.map((item, index) => (
                <Link
                  key={item.title}
                  to="/features/$slug"
                  params={{ slug: "calibration" }}
                  className={cn(
                    "flex items-start gap-4 rounded-2xl border p-4 transition-all duration-500 hover:-translate-y-0.5 active:scale-[0.99]",
                    index === current ? "border-primary/40 bg-primary/5" : "border-border/70 bg-card",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-semibold",
                      index === current ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground",
                    )}
                  >
                    {index + 1}
                  </span>
                  <div>
                    <p className="font-semibold">{item.title}</p>
                    <p className="mt-1 text-[0.9rem] leading-relaxed text-muted-foreground">{item.text}</p>
                  </div>
                </Link>
              ))}
              <Link
                to="/calibration"
                className="flex items-center gap-2 rounded-2xl bg-secondary/70 px-4 py-3 text-[0.82rem] font-medium text-secondary-foreground transition-transform hover:-translate-y-0.5 active:scale-[0.99]"
              >
                <ScanFace className="h-4 w-4 shrink-0" aria-hidden="true" />
                ابدأ المعايرة داخل التطبيق
                <ArrowLeft className="ms-auto h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}