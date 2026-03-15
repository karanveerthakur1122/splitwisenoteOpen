import { useState, useRef, useEffect } from "react";
import { Plus, Pin, Palette, CheckSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import NoteColorPicker from "./NoteColorPicker";

interface CreateNoteProps {
  onCreateNote: (note: { title: string; content: string; color: string; is_pinned: boolean; is_checklist: boolean }) => Promise<any>;
}

const CreateNote = ({ onCreateNote }: CreateNoteProps) => {
  const [expanded, setExpanded] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [color, setColor] = useState("default");
  const [isPinned, setIsPinned] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        handleClose();
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [title, content]);

  const handleClose = async () => {
    if (title.trim() || content.trim()) {
      await onCreateNote({ title, content, color, is_pinned: isPinned, is_checklist: false });
    }
    setTitle("");
    setContent("");
    setColor("default");
    setIsPinned(false);
    setExpanded(false);
    setShowColorPicker(false);
  };

  const noteColorClass = color === "default" ? "bg-card" : `bg-note-${color}`;

  return (
    <div className="max-w-xl mx-auto mb-8 px-4" ref={containerRef}>
      <div
        className={cn(
          "rounded-lg border shadow-card transition-shadow hover:shadow-card-hover",
          noteColorClass
        )}
      >
        {!expanded ? (
          <button
            onClick={() => setExpanded(true)}
            className="flex w-full items-center gap-3 px-4 py-3 text-muted-foreground"
          >
            <Plus className="h-5 w-5" />
            <span className="text-sm">Take a note...</span>
          </button>
        ) : (
          <div className="p-4 space-y-2">
            <div className="flex items-center gap-2">
              <Input
                placeholder="Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="border-0 bg-transparent px-0 text-base font-medium focus-visible:ring-0 placeholder:text-muted-foreground/60"
                autoFocus
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsPinned(!isPinned)}
                className={cn("shrink-0", isPinned && "text-primary")}
              >
                <Pin className="h-4 w-4" fill={isPinned ? "currentColor" : "none"} />
              </Button>
            </div>
            <Textarea
              placeholder="Take a note..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="border-0 bg-transparent px-0 resize-none min-h-[60px] focus-visible:ring-0 placeholder:text-muted-foreground/60"
              rows={3}
            />
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-1 relative">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setShowColorPicker(!showColorPicker)}
                >
                  <Palette className="h-4 w-4" />
                </Button>
                {showColorPicker && (
                  <NoteColorPicker
                    selectedColor={color}
                    onSelectColor={(c) => {
                      setColor(c);
                      setShowColorPicker(false);
                    }}
                  />
                )}
              </div>
              <Button variant="ghost" size="sm" onClick={handleClose}>
                Close
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CreateNote;
