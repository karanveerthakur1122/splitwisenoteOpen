import { useState } from "react";
import { Pin, Trash2, Archive, Palette, ArchiveRestore, UserPlus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Note } from "@/hooks/useNotes";
import type { Expense } from "@/hooks/useExpenses";
import NoteColorPicker from "./NoteColorPicker";
import NoteExpensePreview from "./NoteExpensePreview";
import { useAuth } from "@/hooks/useAuth";

interface NoteCardProps {
  note: Note;
  onUpdate: (id: string, updates: Partial<Note>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClick: (note: Note) => void;
  onShare?: (note: Note) => void;
  expenses?: Expense[];
  profileMap?: Record<string, string>;
}

const NoteCard = ({ note, onUpdate, onDelete, onClick, onShare, expenses = [], profileMap = {} }: NoteCardProps) => {
  const [showColors, setShowColors] = useState(false);
  const [hovered, setHovered] = useState(false);
  const { user } = useAuth();

  const isOwner = note.user_id === user?.id;
  const isShared = !isOwner;

  const noteColorMap: Record<string, string> = {
    default: "bg-card",
    coral: "bg-note-coral",
    peach: "bg-note-peach",
    sand: "bg-note-sand",
    mint: "bg-note-mint",
    sage: "bg-note-sage",
    fog: "bg-note-fog",
    storm: "bg-note-storm",
    dusk: "bg-note-dusk",
    blossom: "bg-note-blossom",
    clay: "bg-note-clay",
    chalk: "bg-note-chalk",
  };
  const colorClass = noteColorMap[note.color] || "bg-card";

  return (
    <div
      className={cn(
        "group relative rounded-lg border shadow-card transition-all cursor-pointer",
        "hover:shadow-card-hover",
        colorClass
      )}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setShowColors(false);
      }}
      onClick={() => onClick(note)}
    >
      {isShared && (
        <div className="absolute top-2 right-2">
          <Users className="h-3.5 w-3.5 text-muted-foreground" />
        </div>
      )}
      <div className="p-4 min-h-[100px]">
        {note.title && (
          <h3 className="font-medium mb-1 text-sm line-clamp-2">{note.title}</h3>
        )}
        {note.content && (
          <p className="text-sm text-muted-foreground whitespace-pre-wrap line-clamp-8">
            {note.content}
          </p>
        )}
        {note.labels.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {note.labels.map((label) => (
              <span
                key={label}
                className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground"
              >
                {label}
              </span>
            ))}
          </div>
        )}

        {/* Expense preview */}
        <NoteExpensePreview expenses={expenses} profileMap={profileMap} />
      </div>

      {/* Hover actions */}
      <div
        className={cn(
          "absolute bottom-0 left-0 right-0 flex items-center gap-0.5 px-2 py-1 rounded-b-lg transition-opacity",
          hovered ? "opacity-100" : "opacity-0"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {isOwner && (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => onUpdate(note.id, { is_pinned: !note.is_pinned })}
              title={note.is_pinned ? "Unpin" : "Pin"}
            >
              <Pin className="h-3.5 w-3.5" fill={note.is_pinned ? "currentColor" : "none"} />
            </Button>
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => setShowColors(!showColors)}
                title="Change color"
              >
                <Palette className="h-3.5 w-3.5" />
              </Button>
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
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => onShare?.(note)}
              title="Share"
            >
              <UserPlus className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => onUpdate(note.id, { is_archived: !note.is_archived })}
              title={note.is_archived ? "Unarchive" : "Archive"}
            >
              {note.is_archived ? (
                <ArchiveRestore className="h-3.5 w-3.5" />
              ) : (
                <Archive className="h-3.5 w-3.5" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-destructive hover:text-destructive"
              onClick={() => onDelete(note.id)}
              title="Delete"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
};

export default NoteCard;
