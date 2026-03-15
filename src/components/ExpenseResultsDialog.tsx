import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ArrowRight, Receipt, IndianRupee, Loader2 } from "lucide-react";
import type { Transaction, Settlement } from "@/lib/settlements";

interface ExpenseResultsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transactions: Transaction[];
  settlements: Settlement[];
  loading: boolean;
  error: string | null;
}

const ExpenseResultsDialog = ({
  open,
  onOpenChange,
  transactions,
  settlements,
  loading,
  error,
}: ExpenseResultsDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5" />
            Expense Analysis
          </DialogTitle>
        </DialogHeader>

        {loading && (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Analyzing expenses with AI...</p>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4">
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {!loading && !error && transactions.length === 0 && (
          <div className="py-8 text-center text-muted-foreground">
            <p className="text-sm">No expense transactions found in this note.</p>
            <p className="text-xs mt-1">
              Try writing something like: &quot;Shubhankar to Karan: 30 Milk + 15 peanuts + 25 chai = 70&quot;
            </p>
          </div>
        )}

        {!loading && !error && transactions.length > 0 && (
          <div className="space-y-5">
            {/* Parsed Transactions */}
            <div className="space-y-3">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Transactions Found ({transactions.length})
              </p>
              {transactions.map((tx, i) => (
                <div key={i} className="rounded-lg border bg-secondary/50 p-3 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Badge variant="outline" className="font-normal">{tx.payer}</Badge>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                    <Badge variant="outline" className="font-normal">{tx.receiver}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {tx.items.map((item, j) => (
                      <span key={j} className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-md bg-background border">
                        {item.name}
                        <span className="font-medium text-primary">₹{item.amount}</span>
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-1 text-sm font-semibold">
                    <IndianRupee className="h-3.5 w-3.5" />
                    Total: ₹{tx.total}
                  </div>
                </div>
              ))}
            </div>

            <Separator />

            {/* Settlements */}
            <div className="space-y-3">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Final Settlement
              </p>
              {settlements.length === 0 ? (
                <p className="text-sm text-muted-foreground">All settled! No payments needed.</p>
              ) : (
                <div className="space-y-2">
                  {settlements.map((s, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 rounded-lg border-2 border-primary/20 bg-primary/5 p-3"
                    >
                      <span className="font-medium text-sm">{s.from}</span>
                      <div className="flex-1 flex items-center gap-2">
                        <div className="flex-1 h-px bg-primary/30" />
                        <span className="text-xs text-muted-foreground">owes</span>
                        <div className="flex-1 h-px bg-primary/30" />
                      </div>
                      <span className="font-medium text-sm">{s.to}</span>
                      <Badge className="ml-1 font-semibold">
                        ₹{s.amount}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ExpenseResultsDialog;
