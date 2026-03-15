export interface Transaction {
  payer: string;
  receiver: string;
  items: { name: string; amount: number }[];
  total: number;
}

export interface Settlement {
  from: string;
  to: string;
  amount: number;
}

/**
 * Compute net settlements using balance graph optimization.
 * Minimizes number of payments needed.
 */
export function computeSettlements(transactions: Transaction[]): Settlement[] {
  // Build net balance for each person
  const balances = new Map<string, number>();

  for (const tx of transactions) {
    const payer = tx.payer.toLowerCase().trim();
    const receiver = tx.receiver.toLowerCase().trim();
    // payer owes receiver tx.total
    balances.set(payer, (balances.get(payer) || 0) - tx.total);
    balances.set(receiver, (balances.get(receiver) || 0) + tx.total);
  }

  // Separate into creditors (positive balance) and debtors (negative balance)
  const creditors: { name: string; amount: number }[] = [];
  const debtors: { name: string; amount: number }[] = [];

  for (const [name, balance] of balances) {
    if (balance > 0.01) {
      creditors.push({ name, amount: balance });
    } else if (balance < -0.01) {
      debtors.push({ name, amount: -balance });
    }
  }

  // Sort for greedy matching
  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const settlements: Settlement[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].amount, creditors[j].amount);
    if (amount > 0.01) {
      settlements.push({
        from: capitalize(debtors[i].name),
        to: capitalize(creditors[j].name),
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

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
