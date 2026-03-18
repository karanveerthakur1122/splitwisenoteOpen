import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { Input } from "@/components/ui/input";
import { SPRING, DISMISS_THRESHOLD } from "@/hooks/useGestureSpring";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Pin, Trash2, UserPlus, Plus, Receipt, Users, Undo2, Redo2, History } from "lucide-react";
import CollaboratorManager from "./CollaboratorManager";
import { cn } from "@/lib/utils";
import type { Note } from "@/hooks/useNotes";

import { useAuth } from "@/hooks/useAuth";
import { useRealtimeNote, type PresenceUser } from "@/hooks/useRealtimeNote";
import { useExpenseStore } from "@/stores/expenseStore";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import ExpenseBlock from "./ExpenseBlock";
import ExpenseSummary from "./ExpenseSummary";
import ExpenseDetailSheet from "./ExpenseDetailSheet";
import ExpenseHistorySheet from "./ExpenseHistorySheet";
import type { Collaborator } from "@/hooks/useNotes";

interface NoteEditorDialogProps {
  note: Note | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: (id: string, updates: Partial<Note>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onShare?: (note: Note) => void;
  onGetCollaborators?: (noteId: string) => Promise<Collaborator[]>;
  onRemoveCollaborator?: (collaboratorId: string) => Promise<void>;
  onUpdateCollaboratorPermission?: (collaboratorId: string, permission: "editor" | "viewer") => Promise<void>;
}

interface Participant {
  userId: string;
  displayName: string;
}

const NoteEditorDialog = ({ note, open, onOpenChange, onUpdate, onDelete, onShare, onGetCollaborators, onRemoveCollaborator, onUpdateCollaboratorPermission }: NoteEditorDialogProps) => {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [showExpenses, setShowExpenses] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [editingExpense, setEditingExpense] = useState<import("@/stores/expenseStore").Expense | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const isLocalChangeRef = useRef(false);

  const noteId = open && note ? note.id : null;

  const { presenceUsers, trackTyping } = useRealtimeNote({
    noteId,
    onRemoteUpdate: useCallback((updatedNote: Partial<Note>) => {
      if (!isLocalChangeRef.current) {
        if (updatedNote.title !== undefined) setTitle(updatedNote.title);
        if (updatedNote.content !== undefined) setContent(updatedNote.content);
      }
      isLocalChangeRef.current = false;
    }, []),
  });

  // Zustand store
  const fetchExpenses = useExpenseStore((s) => s.fetchExpenses);
  const EMPTY: import("@/stores/expenseStore").Expense[] = useMemo(() => [], []);
  const storeExpenses = useExpenseStore((s) => noteId ? s.expenses[noteId] : undefined);
  const expenses = storeExpenses || EMPTY;
  const addExpense = useExpenseStore((s) => s.addExpense);
  const deleteExpense = useExpenseStore((s) => s.deleteExpense);
  const updateExpensePayer = useExpenseStore((s) => s.updateExpensePayer);
  const addItem = useExpenseStore((s) => s.addItem);
  const updateItem = useExpenseStore((s) => s.updateItem);
  const deleteItem = useExpenseStore((s) => s.deleteItem);
  const setItemParticipants = useExpenseStore((s) => s.setItemParticipants);
  const undoStack = useExpenseStore((s) => s.undoStack);
  const redoStack = useExpenseStore((s) => s.redoStack);
  const undo = useExpenseStore((s) => s.undo);
  const redo = useExpenseStore((s) => s.redo);

  // Fetch expenses when note opens
  useEffect(() => {
    if (noteId) fetchExpenses(noteId);
  }, [noteId, fetchExpenses]);

  // Realtime subscription for this note's expenses
  useEffect(() => {
    if (!noteId) return;
    const channel = supabase
      .channel(`exp-${noteId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "expenses", filter: `note_id=eq.${noteId}` }, () => fetchExpenses(noteId))
      .on("postgres_changes", { event: "*", schema: "public", table: "expense_items" }, () => fetchExpenses(noteId))
      .on("postgres_changes", { event: "*", schema: "public", table: "expense_item_participants" }, () => fetchExpenses(noteId))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [noteId, fetchExpenses]);

  // Stable callbacks bound to noteId
  const handleAddExpense = useCallback(async () => {
    if (!user || !noteId) return;
    const expenseId = await addExpense(noteId, user.id);
    setShowExpenses(true);
    // Open the new expense in detail sheet
    if (expenseId) {
      // We need to wait for the store to update, then find it
      setTimeout(() => {
        const latest = useExpenseStore.getState().expenses[noteId];
        const newExp = latest?.find((e) => e.id === expenseId);
        if (newExp) setEditingExpense(newExp);
      }, 100);
    }
  }, [user, noteId, addExpense]);

  const handleDeleteExpense = useCallback((expenseId: string) => {
    if (noteId) deleteExpense(noteId, expenseId);
  }, [noteId, deleteExpense]);

  const handleUpdatePayer = useCallback((expenseId: string, payerId: string) => {
    if (noteId) updateExpensePayer(noteId, expenseId, payerId);
  }, [noteId, updateExpensePayer]);

  const handleAddItem = useCallback(async (expenseId: string, name: string, price: number) => {
    if (!noteId) return null;
    return addItem(noteId, expenseId, name, price);
  }, [noteId, addItem]);

  const handleUpdateItem = useCallback((itemId: string, updates: { name?: string; price?: number }) => {
    if (noteId) updateItem(noteId, itemId, updates);
  }, [noteId, updateItem]);

  const handleDeleteItem = useCallback((itemId: string) => {
    if (noteId) deleteItem(noteId, itemId);
  }, [noteId, deleteItem]);

  const handleSetParticipants = useCallback((itemId: string, userIds: string[]) => {
    if (noteId) setItemParticipants(noteId, itemId, userIds);
  }, [noteId, setItemParticipants]);

  // Load participants (owner + collaborators)
  useEffect(() => {
    if (!note || !open || !user) return;
    const loadParticipants = async () => {
      const parts: Participant[] = [];
      if (note.user_id === user.id) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("display_name, email")
          .eq("user_id", user.id)
          .single();
        parts.push({
          userId: user.id,
          displayName: profile?.display_name || profile?.email || user.email || "You",
        });
      } else {
        const { data: ownerProfile } = await supabase
          .from("profiles")
          .select("display_name, email, user_id")
          .eq("user_id", note.user_id)
          .single();
        if (ownerProfile) {
          parts.push({ userId: ownerProfile.user_id, displayName: ownerProfile.display_name || ownerProfile.email || "Owner" });
        }
        const { data: myProfile } = await supabase
          .from("profiles")
          .select("display_name, email")
          .eq("user_id", user.id)
          .single();
        parts.push({
          userId: user.id,
          displayName: myProfile?.display_name || myProfile?.email || user.email || "You",
        });
      }
      if (onGetCollaborators) {
        const collabs = await onGetCollaborators(note.id);
        for (const c of collabs) {
          if (!parts.find((p) => p.userId === c.user_id)) {
            parts.push({
              userId: c.user_id,
              displayName: c.profile?.display_name || c.profile?.email || c.invited_email || "User",
            });
          }
        }
      }
      setParticipants(parts);
    };
    loadParticipants();
  }, [note, open, user, onGetCollaborators]);

  useEffect(() => {
    if (expenses.length > 0) setShowExpenses(true);
  }, [expenses.length]);

  useEffect(() => {
    if (note) {
      setTitle(note.title);
      setContent(note.content);
    }
  }, [note]);

  const debouncedSave = useCallback(
    (id: string, updates: Partial<Note>) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        isLocalChangeRef.current = true;
        supabase.from("notes").update(updates).eq("id", id).then();
      }, 500);
    },
    []
  );

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = e.target.value;
    setTitle(newTitle);
    trackTyping(true);
    if (note) debouncedSave(note.id, { title: newTitle, content });
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    setContent(newContent);
    trackTyping(true);
    if (note) debouncedSave(note.id, { title, content: newContent });
  };

  const handleClose = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (note && (title !== note.title || content !== note.content)) {
      onUpdate(note.id, { title, content });
    }
    onOpenChange(false);
    
    setShowExpenses(false);
  };

  const reducedMotion = useReducedMotion();
  const dragY = useMotionValue(0);
  const dragOpacity = useTransform(dragY, [0, DISMISS_THRESHOLD * 1.5], [1, 0.2]);
  const dragScale = useTransform(dragY, [0, DISMISS_THRESHOLD * 1.5], [1, 0.9]);

  // Reset drag position when dialog opens
  useEffect(() => {
    if (open) dragY.set(0);
  }, [open, dragY]);

  const handleDragEnd = useCallback((_: any, info: { offset: { y: number }; velocity: { y: number } }) => {
    if (info.offset.y > DISMISS_THRESHOLD || info.velocity.y > 400) {
      animate(dragY, window.innerHeight * 0.6, {
        type: "spring",
        ...SPRING.dismiss,
        onComplete: () => {
          handleClose();
          dragY.set(0);
        },
      });
    } else {
      animate(dragY, 0, { type: "spring", ...SPRING.dismiss });
    }
  }, [handleClose, dragY]);

  if (!note) return null;

  const isOwner = note.user_id === user?.id;
  const noteColorTint: Record<string, string> = {
    default: "",
    coral: "bg-note-coral/30",
    peach: "bg-note-peach/30",
    sand: "bg-note-sand/30",
    mint: "bg-note-mint/30",
    sage: "bg-note-sage/30",
    fog: "bg-note-fog/30",
    storm: "bg-note-storm/30",
    dusk: "bg-note-dusk/30",
    blossom: "bg-note-blossom/30",
    clay: "bg-note-clay/30",
    chalk: "bg-note-chalk/30",
  };
  const colorClass = noteColorTint[note.color] || "";
  const typingUsers = presenceUsers.filter((u) => u.isTyping);
  return (
    <>
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className={cn("sm:max-w-lg max-h-[85vh] flex flex-col overflow-hidden p-0", colorClass)}>
        <motion.div
          className="flex flex-col flex-1 overflow-hidden"
          style={{
            y: reducedMotion ? undefined : dragY,
            opacity: reducedMotion ? undefined : dragOpacity,
            scale: reducedMotion ? undefined : dragScale,
            willChange: "transform, opacity",
          }}
          drag={reducedMotion ? false : "y"}
          dragConstraints={{ top: 0 }}
          dragElastic={{ top: 0.02, bottom: 0.35 }}
          onDragEnd={handleDragEnd}
        >
          {/* Drag handle */}
          <div className="flex justify-center pt-3 pb-1 cursor-grab active:cursor-grabbing touch-none">
            <div className="w-9 h-1 rounded-full bg-foreground/20" />
          </div>
        <div className="flex-1 overflow-y-auto p-6 pb-0 relative z-10">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="sr-only">Edit note</DialogTitle>
              {presenceUsers.length > 0 && (
                <div className="flex items-center gap-1">
                  {presenceUsers.map((pu) => (
                    <Tooltip key={pu.userId}>
                      <TooltipTrigger asChild>
                        <div className="relative">
                          <Avatar className="h-7 w-7" style={{ outline: `2px solid ${pu.color}`, outlineOffset: '1px' }}>
                            <AvatarFallback
                              className="text-[10px] font-semibold"
                              style={{ backgroundColor: pu.color, color: "white" }}
                            >
                              {pu.displayName[0]?.toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          {pu.isTyping && (
                            <span
                              className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card animate-pulse"
                              style={{ backgroundColor: pu.color }}
                            />
                          )}
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="bottom">
                        <p className="text-xs">{pu.displayName}{pu.isTyping ? " (typing...)" : ""}</p>
                      </TooltipContent>
                    </Tooltip>
                  ))}
                </div>
              )}
            </div>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              value={title}
              onChange={handleTitleChange}
              placeholder="Title"
              className="border-0 bg-transparent px-0 text-base font-medium focus-visible:ring-0"
            />
            <Textarea
              value={content}
              onChange={handleContentChange}
              placeholder="Note content..."
              className="border-0 bg-transparent px-0 min-h-[120px] resize-none focus-visible:ring-0"
            />

            {typingUsers.length > 0 && (
              <p className="text-xs text-muted-foreground animate-pulse">
                {typingUsers.map((u) => u.displayName).join(", ")}{" "}
                {typingUsers.length === 1 ? "is" : "are"} typing...
              </p>
            )}

            {showExpenses && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Receipt className="h-3.5 w-3.5" />
                    Expenses
                  </p>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 mr-2 border-r border-white/10 pr-3">
                      <Button
                        variant="ghost" 
                        size="icon" 
                        className="h-7 w-7" 
                        disabled={undoStack.length === 0}
                        onClick={undo}
                        title="Undo"
                      >
                        <Undo2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost" 
                        size="icon" 
                        className="h-7 w-7" 
                        disabled={redoStack.length === 0}
                        onClick={redo}
                        title="Redo"
                      >
                        <Redo2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost" 
                        size="icon" 
                        className="h-7 w-7"
                        onClick={() => setShowHistory(true)}
                        title="History"
                      >
                        <History className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <Button variant="outline" size="sm" className="h-7 gap-1 text-xs" onClick={handleAddExpense}>
                      <Plus className="h-3 w-3" />
                      Add Expense
                    </Button>
                  </div>
                </div>

                {expenses.map((expense) => (
                  <ExpenseBlock
                    key={expense.id}
                    expense={expense}
                    participants={participants}
                    onClick={() => setEditingExpense(expense)}
                    onDelete={handleDeleteExpense}
                  />
                ))}

                <ExpenseSummary expenses={expenses} participants={participants} />
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 p-4 pt-2 border-t border-white/10 shrink-0 relative z-10">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => onUpdate(note.id, { is_pinned: !note.is_pinned })}
          >
            <Pin className="h-4 w-4" fill={note.is_pinned ? "currentColor" : "none"} />
          </Button>
          {isOwner && onShare && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => onShare(note)}
              title="Share"
            >
              <UserPlus className="h-4 w-4" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => setShowMembers(true)}
            title="Members"
          >
            <Users className="h-4 w-4" />
          </Button>
          {!showExpenses && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={handleAddExpense}
              title="Add Expense"
            >
              <Receipt className="h-4 w-4" />
            </Button>
          )}
          {isOwner && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-destructive hover:text-destructive"
              onClick={() => {
                onDelete(note.id);
                onOpenChange(false);
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
          <div className="flex-1" />
          <Button variant="ghost" size="sm" onClick={handleClose}>
            Close
          </Button>
        </div>
        </motion.div>
      </DialogContent>
    </Dialog>

    <ExpenseDetailSheet
      expense={editingExpense ? expenses.find((e) => e.id === editingExpense.id) || editingExpense : null}
      open={!!editingExpense}
      onOpenChange={(open) => { if (!open) setEditingExpense(null); }}
      participants={participants}
      onUpdatePayer={handleUpdatePayer}
      onAddItem={handleAddItem}
      onUpdateItem={handleUpdateItem}
      onDeleteItem={handleDeleteItem}
      onSetParticipants={handleSetParticipants}
      onDeleteExpense={handleDeleteExpense}
    />
    {note && (
      <CollaboratorManager
        noteId={note.id}
        noteOwnerId={note.user_id}
        open={showMembers}
        onOpenChange={setShowMembers}
        onGetCollaborators={onGetCollaborators}
        onRemoveCollaborator={onRemoveCollaborator}
        onUpdatePermission={onUpdateCollaboratorPermission}
        onLeaveNote={() => onOpenChange(false)}
      />
    )}
    <ExpenseHistorySheet
      noteId={noteId}
      open={showHistory}
      onOpenChange={setShowHistory}
    />
    </>
  );
};

export default NoteEditorDialog;
