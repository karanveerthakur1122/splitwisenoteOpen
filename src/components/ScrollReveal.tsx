import { memo } from "react";
import { motion } from "framer-motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Intersection-observer based scroll reveal.
 * Cards gain depth (opacity + scale) as they enter the viewport.
 * GPU-only: transform + opacity.
 */
const ScrollReveal = memo(({ children, className }: ScrollRevealProps) => {
  const reduced = useReducedMotion();

  if (reduced) return <div className={className}>{children}</div>;

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, scale: 0.96, y: 16 }}
      whileInView={{ opacity: 1, scale: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {children}
    </motion.div>
  );
});
ScrollReveal.displayName = "ScrollReveal";

export default ScrollReveal;
