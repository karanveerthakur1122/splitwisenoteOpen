import { useState, useRef, useEffect } from "react";
import { Plus, Pin, Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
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

  return (
    <div className="max-w-xl mx-auto mb-8 px-4" ref={containerRef}>
      <div className="glass-elevated overflow-hidden">
        {!expanded ? (
          <button
            onClick={() => setExpanded(true)}
            className="flex w-full items-center gap-3 px-5 py-4 text-muted-foreground hover:text-foreground transition-colors relative z-10"
          >
            <Plus className="h-5 w-5" />
            <span className="text-sm font-medium">Take a note...</span>
          </button>
        ) : (
          <div className="p-5 space-y-3 relative z-10">
            <div className="flex items-center gap-2">
              <input
                placeholder="Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="flex-1 bg-transparent text-base font-semibold outline-none text-foreground placeholder:text-muted-foreground/50"
                autoFocus
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsPinned(!isPinned)}
                className={cn("shrink-0 hover:bg-white/10", isPinned && "text-primary")}
              >
                <Pin className="h-4 w-4" fill={isPinned ? "currentColor" : "none"} />
              </Button>
            </div>
            <textarea
              placeholder="Take a note..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full bg-transparent resize-none min-h-[60px] outline-none text-sm text-foreground placeholder:text-muted-foreground/50 leading-relaxed"
              rows={3}
            />
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-1 relative">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 hover:bg-white/10"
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
              <button
                onClick={handleClose}
                className="glass-button px-4 py-1.5 text-sm font-medium text-foreground"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CreateNote;
