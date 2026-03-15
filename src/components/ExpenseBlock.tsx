import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2, Plus, X } from "lucide-react";
import type { Expense } from "@/hooks/useExpenses";

interface Participant {
  userId: string;
  displayName: string;
}

interface ExpenseBlockProps {
  expense: Expense;
  participants: Participant[];
  onUpdatePayer: (expenseId: string, payerId: string) => void;
  onAddItem: (expenseId: string, name: string, price: number) => Promise<string | null>;
  onUpdateItem: (itemId: string, updates: { name?: string; price?: number }) => void;
  onDeleteItem: (itemId: string) => void;
  onSetParticipants: (itemId: string, userIds: string[]) => void;
  onDeleteExpense: (expenseId: string) => void;
}

const ExpenseBlock = ({
  expense,
  participants,
  onUpdatePayer,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onSetParticipants,
  onDeleteExpense,
}: ExpenseBlockProps) => {
  const [newItemName, setNewItemName] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");

  const handleAddItem = async () => {
    const name = newItemName.trim();
    const price = parseFloat(newItemPrice);
    if (!name || isNaN(price) || price <= 0) return;
    const itemId = await onAddItem(expense.id, name, price);
    if (itemId) {
      // Auto-select all participants
      onSetParticipants(itemId, participants.map((p) => p.userId));
      setNewItemName("");
      setNewItemPrice("");
    }
  };

  const payerName = participants.find((p) => p.userId === expense.payer_id)?.displayName || "Unknown";

  return (
    <div className="rounded-lg border bg-card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 flex-1">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Paid by</span>
          <Select value={expense.payer_id} onValueChange={(v) => onUpdatePayer(expense.id, v)}>
            <SelectTrigger className="w-40 h-8 text-sm">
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
        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => onDeleteExpense(expense.id)}>
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Items list */}
      <div className="space-y-2">
        {expense.items.map((item) => {
          const itemParticipantIds = item.participants.map((p) => p.user_id);
          return (
            <div key={item.id} className="flex flex-col gap-1.5 p-2 rounded-md bg-secondary/50 border">
              <div className="flex items-center gap-2">
                <Input
                  value={item.name}
                  onChange={(e) => onUpdateItem(item.id, { name: e.target.value })}
                  placeholder="Item name"
                  className="h-7 text-sm flex-1 border-0 bg-transparent px-1"
                />
                <div className="flex items-center gap-1">
                  <span className="text-xs text-muted-foreground">₹</span>
                  <Input
                    type="number"
                    value={item.price}
                    onChange={(e) => onUpdateItem(item.id, { price: parseFloat(e.target.value) || 0 })}
                    className="h-7 text-sm w-20 border-0 bg-transparent px-1"
                  />
                </div>
                <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => onDeleteItem(item.id)}>
                  <X className="h-3 w-3" />
                </Button>
              </div>
              {/* Participant chips */}
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-xs text-muted-foreground font-medium mr-0.5">Between:</span>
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
                      className={`text-xs px-2 py-0.5 rounded-full border transition-colors ${
                        selected
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-muted-foreground border-border hover:border-primary/50"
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

      {/* Add item row */}
      <div className="flex items-center gap-2">
        <Input
          value={newItemName}
          onChange={(e) => setNewItemName(e.target.value)}
          placeholder="Item name"
          className="h-8 text-sm flex-1"
          onKeyDown={(e) => e.key === "Enter" && handleAddItem()}
        />
        <Input
          type="number"
          value={newItemPrice}
          onChange={(e) => setNewItemPrice(e.target.value)}
          placeholder="Price"
          className="h-8 text-sm w-24"
          onKeyDown={(e) => e.key === "Enter" && handleAddItem()}
        />
        <Button variant="outline" size="sm" className="h-8 gap-1" onClick={handleAddItem}>
          <Plus className="h-3 w-3" />
          Add
        </Button>
      </div>
    </div>
  );
};

export default ExpenseBlock;
