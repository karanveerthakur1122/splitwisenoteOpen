import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Pin, Palette, Trash2, UserPlus, Receipt } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Note } from "@/hooks/useNotes";
import NoteColorPicker from "./NoteColorPicker";
import { useAuth } from "@/hooks/useAuth";

interface NoteEditorDialogProps {
  note: Note | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: (id: string, updates: Partial<Note>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onShare?: (note: Note) => void;
  onAnalyzeExpenses?: (note: Note) => void;
}

const NoteEditorDialog = ({ note, open, onOpenChange, onUpdate, onDelete, onShare, onAnalyzeExpenses }: NoteEditorDialogProps) => {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [showColors, setShowColors] = useState(false);

  useEffect(() => {
    if (note) {
      setTitle(note.title);
      setContent(note.content);
    }
  }, [note]);

  const handleClose = () => {
    if (note && (title !== note.title || content !== note.content)) {
      onUpdate(note.id, { title, content });
    }
    onOpenChange(false);
    setShowColors(false);
  };

  if (!note) return null;

  const isOwner = note.user_id === user?.id;
  const colorClass = note.color === "default" ? "bg-card" : `bg-note-${note.color}`;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className={cn("sm:max-w-lg", colorClass)}>
        <DialogHeader>
          <DialogTitle className="sr-only">Edit note</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="border-0 bg-transparent px-0 text-base font-medium focus-visible:ring-0"
          />
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Note content..."
            className="border-0 bg-transparent px-0 min-h-[200px] resize-none focus-visible:ring-0"
          />

          {/* Analyze Expenses Button */}
          {content.trim() && (
            <Button
              variant="outline"
              size="sm"
              className="gap-2 w-full"
              onClick={() => {
                if (note && onAnalyzeExpenses) {
                  // Save any pending edits first
                  if (title !== note.title || content !== note.content) {
                    onUpdate(note.id, { title, content });
                  }
                  onAnalyzeExpenses({ ...note, title, content });
                }
              }}
            >
              <Receipt className="h-4 w-4" />
              Analyze Expenses
            </Button>
          )}

          <div className="flex items-center gap-1 pt-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => onUpdate(note.id, { is_pinned: !note.is_pinned })}
            >
              <Pin className="h-4 w-4" fill={note.is_pinned ? "currentColor" : "none"} />
            </Button>
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setShowColors(!showColors)}
              >
                <Palette className="h-4 w-4" />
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
            {isOwner && onShare && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => onShare(note)}
                title="Share"
              >
                <UserPlus className="h-4 w-4" />
              </Button>
            )}
            {isOwner && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-destructive hover:text-destructive"
                onClick={() => {
                  onDelete(note.id);
                  onOpenChange(false);
                }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
            <div className="flex-1" />
            <Button variant="ghost" size="sm" onClick={handleClose}>
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default NoteEditorDialog;
