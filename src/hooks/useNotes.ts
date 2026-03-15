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
  created_at: string;
  updated_at: string;
}

export const useNotes = (showArchived = false) => {
  const { user } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchNotes = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("notes")
      .select("*")
      .eq("user_id", user.id)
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

  const filteredNotes = notes.filter(
    (n) =>
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pinnedNotes = filteredNotes.filter((n) => n.is_pinned);
  const otherNotes = filteredNotes.filter((n) => !n.is_pinned);

  return {
    notes: filteredNotes,
    pinnedNotes,
    otherNotes,
    loading,
    searchQuery,
    setSearchQuery,
    createNote,
    updateNote,
    deleteNote,
    refetch: fetchNotes,
  };
};
