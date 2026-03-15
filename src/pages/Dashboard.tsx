import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useNotes, type Note } from "@/hooks/useNotes";
import Header from "@/components/Header";
import CreateNote from "@/components/CreateNote";
import NoteGrid from "@/components/NoteGrid";
import NoteEditorDialog from "@/components/NoteEditorDialog";

const Dashboard = () => {
  const { user } = useAuth();
  const { pinnedNotes, otherNotes, loading, searchQuery, setSearchQuery, createNote, updateNote, deleteNote } = useNotes();
  const [editingNote, setEditingNote] = useState<Note | null>(null);

  return (
    <div className="min-h-screen bg-background">
      <Header searchQuery={searchQuery} onSearchChange={setSearchQuery} />
      <main className="pt-6">
        <CreateNote onCreateNote={createNote} />
        <NoteGrid
          pinnedNotes={pinnedNotes}
          otherNotes={otherNotes}
          onUpdate={updateNote}
          onDelete={deleteNote}
          onClickNote={setEditingNote}
          loading={loading}
        />
      </main>
      <NoteEditorDialog
        note={editingNote}
        open={!!editingNote}
        onOpenChange={(open) => !open && setEditingNote(null)}
        onUpdate={updateNote}
        onDelete={deleteNote}
      />
    </div>
  );
};

export default Dashboard;
