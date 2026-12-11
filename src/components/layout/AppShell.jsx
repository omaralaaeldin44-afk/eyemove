import { useEffect, useRef } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Brain, Eye, Film, Gamepad2, GraduationCap, Home, MessageCircle, Settings } from "lucide-react";
import { EyeControlProvider, useEyeControl } from "@/components/eye/EyeControlContext";
import { PullToRefresh } from "@/components/mobile/PullToRefresh";
import { TEXT_SCALE_PX } from "@/lib/defaults";
import { primeVoices } from "@/lib/speak";
import { useProfile } from "@/lib/useProfile";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/app", label: "الرئيسية", icon: Home },
  { to: "/control", label: "التحكم", icon: Eye },
  { to: "/communicate", label: "تواصل", icon: MessageCircle },
  { to: "/academy", label: "التدريب", icon: GraduationCap },
  { to: "/ai-assistant", label: "الذكاء الاصطناعي", icon: Brain },
  { to: "/games", label: "الألعاب", icon: Gamepad2 },
  { to: "/videos", label: "الفيديوهات", icon: Film },
  { to: "/settings", label: "الإعدادات", icon: Settings },
];

function useActivePath() {
  return useRouterState({ select: (state) => state.location.pathname });
}

function HeadControlShortcut() {
  const eye = useEyeControl();
  const navigate = useNavigate();

  const handleToggle = () => {
    if (eye.active) {
      eye.disable();
    } else if (eye.calibrated) {
      eye.enable();
    } else {
      navigate({ to: "/calibration" });
    }
  };

  return (
    <section className="mb-4 rounded-2xl border border-primary/30 bg-primary/[0.06] p-3 sm:flex sm:items-center sm:justify-between sm:gap-4">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
          <Eye className="h-6 w-6" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-semibold">تحتاج مساعدة في تحريك اليد؟</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {eye.active
              ? "حرّك المؤشر برأسك وثبّت فوق الخيار لاختياره."
              : eye.calibrated
                ? "ابدأ المساعدة واسمح بالكاميرا أول مرة؛ بعدها اختر الأزرار بحركة الرأس."
                : "عاير حركة رأسك أولًا لضبط المؤشر على قدرتك، ثم استخدم الخيارات دون لمس."}
          </p>
        </div>
      </div>
      <button
        type="button"
        aria-pressed={eye.active}
        onClick={handleToggle}
        className="mt-3 min-h-12 w-full rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-transform active:scale-[0.99] sm:mt-0 sm:w-auto sm:shrink-0"
      >
        {eye.active ? "إيقاف المساعدة بالرأس" : eye.calibrated ? "ابدأ المساعدة بالرأس" : "ابدأ بمعايرة الرأس"}
      </button>
      {eye.active && (
        <div
          className="mt-3 flex flex-wrap items-center justify-between gap-2 sm:basis-full"
          role={eye.error ? "alert" : "status"}
          aria-live={eye.error ? "assertive" : "polite"}
        >
          <p className="text-xs leading-relaxed">
            {eye.error
              ? eye.error
              : eye.status === "starting"
                ? "جارٍ تشغيل الكاميرا — اسمح باستخدامها عند الطلب."
                : eye.trackingReady
                  ? "التتبع جاهز. وجّه المؤشر إلى أحد الخيارات وانتظر اكتمال الدائرة."
                  : eye.signalLost
                    ? "لا نرى وجهك بوضوح — حسّن الإضاءة وأبقِ وجهك داخل الإطار."
                    : "الكاميرا تعمل — ثبّت وجهك داخل الإطار."}
          </p>
          {!eye.calibrated && (
            <Link to="/calibration" className="min-h-11 rounded-xl border border-primary/30 px-3 py-2 text-xs font-semibold text-primary">
              اضبط المؤشر على حركة رأسي
            </Link>
          )}
        </div>
      )}
    </section>
  );
}

