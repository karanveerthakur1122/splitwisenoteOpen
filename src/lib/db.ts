import Dexie, { type Table } from "dexie";

export interface LocalNote {
  id: string;
  user_id: string;
  title: string;
  content: string;
  color: string;
  is_pinned: boolean;
  is_archived: boolean;
  is_checklist: boolean;
  labels: string[];
  share_token: string | null;
  created_at: string;
  updated_at: string;
  _localVersion: number;
  _synced: boolean;
}

export interface LocalExpense {
  id: string;
  note_id: string;
  payer_id: string;
  created_at: string;
}

export interface LocalExpenseItem {
  id: string;
  expense_id: string;
  name: string;
  price: number;
  created_at: string;
}

export interface LocalItemParticipant {
  id: string;
  item_id: string;
  user_id: string;
}

export interface SyncQueueEntry {
  id?: number;
  table: string;
  action: "insert" | "update" | "delete";
  data: Record<string, unknown>;
  createdAt: number;
}

class AppDatabase extends Dexie {
  notes!: Table<LocalNote, string>;
  expenses!: Table<LocalExpense, string>;
  expenseItems!: Table<LocalExpenseItem, string>;
  itemParticipants!: Table<LocalItemParticipant, string>;
  syncQueue!: Table<SyncQueueEntry, number>;

  constructor() {
    super("ExpenseNotesDB");
    this.version(1).stores({
      notes: "id, user_id, updated_at, is_archived, is_pinned",
      expenses: "id, note_id, created_at",
      expenseItems: "id, expense_id, created_at",
      itemParticipants: "id, item_id, user_id",
      syncQueue: "++id, table, createdAt",
    });
  }
}

export const db = new AppDatabase();

// Helper: cache notes from server (clear-and-replace to avoid stale entries)
export async function cacheNotes(notes: LocalNote[]) {
  await db.transaction("rw", db.notes, async () => {
    await db.notes.clear();
    await db.notes.bulkPut(
      notes.map((n) => ({ ...n, _localVersion: 0, _synced: true }))
    );
  });
}

// Helper: get cached notes
export async function getCachedNotes(showArchived = false): Promise<LocalNote[]> {
  return db.notes
    .where("is_archived")
    .equals(showArchived ? 1 : 0)
    .toArray();
}

// Helper: cache expenses for a note
export async function cacheExpensesForNote(
  noteId: string,
  expenses: Array<{
    id: string;
    note_id: string;
    payer_id: string;
    created_at: string;
    items: Array<{
      id: string;
      expense_id: string;
      name: string;
      price: number;
      created_at: string;
      participants: Array<{ id: string; item_id: string; user_id: string }>;
    }>;
  }>
) {
  // Clear old data for this note
  const oldExpenses = await db.expenses.where("note_id").equals(noteId).toArray();
  const oldExpenseIds = oldExpenses.map((e) => e.id);

  if (oldExpenseIds.length > 0) {
    const oldItems = await db.expenseItems
      .where("expense_id")
      .anyOf(oldExpenseIds)
      .toArray();
    const oldItemIds = oldItems.map((i) => i.id);

    if (oldItemIds.length > 0) {
      await db.itemParticipants.where("item_id").anyOf(oldItemIds).delete();
    }
    await db.expenseItems.where("expense_id").anyOf(oldExpenseIds).delete();
    await db.expenses.where("note_id").equals(noteId).delete();
  }

  // Insert new data
  for (const exp of expenses) {
    await db.expenses.put({
      id: exp.id,
      note_id: exp.note_id,
      payer_id: exp.payer_id,
      created_at: exp.created_at,
    });
    for (const item of exp.items) {
      await db.expenseItems.put({
        id: item.id,
        expense_id: item.expense_id,
        name: item.name,
        price: item.price,
        created_at: item.created_at,
      });
      for (const p of item.participants) {
        await db.itemParticipants.put({
          id: p.id,
          item_id: p.item_id,
          user_id: p.user_id,
        });
      }
    }
  }
}

// Helper: get cached expenses for a note (reconstructed)
export async function getCachedExpenses(noteId: string) {
  const expenses = await db.expenses
    .where("note_id")
    .equals(noteId)
    .sortBy("created_at");

  const expenseIds = expenses.map((e) => e.id);
  if (expenseIds.length === 0) return [];

  const items = await db.expenseItems
    .where("expense_id")
    .anyOf(expenseIds)
    .sortBy("created_at");

  const itemIds = items.map((i) => i.id);
  let participants: LocalItemParticipant[] = [];
  if (itemIds.length > 0) {
    participants = await db.itemParticipants
      .where("item_id")
      .anyOf(itemIds)
      .toArray();
  }

  return expenses.map((e) => ({
    ...e,
    items: items
      .filter((i) => i.expense_id === e.id)
      .map((i) => ({
        ...i,
        participants: participants.filter((p) => p.item_id === i.id),
      })),
  }));
}

// Sync queue helpers
export async function addToSyncQueue(entry: Omit<SyncQueueEntry, "id">) {
  await db.syncQueue.add(entry);
}

export async function processSyncQueue() {
  const entries = await db.syncQueue.orderBy("createdAt").toArray();
  // Process in order - caller handles the actual sync
  return entries;
}

export async function clearSyncEntry(id: number) {
  await db.syncQueue.delete(id);
}
