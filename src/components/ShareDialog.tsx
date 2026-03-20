import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link, Copy, Check, UserPlus, X, Crown, Pencil, Eye } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import type { Note, Collaborator } from "@/hooks/useNotes";

interface ShareDialogProps {
  note: Note | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGenerateShareToken: (noteId: string) => Promise<string | null>;
  onRemoveShareToken: (noteId: string) => Promise<void>;
  onAddCollaborator: (noteId: string, email: string, permission: "editor" | "viewer") => Promise<boolean>;
  onRemoveCollaborator: (collaboratorId: string) => Promise<void>;
  onUpdatePermission: (collaboratorId: string, permission: "editor" | "viewer") => Promise<void>;
  onGetCollaborators: (noteId: string) => Promise<Collaborator[]>;
}

const ShareDialog = ({
  note,
  open,
  onOpenChange,
  onGenerateShareToken,
  onRemoveShareToken,
  onAddCollaborator,
  onRemoveCollaborator,
  onUpdatePermission,
  onGetCollaborators,
}: ShareDialogProps) => {
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  const [permission, setPermission] = useState<"editor" | "viewer">("viewer");
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const isOwner = note?.user_id === user?.id;

  useEffect(() => {
    if (open && note) {
      loadCollaborators();
    }
  }, [open, note]);

  const loadCollaborators = async () => {
    if (!note) return;
    const collabs = await onGetCollaborators(note.id);
    setCollaborators(collabs);
  };

  const handleAddCollaborator = async () => {
    if (!note || !email.trim()) return;
    setLoading(true);
    const success = await onAddCollaborator(note.id, email.trim(), permission);
    if (success) {
      setEmail("");
      await loadCollaborators();
    }
    setLoading(false);
  };

  const handleCopyLink = async () => {
    if (!note) return;
    let token = note.share_token;
    if (!token) {
      token = await onGenerateShareToken(note.id);
    }
    if (token) {
      const link = `${window.location.origin}/join/${token}`;
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast.success("Link copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleRemoveLink = async () => {
    if (!note) return;
    await onRemoveShareToken(note.id);
    toast.success("Share link removed");
  };

  if (!note) return null;

  const permissionIcon = (p: string) => {
    switch (p) {
      case "owner": return <Crown className="h-3.5 w-3.5" />;
      case "editor": return <Pencil className="h-3.5 w-3.5" />;
      case "viewer": return <Eye className="h-3.5 w-3.5" />;
      default: return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Share Note
          </DialogTitle>
          <DialogDescription className="sr-only">
            Manage who has access to this note and their permissions.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {/* Add by email */}
          {isOwner && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Add people</p>
              <div className="flex gap-2">
                <Input
                  placeholder="Enter email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1"
                  onKeyDown={(e) => e.key === "Enter" && handleAddCollaborator()}
                />
                <Select value={permission} onValueChange={(v) => setPermission(v as "editor" | "viewer")}>
                  <SelectTrigger className="w-[110px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="editor">Editor</SelectItem>
                    <SelectItem value="viewer">Viewer</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={handleAddCollaborator} disabled={loading || !email.trim()} size="icon">
                  <UserPlus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* Invite link */}
          {isOwner && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Invite link</p>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1 justify-start gap-2" onClick={handleCopyLink}>
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copied!" : note.share_token ? "Copy invite link" : "Generate & copy link"}
                </Button>
                {note.share_token && (
                  <Button variant="ghost" size="icon" onClick={handleRemoveLink} title="Remove link">
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
              {note.share_token && (
                <p className="text-xs text-muted-foreground">
                  Anyone with this link can join as a viewer
                </p>
              )}
            </div>
          )}

          {/* People with access */}
          <div className="space-y-2">
            <p className="text-sm font-medium">People with access</p>
            <div className="space-y-2 max-h-[200px] overflow-y-auto">
              {/* Owner */}
              <div className="flex items-center gap-3 py-1.5">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                    {user?.user_metadata?.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "?"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {isOwner ? "You" : "Owner"}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                </div>
                <Badge variant="secondary" className="gap-1 text-xs">
                  <Crown className="h-3 w-3" /> Owner
                </Badge>
              </div>

              {/* Collaborators */}
              {collaborators.map((collab) => (
                <div key={collab.id} className="flex items-center gap-3 py-1.5">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-accent text-accent-foreground text-xs">
                      {collab.profile?.display_name?.[0]?.toUpperCase() ||
                        collab.profile?.email?.[0]?.toUpperCase() ||
                        collab.invited_email?.[0]?.toUpperCase() || "?"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {collab.profile?.display_name || collab.profile?.email || collab.invited_email}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {collab.profile?.email || collab.invited_email}
                    </p>
                  </div>
                  {isOwner ? (
                    <div className="flex items-center gap-1">
                      <Select
                        value={collab.permission}
                        onValueChange={(v) => {
                          onUpdatePermission(collab.id, v as "editor" | "viewer");
                          setCollaborators((prev) =>
                            prev.map((c) =>
                              c.id === collab.id ? { ...c, permission: v as "editor" | "viewer" } : c
                            )
                          );
                        }}
                      >
                        <SelectTrigger className="w-[100px] h-8 text-xs">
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
                        className="h-8 w-8"
                        onClick={() => {
                          onRemoveCollaborator(collab.id);
                          setCollaborators((prev) => prev.filter((c) => c.id !== collab.id));
                        }}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ) : (
                    <Badge variant="secondary" className="gap-1 text-xs">
                      {permissionIcon(collab.permission)}
                      {collab.permission}
                    </Badge>
                  )}
                </div>
              ))}

              {collaborators.length === 0 && (
                <p className="text-sm text-muted-foreground py-2">No collaborators yet</p>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ShareDialog;
