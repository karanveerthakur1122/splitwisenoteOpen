import { useState, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useNotes, type Note } from "@/hooks/useNotes";
import Header from "@/components/Header";
import CreateNote from "@/components/CreateNote";
import NoteGrid from "@/components/NoteGrid";
import NoteEditorDialog from "@/components/NoteEditorDialog";
import ShareDialog from "@/components/ShareDialog";
import { useRealtimeNotesList } from "@/hooks/useRealtimeNote";

const Dashboard = () => {
  const { user } = useAuth();
  const {
    pinnedNotes, otherNotes, sharedWithMe, loading, searchQuery, setSearchQuery,
    createNote, updateNote, deleteNote,
    generateShareToken, removeShareToken,
    addCollaborator, removeCollaborator, updateCollaboratorPermission, getCollaborators,
    refetch,
  } = useNotes();

  useRealtimeNotesList(useCallback(() => { refetch(); }, [refetch]));
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [sharingNote, setSharingNote] = useState<Note | null>(null);

  return (
    <div className="min-h-screen bg-background">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />
      <main className="pt-6">
        <CreateNote onCreateNote={createNote} />
        <NoteGrid
          pinnedNotes={pinnedNotes}
          otherNotes={otherNotes}
          sharedNotes={sharedWithMe}
          onUpdate={updateNote}
          onDelete={deleteNote}
          onClickNote={setEditingNote}
          onShare={setSharingNote}
          loading={loading}
        />
      </main>
      <NoteEditorDialog
        note={editingNote}
        open={!!editingNote}
        onOpenChange={(open) => !open && setEditingNote(null)}
        onUpdate={updateNote}
        onDelete={deleteNote}
        onShare={(note) => {
          setEditingNote(null);
          setSharingNote(note);
        }}
        onGetCollaborators={getCollaborators}
      />
      <ShareDialog
        note={sharingNote}
        open={!!sharingNote}
        onOpenChange={(open) => !open && setSharingNote(null)}
        onGenerateShareToken={generateShareToken}
        onRemoveShareToken={removeShareToken}
        onAddCollaborator={addCollaborator}
        onRemoveCollaborator={removeCollaborator}
        onUpdatePermission={updateCollaboratorPermission}
        onGetCollaborators={getCollaborators}
      />
    </div>
  );
};

export default Dashboard;
