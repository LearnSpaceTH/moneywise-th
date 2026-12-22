import assert from 'node:assert/strict';
import {
  totals,
  scoreOption,
  expectedReturn,
  dcaProjection,
  recommendation,
  periodBounds,
  transactionsForPeriod,
  budgetRows,
  budgetRowsForPeriod,
  budgetStatus,
  csvCell,
  isBackupSizeAllowed,
  cashflowSeries,
} from '../src/logic.js';

const transactions = [
  { type: 'income', amount: 10000 },
  { type: 'income', amount: 2500 },
  { type: 'expense', amount: 3000 },
];
assert.deepEqual(totals(transactions), { income: 12500, expense: 3000, balance: 9500, savings: 76 });
assert.equal(scoreOption({ returnRate: 2, term: 12, risk: 'low' }), 30);
assert.ok(Math.abs(expectedReturn({ cost: 10000, returnRate: 6, term: 18 }) - 939.2893956756379) < 0.000001);
assert.equal(scoreOption({ returnRate: 20, term: 60, risk: 'high' }), 100);
const best = recommendation([
  { name: 'safe', returnRate: 2, term: 12, risk: 'low' },
  { name: 'balanced', returnRate: 5, term: 24, risk: 'medium' },
]);
assert.equal(best.name, 'balanced');

assert.deepEqual(dcaProjection({ cost: 10000, monthlyContribution: 500, returnRate: 0, term: 12 }), {
  contributed: 16000,
  futureValue: 16000,
  gain: 0,
});
const dca = dcaProjection({ cost: 10000, monthlyContribution: 500, returnRate: 12, term: 12 });
assert.equal(dca.contributed, 16000);
assert.ok(dca.futureValue > dca.contributed);
assert.ok(dca.gain > 0);

assert.deepEqual(periodBounds('2026-12-23', 'week'), { start: '2026-12-21', end: '2026-12-27' });
assert.deepEqual(periodBounds('2026-12-23', 'month'), { start: '2026-12-01', end: '2026-12-31' });
assert.deepEqual(periodBounds('2026-12-31', 'week'), { start: '2026-12-28', end: '2027-01-03' });
assert.deepEqual(periodBounds('2027-01-01', 'month'), { start: '2027-01-01', end: '2027-01-31' });
const dated = [
  { id: 'a', date: '2026-12-21', type: 'expense', amount: 100, category: 'อาหาร' },
  { id: 'b', date: '2026-12-27', type: 'expense', amount: 200, category: 'อาหาร' },
  { id: 'c', date: '2026-12-28', type: 'expense', amount: 300, category: 'อาหาร' },
];
assert.deepEqual(transactionsForPeriod(dated, 'week', '2026-12-23').map(t => t.id), ['a', 'b']);
assert.deepEqual(transactionsForPeriod(dated, 'month', '2026-12-23').map(t => t.id), ['a', 'b', 'c']);

const budget = budgetRows([
  { type: 'expense', amount: 4500, category: 'อาหาร', date: '2026-12-10' },
  { type: 'expense', amount: 600, category: 'เดินทาง', date: '2026-11-10' },
], { 'อาหาร': 5000, 'เดินทาง': 1000 }, '2026-12');
assert.deepEqual(budget[0], { category: 'อาหาร', limit: 5000, spent: 4500, ratio: 0.9 });
assert.equal(budgetStatus(budget[0]), 'near');
assert.equal(budgetStatus({ ratio: 1.1 }), 'over');
const periodBudget = budgetRowsForPeriod(dated, { 'อาหาร': 1000 }, 'week', '2026-12-23');
assert.deepEqual(periodBudget[0], { category: 'อาหาร', limit: 1000, spent: 300, ratio: 0.3 });
const series = cashflowSeries([
  { date: '2026-12-01', type: 'income', amount: 1000 },
  { date: '2026-12-03', type: 'expense', amount: 250 },
  { date: '2026-12-08', type: 'income', amount: 500 },
], 'week', '2026-12-03');
assert.equal(series.start, '2026-11-30');
assert.equal(series.end, '2026-12-06');
assert.equal(series.buckets.reduce((sum, point) => sum + point.income, 0), 1000);
assert.equal(series.buckets.reduce((sum, point) => sum + point.expense, 0), 250);

assert.equal(csvCell('=SUM(A1:A2)'), '"\'=SUM(A1:A2)"');
assert.equal(csvCell('+10'), '"\'+10"');
assert.equal(csvCell('normal'), '"normal"');
assert.equal(isBackupSizeAllowed(2_000_000), true);
assert.equal(isBackupSizeAllowed(2_000_000 + 1), false);
assert.equal(isBackupSizeAllowed(Number.NaN), false);

console.log('logic tests passed');
