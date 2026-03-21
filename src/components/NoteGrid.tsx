import { memo, useState, useEffect } from "react";
import type { Note } from "@/hooks/useNotes";
import type { Expense } from "@/stores/expenseStore";
import type { LayoutMode } from "@/hooks/useLayoutMode";
import NoteCard from "./NoteCard";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence, Variants } from "framer-motion";
import { cn } from "@/lib/utils";

interface NoteGridProps {
  pinnedNotes: Note[];
  otherNotes: Note[];
  sharedNotes?: Note[];
  onUpdate: (id: string, updates: Partial<Note>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onRestore?: (id: string) => Promise<void>;
  isTrashView?: boolean;
  isArchiveView?: boolean;
  onClickNote: (note: Note) => void;
  onShare?: (note: Note) => void;
  loading: boolean;
  isCreating?: boolean;
  expensesByNote?: Record<string, Expense[]>;
  profileMap?: Record<string, string>;
  layoutMode?: LayoutMode;
}

const BATCH_SIZE = 20;

function useProgressiveRender<T>(items: T[], batchSize = BATCH_SIZE) {
  const [visibleCount, setVisibleCount] = useState(batchSize);

  useEffect(() => {
    setVisibleCount(batchSize);
  }, [items.length, batchSize]);

  useEffect(() => {
    if (visibleCount >= items.length) return;
    // Use requestIdleCallback when available so batch rendering
    // doesn't compete with gesture animations on the main thread
    if (typeof requestIdleCallback !== "undefined") {
      const id = requestIdleCallback(() => {
        setVisibleCount((prev) => Math.min(prev + batchSize, items.length));
      });
      return () => cancelIdleCallback(id);
    }
    const raf = requestAnimationFrame(() => {
      setVisibleCount((prev) => Math.min(prev + batchSize, items.length));
    });
    return () => cancelAnimationFrame(raf);
  }, [visibleCount, items.length, batchSize]);

  return items.slice(0, visibleCount);
}

const NoteSkeletonCard = () => (
  <div className="glass-elevated rounded-xl p-4 space-y-3 animate-pulse">
    <Skeleton className="h-5 w-3/4" />
    <Skeleton className="h-3 w-full" />
    <Skeleton className="h-3 w-5/6" />
    <Skeleton className="h-3 w-2/3" />
  </div>
);

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.04 }
  }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } },
  exit: { opacity: 0, scale: 0.95, transition: { duration: 0.15 } }
};

const CARD_COLUMNS = "columns-1 sm:columns-2 lg:columns-3 xl:columns-4 2xl:columns-5 gap-4 space-y-4";
const GRID_CSS = "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3";

const NoteGrid = memo(({ pinnedNotes, otherNotes, sharedNotes = [], onUpdate, onDelete, onRestore, isTrashView = false, isArchiveView = false, onClickNote, onShare, loading, isCreating = false, expensesByNote = {}, profileMap = {}, layoutMode = "card" }: NoteGridProps) => {
  const visibleOther = useProgressiveRender(otherNotes);
  const visibleShared = useProgressiveRender(sharedNotes);
  const isGrid = layoutMode === "grid";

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
    <motion.div
      className={isGrid ? GRID_CSS : CARD_COLUMNS}
      variants={containerVariants}
      initial="hidden"
      animate="show"
    >
      <AnimatePresence mode="sync">
        {notes.map((note, i) => (
          <motion.div
            key={note.id}
            className={cn(
              !isGrid && "break-inside-avoid",
              isGrid && "h-[160px]"
            )}
            variants={itemVariants}
            layout={false}
          >
            <NoteCard
              note={note}
              onUpdate={onUpdate}
              onDelete={onDelete}
              onRestore={onRestore}
              isTrashView={isTrashView}
              isArchiveView={isArchiveView}
              onClick={onClickNote}
              onShare={onShare}
              expenses={expensesByNote[note.id] || []}
              profileMap={profileMap}
              index={indexOffset + i}
              compact={isGrid}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </motion.div>
  );

  return (
    <div className="px-4 md:px-6 pb-8">
      <AnimatePresence>
        {isCreating && (
          <div className="mb-6">
            <div className={isGrid ? GRID_CSS : CARD_COLUMNS}>
              <div className={cn(!isGrid && "break-inside-avoid", isGrid && "h-[160px]")}>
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
