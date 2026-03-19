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
import Settings from "@/components/Settings";
import { useLayoutMode } from "@/hooks/useLayoutMode";

const NoteEditorDialog = lazy(() => import("@/components/NoteEditorDialog"));
const ShareDialog = lazy(() => import("@/components/ShareDialog"));

const Dashboard = () => {
  useParallaxBackground();
  const { user } = useAuth();
  const [activeSection, setActiveSection] = useState("all");
  const { mode: layoutMode, toggle: toggleLayout } = useLayoutMode();

  const {
    pinnedNotes, otherNotes, sharedWithMe, loading, isCreating, searchQuery, setSearchQuery,
    createNote, updateNote, deleteNote,
    generateShareToken, removeShareToken,
    addCollaborator, removeCollaborator, updateCollaboratorPermission, getCollaborators,
    refetch, notes, trashedNotes, restoreNote,
  } = useNotes(activeSection === "archived");

  useRealtimeNotesList(useCallback(() => { refetch(); }, [refetch]));
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [sharingNote, setSharingNote] = useState<Note | null>(null);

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

  // Determine which notes to fetch via useNotes hook (although useNotes only toggles is_archived currently)
  // For 'trash', we will mock an empty array since physical delete is used globally right now.
  const filteredPinned = activeSection === "all" || activeSection === "pinned" ? pinnedNotes : [];
  
  const filteredOther = activeSection === "all" ? otherNotes
    : activeSection === "archived" ? [/* handle archives separately or via useNotes */]
    : activeSection === "pinned" ? [] 
    : activeSection === "trash" ? trashedNotes
    : activeSection === "settings" ? []
    : otherNotes;

  const filteredShared = activeSection === "all" || activeSection === "shared" ? sharedWithMe : [];

  const isUtilitySection = activeSection === "trash" || activeSection === "settings";

  return (
    <div className="min-h-screen glass-noise animate-in fade-in duration-500">
      <EdgeSwipeDrawer onNavigate={setActiveSection} activeSection={activeSection} />
      <Header 
        searchQuery={searchQuery} 
        onSearchChange={setSearchQuery} 
        onCreateNote={activeSection !== "trash" && activeSection !== "settings" ? createNote : undefined}
        layoutMode={layoutMode}
        onToggleLayout={toggleLayout}
      />
      <main className="pt-6 relative">
        
        {/* Only show Note Grid on valid note sections */}
        {activeSection !== "settings" ? (
          <>
            {activeSection === "trash" && trashedNotes.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 text-center animate-in fade-in zoom-in duration-300">
                <div className="h-16 w-16 mb-6 rounded-full bg-white/5 flex items-center justify-center ring-1 ring-white/10">
                  <span className="text-3xl opacity-50">🗑️</span>
                </div>
                <h2 className="text-xl font-display font-semibold mb-2">Trash is Empty</h2>
                <p className="text-muted-foreground max-w-sm">Items you delete will appear here.</p>
              </div>
            ) : (
              <NoteGrid
                pinnedNotes={filteredPinned}
                otherNotes={filteredOther}
                sharedNotes={filteredShared}
                onUpdate={updateNote}
                onDelete={(id) => deleteNote(id, activeSection === "trash")}
                onRestore={restoreNote}
                isTrashView={activeSection === "trash"}
                onClickNote={setEditingNote}
                onShare={setSharingNote}
                loading={loading}
                isCreating={isCreating}
                expensesByNote={expensesByNote}
                profileMap={profileMap}
                layoutMode={layoutMode}
              />
            )}
          </>
        ) : (
          <div className="flex flex-col animate-in fade-in zoom-in duration-300">
             {activeSection === "settings" ? (
               <div className="px-4 md:px-6">
                 <Settings />
               </div>
             ) : (
               <div className="flex flex-col items-center justify-center p-12 text-center">
                  <div className="h-16 w-16 mb-6 rounded-full bg-white/5 flex items-center justify-center ring-1 ring-white/10">
                     <span className="text-3xl opacity-50">⚙️</span>
                  </div>
                  <h2 className="text-xl font-display font-semibold mb-2">Utility</h2>
                  <p className="text-muted-foreground max-w-sm">
                     Settings and view configurations.
                  </p>
               </div>
             )}
          </div>
        )}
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
