import { useState, memo, useCallback, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2, Plus, X } from "lucide-react";
import type { Expense } from "@/stores/expenseStore";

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

/** Uncontrolled input that commits on blur/enter with debounce */
const DebouncedInput = memo(({
  defaultValue,
  onCommit,
  type = "text",
  placeholder,
  className,
}: {
  defaultValue: string | number;
  onCommit: (value: string) => void;
  type?: string;
  placeholder?: string;
  className?: string;
}) => {
  const ref = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  // Sync defaultValue when it changes externally
  useEffect(() => {
    if (ref.current && ref.current !== document.activeElement) {
      ref.current.value = String(defaultValue);
    }
  }, [defaultValue]);

  const commit = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (ref.current) onCommit(ref.current.value);
  }, [onCommit]);

  const handleChange = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (ref.current) onCommit(ref.current.value);
    }, 300);
  }, [onCommit]);

  return (
    <input
      ref={ref}
      type={type}
      defaultValue={defaultValue}
      placeholder={placeholder}
      className={className}
      onChange={handleChange}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && commit()}
    />
  );
});
DebouncedInput.displayName = "DebouncedInput";

const ItemRow = memo(({
  item,
  participants,
  onUpdateItem,
  onDeleteItem,
  onSetParticipants,
}: {
  item: Expense["items"][0];
  participants: Participant[];
  onUpdateItem: (itemId: string, updates: { name?: string; price?: number }) => void;
  onDeleteItem: (itemId: string) => void;
  onSetParticipants: (itemId: string, userIds: string[]) => void;
}) => {
  const itemParticipantIds = item.participants.map((p) => p.user_id);

  return (
    <div className="flex flex-col gap-1.5 p-2 rounded-md bg-secondary/50 border">
      <div className="flex items-center gap-2">
        <DebouncedInput
          defaultValue={item.name}
          onCommit={(v) => onUpdateItem(item.id, { name: v })}
          placeholder="Item name"
          className="h-7 text-sm flex-1 border-0 bg-transparent px-1 outline-none"
        />
        <div className="flex items-center gap-1">
          <span className="text-xs text-muted-foreground">₹</span>
          <DebouncedInput
            type="number"
            defaultValue={item.price}
            onCommit={(v) => onUpdateItem(item.id, { price: parseFloat(v) || 0 })}
            className="h-7 text-sm w-20 border-0 bg-transparent px-1 outline-none"
          />
        </div>
        <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => onDeleteItem(item.id)}>
          <X className="h-3 w-3" />
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <span className="text-xs text-muted-foreground font-medium mr-0.5">Between:</span>
        <button
          onClick={() => {
            const allSelected = participants.every((p) => itemParticipantIds.includes(p.userId));
            onSetParticipants(item.id, allSelected ? [] : participants.map((p) => p.userId));
          }}
          className="text-[10px] px-1.5 py-0.5 rounded border border-border text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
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
});
ItemRow.displayName = "ItemRow";

const ExpenseBlock = memo(({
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
  const allIds = participants.map((p) => p.userId);
  const [newItemParticipants, setNewItemParticipants] = useState<string[]>(allIds);

  // Keep in sync when participants list changes
  useEffect(() => {
    setNewItemParticipants(allIds);
  }, [participants.length]);

  const toggleNewParticipant = useCallback((userId: string) => {
    setNewItemParticipants((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  }, []);

  const handleAddItem = useCallback(async () => {
    const name = newItemName.trim();
    const price = parseFloat(newItemPrice);
    if (!name || isNaN(price) || price <= 0) return;
    const itemId = await onAddItem(expense.id, name, price);
    if (itemId) {
      // If none selected, default to all
      const finalParticipants = newItemParticipants.length > 0 ? newItemParticipants : allIds;
      onSetParticipants(itemId, finalParticipants);
      setNewItemName("");
      setNewItemPrice("");
      setNewItemParticipants(allIds);
    }
  }, [newItemName, newItemPrice, expense.id, onAddItem, onSetParticipants, newItemParticipants, allIds]);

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

      <div className="space-y-2">
        {expense.items.map((item) => (
          <ItemRow
            key={item.id}
            item={item}
            participants={participants}
            onUpdateItem={onUpdateItem}
            onDeleteItem={onDeleteItem}
            onSetParticipants={onSetParticipants}
          />
        ))}
      </div>

      <div className="space-y-2 p-2 rounded-md border border-dashed border-border/60">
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
        {participants.length > 1 && (
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-xs text-muted-foreground font-medium mr-0.5">Between:</span>
            <button
              onClick={() => {
                const allSelected = participants.every((p) => newItemParticipants.includes(p.userId));
                setNewItemParticipants(allSelected ? [] : allIds);
              }}
              className="text-[10px] px-1.5 py-0.5 rounded border border-border text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
            >
              {participants.every((p) => newItemParticipants.includes(p.userId)) ? "None" : "All"}
            </button>
            {participants.map((p) => {
              const selected = newItemParticipants.includes(p.userId);
              return (
                <button
                  key={p.userId}
                  onClick={() => toggleNewParticipant(p.userId)}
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
        )}
      </div>
    </div>
  );
});
ExpenseBlock.displayName = "ExpenseBlock";

export default ExpenseBlock;
