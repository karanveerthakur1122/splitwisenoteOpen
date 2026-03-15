import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Expense, ExpenseItem, ExpenseItemParticipant } from "@/stores/expenseStore";

/**
 * Fetches all expenses for a list of note IDs.
 * Returns a map: noteId → Expense[]
 */
export function useAllExpenses(noteIds: string[]) {
  const [expensesByNote, setExpensesByNote] = useState<Record<string, Expense[]>>({});
  const [loading, setLoading] = useState(false);

  const fetchAll = useCallback(async () => {
    if (noteIds.length === 0) {
      setExpensesByNote({});
      return;
    }
    setLoading(true);

    const { data: expenseRows, error } = await supabase
      .from("expenses")
      .select("*")
      .in("note_id", noteIds)
      .order("created_at", { ascending: true });

    if (error || !expenseRows || expenseRows.length === 0) {
      setExpensesByNote({});
      setLoading(false);
      return;
    }

    const expenseIds = expenseRows.map((e: any) => e.id);

    const { data: itemRows } = await supabase
      .from("expense_items")
      .select("*")
      .in("expense_id", expenseIds)
      .order("created_at", { ascending: true });

    const itemIds = (itemRows || []).map((i: any) => i.id);
    let participantRows: any[] = [];
    if (itemIds.length > 0) {
      const { data } = await supabase
        .from("expense_item_participants")
        .select("*")
        .in("item_id", itemIds);
      participantRows = data || [];
    }

    const map: Record<string, Expense[]> = {};

    for (const e of expenseRows as any[]) {
      const items: ExpenseItem[] = (itemRows || [])
        .filter((i: any) => i.expense_id === e.id)
        .map((i: any) => ({
          ...i,
          price: Number(i.price),
          participants: participantRows.filter((p: any) => p.item_id === i.id),
        }));

      if (!map[e.note_id]) map[e.note_id] = [];
      map[e.note_id].push({ ...e, items });
    }

    setExpensesByNote(map);
    setLoading(false);
  }, [noteIds.join(",")]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // Realtime: refresh on any expense change
  useEffect(() => {
    if (noteIds.length === 0) return;

    const channel = supabase
      .channel("all-expenses")
      .on("postgres_changes", { event: "*", schema: "public", table: "expenses" }, () => fetchAll())
      .on("postgres_changes", { event: "*", schema: "public", table: "expense_items" }, () => fetchAll())
      .on("postgres_changes", { event: "*", schema: "public", table: "expense_item_participants" }, () => fetchAll())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [noteIds.join(","), fetchAll]);

  return { expensesByNote, loading };
}
