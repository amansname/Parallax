import assert from 'node:assert/strict';
import test from 'node:test';
import { readLedgerNumbers } from './ledger-numbers.mjs';

const dataset = {
  startBalance: '12.5', endingBalance: '0', withdrawal: '0',
  wdRate: '0', fundingShortfall: '0', effectiveWdRate: '', returnRate: '0', returnDollars: '0',
};

test('Cash Flow snapshots distinguish real zeros from unavailable effective rates', () => {
  assert.deepEqual(readLedgerNumbers({ planYear: 3, dataset }), {
    planYear: 3, startBalance: 12.5, endingBalance: 0,
    withdrawal: 0, wdRate: 0, shortfall: 0, effectiveWdRate: null, returnRate: 0, returnDollars: 0,
  });
  const filler = readLedgerNumbers({ sourceYear: null, dataset: { ...dataset, returnRate: '' } });
  assert.equal(filler.returnRate, null);
});

test('Cash Flow snapshots reject absent, blank and nonfinite required numbers', () => {
  for (const key of ['startBalance', 'endingBalance', 'withdrawal', 'wdRate', 'fundingShortfall', 'returnRate', 'returnDollars']) {
    for (const invalid of [undefined, '', '  ', 'NaN', 'Infinity', 'bad']) {
      assert.throws(() => readLedgerNumbers({ planYear: 3, dataset: { ...dataset, [key]: invalid } }),
        { message: 'Invalid Cash Flow ' + key + ' in plan year 3' });
    }
  }
});
