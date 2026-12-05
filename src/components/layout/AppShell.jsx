import { useEffect, useRef } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Eye, Home, LifeBuoy, MessageCircle, Settings } from "lucide-react";
import { EyeControlProvider } from "@/components/eye/EyeControlContext";
import { PullToRefresh } from "@/components/mobile/PullToRefresh";
import { TEXT_SCALE_PX } from "@/lib/defaults";
import { useProfile } from "@/lib/useProfile";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/app", label: "الرئيسية", icon: Home },
  { to: "/control", label: "التحكم", icon: Eye },
  { to: "/communicate", label: "تواصل", icon: MessageCircle },
  { to: "/emergency", label: "طوارئ", icon: LifeBuoy },
  { to: "/settings", label: "الإعدادات", icon: Settings },
];

function useActivePath() {
  return useRouterState({ select: (state) => state.location.pathname });
}

export function AppShell({ children }) {
  const pathname = useActivePath();
  const navigate = useNavigate();
  const { profile } = useProfile();
  // موضع التمرير لكل مسار، حتى تعود كل شاشة حيث تركتها.
  const scrollMemory = useRef(new Map());
  const previousPath = useRef(pathname);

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
          <main className="mx-auto w-full max-w-3xl overscroll-contain px-4 pb-28 pt-[calc(env(safe-area-inset-top)_+_1.5rem)] sm:px-6 lg:pb-12 lg:pt-10">
            <PullToRefresh>{children}</PullToRefresh>
          </main>
        </div>

        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-card/95 backdrop-blur-xl lg:hidden">
          <div className="mx-auto flex max-w-3xl items-stretch justify-between px-2 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5">
            {NAV.map(({ to, label, icon: Icon }) => {
              const active = isActive(to);
              return (
                <Link
                  key={to}
                  to={to}
                  onClick={handleTabClick(to)}
                  className={cn(
                    "flex min-h-[44px] flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-[0.66rem] font-medium transition-colors",
                    active ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  <Icon className={cn("h-[1.3rem] w-[1.3rem]", active && "stroke-[2.2]")} aria-hidden="true" />
                  {label}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </EyeControlProvider>
  );
}