export function AppShell({ children }) {
  const pathname = useActivePath();
  const navigate = useNavigate();
  const { profile } = useProfile();
  // موضع التمرير لكل مسار، حتى تعود كل شاشة حيث تركتها.
  const scrollMemory = useRef(new Map());
  const previousPath = useRef(pathname);

  // يجهّز الصوت العربي في كل الشاشات: يحمّل قائمة التسجيلات وأصوات الجهاز، ويفتح الصوت
  // على الهاتف عند أول لمسة حتى يعمل النطق التلقائي بعد الاختيار بحركة الرأس.
  useEffect(() => {
    primeVoices();
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.style.fontSize = TEXT_SCALE_PX[profile?.text_scale] ?? TEXT_SCALE_PX.large;
    return () => {
      root.style.fontSize = "";
    };
  }, [profile?.text_scale]);

  useEffect(() => {
    const from = previousPath.current;
    if (from === pathname) return;
    scrollMemory.current.set(from, window.scrollY);
    previousPath.current = pathname;
    const saved = scrollMemory.current.get(pathname) ?? 0;
    const id = requestAnimationFrame(() => window.scrollTo({ top: saved }));
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  const isActive = (to) => (to === "/app" ? pathname === "/app" : pathname.startsWith(to));

  // الضغط على التبويب النشط يعيد المستخدم إلى جذر التبويب وأعلى الصفحة.
  const handleTabClick = (to) => (event) => {
    if (!isActive(to)) return;
    event.preventDefault();
    navigate({ to });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <EyeControlProvider>
      <div className="min-h-screen">
        <aside className="fixed inset-y-0 start-0 z-30 hidden w-[15.5rem] flex-col border-e border-border/70 bg-card/80 px-4 py-7 pt-[calc(env(safe-area-inset-top)_+_1.75rem)] backdrop-blur-xl lg:flex">
          <Link to="/app" className="mb-10 flex items-center gap-3 px-2">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary text-primary-foreground">
              <Eye className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-heading text-lg font-semibold leading-none">EyeMove</span>
              <span className="mt-1 block text-[0.7rem] text-muted-foreground">هاتفك بدون لمس</span>
            </span>
          </Link>
          <nav className="flex flex-1 flex-col gap-1">
            {NAV.map(({ to, label, icon: Icon }) => {
              const active = isActive(to);
              return (
                <Link
                  key={to}
                  to={to}
                  aria-current={active ? "page" : undefined}
                  onClick={handleTabClick(to)}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon className="h-[1.15rem] w-[1.15rem]" aria-hidden="true" />
                  {label}
                </Link>
              );
            })}
          </nav>
          <p className="rounded-2xl bg-secondary/60 px-3.5 py-3 text-[0.7rem] leading-relaxed text-muted-foreground">
            المعالجة تتم على جهازك — لا تُحفظ أي صور للوجه.
          </p>
        </aside>

        <div className="lg:ms-[15.5rem]">
          <main className="mx-auto w-full max-w-3xl overscroll-contain px-4 pb-40 pt-[calc(env(safe-area-inset-top)_+_1.5rem)] sm:px-6 lg:pb-12 lg:pt-10">
            {pathname !== "/control" && pathname !== "/calibration" && <HeadControlShortcut />}
            <PullToRefresh>{children}</PullToRefresh>
          </main>
        </div>

        <nav aria-label="التنقل الرئيسي" className="fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-card/95 backdrop-blur-xl lg:hidden">
          <div className="mx-auto max-w-3xl pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5">
            <div className="grid grid-cols-4 gap-x-1 gap-y-0.5 px-2">
            {NAV.map(({ to, label, icon: Icon }) => {
              const active = isActive(to);
              return (
                <Link
                  key={to}
                  to={to}
                  aria-current={active ? "page" : undefined}
                  onClick={handleTabClick(to)}
                  className={cn(
                    "flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-center text-[0.6rem] font-medium leading-3 transition-colors",
                    active ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  <Icon className={cn("h-5 w-5 shrink-0", active && "stroke-[2.2]")} aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
            </div>
          </div>
        </nav>
      </div>
    </EyeControlProvider>
  );
}