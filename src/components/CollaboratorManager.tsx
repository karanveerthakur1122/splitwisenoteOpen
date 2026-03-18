import { useState, useEffect, useCallback, useRef } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UserMinus, LogOut, Crown, Users } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Collaborator } from "@/hooks/useNotes";
import { cn } from "@/lib/utils";

interface CollaboratorManagerProps {
  noteId: string;
  noteOwnerId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGetCollaborators?: (noteId: string) => Promise<Collaborator[]>;
  onRemoveCollaborator?: (collaboratorId: string) => Promise<void>;
  onUpdatePermission?: (collaboratorId: string, permission: "editor" | "viewer") => Promise<void>;
  onLeaveNote?: () => void;
}

const AVATAR_COLORS = [
  "hsl(var(--primary))",
  "#f97316", "#06b6d4", "#8b5cf6", "#ec4899", "#14b8a6", "#f59e0b",
];

const CollaboratorManager = ({
  noteId,
  noteOwnerId,
  open,
  onOpenChange,
  onGetCollaborators,
  onRemoveCollaborator,
  onUpdatePermission,
  onLeaveNote,
}: CollaboratorManagerProps) => {
  const { user } = useAuth();
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [ownerProfile, setOwnerProfile] = useState<{ display_name: string | null; email: string | null } | null>(null);
  const [loading, setLoading] = useState(false);
  const hasFetchedRef = useRef(false);
  const getCollabsRef = useRef(onGetCollaborators);
  getCollabsRef.current = onGetCollaborators;

  const isOwner = user?.id === noteOwnerId;

  useEffect(() => {
    if (!open) {
      hasFetchedRef.current = false;
      return;
    }
    if (hasFetchedRef.current || !noteId) return;
    hasFetchedRef.current = true;

    const load = async () => {
      setLoading(true);
      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name, email")
        .eq("user_id", noteOwnerId)
        .maybeSingle();
      setOwnerProfile(profile);

      if (getCollabsRef.current) {
        const collabs = await getCollabsRef.current(noteId);
        setCollaborators(collabs);
      }
      setLoading(false);
    };
    load();
  }, [open, noteId, noteOwnerId]);

  const handleRemove = async (collab: Collaborator) => {
    if (!onRemoveCollaborator) return;
    await onRemoveCollaborator(collab.id);
    setCollaborators((prev) => prev.filter((c) => c.id !== collab.id));
  };

  const handleLeave = async () => {
    if (!user) return;
    const myCollab = collaborators.find((c) => c.user_id === user.id);
    if (myCollab && onRemoveCollaborator) {
      await onRemoveCollaborator(myCollab.id);
      toast.success("You left this note");
      onOpenChange(false);
      onLeaveNote?.();
    }
  };

  const handlePermissionChange = async (collab: Collaborator, permission: "editor" | "viewer") => {
    if (!onUpdatePermission) return;
    await onUpdatePermission(collab.id, permission);
    setCollaborators((prev) =>
      prev.map((c) => (c.id === collab.id ? { ...c, permission } : c))
    );
  };

  const getColorForIndex = (i: number) => AVATAR_COLORS[i % AVATAR_COLORS.length];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="glass-modal rounded-t-2xl border-t border-border/30 max-h-[70vh]">
        <SheetHeader className="pb-4">
          <SheetTitle className="flex items-center gap-2 text-foreground">
            <Users className="h-5 w-5" />
            Members ({1 + collaborators.length})
          </SheetTitle>
        </SheetHeader>

        {loading ? (
          <div className="flex justify-center py-8">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : (
          <div className="space-y-1 overflow-y-auto max-h-[50vh] pb-4">
            {/* Owner */}
            <div className="flex items-center gap-3 rounded-xl px-3 py-3 bg-muted/30">
              <Avatar className="h-9 w-9" style={{ outline: `2px solid ${getColorForIndex(0)}`, outlineOffset: "1px" }}>
                <AvatarFallback
                  className="text-xs font-semibold text-white"
                  style={{ backgroundColor: getColorForIndex(0) }}
                >
                  {(ownerProfile?.display_name || ownerProfile?.email || "O")[0]?.toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate text-foreground">
                  {ownerProfile?.display_name || ownerProfile?.email || "Owner"}
                  {noteOwnerId === user?.id && (
                    <span className="text-muted-foreground ml-1">(You)</span>
                  )}
                </p>
                {ownerProfile?.email && ownerProfile.display_name && (
                  <p className="text-xs text-muted-foreground truncate">{ownerProfile.email}</p>
                )}
              </div>
              <Badge variant="secondary" className="gap-1 shrink-0">
                <Crown className="h-3 w-3" />
                Owner
              </Badge>
            </div>

            {/* Collaborators */}
            {collaborators.map((collab, i) => {
              const name = collab.profile?.display_name || collab.profile?.email || collab.invited_email || "User";
              const isMe = collab.user_id === user?.id;

              return (
                <div
                  key={collab.id}
                  className="flex items-center gap-3 rounded-xl px-3 py-3 hover:bg-muted/20 transition-colors"
                >
                  <Avatar className="h-9 w-9" style={{ outline: `2px solid ${getColorForIndex(i + 1)}`, outlineOffset: "1px" }}>
                    <AvatarFallback
                      className="text-xs font-semibold text-white"
                      style={{ backgroundColor: getColorForIndex(i + 1) }}
                    >
                      {name[0]?.toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate text-foreground">
                      {name}
                      {isMe && <span className="text-muted-foreground ml-1">(You)</span>}
                    </p>
                    {collab.profile?.email && collab.profile.display_name && (
                      <p className="text-xs text-muted-foreground truncate">{collab.profile.email}</p>
                    )}
                  </div>

                  {isOwner ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <Select
                        value={collab.permission}
                        onValueChange={(v) => handlePermissionChange(collab, v as "editor" | "viewer")}
                      >
                        <SelectTrigger className="h-7 w-[90px] text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="editor">Editor</SelectItem>
                          <SelectItem value="viewer">Viewer</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleRemove(collab)}
                        title="Remove member"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ) : isMe ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 gap-1 text-xs text-destructive border-destructive/30 hover:bg-destructive/10"
                      onClick={handleLeave}
                    >
                      <LogOut className="h-3 w-3" />
                      Leave
                    </Button>
                  ) : (
                    <Badge variant="outline" className="text-xs shrink-0">
                      {collab.permission === "editor" ? "Editor" : "Viewer"}
                    </Badge>
                  )}
                </div>
              );
            })}

            {collaborators.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-6">
                No collaborators yet. Share this note to add members.
              </p>
            )}
          </div>
        )}

        {/* Leave button for non-owners at the bottom */}
        {!isOwner && collaborators.some((c) => c.user_id === user?.id) && (
          <div className="pt-2 border-t border-border/20">
            <Button
              variant="outline"
              className="w-full gap-2 text-destructive border-destructive/30 hover:bg-destructive/10"
              onClick={handleLeave}
            >
              <LogOut className="h-4 w-4" />
              Leave this note
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default CollaboratorManager;
