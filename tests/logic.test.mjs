import assert from 'node:assert/strict';
import { totals, scoreOption, recommendation } from '../src/logic.js';

const transactions = [
  { type: 'income', amount: 10000 },
  { type: 'income', amount: 2500 },
  { type: 'expense', amount: 3000 },
];
assert.deepEqual(totals(transactions), { income: 12500, expense: 3000, balance: 9500, savings: 76 });
assert.equal(scoreOption({ returnRate: 2, term: 12, risk: 'low' }), 30);
assert.equal(scoreOption({ returnRate: 20, term: 60, risk: 'high' }), 100);
const best = recommendation([
  { name: 'safe', returnRate: 2, term: 12, risk: 'low' },
  { name: 'balanced', returnRate: 5, term: 24, risk: 'medium' },
]);
assert.equal(best.name, 'balanced');
console.log('logic tests passed');
