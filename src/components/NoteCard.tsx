import { useState, memo, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { Pin, Trash2, Archive, ArchiveRestore, UserPlus, Users, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Note } from "@/hooks/useNotes";
import type { Expense } from "@/stores/expenseStore";
import NoteExpensePreview from "./NoteExpensePreview";
import { useAuth } from "@/hooks/useAuth";
import GlassCard from "./GlassCard";
import { SPRING } from "@/hooks/useGestureSpring";
import { useReducedMotion } from "@/hooks/useReducedMotion";

interface NoteCardProps {
  note: Note;
  onUpdate: (id: string, updates: Partial<Note>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onRestore?: (id: string) => Promise<void>;
  isTrashView?: boolean;
  isArchiveView?: boolean;
  onClick: (note: Note) => void;
  onShare?: (note: Note) => void;
  expenses?: Expense[];
  profileMap?: Record<string, string>;
  index?: number;
  compact?: boolean;
}

/** Tap-responsive icon button with spring physics */
const GlassIconButton = memo(({ children, className, ...props }: React.ComponentProps<typeof Button>) => {
  const reduced = useReducedMotion();
  return (
    <motion.div
      whileTap={reduced ? undefined : { scale: 0.85, transition: { type: "spring", ...SPRING.tap } }}
      className="inline-flex"
    >
      <Button {...props} className={className}>
        {children}
      </Button>
    </motion.div>
  );
});
GlassIconButton.displayName = "GlassIconButton";

const NoteCard = memo(({ note, onUpdate, onDelete, onRestore, isTrashView = false, isArchiveView = false, onClick, onShare, expenses = [], profileMap = {}, index = 0, compact = false }: NoteCardProps) => {
  const [hovered, setHovered] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const cardContentRef = useRef<HTMLDivElement>(null);
  const archiveBgRef = useRef<HTMLDivElement>(null);
  const deleteBgRef = useRef<HTMLDivElement>(null);

  const isDragging = useRef(false);
  const startX = useRef(0);
  const startY = useRef(0);
  const currentX = useRef(0);
  const isHorizontalSwipe = useRef<boolean | null>(null);

  const timerRef = useRef<NodeJS.Timeout>();
  const isLongPress = useRef(false);
  const touchStartPos = useRef<{ x: number; y: number } | null>(null);
  const { user } = useAuth();

  const isOwner = note.user_id === user?.id;
  const isShared = !isOwner;

  const isTouchDevice = useRef(false);

  const handlePointerEnter = useCallback(() => {
    if (!isTouchDevice.current) setHovered(true);
  }, []);

  const handlePointerLeave = useCallback(() => {
    if (!isTouchDevice.current) setHovered(false);
  }, []);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    isTouchDevice.current = true;
    isLongPress.current = false;
    touchStartPos.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    
    timerRef.current = setTimeout(() => {
      isLongPress.current = true;
      setHovered((prev) => !prev); // Toggle the menu on hold
      if (typeof window !== "undefined" && window.navigator?.vibrate) {
        window.navigator.vibrate(50);
      }
    }, 500); // 500ms tap and hold
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!touchStartPos.current) return;
    const dx = Math.abs(e.touches[0].clientX - touchStartPos.current.x);
    const dy = Math.abs(e.touches[0].clientY - touchStartPos.current.y);
    if (dx > 10 || dy > 10) {
      if (timerRef.current) clearTimeout(timerRef.current);
      touchStartPos.current = null;
    }
  }, []);

  const handleTouchEndOrCancel = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    touchStartPos.current = null;
  }, []);

  const handleClick = useCallback((e?: React.MouseEvent) => {
    if (isLongPress.current) {
      isLongPress.current = false;
      return; 
    }
    // Bail if the click landed on a button/anchor — let the button's own handler run
    const target = e?.target as HTMLElement | undefined;
    if (target?.closest("button") || target?.closest("a")) {
      return;
    }
    if (Math.abs(currentX.current) > 5) {
      e?.preventDefault();
      e?.stopPropagation();
      return;
    }
    setHovered(false);
    onClick(note);
  }, [onClick, note]);

  const SWIPE_THRESHOLD = 120;

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a')) return;

    if (cardContentRef.current) {
      cardContentRef.current.style.transition = "none";
    }

    isDragging.current = true;
    startX.current = e.clientX;
    startY.current = e.clientY;
    currentX.current = 0;
    isHorizontalSwipe.current = null;

    e.currentTarget.setPointerCapture(e.pointerId);
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDragging.current) return;

    const dx = e.clientX - startX.current;
    const dy = e.clientY - startY.current;

    if (isHorizontalSwipe.current === null) {
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 5) {
        isHorizontalSwipe.current = true;
      } else if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 5) {
        isHorizontalSwipe.current = false;
        isDragging.current = false;
      }
    }

    if (isHorizontalSwipe.current) {
      currentX.current = dx;
      if (cardContentRef.current) {
        cardContentRef.current.style.transform = `translateX(${dx}px)`;
      }

      if (archiveBgRef.current && deleteBgRef.current) {
        if (dx > 0) {
          archiveBgRef.current.style.opacity = Math.min(dx / SWIPE_THRESHOLD, 1).toString();
          deleteBgRef.current.style.opacity = "0";
        } else {
          archiveBgRef.current.style.opacity = "0";
          deleteBgRef.current.style.opacity = Math.min(Math.abs(dx) / SWIPE_THRESHOLD, 1).toString();
        }
      }
    }
  }, []);

  const handlePointerEnd = useCallback((e: React.PointerEvent) => {
    if (!isDragging.current) return;
    isDragging.current = false;
    e.currentTarget.releasePointerCapture(e.pointerId);

    if (cardContentRef.current) {
      cardContentRef.current.style.transition = "transform 0.25s cubic-bezier(.2,.8,.2,1), opacity 0.25s cubic-bezier(.2,.8,.2,1)";

      if (currentX.current > SWIPE_THRESHOLD) {
        // RIGHT SWIPE action
        cardContentRef.current.style.transform = "translateX(120%)";
        cardContentRef.current.style.opacity = "0";
        setTimeout(() => {
          if (isTrashView) {
            onRestore?.(note.id);
          } else {
            // Home: archive, Archive: unarchive
            onUpdate(note.id, { is_archived: !note.is_archived });
          }
          
          setTimeout(() => {
            if (cardContentRef.current && currentX.current !== 0) {
              cardContentRef.current.style.transition = "transform 0.4s cubic-bezier(.2,.8,.2,1), opacity 0.4s ease";
              cardContentRef.current.style.transform = "translateX(0)";
              cardContentRef.current.style.opacity = "1";
            }
            if (archiveBgRef.current) archiveBgRef.current.style.opacity = "0";
            if (deleteBgRef.current) deleteBgRef.current.style.opacity = "0";
            currentX.current = 0;
          }, 300);
        }, 250);
      } else if (currentX.current < -SWIPE_THRESHOLD) {
        // LEFT SWIPE action
        cardContentRef.current.style.transform = "translateX(-120%)";
        if (isTrashView) {
          // In trash: left swipe = permanently delete (with confirmation)
          setTimeout(() => {
            setShowDeleteConfirm(true);
          }, 250);
        } else {
          // Home/Archive: left swipe = move to trash (with confirmation)
          setTimeout(() => {
            setShowDeleteConfirm(true);
          }, 250);
        }
      } else {
        cardContentRef.current.style.transform = "translateX(0)";
        if (archiveBgRef.current) archiveBgRef.current.style.opacity = "0";
        if (deleteBgRef.current) deleteBgRef.current.style.opacity = "0";
        setTimeout(() => {
          currentX.current = 0;
        }, 10);
      }
    }
  }, [note.id, note.is_archived, onUpdate, isTrashView, onRestore]);

  const cancelDelete = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setShowDeleteConfirm(false);
    if (cardContentRef.current) {
      cardContentRef.current.style.transform = `translateX(0)`;
      currentX.current = 0;
      if (archiveBgRef.current) archiveBgRef.current.style.opacity = "0";
      if (deleteBgRef.current) deleteBgRef.current.style.opacity = "0";
    }
  }, []);

  return (
    <div className={cn("note-wrapper relative overflow-hidden rounded-[20px] touch-pan-y group/swipe", compact && "h-full")} ref={wrapperRef}>
      {showDeleteConfirm && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-destructive/95 backdrop-blur-md text-destructive-foreground animate-in fade-in duration-200 rounded-[inherit]">
          <p className="font-semibold mb-3">{isTrashView ? "Permanently delete this note?" : "Move to Trash?"}</p>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={cancelDelete}>Cancel</Button>
            <Button variant="destructive" className="bg-red-700 hover:bg-red-800" size="sm" onClick={() => onDelete(note.id)}>
              {isTrashView ? "Delete Forever" : "Delete"}
            </Button>
          </div>
        </div>
      )}

      {/* Right-swipe background */}
      <div 
        ref={archiveBgRef}
        className={cn(
          "swipe-bg absolute inset-0 flex items-center px-6 justify-start rounded-[inherit] transition-opacity duration-200",
          isTrashView ? "bg-emerald-500/80" : isArchiveView ? "bg-blue-500/80" : "bg-emerald-500/80"
        )}
        style={{ opacity: 0 }}
      >
        {isTrashView ? <Undo2 className="text-white h-6 w-6" /> : isArchiveView ? <ArchiveRestore className="text-white h-6 w-6" /> : <Archive className="text-white h-6 w-6" />}
      </div>
      {/* Left-swipe background */}
      <div 
        ref={deleteBgRef}
        className="swipe-bg absolute inset-0 bg-destructive/80 flex items-center px-6 justify-end rounded-[inherit] transition-opacity duration-200"
        style={{ opacity: 0 }}
      >
        <Trash2 className="text-white h-6 w-6" />
      </div>

      <div
        ref={cardContentRef}
        className={cn("note-card relative w-full will-change-transform z-10 rounded-[inherit]", compact && "h-full")}
        style={{ transform: 'translateZ(0)', backfaceVisibility: 'hidden' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onClickCapture={handleClick as any}
      >
        <GlassCard
          className={cn("glass-surface group relative overflow-hidden h-full w-full")}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEndOrCancel}
          onTouchMove={handleTouchMove}
          onTouchCancel={handleTouchEndOrCancel}
          onContextMenu={(e) => {
            if (isTouchDevice.current) {
              e.preventDefault();
            }
          }}
          index={index}
          enableTilt
          enableHoverLift
          onPointerLeave={handlePointerLeave}
        >
      {isShared && (
        <div className="absolute top-3 right-3 z-10">
          <div className="glass-button rounded-full p-1.5">
            <Users className="h-3 w-3 text-muted-foreground" />
          </div>
        </div>
      )}

      <div
        className={cn("relative z-10 p-5", compact ? "min-h-0" : "min-h-[100px]")}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
      >
        {note.title && (
          <h3 className={cn("font-semibold mb-1.5 text-sm text-foreground", compact ? "line-clamp-1" : "line-clamp-2")}>{note.title}</h3>
        )}
        {note.content && (
          <p className={cn("text-sm text-muted-foreground note-preview", compact && "note-preview-compact")}>
            {note.content.slice(0, 180)}
          </p>
        )}
        {note.labels.filter(l => !l.startsWith("_")).length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {note.labels.filter(l => !l.startsWith("_")).map((label) => (
              <span
                key={label}
                className="text-xs px-2.5 py-0.5 rounded-full bg-white/10 text-foreground/70 border border-white/10"
              >
                {label}
              </span>
            ))}
          </div>
        )}
        <NoteExpensePreview expenses={expenses} profileMap={profileMap} />
      </div>

      {/* Action toolbar — slides up on hover */}
      <motion.div
        className={cn(
          "absolute bottom-0 left-0 right-0 flex items-center gap-0.5 px-3 py-2 z-10",
          "backdrop-blur-md bg-black/20 rounded-b-[20px]"
        )}
        initial={false}
        animate={{
          opacity: hovered ? 1 : 0,
          y: hovered ? 0 : 8,
          pointerEvents: hovered ? "auto" : "none",
        }}
        transition={{ type: "spring", stiffness: 400, damping: 30, mass: 0.5 }}
        onClick={(e) => e.stopPropagation()}
        onPointerEnter={handlePointerEnter}
      >
        {isTrashView ? (
          isOwner && (
            <>
              <GlassIconButton variant="ghost" size="icon" className="h-7 w-7 text-emerald-500 hover:text-emerald-400 hover:bg-emerald-500/10 ml-auto"
                onClick={(e) => { e.stopPropagation(); onRestore?.(note.id); }} title="Restore">
                <ArchiveRestore className="h-3.5 w-3.5" />
              </GlassIconButton>
              <GlassIconButton variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-red-400 hover:bg-destructive/10"
                onClick={(e) => { e.stopPropagation(); onDelete(note.id); }} title="Permanently Delete">
                <Trash2 className="h-3.5 w-3.5" />
              </GlassIconButton>
            </>
          )
        ) : (
          <>
            <GlassIconButton variant="ghost" size="icon" className="h-7 w-7 text-foreground/70 hover:text-foreground hover:bg-white/10"
              onClick={(e) => { e.stopPropagation(); onUpdate(note.id, { is_pinned: !note.is_pinned }); }}
              title={note.is_pinned ? "Unpin" : "Pin"}>
              <Pin className="h-3.5 w-3.5" fill={note.is_pinned ? "currentColor" : "none"} />
            </GlassIconButton>
            {isOwner && (
              <>
                <GlassIconButton variant="ghost" size="icon" className="h-7 w-7 text-foreground/70 hover:text-foreground hover:bg-white/10"
                  onClick={(e) => { e.stopPropagation(); onShare?.(note); }} title="Share">
                  <UserPlus className="h-3.5 w-3.5" />
                </GlassIconButton>
                <GlassIconButton variant="ghost" size="icon" className="h-7 w-7 text-foreground/70 hover:text-foreground hover:bg-white/10"
                  onClick={(e) => { e.stopPropagation(); onUpdate(note.id, { is_archived: !note.is_archived }); }}
                  title={note.is_archived ? "Unarchive" : "Archive"}>
                  {note.is_archived ? <ArchiveRestore className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
                </GlassIconButton>
                <GlassIconButton variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={(e) => { e.stopPropagation(); onDelete(note.id); }} title="Move to Trash">
                  <Trash2 className="h-3.5 w-3.5" />
                </GlassIconButton>
              </>
            )}
          </>
        )}
      </motion.div>
        </GlassCard>
      </div>
    </div>
  );
});
NoteCard.displayName = "NoteCard";

export default NoteCard;
