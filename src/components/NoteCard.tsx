import { useState, memo } from "react";
import { motion } from "framer-motion";
import { Pin, Trash2, Archive, Palette, ArchiveRestore, UserPlus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Note } from "@/hooks/useNotes";
import type { Expense } from "@/stores/expenseStore";
import NoteColorPicker from "./NoteColorPicker";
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

const noteColorTint: Record<string, string> = {
  default: "",
  coral: "bg-note-coral/40",
  peach: "bg-note-peach/40",
  sand: "bg-note-sand/40",
  mint: "bg-note-mint/40",
  sage: "bg-note-sage/40",
  fog: "bg-note-fog/40",
  storm: "bg-note-storm/40",
  dusk: "bg-note-dusk/40",
  blossom: "bg-note-blossom/40",
  clay: "bg-note-clay/40",
  chalk: "bg-note-chalk/40",
};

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
  const [showColors, setShowColors] = useState(false);
  const [hovered, setHovered] = useState(false);
  const { user } = useAuth();

  const isOwner = note.user_id === user?.id;
  const isShared = !isOwner;
  const tintClass = noteColorTint[note.color] || "";

  return (
    <GlassCard
      className={cn(
        "glass-surface group relative overflow-hidden",
        tintClass
      )}
      onClick={() => onClick(note)}
      index={index}
      enableTilt={true}
      enableHoverLift={true}
    >
      {isShared && (
        <div className="absolute top-3 right-3 z-10">
          <div className="glass-button rounded-full p-1.5">
            <Users className="h-3 w-3 text-muted-foreground" />
          </div>
        </div>
      )}

      <div className="relative z-10 p-5 min-h-[100px]">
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

      <div
        className={cn(
          "absolute bottom-0 left-0 right-0 flex items-center gap-0.5 px-3 py-2 z-10 transition-all duration-200",
          "backdrop-blur-sm bg-black/10 rounded-b-[20px]",
          hovered ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
        )}
        onClick={(e) => e.stopPropagation()}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => {
          setHovered(false);
          setShowColors(false);
        }}
      >
        {isOwner && (
          <>
            <GlassIconButton variant="ghost" size="icon" className="h-7 w-7 text-foreground/70 hover:text-foreground hover:bg-white/10"
              onClick={() => onUpdate(note.id, { is_pinned: !note.is_pinned })}
              title={note.is_pinned ? "Unpin" : "Pin"}>
              <Pin className="h-3.5 w-3.5" fill={note.is_pinned ? "currentColor" : "none"} />
            </GlassIconButton>
            <div className="relative">
              <GlassIconButton variant="ghost" size="icon" className="h-7 w-7 text-foreground/70 hover:text-foreground hover:bg-white/10"
                onClick={() => setShowColors(!showColors)} title="Change color">
                <Palette className="h-3.5 w-3.5" />
              </GlassIconButton>
              {showColors && (
                <NoteColorPicker
                  selectedColor={note.color}
                  onSelectColor={(c) => {
                    onUpdate(note.id, { color: c });
                    setShowColors(false);
                  }}
                />
              )}
            </div>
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
      </div>

      {/* Invisible hover trigger zone */}
      <div
        className="absolute inset-0 z-[5]"
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => {
          setHovered(false);
          setShowColors(false);
        }}
        style={{ pointerEvents: "none" }}
      />
    </GlassCard>
  );
});
NoteCard.displayName = "NoteCard";

export default NoteCard;
