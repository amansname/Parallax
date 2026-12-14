// Scenario objects survive edits and re-runs, but are replaced on household
// load. Keep selection IDs for exactly that lifetime, outside saved data.
const ids = new WeakMap();
let nextId = 1;

export function scenarioId(scenario) {
  if (!ids.has(scenario)) ids.set(scenario, `scenario-${nextId++}`);
  return ids.get(scenario);
}

export function scenarioPicker(scenarios, selectedId) {
  // Native options collapse whitespace. Compare the labels the advisor sees.
  const labels = scenarios.map(s => s.name.trim().replace(/\s+/g, ' '));
  const numberPlans = new Set(labels).size !== scenarios.length;
  const options = scenarios.map((raw, index) => ({
    raw,
    id: scenarioId(raw),
    name: numberPlans ? `${index + 1} · ${raw.name}` : raw.name,
  }));
  // On first use, household switch or deletion, visibly select Baseline.
  // Both the displayed option and its results come from the same choice.
  const selected = options.find(option => option.id === selectedId)
    ?? options.find(option => option.raw.base) ?? null;
  return { options, selected };
}
