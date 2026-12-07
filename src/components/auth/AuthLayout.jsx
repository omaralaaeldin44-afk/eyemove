import { Image } from "@/components/ui/image";
import { IMAGES } from "@/components/site/images";

// Full-screen card shared by the auth pages; it sets its own color tokens so it stays readable under any theme.
export function AuthLayout({ icon: Icon, title, subtitle, footer, children }) {
  return (
    <div className="min-h-screen bg-background px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] text-foreground sm:pt-[max(2rem,env(safe-area-inset-top))]">
      <div className="mx-auto grid w-full max-w-5xl items-center gap-5 lg:grid-cols-[0.95fr_1.05fr] lg:gap-10">
        <section className="cinematic-auth-art p-5 sm:p-7 lg:min-h-[36rem]" aria-labelledby="auth-visual-title">
          <Image src={IMAGES.hero} alt="" className="h-full w-full object-cover" />
          <div className="relative z-10 flex h-full min-h-[8rem] flex-col justify-end text-white sm:min-h-[10rem] lg:min-h-[31rem]">
            <span className="mb-3 inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-black/20 px-3 py-1.5 text-xs font-semibold backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-brand shadow-[0_0_12px_hsl(var(--brand))]" />
              تقنية مساعدة • EVEMOVE
            </span>
            <h2 id="auth-visual-title" className="max-w-sm text-xl font-semibold leading-snug sm:text-2xl">
              نظرة واحدة تفتح لك طريقًا جديدًا للتواصل.
            </h2>
            <p className="mt-2 hidden max-w-sm text-sm leading-relaxed text-white/75 lg:block">
              تحكم في هاتفك بعينيك أو بحركة رأسك، وصمّم تجربتك بما يناسبك.
            </p>
          </div>
          <span aria-hidden="true" className="cinematic-auth-art__orbit" />
        </section>

        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 text-center">
            <div className="cinematic-logo-mark mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl">
              <Icon className="h-7 w-7 text-primary-foreground" aria-hidden="true" />
            </div>
            {title && <h1 className="text-3xl font-bold tracking-tight">{title}</h1>}
            {subtitle && <p className="mt-2 text-muted-foreground">{subtitle}</p>}
          </div>
          <div className="rounded-[1.65rem] border border-border/80 bg-card/90 p-6 text-card-foreground shadow-[0_30px_75px_-48px_hsl(220_60%_3%_/_0.8)] backdrop-blur-xl sm:p-8">
            {children}
          </div>
          {footer && <p className="mt-6 text-center text-sm text-muted-foreground">{footer}</p>}
        </div>
      </div>
    </div>
  );
}