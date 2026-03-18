/** Shared spring configs for the gesture system */
export const SPRING = {
  /** Standard interaction spring - tight and fast */
  default: { stiffness: 450, damping: 30, mass: 0.8 },
  /** Snappy tap feedback - extremely fast bounce */
  tap: { stiffness: 600, damping: 25, mass: 0.5 },
  /** Swipe snap-back - quick return */
  swipe: { stiffness: 400, damping: 26 },
  /** Soft panel motion - fluid but responsive */
  panel: { stiffness: 350, damping: 32, mass: 0.9 },
  /** Dismiss threshold */
  dismiss: { stiffness: 300, damping: 28 },
} as const;

export const DRAG_THRESHOLD = 80;
export const DISMISS_THRESHOLD = 120;
