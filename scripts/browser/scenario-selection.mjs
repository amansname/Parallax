import assert from 'node:assert/strict';
import { requireUnique } from './wizard/assertions.mjs';

// Run last in the isolated Joe session. Compare actual visible results within
// one simulation seed, since the household receives a fresh seed on reload.
export async function verifyScenarioSelection(page) {
  const seq = '#seq-select';
  const cash = '[data-cash-select]';
  const click = async selector => {
    await requireUnique(page, selector);
    await page.click(selector);
  };
  const tab = name => click(`button.htab[data-page="${name}"]`);
  const picker = async selector => {
    await requireUnique(page, selector);
    return page.$eval(selector, select => ({
      names: Array.from(select.options, option => option.text),
      ids: Array.from(select.options, option => option.value),
      selected: select.value,
    }));
  };
  const outcomes = async () => {
    await page.waitForSelector('#seq-prints .seq-print .pr-v', { visible: true, timeout: 10000 });
    const cards = await page.$$eval('#seq-prints .seq-print', nodes => nodes.map(node => node.innerText));
    assert.deepEqual(cards.map(text => text.slice(0, 4)), ['1966', '1973', '1995', '2000']);
    return cards;
  };
  const ledger = async () => {
    await page.waitForSelector('#scn-view .cf-row', { visible: true, timeout: 10000 });
    return page.$$eval('#scn-view .cf-row', rows => rows.map(row => row.innerText));
  };
  const menu = index => click(`.scol__menu[data-scn-id="${index}"]`);
  const rename = async (index, name) => {
    await menu(index);
    await click('.scol__pop [data-act="rename"]');
    await page.waitForSelector('.scol__rename', { visible: true, timeout: 5000 });
    await page.keyboard.type(name);
    await page.keyboard.press('Enter');
    await page.waitForFunction((i, expected) => document.querySelectorAll('.scol__name')[i]?.textContent === expected,
      { timeout: 5000 }, index, name);
  };
  const remove = async count => {
    await menu(1);
    page.once('dialog', dialog => dialog.accept());
    await click('.scol__pop [data-act="delete"]');
    await page.waitForFunction(expected => document.querySelectorAll('.scol__name').length === expected
      && document.documentElement.dataset.scenarioRunState === 'complete', { timeout: 60000 }, count);
  };

  await tab('sequencing');
  const original = await picker(seq);
  const [base, second, third] = original.ids;
  assert.deepEqual(original.names, ['Baseline', 'Scenario B', 'Aggressive']);
  const baseline = await outcomes();
  await page.select(seq, second);
  const chosen = await outcomes();
  assert.notDeepEqual(chosen, baseline);
  await tab('scenarios');
  await rename(1, 'Retire at 66');
  await tab('sequencing');
  assert.deepEqual(await outcomes(), chosen, 'Rename must keep the selected historical results');
  assert.deepEqual(await picker(seq), {
    names: ['Baseline', 'Retire at 66', 'Aggressive'], ids: original.ids, selected: second,
  });

  await tab('scenarios');
  // Make the last alternative visibly distinct from Baseline even on a shared return path.
  await click('.cmp-step-btn[data-scn-id="2"][data-lever-key="retireAge"][data-dir="1"]');
  await page.waitForFunction(() => document.documentElement.dataset.scenarioRunState === 'complete', { timeout: 30000 });
  await rename(2, 'Retire  at 66'); // Displays identically in a native option.
  await tab('sequencing');
  const duplicate = {
    names: ['1 · Baseline', '2 · Retire at 66', '3 · Retire at 66'], ids: original.ids, selected: second,
  };
  assert.deepEqual(await picker(seq), duplicate);
  assert.deepEqual(await outcomes(), chosen);
  await page.select(seq, third);
  const remaining = await outcomes();
  assert.notDeepEqual(remaining, chosen);
  await tab('scenarios');
  await click('#scn-cash-toggle');
  assert.deepEqual(await picker(cash), { ...duplicate, selected: base });
  const baselineRows = await ledger();
  await page.select(cash, second);
  const secondRows = await ledger();
  await page.select(cash, third);
  const thirdRows = await ledger();
  assert.notDeepEqual(secondRows, thirdRows);
  assert.notDeepEqual(thirdRows, baselineRows);
  await click('#scn-seg-compare');
  await remove(2);
  const after = { names: ['Baseline', 'Retire at 66'], ids: [base, third], selected: third };
  await click('#scn-cash-toggle');
  assert.deepEqual(await picker(cash), after);
  assert.deepEqual(await ledger(), thirdRows);
  await tab('sequencing');
  assert.deepEqual(await picker(seq), after);
  assert.deepEqual(await outcomes(), remaining);

  await tab('scenarios');
  await click('#scn-seg-compare');
  await remove(1);
  const only = { names: ['Baseline'], ids: [base], selected: base };
  await click('#scn-cash-toggle');
  assert.deepEqual(await picker(cash), only);
  assert.deepEqual(await ledger(), baselineRows, 'Deleting the selected scenario must restore the Baseline ledger');
  await tab('sequencing');
  assert.deepEqual(await picker(seq), only);
  assert.deepEqual(await outcomes(), baseline);
}
