import { Link } from "@tanstack/react-router";
import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

export function ActionTile({ to, label, hint, icon: Icon, image, tone = "default" }) {
  return (
    <Link
      to={to}
      className={cn(
        "tile-surface group flex h-full flex-col justify-between gap-4 p-4 transition-transform duration-200 active:scale-[0.985] sm:p-5",
        tone === "alert" && "border-destructive/25 bg-destructive/[0.04]",
      )}
    >
      {image ? (
        <span className="block h-16 w-16 overflow-hidden rounded-2xl border border-border/60 bg-secondary">
          <Image
            src={image}
            alt=""
            className="h-full w-full transition-transform duration-500 group-hover:scale-110"
          />
        </span>
      ) : (
        <span
          className={cn(
            "grid h-11 w-11 place-items-center rounded-2xl bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground",
            tone === "alert" && "bg-destructive/10 text-destructive group-hover:bg-destructive group-hover:text-destructive-foreground",
          )}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      )}
      <span className="block">
        <span className="block font-heading text-[0.95rem] font-semibold leading-tight">{label}</span>
        <span className="mt-1 block text-xs leading-snug text-muted-foreground">{hint}</span>
      </span>
    </Link>
  );
}