import { lazy, Suspense } from "react";
import { useState, useCallback, useEffect, useMemo } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useNotes, type Note } from "@/hooks/useNotes";
import Header from "@/components/Header";
import CreateNote from "@/components/CreateNote";
import NoteGrid from "@/components/NoteGrid";
import { useRealtimeNotesList } from "@/hooks/useRealtimeNote";
import { useAllExpenses } from "@/hooks/useAllExpenses";
import { supabase } from "@/integrations/supabase/client";
import InstallBanner from "@/components/InstallBanner";
import { useParallaxBackground } from "@/hooks/useParallaxBackground";
import EdgeSwipeDrawer from "@/components/EdgeSwipeDrawer";

const NoteEditorDialog = lazy(() => import("@/components/NoteEditorDialog"));
const ShareDialog = lazy(() => import("@/components/ShareDialog"));

const Dashboard = () => {
  useParallaxBackground();
  const { user } = useAuth();
  const {
    pinnedNotes, otherNotes, sharedWithMe, loading, isCreating, searchQuery, setSearchQuery,
    createNote, updateNote, deleteNote,
    generateShareToken, removeShareToken,
    addCollaborator, removeCollaborator, updateCollaboratorPermission, getCollaborators,
    refetch, notes,
  } = useNotes();

  useRealtimeNotesList(useCallback(() => { refetch(); }, [refetch]));
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [sharingNote, setSharingNote] = useState<Note | null>(null);
  const [activeSection, setActiveSection] = useState("all");

  const noteIds = useMemo(() => notes.map((n) => n.id), [notes]);
  const { expensesByNote } = useAllExpenses(noteIds);

  const [profileMap, setProfileMap] = useState<Record<string, string>>({});

  useEffect(() => {
    const userIds = new Set<string>();
    for (const expenses of Object.values(expensesByNote)) {
      for (const exp of expenses) {
        userIds.add(exp.payer_id);
        for (const item of exp.items) {
          for (const p of item.participants) {
            userIds.add(p.user_id);
          }
        }
      }
    }
    for (const n of notes) {
      userIds.add(n.user_id);
    }
    if (userIds.size === 0) return;

    const fetchProfiles = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("user_id, display_name, email")
        .in("user_id", Array.from(userIds));
      if (data) {
        const map: Record<string, string> = {};
        for (const p of data) {
          map[p.user_id] = p.display_name || p.email || p.user_id.slice(0, 8);
        }
        setProfileMap(map);
      }
    };
    fetchProfiles();
  }, [expensesByNote, notes]);

  const handleShare = useCallback((note: Note) => {
    setEditingNote(null);
    setSharingNote(note);
  }, []);

  // Section-filtered note lists
  const filteredPinned = activeSection === "all" || activeSection === "pinned" ? pinnedNotes : [];
  const filteredOther = activeSection === "all" ? otherNotes
    : activeSection === "archived" ? otherNotes.filter(n => n.is_archived)
    : activeSection === "pinned" ? [] // pinned already shown above
    : otherNotes;
  const filteredShared = activeSection === "all" || activeSection === "shared" ? sharedWithMe : [];

  return (
    <div className="min-h-screen glass-noise">
      <EdgeSwipeDrawer onNavigate={setActiveSection} activeSection={activeSection} />
      <Header searchQuery={searchQuery} onSearchChange={setSearchQuery} />
      <main className="pt-6">
        <CreateNote onCreateNote={createNote} />
        <NoteGrid
          pinnedNotes={filteredPinned}
          otherNotes={filteredOther}
          sharedNotes={filteredShared}
          onUpdate={updateNote}
          onDelete={deleteNote}
          onClickNote={setEditingNote}
          onShare={setSharingNote}
          loading={loading}
          isCreating={isCreating}
          expensesByNote={expensesByNote}
          profileMap={profileMap}
        />
      </main>
      <Suspense fallback={null}>
        <NoteEditorDialog
          note={editingNote}
          open={!!editingNote}
          onOpenChange={(open) => !open && setEditingNote(null)}
          onUpdate={updateNote}
          onDelete={deleteNote}
          onShare={handleShare}
          onGetCollaborators={getCollaborators}
          onRemoveCollaborator={removeCollaborator}
          onUpdateCollaboratorPermission={updateCollaboratorPermission}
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
      </Suspense>
      <InstallBanner />
    </div>
  );
};

export default Dashboard;
