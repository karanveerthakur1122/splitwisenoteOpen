import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { db, cacheNotes, type LocalNote } from "@/lib/db";

export interface Note {
  id: string;
  user_id: string;
  title: string;
  content: string;
  color: string;
  is_pinned: boolean;
  is_archived: boolean;
  is_checklist: boolean;
  labels: string[];
  share_token: string | null;
  created_at: string;
  updated_at: string;
}

export interface Collaborator {
  id: string;
  note_id: string;
  user_id: string;
  permission: "owner" | "editor" | "viewer";
  invited_email: string | null;
  invited_by: string | null;
  created_at: string;
  profile?: {
    display_name: string | null;
    email: string | null;
    avatar_url: string | null;
  };
}

export const useNotes = (showArchived = false) => {
  const { user } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Load from IndexedDB first, then sync from server
  const fetchNotes = useCallback(async () => {
    if (!user) return;

    // 1. Instant: load from IndexedDB cache
    try {
      const cached = await db.notes
        .filter((n) => n.is_archived === showArchived)
        .toArray();
      if (cached.length > 0) {
        const sorted = cached.sort((a, b) => {
          if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
          return b.updated_at.localeCompare(a.updated_at);
        });
        setNotes(sorted as Note[]);
        setLoading(false);
      }
    } catch {
      // IndexedDB not available, continue with network
    }

    // 2. Background: fetch from server
    const { data, error } = await supabase
      .from("notes")
      .select("*")
      .eq("is_archived", showArchived)
      .order("is_pinned", { ascending: false })
      .order("updated_at", { ascending: false });

    if (error) {
      if (loading) setLoading(false);
      return;
    }

    const serverNotes = (data as Note[]) || [];
    setNotes(serverNotes);
    setLoading(false);

    // 3. Cache to IndexedDB in background
    try {
      await cacheNotes(serverNotes as unknown as LocalNote[]);
    } catch {
      // Silently fail cache
    }
  }, [user, showArchived]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const createNote = async (note: Partial<Note>) => {
    if (!user) return null;
    setIsCreating(true);
    const { data, error } = await supabase
      .from("notes")
      .insert({ ...note, user_id: user.id })
      .select()
      .single();
    if (error) {
      toast.error("Failed to create note");
      setIsCreating(false);
      return null;
    }
    const newNote = data as Note;
    // Don't optimistically add — the realtime subscription will trigger refetch
    // Cache for offline
    try {
      await db.notes.put({ ...newNote, _localVersion: 0, _synced: true } as LocalNote);
    } catch {}
    await fetchNotes();
    setIsCreating(false);
    return newNote;
  };

  const updateNote = async (id: string, updates: Partial<Note>) => {
    // Optimistic update
    setNotes((prev) => {
      if (updates.is_archived !== undefined && updates.is_archived !== showArchived) {
        return prev.filter((n) => n.id !== id);
      }
      return prev.map((n) => (n.id === id ? { ...n, ...updates } : n));
    });
    // Update cache optimistically
    try {
      await db.notes.update(id, updates);
    } catch {}

    const { error } = await supabase.from("notes").update(updates).eq("id", id);
    if (error) {
      toast.error("Failed to update note");
      return;
    }

    // Show feedback toasts for common actions
    if (updates.is_archived !== undefined) {
      toast.success(updates.is_archived ? "Note archived" : "Note unarchived");
    }
    if (updates.is_pinned !== undefined) {
      toast.success(updates.is_pinned ? "Note pinned" : "Note unpinned");
    }
  };

  const deleteNote = async (id: string, hardDelete = false) => {
    if (hardDelete) {
      setNotes((prev) => prev.filter((n) => n.id !== id));
      try {
        await db.notes.delete(id);
      } catch {}

      // Delete expenses first — this lets the audit trigger fire while
      // the note row still exists, avoiding a FK violation (409 Conflict).
      await supabase.from("expenses").delete().eq("note_id", id);
      // Now clear out the audit trail so nothing references the note.
      await supabase.from("expense_audits").delete().eq("note_id", id);
      // Finally delete the note itself.
      const { error } = await supabase.from("notes").delete().eq("id", id);
      if (error) {
        toast.error("Failed to permanently delete note");
        await fetchNotes(); // Re-sync on failure
        return;
      }
      toast.success("Note permanently deleted");
      await fetchNotes(); // Re-sync to ensure consistency
    } else {
      // Soft Delete: Append "_trashed_" label
      const noteToTrash = notes.find((n) => n.id === id);
      if (!noteToTrash) return;

      const newLabels = [...new Set([...(noteToTrash.labels || []), "_trashed_"])];
      await updateNote(id, { labels: newLabels });
      toast.success("Moved to Trash");
    }
  };

  const restoreNote = async (id: string) => {
    const noteToRestore = notes.find((n) => n.id === id);
    if (!noteToRestore) return;

    const newLabels = (noteToRestore.labels || []).filter(l => l !== "_trashed_");
    await updateNote(id, { labels: newLabels });
    toast.success("Note restored");
  };

  const generateShareToken = async (noteId: string): Promise<string | null> => {
    const token = crypto.randomUUID();
    const { error } = await supabase
      .from("notes")
      .update({ share_token: token })
      .eq("id", noteId);
    if (error) {
      toast.error("Failed to generate share link");
      return null;
    }
    setNotes((prev) => prev.map((n) => (n.id === noteId ? { ...n, share_token: token } : n)));
    return token;
  };

  const removeShareToken = async (noteId: string) => {
    const { error } = await supabase
      .from("notes")
      .update({ share_token: null })
      .eq("id", noteId);
    if (error) {
      toast.error("Failed to remove share link");
      return;
    }
    setNotes((prev) => prev.map((n) => (n.id === noteId ? { ...n, share_token: null } : n)));
  };

  const addCollaborator = async (
    noteId: string,
    email: string,
    permission: "editor" | "viewer"
  ): Promise<boolean> => {
    if (!user) return false;

    const { data: profile } = await supabase
      .from("profiles")
      .select("user_id")
      .eq("email", email)
      .single();

    if (!profile) {
      toast.error("No user found with that email");
      return false;
    }

    if (profile.user_id === user.id) {
      toast.error("You can't share a note with yourself");
      return false;
    }

    const { error } = await supabase.from("note_collaborators").insert({
      note_id: noteId,
      user_id: profile.user_id,
      permission,
      invited_by: user.id,
      invited_email: email,
    });

    if (error) {
      if (error.code === "23505") {
        toast.error("This user already has access");
      } else {
        toast.error("Failed to add collaborator");
      }
      return false;
    }

    toast.success(`Shared with ${email}`);
    return true;
  };

  const removeCollaborator = async (collaboratorId: string) => {
    const { error } = await supabase
      .from("note_collaborators")
      .delete()
      .eq("id", collaboratorId);
    if (error) {
      toast.error("Failed to remove collaborator");
      return;
    }
    toast.success("Collaborator removed");
  };

  const updateCollaboratorPermission = async (
    collaboratorId: string,
    permission: "editor" | "viewer"
  ) => {
    const { error } = await supabase
      .from("note_collaborators")
      .update({ permission })
      .eq("id", collaboratorId);
    if (error) {
      toast.error("Failed to update permission");
      return;
    }
  };

  const getCollaborators = async (noteId: string): Promise<Collaborator[]> => {
    const { data, error } = await supabase
      .from("note_collaborators")
      .select("*")
      .eq("note_id", noteId);

    if (error) {
      toast.error("Failed to load collaborators");
      return [];
    }

    const collaborators = data as Collaborator[];
    const userIds = collaborators.map((c) => c.user_id);

    if (userIds.length > 0) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, display_name, email, avatar_url")
        .in("user_id", userIds);

      if (profiles) {
        collaborators.forEach((c) => {
          const p = profiles.find((p) => p.user_id === c.user_id);
          if (p) {
            c.profile = {
              display_name: p.display_name,
              email: p.email,
              avatar_url: p.avatar_url,
            };
          }
        });
      }
    }

    return collaborators;
  };

  const joinViaShareToken = async (token: string): Promise<Note | null> => {
    if (!user) return null;

    const { data: note, error } = await supabase
      .from("notes")
      .select("*")
      .eq("share_token", token)
      .single();

    if (error || !note) {
      toast.error("Invalid or expired invite link");
      return null;
    }

    if ((note as Note).user_id === user.id) {
      toast.info("This is your own note");
      return note as Note;
    }

    const { data: existing } = await supabase
      .from("note_collaborators")
      .select("id")
      .eq("note_id", (note as Note).id)
      .eq("user_id", user.id)
      .single();

    if (existing) {
      toast.info("You already have access to this note");
      return note as Note;
    }

    const { error: insertError } = await supabase.from("note_collaborators").insert({
      note_id: (note as Note).id,
      user_id: user.id,
      permission: "viewer" as const,
      invited_email: user.email,
    });

    if (insertError) {
      toast.error("Failed to join note");
      return null;
    }

    toast.success("You now have access to this note!");
    await fetchNotes();
    return note as Note;
  };

  const filteredNotes = notes.filter(
    (n) =>
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const myNotes = filteredNotes.filter((n) => n.user_id === user?.id && !n.labels?.includes("_trashed_"));
  const sharedWithMe = filteredNotes.filter((n) => n.user_id !== user?.id && !n.labels?.includes("_trashed_"));
  const trashedNotes = filteredNotes.filter((n) => n.user_id === user?.id && n.labels?.includes("_trashed_"));

  const pinnedNotes = myNotes.filter((n) => n.is_pinned);
  const otherNotes = myNotes.filter((n) => !n.is_pinned);

  return {
    notes: filteredNotes,
    myNotes,
    sharedWithMe,
    pinnedNotes,
    otherNotes,
    loading,
    isCreating,
    searchQuery,
    setSearchQuery,
    createNote,
    updateNote,
    deleteNote,
    restoreNote,
    trashedNotes,
    generateShareToken,
    removeShareToken,
    addCollaborator,
    removeCollaborator,
    updateCollaboratorPermission,
    getCollaborators,
    joinViaShareToken,
    refetch: fetchNotes,
  };
};
