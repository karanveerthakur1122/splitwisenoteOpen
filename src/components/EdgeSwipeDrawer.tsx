import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { StickyNote, LogOut, Archive, Star, Users, X, Menu } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { SPRING } from "@/hooks/useGestureSpring";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const EDGE_ZONE = 20;
const DRAWER_WIDTH = 280;
const OPEN_THRESHOLD = 80;

interface EdgeSwipeDrawerProps {
  onNavigate?: (section: string) => void;
  activeSection?: string;
}

const EdgeSwipeDrawer = ({ onNavigate, activeSection = "all" }: EdgeSwipeDrawerProps) => {
  const { user, signOut } = useAuth();
  const reducedMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const drawerX = useMotionValue(-DRAWER_WIDTH);
  const overlayOpacity = useTransform(drawerX, [-DRAWER_WIDTH, 0], [0, 0.6]);

  // Stable open/close refs to avoid stale closures in touch handlers
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;

  const openDrawer = useCallback(() => {
    setIsOpen(true);
    animate(drawerX, 0, { type: "spring", ...SPRING.panel });
  }, [drawerX]);

  const closeDrawer = useCallback(() => {
    animate(drawerX, -DRAWER_WIDTH, {
      type: "spring",
      ...SPRING.panel,
      onComplete: () => setIsOpen(false),
    });
  }, [drawerX]);

  // Edge swipe detection via raw touch events
  const touchRef = useRef({ startX: 0, startY: 0, active: false, dragging: false });

  useEffect(() => {
    if (reducedMotion) return;

    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t.clientX <= EDGE_ZONE && !isOpenRef.current) {
        touchRef.current = { startX: t.clientX, startY: t.clientY, active: true, dragging: false };
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      const state = touchRef.current;
      if (!state.active || isOpenRef.current) return;
      const t = e.touches[0];
      const dx = t.clientX - state.startX;
      const dy = Math.abs(t.clientY - state.startY);

      // Reject vertical scrolls
      if (dy > dx * 1.2 && !state.dragging) {
        state.active = false;
        return;
      }

      if (dx > 8) {
        state.dragging = true;
        drawerX.set(Math.min(0, -DRAWER_WIDTH + dx));
      }
    };

    const onTouchEnd = () => {
      const state = touchRef.current;
      if (!state.dragging) {
        state.active = false;
        return;
      }
      state.active = false;
      state.dragging = false;

      if (drawerX.get() > -DRAWER_WIDTH + OPEN_THRESHOLD) {
        setIsOpen(true);
        animate(drawerX, 0, { type: "spring", ...SPRING.panel });
      } else {
        animate(drawerX, -DRAWER_WIDTH, { type: "spring", ...SPRING.panel });
      }
    };

    document.addEventListener("touchstart", onTouchStart, { passive: true });
    document.addEventListener("touchmove", onTouchMove, { passive: true });
    document.addEventListener("touchend", onTouchEnd, { passive: true });

    return () => {
      document.removeEventListener("touchstart", onTouchStart);
      document.removeEventListener("touchmove", onTouchMove);
      document.removeEventListener("touchend", onTouchEnd);
    };
  }, [reducedMotion, drawerX]);

  const handleDragEnd = useCallback((_: any, info: { offset: { x: number }; velocity: { x: number } }) => {
    if (info.offset.x < -50 || info.velocity.x < -200) {
      closeDrawer();
    } else {
      openDrawer();
    }
  }, [closeDrawer, openDrawer]);

  const handleNavClick = useCallback((section: string) => {
    onNavigate?.(section);
    closeDrawer();
  }, [onNavigate, closeDrawer]);

  const initials = user?.user_metadata?.full_name
    ?.split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase() || user?.email?.[0]?.toUpperCase() || "?";

  const navItems = [
    { id: "all", label: "All Notes", icon: StickyNote },
    { id: "pinned", label: "Pinned", icon: Star },
    { id: "shared", label: "Shared with Me", icon: Users },
    { id: "archived", label: "Archived", icon: Archive },
  ];

  return (
    <>
      {/* Overlay — always mounted, driven by motion value */}
      <motion.div
        className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm"
        style={{ opacity: overlayOpacity, pointerEvents: isOpen ? "auto" : "none" }}
        onClick={closeDrawer}
      />

      {/* Drawer panel */}
      <motion.nav
        className="fixed left-0 top-0 bottom-0 z-50 flex flex-col overflow-hidden"
        style={{
          x: drawerX,
          width: DRAWER_WIDTH,
          willChange: "transform",
        }}
        drag={isOpen ? "x" : false}
        dragConstraints={{ left: -DRAWER_WIDTH, right: 0 }}
        dragElastic={0.08}
        onDragEnd={handleDragEnd}
      >
        {/* Glass background */}
        <div className="absolute inset-0 glass-modal" />

        {/* Right edge drag handle */}
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-10 rounded-l-full bg-foreground/10" />

        {/* User profile */}
        <div className="relative z-10 p-5 pb-4 border-b border-white/8">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 ring-2 ring-primary/20">
              <AvatarFallback className="bg-primary/15 text-primary font-semibold text-sm">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">
                {user?.user_metadata?.full_name || "User"}
              </p>
              <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
            </div>
            <button
              onClick={closeDrawer}
              className="p-1.5 rounded-full hover:bg-white/8 transition-colors"
              aria-label="Close menu"
            >
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>
        </div>

        {/* Navigation items */}
        <div className="relative z-10 flex-1 p-3 space-y-0.5 overflow-y-auto">
          {navItems.map((item, i) => {
            const active = activeSection === item.id;
            return (
              <motion.button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
                  active
                    ? "bg-primary/12 text-primary font-medium"
                    : "text-foreground/70 hover:bg-white/6 hover:text-foreground"
                }`}
                initial={false}
                whileTap={{ scale: 0.97 }}
                transition={{ type: "spring", ...SPRING.tap }}
              >
                <item.icon className="h-[18px] w-[18px] shrink-0" />
                <span>{item.label}</span>
                {active && (
                  <motion.div
                    className="ml-auto h-1.5 w-1.5 rounded-full bg-primary"
                    layoutId="nav-indicator"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Sign out */}
        <div className="relative z-10 p-3 border-t border-white/8">
          <motion.button
            onClick={() => { signOut(); closeDrawer(); }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-destructive/80 hover:bg-destructive/8 hover:text-destructive transition-colors"
            whileTap={{ scale: 0.97 }}
          >
            <LogOut className="h-[18px] w-[18px]" />
            <span>Sign out</span>
          </motion.button>
        </div>
      </motion.nav>

      {/* Floating menu trigger (always visible when closed) */}
      {!isOpen && (
        <motion.button
          className="fixed top-[22px] left-4 z-30 glass-button p-2 rounded-full md:hidden"
          onClick={openDrawer}
          whileTap={{ scale: 0.9 }}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, type: "spring", ...SPRING.default }}
          aria-label="Open menu"
        >
          <Menu className="h-4.5 w-4.5 text-foreground/70" />
        </motion.button>
      )}
    </>
  );
};

export default EdgeSwipeDrawer;
