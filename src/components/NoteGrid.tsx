import { memo, useState, useEffect } from "react";
import type { Note } from "@/hooks/useNotes";
import type { Expense } from "@/stores/expenseStore";
import NoteCard from "./NoteCard";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";

interface NoteGridProps {
  pinnedNotes: Note[];
  otherNotes: Note[];
  sharedNotes?: Note[];
  onUpdate: (id: string, updates: Partial<Note>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClickNote: (note: Note) => void;
  onShare?: (note: Note) => void;
  loading: boolean;
  isCreating?: boolean;
  expensesByNote?: Record<string, Expense[]>;
  profileMap?: Record<string, string>;
}

const BATCH_SIZE = 20;

/** Progressively renders notes in batches to avoid blocking the main thread */
function useProgressiveRender<T>(items: T[], batchSize = BATCH_SIZE) {
  const [visibleCount, setVisibleCount] = useState(batchSize);

  useEffect(() => {
    setVisibleCount(batchSize);
  }, [items.length, batchSize]);

  useEffect(() => {
    if (visibleCount >= items.length) return;
    const raf = requestAnimationFrame(() => {
      setVisibleCount((prev) => Math.min(prev + batchSize, items.length));
    });
    return () => cancelAnimationFrame(raf);
  }, [visibleCount, items.length, batchSize]);

  return items.slice(0, visibleCount);
}

const NoteSkeletonCard = () => (
  <motion.div
    className="glass-elevated rounded-xl p-4 space-y-3"
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    exit={{ opacity: 0, scale: 0.95 }}
    transition={{ duration: 0.25 }}
  >
    <Skeleton className="h-5 w-3/4" />
    <Skeleton className="h-3 w-full" />
    <Skeleton className="h-3 w-5/6" />
    <Skeleton className="h-3 w-2/3" />
  </motion.div>
);

const NoteGrid = memo(({ pinnedNotes, otherNotes, sharedNotes = [], onUpdate, onDelete, onClickNote, onShare, loading, isCreating = false, expensesByNote = {}, profileMap = {} }: NoteGridProps) => {
  const visibleOther = useProgressiveRender(otherNotes);
  const visibleShared = useProgressiveRender(sharedNotes);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const hasNotes = pinnedNotes.length > 0 || otherNotes.length > 0 || sharedNotes.length > 0;

  if (!hasNotes) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
        <p className="text-lg">No notes yet</p>
        <p className="text-sm">Click &quot;Take a note...&quot; to get started</p>
      </div>
    );
  }

  const renderGrid = (notes: Note[], indexOffset = 0) => (
    <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 xl:columns-5 gap-4 space-y-4">
      <AnimatePresence mode="popLayout">
        {notes.map((note, i) => (
          <div key={note.id} className="break-inside-avoid">
            <NoteCard
              note={note}
              onUpdate={onUpdate}
              onDelete={onDelete}
              onClick={onClickNote}
              onShare={onShare}
              expenses={expensesByNote[note.id] || []}
              profileMap={profileMap}
              index={indexOffset + i}
            />
          </div>
        ))}
      </AnimatePresence>
    </div>
  );

  return (
    <div className="px-4 md:px-6 pb-8">
      <AnimatePresence>
        {isCreating && (
          <div className="mb-6">
            <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 xl:columns-5 gap-4 space-y-4">
              <div className="break-inside-avoid">
                <NoteSkeletonCard />
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>
      {pinnedNotes.length > 0 && (
        <div className="mb-6">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3 px-1">Pinned</p>
          {renderGrid(pinnedNotes)}
        </div>
      )}
      {otherNotes.length > 0 && (
        <div className="mb-6">
          {pinnedNotes.length > 0 && (
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3 px-1">Others</p>
          )}
          {renderGrid(visibleOther, pinnedNotes.length)}
          {visibleOther.length < otherNotes.length && (
            <p className="text-center text-xs text-muted-foreground py-2 animate-pulse">Loading more notes...</p>
          )}
        </div>
      )}
      {sharedNotes.length > 0 && (
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3 px-1">Shared with me</p>
          {renderGrid(visibleShared, pinnedNotes.length + otherNotes.length)}
          {visibleShared.length < sharedNotes.length && (
            <p className="text-center text-xs text-muted-foreground py-2 animate-pulse">Loading more notes...</p>
          )}
        </div>
      )}
    </div>
  );
});
NoteGrid.displayName = "NoteGrid";

export default NoteGrid;
