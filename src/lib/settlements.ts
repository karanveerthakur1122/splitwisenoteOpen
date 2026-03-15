export interface Settlement {
  from: string;
  to: string;
  amount: number;
}

export interface BalanceEntry {
  userId: string;
  displayName: string;
  balance: number;
}

/**
 * Compute net settlements using balance graph optimization.
 * Minimizes number of payments needed.
 */
export function computeSettlementsFromBalances(balances: BalanceEntry[]): Settlement[] {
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
  let i = 0;
  let j = 0;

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
