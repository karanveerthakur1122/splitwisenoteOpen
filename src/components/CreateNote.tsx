import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { Plus, Pin, Loader2 } from "lucide-react";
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
  const [saving, setSaving] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Use refs to avoid stale closures in the mousedown handler
  const titleRef = useRef(title);
  const contentRef = useRef(content);
  const isPinnedRef = useRef(isPinned);
  titleRef.current = title;
  contentRef.current = content;
  isPinnedRef.current = isPinned;

  const savingRef = useRef(false);
  savingRef.current = saving;

  const closeAndSave = useCallback(async () => {
    if (savingRef.current) return;
    const t = titleRef.current.trim();
    const c = contentRef.current.trim();
    if (t || c) {
      setSaving(true);
      try {
        await onCreateNote({ title: titleRef.current, content: contentRef.current, color: "default", is_pinned: isPinnedRef.current, is_checklist: false });
      } finally {
        setSaving(false);
      }
    }
    setTitle("");
    setContent("");
    setIsPinned(false);
    setExpanded(false);
  }, [onCreateNote]);

  useEffect(() => {
    if (!expanded) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        btnRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) return;
      closeAndSave();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [expanded, closeAndSave]);

  const handleCancel = () => {
    if (saving) return;
    setTitle("");
    setContent("");
    setIsPinned(false);
    setExpanded(false);
  };

  const notePanel = expanded ? (
    <>
      {/* Backdrop overlay */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60]"
        role="button"
        tabIndex={-1}
        aria-label="Close note editor"
        onClick={saving ? undefined : closeAndSave}
        onKeyDown={(e) => { if (e.key === 'Escape' && !saving) closeAndSave(); }}
      />

      <div
        ref={panelRef}
        className={cn(
          "fixed z-[70]",
          "inset-x-0 bottom-0",
          "sm:inset-auto sm:top-[80px] sm:left-1/2 sm:-translate-x-1/2",
          "w-full sm:w-[500px] sm:max-w-[calc(100vw-2rem)]",
          "glass-modal rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl",
          "animate-in fade-in slide-in-from-bottom-4 sm:slide-in-from-top-2 sm:zoom-in-95 duration-200",
          "border border-white/10"
        )}
      >
        <div className="p-4 sm:p-5 space-y-3 relative z-10 bg-background/60 backdrop-blur-2xl">
          {/* Mobile drag handle */}
          <div className="sm:hidden flex justify-center pb-1">
            <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="create-note-title" className="sr-only">Note title</label>
            <input
              id="create-note-title"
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
              aria-label={isPinned ? "Unpin note" : "Pin note"}
            >
              <Pin className="h-4 w-4" fill={isPinned ? "currentColor" : "none"} aria-hidden="true" />
            </Button>
          </div>
          <label htmlFor="create-note-content" className="sr-only">Note content</label>
          <textarea
            id="create-note-content"
            placeholder="Take a note..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full bg-transparent resize-none min-h-[120px] sm:min-h-[80px] outline-none text-sm text-foreground placeholder:text-muted-foreground/50 leading-relaxed"
            rows={4}
          />
          <div className="flex items-center justify-between pt-2 border-t border-white/5">
            <button
              onClick={handleCancel}
              disabled={saving}
              className="glass-button px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground disabled:opacity-50 disabled:pointer-events-none"
            >
              Cancel
            </button>
            <button
              onClick={closeAndSave}
              disabled={saving}
              className="glass-button px-4 py-1.5 text-sm font-medium text-foreground bg-primary/20 hover:bg-primary/30 disabled:opacity-70 disabled:pointer-events-none flex items-center gap-2"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      </div>
    </>
  ) : null;

  return (
    <>
      <button
        ref={btnRef}
        onClick={() => setExpanded(!expanded)}
        className={cn(
          "glass-button rounded-full p-2 outline-none w-9 h-9 flex items-center justify-center shrink-0 transition-transform duration-200",
          expanded && "bg-white/20 rotate-45"
        )}
        aria-label={expanded ? "Close note editor" : "Create a new note"}
      >
        <Plus className="h-4 w-4" />
      </button>
      {notePanel && createPortal(notePanel, document.body)}
    </>
  );
};

export default CreateNote;
