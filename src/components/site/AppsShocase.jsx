import { useState } from "react";
import {
  Camera,
  Globe,
  LifeBuoy,
  MessageSquare,
  Music,
  Phone,
  Play,
  Settings,
  Sparkles,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";
import { cn } from "@/lib/utils";

const APPS = [
  {
    name: "الاتصال",
    icon: Phone,
    hint: "اختر اسمًا من جهات الاتصال، ثبّت نظرك على زر الاتصال، وسيُطلب الرقم بعد تأكيد الاختيار.",
  },
  {
    name: "الرسائل",
    icon: MessageSquare,
    hint: "اكتب بالحروف على لوحة كبيرة، ثم ثبّت نظرك على زر الإرسال.",
  },
  {
    name: "المتصفح",
    icon: Globe,
    hint: "حرّك المؤشر بالرأس أو العين، وثبّت النظر على الروابط وأزرار التنقل.",
  },
  {
    name: "الفيديو",
    icon: Play,
    hint: "شغّل الفيديو وأوقفه ومرّره — كل عنصر يُختار بتثبيت النظر.",
  },
  {
    name: "الكاميرا",
    icon: Camera,
    hint: "التقط صورة بعد تثبيت النظر على زر التصوير، مع تأكيد اختياري.",
  },
  {
    name: "الموسيقى",
    icon: Music,
    hint: "اختر الأغنية وشغّلها وارفع الصوت من أزرار كبيرة وواضحة.",
  },
  {
    name: "الإعدادات",
    icon: Settings,
    hint: "اضبط حساسية المؤشر ومدة التثبيت وسرعة النطق بما يناسبك.",
  },
  {
    name: "الطوارئ",
    icon: LifeBuoy,
    hint: "ثبّت نظرك على زر الاستغاثة لبدء العد التنازلي ثم إطلاق التنبيه.",
    danger: true,
  },
];

export function AppsShowcase() {
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  const current = APPS[active];

  return (
    <section id="apps" className="scroll-mt-24 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="التطبيقات"
          title="كل تطبيق يعمل بالنظر"
          description="اضغط على أي تطبيق لتعرف كيف يمكن التحكم فيه دون لمس الشاشة."
        />

        <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {APPS.map((app, index) => {
            const Icon = app.icon;
            const isActive = index === active;
            return (
              <Reveal key={app.name} delay={index * 0.04}>
                <button
                  type="button"
                  onClick={() => setActive(index)}
                  aria-pressed={isActive}
                  className={cn(
                    "group flex h-full w-full flex-col items-center gap-3 rounded-[1.4rem] border bg-card px-3 py-6 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-lg",
                    isActive ? "border-primary/40 bg-primary/5 shadow-sm" : "border-border/70",
                    app.danger && "text-destructive",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-14 w-14 place-items-center rounded-2xl transition-transform duration-300 group-hover:scale-105",
                      app.danger ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary",
                    )}
                  >
                    <Icon className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <span className="text-[0.92rem] font-semibold text-foreground">{app.name}</span>
                </button>
              </Reveal>
            );
          })}
        </div>

        <motion.div
          key={current.name}
          initial={reduce ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="mt-6 flex items-start gap-4 rounded-[1.4rem] border border-border/70 bg-secondary/50 p-5 sm:p-6"
        >
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-card text-primary shadow-sm">
            <Sparkles className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-[1.05rem] font-semibold">التحكم في {current.name}</h3>
            <p className="mt-1.5 text-[0.95rem] leading-relaxed text-muted-foreground">{current.hint}</p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}