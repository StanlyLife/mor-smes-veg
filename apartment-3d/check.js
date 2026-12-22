// Pre-deploy verification for Mor Smes veg 11C:
// 1. Verifies budget/costs.json matches Oppussingsbudsjett.xlsx (via sync-workbook.py when python3 is available) + pure-Node invariants.
// 2. Verifies 3D room IDs & baseline areas in src/03-state.js align with budget/costs.json.
// 3. Verifies JS syntax and editor shell/module/style integration in the built pages.
// 4. Verifies all public artifacts exist in dist/.
// Usage: node apartment-3d/check.js
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const dir = __dirname;
const fail = msg => { console.error('CHECK FAILED:', msg); process.exit(1); };
const ok = msg => console.log('  ok:', msg);

const editorShellIds = [
  'app', 'stage', 'c', 'left', 'leftBody', 'insp',
  'viewSeg', 'v3d', 'vplan', 'vwalk', 'studioLightBtn', 'undoBtn', 'redoBtn',
  'toolSeg', 'tSelect', 'tWall', 'tMeasure',
  'designsBtn', 'designsMenu', 'shareBtn', 'controlsBtn', 'viewsBtn', 'viewsMenu', 'toolsBtn', 'toolsMenu',
  'menuBtn', 'costsLink', 'purchasesLink', 'guideLink', 'compareBtn', 'compareDivider', 'compareBar',
  'modal', 'lightbox', 'welcomeCard', 'walkpad', 'hint', 'toast',
  'editorPlanBtn', 'editorExperienceBtn', 'editorDrawerBtn', 'editorDrawerClose',
  'editorDrawerTitle', 'editorRoomBadge', 'editorChapterBar', 'editorViewportBar', 'editorHistoryBar',
  'editorZoomBar', 'zoomOut', 'zoomFit', 'zoomIn', 'cameraPan',
];

function verifyEditorShell(html, editorModule, editorCss) {
  // Inspect static markup only. Templates inside JS and CSS selectors are not DOM IDs.
  const markup = html.replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, '');
  const ids = new Set();
  for (const tag of markup.matchAll(/<[a-z][^>]*>/gi)) {
    const id = tag[0].match(/\sid\s*=\s*(["'])(.*?)\1/i)?.[2];
    if (!id) continue;
    if (ids.has(id)) throw new Error(`Duplicate static HTML ID: ${id}`);
    ids.add(id);
  }
  for (const id of editorShellIds) {
    if (!ids.has(id)) throw new Error(`Missing editor shell element #${id}`);
  }
  const module = html.match(/<script\b[^>]*\btype\s*=\s*["']module["'][^>]*>([\s\S]*?)<\/script\s*>/i)?.[1];
  if (!editorModule.trim() || !module?.includes(editorModule.trim())) {
    throw new Error('Missing or stale src/09-editor.js in assembled module');
  }
  const styles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)].map(match => match[1]).join('\n');
  if (!editorCss.trim() || !styles.includes(editorCss.trim())) {
    throw new Error('Missing or stale inlined src/editor.css');
  }
}

// Small negative fixtures exercise the guard without requiring generated files or dependencies.
if (process.argv.includes('--self-test-editor')) {
  const editorModule = 'const editorFixture = true;', editorCss = '.editor-fixture{display:block}';
  const fixture = `${editorShellIds.map(id => `<div id="${id}"></div>`).join('')}<style>${editorCss}</style><script type="module">${editorModule}</script>`;
  verifyEditorShell(fixture, editorModule, editorCss);
  for (const [label, html, expected] of [
    ['missing fit control', fixture.replace('id="zoomFit"', 'id="noFit"'), 'Missing editor shell element #zoomFit'],
    ['missing editor module', fixture.replace(editorModule, ''), 'src/09-editor.js'],
    ['duplicate bound ID', fixture + '<button id="editorPlanBtn"></button>', 'Duplicate static HTML ID'],
    ['missing inline styles', fixture.replace(editorCss, ''), 'src/editor.css'],
  ]) {
    let rejected = false;
    try { verifyEditorShell(html, editorModule, editorCss); }
    catch (error) { if (!error.message.includes(expected)) throw error; rejected = true; }
    if (!rejected) fail(`Editor integration guard accepted ${label}`);
  }
  ok('editor shell guard accepts valid markup and rejects missing module/styles and duplicate IDs');
  process.exit(0);
}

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
const survey = require('./src/survey.js');
const validateSurvey = require('./budget/validate-survey.js');
validateSurvey(costs, survey);
for (const edit of [d=>d.rooms.pop(),d=>d.rooms[0].openingArea+=.1,d=>d.rooms[1].wallPerimeter+=.01,
    d=>d.bathroom.assumptions.height+=.01,d=>d.ceilingPanels.rooms[0].length+=.01,
    d=>d.ceilingPanels.rooms[1].width+=.01,d=>d.assumptions.ceilingHeight+=.1]) {
  const modified = structuredClone(costs);
  edit(modified);
  require('node:assert/strict').throws(()=>validateSurvey(modified,survey),/Måleavvik/);
}
ok('3D model room IDs & floor areas reconcile with budget/costs.json');

require('./check-budget.js');

// 4. JS syntax check on src/costs.js and combined planner module
const syntaxCosts = spawnSync(process.execPath, ['--check', path.join(dir, 'src', 'costs.js')], { encoding: 'utf8' });
if (syntaxCosts.status !== 0) fail(`Syntax error in src/costs.js:\n${syntaxCosts.stderr}`);

const indexHtml = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const modMatch = indexHtml.match(/<script type="module">\n([\s\S]+)\n<\/script>/);
if (!modMatch) fail('Could not extract module script from index.html');
const syntaxPlanner = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: modMatch[1], encoding: 'utf8' });
if (syntaxPlanner.status !== 0) fail(`Syntax error in built planner bundle:\n${syntaxPlanner.stderr}`);
ok('JavaScript syntax verified for planner bundle and src/costs.js');

// The editor is bundled and styled inline in both public and Artifact versions.
const editorModulePath = path.join(dir, 'src', '09-editor.js'), editorCssPath = path.join(dir, 'src', 'editor.css');
for (const file of [editorModulePath, editorCssPath]) {
  if (!fs.existsSync(file)) fail(`Missing editor source: ${path.relative(dir, file)}`);
}
const editorModule = fs.readFileSync(editorModulePath, 'utf8'), editorCss = fs.readFileSync(editorCssPath, 'utf8');
try {
  verifyEditorShell(indexHtml, editorModule, editorCss);
  verifyEditorShell(fs.readFileSync(path.join(dir, 'planner.html'), 'utf8'), editorModule, editorCss);
} catch (error) { fail(error.message); }
ok('editor shell IDs are unique and editor module/styles are current in both built pages');

// Run the input handlers with a real orthographic camera but no DOM or renderer.
function verifyEditorControls(THREE) {
  const assert = require('node:assert/strict');
  const read = file => fs.readFileSync(path.join(dir, 'src', file), 'utf8');
  const source = read('05-interact.js'), pad = read('walk-pad.js');
  for (const text of [source, pad, read('walk-pad.css')]) {
    assert.ok(indexHtml.includes(text.trim()), 'Stale editor controls in index.html');
  }
  const section = (start, end) => {
    const a = source.indexOf(start), b = source.indexOf(end, a);
    assert.ok(a >= 0 && b > a, 'Missing control helper ' + start);
    return source.slice(a, b);
  };
  const original = { id:'chair', type:'seat', x:2, z:3, rot:350 };
  const items = [original], view = { lock:false };
  let commits = 0, id = 0, selected;
  const env = {
    THREE, view, state:{items}, ptr:{down:false}, placing:null, camera:new THREE.PerspectiveCamera(),
    clamp:(x, lo, hi) => Math.max(lo, Math.min(hi, x)), walkInside:([x,z]) => x >= 0 && z >= 0,
    uid:() => 'new' + ++id, commit:() => commits++, select:s => { selected = s.id; },
    cancelTools:() => { env.placing = null; }, drawGhost(){}, toast(){}, rebuildItem(){}, buildLamps(){},
  };
  const { adjustFurniture, confirmPlacement, walkPadVector, PlanControls } = require('node:vm').runInNewContext([
    pad, section('function itemOnFloor(', 'function drawGhost('),
    section('function confirmPlacement(', 'function cancelPlacement('), section('class PlanControls', 'function setView('),
    '({ adjustFurniture, confirmPlacement, walkPadVector, PlanControls })',
  ].join('\n'), env);
  const near = (a, b) => assert.ok(Math.abs(a-b) < 1e-8, a + ' vs ' + b);
  env.camera.rotation.y = Math.PI / 2;
  env.camera.updateMatrixWorld();
  env.placing = { action:'move', original, item:{...original} };
  adjustFurniture('up'); adjustFurniture('right', true); adjustFurniture(15);
  near(env.placing.item.x, 1.99); near(env.placing.item.z, 2.9);
  assert.equal(env.placing.item.rot, 5);
  assert.deepEqual([original.x, original.z, original.rot, commits], [2, 3, 350, 0]);
  confirmPlacement(); confirmPlacement();
  assert.deepEqual([commits, items.length, selected, items[0].id, items[0].rot], [1, 1, 'chair', 'chair', 5]);
  env.placing = { action:'copy', original:items[0], item:{...items[0], x:-1} };
  confirmPlacement();
  assert.equal(commits, 1);
  assert.equal(items.length, 1);
  env.placing.item.x = 4;
  confirmPlacement();
  assert.deepEqual([commits, items.length, selected, items[1].id, items[1].x], [2, 2, 'new1', 'new1', 4]);
  const swap = { action:'swap', original:items[0], item:{...items[0], type:'lamp'} };
  view.lock = true; env.placing = swap; confirmPlacement();
  assert.deepEqual([commits, items[0].type, env.placing], [2, 'seat', null]);
  view.lock = false; env.placing = swap; confirmPlacement();
  assert.deepEqual([commits, items.length, selected, items[0].type], [3, 2, 'chair', 'lamp']);

  const idle = walkPadVector(2, -2, 40), slow = walkPadVector(0, -20, 40), diagonal = walkPadVector(60, -60, 40);
  assert.deepEqual([idle.forward, idle.right], [0, 0]);
  assert.ok(slow.forward > 0 && slow.forward < 1);
  near(diagonal.forward, Math.SQRT1_2); near(diagonal.right, Math.SQRT1_2);
  const cam = new THREE.OrthographicCamera(-4, 4, 3, -3);
  const el = { style:{}, clientWidth:800, addEventListener(){}, setPointerCapture(){},
    getBoundingClientRect:() => ({left:70, top:90, width:800, height:600}) };
  const plan = new PlanControls(cam, el);
  const touch = (pointerId, clientX, clientY) => ({pointerId, clientX, clientY});
  const world = (x,y) => new THREE.Vector3((x-70)/400-1, 1-(y-90)/300, 0).unproject(cam);
  plan.down(touch(1, 150, 210)); plan.down(touch(2, 350, 210));
  const anchor = world(250, 210);
  plan.move(touch(2, 470, 450));
  near(cam.zoom, 2);
  near(anchor.distanceTo(world(310, 330)), 0);
  plan.up(touch(2)); plan.move(touch(1, 160, 210));
  near(anchor.distanceTo(world(320, 330)), 0);
  ok('Furniture previews and commits, camera-relative nudging, analog walk and anchored pinch');
}

