import { memo } from "react";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import type { Expense } from "@/stores/expenseStore";
import { useSettlementWorker } from "@/hooks/useSettlementWorker";

interface Participant {
  userId: string;
  displayName: string;
}

interface ExpenseSummaryProps {
  expenses: Expense[];
  participants: Participant[];
}

const ExpenseSummary = memo(({ expenses, participants }: ExpenseSummaryProps) => {
  const participantNames: Record<string, string> = {};
  for (const p of participants) {
    participantNames[p.userId] = p.displayName;
  }

  const { balances, settlements } = useSettlementWorker(expenses, participantNames);

  if (expenses.length === 0 || balances.length === 0) return null;

  return (
    <div className="space-y-3 pt-2">
      <Separator />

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
});
ExpenseSummary.displayName = "ExpenseSummary";

export default ExpenseSummary;
