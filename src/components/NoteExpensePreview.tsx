import { useMemo } from "react";
import { ArrowRight, Receipt } from "lucide-react";
import { computeSettlementsFromBalances, type BalanceEntry } from "@/lib/settlements";
import type { Expense } from "@/hooks/useExpenses";

interface NoteExpensePreviewProps {
  expenses: Expense[];
}

const NoteExpensePreview = ({ expenses }: NoteExpensePreviewProps) => {
  const { balances, settlements, total } = useMemo(() => {
    const balMap = new Map<string, number>();
    let total = 0;

    for (const expense of expenses) {
      for (const item of expense.items) {
        const price = item.price;
        total += price;
        const partIds = item.participants.map((p) => p.user_id);
        if (partIds.length === 0) continue;
        const share = price / partIds.length;

        balMap.set(expense.payer_id, (balMap.get(expense.payer_id) || 0) + price);
        for (const uid of partIds) {
          balMap.set(uid, (balMap.get(uid) || 0) - share);
        }
      }
    }

    const balances: BalanceEntry[] = [];
    for (const [userId, balance] of balMap) {
      if (Math.abs(balance) > 0.01) {
        balances.push({ userId, displayName: userId.slice(0, 6), balance: Math.round(balance * 100) / 100 });
      }
    }

    const settlements = computeSettlementsFromBalances(balances);
    return { balances, settlements, total: Math.round(total * 100) / 100 };
  }, [expenses]);

  if (expenses.length === 0) return null;

  return (
    <div className="mt-2 pt-2 border-t border-border/50 space-y-1.5" onClick={(e) => e.stopPropagation()}>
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
              <span className="text-destructive/80 font-medium truncate max-w-[60px]">{s.from.slice(0, 6)}</span>
              <ArrowRight className="h-2.5 w-2.5 text-muted-foreground shrink-0" />
              <span className="text-green-600 dark:text-green-400 font-medium truncate max-w-[60px]">{s.to.slice(0, 6)}</span>
              <span className="text-muted-foreground ml-auto font-semibold">₹{s.amount}</span>
            </div>
          ))}
          {settlements.length > 3 && (
            <p className="text-xs text-muted-foreground">+{settlements.length - 3} more</p>
          )}
        </div>
      )}
      {settlements.length === 0 && balances.length > 0 && (
        <p className="text-xs text-green-600 dark:text-green-400">All settled ✓</p>
      )}
    </div>
  );
};

export default NoteExpensePreview;
