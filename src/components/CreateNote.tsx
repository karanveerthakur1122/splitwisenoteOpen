import { useState, useRef, useEffect } from "react";
import { Plus, Pin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CreateNoteProps {
  onCreateNote: (note: { title: string; content: string; color: string; is_pinned: boolean; is_checklist: boolean }) => Promise<any>;
}

const CreateNote = ({ onCreateNote }: CreateNoteProps) => {
  const [expanded, setExpanded] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isPinned, setIsPinned] = useState(false);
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
      await onCreateNote({ title, content, color: "default", is_pinned: isPinned, is_checklist: false });
    }
    setTitle("");
    setContent("");
    setIsPinned(false);
    setExpanded(false);
  };

  return (
    <div className="relative flex items-center" ref={containerRef}>
      <button
        onClick={() => setExpanded(!expanded)}
        className={cn(
          "glass-button rounded-full p-2 outline-none w-9 h-9 flex items-center justify-center shrink-0 transition-transform duration-200",
          expanded && "bg-white/20 rotate-45"
        )}
        title={expanded ? "Close" : "Take a note"}
      >
        <Plus className="h-4 w-4" />
      </button>

      {expanded && (
        <div className="absolute right-0 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 top-full mt-4 w-[320px] sm:w-[500px] glass-modal rounded-2xl z-50 overflow-hidden shadow-2xl origin-top sm:origin-top animate-in fade-in zoom-in-95 duration-200 border border-white/10">
          <div className="p-4 sm:p-5 space-y-3 relative z-10 bg-background/40 backdrop-blur-2xl">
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
                className={cn("shrink-0 hover:bg-white/10 h-8 w-8", isPinned && "text-primary")}
              >
                <Pin className="h-4 w-4" fill={isPinned ? "currentColor" : "none"} />
              </Button>
            </div>
            <textarea
              placeholder="Take a note..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full bg-transparent resize-none min-h-[80px] outline-none text-sm text-foreground placeholder:text-muted-foreground/50 leading-relaxed"
              rows={3}
            />
            <div className="flex items-center justify-end pt-2 border-t border-white/5">
              <button
                onClick={handleClose}
                className="glass-button px-4 py-1.5 text-sm font-medium text-foreground bg-primary/20 hover:bg-primary/30"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreateNote;
