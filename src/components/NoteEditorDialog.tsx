import { useState, useEffect, useRef, useCallback } from "react";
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
import { useRealtimeNote, type PresenceUser } from "@/hooks/useRealtimeNote";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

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
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const isLocalChangeRef = useRef(false);

  // Realtime collaboration
  const { presenceUsers, trackTyping } = useRealtimeNote({
    noteId: open && note ? note.id : null,
    onRemoteUpdate: useCallback((updatedNote: Partial<Note>) => {
      // Only apply remote changes if we're not actively editing
      if (!isLocalChangeRef.current) {
        if (updatedNote.title !== undefined) setTitle(updatedNote.title);
        if (updatedNote.content !== undefined) setContent(updatedNote.content);
      }
      isLocalChangeRef.current = false;
    }, []),
  });

  useEffect(() => {
    if (note) {
      setTitle(note.title);
      setContent(note.content);
    }
  }, [note]);

  // Debounced save for realtime sync
  const debouncedSave = useCallback(
    (id: string, updates: Partial<Note>) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        isLocalChangeRef.current = true;
        supabase.from("notes").update(updates).eq("id", id).then();
      }, 500);
    },
    []
  );

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = e.target.value;
    setTitle(newTitle);
    trackTyping(true);
    if (note) debouncedSave(note.id, { title: newTitle, content });
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    setContent(newContent);
    trackTyping(true);
    if (note) debouncedSave(note.id, { title, content: newContent });
  };

  const handleClose = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (note && (title !== note.title || content !== note.content)) {
      onUpdate(note.id, { title, content });
    }
    onOpenChange(false);
    setShowColors(false);
  };

  if (!note) return null;

  const isOwner = note.user_id === user?.id;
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
  const typingUsers = presenceUsers.filter((u) => u.isTyping);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className={cn("sm:max-w-lg", colorClass)}>
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="sr-only">Edit note</DialogTitle>
            {/* Presence avatars */}
            {presenceUsers.length > 0 && (
              <div className="flex items-center gap-1">
                {presenceUsers.map((pu) => (
                  <Tooltip key={pu.userId}>
                    <TooltipTrigger asChild>
                      <div className="relative">
                        <Avatar className="h-7 w-7" style={{ outline: `2px solid ${pu.color}`, outlineOffset: '1px' }}>
                          <AvatarFallback
                            className="text-[10px] font-semibold"
                            style={{ backgroundColor: pu.color, color: "white" }}
                          >
                            {pu.displayName[0]?.toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        {pu.isTyping && (
                          <span
                            className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card animate-pulse"
                            style={{ backgroundColor: pu.color }}
                          />
                        )}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      <p className="text-xs">{pu.displayName}{pu.isTyping ? " (typing...)" : ""}</p>
                    </TooltipContent>
                  </Tooltip>
                ))}
              </div>
            )}
          </div>
        </DialogHeader>
        <div className="space-y-3">
          <Input
            value={title}
            onChange={handleTitleChange}
            placeholder="Title"
            className="border-0 bg-transparent px-0 text-base font-medium focus-visible:ring-0"
          />
          <Textarea
            value={content}
            onChange={handleContentChange}
            placeholder="Note content..."
            className="border-0 bg-transparent px-0 min-h-[200px] resize-none focus-visible:ring-0"
          />

          {/* Typing indicator */}
          {typingUsers.length > 0 && (
            <p className="text-xs text-muted-foreground animate-pulse">
              {typingUsers.map((u) => u.displayName).join(", ")}{" "}
              {typingUsers.length === 1 ? "is" : "are"} typing...
            </p>
          )}

          {/* Analyze Expenses Button */}
          {content.trim() && (
            <Button
              variant="outline"
              size="sm"
              className="gap-2 w-full"
              onClick={() => {
                if (note && onAnalyzeExpenses) {
                  if (title !== note.title || content !== note.content) {
                    onUpdate(note.id, { title, content });
                  }
                  onAnalyzeExpenses({ ...note, title, content });
                }
              }}
              id="analyze-expenses-btn"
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
