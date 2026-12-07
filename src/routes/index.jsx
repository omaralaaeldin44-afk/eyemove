import { Suspense, lazy } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site/SiteHeader";
import { Hero } from "@/components/site/Hero";
import { HowItWorks } from "@/components/site/HowItWorks";
import { ControlMethods } from "@/components/site/ControlMethods";
import { StatsSection } from "@/components/site/StatsSection";
import { AppsShowcase } from "@/components/site/AppsShowcase";
import { EmergencySection } from "@/components/site/EmergencySection";
import { PrivacySection } from "@/components/site/PrivacySection";
import { AudienceSection } from "@/components/site/AudienceSection";
import { SiteFooter } from "@/components/site/SiteFooter";

// العروض التفاعلية الثقيلة تُحمَّل عند الحاجة فقط، ليبقى أول رسم للصفحة سريعًا.
const TryItDemo = lazy(() => import("@/components/site/TryItDemo").then((m) => ({ default: m.TryItDemo })));
const EyeTypingDemo = lazy(() =>
  import("@/components/site/EyeTypingDemo").then((m) => ({ default: m.EyeTypingDemo })),
);
const CalibrationSection = lazy(() =>
  import("@/components/site/CalibrationSection").then((m) => ({ default: m.CalibrationSection })),
);

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "EVEMOVE — تحكم في هاتفك بدون لمس بالعين وحركة الرأس" },
      {
        name: "description",
        content:
          "EVEMOVE نظام تقنية مساعدة يتيح التحكم في الهاتف بالعين وحركة الوجه والرأس: مؤشر يتبع نظرك، وتثبيت بسيط للنظر للاختيار، وتواصل وكتابة وطلب مساعدة بدون لمس.",
      },
    ],
  }),
  component: LandingPage,
});

function DemoFallback() {
  return <div aria-hidden="true" className="mx-auto my-10 h-48 w-full max-w-6xl animate-pulse rounded-[2rem] bg-muted/50" />;
}

function LandingPage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main>
        <Hero />
        <HowItWorks />
        <ControlMethods />
        <StatsSection />
        <Suspense fallback={<DemoFallback />}>
          <TryItDemo />
        </Suspense>
        <AppsShowcase />
        <EmergencySection />
        <Suspense fallback={<DemoFallback />}>
          <EyeTypingDemo />
        </Suspense>
        <Suspense fallback={<DemoFallback />}>
          <CalibrationSection />
        </Suspense>
        <PrivacySection />
        <AudienceSection />
      </main>
      <SiteFooter />
    </div>
  );
}