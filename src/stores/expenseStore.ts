import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cacheExpensesForNote, getCachedExpenses } from "@/lib/db";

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

interface ExpenseState {
  expenses: Record<string, Expense[]>; // noteId → expenses
  loading: Record<string, boolean>;
  _lastFetch: Record<string, number>;

  fetchExpenses: (noteId: string) => Promise<void>;
  addExpense: (noteId: string, payerId: string) => Promise<string | null>;
  deleteExpense: (noteId: string, expenseId: string) => void;
  updateExpensePayer: (noteId: string, expenseId: string, payerId: string) => void;
  addItem: (noteId: string, expenseId: string, name: string, price: number) => Promise<string | null>;
  updateItem: (noteId: string, itemId: string, updates: { name?: string; price?: number }) => void;
  deleteItem: (noteId: string, itemId: string) => void;
  setItemParticipants: (noteId: string, itemId: string, userIds: string[]) => void;
  getExpenses: (noteId: string) => Expense[];
  clearNote: (noteId: string) => void;
}

export const useExpenseStore = create<ExpenseState>()(
  subscribeWithSelector((set, get) => ({
    expenses: {},
    loading: {},
    _lastFetch: {},

    getExpenses: (noteId) => get().expenses[noteId] || [],

    clearNote: (noteId) => {
      set((s) => {
        const expenses = { ...s.expenses };
        delete expenses[noteId];
        return { expenses };
      });
    },

    fetchExpenses: async (noteId: string) => {
      // Dedupe: skip if fetched within 200ms
      const now = Date.now();
      const last = get()._lastFetch[noteId] || 0;
      if (now - last < 200) return;

      set((s) => ({
        loading: { ...s.loading, [noteId]: true },
        _lastFetch: { ...s._lastFetch, [noteId]: now },
      }));

      // 1. Load from IndexedDB cache first (instant)
      if (!get().expenses[noteId]?.length) {
        try {
          const cached = await getCachedExpenses(noteId);
          if (cached.length > 0) {
            set((s) => ({
              expenses: { ...s.expenses, [noteId]: cached as Expense[] },
            }));
          }
        } catch {}
      }

      // 2. Fetch from server (background)
      const { data: expenseRows, error } = await supabase
        .from("expenses")
        .select("*")
        .eq("note_id", noteId)
        .order("created_at", { ascending: true });

      if (error || !expenseRows) {
        set((s) => ({
          expenses: { ...s.expenses, [noteId]: s.expenses[noteId] || [] },
          loading: { ...s.loading, [noteId]: false },
        }));
        return;
      }

      const expenseIds = expenseRows.map((e: any) => e.id);
      if (expenseIds.length === 0) {
        set((s) => ({
          expenses: { ...s.expenses, [noteId]: [] },
          loading: { ...s.loading, [noteId]: false },
        }));
        try { await cacheExpensesForNote(noteId, []); } catch {}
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

      set((s) => ({
        expenses: { ...s.expenses, [noteId]: result },
        loading: { ...s.loading, [noteId]: false },
      }));

      // 3. Cache to IndexedDB
      try {
        await cacheExpensesForNote(noteId, result);
      } catch {}
    },

    addExpense: async (noteId, payerId) => {
      const { data, error } = await supabase
        .from("expenses")
        .insert({ note_id: noteId, payer_id: payerId })
        .select()
        .single();

      if (error) {
        toast.error("Failed to add expense");
        return null;
      }

      const newExpense: Expense = { ...(data as any), items: [] };
      set((s) => ({
        expenses: {
          ...s.expenses,
          [noteId]: [...(s.expenses[noteId] || []), newExpense],
        },
      }));
      return (data as any).id;
    },

    deleteExpense: async (noteId, expenseId) => {
      set((s) => ({
        expenses: {
          ...s.expenses,
          [noteId]: (s.expenses[noteId] || []).filter((e) => e.id !== expenseId),
        },
      }));
      const { error } = await supabase.from("expenses").delete().eq("id", expenseId);
      if (error) {
        toast.error("Failed to delete expense");
        get().fetchExpenses(noteId);
      }
    },

    updateExpensePayer: async (noteId, expenseId, payerId) => {
      set((s) => ({
        expenses: {
          ...s.expenses,
          [noteId]: (s.expenses[noteId] || []).map((e) =>
            e.id === expenseId ? { ...e, payer_id: payerId } : e
          ),
        },
      }));
      const { error } = await supabase.from("expenses").update({ payer_id: payerId }).eq("id", expenseId);
      if (error) {
        toast.error("Failed to update payer");
        get().fetchExpenses(noteId);
      }
    },

    addItem: async (noteId, expenseId, name, price) => {
      const { data, error } = await supabase
        .from("expense_items")
        .insert({ expense_id: expenseId, name, price })
        .select()
        .single();

      if (error) {
        toast.error("Failed to add item");
        return null;
      }

      const newItem: ExpenseItem = { ...(data as any), price: Number((data as any).price), participants: [] };
      set((s) => ({
        expenses: {
          ...s.expenses,
          [noteId]: (s.expenses[noteId] || []).map((e) =>
            e.id === expenseId ? { ...e, items: [...e.items, newItem] } : e
          ),
        },
      }));
      return (data as any).id;
    },

    updateItem: async (noteId, itemId, updates) => {
      set((s) => ({
        expenses: {
          ...s.expenses,
          [noteId]: (s.expenses[noteId] || []).map((e) => ({
            ...e,
            items: e.items.map((i) =>
              i.id === itemId ? { ...i, ...updates } : i
            ),
          })),
        },
      }));
      const { error } = await supabase.from("expense_items").update(updates).eq("id", itemId);
      if (error) {
        toast.error("Failed to update item");
        get().fetchExpenses(noteId);
      }
    },

    deleteItem: async (noteId, itemId) => {
      set((s) => ({
        expenses: {
          ...s.expenses,
          [noteId]: (s.expenses[noteId] || []).map((e) => ({
            ...e,
            items: e.items.filter((i) => i.id !== itemId),
          })),
        },
      }));
      const { error } = await supabase.from("expense_items").delete().eq("id", itemId);
      if (error) {
        toast.error("Failed to delete item");
        get().fetchExpenses(noteId);
      }
    },

    setItemParticipants: async (noteId, itemId, userIds) => {
      const newParticipants = userIds.map((uid) => ({
        id: `temp-${uid}`,
        item_id: itemId,
        user_id: uid,
      }));
      set((s) => ({
        expenses: {
          ...s.expenses,
          [noteId]: (s.expenses[noteId] || []).map((e) => ({
            ...e,
            items: e.items.map((i) =>
              i.id === itemId ? { ...i, participants: newParticipants } : i
            ),
          })),
        },
      }));

      await supabase.from("expense_item_participants").delete().eq("item_id", itemId);
      if (userIds.length > 0) {
        const rows = userIds.map((uid) => ({ item_id: itemId, user_id: uid }));
        const { error } = await supabase.from("expense_item_participants").insert(rows);
        if (error) {
          toast.error("Failed to update participants");
          get().fetchExpenses(noteId);
          return;
        }
      }
      get().fetchExpenses(noteId);
    },
  }))
);
