import { useRef, useCallback, useEffect } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/**
 * Subtle parallax shift on the body background gradient
 * following pointer position. GPU-only — uses CSS custom properties.
 */
export function useParallaxBackground() {
  const reduced = useReducedMotion();
  const rafId = useRef<number>(0);

  const handlePointerMove = useCallback((e: PointerEvent) => {
    if (reduced) return;
    cancelAnimationFrame(rafId.current);
    rafId.current = requestAnimationFrame(() => {
      const x = (e.clientX / window.innerWidth - 0.5) * 2; // -1 to 1
      const y = (e.clientY / window.innerHeight - 0.5) * 2;
      document.documentElement.style.setProperty("--parallax-x", `${x * 10}px`);
      document.documentElement.style.setProperty("--parallax-y", `${y * 10}px`);
    });
  }, [reduced]);

  useEffect(() => {
    if (reduced) return;
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      cancelAnimationFrame(rafId.current);
    };
  }, [handlePointerMove, reduced]);
}
