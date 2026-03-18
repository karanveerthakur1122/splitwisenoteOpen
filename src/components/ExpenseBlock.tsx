import { memo, useState } from "react";
import { Receipt } from "lucide-react";
import type { Expense } from "@/stores/expenseStore";
import SwipeableRow from "./SwipeableRow";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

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
  const [showConfirm, setShowConfirm] = useState(false);

  const total = expense.items.reduce((sum, item) => sum + item.price, 0);
  const payerName = participants.find((p) => p.userId === expense.payer_id)?.displayName || "Unknown";
  const itemCount = expense.items.length;
  const dateFormatted = new Date(expense.created_at).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });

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
        <div className="flex items-center justify-between mt-0.5">
          <p className="text-xs text-muted-foreground">
            Paid by {payerName} · {itemCount} item{itemCount !== 1 ? "s" : ""}
          </p>
          <span className="text-[10px] text-muted-foreground/70 shrink-0">{dateFormatted}</span>
        </div>
      </div>
    </button>
  );

  if (onDelete) {
    return (
      <>
        <SwipeableRow onSwipeAction={() => setShowConfirm(true)}>
          {content}
        </SwipeableRow>

        <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
          <AlertDialogContent className="glass-modal border-white/10 w-[90vw] max-w-md rounded-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Expense</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this expense? This action cannot be undone and will affect all participants.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
              <AlertDialogAction
                className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => {
                  setShowConfirm(false);
                  onDelete(expense.id);
                }}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );
  }

  return content;
});
ExpenseBlock.displayName = "ExpenseBlock";

export default ExpenseBlock;
