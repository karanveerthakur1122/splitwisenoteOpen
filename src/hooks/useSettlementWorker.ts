import { useState, useEffect, useRef, useCallback } from "react";
import type { Expense } from "@/stores/expenseStore";
import type { BalanceEntry, Settlement } from "@/lib/settlements";

interface SettlementResult {
  balances: BalanceEntry[];
  settlements: Settlement[];
  total: number;
}

export function useSettlementWorker(
  expenses: Expense[],
  participantNames: Record<string, string>
): SettlementResult {
  const [result, setResult] = useState<SettlementResult>({
    balances: [],
    settlements: [],
    total: 0,
  });
  const workerRef = useRef<Worker | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    workerRef.current = new Worker(
      new URL("../workers/settlement.worker.ts", import.meta.url),
      { type: "module" }
    );
    workerRef.current.onmessage = (e: MessageEvent<SettlementResult>) => {
      setResult(e.data);
    };
    return () => {
      workerRef.current?.terminate();
    };
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      workerRef.current?.postMessage({ expenses, participantNames });
    }, 150);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [expenses, participantNames]);

  return result;
}
