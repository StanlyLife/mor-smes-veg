// Pre-deploy verification for Mor Smes veg 11C:
// 1. Verifies budget/costs.json matches Oppussingsbudsjett.xlsx (via sync-workbook.py when python3 is available) + pure-Node invariants.
// 2. Verifies 3D room IDs & baseline areas in src/03-state.js align with budget/costs.json.
// 3. Verifies JS syntax of built planner bundle and src/costs.js.
// 4. Verifies all public artifacts exist in dist/.
// Usage: node apartment-3d/check.js
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const dir = __dirname;
const fail = msg => { console.error('CHECK FAILED:', msg); process.exit(1); };
const ok = msg => console.log('  ok:', msg);

// 1. Workbook sync check (when python3 or python is present)
const runPyCheck = bin => spawnSync(bin, [path.join(dir, 'budget', 'sync-workbook.py'), '--check'], { encoding: 'utf8' });
let py = runPyCheck('python3');
const pyMissing = r => (r.error && r.error.code === 'ENOENT') || (r.status === 9009) || /Microsoft Store/i.test(r.stderr || '');
if (pyMissing(py)) py = runPyCheck('python');
if (pyMissing(py)) {
  console.log('  skip: python not available in this environment (running Node budget invariant checks)');
} else if (py.status !== 0 && /No module named 'openpyxl'/i.test(py.stderr || '')) {
  console.log('  skip: openpyxl not installed for python (running Node budget invariant checks)');
} else if (py.status !== 0) {
  fail(`sync-workbook.py --check failed:\n${py.stderr || py.stdout}`);
} else {
  ok('budget/costs.json matches Oppussingsbudsjett.xlsx');
}

// 2. Pure-Node budget invariants
const costsPath = path.join(dir, 'budget', 'costs.json');
if (!fs.existsSync(costsPath)) fail('Missing budget/costs.json');
const costs = JSON.parse(fs.readFileSync(costsPath, 'utf8'));
if (costs.currency !== 'NOK' || costs.vatIncluded !== true) fail('Unexpected budget currency/VAT metadata');
if (!Array.isArray(costs.rooms) || costs.rooms.length !== 6) fail('Expected 6 dry rooms in costs.json');
for (const key of ['floor', 'walls', 'ceiling', 'total']) {
  for (const bound of ['min', 'max']) {
    const sum = costs.rooms.reduce((s, r) => s + r[key][bound], 0);
    if (Math.abs(sum - costs.totals[key][bound]) > costs.rooms.length) {
      fail(`Budget totals mismatch for ${key}.${bound}: ${sum} vs ${costs.totals[key][bound]}`);
    }
  }
}
if (!costs.bathroom || !costs.kitchen || !costs.ceilingPanels) fail('Missing bathroom/kitchen/ceilingPanels sections in costs.json');
ok(`budget/costs.json invariants verified (${costs.rooms.length} dry rooms + bath + kitchen + spiletak)`);

// 3. Room ID & area reconciliation against 03-state.js
const stateSrc = fs.readFileSync(path.join(dir, 'src', '03-state.js'), 'utf8');
for (const r of [...costs.rooms, { id: costs.bathroom.id, name: costs.bathroom.name }]) {
  if (!stateSrc.includes(`'${r.id}'`)) fail(`Room ID ${r.id} (${r.name}) missing from src/03-state.js`);
}
// Verify rectangular rooms match reference dimensions in 03-state.js
const refMatches = [...stateSrc.matchAll(/R\('(r_[a-z0-9]+)'[^)]+ref:\s*\[([0-9.]+),\s*([0-9.]+)\]/g)];
for (const [, id, wStr, lStr] of refMatches) {
  const room = costs.rooms.find(x => x.id === id);
  if (!room || id === 'r_entry') continue; // L-shaped entry has refNote explaining hallway extension
  const refArea = parseFloat(wStr) * parseFloat(lStr);
  if (Math.abs(refArea - room.floorArea) > 0.05) {
    fail(`Area drift for ${id}: 03-state.js ref=${refArea.toFixed(4)} m² vs costs.json=${room.floorArea} m²`);
  }
}
ok('3D model room IDs & floor areas reconcile with budget/costs.json');

// 4. JS syntax check on src/costs.js and combined planner module
const syntaxCosts = spawnSync(process.execPath, ['--check', path.join(dir, 'src', 'costs.js')], { encoding: 'utf8' });
if (syntaxCosts.status !== 0) fail(`Syntax error in src/costs.js:\n${syntaxCosts.stderr}`);

const indexHtml = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const modMatch = indexHtml.match(/<script type="module">\n([\s\S]+)\n<\/script>/);
if (!modMatch) fail('Could not extract module script from index.html');
const syntaxPlanner = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: modMatch[1], encoding: 'utf8' });
if (syntaxPlanner.status !== 0) fail(`Syntax error in built planner bundle:\n${syntaxPlanner.stderr}`);
ok('JavaScript syntax verified for planner bundle and src/costs.js');

// 5. Public dist/ completeness check
const requiredDist = [
  'index.html',
  'kostnader.html',
  'byggeguide.html',
  'src/costs.css',
  'src/costs.js',
  'budget/costs.json',
  'budget/Oppussingsbudsjett.xlsx',
  'guides/forslag3_valnottvegg_byggeguide.md',
  'guides/images/forslag3_soverom.webp',
  'guides/images/tegning1_fasade_soverom1.webp',
  'guides/images/tegning2_detaljsnitt_led_cleat.webp',
  'guides/images/tegning3_kuttplan_og_sagteknikk.webp',
  'guides/images/tegning4_kabelplan_og_arbeidsrekkefolge.webp',
  'renders/stue.webp',
  'renders/kjokken.webp',
  'renders/spisestue-1.webp',
  'renders/spisestue-2.webp',
  'renders/soverom-1.webp',
  'env/hotel_warm.hdr',
  'env/daylight_nordic.hdr',
  'lightmaps/floor_ao.webp',
  'lightmaps/ceil_ao.webp',
  'models/sofa_hotel.glb',
  'models/armchair_hotel.glb',
  'models/bed_hotel.glb',
  'models/curtain_hotel.glb',
  'models/olive_tree.glb',
  'models/olive_vase.glb',
  'models/petal_lamp.glb',
  'models/sconce_brass.glb',
  'models/chair_boucle.glb',
  'models/sideboard_fluted.glb',
  'models/lamp_ceramic.glb',
  'models/globe_flush.glb',
];
const distDir = path.join(dir, 'dist');
for (const rel of requiredDist) {
  const full = path.join(distDir, rel);
  if (!fs.existsSync(full) || fs.statSync(full).size === 0) fail(`Missing or empty dist/${rel}`);
}
ok(`dist/ verified (${requiredDist.length} public assets present)`);
console.log('ALL CHECKS PASSED.');
