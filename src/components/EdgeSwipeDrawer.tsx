import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useMotionValue, useTransform, animate } from "framer-motion";
import { StickyNote, LogOut, Archive, Star, Users, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { SPRING } from "@/hooks/useGestureSpring";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const EDGE_ZONE = 24; // px from left edge to start detecting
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
  const overlayOpacity = useTransform(drawerX, [-DRAWER_WIDTH, 0], [0, 0.5]);

  // Edge swipe detection
  const touchStartRef = useRef<{ x: number; y: number; inEdge: boolean }>({ x: 0, y: 0, inEdge: false });
  const isDraggingRef = useRef(false);

  useEffect(() => {
    if (reducedMotion) return;

    const handleTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch.clientX <= EDGE_ZONE && !isOpen) {
        touchStartRef.current = { x: touch.clientX, y: touch.clientY, inEdge: true };
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!touchStartRef.current.inEdge || isOpen) return;
      const touch = e.touches[0];
      const dx = touch.clientX - touchStartRef.current.x;
      const dy = Math.abs(touch.clientY - touchStartRef.current.y);

      // Must be more horizontal than vertical
      if (dy > dx && !isDraggingRef.current) {
        touchStartRef.current.inEdge = false;
        return;
      }

      if (dx > 10) {
        isDraggingRef.current = true;
        const x = Math.min(0, -DRAWER_WIDTH + dx);
        drawerX.set(x);
      }
    };

    const handleTouchEnd = () => {
      if (!isDraggingRef.current) {
        touchStartRef.current.inEdge = false;
        return;
      }

      isDraggingRef.current = false;
      touchStartRef.current.inEdge = false;

      const currentX = drawerX.get();
      if (currentX > -DRAWER_WIDTH + OPEN_THRESHOLD) {
        openDrawer();
      } else {
        closeDrawer();
      }
    };

    document.addEventListener("touchstart", handleTouchStart, { passive: true });
    document.addEventListener("touchmove", handleTouchMove, { passive: true });
    document.addEventListener("touchend", handleTouchEnd, { passive: true });

    return () => {
      document.removeEventListener("touchstart", handleTouchStart);
      document.removeEventListener("touchmove", handleTouchMove);
      document.removeEventListener("touchend", handleTouchEnd);
    };
  }, [isOpen, reducedMotion, drawerX]);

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

  const handleDragEnd = useCallback((_: any, info: { offset: { x: number }; velocity: { x: number } }) => {
    if (info.offset.x < -60 || info.velocity.x < -300) {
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
      {/* Edge hint — thin strip on left */}
      {!isOpen && (
        <div
          className="fixed left-0 top-0 bottom-0 w-1 z-40 bg-primary/10 rounded-r-full opacity-0 hover:opacity-100 transition-opacity duration-300"
          onPointerDown={openDrawer}
        />
      )}

      {/* Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="fixed inset-0 z-40 bg-black"
            style={{ opacity: overlayOpacity }}
            initial={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
          />
        )}
      </AnimatePresence>

      {/* Drawer panel */}
      <motion.nav
        className="fixed left-0 top-0 bottom-0 z-50 glass-modal flex flex-col"
        style={{
          x: drawerX,
          width: DRAWER_WIDTH,
          willChange: "transform",
        }}
        drag={isOpen ? "x" : false}
        dragConstraints={{ left: -DRAWER_WIDTH, right: 0 }}
        dragElastic={0.05}
        onDragEnd={handleDragEnd}
        dragSnapToOrigin={false}
      >
        {/* Drag handle */}
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-12 rounded-l-full bg-foreground/15" />

        {/* User profile area */}
        <div className="p-5 pb-3 border-b border-white/10">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarFallback className="bg-primary/20 text-primary font-semibold">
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
              className="glass-button p-1.5 rounded-full opacity-60 hover:opacity-100 transition-opacity"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
                activeSection === item.id
                  ? "bg-primary/15 text-primary font-medium"
                  : "text-foreground/70 hover:bg-accent/50 hover:text-foreground"
              }`}
            >
              <item.icon className="h-4.5 w-4.5 shrink-0" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {/* Sign out */}
        <div className="p-3 border-t border-white/10">
          <button
            onClick={() => { signOut(); closeDrawer(); }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-destructive hover:bg-destructive/10 transition-colors"
          >
            <LogOut className="h-4.5 w-4.5" />
            <span>Sign out</span>
          </button>
        </div>
      </motion.nav>
    </>
  );
};

export default EdgeSwipeDrawer;
