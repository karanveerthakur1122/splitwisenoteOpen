import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface ExpenseItemParticipant {
  id: string;
  item_id: string;
  user_id: string;
}

export interface ExpenseItem {
  id: string;
  expense_id: string;
  name: string;
  price: number;
  created_at: string;
  participants: ExpenseItemParticipant[];
}

export interface Expense {
  id: string;
  note_id: string;
  payer_id: string;
  created_at: string;
  items: ExpenseItem[];
}

export function useExpenses(noteId: string | null) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchExpenses = useCallback(async () => {
    if (!noteId) {
      setExpenses([]);
      return;
    }
    setLoading(true);

    const { data: expenseRows, error } = await supabase
      .from("expenses")
      .select("*")
      .eq("note_id", noteId)
      .order("created_at", { ascending: true });

    if (error || !expenseRows) {
      setLoading(false);
      return;
    }

    const expenseIds = expenseRows.map((e: any) => e.id);
    if (expenseIds.length === 0) {
      setExpenses([]);
      setLoading(false);
      return;
    }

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

    const result: Expense[] = expenseRows.map((e: any) => {
      const items: ExpenseItem[] = (itemRows || [])
        .filter((i: any) => i.expense_id === e.id)
        .map((i: any) => ({
          ...i,
          price: Number(i.price),
          participants: participantRows.filter((p: any) => p.item_id === i.id),
        }));
      return { ...e, items };
    });

    setExpenses(result);
    setLoading(false);
  }, [noteId]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  // Listen for realtime changes
  useEffect(() => {
    if (!noteId) return;

    const channel = supabase
      .channel(`expenses-${noteId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "expenses", filter: `note_id=eq.${noteId}` }, () => fetchExpenses())
      .on("postgres_changes", { event: "*", schema: "public", table: "expense_items" }, () => fetchExpenses())
      .on("postgres_changes", { event: "*", schema: "public", table: "expense_item_participants" }, () => fetchExpenses())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [noteId, fetchExpenses]);

  const addExpense = async (payerId: string): Promise<string | null> => {
    if (!noteId) return null;
    const { data, error } = await supabase
      .from("expenses")
      .insert({ note_id: noteId, payer_id: payerId })
      .select()
      .single();

    if (error) {
      toast.error("Failed to add expense");
      return null;
    }
    await fetchExpenses();
    return (data as any).id;
  };

  const deleteExpense = async (expenseId: string) => {
    const { error } = await supabase.from("expenses").delete().eq("id", expenseId);
    if (error) toast.error("Failed to delete expense");
    else await fetchExpenses();
  };

  const updateExpensePayer = async (expenseId: string, payerId: string) => {
    const { error } = await supabase.from("expenses").update({ payer_id: payerId }).eq("id", expenseId);
    if (error) toast.error("Failed to update payer");
    else await fetchExpenses();
  };

  const addItem = async (expenseId: string, name: string, price: number): Promise<string | null> => {
    const { data, error } = await supabase
      .from("expense_items")
      .insert({ expense_id: expenseId, name, price })
      .select()
      .single();
    if (error) {
      toast.error("Failed to add item");
      return null;
    }
    await fetchExpenses();
    return (data as any).id;
  };

  const updateItem = async (itemId: string, updates: { name?: string; price?: number }) => {
    const { error } = await supabase.from("expense_items").update(updates).eq("id", itemId);
    if (error) toast.error("Failed to update item");
    else await fetchExpenses();
  };

  const deleteItem = async (itemId: string) => {
    const { error } = await supabase.from("expense_items").delete().eq("id", itemId);
    if (error) toast.error("Failed to delete item");
    else await fetchExpenses();
  };

  const setItemParticipants = async (itemId: string, userIds: string[]) => {
    // Delete existing, then insert new
    await supabase.from("expense_item_participants").delete().eq("item_id", itemId);
    if (userIds.length > 0) {
      const rows = userIds.map((uid) => ({ item_id: itemId, user_id: uid }));
      const { error } = await supabase.from("expense_item_participants").insert(rows);
      if (error) toast.error("Failed to update participants");
    }
    await fetchExpenses();
  };

  return {
    expenses,
    loading,
    addExpense,
    deleteExpense,
    updateExpensePayer,
    addItem,
    updateItem,
    deleteItem,
    setItemParticipants,
    refetch: fetchExpenses,
  };
}