// Exercise the same quality controller as the browser without a GPU or a clock.
{
  const assert = require('node:assert/strict');
  let refreshes = 0, t = 0;
  const env = {
    devicePixelRatio: 2, QUALITY: { high: true }, FILM: { on: false }, COMPARE: { on: false },
    ptr: { down: false }, view: { mode: '3d' }, markDirty: () => refreshes++,
  };
  const source = fs.readFileSync(path.join(dir, 'src', '04-quality.js'), 'utf8');
  const { motionQuality, motion, pixelRatioFor } = require('node:vm').runInNewContext(
    source + '\n({ motionQuality, motion, pixelRatioFor })', env);
  const frame = (ms, moving = true) => motionQuality(t += ms, moving, ms / 1000);
  const pixels = () => Math.round(2560 * 1440 * pixelRatioFor(2560, 1440) ** 2);
  assert.equal(pixels(), 1900000);
  for (let i = 0; i < 100; i++) assert.equal(frame(40), true);
  assert.equal(motion.pixels, 440000);
  assert.equal(frame(120, false), true);
  assert.equal(frame(10, false), false);
  assert.equal(frame(5000, false), false);
  assert.equal(refreshes, 1);
  for (let i = 0; i < 160; i++) frame(16);
  assert.equal(motion.pixels, 960000);
  for (const [obj, key, value] of [[env.FILM, 'on', true], [env.COMPARE, 'on', true],
    [env.view, 'mode', 'plan'], [env.view, 'underlay', true]]) {
    const old = obj[key];
    obj[key] = value;
    assert.equal(frame(40), false);
    obj[key] = old;
  }
  env.QUALITY.high = false;
  assert.equal(frame(40), false);
  assert.equal(pixels(), 1050000);
  env.devicePixelRatio = 1;
  assert.equal(pixelRatioFor(800, 600), 1);
  ok('Adaptive rendering, idle recovery, view exclusions and pixel limits');
}

