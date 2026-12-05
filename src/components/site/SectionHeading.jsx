import { Reveal } from "./Reveal";
import { cn } from "@/lib/utils";

export function SectionHeading({ eyebrow, title, description, align = "center", className = "" }) {
  return (
    <Reveal className={cn("max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      {eyebrow ? (
        <span className="inline-flex items-center rounded-full border border-border/70 bg-card px-4 py-1.5 text-[0.78rem] font-semibold text-primary">
          {eyebrow}
        </span>
      ) : null}
      <h2 className="mt-4 text-[1.8rem] font-semibold leading-[1.25] tracking-tight sm:text-[2.35rem]">{title}</h2>
      {description ? (
        <p className="mt-4 text-[1rem] leading-relaxed text-muted-foreground sm:text-[1.06rem]">{description}</p>
      ) : null}
    </Reveal>
  );
}