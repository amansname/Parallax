import test from 'node:test';
import assert from 'node:assert/strict';
import { scenarioId, scenarioPicker } from './scenarioPicker.js';

test('renaming a selection and giving another plan the same name preserves distinct results', () => {
  const plans = [
    { name: 'Baseline', base: true, res: { value: 90 } },
    { name: 'Scenario B', base: false, res: { value: 80 } },
    { name: 'Aggressive', base: false, res: { value: 70 } },
  ];
  const selected = scenarioId(plans[1]);
  const third = scenarioId(plans[2]);
  assert.notEqual(selected, third);
  plans[1].name = 'Retire at 66';
  assert.deepEqual(scenarioPicker(plans, selected).options.map(o => o.name),
    ['Baseline', 'Retire at 66', 'Aggressive']);
  plans[2].name = plans[1].name;
  const { options, selected: choice } = scenarioPicker(plans, selected);
  assert.deepEqual(options.map(o => o.name), ['1 · Baseline', '2 · Retire at 66', '3 · Retire at 66']);
  assert.equal(choice.raw, plans[1]);
  assert.equal(choice.raw.res.value, 80);
  assert.equal(scenarioPicker(plans, third).selected.raw.res.value, 70);
});

test('number labels that look identical in a native select without rewriting the saved names', () => {
  const plans = [{ name: 'Baseline', base: true }, { name: 'Retire at 66' }, { name: 'Retire  at 66' }];
  const saved = JSON.stringify(plans);
  const { options } = scenarioPicker(plans);
  assert.deepEqual(options.map(o => o.name), ['1 · Baseline', '2 · Retire at 66', '3 · Retire  at 66']);
  assert.equal(JSON.stringify(plans), saved);
});

test('deleting an earlier plan retains the selection and a deleted ID cannot point at its replacement', () => {
  const base = { name: 'Baseline', base: true };
  const a = { name: 'A' }, b = { name: 'B' };
  const id = scenarioPicker([base, a, b]).options[2].id;
  assert.equal(scenarioPicker([base, b], id).selected.raw, b);
  assert.equal(scenarioPicker([base, a, { ...b }], id).selected.raw, base);
  assert.equal(scenarioPicker([], id).selected, null);
});

test('loading identical saved plans in another household starts at its own baseline and keeps the bytes unchanged', () => {
  const saved = '[{"name":"Baseline","base":true,"lev":{}},{"name":"B","base":false,"lev":{"retireAge":66}}]';
  const first = JSON.parse(saved), second = JSON.parse(saved);
  const priorId = scenarioId(first[1]);
  const { options, selected } = scenarioPicker(second, priorId);
  assert.equal(selected.raw, second[0]);
  assert.ok(options.every(option => option.id !== priorId));
  assert.equal(JSON.stringify(first), saved);
  assert.equal(JSON.stringify(second), saved);
});
