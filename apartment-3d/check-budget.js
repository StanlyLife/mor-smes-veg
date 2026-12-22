// Exercise the actual budget page and 3D inspector with an isolated saved
// scenario. No browser storage, network or writes to the workbook are needed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, 'src', file), 'utf8');
const d = require('./budget/costs.json');
const calc = read('budget-scenario.js');
const app = read('costs.js').split('\napplyTheme();')[0];
const inspector = read('08-tools.js').split('// ---------- 3. Real-time')[0];
const saved = {};
const { evaluate, defaultScenario, brief, estimate, cost, summary } = vm.runInNewContext([
  read('project-storage.js'), calc, app, inspector,
  `rawData = validateBudget(window.__EMBEDDED_BUDGET);
  ({
    defaultScenario,
    evaluate(sc, ceilH = rawData.assumptions.ceilingHeight) {
      saved[STORAGE.budget] = JSON.stringify(sc);
      saved[STORAGE.calibration] = JSON.stringify({ceilH});
      loadPrefs(rawData);
      return lastComputed = computeScenario(rawData, scenario, calibration);
    },
    brief: buildTenderText, estimate: roomBudgetEstimate, cost: plannerRoomCost,
    summary: plannerBudget
  })`,
].join('\n'), {
  saved, activeDesign:()=>null,
  LS: { get: key => saved[key] },
  localStorage: { getItem: key => saved[key] },
  document: { getElementById: () => null },
  window: { __EMBEDDED_BUDGET: d },
  state: { settings: { ceilH: d.assumptions.ceilingHeight } },
  fmtM: String,
});

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.001, actual + ' vs ' + expected);
const bounds = ['min', 'max'];
const standard = defaultScenario(d);
const baseline = evaluate(standard);
for (const b of bounds) close(baseline.grandTotal[b], d.ceilingPanels.projectTotals[1][b]);
assert.match(brief('all'), /flis på flis/);
assert.match(brief('all'), /IKEA METOD/);
assert.match(brief('all'), /SPILETAK/);
const higher = evaluate(standard, d.assumptions.ceilingHeight + 0.1);
for (const r of higher.rooms) {
  const ref = d.rooms.find(x => x.id === r.id);
  close(r.wallArea, ref.wallArea + 0.1 * ref.wallPerimeter);
}

const one = defaultScenario(d);
Object.assign(one, { includeKitchen: false, includeCeilingPanels: false, bathMode: 'none' });
for (const r of d.rooms) one.rooms[r.id] = r.id === 'r_bed2';
const bedroom = evaluate(one);
const room = d.rooms.find(r => r.id === 'r_bed2');
const a = d.assumptions;
const packs = Math.ceil(room.floorArea * (1 + a.floorWaste) / a.floorPackSize);
assert.equal(bedroom.surfaces.floorPackCount, packs);
close(bedroom.surfaces.floor.materials, packs * a.floorPackSize * a.floorMaterialPerM2);
for (const b of bounds) close(estimate(room.id)[b], bedroom.grandTotal[b]);
const text = brief('all');
assert.match(text, /Soverom 2/);
assert.match(text, /BerryAlloc Palermo 60002246/);
assert.doesNotMatch(text, /Gerflor|pakker|stue|kjøkken|bad|spiletak|elektro|VVS/i);
for (const trade of ['kitchen', 'ceiling', 'bathroom', 'technical']) assert.equal(brief(trade), '');
one.diy.ceiling = true;
one.diy.wallsFill = true;
one.diy.floor = true;
evaluate(one);
assert.doesNotMatch(brief('all'), /sparkling/i);
assert.match(brief('all'), /legger gulvet selv/);
one.extras.find(x => x.id === 'paint').on = true;
const painted = evaluate(one);
close(painted.paintArea, room.floorArea + room.wallArea);
assert.ok(painted.extrasTotal.min > 0);
one.rooms.r_bed2 = false;
const empty = evaluate(one);
for (const b of bounds) close(empty.grandTotal[b], 0);
assert.equal(brief('all'), '');
one.extras.find(x => x.id === 'electrical').on = true;
evaluate(one);
assert.match(brief('all'), /el-kontroll/);
assert.doesNotMatch(brief('all'), /kjøkken|spiletak|bad|overflater|VVS/i);

// Check whole-pack allocation, net DIY savings and reconciliation with 3D for
// every subset, including the case where the entry is omitted but slats remain.
for (let mask = 0; mask < 2 ** d.rooms.length; mask++) {
  const sc = defaultScenario(d);
  d.rooms.forEach((r, i) => { sc.rooms[r.id] = Boolean(mask & (1 << i)); });
  sc.extras.find(x => x.id === 'paint').on = true;
  for (const panels of [false, true]) {
    sc.includeCeilingPanels = panels;
    const paid = evaluate(sc);
    const self = evaluate({ ...sc, diy: { ceiling: true, paint: true } });
    const budget = summary();
    const costs = [...d.rooms, d.bathroom].map(r => cost(r.id, budget));
    for (const b of bounds) {
      close(paid.subtotal[b] - self.subtotal[b], self.diySavings[b]);
      close(costs.reduce((sum, x) => sum + x[b], 0) + self.extrasTotal[b], self.subtotal[b]);
    }
    close(self.surfaces.floor.materials, self.surfaces.floorPackCount * a.floorPackSize * a.floorMaterialPerM2);
  }
}
console.log('  ✓ Budget scope, room measurements, whole packs, DIY savings, 3D totals and tender');
