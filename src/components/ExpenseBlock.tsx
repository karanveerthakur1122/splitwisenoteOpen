import { memo } from "react";
import { Receipt } from "lucide-react";
import type { Expense } from "@/stores/expenseStore";
import SwipeableRow from "./SwipeableRow";

interface Participant {
  userId: string;
  displayName: string;
}

interface ExpenseBlockProps {
  expense: Expense;
  participants: Participant[];
  onClick: () => void;
  onDelete?: (expenseId: string) => void;
}

const ExpenseBlock = memo(({ expense, participants, onClick, onDelete }: ExpenseBlockProps) => {
  const total = expense.items.reduce((sum, item) => sum + item.price, 0);
  const payerName = participants.find((p) => p.userId === expense.payer_id)?.displayName || "Unknown";
  const itemCount = expense.items.length;

  const content = (
    <button
      onClick={onClick}
      className="w-full text-left rounded-xl border bg-card hover:bg-accent/50 p-3.5 flex items-center gap-3 transition-colors group"
    >
      <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/15 transition-colors">
        <Receipt className="h-4 w-4 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium truncate">
            {itemCount === 0
              ? "No items"
              : expense.items.map((i) => i.name).filter(Boolean).join(", ") || `${itemCount} item${itemCount !== 1 ? "s" : ""}`}
          </span>
          <span className="text-sm font-semibold shrink-0">₹{total.toFixed(2)}</span>
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">
          Paid by {payerName} · {itemCount} item{itemCount !== 1 ? "s" : ""}
        </p>
      </div>
    </button>
  );

  if (onDelete) {
    return (
      <SwipeableRow onSwipeAction={() => onDelete(expense.id)}>
        {content}
      </SwipeableRow>
    );
  }

  return content;
});
ExpenseBlock.displayName = "ExpenseBlock";

export default ExpenseBlock;
