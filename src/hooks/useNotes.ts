import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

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
  const [searchQuery, setSearchQuery] = useState("");

  const fetchNotes = useCallback(async () => {
    if (!user) return;
    // RLS now returns both own notes and shared notes
    const { data, error } = await supabase
      .from("notes")
      .select("*")
      .eq("is_archived", showArchived)
      .order("is_pinned", { ascending: false })
      .order("updated_at", { ascending: false });

    if (error) {
      toast.error("Failed to load notes");
      return;
    }
    setNotes((data as Note[]) || []);
    setLoading(false);
  }, [user, showArchived]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const createNote = async (note: Partial<Note>) => {
    if (!user) return null;
    const { data, error } = await supabase
      .from("notes")
      .insert({ ...note, user_id: user.id })
      .select()
      .single();
    if (error) {
      toast.error("Failed to create note");
      return null;
    }
    setNotes((prev) => [data as Note, ...prev]);
    return data as Note;
  };

  const updateNote = async (id: string, updates: Partial<Note>) => {
    const { error } = await supabase.from("notes").update(updates).eq("id", id);
    if (error) {
      toast.error("Failed to update note");
      return;
    }
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, ...updates } : n)));
  };

  const deleteNote = async (id: string) => {
    const { error } = await supabase.from("notes").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete note");
      return;
    }
    setNotes((prev) => prev.filter((n) => n.id !== id));
    toast.success("Note deleted");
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

    // Look up user by email in profiles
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

    // Fetch profiles for each collaborator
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

  // Join via share token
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

    // Check if already a collaborator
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

    // Add as viewer by default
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

  const myNotes = filteredNotes.filter((n) => n.user_id === user?.id);
  const sharedWithMe = filteredNotes.filter((n) => n.user_id !== user?.id);

  const pinnedNotes = myNotes.filter((n) => n.is_pinned);
  const otherNotes = myNotes.filter((n) => !n.is_pinned);

  return {
    notes: filteredNotes,
    myNotes,
    sharedWithMe,
    pinnedNotes,
    otherNotes,
    loading,
    searchQuery,
    setSearchQuery,
    createNote,
    updateNote,
    deleteNote,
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
