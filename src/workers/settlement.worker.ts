// Web Worker for settlement calculations
interface WorkerExpense {
  payer_id: string;
  items: {
    price: number;
    participants: { user_id: string }[];
  }[];
}

interface BalanceEntry {
  userId: string;
  displayName: string;
  balance: number;
}

interface Settlement {
  from: string;
  to: string;
  amount: number;
}

interface WorkerInput {
  expenses: WorkerExpense[];
  participantNames: Record<string, string>; // userId → displayName
}

function computeBalances(expenses: WorkerExpense[], names: Record<string, string>): BalanceEntry[] {
  const balMap = new Map<string, number>();

  for (const expense of expenses) {
    for (const item of expense.items) {
      const price = item.price;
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
      balances.push({
        userId,
        displayName: names[userId] || userId.slice(0, 8),
        balance: Math.round(balance * 100) / 100,
      });
    }
  }
  return balances;
}

function computeSettlements(balances: BalanceEntry[]): Settlement[] {
  const creditors: { name: string; amount: number }[] = [];
  const debtors: { name: string; amount: number }[] = [];

  for (const entry of balances) {
    if (entry.balance > 0.01) {
      creditors.push({ name: entry.displayName, amount: entry.balance });
    } else if (entry.balance < -0.01) {
      debtors.push({ name: entry.displayName, amount: -entry.balance });
    }
  }

  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const settlements: Settlement[] = [];
  let i = 0, j = 0;

  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].amount, creditors[j].amount);
    if (amount > 0.01) {
      settlements.push({
        from: debtors[i].name,
        to: creditors[j].name,
        amount: Math.round(amount * 100) / 100,
      });
    }
    debtors[i].amount -= amount;
    creditors[j].amount -= amount;
    if (debtors[i].amount < 0.01) i++;
    if (creditors[j].amount < 0.01) j++;
  }

  return settlements;
}

self.onmessage = (e: MessageEvent<WorkerInput>) => {
  const { expenses, participantNames } = e.data;
  const balances = computeBalances(expenses, participantNames);
  const settlements = computeSettlements(balances);
  let total = 0;
  for (const exp of expenses) {
    for (const item of exp.items) {
      total += item.price;
    }
  }
  self.postMessage({ balances, settlements, total: Math.round(total * 100) / 100 });
};
