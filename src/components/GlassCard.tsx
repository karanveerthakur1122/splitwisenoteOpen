import { memo, useRef, useCallback, useState } from "react";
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
  onTouchStart?: React.TouchEventHandler<HTMLDivElement>;
  onTouchEnd?: React.TouchEventHandler<HTMLDivElement>;
  onTouchMove?: React.TouchEventHandler<HTMLDivElement>;
  onTouchCancel?: React.TouchEventHandler<HTMLDivElement>;
  onPointerLeave?: React.PointerEventHandler<HTMLDivElement>;
  onContextMenu?: React.MouseEventHandler<HTMLDivElement>;
}

const GlassCard = memo(({
  children,
  className,
  onClick,
  style,
  enableTilt = true,
  enableHoverLift = true,
  index = 0,
  onPointerLeave,
  ...props
}: GlassCardProps) => {
  const reduced = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const [isHovering, setIsHovering] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const isHovered = useMotionValue(0);

  const rawRotateX = useTransform(mouseY, [-0.5, 0.5], reduced ? [0, 0] : [3, -3]);
  const rawRotateY = useTransform(mouseX, [-0.5, 0.5], reduced ? [0, 0] : [-3, 3]);
  const rotateX = useSpring(rawRotateX, SPRING.default);
  const rotateY = useSpring(rawRotateY, SPRING.default);

  const highlightX = useTransform(mouseX, [-0.5, 0.5], ["30%", "70%"]);
  const highlightY = useTransform(mouseY, [-0.5, 0.5], ["20%", "80%"]);
  const highlightGradient = useTransform(
    [highlightX, highlightY] as any,
    ([x, y]: [string, string]) =>
      `radial-gradient(circle at ${x} ${y}, rgba(255,255,255,0.1) 0%, transparent 60%)`
  );
  const highlightOpacity = useSpring(isHovered, { stiffness: 200, damping: 20 });

  // Only track pointer when hovered — skip expensive calculations when idle
  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (reduced || !enableTilt || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  }, [reduced, enableTilt, mouseX, mouseY]);

  const handlePointerEnter = useCallback(() => {
    setIsHovering(true);
    isHovered.set(1);
  }, [isHovered]);

  const handlePointerLeaveInternal = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    setIsHovering(false);
    isHovered.set(0);
    mouseX.set(0);
    mouseY.set(0);
    onPointerLeave?.(e);
  }, [isHovered, mouseX, mouseY, onPointerLeave]);

  const delay = reduced ? 0 : Math.min(index * 0.035, 0.3);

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
        willChange: isHovering ? "transform" : "auto",
      }}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay,
        duration: reduced ? 0.1 : 0.3,
        ease: [0.16, 1, 0.3, 1],
      }}
      whileHover={
        enableHoverLift && !reduced
          ? { y: -3, scale: 1.01, transition: { type: "spring", ...SPRING.default } }
          : undefined
      }
      whileTap={{ scale: 0.97, transition: { type: "spring", ...SPRING.tap } }}
      onPointerMove={isHovering ? handlePointerMove : undefined}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeaveInternal}
      onClick={onClick}
      {...props}
    >
      {enableTilt && !reduced && (
        <motion.div
          className="absolute inset-0 rounded-[inherit] pointer-events-none z-[2]"
          style={{
            background: highlightGradient,
            opacity: highlightOpacity,
          }}
        />
      )}
      {children}
    </motion.div>
  );
});
GlassCard.displayName = "GlassCard";

export default GlassCard;
