import { motion, useReducedMotion } from "framer-motion";

/** ظهور هادئ للعناصر — يُلغى تلقائيًا لمن يفضّل تقليل الحركة. */
export default function FadeIn({ children, delay = 0, y = 12, className }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}