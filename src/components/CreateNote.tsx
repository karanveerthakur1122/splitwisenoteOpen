import { useState, useRef, useEffect } from "react";
import { Plus, Pin, X } from "lucide-react";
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
    if (expanded) {
      document.addEventListener("mousedown", handler);
      return () => document.removeEventListener("mousedown", handler);
    }
  }, [title, content, expanded]);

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
        <>
          {/* Mobile: full-screen overlay */}
          <div
            className="sm:hidden fixed inset-0 bg-black/40 backdrop-blur-sm z-[60]"
            onClick={handleClose}
          />

          <div
            className={cn(
              // Mobile: fixed bottom sheet, full width
              "fixed inset-x-0 bottom-0 z-[70] sm:z-50",
              "sm:absolute sm:inset-auto sm:left-0 sm:top-full sm:mt-4",
              "w-full sm:w-[500px]",
              "glass-modal rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl",
              "animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200",
              "border border-white/10"
            )}
          >
            <div className="p-4 sm:p-5 space-y-3 relative z-10 bg-background/40 backdrop-blur-2xl">
              {/* Mobile drag handle */}
              <div className="sm:hidden flex justify-center pb-1">
                <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
              </div>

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
                className="w-full bg-transparent resize-none min-h-[120px] sm:min-h-[80px] outline-none text-sm text-foreground placeholder:text-muted-foreground/50 leading-relaxed"
                rows={4}
              />
              <div className="flex items-center justify-between pt-2 border-t border-white/5">
                <button
                  onClick={() => { setTitle(""); setContent(""); setIsPinned(false); setExpanded(false); }}
                  className="glass-button px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </button>
                <button
                  onClick={handleClose}
                  className="glass-button px-4 py-1.5 text-sm font-medium text-foreground bg-primary/20 hover:bg-primary/30"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default CreateNote;
