import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useTransform, animate, useDragControls } from "framer-motion";
import { StickyNote, LogOut, Archive, Star, Users, X, Menu, Trash2, Settings, CodeSquare } from "lucide-react";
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

  const dragControls = useDragControls();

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
    { id: "trash", label: "Trash", icon: Trash2 },
    { id: "settings", label: "Settings", icon: Settings },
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
        drag="x"
        dragControls={dragControls}
        dragListener={isOpen}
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

        {/* Sign out and Developer Footer */}
        <div className="relative z-10 p-3 border-t border-white/8 space-y-1">
          <motion.button
            onClick={() => { signOut(); closeDrawer(); }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-destructive/80 hover:bg-destructive/8 hover:text-destructive transition-colors"
            whileTap={{ scale: 0.97 }}
          >
            <LogOut className="h-[18px] w-[18px]" />
            <span>Sign out</span>
          </motion.button>
          
          {/* Developer Profile Section */}
          <a
            href="https://github.com/karanveerthakur1122"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-muted-foreground hover:bg-white/6 hover:text-foreground transition-colors group"
          >
            <CodeSquare className="h-[18px] w-[18px] group-hover:text-primary transition-colors" />
            <div className="flex flex-col items-start gap-0.5 min-w-0">
              <span className="text-[11px] leading-none opacity-80 uppercase tracking-widest font-semibold">Developer</span>
              <span className="truncate w-full leading-none">karanveerthakur1122</span>
            </div>
          </a>
        </div>
      </motion.nav>

      {/* Invisible edge swipe trigger */}
      {!isOpen && (
        <div 
          className="fixed left-0 top-0 bottom-0 w-8 z-40 touch-none"
          onPointerDown={(e) => dragControls.start(e)}
        />
      )}

      {/* Floating menu trigger (always visible when closed) */}
      {!isOpen && (
        <motion.button
          className="fixed top-[22px] left-4 z-40 glass-button p-2 rounded-full flex"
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