// Exercise geometry without WebGL, using the same wall solver as the editor.
{
  const assert = require('node:assert/strict');
  const read = file => fs.readFileSync(path.join(dir, 'src', file), 'utf8');
  const core = read('01-core.js'), scene = read('04-scene.js');
  assert.ok(indexHtml.includes(scene.trim()), 'Stale planner scene in index.html');
  const section = (s, start, end) => {
    const a = s.indexOf(start), b = s.indexOf(end, a);
    assert.ok(a >= 0 && b > a, 'Missing geometry helper ' + start);
    return s.slice(a, b);
  };
  const view = { mode: '3d' };
  assert.ok(indexHtml.includes(read('survey.js').trim()), 'Stale opening measurements');
  const { state, baseline, balcony, faces, friezeData, palermoAxis, palermoUV, palermoBorder, matchesBake,
    presets, normalize, upgradeLivingWindow, upgradeBedroomDoor, openingRun, polyEdges } = require('node:vm').runInNewContext([
    section(core, 'const DEG =', '// ---------- colour'), read('survey.js'), stateSrc, read('03b-renovated.js'),
    section(read('05-interact.js'), 'const OPN =', 'const FAT ='),
    section(read('06-ui.js'), 'function normalize(s)', 'const SEEDS ='),
    section(scene, 'function bakeLayout', 'function syncBounce'), core.match(/const PALERMO = .*;/)[0],
    section(scene, 'function friezeData', 'function addFrieze'), 'const state = palermoState();',
    '({state, baseline: budgetState(), balcony: BALC, faces: matchRooms(analyzeWalls(state.walls).rooms, state.rooms), friezeData, palermoAxis, palermoUV, palermoBorder, matchesBake,',
    'presets: [defaultState(), rehabState(), renovatedState()], normalize, upgradeLivingWindow, upgradeBedroomDoor, openingRun, polyEdges})',
  ].join('\n'), { view, CAT: new Proxy({}, { get: () => ({ w: .6, d: .6 }) }), itemDefaults: () => ({}) });
  // Reopening a design, including a versioned older preset or an unmarked
  // copy, must not restyle or replace the user's furniture.
  const saved = [state, baseline, ...presets, {...presets[2], reno: 2}, {...presets[1], rehab: undefined}];
  for (const design of saved) {
    const copy = JSON.parse(JSON.stringify(design));
    copy.items = copy.items.filter(it => it.type !== 'walnut_wall');
    copy.items.push({id:'custom-chair', type:'chair', x:7.9, z:1.5, rot:13, c1:'#123456'});
    const before = JSON.stringify(copy);
    const twice = normalize(JSON.parse(JSON.stringify(normalize(copy))));
    assert.equal(JSON.stringify(twice), before, 'Saved proposal changed on reload');
  }
  ok('Saved furniture, materials and settings survive two reloads in every preset');
  // Simulate a write interrupted between saving the design and its index.
  // The data must survive, even if the seed marker is missing as well.
  {
    const legacy = structuredClone(presets[1]);
    delete legacy.surveyVersion;
    legacy.items.push({type:'chair', id:'user-chair', x:7.6, z:1.7});
    legacy.walls.find(w=>w.id==='i7').openings[0].w=1.8;
    const record = JSON.stringify(legacy);
    const rows = new Map([['msv11c.active','oppussing'], ['msv11c.index','broken'],
      ['msv11c.d.oppussing',record],['msv11c.d.custom',record]]);
    let full=false;
    const localStorage = {
      get length(){return rows.size;}, key:i=>Array.from(rows.keys())[i], getItem:k=>rows.get(k)??null,
      setItem(k,v){if (full) throw Error('Quota'); rows.set(k,v);}
    };
    const {store,loadInitial,readDesign,saveNow,flushDesign,scheduleSave} = require('node:vm').runInNewContext([
      section(core, 'const DEG =', '// ---------- colour'), read('survey.js'), stateSrc, read('03b-renovated.js'),
      section(read('06-ui.js'), 'const LS =', 'function cloudWrite('),
      'let state = loadInitial(); ({store,loadInitial,readDesign,saveNow,flushDesign,scheduleSave})'
    ].join('\n'), { localStorage, CAT:new Proxy({},{get:()=>({})}), itemDefaults:()=>({}), FILM:{on:false},
      setTimeout:()=>1, clearTimeout(){}, addEventListener(){}, document:{addEventListener(){}}, setStatus(){}, toast(){} });
    assert.equal(store.active,'oppussing');
    assert.ok(store.designs.some(d=>d.id==='custom'));
    assert.equal(rows.get('msv11c.d.oppussing'),record);
    scheduleSave(); flushDesign();
    assert.equal(store.saveT,0);
    const reopened = JSON.parse(rows.get('msv11c.d.oppussing'));
    assert.equal(reopened.items.at(-1).id,'user-chair');
    assert.equal(reopened.walls.find(w=>w.id==='i7').openings[0].w,survey.openings.o_dopen.w);
    assert.equal(rows.get('msv11c.beforeSurvey.'+reopened.surveyVersion+'.oppussing'),record);
    assert.equal(loadInitial().items.at(-1).id,'user-chair');
    assert.equal(normalize({...reopened,v:999}),null);
    full=true;
    assert.equal(saveNow(),false);
    assert.equal(readDesign('custom'),null);
    assert.equal(rows.get('msv11c.d.custom'),record);
    ok('Recovered index, pre-migration copy, page exit, future schemas and unavailable storage');
  }
  assert.equal(faces.length, 7);
  assert.deepEqual(state.walls, baseline.walls);
  for (const {room,face} of faces) {
    const shape = survey.budget[room.id];
    assert.ok(Math.abs(face.innerArea - shape.area)<1e-6, room.id + ' survey area');
    const edges = polyEdges(face.inner);
    const free = edges.flatMap(e=>e.segs).filter(s=>s.type==='opening');
    if (room.id==='r_entry' || room.id==='r_living') {
      assert.ok(free.some(s=>Math.abs(s.t1-s.t0-survey.guide.passage/1000)<1e-6));
    }
  }
  const appliance = it => ['oven','dishwasher','fridge','tall_cab'].includes(it.type) && it.z<2.22;
  assert.ok(!state.items.some(appliance) && baseline.items.filter(appliance).length===4);
  const kitchen = state.items.filter(it => ['base','sink','counter_open'].includes(it.type) && it.z<2.22);
  assert.ok(Math.abs(survey.budget.r_kitchen.area-kitchen.reduce((a,i)=>a+i.d*i.w,0)-4.455)<1e-6);
  const board = presets[2].items.find(it=>it.type==='sideboard_fluted');
  assert.ok(presets[2].items.filter(it=>it.type==='chair_uph').every(it=>
    it.x+.28 < board.x-.225 || it.z-.25 > board.z+board.w/2));
  for (const [id,pos,w] of [['i1',1.32,.72],['i7',1.25,1.8]]) {
    const wall = s=>s.walls.find(w=>w.id===id);
    const old = structuredClone(presets[1]);
    delete old.surveyVersion;
    Object.assign(wall(old).openings[0],{pos,w});
    for (const edit of [a=>a.a[1]+=.1, a=>a.openings[0].pos+=.01, a=>a.openings[0].w+=.01,
        a=>a.openings[0].h+=.05,a=>a.openings.push({...a.openings[0],id:'custom'})]) {
      const copy = structuredClone(old);
      edit(wall(copy));
      const original=JSON.stringify(wall(copy));
      assert.equal(JSON.stringify(wall(normalize(copy))), original);
    }
    assert.deepEqual(wall(normalize(old)),structuredClone(wall(state)));
    Object.assign(wall(old).openings[0],{pos,w});
    assert.equal(wall(normalize(old)).openings[0].w,w,'User edit matching legacy width must persist');
  }
  ok('All seven room outlines, finished openings, kitchen installation area and protected custom walls');
  const livingWall = s => s.walls.find(w => w.id === 'e3');
  const livingLight = s => livingWall(s).openings.find(o => o.id === 'o_lwin');
  for (const s of [state, baseline, ...presets]) {
    const wall = livingWall(s), o = livingLight(s);
    const run = openingRun(wall, o, s.walls);
    assert.deepEqual([o.w, o.frameInset, o.w + 2 * o.frameInset], [2.95, .15, 3.25]);
    assert.ok(Math.abs(o.pos - run.min - .08) < 1e-6 && run.max >= o.pos);
    assert.equal(wall.openings.find(q => q.id === 'o_b2win').w, 1);
    for (const type of ['curtain','radiator']) {
      assert.ok(s.items.some(it => it.type === type && it.z > 8 && Math.abs(it.x - (wall.a[0] - o.pos)) < 1e-6), type);
    }
  }
  const win = livingLight(state);
  assert.ok(Math.abs(costs.rooms.find(r=>r.id==='r_living').wallArea - (17.57*2.4-1.935*2.1-win.w*win.h)) < 1e-6);
  const legacy = structuredClone(presets[0]);
  Object.assign(livingLight(legacy), {w:2, pos:1.33, h:1.4});
  delete livingLight(legacy).frameInset;
  const curtain = legacy.items.find(it => it.type === 'curtain' && it.x === 7.125);
  Object.assign(curtain, {x:7.6,w:2.6});
  const custom = structuredClone(legacy);
  livingLight(custom).pos = 1.4;
  upgradeLivingWindow(custom);
  assert.equal(livingLight(custom).w, 2);
  upgradeLivingWindow(legacy);
  assert.deepEqual(livingLight(legacy), {...win, h:1.4});
  assert.equal(curtain.x, 7.125);
  const once = structuredClone(legacy);
  upgradeLivingWindow(legacy);
  assert.deepEqual(legacy, once);
  ok('Living room window, frame, furnishings, wall budget and saved plans');
  const doorWall = s => s.walls.find(w => w.id === 'i4');
  const smallDoor = s => doorWall(s).openings.find(o => o.id === 'o_b2door');
  for (const s of [state, baseline, ...presets]) {
    const door = smallDoor(s), run = openingRun(doorWall(s), door, s.walls);
    assert.equal(door.w, .8);
    assert.deepEqual([door.pos-run.min, door.w + 2*door.casingWidth, run.max-door.pos].map(v=>Math.round(v*1000)), [700,880,700]);
  }
  const bedEdges=polyEdges(faces.find(f=>f.room.id==='r_bed2').face.inner);
  const doorEdge=bedEdges.find(e=>e.segs.some(s=>s.type==='casedDoor'));
  assert.deepEqual(Array.from(doorEdge.segs,s=>Math.round((s.t1-s.t0)*1000)), [700,880,700]);
  const oldBed = structuredClone(state);
  Object.assign(smallDoor(oldBed), {pos:1.12,open:25});
  delete smallDoor(oldBed).casingWidth;
  for (const change of [s=>smallDoor(s).pos=1.1,s=>smallDoor(s).w=.85,s=>doorWall(s).b[0]+=.1]) {
    const edited=structuredClone(oldBed);
    change(edited);
    const saved=structuredClone(edited);
    upgradeBedroomDoor(edited);
    assert.deepEqual(edited,saved);
  }
  upgradeBedroomDoor(oldBed);
  upgradeBedroomDoor(oldBed);
  assert.deepEqual(smallDoor(oldBed), {...smallDoor(state),open:25});
  ok('Bedroom 2: 700 mm either side of the trimmed door, plan dimensions and saved edits');
  for (const { room, face } of faces) {
    const bath = room.id === 'r_bath';
    assert.equal(room.floor, bath ? 'mosaic_terra' : 'palermo');
    assert.equal(baseline.rooms.find(r => r.id === room.id).floor, bath ? 'mosaic_terra' : 'gerflor_herring');
    if (bath) continue;
    const { indices, uv, pos } = friezeData(face.inner);
    assert.equal(indices.length, face.inner.length * 6, room.id);
    assert.ok(pos.every(Number.isFinite));
    for (let i = 0; i < uv.length; i += 8) assert.ok(Math.abs(uv[i + 3] - uv[i + 1] - .10795) < 1e-6, room.id);
  }
  // Check the same V-tip origin and direction as the guide, in metres.
  const axis = palermoAxis(state.walls), tip = .6096 / Math.SQRT2;
  assert.ok(Math.abs(axis - 4.85) < 1e-6);
  const moved = structuredClone(state.walls);
  moved.flatMap(w => w.openings).find(o => o.id === 'o_dopen').pos += .05;
  assert.ok(Math.abs(palermoAxis(moved) - axis - .05) < 1e-6, 'Axis should follow the opening');
  for (const [x,z] of [[axis,.008], [3.6,1.22], [axis,4.23], [7.6,8.42]]) {
    const [u,v] = palermoUV(x, z, axis);
    assert.ok(Math.abs(u - (x - axis + tip)) < 1e-6 && Math.abs(v + z + tip - .008 - survey.guide.shifts.border.main/1000) < 1e-6);
  }
  // Sample the actual frieze triangles rather than just the room outlines.
  const borders = () => faces.filter(f => f.room.floor === 'palermo').map(f => palermoBorder(f, faces, state.items));
  const covered = (meshes, x, z) => meshes.some(({pos, indices}) => {
    const side = (i, j) => (pos[3*j] - pos[3*i]) * (z - pos[3*i+2]) - (pos[3*j+2] - pos[3*i+2]) * (x - pos[3*i]);
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i], b = indices[i+1], c = indices[i+2];
      const signs = [side(a,b), side(b,c), side(c,a)];
      if (Math.abs(signs[0]+signs[1]+signs[2]) < 1e-10) continue;
      if (Math.min(...signs) >= -1e-9 || Math.max(...signs) <= 1e-9) return true;
    }
    return false;
  });
  const rims = borders();
  const entryX=(survey.xDining-survey.wall)/1000, livingX=survey.xDining/1000;
  const lo=survey.zLiving/1000, hi=lo+survey.guide.passage/1000;
  for (const inset of [.008,.08]) {
    assert.ok(covered(rims,entryX-inset,lo-.01) && !covered(rims,entryX-inset,lo+.01));
    assert.ok(covered(rims,livingX+inset,hi+.01) && !covered(rims,livingX+inset,hi-.01));
  }
  for (const [x,z] of [[.65,1], [.8,.65], [1.2,.05], [1.8,2.17], [5,8.37],
    [3.6,.73], [3.6,1.53], [3.96,4.23], [5.75,4.23], [2.95,2.17]]) {
    assert.ok(covered(rims,x,z), 'Missing border at '+[x,z]);
  }
  assert.ok(!covered(rims,.1,1), 'Border hidden under the end cabinets');
  assert.ok(!covered(rims,.75,1), 'Border exceeds one board at the end cabinets');
  for (let d = -.16; d <= .16; d += .01) {
    assert.ok(!covered(rims,3.6+d,4.85), 'Transverse border from entry to living room');
    assert.ok(!covered(rims,3.6+d,1.22), 'Transverse border from kitchen to dining room');
    assert.ok(!covered(rims,axis,4.23+d), 'Transverse border from dining room to living room');
  }
  const dining = faces.find(f => f.room.id === 'r_dining').room;
  dining.floor = 'oak_honey';
  assert.ok(covered(borders(), axis, 4.33), 'Missing border at a material change');
  dining.floor = 'palermo';
  ok('Planner V-tip axis, cabinet borders, both open passages and a material change');
  const grill = state.items.find(it => it.type === 'grill');
  const door = state.walls.flatMap(w => w.openings).find(o => o.type === 'balcony');
  assert.equal(grill.rot, 90);
  assert.ok(grill.z - grill.w / 2 > balcony.z0 && grill.z + grill.w / 2 < balcony.z1 - door.w,
    'Balcony grill should clear the railing and door swing');
  const opening = state.walls.find(w => !w.open && w.openings?.length).openings[0];
  for (const [obj, key, value] of [[view, 'low', true], [view, 'mode', 'plan'], [view, 'underlay', true],
    [state.settings, 'ceilH', 2.6], [state.settings, 'ceilMode', 'vaulted'], [opening, 'w', opening.w + .1]]) {
    assert.equal(matchesBake(), true);
    const old = obj[key];
    obj[key] = value;
    assert.equal(matchesBake(), false, key);
    obj[key] = old;
  }
  ok('Palermo perimeter widths, original budget floors and daylight fallback after edits');
}

// Verify export settings and geometry budgets without installing Blender in CI.
{
  const assert = require('node:assert/strict');
  const limits = { sectional: 24000, bed_hotel: 20000, olive_tree: 12000, curtain_hotel: 6000 };
  for (const [name, limit] of Object.entries(limits)) {
    const glb = fs.readFileSync(path.join(dir, 'models', name + '.glb'));
    assert.equal(glb.toString('ascii', 0, 4), 'glTF');
    assert.equal(glb.readUInt32LE(8), glb.length);
    const json = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
    let triangles = 0;
    for (const p of json.meshes.flatMap(m => m.primitives)) {
      assert.ok(p.extensions?.KHR_draco_mesh_compression, name);
      for (const attr of ['POSITION', 'NORMAL', 'TEXCOORD_0', 'COLOR_0']) assert.ok(p.attributes[attr] != null, name + ' ' + attr);
      triangles += json.accessors[p.indices].count / 3;
    }
    assert.ok(triangles > 0 && triangles <= limit, name + ' (' + triangles + ' triangles)');
  }
  ok('Compressed Blender meshes, UVs, vertex colours and triangle budgets');
}

