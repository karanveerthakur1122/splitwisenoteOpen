import { memo, useRef, useCallback } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { cn } from "@/lib/utils";
import { SPRING } from "@/hooks/useGestureSpring";
import { useReducedMotion } from "@/hooks/useReducedMotion";

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  style?: React.CSSProperties;
  enableTilt?: boolean;
  enableHoverLift?: boolean;
  index?: number;
}

/**
 * GPU-accelerated glass card with hover lift, pointer tilt, and tap feedback.
 * All animations use transform + opacity only.
 */
const GlassCard = memo(({
  children,
  className,
  onClick,
  style,
  enableTilt = true,
  enableHoverLift = true,
  index = 0,
}: GlassCardProps) => {
  const reduced = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);

  // Motion values for pointer tracking (no re-renders)
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const isHovered = useMotionValue(0);

  // Spring-smoothed tilt
  const rotateX = useSpring(
    useTransform(mouseY, [-0.5, 0.5], reduced ? [0, 0] : [3, -3]),
    SPRING.default
  );
  const rotateY = useSpring(
    useTransform(mouseX, [-0.5, 0.5], reduced ? [0, 0] : [-3, 3]),
    SPRING.default
  );

  // Highlight position
  const highlightX = useTransform(mouseX, [-0.5, 0.5], ["30%", "70%"]);
  const highlightY = useTransform(mouseY, [-0.5, 0.5], ["20%", "80%"]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (reduced || !enableTilt || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  }, [reduced, enableTilt, mouseX, mouseY]);

  const handlePointerEnter = useCallback(() => {
    isHovered.set(1);
  }, [isHovered]);

  const handlePointerLeave = useCallback(() => {
    isHovered.set(0);
    mouseX.set(0);
    mouseY.set(0);
  }, [isHovered, mouseX, mouseY]);

  return (
    <motion.div
      ref={cardRef}
      className={cn("cursor-pointer", className)}
      style={{
        ...style,
        rotateX: enableTilt && !reduced ? rotateX : 0,
        rotateY: enableTilt && !reduced ? rotateY : 0,
        transformPerspective: 800,
        transformStyle: "preserve-3d",
        willChange: "transform",
      }}
      initial={{ opacity: 0, scale: 0.95, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{
        delay: reduced ? 0 : Math.min(index * 0.04, 0.6),
        duration: reduced ? 0.15 : 0.3,
        ease: [0.2, 0.8, 0.2, 1],
      }}
      whileHover={
        enableHoverLift && !reduced
          ? {
              y: -4,
              scale: 1.01,
              transition: { type: "spring", ...SPRING.default },
            }
          : undefined
      }
      whileTap={{ scale: 0.97, transition: { type: "spring", ...SPRING.tap } }}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onClick={onClick}
    >
      {/* Dynamic highlight layer */}
      {enableTilt && !reduced && (
        <motion.div
          className="absolute inset-0 rounded-[inherit] pointer-events-none z-[2]"
          style={{
            background: useTransform(
              [highlightX, highlightY] as any,
              ([x, y]: [string, string]) =>
                `radial-gradient(circle at ${x} ${y}, rgba(255,255,255,0.12) 0%, transparent 60%)`
            ),
            opacity: useSpring(isHovered, { stiffness: 200, damping: 20 }),
          }}
        />
      )}
      {children}
    </motion.div>
  );
});
GlassCard.displayName = "GlassCard";

export default GlassCard;
