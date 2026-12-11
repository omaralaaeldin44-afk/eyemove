import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Eye, Menu, X } from "lucide-react";

const NAV = [
  { hash: "top", label: "الرئيسية" },
  { hash: "how", label: "كيف يعمل" },
  { hash: "control", label: "التحكم" },
  { hash: "try", label: "تجربة EyeMove" },
  { hash: "help", label: "المساعدة" },
  { hash: "about", label: "حول المشروع" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="cinematic-site-header sticky top-0 z-40 border-b border-border/60 bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="mx-auto flex h-[4.6rem] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" hash="top" className="flex items-center gap-3">
          <span className="cinematic-logo-mark grid h-11 w-11 place-items-center rounded-2xl text-primary-foreground shadow-sm">
            <Eye className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="leading-none">
            <span className="block font-heading text-lg font-semibold">EyeMove</span>
            <span className="mt-1 block text-[0.7rem] text-muted-foreground">هاتفك بدون لمس</span>
          </span>
        </Link>

        <nav aria-label="التنقل الرئيسي" className="hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.hash}
              to="/"
              hash={item.hash}
              className="rounded-full px-3.5 py-2 text-[0.9rem] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/app"
            className="hidden items-center gap-2 rounded-full bg-primary px-5 py-3 text-[0.9rem] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 sm:inline-flex"
          >
            ابدأ التجربة
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="site-mobile-nav"
            aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
            className="grid h-11 w-11 place-items-center rounded-2xl border border-border bg-card text-foreground transition-transform active:scale-95 lg:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <div id="site-mobile-nav" className="border-t border-border/60 bg-background/95 px-4 pb-5 pt-3 lg:hidden">
          <nav className="grid gap-1" aria-label="التنقل على الهاتف">
            {NAV.map((item) => (
              <Link
                key={item.hash}
                to="/"
                hash={item.hash}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-3 text-base font-medium text-foreground transition-colors hover:bg-secondary"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <Link
            to="/app"
            className="mt-3 flex items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3.5 text-base font-semibold text-primary-foreground"
          >
            ابدأ التجربة
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </header>
  );
}