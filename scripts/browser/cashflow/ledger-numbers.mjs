// Parse the captured DOM strings on the Node side, before comparing snapshots.
// An empty required attribute is missing evidence, even when zero is expected.
export function readLedgerNumbers({ dataset, ...row }) {
  function required(key) {
    const raw = dataset[key];
    const value = typeof raw === 'string' && raw.trim() ? Number(raw) : NaN;
    if (!Number.isFinite(value)) {
      throw new Error('Invalid Cash Flow ' + key + ' in plan year ' + row.planYear);
    }
    return value;
  }
  return {
    ...row,
    startBalance: required('startBalance'),
    endingBalance: required('endingBalance'),
    withdrawal: required('withdrawal'),
    wdRate: required('wdRate'),
    shortfall: required('fundingShortfall'),
    effectiveWdRate: dataset.effectiveWdRate === '' ? null : required('effectiveWdRate'),
    // Filler years after a failed path have no historical return.
    returnRate: row.sourceYear === null && dataset.returnRate === '' ? null : required('returnRate'),
    returnDollars: required('returnDollars'),
  };
}