// The laying guide only takes the dry rooms from the baseline plan.
const flooring = fs.readFileSync(path.join(dir, 'gulvguide.html'), 'utf8');
const floorScript = flooring.match(/<script>\nconst rooms = ([^\n]*);\n([\s\S]*?)<\/script>/);
if (!floorScript) fail('Missing installation guide script');
const floorRooms = JSON.parse(floorScript[1]);
if (JSON.stringify(floorRooms) !== JSON.stringify(costs.rooms.map(({id,name,floorArea}) => ({id,name,floorArea}))) ||
    floorRooms.some(r => r.id === costs.bathroom.id || !floorScript[2].includes(r.id + ':'))) fail('Incorrect floor guide rooms');
if ((flooring.match(/<section id=/g) || []).length !== 8 ||
    !flooring.includes('id="pg-title"') || !indexHtml.includes('href="./gulvguide.html"')) fail('Missing installation steps, room plan or navigation');
const floorIds = [...flooring.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
if (new Set(floorIds).size !== floorIds.length) fail('Duplicate IDs in floor guide');
new (require('node:vm').Script)('const rooms = ' + floorScript[1] + ';\n' + floorScript[2]);
ok('Palermo guide, room checks, diagram and navigation');

// Exercise the actual kitchen guide, including the local copy of Three.js.
// No WebGL context, network access, npm dependencies or browser are required.
async function verifyKitchen(THREE) {
  const assert = require('node:assert/strict');
  const vm = require('node:vm');
  assert.ok(flooring.includes(require('./src/room-plan.js')(fs.readFileSync(path.join(dir,'src/gulvplan.svg'),'utf8'),survey)));
  assert.ok(!flooring.match(/\{\{(?:cm|mm|guide|livingWindow|bed2Door)\./));
  assert.equal(THREE.REVISION, '160');
  assert.ok(flooring.includes('href="#kjokken-1"') && flooring.includes('./guides/vendor/three-r160.module.min.js'));
  for (const id of ['kjokken', 'k-canvas', 'k-3d', 'k-plan', 'k-reset', 'k-play', 'k-time', 'k-select',
    'k-length', 'k-width', 'k-opening', 'k-jamb', 'k-bay', 'k-recess', 'k-advice', 'k-print',
    'k-pauses', 'k-compare', 'k-border', 'k-ask-width', 'k-ask-wide', 'k-sample', 'k-start', 'k-mode', 'k-part',
    'k-sketch', 'k-coords', 'k-stop', 'k-watch', 'k-small-list', 'k-wide', 'k-axis', 'k-back', 'k-shift']) {
    assert.ok(floorIds.includes(id), 'Missing kitchen control #' + id);
  }
  assert.match(flooring, /<input\b(?=[^>]*\bid="k-compare")(?=[^>]*\bchecked\b)[^>]*>/, 'Show borders by default');
  const source = name => {
    const text = fs.readFileSync(path.join(dir, 'src', name), 'utf8').trim();
    assert.ok(text && flooring.includes(text), 'Stale kitchen guide source: ' + name);
    return text;
  };
  source('gulv-3d.css');
  source('gulv-lidar.css');
  const parseScan = vm.runInNewContext(source('gulv-lidar.js')+'\nparseLidarMeasurements');
  for (const id of ['p-lidar','lidar-dialog','lidar-file','lidar-apply','lidar-undo','lidar-list']) {
    assert.ok(floorIds.includes(id), 'Missing import control #' + id);
  }
  source('gulvguide.js');
  const steps = source('gulv-steg.js');
  const modules = ['gulv-felt.js', 'gulv-deler.js', 'gulv-kapp.js', 'gulv-prove.js', 'gulv-spisestue.js', 'gulv-sok.js', 'gulv-rom.js', 'gulv-ekstra.js', 'gulv-plan.js', 'gulv-start.js', 'gulv-benk.js',
    'gulv-kitchen.js', 'gulv-detaljer.js', 'gulv-scener.js', 'gulv-viewer.js'].map(source);
  const { pattern, kitchenParts, plankCutData, plankWaste, kitchenTrial, trialAdvice, diningTrial, diningAdvice, smallestTrialPiece,
    roomParts, mainFloorPlan, livingTrial, livingAdvice, extraTrial, extraAdvice, floorCsv, templatePages, floorKey, scoreFloorShift, seekFloorShift,
    startExercise, buildKitchenShell, buildFloorStep, kitchenSteps, kitchenPauses } =
    vm.runInNewContext([source('survey.js'), ...modules, steps, '({pattern: floorPattern, kitchenParts, plankCutData, plankWaste, kitchenTrial, trialAdvice, diningTrial, diningAdvice, smallestTrialPiece,',
      'roomParts, mainFloorPlan, livingTrial, livingAdvice, extraTrial, extraAdvice, floorCsv, templatePages, floorKey, scoreFloorShift, seekFloorShift,',
      'startExercise, buildKitchenShell, buildFloorStep, kitchenSteps, kitchenPauses})'].join('\n'), { fmt: String, setTimeout });
  assert.equal(kitchenSteps.length, 12);
  kitchenSteps.forEach(([title, copy, hint, ref]) => assert.ok(title && copy && hint && floorIds.includes(ref), title));
  const { L, W, gap, period, pitch, span, board } = pattern;
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, a + ' vs ' + b);
  assert.deepEqual([L, W, gap], [609.6, 107.95, 8]);
  near(period, Math.SQRT2 * L);
  near(pitch, Math.SQRT2 * W);
  near(span, (2 * L + W) / Math.SQRT2);

  // Use the production input parser, including Norwegian decimals and limits.
  const parse = vm.runInNewContext(source('survey.js')+'\n(inputs,checked) => { const $ = () => ({selectedIndex:0,checked});' +
    steps.slice(steps.indexOf('function measure()'), steps.indexOf('function tips(')) +
    'return measure();}', { fmt: String, floorPattern:pattern });
  const measurementIds = ['length', 'width', 'opening', 'jamb', 'wide', 'axis', 'back', 'shift', 'x0', 'x1', 'reveal', 'w0', 'w1', 'w2', 'd0', 'd1', 'd2',
      'diningWidth','diningLength','wall','archLeft','farWidth','farLength','diag1','diag2','livingWidth','livingLength',
      'gangWidth','gangLength','hallWidth','hallLength','bed1Width','bed1Length','bed2Width','bed2Length'];
  const read = (values, checked=true) => parse(Object.fromEntries(measurementIds.map(id =>
      [id, { value: String(values[id] ?? ''), setAttribute() {}, getAttribute: () => id }])), checked);
  const fromScan = measurements => parseScan({ format:'msv-palermo-v1', measurements }, measurementIds);
  const sampleScan = {id:'wide',mm:1938,source:'roomplan'};
  for(const bad of [null,[],[sampleScan,sampleScan],...[{id:'shift'},{id:'__proto__'},{mm:0},{mm:50001},
    {mm:1.5},{mm:'2345'},{source:'unknown'}].map(item=>[{...sampleScan,...item}])]) {
    assert.throws(()=>fromScan(bad));
  }
  assert.throws(()=>parseScan({format:'bogus',measurements:[sampleScan]},measurementIds));
  assert.equal(fromScan([sampleScan,{id:'jamb',mm:0,source:'lidar'},{id:'diag2',mm:4788,source:'manual'}]).length,3);
  ok('LiDAR import allowlist, units, duplicates, limits and sources');
  source('gulv-maal.css');
  source('gulv-foto.css');
  const {walkMM,photoDistance,measurementMap,measurementRooms}=vm.runInNewContext([
    source('survey.js'),source('gulv-maal.js'),source('gulv-rute.js'),source('gulv-foto.js'),
    '({walkMM,photoDistance,measurementMap,measurementRooms})'
  ].join('\n'));
  const route=Array.from(measurementRooms.flatMap(room=>room.fields.map(f=>f.id)));
  assert.match(measurementMap('livingLength'), /Vindu 295 cm/);
  assert.equal(measurementMap('bed2Width').match(/>70 cm<\/text>/g).length,2);
  assert.match(flooring, /70 · 88 · 70 cm/);
  assert.doesNotMatch(flooring, /1303.*80 cm/);
  assert.equal(route[0],'wide');
  assert.deepEqual(route.slice().sort(),measurementIds.filter(id=>id!=='shift').sort());
  for(const id of route) {
    const svg=measurementMap(id);
    assert.match(svg,/<svg .*role="img"/);
    assert.match(svg,/>A<\/text>.*>B<\/text>/s);
    assert.doesNotMatch(svg,/undefined|NaN/);
  }
  for(const [raw,mm] of [['1935',1935],['1 935 mm',1935],['1,938 m',1938],['89,8 cm',898],['≈ 0.9 m',900]]) {
    assert.equal(walkMM(raw),mm);
  }
  for(const raw of ['', '-1', '51 m', '1m 2cm', '900 / 910', '1,9,8']) assert.throws(()=>walkMM(raw));
  assert.equal(fromScan([{id:'wide',mm:1938,source:'measure'},{id:'opening',mm:898,source:'photo'}]).length,2);
  // A synthetic camera projects a known 300 x 400 diagonal in the floor plane.
  for(const [w,h] of [[297,210],[609.6,107.95]]) {
    const projected=[[0,0],[w,0],[w,h],[0,h],[10,10],[310,410]].map(([x,y])=>{
      const q=1+x/1800+y/1200;
      return [120+(y-x)/q,153+(y+x)/q];
    });
    near(photoDistance(projected,w,h),500);
  }
  for(const invalid of [
    [[0,0],[100,0],[50,50],[0,50],[0,100],[1,1]],
    [[0,0],[100,0],[0,50],[100,50],[0,0],[1,1]],
    [[0,0],[100,0],[100,50],[0,50],[1,1],[1,1]]
  ]) assert.throws(()=>photoDistance(invalid,297,210));
  ok('Phone measurement walk, 34 diagrams, pasted units and photo perspective');
  assert.equal(read({}).shift, survey.guide.shifts.border.main);
  assert.equal(read({},false).shift, survey.guide.shifts.plain.main);
  const defaults = read({shift:0});
  assert.equal(read({shift:'+58'}).shift,58);
  assert.equal(read({shift:'+58'}).changed,false);
  assert.ok(read({shift:'81'}).shiftError);
  assert.ok(read({bed2Width:'4'}).errors.soverom2);
  assert.equal(read({bed2Width:'4'}).errors.main,'');
  assert.equal(read({reveal:'10'}).errors.gang,'');
  assert.ok(read({reveal:'10'}).errors.main);
  assert.deepEqual([defaults.width, defaults.opening, defaults.jamb, defaults.wide], [1020, 895, 85, 1935]);
  assert.deepEqual([defaults.axis, defaults.back, defaults.shift, defaults.bays[0].w], [4250, 600, 0, 610]);
  assert.equal(defaults.border, true);
  const base = read({opening:720, wide:1800, w0:600, jamb:260, shift:0});
  assert.equal(base.border, true);
  assert.equal(read({},false).border, false);
  assert.deepEqual([base.length, base.width, base.jamb, base.opening], [2950, 1020, 260, 720]);
  assert.deepEqual(Array.from(base.bays, b => [b.x, b.w, b.d]), [[300, 600, 600], [900, 600, 600], [1750, 1200, 600]]);
  assert.equal(pattern.layout(base).doorCenter - base.width / 2, 110);
  for (const v of [{ length: 2829 }, { width: 1501 }, { opening: 399 }, { jamb: 301 },
    { wide:999 }, { wide:3501 }, { diningWidth:1800 }, { gangWidth:1300, hallWidth:1500 }, { axis:3499 }, { axis:5501 }, { axis:3800, wide:1800 },
    { back:299 }, { back:1201 }, { shift:-77 }, { shift:77 }, { x0:9.99 }, { x1:9.99 },
    { d0: 299 }, { d2: 751 }, { w1: 'a' }, { w1: 800, w2: 1200 }]) assert.ok(read(v).error, JSON.stringify(v));
  const narrow = read({ wide:1800, length: 2830, width: 960, opening: 400, jamb: 0, w0: 400, w1: 400, w2: 800, d0: 750, d1: 300 });
  const wide = read({ wide:1800, length: 3550, width: 1500, opening: 820, jamb: 680, w0: 800, w1: 800, w2: 1500, d0: 300, d2: 750 });
  const custom = read({ wide:1800, length: '3 020,5', width: 1160, w2: '1 420,5', d1: '672,5' });
  assert.deepEqual([custom.length, custom.bays[1].d, custom.bays[2].w], [3020.5, 672.5, 1420.5]);
  assert.equal(custom.bays[2].x - custom.bays[1].x - custom.bays[1].w, 100);
  near(custom.axis, custom.length+1300);
  const measured = read({axis:'4 160,25', wide:'1 570,5', back:635, shift:'-16,25', x0:'400,75', x1:'813,32'});
  assert.deepEqual([measured.axis, measured.wide, measured.back, measured.shift], [4160.25, 1570.5, 635, -16.25]);
  assert.deepEqual(Array.from(measured.bays, b => b.x), [400.75,813.32,1750]);
  const minOffsets = read({x0:10, x1:10, wide:1000, shift:-76, back:1200});
  const endOffsets = read({x0:2240, x1:1050, wide:2200, shift:76, back:300});
  assert.deepEqual(Array.from(minOffsets.bays, b => b.x), [10,10,1750]);
  const surveyed = read({reveal:123,diningWidth:'2 435,5',diningLength:4158,archLeft:'185,5',wide:1938,wall:128,
    livingWidth:5132,livingLength:4173,back:623,shift:58,gangWidth:2170,gangLength:1132,hallWidth:1291,hallLength:1831,
    bed1Width:2880,bed1Length:4190,bed2Width:2167,bed2Length:3075});
  assert.deepEqual([surveyed.diningWidth,surveyed.diningLength,surveyed.archLeft,surveyed.archZ,surveyed.axis,
    surveyed.wall,surveyed.livingWidth,surveyed.livingLength], [2435.5,4158,185.5,3535,4227.5,128,5132,4173]);
  for (const k of ['diningWidth','diningLength','livingWidth','livingLength','wall','reveal','axis','shift','border']) {
    assert.notEqual(floorKey(defaults),floorKey({...defaults,[k]:k==='border'?false:surveyed[k]}),k);
  }

  const signedArea = points => points.reduce((sum, [x,z], i) => {
    const [u,v] = points[(i + 1) % points.length];
    return sum + (x * v - z * u) / 2;
  }, 0);
  const areaOf = rects => rects.reduce((sum,[x,z,u,v]) => sum + (u-x)*(v-z), 0);
  const inside = (polygon, x, z) => polygon.every(([a,b], i) => {
    const [u,v] = polygon[(i + 1) % polygon.length];
    return (u - a) * (z - b) - (v - b) * (x - a) >= -1e-6;
  });
  function verifyField(m, border) {
    const { length: l, width: w, opening, jamb, bays, back, shift, wide } = m;
    const { areas, boards, borders, outer, axis, anchor } = pattern.layout({...m,border});
    const left=m.axis-wide/2, right=m.axis+wide/2;
    const s = border ? gap+W : gap;
    const z=m.diningLength-back, pass=z+m.wall, end=pass+m.livingLength;
    const rectangles = d => [[d, d, l-d, w-d],
      ...bays.map((b, i) => [b.x+d, i ? w-d : d-b.d, b.x+b.w-d, i ? w+b.d-d : d]),
      [l-d, jamb+d, l+m.reveal+d, jamb+opening-d], [l+m.reveal+d, -back+d, l+m.reveal+m.diningWidth-d, z-d],
      [left+d, z-d, right-d, pass+d], [l+m.reveal+d, pass+d, l+m.reveal+m.livingWidth-d, end-d],
      [l+m.reveal, pass+d, l+m.reveal+d, pass+Math.min(m.livingLength,m.gangLength-survey.guide.passageOffset)-gap]];
    const expected = rectangles(s);
    for (const [actual,want] of [[outer,rectangles(gap)], [areas,expected]]) {
      assert.equal(actual.length, want.length);
      want.forEach((r,i) => r.forEach((value,j) => near(actual[i][j], value)));
    }
    near(axis, m.axis);
    near(anchor, -back+gap+shift);
    near(axis, (areas[6][0]+areas[6][2])/2);
    if (m === base) near(axis + 600, 4850);
    const sample = (pieces, x, z) => {
      const hits = pieces.filter(p => inside(p.points, x, z));
      assert.equal(hits.length, 1, 'Gap or overlap at ' + [x,z]);
      return hits[0];
    };
    const parts = expected.map(([x,z,u,v], i) => {
      const pieces = boards([i]);
      let sum = 0;
      for (const { points, raw, type, col, row } of pieces) {
        const area = signedArea(points);
        assert.ok(area > 0 && points.every(([a,b]) => inside(raw, a, b)
          && a >= x-1e-6 && a <= u+1e-6 && b >= z-1e-6 && b <= v+1e-6), 'Bad clipped piece in area ' + i);
        // Follow the same V tips in the +z direction in all three rooms.
        const [tipX,tipZ] = raw[type==='A' ? 1 : 2];
        near(tipX, axis + col*period);
        near(tipZ, anchor + (row + (type==='A' ? 0 : 1))*pitch);
        assert.ok(raw[1][0]>raw[0][0] && raw[1][1]>raw[0][1]);
        sum += area;
      }
      near(sum, (u-x)*(v-z));
      for (const fx of [.003, .21, .64, .997]) for (const fz of [.001, .32, .83, .999]) {
        sample(pieces, x + (u-x)*fx, z + (v-z)*fz);
      }
      return pieces;
    });
    // The same plank and grain origin must cross both faces of both openings.
    for (const [a,b,x] of [[0,4,l-s], [4,5,l+m.reveal+s]]) {
      for (let z = jamb+s+.71; z < jamb+opening-s; z += 7.13) {
        assert.deepEqual(sample(parts[a], x, z).raw, sample(parts[b], x, z).raw);
      }
    }
    for (const [a,b,z] of [[5,6,m.archZ-s],[6,7,pass+s]]) {
      for (let x = left+s+.71; x < right-s; x += 7.13) {
        assert.deepEqual(sample(parts[a], x, z).raw, sample(parts[b], x, z).raw);
      }
    }
    if (!border) assert.ok(parts[4].some(p => [0,5].every(i => parts[i].some(q =>
      p.type === q.type && p.col === q.col && p.row === q.row))), 'No plank spans the kitchen opening');

    // One band of straight boards follows the recesses and both jambs.
    // It replaces the edge of the original field without adding floor area.
    const rim = borders();
    const rimArea = rim.reduce((sum,p) => sum + Math.abs(signedArea(p.points)), 0);
    near(rimArea + areaOf(areas), areaOf(outer));
    if (!border) return assert.equal(rim.length, 0);
    for (const {raw,points} of rim) {
      near(signedArea(raw), L*W);
      near(Math.hypot(raw[1][0]-raw[0][0],raw[1][1]-raw[0][1]), L);
      assert.ok(points.every(([x,z]) => inside(raw,x,z)), 'Frieze cut outside the plank');
    }
    // Cropped detail views must show the same full floor as the overview.
    for (const crop of [[l-140,jamb+gap,l+240,jamb+opening-gap], [left+gap,z-160,right-gap,pass+160]]) {
      const pieces = [...boards(undefined,crop), ...borders(undefined,crop)];
      near(pieces.reduce((sum,p) => sum + signedArea(p.points),0), areaOf([crop]));
    }
    const onRim = (x,z) => rim.some(p => inside(p.points, x, z));
    for (const [x,z] of [[s-.1, w/2], [l+m.reveal/2,jamb+s-.1], [left+s-.1,m.archZ+m.wall/2], [axis,end-s+.1],
      ...bays.map(({x,w:bw,d},i) => [x+bw/2, i ? w+d-s+.1 : s-d-.1])]) {
      assert.ok(onRim(x,z), 'Missing guide border at '+[x,z]);
    }
    assert.ok(!onRim(s+.1, w/2) && !onRim(l+m.reveal/2,jamb+opening/2) && !onRim(axis,z+m.wall/2));
  }
  const models = [defaults, base, narrow, wide, custom, measured, minOffsets, endOffsets, surveyed];
  for (const m of models) {
    assert.equal(m.error, '');
    verifyField(m, false);
    verifyField(m, true);
    const { length: l, width: w, opening, jamb, bays } = m;
    const { doorCenter } = pattern.layout(m);

    // Check real cabinet footprints in the overview and the cutaway. An
    // appliance or countertop reappearing over a recess would hide the floor.
    for (const phase of ['overview', 'layout']) {
      const boxes = [];
      const box = (x,y,z,dx,dy,dz) => {
        assert.ok(dx > 0 && dy > 0 && dz > 0);
        if (y >= 0) boxes.push([x-dx/2, z-dz/2, x+dx/2, z+dz/2, y]);
      };
      buildKitchenShell({ ...m, phase, doorCenter, doorWidth: opening, THREE, group: new THREE.Group(),
        box, tube() {}, wood: new THREE.MeshStandardMaterial() });
      const clear = [[l, jamb, l+m.reveal, jamb+opening], ...bays.map(({x,w:width,d}, i) =>
        [x, i ? w : -d, x+width, i ? w+d : 0])];
      for (const [a,b,c,d,y] of boxes) {
        // Allow only round-off from reconstructing the ends of a decimal span.
        const overlaps = ([x,z,u,v]) => Math.min(c,u)-Math.max(a,x)>1e-6 && Math.min(d,v)-Math.max(b,z)>1e-6;
        assert.ok(!clear.some(overlaps), 'Blocked recess or opening');
        if (!y || phase === 'layout') assert.ok(!overlaps([0,0,l,w]), 'Blocked kitchen aisle');
      }
      for (const [x,z] of [[-599,w/2], [1,-1], [bays[1].x-2,w+1], [bays[2].x-1,w+1], [l+m.reveal/2,jamb-1],
        [l+m.reveal/2,jamb+opening+1], ...bays.map((b,i) => [b.x+b.w/2, i ? w+b.d+1 : -b.d-1])]) {
        assert.ok(boxes.some(([a,b,c,d,y]) => !y && x > a && x < c && z > b && z < d), 'Missing fixed limit at ' + [x,z]);
      }
    }
  }
  ok('Guide V-tip axis, clear recesses and continuous fields through both openings with and without borders');

  // A single physical plank can cross several clipping regions. The cut
  // diagram must remove the artificial seams and preserve the decor side.
  for (const model of models) for (const border of [false,true]) {
    const m = {...model,border};
    const trial = kitchenTrial(m), {parts, start, layout, stripe} = trial;
    const unordered = kitchenParts(layout);
    const key = p => [p.type,p.col,p.row,...p.areas].join('/');
    assert.deepEqual(parts.map(key).sort(), unordered.map(key).sort());
    assert.equal(parts.some(p=>p.type==='F'), border);
    assert.ok(parts.every((p,i)=>!i || p.zone>=parts[i-1].zone));
    for (const [i,p] of parts.entries()) {
      assert.equal(p.id, p.type+(i+1));
      assert.ok(p.areas.some(k=>k<5) && p.areas.every(k=>k<=5));
      const {title,action,notes} = trialAdvice(trial,i,m);
      assert.ok(title && action && notes.length && !/NaN|undefined/.test([title,action,...notes].join(' ')),
        'Missing instruction or caution for '+p.id);
      const {length,width,origin,along,across,polygons,boundary,segments} = plankCutData(p);
      near(length,L); near(width,W);
      near(along[0]*across[1] - along[1]*across[0], 1);
      near(polygons.reduce((s,poly)=>s+signedArea(poly),0), p.areaMM2);
      near(boundary.reduce((s,[[x,y],[u,v]])=>s+(x*v-y*u)/2,0), p.areaMM2);
      near(plankWaste(p.shape).reduce((s,poly)=>s+signedArea(poly),0)+p.areaMM2, L*W);
      assert.equal(segments.length===0, Math.abs(L*W-p.areaMM2)<1e-4, 'False cut on '+p.id);
      assert.equal(p.whole, !segments.length);
      assert.equal(Boolean(p.angle), !p.whole);
      const [mx,mz]=p.shape.floorMark;
      assert.ok(p.shape.boundary.flat().includes(p.shape.mark));
      assert.ok(p.polygons.flat().some(([x,z])=>Math.hypot(x-mx,z-mz)<1e-5), 'Lost retained mark on '+p.id);
      for (const [j,poly] of polygons.entries()) for (const [k,[x,y]] of poly.entries()) {
        assert.ok(x>=0 && y>=0 && x<=L && y<=W);
        for (const d of [0,1]) near(origin[d]+along[d]*x+across[d]*y, p.polygons[j][k][d]);
      }
    }
    assert.ok(start.length<=3 && start.every((p,i)=>p===parts[i] && p.whole && p.areas.includes(0)));
    for (const p of start) near(p.raw[p.type==='A'?1:2][0], stripe);
    if (start.length) near(stripe, m.axis+period*start[0].col);
  }
  for (const model of models) for (const border of [true,false]) {
    const m={...model,border}, trial=diningTrial(m);
    const {parts,start,layout}=trial;
    const kitchen=kitchenTrial(m);
    const bridge=parts=>parts.filter(p=>p.areas.includes(4) && p.areas.includes(5));
    const signature=parts=>bridge(parts).map(p=>[p.type,p.col,p.row,p.areaMM2.toFixed(4)].join('/')).sort();
    assert.deepEqual(signature(parts),signature(kitchen.parts));
    assert.ok(bridge(parts).length && parts.some(p=>p.areas.includes(6) && p.areas.includes(7)));
    assert.equal(parts.some(p=>p.type==='F'),border);
    assert.equal(start.length,8);
    for (const [i,p] of start.entries()) {
      assert.ok(parts[i]===p && p.whole && p.areas.includes(5));
      assert.equal(p.type,i%2?'B':'A');
      const tip=p.raw[i%2?2:1];
      near(tip[0],layout.axis);
      near(tip[1],start[0].raw[1][1]+Math.ceil(i/2)*pitch);
    }
    for (const [i,p] of parts.entries()) {
      const {title,action,notes}=diningAdvice(trial,i,m);
      assert.ok(title && action && notes.length && !/NaN|undefined/.test([title,action,...notes].join(' ')));
      near(p.shape.polygons.reduce((sum,poly)=>sum+signedArea(poly),0),p.areaMM2);
      near(plankWaste(p.shape).reduce((sum,poly)=>sum+signedArea(poly),0)+p.areaMM2,L*W);
    }
  }
  const dining=diningTrial(defaults);
  near(smallestTrialPiece(defaults,0),2.399565977);
  near(smallestTrialPiece(defaults,57),27.618072578);
  const moved=diningTrial({...defaults,shift:57});
  near(moved.start[0].shape.floorMark[1]-dining.start[0].shape.floorMark[1],57);
  near(moved.start[0].raw[1][0],defaults.axis);
  near(dining.start[0].shape.floorMark[0],defaults.axis-L/Math.SQRT2);
  near(dining.start[0].shape.floorMark[1]+defaults.back,gap+4*pitch-L/Math.SQRT2);
  ok('Dining sample, arch alignment and identical planks in the kitchen opening');

  const {parts, start, stripe} = kitchenTrial(defaults);
  assert.equal(start.length,3);
  assert.deepEqual(Array.from(parts.slice(0,4),p=>p.id), ['A1','B2','A3','B4']);
  assert.equal(parts.length,122);
  assert.equal(parts.filter(p=>p.type==='F').length,29);
  near(stripe, 4250-3*period);
  near(start[0].raw[0][0], 1232.633943);
  near(start[0].raw[0][1], 198.262539);
  near(start[0].raw[1][1], 629.314832);
  for (const i of [0,1]) {
    near(start[0].raw[2][i], start[1].raw[3][i]);
    near(start[1].raw[2][i], start[2].raw[1][i]);
  }
  // B4 meets the sink-side frieze. Its 45° cut removes the lower left
  // corner in plank coordinates, and disappears if the frieze is off.
  const b4 = parts[3].shape.segments;
  assert.equal(b4.length,1);
  assert.equal(parts[3].angle,'45°');
  near(kitchenTrial(read({axis:'4290,5'})).start[0].shape.floorMark[0],start[0].shape.floorMark[0]+40.5);
  const [[x,y],[u,v]] = [...b4[0]].sort((a,b)=>a[0]-b[0]);
  near(x,0); near(W-y,43.2658); near(u,43.2658); near(v,W);
  assert.equal(kitchenTrial({...defaults,border:false}).parts[3].whole, true);
  assert.ok(parts.some(p=>p.delicate && p.areas.includes(2)));
  assert.equal(kitchenTrial(narrow).start.length,2);
  // Previous dimensions include a whole plank spanning three regions and
  // another split at the jamb. Dining-only fragments must stay outside.
  const legacy = kitchenParts(pattern.layout(base));
  assert.equal(legacy.length,121);
  const find = (type,col,row)=>legacy.find(p=>p.col===col && p.type===type && p.row===row);
  const bridge = find('B',-2,9);
  assert.deepEqual(Array.from(bridge.areas),[0,3,4]);
  assert.ok(bridge.whole && !plankCutData(bridge).segments.length);
  assert.deepEqual(Array.from(find('A',-1,10).areas),[4,5]);
  assert.deepEqual(Array.from(find('A',-1,11).areas),[4]);
  ok('Kitchen trial order, plank grouping, cut coordinates and frieze at measured openings');

  // One physical plank gets exactly one printable row, even when a room
  // selector on either side of an opening can take us to the same piece.
  function checkCsv(plan,m,marked) {
    plan.marked = new Set();
    plan.marked.add(marked.id);
    const csv = floorCsv(plan,m);
    assert.ok(csv.startsWith('\uFEFF'));
    const [header,...rows] = csv.slice(1).split('\r\n').map(row=>row.slice(1,-1).split('";"'));
    assert.equal(header.length,9);
    assert.equal(rows.length,plan.parts.length);
    assert.equal(rows.filter(row=>row[3]==='Ja').length,1);
    for (const [i,row] of rows.entries()) {
      const p=plan.parts[i];
      assert.equal(row.length,header.length);
      assert.equal(row[0],p.id);
      assert.ok(row[1] && !row.join('').match(/NaN|undefined/));
      assert.equal(row[1].split(' + ').length,p.refs?.length || 1);
      assert.equal(row[3],p===marked?'Ja':'Nei');
      assert.equal(row[4],(plan.shift??m.shift).toFixed(2).replace('.',','));
      assert.equal(row[5],m.border?'Ja':'Nei');
      assert.equal(row[7]==='Hel',p.whole);
      if (!p.whole) {
        assert.equal(row[7].split(' | ').length,p.shape.segments.length);
        const pages=templatePages(p,m,'Prøve');
        assert.ok(pages.length && pages.length<=3);
        for(const page of pages) {
          assert.ok(!/NaN|undefined/.test(page));
          assert.ok(page.includes('M35 247v4m0 -2h100') && page.includes(p.id));
        }
      }
    }
  }
  const checkAdvice = ({title,action,notes})=>{
    assert.ok(title && action && notes.length && !/NaN|undefined/.test([title,action,...notes].join(' ')));
  };
  for (const m of [{...defaults,shift:57}, surveyed, {...measured,border:false}]) {
    const plan=mainFloorPlan(m), layout=pattern.layout(m);
    const signature=p=>[p.type,p.row,p.col,...p.areas,p.areaMM2.toFixed(4)].join('/');
    assert.deepEqual(plan.parts.map(signature).sort(),roomParts(layout,'all').map(signature).sort());
    assert.equal(new Set(plan.parts.map(p=>p.id)).size,plan.parts.length);
    const shared=plan.parts.filter(p=>p.refs.some(r=>r.room==='kjokken') && p.refs.length>1);
    if (m.shift===57) assert.equal(shared.length,7);
    assert.ok(shared.length && plan.parts.some(p=>p.refs.some(r=>r.room==='stue') && p.refs.length>1));
    let refs=0;
    for (const p of plan.parts) {
      assert.equal(new Set(p.refs.map(r=>r.room)).size,p.refs.length);
      for (const {room,index} of p.refs) {
        const other=plan.trials[room].parts[index];
        assert.equal(other.refs,p.refs);
        assert.equal(other.id,p.id);
        assert.equal(signature(other),signature(p));
        refs++;
      }
    }
    assert.equal(refs,Object.values(plan.trials).reduce((n,t)=>n+t.parts.length,0));
    checkCsv(plan,m,shared[0]);
    const living=livingTrial(m);
    assert.deepEqual(living.parts.map(signature),plan.trials.stue.parts.map(signature));
    near(living.stripe,m.axis);
    for (const [i,p] of plan.trials.stue.parts.entries()) {
      assert.ok(p.areas.includes(7) || p.areas.includes(8));
      checkAdvice(livingAdvice(plan.trials.stue,i,m));
    }
    const score=scoreFloorShift(m,m.shift);
    near(score.short,Math.min(...plan.parts.map(p=>p.short)));
    assert.equal(score.smallCount,plan.parts.filter(p=>p.short<25).length);
    assert.equal(score.cuts,plan.parts.filter(p=>!p.whole).length);
    near(score.area,areaOf(layout.outer)/1e6);
    near(score.area+score.waste,plan.parts.length*L*W/1e6);
    assert.ok(Number.isFinite(score.balance) && score.balance>=0);
  }
  ok('Shared IDs, room references, one CSV row per piece, living room and offcut totals');

  for (const m of [defaults,{...surveyed,border:false},read({gangWidth:1390,hallWidth:1390})]) {
    const area=(width,length)=>(width-2*gap)*(length-2*gap);
    for (const [room,prefix,expected] of [
      ['gang','G-',area(m.gangWidth,m.gangLength)+(m.hallWidth-2*gap)*m.hallLength+gap*(m.gangLength-survey.guide.passageOffset-2*gap)],
      ['soverom1','S1-',area(m.bed1Width,m.bed1Length)],
      ['soverom2','S2-',area(m.bed2Width,m.bed2Length)]
    ]) {
      const t=extraTrial(m,room);
      near(t.parts.reduce((n,p)=>n+p.areaMM2,0),expected);
      assert.equal(t.parts.some(p=>p.type==='F'),m.border);
      assert.equal(new Set(t.parts.map(p=>p.id)).size,t.parts.length);
      if (room==='gang' && m.hallWidth<m.gangWidth) assert.ok(t.parts.some(p=>p.areas.length===2));
      for (const [i,p] of t.parts.entries()) {
        assert.equal(p.id,prefix+p.type+(i+1));
        assert.equal(p.zone,p.type==='F'?2:p.whole?0:1);
        checkAdvice(extraAdvice(t,i,m));
      }
      for (const mode of ['axis','finished']) checkAdvice(extraAdvice({...t,mode},0,m));
      checkCsv(t,m,t.parts[0]);
    }
  }
  ok('Independent bedroom and L-shaped hall trials, joined cuts, friezes and exports');

  // The five neighbouring placements are longitudinal offsets only.
  // At +57 the nominal cut is wider but -2 mm leaves a tiny sliver.
  let done=-1;
  const best=await seekFloorShift(defaults,(i,n)=>{assert.equal(i,++done);assert.equal(n,153);});
  assert.equal(done,153);
  assert.equal(best.shift,58);
  near(best.short,26.910965797);
  near(best.nearby,Math.min(...[-2,-1,0,1,2].map(delta=>smallestTrialPiece(defaults,best.shift+delta))));
  assert.ok(best.nearby>25 && smallestTrialPiece(defaults,55)<1);
  assert.ok(scoreFloorShift(read({jamb:90}),57).short<5);
  let progress=0;
  assert.equal(await seekFloorShift(surveyed,i=>{progress=i;},()=>progress>=3),null);
  assert.equal(progress,3);
  ok('153 positions, placement tolerance and cancellation');

  // Exercise each animation and stop with the same transforms as in the
  // browser. Do not create a WebGL renderer or require access to the DOM.
  const viewsWithBorder = [1,4,5,8,10,12];
  function exerciseStep(n, border, sample=false, trial=null, model=defaults) {
    const windowBoxes=[], doorDims=[];
    const group = new THREE.Group(), animations = [], arrows = [];
    const lesson=model.lesson==null ? null : startExercise[model.lesson];
    let framed=false;
    const mesh = (geometry, material, parent=group) => {
      const obj = new THREE.Mesh(geometry, material.isMaterial ? material : new THREE.MeshStandardMaterial({color:material}));
      parent.add(obj);
      return obj;
    };
    const dimension = (a,b,text) => {
      if (trial?.extra==='soverom2' && a[2]===0 && b[2]===0 && a[1]===75) doorDims.push([a[0],b[0]]);
      return {a:new THREE.Vector3(...a), b:new THREE.Vector3(...b), el:{textContent:text}};
    };
    const wood = new THREE.MeshStandardMaterial();
    buildFloorStep(n, {...model, border, sample, trial}, {THREE, group, mesh, wood, plank:wood, texture:new THREE.Texture(),
      animate:fn=>animations.push(fn), width:390,
      frame(center,width,height,...angles) {
        assert.ok(width>0 && height>0 && [...center,width,height,...angles].every(Number.isFinite));
        framed=true;
      },
      approach:(...values)=>assert.ok(values.every(Number.isFinite)),
      label:(text,point)=>({a:new THREE.Vector3(...point),el:{textContent:text}}), dimension,
      arrow:(a,b)=>{ const item=dimension(a,b); arrows.push(item); return item; },
      box:(x,y,z,w,h,d,mat,parent)=>{
        if (n===8 && ((w===3250 && h===22) || (w===2950 && d===80))) windowBoxes.push(x);
        return mesh(new THREE.BoxGeometry(w,h,d),mat,parent);
      },
      tube:()=>new THREE.Object3D()});
    if (n===8 && !sample) {
      const [lo,,hi]=pattern.layout(model).outer[7];
      const center=Math.max(lo-gap+1625,hi+gap-1705);
      assert.deepEqual(windowBoxes, hi-lo+2*gap>=3250 ? [center,center] : []);
    }
    assert.ok(framed);
    if (trial?.extra==='soverom2' && trial.mode==='axis') {
      assert.deepEqual(doorDims, trial.width===2280 ? [[0,700],[700,1580],[1580,2280]] : []);
    }
    if (trial?.mode!=='finished') assert.ok(animations.length, 'Missing animation at step '+n);
    for (const t of [0,.5,...(lesson?.pauses || kitchenPauses[n] || []).map(([,value])=>value),1]) {
      assert.ok(t>=0 && t<=1);
      animations.forEach(fn=>fn(t));
      group.updateMatrixWorld();
      group.traverseVisible(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite), 'Invalid transform at step '+n));
    }
    if (lesson) {
      checkAdvice(lesson);
      const faces=[];
      group.traverseVisible(o=>{
        if (!o.isMesh || !o.geometry.index || !o.material.map) return;
        const pos=o.geometry.attributes.position;
        faces.push(Array.from({length:pos.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld)));
      });
      const points=faces.flat();
      assert.ok(points.length && points.every(p=>Math.abs(p.y-6)<.001),'Unseated board in lesson '+model.lesson);
      if (model.lesson===10) {
        // The face of the mock starting wall is z = −44 mm.
        assert.ok(Math.abs(Math.min(...points.map(p=>p.z))+44-gap)<.001,'8 mm starter gap');
      } else {
        assert.equal(faces.length,[2,1,2,3,6,8,12,16,16,16][model.lesson]);
        for (const face of faces) near(Math.abs(signedArea(face.map(p=>[p.x,p.z])))/(L*W),1);
      }
      return;
    }
    if (trial?.mode==='finished' || trial?.extra && trial.mode==='axis') {
      // Finished floors and the small-room overview use a batched surface.
      let area=0;
      group.traverseVisible(o=>{
        if (!o.isMesh || !o.geometry.index || !o.material.map || !o.material.vertexColors) return;
        const {position,uv,color}=o.geometry.attributes;
        assert.ok(uv.array.every(Number.isFinite) && color.array.every(Number.isFinite));
        const idx=o.geometry.index.array;
        const points=Array.from({length:position.count},(_,i)=>[position.getX(i),position.getZ(i)]);
        for (let i=0;i<idx.length;i+=3) area-=signedArea([points[idx[i]],points[idx[i+1]],points[idx[i+2]]]);
      });
      assert.ok(Math.abs(area-areaOf(trial.layout.outer))<50,'Preview area for '+(trial.extra || 'connected rooms'));
      if (trial.mode==='axis') assert.ok(arrows.some(({a,b})=>a.x===trial.stripe && b.x===a.x && b.z>a.z));
      return;
    }
    if (trial) {
      // At the end of the animation the highlighted piece must have its
      // actual footprint, even for a partial board or a mitred border.
      const active = trial.parts[trial.index];
      const target = trial.mode==='bench' ? active.shape.polygons : active.polygons;
      const faces = [];
      group.traverseVisible(o=>{
        if (!o.isMesh || !o.geometry.index) return;
        const p = o.geometry.attributes.position;
        faces.push(Array.from({length:p.count}, (_,i)=>new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld)));
      });
      for (const poly of target) assert.ok(faces.some(face=>face.length===poly.length &&
        poly.every(([x,z],i)=>Math.hypot(x-face[i].x,z-face[i].z)<.001)), trial.mode+' '+active.id+' missing');
      if (trial.mode==='axis') for (const x of [trial.stripe, model.axis]) {
        assert.ok(arrows.some(({a,b})=>a.x===x && b.x===x && b.z>a.z), 'Missing parallel axis at '+x);
      }
      return;
    }
    if (sample) {
      let count = 0;
      group.traverseVisible(o => { if (o.isMesh && o.geometry.index && o.geometry.attributes.position.count === 4) count++; });
      assert.equal(count, 8, 'Four A/B pairs in the step 8 detail');
      return;
    }
    if (!viewsWithBorder.includes(n)) return;
    // Measure the rendered triangles too. An empty batch or missing render
    // call can hide a valid border even when the clipping math is correct.
    const area = {pattern:0, border:0};
    group.traverseVisible(obj => {
      const layer = obj.userData.floor;
      if (!layer) return;
      const {position, uv, color} = obj.geometry.attributes;
      const idx = obj.geometry.index.array;
      assert.ok(uv.array.every(Number.isFinite) && color.array.every(Number.isFinite));
      const points = Array.from({length:position.count},(_,i) => {
        near(position.getY(i), 6);
        return [position.getX(i), position.getZ(i)];
      });
      for (let i=0; i<idx.length; i+=3) {
        const face = signedArea([points[idx[i]], points[idx[i+1]], points[idx[i+2]]]);
        assert.ok(face <= 0, 'Back-facing ' + layer + ' triangle at step ' + n);
        area[layer] -= face;
      }
    });
    assert.ok(area.pattern > 0, 'Missing herringbone in step '+n);
    assert.equal(area.border > 0, border, 'Border toggle in step '+n);
    if (n===8) {
      const {outer,areas} = pattern.layout({...model,border});
      assert.ok(arrows.some(({a,b}) => a.x===model.axis && b.x===model.axis && a.z<model.archZ && b.z>model.archZ+model.wall),
        'Direction arrow must go from dining to living through the opening centre');
      // Positions are float32. Allow 0.00005 m² across the entire floor.
      assert.ok(Math.abs(area.pattern - areaOf(areas)) < 50);
      assert.ok(Math.abs(area.pattern + area.border - areaOf(outer)) < 50);
    }
  }
  for (const step of kitchenSteps.keys()) exerciseStep(step+1, true);
  for (const step of viewsWithBorder) exerciseStep(step, false);
  exerciseStep(8, true, true);
  exerciseStep(8, true, false, null, measured);
  const trial = kitchenTrial(defaults);
  for (const [mode,index] of [['room',0],['close',2],['bench',3],['close',parts.findIndex(p=>p.areas.includes(4))],
    ['room',parts.length-1],['bench',parts.findIndex(p=>p.type==='F' && !p.whole)]]) {
    exerciseStep(10, true, false, {...trial, mode, index});
  }
  exerciseStep(10, true, false, {...kitchenTrial(measured), mode:'axis', index:0}, measured);
  for (const [mode,index] of [['axis',0],['room',0],['room',7],['close',1],
    ['bench',dining.parts.findIndex(p=>!p.whole)],['room',dining.parts.findIndex(p=>p.areas.includes(6))],
    ['room',dining.parts.findIndex(p=>p.areas.includes(4))]]) {
    exerciseStep(10,true,false,{...dining,mode,index});
  }
  ok('Dining trial, all 12 kitchen animations, pause positions and border comparison');
  assert.equal(startExercise.length,11);
  for (const lesson of startExercise.keys()) exerciseStep(10,false,false,null,{...defaults,lesson});
  for (const model of [surveyed,{...defaults,border:false}]) {
    const {trials}=mainFloorPlan(model);
    for (const t of [trials.stue, ...['gang','soverom1','soverom2'].map(room=>extraTrial(model,room))]) {
      for (const [mode,index] of [['axis',0],['room',0],['close',t.parts.length-1],
        ['bench',t.parts.findIndex(p=>!p.whole)],['finished',0]]) {
        exerciseStep(10,model.border,false,{...t,mode,index},model);
      }
    }
  }
  ok('11 practice lessons, starter gap, living room, bedrooms, hallway and complete 3D previews');

  // Observe the starter demonstration itself, including its hinge animations.
  const order = [], animations = [], group = new THREE.Group();
  pattern.board = (...args) => { order.push(args); return board(...args); };
  buildFloorStep(7, base, { THREE, group, texture: new THREE.Texture(), animate: fn => animations.push(fn), frame() {}, arrow() {}, label: () => ({}),
    box() {}, tube: () => ({}), mesh: (geo, mat, parent) => {
      const result = new THREE.Mesh(geo); parent.add(result); return result;
    } });
  assert.deepEqual(order, [['A',0,0], ['B',0,0], ['A',0,1]]);
  for (const [t, n] of [[.2, 1], [.5, 2], [1, 3]]) {
    animations.forEach(fn => fn(t));
    let count = 0;
    group.traverseVisible(obj => { if (obj.isMesh && obj.geometry.index) count++; });
    assert.equal(count, n, 'Visible starter boards at ' + t);
  }
  group.updateMatrixWorld();
  const surfaces = [];
  group.traverse(obj => {
    if (!obj.isMesh || !obj.geometry.index) return;
    const pos = obj.geometry.attributes.position;
    surfaces.push(Array.from({ length: pos.count }, (_, i) =>
      new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld)));
  });
  assert.equal(surfaces.length, 3);
  const [a,b,c] = surfaces;
  for (const points of surfaces) {
    for (const point of points) assert.ok(Math.abs(point.y - 6) < .001);
    const dims = [points[0].distanceTo(points[1]), points[1].distanceTo(points[2])].sort((x,y) => x-y);
    assert.ok(Math.abs(dims[0]-W) < .001 && Math.abs(dims[1]-L) < .001);
  }
  assert.ok(a[2].distanceTo(b[3]) < .001 && b[2].distanceTo(c[1]) < .001);
  near(a[1].x, a[1].z);
  ok('Palermo dimensions and first A1, B2 and A3 animation joints');
}

