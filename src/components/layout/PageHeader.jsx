import { useNavigate, useRouter } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

export function PageHeader({ title, subtitle, back = "/app", action }) {
  const router = useRouter();
  const navigate = useNavigate();

  // رجوع حقيقي في تاريخ التنقل، وإلا فإلى المسار الافتراضي.
  const goBack = () => {
    const canGoBack =
      typeof router.history.canGoBack === "function" ? router.history.canGoBack() : router.history.length > 1;
    if (canGoBack) router.history.back();
    else navigate({ to: back });
  };

  return (
    <header className="mb-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={goBack}
            className="mb-2 inline-flex min-h-[44px] items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            رجوع
          </button>
          <h1 className="text-[1.6rem] font-semibold leading-tight sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </div>
    </header>
  );
}