import { memo, useCallback } from "react";
import type { Note } from "@/hooks/useNotes";
import type { Expense } from "@/stores/expenseStore";
import NoteCard from "./NoteCard";

interface NoteGridProps {
  pinnedNotes: Note[];
  otherNotes: Note[];
  sharedNotes?: Note[];
  onUpdate: (id: string, updates: Partial<Note>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClickNote: (note: Note) => void;
  onShare?: (note: Note) => void;
  loading: boolean;
  expensesByNote?: Record<string, Expense[]>;
  profileMap?: Record<string, string>;
}

const NoteGrid = memo(({ pinnedNotes, otherNotes, sharedNotes = [], onUpdate, onDelete, onClickNote, onShare, loading, expensesByNote = {}, profileMap = {} }: NoteGridProps) => {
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

  const renderGrid = (notes: Note[]) => (
    <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 xl:columns-5 gap-4 space-y-4">
      {notes.map((note) => (
        <div key={note.id} className="break-inside-avoid">
          <NoteCard
            note={note}
            onUpdate={onUpdate}
            onDelete={onDelete}
            onClick={onClickNote}
            onShare={onShare}
            expenses={expensesByNote[note.id] || []}
            profileMap={profileMap}
          />
        </div>
      ))}
    </div>
  );

  return (
    <div className="px-4 md:px-6 pb-8">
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
          {renderGrid(otherNotes)}
        </div>
      )}
      {sharedNotes.length > 0 && (
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3 px-1">Shared with me</p>
          {renderGrid(sharedNotes)}
        </div>
      )}
    </div>
  );
});
NoteGrid.displayName = "NoteGrid";

export default NoteGrid;
