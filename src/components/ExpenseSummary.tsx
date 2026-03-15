import { useMemo } from "react";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { computeSettlementsFromBalances, type BalanceEntry } from "@/lib/settlements";
import type { Expense } from "@/hooks/useExpenses";

interface Participant {
  userId: string;
  displayName: string;
}

interface ExpenseSummaryProps {
  expenses: Expense[];
  participants: Participant[];
}

const ExpenseSummary = ({ expenses, participants }: ExpenseSummaryProps) => {
  const { balances, settlements } = useMemo(() => {
    const balMap = new Map<string, number>();

    // Initialize all participants to 0
    participants.forEach((p) => balMap.set(p.userId, 0));

    for (const expense of expenses) {
      for (const item of expense.items) {
        const price = item.price;
        const partIds = item.participants.map((p) => p.user_id);
        if (partIds.length === 0) continue;

        const share = price / partIds.length;

        // Payer gets credited
        balMap.set(expense.payer_id, (balMap.get(expense.payer_id) || 0) + price);

        // Each participant gets debited
        for (const uid of partIds) {
          balMap.set(uid, (balMap.get(uid) || 0) - share);
        }
      }
    }

    const balances: BalanceEntry[] = [];
    for (const [userId, balance] of balMap) {
      if (Math.abs(balance) > 0.01) {
        const p = participants.find((pp) => pp.userId === userId);
        balances.push({ userId, displayName: p?.displayName || userId, balance: Math.round(balance * 100) / 100 });
      }
    }

    const settlements = computeSettlementsFromBalances(balances);
    return { balances, settlements };
  }, [expenses, participants]);

  if (expenses.length === 0) return null;

  const hasData = balances.length > 0;
  if (!hasData) return null;

  return (
    <div className="space-y-3 pt-2">
      <Separator />

      {/* Balance summary */}
      <div className="space-y-1.5">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Balances</p>
        <div className="flex flex-wrap gap-1.5">
          {balances.map((b) => (
            <span
              key={b.userId}
              className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-md border ${
                b.balance > 0
                  ? "bg-green-50 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-300 dark:border-green-800"
                  : "bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800"
              }`}
            >
              {b.displayName}
              <span className="font-semibold">{b.balance > 0 ? "+" : ""}₹{b.balance}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Settlements */}
      {settlements.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Settlement</p>
          <div className="space-y-1.5">
            {settlements.map((s, i) => (
              <div
                key={i}
                className="flex items-center gap-2 rounded-lg border-2 border-primary/20 bg-primary/5 p-2.5"
              >
                <span className="font-medium text-sm">{s.from}</span>
                <div className="flex-1 flex items-center gap-1.5">
                  <div className="flex-1 h-px bg-primary/30" />
                  <ArrowRight className="h-3 w-3 text-muted-foreground" />
                  <div className="flex-1 h-px bg-primary/30" />
                </div>
                <span className="font-medium text-sm">{s.to}</span>
                <Badge className="ml-1 font-semibold">₹{s.amount}</Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {settlements.length === 0 && (
        <p className="text-sm text-muted-foreground">All settled! No payments needed.</p>
      )}
    </div>
  );
};

export default ExpenseSummary;
