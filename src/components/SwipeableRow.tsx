import { memo, useRef } from "react";
import { motion, useMotionValue, useTransform, useAnimationControls, PanInfo } from "framer-motion";
import { Trash2 } from "lucide-react";
import { SPRING, DRAG_THRESHOLD } from "@/hooks/useGestureSpring";
import { useReducedMotion } from "@/hooks/useReducedMotion";

interface SwipeableRowProps {
  children: React.ReactNode;
  onSwipeAction?: () => void;
  actionLabel?: string;
}

/**
 * Horizontal swipe-to-reveal action row.
 * GPU-only transforms, no layout thrashing.
 */
const SwipeableRow = memo(({ children, onSwipeAction, actionLabel = "Delete" }: SwipeableRowProps) => {
  const reduced = useReducedMotion();
  const controls = useAnimationControls();
  const x = useMotionValue(0);
  const actionOpacity = useTransform(x, [0, -DRAG_THRESHOLD], [0, 1]);
  const actionScale = useTransform(x, [0, -DRAG_THRESHOLD], [0.6, 1]);
  const triggered = useRef(false);

  const handleDragEnd = (_: any, info: PanInfo) => {
    if (triggered.current) return;
    if (info.offset.x < -DRAG_THRESHOLD && onSwipeAction) {
      triggered.current = true;
      controls.start({
        x: -200,
        opacity: 0,
        transition: { type: "spring", ...SPRING.swipe },
      });
      setTimeout(() => onSwipeAction(), 180);
    } else {
      controls.start({ x: 0, transition: { type: "spring", ...SPRING.swipe } });
    }
  };

  if (reduced) return <>{children}</>;

  return (
    <div className="relative overflow-hidden rounded-xl">
      {/* Action background */}
      <motion.div
        className="absolute inset-0 flex items-center justify-end pr-5 bg-destructive/15 rounded-xl"
        style={{ opacity: actionOpacity }}
      >
        <motion.div className="flex items-center gap-2 text-destructive" style={{ scale: actionScale }}>
          <Trash2 className="h-4 w-4" />
          <span className="text-xs font-medium">{actionLabel}</span>
        </motion.div>
      </motion.div>

      {/* Swipeable content */}
      <motion.div
        style={{ x, willChange: "transform" }}
        animate={controls}
        drag="x"
        dragConstraints={{ left: -120, right: 0 }}
        dragElastic={0.12}
        onDragEnd={handleDragEnd}
        className="relative z-10"
      >
        {children}
      </motion.div>
    </div>
  );
});
SwipeableRow.displayName = "SwipeableRow";

export default SwipeableRow;
