import { Link } from "@tanstack/react-router";
import { ArrowLeft, Eye } from "lucide-react";

const SITE_LINKS = [
  { hash: "how", label: "كيف يعمل" },
  { hash: "control", label: "طرق التحكم" },
  { hash: "try", label: "تجربة EVEMOVE" },
  { hash: "privacy", label: "الخصوصية" },
];

const APP_LINKS = [
  { to: "/app", label: "لوحة التحكم" },
  { to: "/control", label: "جلسة التحكم" },
  { to: "/communicate", label: "لوحة التواصل" },
  { to: "/emergency", label: "الطوارئ" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 bg-background">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary text-primary-foreground">
              <Eye className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="leading-none">
              <span className="block font-heading text-lg font-semibold">EVEMOVE</span>
              <span className="mt-1 block text-[0.7rem] text-muted-foreground">هاتفك بدون لمس</span>
            </span>
          </div>
          <p className="mt-5 max-w-sm text-[0.9rem] leading-relaxed text-muted-foreground">
            نظام تحكم بالهاتف بالعين وحركة الوجه، صُمم ليكون واضحًا ومريحًا لمن يحتاج إلى استخدام الهاتف دون لمس.
          </p>
          <Link
            to="/app"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
          >
            ابدأ التجربة
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <nav aria-label="أقسام الموقع">
          <h2 className="text-sm font-semibold">الموقع</h2>
          <ul className="mt-4 space-y-2.5">
            {SITE_LINKS.map((link) => (
              <li key={link.hash}>
                <Link
                  to="/"
                  hash={link.hash}
                  className="text-[0.9rem] text-muted-foreground transition-colors hover:text-foreground"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="التطبيق">
          <h2 className="text-sm font-semibold">التطبيق</h2>
          <ul className="mt-4 space-y-2.5">
            {APP_LINKS.map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className="text-[0.9rem] text-muted-foreground transition-colors hover:text-foreground"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="border-t border-border/60 py-6">
        <p className="mx-auto max-w-6xl px-4 text-center text-[0.78rem] text-muted-foreground sm:px-6">
          © 2026 EVEMOVE — تقنية مساعدة للتحكم بالهاتف بدون لمس.
        </p>
      </div>
    </footer>
  );
}