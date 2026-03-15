import { useState, memo, useCallback, useEffect } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Trash2, Plus, X, Receipt } from "lucide-react";
import type { Expense } from "@/stores/expenseStore";

interface Participant {
  userId: string;
  displayName: string;
}

interface ExpenseDetailSheetProps {
  expense: Expense | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  participants: Participant[];
  onUpdatePayer: (expenseId: string, payerId: string) => void;
  onAddItem: (expenseId: string, name: string, price: number) => Promise<string | null>;
  onUpdateItem: (itemId: string, updates: { name?: string; price?: number }) => void;
  onDeleteItem: (itemId: string) => void;
  onSetParticipants: (itemId: string, userIds: string[]) => void;
  onDeleteExpense: (expenseId: string) => void;
}

const ExpenseDetailSheet = memo(({
  expense,
  open,
  onOpenChange,
  participants,
  onUpdatePayer,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onSetParticipants,
  onDeleteExpense,
}: ExpenseDetailSheetProps) => {
  const [newItemName, setNewItemName] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const allIds = participants.map((p) => p.userId);
  const [newItemParticipants, setNewItemParticipants] = useState<string[]>(allIds);

  useEffect(() => {
    setNewItemParticipants(allIds);
  }, [participants.length]);

  // Reset form when sheet opens
  useEffect(() => {
    if (open) {
      setNewItemName("");
      setNewItemPrice("");
      setNewItemParticipants(allIds);
    }
  }, [open]);

  const handleAddItem = useCallback(async () => {
    if (!expense) return;
    const name = newItemName.trim();
    const price = parseFloat(newItemPrice);
    if (!name || isNaN(price) || price <= 0) return;
    const itemId = await onAddItem(expense.id, name, price);
    if (itemId) {
      const finalParticipants = newItemParticipants.length > 0 ? newItemParticipants : allIds;
      onSetParticipants(itemId, finalParticipants);
      setNewItemName("");
      setNewItemPrice("");
      setNewItemParticipants(allIds);
    }
  }, [expense, newItemName, newItemPrice, onAddItem, onSetParticipants, newItemParticipants, allIds]);

  const handleDelete = useCallback(() => {
    if (!expense) return;
    onDeleteExpense(expense.id);
    onOpenChange(false);
  }, [expense, onDeleteExpense, onOpenChange]);

  if (!expense) return null;

  const total = expense.items.reduce((sum, item) => sum + item.price, 0);
  const payerName = participants.find((p) => p.userId === expense.payer_id)?.displayName || "Unknown";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-2xl max-h-[85vh] flex flex-col p-0">
        <SheetHeader className="px-5 pt-5 pb-0">
          <div className="flex items-center justify-between">
            <SheetTitle className="flex items-center gap-2 text-base">
              <Receipt className="h-4 w-4 text-primary" />
              Expense Details
            </SheetTitle>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={handleDelete}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
          <SheetDescription className="sr-only">Edit expense details</SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Paid by section */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Paid by</label>
            <Select value={expense.payer_id} onValueChange={(v) => onUpdatePayer(expense.id, v)}>
              <SelectTrigger className="h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {participants.map((p) => (
                  <SelectItem key={p.userId} value={p.userId}>
                    {p.displayName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Separator />

          {/* Items list */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Items</label>
              <span className="text-sm font-semibold text-foreground">₹{total.toFixed(2)}</span>
            </div>

            {expense.items.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">No items yet. Add one below.</p>
            )}

            {expense.items.map((item) => {
              const itemParticipantIds = item.participants.map((p) => p.user_id);
              return (
                <div key={item.id} className="rounded-xl border bg-secondary/30 p-3 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      defaultValue={item.name}
                      onBlur={(e) => {
                        const v = e.target.value.trim();
                        if (v && v !== item.name) onUpdateItem(item.id, { name: v });
                      }}
                      className="flex-1 text-sm font-medium bg-transparent outline-none border-b border-transparent focus:border-primary/30 transition-colors pb-0.5"
                      placeholder="Item name"
                    />
                    <div className="flex items-center gap-0.5">
                      <span className="text-xs text-muted-foreground">₹</span>
                      <input
                        type="number"
                        defaultValue={item.price}
                        onBlur={(e) => {
                          const v = parseFloat(e.target.value) || 0;
                          if (v !== item.price) onUpdateItem(item.id, { price: v });
                        }}
                        className="w-20 text-sm font-semibold bg-transparent outline-none text-right border-b border-transparent focus:border-primary/30 transition-colors pb-0.5"
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 shrink-0 text-muted-foreground hover:text-destructive"
                      onClick={() => onDeleteItem(item.id)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>

                  {/* Participant chips */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Split:</span>
                    <button
                      onClick={() => {
                        const allSelected = participants.every((p) => itemParticipantIds.includes(p.userId));
                        onSetParticipants(item.id, allSelected ? [] : allIds);
                      }}
                      className="text-[10px] px-2 py-0.5 rounded-full border border-border text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors font-medium"
                    >
                      {participants.every((p) => itemParticipantIds.includes(p.userId)) ? "None" : "All"}
                    </button>
                    {participants.map((p) => {
                      const selected = itemParticipantIds.includes(p.userId);
                      return (
                        <button
                          key={p.userId}
                          onClick={() => {
                            const newIds = selected
                              ? itemParticipantIds.filter((id) => id !== p.userId)
                              : [...itemParticipantIds, p.userId];
                            onSetParticipants(item.id, newIds);
                          }}
                          className={`text-[11px] px-2.5 py-0.5 rounded-full border transition-all ${
                            selected
                              ? "bg-primary text-primary-foreground border-primary shadow-sm"
                              : "bg-background text-muted-foreground border-border hover:border-primary/40"
                          }`}
                        >
                          {p.displayName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <Separator />

          {/* Add item form */}
          <div className="space-y-3">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Add Item</label>
            <div className="flex items-center gap-2">
              <Input
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder="Item name"
                className="h-10 flex-1"
                onKeyDown={(e) => e.key === "Enter" && handleAddItem()}
              />
              <Input
                type="number"
                value={newItemPrice}
                onChange={(e) => setNewItemPrice(e.target.value)}
                placeholder="₹ Price"
                className="h-10 w-28"
                onKeyDown={(e) => e.key === "Enter" && handleAddItem()}
              />
            </div>

            {participants.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Split:</span>
                <button
                  onClick={() => {
                    const allSelected = participants.every((p) => newItemParticipants.includes(p.userId));
                    setNewItemParticipants(allSelected ? [] : allIds);
                  }}
                  className="text-[10px] px-2 py-0.5 rounded-full border border-border text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors font-medium"
                >
                  {participants.every((p) => newItemParticipants.includes(p.userId)) ? "None" : "All"}
                </button>
                {participants.map((p) => {
                  const selected = newItemParticipants.includes(p.userId);
                  return (
                    <button
                      key={p.userId}
                      onClick={() =>
                        setNewItemParticipants((prev) =>
                          prev.includes(p.userId) ? prev.filter((id) => id !== p.userId) : [...prev, p.userId]
                        )
                      }
                      className={`text-[11px] px-2.5 py-0.5 rounded-full border transition-all ${
                        selected
                          ? "bg-primary text-primary-foreground border-primary shadow-sm"
                          : "bg-background text-muted-foreground border-border hover:border-primary/40"
                      }`}
                    >
                      {p.displayName}
                    </button>
                  );
                })}
              </div>
            )}

            <Button onClick={handleAddItem} className="w-full h-10 gap-2" disabled={!newItemName.trim() || !newItemPrice}>
              <Plus className="h-4 w-4" />
              Add Item
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
});
ExpenseDetailSheet.displayName = "ExpenseDetailSheet";

export default ExpenseDetailSheet;
