import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Camera,
  Globe,
  LifeBuoy,
  MessageSquare,
  Music,
  Phone,
  Play,
  Settings,
} from "lucide-react";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";
import { cn } from "@/lib/utils";

const APPS = [
  { slug: "app-call", name: "الاتصال", icon: Phone },
  { slug: "app-messages", name: "الرسائل", icon: MessageSquare },
  { slug: "app-browser", name: "المتصفح", icon: Globe },
  { slug: "app-video", name: "الفيديو", icon: Play },
  { slug: "app-camera", name: "الكاميرا", icon: Camera },
  { slug: "app-music", name: "الموسيقى", icon: Music },
  { slug: "app-settings", name: "الإعدادات", icon: Settings },
  { slug: "app-emergency", name: "الطوارئ", icon: LifeBuoy, danger: true },
];

export function AppsShowcase() {
  return (
    <section id="apps" className="scroll-mt-24 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="التطبيقات"
          title="كل تطبيق يعمل بالنظر"
          description="اضغط على أي تطبيق لمعرفة كيف يمكن التحكم فيه دون لمس الشاشة، خطوة بخطوة."
        />

        <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {APPS.map((app, index) => {
            const Icon = app.icon;
            return (
              <Reveal key={app.slug} delay={index * 0.04}>
                <Link
                  to="/features/$slug"
                  params={{ slug: app.slug }}
                  className="group flex h-full w-full flex-col items-center gap-3 rounded-[1.4rem] border border-border/70 bg-card px-3 py-6 text-center transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg active:scale-[0.97]"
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
                  <span className="inline-flex items-center gap-1 text-[0.72rem] font-medium text-primary opacity-70 transition-opacity group-hover:opacity-100">
                    طريقة الاستخدام
                    <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                  </span>
                </Link>
              </Reveal>
            );
          })}
        </div>

        <Reveal>
          <p className="mx-auto mt-8 max-w-2xl text-center text-[0.85rem] leading-relaxed text-muted-foreground">
            كل تطبيق من هذه التطبيقات يعمل داخل EyeMove بأزرار كبيرة، ويمكنك تجربة الاختيار بتثبيت النظر في قسم
            «جرّب بنفسك» أعلى الصفحة.
          </p>
        </Reveal>
      </div>
    </section>
  );
}