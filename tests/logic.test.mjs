import assert from 'node:assert/strict';
import { totals, scoreOption, expectedReturn, recommendation, budgetRows, budgetStatus } from '../src/logic.js';

const transactions = [
  { type: 'income', amount: 10000 },
  { type: 'income', amount: 2500 },
  { type: 'expense', amount: 3000 },
];
assert.deepEqual(totals(transactions), { income: 12500, expense: 3000, balance: 9500, savings: 76 });
assert.equal(scoreOption({ returnRate: 2, term: 12, risk: 'low' }), 30);
assert.equal(expectedReturn({ cost: 10000, returnRate: 6, term: 18 }), 900);
assert.equal(scoreOption({ returnRate: 20, term: 60, risk: 'high' }), 100);
const best = recommendation([
  { name: 'safe', returnRate: 2, term: 12, risk: 'low' },
  { name: 'balanced', returnRate: 5, term: 24, risk: 'medium' },
]);
assert.equal(best.name, 'balanced');
const budget = budgetRows([
  { type: 'expense', amount: 4500, category: 'อาหาร', date: '2026-12-10' },
  { type: 'expense', amount: 600, category: 'เดินทาง', date: '2026-11-10' },
], { 'อาหาร': 5000, 'เดินทาง': 1000 }, '2026-12');
assert.deepEqual(budget[0], { category: 'อาหาร', limit: 5000, spent: 4500, ratio: 0.9 });
assert.equal(budgetStatus(budget[0]), 'near');
assert.equal(budgetStatus({ ratio: 1.1 }), 'over');
console.log('logic tests passed');
