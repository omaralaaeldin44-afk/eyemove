import { useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { Image } from "@/components/ui/image";
import { IMAGES } from "@/components/site/images";

const PAGE_ART = {
  "/communicate": IMAGES.smile,
  "/control": IMAGES.eye,
  "/emergency": IMAGES.emergency,
  "/contacts": IMAGES.phone,
  "/medical": IMAGES.face,
  "/apps": IMAGES.keyboard,
  "/settings": IMAGES.head,
  "/calibration": IMAGES.eye,
};

export function PageHeader({ title, subtitle, back = "/app", action }) {
  const router = useRouter();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const art = PAGE_ART[pathname] || IMAGES.hero;

  // رجوع حقيقي في تاريخ التنقل، وإلا فإلى المسار الافتراضي.
  const goBack = () => {
    const canGoBack =
      typeof router.history.canGoBack === "function" ? router.history.canGoBack() : router.history.length > 1;
    if (canGoBack) router.history.back();
    else navigate({ to: back });
  };

  return (
    <header className="cinematic-page-header mb-6">
      <div aria-hidden="true" className="cinematic-page-header__art">
        <Image src={art} alt="" className="h-full w-full object-cover" />
      </div>
      <div aria-hidden="true" className="cinematic-page-header__veil" />
      <div aria-hidden="true" className="cinematic-page-header__orbit" />
      <div className="relative z-10 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="max-w-[76%]">
            <button
              type="button"
              onClick={goBack}
              className="mb-2 inline-flex min-h-[40px] items-center gap-1 rounded-full border border-border/70 bg-background/60 px-3 text-xs font-medium text-muted-foreground backdrop-blur transition-colors hover:text-foreground"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              رجوع
            </button>
            <p className="mb-1 flex items-center gap-2 text-[0.68rem] font-semibold tracking-wide text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-brand shadow-[0_0_12px_hsl(var(--brand))]" />
              EyeMove <span className="text-muted-foreground">/</span> تجربة مساعدة ذكية
            </p>
            <h1 className="text-[1.55rem] font-semibold leading-tight sm:text-3xl">{title}</h1>
            {subtitle && <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-muted-foreground">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      </div>
    </header>
  );
}