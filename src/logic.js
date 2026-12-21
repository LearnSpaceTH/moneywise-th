export function totals(transactions) {
  const income = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + Number(t.amount), 0);
  const expense = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + Number(t.amount), 0);
  return { income, expense, balance: income - expense, savings: income ? ((income - expense) / income) * 100 : 0 };
}

export function scoreOption(option) {
  const riskPenalty = { low: 0, medium: 12, high: 25 }[option.risk] || 0;
  const liquidityBonus = Math.max(0, 20 - Number(option.term || 0) / 3);
  return Math.max(0, Math.min(100, Math.round(Number(option.returnRate) * 7 + liquidityBonus - riskPenalty)));
}

export function expectedReturn(option) {
  return Number(option.cost) * (Number(option.returnRate) / 100) * (Number(option.term) / 12);
}

export function recommendation(options) {
  return [...options].sort((a, b) => scoreOption(b) - scoreOption(a))[0];
}

export function budgetRows(transactions, budgets = {}, month) {
  const spent = {};
  transactions.filter(t => t.type === 'expense' && t.date.startsWith(month)).forEach(t => {
    spent[t.category] = (spent[t.category] || 0) + Number(t.amount);
  });
  const categories = new Set([...Object.keys(budgets), ...Object.keys(spent)]);
  return [...categories].map(category => {
    const limit = budgets[category] || 0;
    const numericLimit = Number(limit);
    const numericSpent = spent[category] || 0;
    return { category, limit: numericLimit, spent: numericSpent, ratio: numericLimit ? numericSpent / numericLimit : 0 };
  });
}

export function budgetStatus(row) {
  return row.limit === 0 && row.spent > 0 ? 'over' : row.ratio >= 1 ? 'over' : row.ratio >= 0.8 ? 'near' : 'ok';
}
