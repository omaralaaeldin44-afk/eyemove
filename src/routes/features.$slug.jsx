import { createFileRoute, Link, notFound, useRouter } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronRight, Info, MousePointerClick } from "lucide-react";
import { Image } from "@/components/ui/image";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Reveal } from "@/components/site/Reveal";
import { getFeature, relatedFeatures } from "@/lib/features";

export const Route = createFileRoute("/features/$slug")({
  loader: ({ params }) => {
    const feature = getFeature(params.slug);
    if (!feature) throw notFound();
    return { feature, related: relatedFeatures(params.slug) };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `EyeMove — ${loaderData?.feature?.title ?? "ميزة"}` },
      { name: "description", content: loaderData?.feature?.summary ?? "" },
    ],
  }),
  component: FeaturePage,
});

function BackBar() {
  const router = useRouter();

  const goBack = () => {
    if (router.history.canGoBack) router.history.back();
    else router.navigate({ to: "/" });
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <button
        type="button"
        onClick={goBack}
        className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-5 py-3 text-[0.9rem] font-semibold text-foreground transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
        رجوع للصفحة السابقة
      </button>
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-[0.85rem] font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        الرئيسية
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}

function FeaturePage() {
  const { feature, related } = Route.useLoaderData();

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <BackBar />

        <div className="mt-7 grid items-start gap-8 lg:grid-cols-[0.95fr_1.05fr]">
          <Reveal>
            <Link
              to={feature.cta.to}
              hash={feature.cta.hash}
              className="group relative block overflow-hidden rounded-[1.8rem] border border-border/70 bg-card shadow-[0_35px_70px_-50px_rgba(10,45,45,0.6)] transition-transform active:scale-[0.99]"
            >
              <Image src={feature.image} alt={feature.title} className="aspect-[4/3] w-full" />
              <span className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-2 rounded-2xl bg-card/95 px-4 py-3 text-[0.85rem] font-semibold text-foreground shadow-sm backdrop-blur transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <MousePointerClick className="h-4 w-4" aria-hidden="true" />
                {feature.cta.label}
              </span>
            </Link>
          </Reveal>

          <div>
            <span className="inline-flex items-center rounded-full border border-primary/15 bg-primary/5 px-4 py-1.5 text-[0.78rem] font-semibold text-primary">
              {feature.kind}
            </span>
            <h1 className="mt-4 text-[2rem] font-semibold leading-tight sm:text-[2.4rem]">{feature.title}</h1>
            <p className="mt-3 text-[1rem] leading-relaxed text-muted-foreground">{feature.summary}</p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                to={feature.cta.to}
                hash={feature.cta.hash}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-7 py-4 text-[0.95rem] font-semibold text-primary-foreground shadow-[0_18px_35px_-22px_hsl(var(--primary))] transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
              >
                {feature.cta.label}
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </Link>
              <Link
                to="/"
                hash="control"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-border bg-card px-7 py-4 text-[0.95rem] font-semibold text-foreground transition-colors hover:bg-secondary"
              >
                كل الميزات
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        <section className="mt-12">
          <h2 className="text-[1.35rem] font-semibold sm:text-[1.6rem]">كيف تستخدمها خطوة بخطوة</h2>
          <ol className="mt-5 grid gap-3 sm:grid-cols-2">
            {feature.steps.map((step, index) => (
              <li
                key={step.title}
                className="flex items-start gap-4 rounded-2xl border border-border/70 bg-card p-4 sm:p-5"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 font-heading text-base font-semibold text-primary">
                  {index + 1}
                </span>
                <div>
                  <p className="text-[1rem] font-semibold">{step.title}</p>
                  <p className="mt-1 text-[0.92rem] leading-relaxed text-muted-foreground">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-6 flex items-start gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-5">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <p className="text-[0.9rem] leading-relaxed text-foreground/85">{feature.note}</p>
        </section>

        {related.length > 0 ? (
          <section className="mt-12">
            <h2 className="text-[1.2rem] font-semibold">ميزات مرتبطة</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {related.map((item) => (
                <Link
                  key={item.slug}
                  to="/features/$slug"
                  params={{ slug: item.slug }}
                  className="group flex items-center gap-3 rounded-2xl border border-border/70 bg-card p-3 transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-secondary/50">
                    <Image src={item.image} alt={item.title} className="h-full w-full" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[0.95rem] font-semibold leading-snug">{item.title}</span>
                    <span className="mt-0.5 flex items-center gap-1 text-[0.75rem] text-primary">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      تفاصيل الميزة
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <div className="mt-12">
          <BackBar />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}