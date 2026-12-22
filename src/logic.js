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
  const principal = Math.max(0, Number(option.cost) || 0);
  const months = Math.max(0, Number(option.term) || 0);
  const monthlyRate = Math.max(0, Number(option.returnRate) || 0) / 100 / 12;
  const futureValue = monthlyRate ? principal * ((1 + monthlyRate) ** months) : principal;
  return Math.max(0, futureValue - principal);
}

export function dcaProjection(option) {
  const principal = Math.max(0, Number(option.cost) || 0);
  const monthly = Math.max(0, Number(option.monthlyContribution) || 0);
  const months = Math.max(0, Number(option.term) || 0);
  const monthlyRate = Math.max(0, Number(option.returnRate) || 0) / 100 / 12;
  const growth = monthlyRate ? ((1 + monthlyRate) ** months) : 1;
  const futurePrincipal = principal * growth;
  const futureContributions = monthlyRate ? monthly * ((growth - 1) / monthlyRate) : monthly * months;
  const contributed = principal + monthly * months;
  const futureValue = futurePrincipal + futureContributions;
  return { contributed, futureValue, gain: Math.max(0, futureValue - contributed) };
}

export function recommendation(options) {
  return [...options].sort((a, b) => scoreOption(b) - scoreOption(a))[0];
}

export function periodBounds(anchorDate, period = 'month') {
  const anchor = new Date(`${anchorDate}T00:00:00Z`);
  if (Number.isNaN(anchor.getTime())) return { start: anchorDate, end: anchorDate };
  if (period === 'week') {
    const mondayOffset = (anchor.getUTCDay() + 6) % 7;
    const startDate = new Date(anchor);
    startDate.setUTCDate(anchor.getUTCDate() - mondayOffset);
    const endDate = new Date(startDate);
    endDate.setUTCDate(startDate.getUTCDate() + 6);
    return { start: startDate.toISOString().slice(0, 10), end: endDate.toISOString().slice(0, 10) };
  }
  const start = `${anchorDate.slice(0, 7)}-01`;
  const endDate = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + 1, 0));
  return { start, end: endDate.toISOString().slice(0, 10) };
}

export function transactionsForPeriod(transactions, period = 'month', anchorDate) {
  const anchor = anchorDate || new Date().toISOString().slice(0, 10);
  const { start, end } = periodBounds(anchor, period);
  return transactions.filter(transaction => transaction.date >= start && transaction.date <= end);
}

export function cashflowSeries(transactions, period = 'month', anchorDate) {
  const anchor = anchorDate || new Date().toISOString().slice(0, 10);
  const { start, end } = periodBounds(anchor, period);
  const dates = [];
  const cursor = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);
  while (cursor <= last) { dates.push(cursor.toISOString().slice(0, 10)); cursor.setUTCDate(cursor.getUTCDate() + 1); }
  const byDate = new Map(dates.map(date => [date, { income: 0, expense: 0 }]));
  transactions.filter(t => byDate.has(t.date)).forEach(t => { byDate.get(t.date)[t.type] += Number(t.amount) || 0; });
  const step = period === 'week' ? 1 : Math.max(1, Math.ceil(dates.length / 7));
  const buckets = [];
  for (let i = 0; i < dates.length; i += step) {
    const slice = dates.slice(i, Math.min(i + step, dates.length));
    buckets.push({ date: slice[0], income: slice.reduce((sum, date) => sum + byDate.get(date).income, 0), expense: slice.reduce((sum, date) => sum + byDate.get(date).expense, 0) });
  }
  return { start, end, buckets };
}

export function budgetRows(transactions, budgets = {}, month) {
  const spent = {};
  transactions.filter(t => t.type === 'expense' && t.date.startsWith(month)).forEach(t => { spent[t.category] = (spent[t.category] || 0) + Number(t.amount); });
  const categories = new Set([...Object.keys(budgets), ...Object.keys(spent)]);
  return [...categories].map(category => { const limit = Number(budgets[category] || 0); const numericSpent = spent[category] || 0; return { category, limit, spent: numericSpent, ratio: limit ? numericSpent / limit : 0 }; });
}

export function budgetRowsForPeriod(transactions, budgets = {}, period = 'month', anchorDate) {
  const anchor = anchorDate || new Date().toISOString().slice(0, 10);
  const { start, end } = periodBounds(anchor, period);
  const spent = {};
  transactions.filter(t => t.type === 'expense' && t.date >= start && t.date <= end).forEach(t => { spent[t.category] = (spent[t.category] || 0) + Number(t.amount); });
  const categories = new Set([...Object.keys(budgets), ...Object.keys(spent)]);
  return [...categories].map(category => { const limit = Number(budgets[category] || 0); const numericSpent = spent[category] || 0; return { category, limit, spent: numericSpent, ratio: limit ? numericSpent / limit : 0 }; });
}

export function budgetStatus(row) { return row.limit === 0 && row.spent > 0 ? 'over' : row.ratio >= 1 ? 'over' : row.ratio >= 0.8 ? 'near' : 'ok'; }
export function csvCell(value) { const text = String(value ?? '').replace(/\r?\n/g, ' '); const guarded = /^[=+\-@]/.test(text) ? `'${text}` : text; return `"${guarded.replaceAll('"', '""')}"`; }
export function isBackupSizeAllowed(size, maxBytes = 2_000_000) { return Number.isFinite(size) && size >= 0 && size <= maxBytes; }
