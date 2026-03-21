import { useEffect, useRef, useCallback, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { RealtimeChannel } from "@supabase/supabase-js";
import type { Note } from "@/hooks/useNotes";

export interface PresenceUser {
  userId: string;
  displayName: string;
  email: string;
  color: string;
  isTyping: boolean;
  lastSeen: string;
}

const PRESENCE_COLORS = [
  "#ef4444", "#f97316", "#eab308", "#22c55e", "#06b6d4",
  "#3b82f6", "#8b5cf6", "#ec4899", "#14b8a6", "#f43f5e",
];

function getPresenceColor(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = ((hash << 5) - hash + userId.charCodeAt(i)) | 0;
  }
  return PRESENCE_COLORS[Math.abs(hash) % PRESENCE_COLORS.length];
}

interface UseRealtimeNoteOptions {
  noteId: string | null;
  onRemoteUpdate: (note: Partial<Note>) => void;
}

export function useRealtimeNote({ noteId, onRemoteUpdate }: UseRealtimeNoteOptions) {
  const { user } = useAuth();
  const channelRef = useRef<RealtimeChannel | null>(null);
  const [presenceUsers, setPresenceUsers] = useState<PresenceUser[]>([]);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (!noteId || !user) return;

    const channel = supabase
      .channel(`note-${noteId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "notes",
          filter: `id=eq.${noteId}`,
        },
        (payload) => {
          const newData = payload.new as Note;
          onRemoteUpdate(newData);
        }
      )
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<PresenceUser>();
        const users: PresenceUser[] = [];
        for (const key of Object.keys(state)) {
          const presences = state[key];
          if (presences && presences.length > 0) {
            const p = presences[0];
            if (p.userId !== user.id) {
              users.push(p);
            }
          }
        }
        setPresenceUsers(users);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            userId: user.id,
            displayName: user.user_metadata?.full_name || user.email?.split("@")[0] || "Anonymous",
            email: user.email || "",
            color: getPresenceColor(user.id),
            isTyping: false,
            lastSeen: new Date().toISOString(),
          });
        }
      });

    channelRef.current = channel;

    return () => {
      channel.unsubscribe();
      channelRef.current = null;
      setPresenceUsers([]);
    };
  }, [noteId, user, onRemoteUpdate]);

  const trackTyping = useCallback(
    (isTyping: boolean) => {
      if (!channelRef.current || !user) return;

      channelRef.current.track({
        userId: user.id,
        displayName: user.user_metadata?.full_name || user.email?.split("@")[0] || "Anonymous",
        email: user.email || "",
        color: getPresenceColor(user.id),
        isTyping,
        lastSeen: new Date().toISOString(),
      });

      if (isTyping) {
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => trackTyping(false), 3000);
      }
    },
    [user]
  );

  return { presenceUsers, trackTyping };
}

/**
 * Hook to subscribe to all notes + collaborator changes for the grid view.
 * Debounces rapid-fire changes (300ms) and listens to both tables.
 */
export function useRealtimeNotesList(onNotesChange: () => void) {
  const { user } = useAuth();
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const debouncedChange = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      onNotesChange();
    }, 300);
  }, [onNotesChange]);

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel("notes-list")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notes" },
        debouncedChange
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "note_collaborators" },
        debouncedChange
      )
      .subscribe();

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      channel.unsubscribe();
    };
  }, [user, debouncedChange]);
}
