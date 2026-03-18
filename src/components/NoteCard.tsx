import { useState, memo, useCallback } from "react";
import { motion } from "framer-motion";
import { Pin, Trash2, Archive, ArchiveRestore, UserPlus, Users } from "lucide-react";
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
  onClick: (note: Note) => void;
  onShare?: (note: Note) => void;
  expenses?: Expense[];
  profileMap?: Record<string, string>;
  index?: number;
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

const NoteCard = memo(({ note, onUpdate, onDelete, onClick, onShare, expenses = [], profileMap = {}, index = 0 }: NoteCardProps) => {
  const [hovered, setHovered] = useState(false);
  const { user } = useAuth();

  const isOwner = note.user_id === user?.id;
  const isShared = !isOwner;

  const handlePointerEnter = useCallback(() => setHovered(true), []);
  const handlePointerLeave = useCallback(() => setHovered(false), []);

  return (
    <GlassCard
      className={cn("glass-surface group relative overflow-hidden")}
      onClick={() => onClick(note)}
      index={index}
      enableTilt
      enableHoverLift
    >
      {isShared && (
        <div className="absolute top-3 right-3 z-10">
          <div className="glass-button rounded-full p-1.5">
            <Users className="h-3 w-3 text-muted-foreground" />
          </div>
        </div>
      )}

      <div
        className="relative z-10 p-5 min-h-[100px]"
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
      >
        {note.title && (
          <h3 className="font-semibold mb-1.5 text-sm line-clamp-2 text-foreground">{note.title}</h3>
        )}
        {note.content && (
          <p className="text-sm text-muted-foreground whitespace-pre-wrap line-clamp-8 leading-relaxed">
            {note.content}
          </p>
        )}
        {note.labels.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {note.labels.map((label) => (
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
        }}
        transition={{ duration: 0.2, ease: [0.25, 0.8, 0.25, 1] }}
        style={{ pointerEvents: hovered ? "auto" : "none" }}
        onClick={(e) => e.stopPropagation()}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
      >
        {isOwner && (
          <>
            <GlassIconButton variant="ghost" size="icon" className="h-7 w-7 text-foreground/70 hover:text-foreground hover:bg-white/10"
              onClick={() => onUpdate(note.id, { is_pinned: !note.is_pinned })}
              title={note.is_pinned ? "Unpin" : "Pin"}>
              <Pin className="h-3.5 w-3.5" fill={note.is_pinned ? "currentColor" : "none"} />
            </GlassIconButton>
            <GlassIconButton variant="ghost" size="icon" className="h-7 w-7 text-foreground/70 hover:text-foreground hover:bg-white/10"
              onClick={() => onShare?.(note)} title="Share">
              <UserPlus className="h-3.5 w-3.5" />
            </GlassIconButton>
            <GlassIconButton variant="ghost" size="icon" className="h-7 w-7 text-foreground/70 hover:text-foreground hover:bg-white/10"
              onClick={() => onUpdate(note.id, { is_archived: !note.is_archived })}
              title={note.is_archived ? "Unarchive" : "Archive"}>
              {note.is_archived ? <ArchiveRestore className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
            </GlassIconButton>
            <GlassIconButton variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={() => onDelete(note.id)} title="Delete">
              <Trash2 className="h-3.5 w-3.5" />
            </GlassIconButton>
          </>
        )}
      </motion.div>
    </GlassCard>
  );
});
NoteCard.displayName = "NoteCard";

export default NoteCard;
