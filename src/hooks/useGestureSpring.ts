/** Shared spring configs for the gesture system */
export const SPRING = {
  /** Standard interaction spring */
  default: { stiffness: 300, damping: 30, mass: 0.8 },
  /** Snappy tap feedback */
  tap: { stiffness: 400, damping: 28 },
  /** Swipe snap-back */
  swipe: { stiffness: 300, damping: 24 },
  /** Soft panel motion */
  panel: { stiffness: 200, damping: 26, mass: 1 },
  /** Dismiss threshold */
  dismiss: { stiffness: 250, damping: 28 },
} as const;

export const DRAG_THRESHOLD = 80;
export const DISMISS_THRESHOLD = 120;
