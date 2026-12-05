import { motion, useReducedMotion } from "framer-motion";
import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

/** صورة توضيحية تطفو بلطف — حركة بطيئة جدًا ومريحة للعين. */
export default function FloatingImage({ src, alt = "", className, delay = 0 }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={cn("overflow-hidden rounded-[1.25rem] border border-white/15 bg-secondary/40", className)}
      animate={reduce ? undefined : { y: [0, -8, 0] }}
      transition={reduce ? undefined : { duration: 7, repeat: Infinity, ease: "easeInOut", delay }}
    >
      <Image src={src} alt={alt} className="h-full w-full" />
    </motion.div>
  );
}