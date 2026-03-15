import type { Note } from "@/hooks/useNotes";
import NoteCard from "./NoteCard";

interface NoteGridProps {
  pinnedNotes: Note[];
  otherNotes: Note[];
  onUpdate: (id: string, updates: Partial<Note>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClickNote: (note: Note) => void;
  loading: boolean;
}

const NoteGrid = ({ pinnedNotes, otherNotes, onUpdate, onDelete, onClickNote, loading }: NoteGridProps) => {
  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (pinnedNotes.length === 0 && otherNotes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
        <p className="text-lg">No notes yet</p>
        <p className="text-sm">Click &quot;Take a note...&quot; to get started</p>
      </div>
    );
  }

  return (
    <div className="px-4 md:px-6 pb-8">
      {pinnedNotes.length > 0 && (
        <div className="mb-6">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3 px-1">
            Pinned
          </p>
          <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 xl:columns-5 gap-4 space-y-4">
            {pinnedNotes.map((note) => (
              <div key={note.id} className="break-inside-avoid">
                <NoteCard note={note} onUpdate={onUpdate} onDelete={onDelete} onClick={onClickNote} />
              </div>
            ))}
          </div>
        </div>
      )}

      {otherNotes.length > 0 && (
        <div>
          {pinnedNotes.length > 0 && (
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3 px-1">
              Others
            </p>
          )}
          <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 xl:columns-5 gap-4 space-y-4">
            {otherNotes.map((note) => (
              <div key={note.id} className="break-inside-avoid">
                <NoteCard note={note} onUpdate={onUpdate} onDelete={onDelete} onClick={onClickNote} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default NoteGrid;
