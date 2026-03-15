import { memo } from "react";
import { ArrowRight, Receipt } from "lucide-react";
import { useSettlementWorker } from "@/hooks/useSettlementWorker";
import type { Expense } from "@/stores/expenseStore";

interface NoteExpensePreviewProps {
  expenses: Expense[];
  profileMap?: Record<string, string>;
}

const NoteExpensePreview = memo(({ expenses, profileMap = {} }: NoteExpensePreviewProps) => {
  const { balances, settlements, total } = useSettlementWorker(expenses, profileMap);

  if (expenses.length === 0) return null;

  return (
    <div className="mt-2 pt-2 border-t border-border/50 space-y-1.5">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Receipt className="h-3 w-3" />
        <span className="font-medium">₹{total}</span>
        <span>·</span>
        <span>{expenses.length} expense{expenses.length > 1 ? "s" : ""}</span>
      </div>
      {settlements.length > 0 && (
        <div className="space-y-1">
          {settlements.slice(0, 3).map((s, i) => (
            <div key={i} className="flex items-center gap-1 text-xs">
              <span className="font-medium truncate max-w-[70px] text-foreground">{s.from}</span>
              <ArrowRight className="h-2.5 w-2.5 text-muted-foreground shrink-0" />
              <span className="font-medium truncate max-w-[70px] text-foreground">{s.to}</span>
              <span className="text-muted-foreground ml-auto font-semibold">₹{s.amount}</span>
            </div>
          ))}
          {settlements.length > 3 && (
            <p className="text-xs text-muted-foreground">+{settlements.length - 3} more</p>
          )}
        </div>
      )}
      {settlements.length === 0 && balances.length > 0 && (
        <p className="text-xs text-accent-foreground">All settled ✓</p>
      )}
    </div>
  );
});
NoteExpensePreview.displayName = "NoteExpensePreview";

export default NoteExpensePreview;