// 5. Public dist/ completeness check
const requiredDist = [
  'index.html',
  'kostnader.html',
  'byggeguide.html',
  'gulvguide.html',
  'innkjop.html',
  'guides/images/eik-frise.jpg',
  'guides/vendor/three-r160.module.min.js',
  'guides/vendor/three-LICENSE.txt',
  'src/costs.css',
  'src/costs.js',
  'src/budget-scenario.js',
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
  'lightmaps/daylight.webp',
  'models/sectional.glb',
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
  if (!fs.readFileSync(full).equals(fs.readFileSync(path.join(dir, rel)))) {
    fail('Stale dist file: ' + rel);
  }
}
if (fs.readFileSync(path.join(distDir, 'index.html'), 'utf8') !== indexHtml) {
  fail('dist/index.html is stale; run build.js and dist.js before checking');
}
if (fs.readFileSync(path.join(distDir, 'gulvguide.html'), 'utf8') !== flooring) fail('dist/gulvguide.html is stale');
// Compare the grouped lines to the independent register and card totals.
{
  const assert = require('node:assert/strict');
  const src = name => fs.readFileSync(path.join(dir, 'src', name), 'utf8');
  const receipt = JSON.parse(src('innkjop.json'));
  const items = Object.values(receipt.groups).flat();
  assert.equal(receipt.currency, 'SEK');
  assert.equal(receipt.date, '2026-12-18');
  assert.equal(items.length, 32);
  for (const { name, qty, unitOre, discountOre = 0, links } of items) {
    assert.ok([qty, unitOre, discountOre].every(Number.isSafeInteger) && qty > 0 && unitOre > 0 &&
      discountOre >= 0 && discountOre <= qty * unitOre, name);
    assert.ok(Object.keys(links).length && Object.values(links).every(slug => /^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(slug)), name);
  }
  assert.equal(items.reduce((total, row) => total + row.qty * row.unitOre, 0), 1402420);
  assert.equal(items.reduce((total, row) => total + (row.discountOre || 0), 0), 31870);
  assert.equal(receipt.paidOre, 1370550);
  assert.equal(receipt.vatOre, 274110);
  const page = require('./src/innkjop.js')(src);
  const lines = [...page.matchAll(/<tr data-ore="(\d+)"/g)];
  assert.equal(lines.length, items.length);
  assert.equal(lines.reduce((sum, match) => sum + Number(match[1]), 0), receipt.paidOre);
  for (const script of page.matchAll(/<script>([\s\S]*?)<\/script>/g)) new (require('node:vm').Script)(script[1]);
  for (const root of [dir, distDir]) {
    if (fs.readFileSync(path.join(root, 'innkjop.html'), 'utf8') !== page) fail('Stale purchases page in ' + root);
  }
  for (const name of ['index.html', 'kostnader.html', 'byggeguide.html', 'gulvguide.html']) {
    if (!fs.readFileSync(path.join(distDir, name), 'utf8').includes('href="./innkjop.html"')) fail('Missing purchase link in ' + name);
  }
  ok('BAUHAUS receipt, discounts, product links and purchases navigation');
}
ok(`dist/ verified (${requiredDist.length} public assets present)`);
// Explicit module format also works on Node versions that treat .js as CommonJS.
const three = fs.readFileSync(path.join(distDir, 'guides/vendor/three-r160.module.min.js'));
import('data:text/javascript;base64,' + three.toString('base64')).then(async THREE => {
  verifyEditorControls(THREE);
  require('./check-navigation.js')(THREE);
  await require('./check-share.js')();
  await verifyKitchen(THREE);
  await require('./check-floor-survey.js')(THREE);
  ok('Optimized shifts in all trial areas, arch placement, open entry and balcony door');
  console.log('ALL CHECKS PASSED.');
}).catch(error => fail((error.stack || error.message).replace(/data:text\/javascript;base64,[\w+/=]+/g, 'three-r160.module.min.js')));
