// ---------- 08-tools.js: Before/After split compare, room camera views, live room budget link, shareable URLs & theme sync ----------

// ---------- 1. Shared theme & ceiling-height calibration sync (with kostnader.html) ----------
const THEME_KEY = 'msv11c.theme', CALIB_KEY = 'msv11c.calibration', BUDGET_STATE_KEY = 'msv11c.budgetState';
function applyPlannerTheme() {
  const saved = LS.get(THEME_KEY);
  if (saved === 'dark' || saved === 'light') document.documentElement.setAttribute('data-theme', saved);
  else document.documentElement.setAttribute('data-theme', 'light');
}
function togglePlannerTheme() {
  const cur = document.documentElement.getAttribute('data-theme');
  const dark = cur === 'dark' || (!cur && matchMedia('(prefers-color-scheme: dark)').matches);
  LS.set(THEME_KEY, dark ? 'light' : 'dark');
  applyPlannerTheme();
}
$('#themeBtn')?.addEventListener('click', togglePlannerTheme);

function readCalibration() {
  try {
    const raw = JSON.parse(LS.get(CALIB_KEY) || 'null');
    if (raw && Number.isFinite(raw.ceilH) && raw.ceilH >= 2.0 && raw.ceilH <= 3.4) return raw;
  } catch { }
  return null;
}
function syncCalibCeilH(h) {
  const v = Math.round(clamp(Number(h) || 2.4, 2.0, 3.4) * 100) / 100;
  LS.set(CALIB_KEY, JSON.stringify({ ceilH: v }));
}
// apply shared calibrated ceiling height if previously set in kostnader.html
{
  const cal = readCalibration();
  if (cal && Math.abs(cal.ceilH - state.settings.ceilH) > 0.005) {
    state.settings.ceilH = cal.ceilH;
    lastSnap = JSON.stringify(state);
  }
}

// ---------- 2. Live budget link in Room Inspector + Artifact-safe Kostnader modal ----------
const ROOM_PERIMS_3D = { r_living: 18.64, r_dining: 13.04, r_kitchen: 11.54, r_bed1: 13.80, r_bed2: 10.50, r_entry: 10.62, r_bath: 7.72 };
let BUDGET_DATA = window.__EMBEDDED_BUDGET || null;
const nokFmt = new Intl.NumberFormat('nb-NO', { maximumFractionDigits: 0 });
const fmtKr = v => nokFmt.format(Math.round(v / 100) * 100);
const fmtKrRange = (a, b) => Math.abs(a - b) < 1 ? `${fmtKr(a)} kr` : `${fmtKr(a)}–${fmtKr(b)} kr`;

function readBudgetPrefs() {
  try { return JSON.parse(LS.get(BUDGET_STATE_KEY) || 'null'); } catch { return null; }
}
function roomBudgetEstimate(roomId) {
  const d = BUDGET_DATA; if (!d) return null;
  const prefs = readBudgetPrefs(), cal = readCalibration();
  const ceilH = cal?.ceilH ?? state?.settings?.ceilH ?? d.assumptions?.ceilingHeight ?? 2.4;
  const deltaH = ceilH - (d.assumptions?.ceilingHeight ?? 2.4);
  if (roomId === 'r_bath' && d.bathroom) {
    const mode = prefs?.bathMode || 'tileOnTile';
    const base = d.bathroom.scenarios[0].total;
    const slats = (prefs?.includeCeilingPanels !== false && d.ceilingPanels) ? d.ceilingPanels.rooms.find(r => r.id === 'bathroom')?.cost : null;
    if (mode === 'none') return { min: slats ? slats.min : 0, max: slats ? slats.max : 0, sub: slats ? 'Kun spiletak (eksisterende fliser beholdes)' : 'Eksisterende bad fra 2019 beholdes (TG3-merknad)' };
    if (mode === 'fullRehab') {
      const f = prefs?.bathFullRehab || { min: 260000, max: 380000 };
      return { min: f.min + (slats ? slats.min : 0), max: f.max + (slats ? slats.max : 0), sub: 'Full rehabilitering av bad (TG3-utbedring)' + (slats ? ' + spiletak' : '') };
    }
    const extraMin = prefs?.bathDocExtra?.min || 0, extraMax = prefs?.bathDocExtra?.max || 0;
    return { min: base.min + extraMin + (slats ? slats.min : 0), max: base.max + extraMax + (slats ? slats.max : 0), sub: 'Flis på flis' + (slats ? ' + Deco HDPS spiletak' : '') };
  }
  const r = d.rooms?.find(x => x.id === roomId); if (!r) return null;
  const a = d.assumptions, diy = prefs?.diy || {};
  const wallArea = Math.max(0.5, r.wallArea + (ROOM_PERIMS_3D[roomId] || 0) * deltaH);
  const fMin = r.floor.materials + (diy.floor ? 0 : r.floorArea * a.floorInstallation.min);
  const fMax = r.floor.materials + (diy.floor ? 0 : r.floorArea * a.floorInstallation.max);
  const wMat = wallArea * a.wallMaterialPerM2;
  const wMin = wMat + (diy.wallsInstall ? 0 : wallArea * a.wallInstallation.min) + (diy.wallsFill ? 0 : wallArea * a.wallFilling.min);
  const wMax = wMat + (diy.wallsInstall ? 0 : wallArea * a.wallInstallation.max) + (diy.wallsFill ? 0 : wallArea * a.wallFilling.max);
  const cMin = diy.ceiling ? 0 : r.floorArea * a.ceilingFilling.min;
  const cMax = diy.ceiling ? 0 : r.floorArea * a.ceilingFilling.max;
  let min = fMin + wMin + cMin, max = fMax + wMax + cMax;
  const parts = ['Gulv, vegger og tak'];
  if (roomId === 'r_kitchen' && prefs?.includeKitchen !== false && d.kitchen) {
    const k = d.kitchen.total, demo = d.kitchen.items.find(x => x.id === 'demolition');
    min += k.min - (diy.kitchenDemo && demo ? demo.labourMin : 0);
    max += k.max - (diy.kitchenDemo && demo ? demo.labourMax : 0);
    parts.push('+ IKEA METOD-kjøkken');
  }
  if (roomId === 'r_entry' && prefs?.includeCeilingPanels !== false && d.ceilingPanels) {
    const h = d.ceilingPanels.rooms.find(x => x.id === 'hallway')?.cost;
    const cr = d.ceilingPanels.replacementCredit;
    if (h) {
      min += h.min - (diy.ceiling ? 0 : cr.min);
      max += h.max - (diy.ceiling ? 0 : cr.max);
      parts.push('+ spiletak i gang');
    }
  }
  return { min, max, sub: parts.join(' ') + (Math.abs(deltaH) > 0.005 ? ` · H=${ceilH.toFixed(2)} m` : '') };
}
function isArtifactMode() {
  return Boolean(window.claude?.use) || !['http:', 'https:'].includes(location.protocol);
}
function roomCostHtml(r) {
  const est = roomBudgetEstimate(r.id); if (!est) return '';
  const href = `./kostnader.html#${encodeURIComponent(r.id)}`;
  const spec = r.floor === 'palermo' ? ' · Gerflor i budsjettet' : '';
  return `<div class="sec room-budget"><h4>Oppussingsbudsjett</h4><div class="cost-card"><div class="cost-card-row"><b>${fmtKrRange(est.min, est.max)}</b><a id="rm-cost-link" href="${href}">Se budsjett ↗</a></div><small>${esc(est.sub)} · inkl. mva., uten reserve${spec}</small></div></div>`;
}
function openCostsModal(focusRoomId) {
  const d = BUDGET_DATA;
  if (!d) { toast('Du finner budsjettet i nettversjonen på kostnader.html'); return; }
  const rows = d.rooms.map(r => {
    const e = roomBudgetEstimate(r.id);
    return `<tr${r.id === focusRoomId ? ' style="background:var(--accent-soft)"' : ''}><td>${esc(r.name)}</td><td class="n">${fmtA(r.floorArea)}</td><td class="n">${fmtKrRange(e.min, e.max)}</td></tr>`;
  }).join('');
  const bath = roomBudgetEstimate('r_bath');
  const tot = d.ceilingPanels?.projectTotals?.[1] || d.kitchen?.projectTotal || d.totals.total;
  const body = `<p>Alle anslag er i kroner inkludert mva. før 15 % reserve. På <code>kostnader.html</code> kan du tilpasse budsjettet, lage en forespørsel og laste ned Excel-filen.</p>
    <div class="tiles">
      <div class="tile"><span>Overflater i seks tørre rom</span><b>${fmtKrRange(d.totals.total.min, d.totals.total.max)}</b><small>${fmtA(d.rooms.reduce((sum, r) => sum + r.floorArea, 0))} gulv · ${fmtA(d.rooms.reduce((sum, r) => sum + r.wallArea, 0))} vegger</small></div>
      <div class="tile"><span>Nytt IKEA-kjøkken</span><b>${fmtKrRange(d.kitchen.total.min, d.kitchen.total.max)}</b><small>METOD, spesialfronter og hvitevarer</small></div>
      <div class="tile"><span>Hele boligen med bad og spiletak</span><b>${fmtKrRange(tot.min, tot.max)}</b><small>Grunnlag fra Excel (${d.asOf})</small></div>
    </div>
    <div class="tablewrap"><table class="data"><thead><tr><th>Rom</th><th class="n">Gulv</th><th class="n">Anslag</th></tr></thead><tbody>${rows}<tr${focusRoomId === 'r_bath' ? ' style="background:var(--accent-soft)"' : ''}><td>Bad</td><td class="n">${fmtA(d.bathroom.floorArea)}</td><td class="n">${fmtKrRange(bath.min, bath.max)}</td></tr></tbody></table></div>`;
  openModal('Oppussingskostnader', `Budsjettoversikt · Oppdatert ${d.asOf}`, body);
}
function handleCostsNav(e, roomId) {
  if (isArtifactMode()) { e.preventDefault(); openCostsModal(roomId); }
}
$('#costsLink')?.addEventListener('click', e => handleCostsNav(e, null));

if (!BUDGET_DATA && ['http:', 'https:'].includes(location.protocol)) {
  fetch('./budget/costs.json').then(r => r.ok ? r.json() : null).then(d => {
    if (!d) return;
    BUDGET_DATA = d;
    if (view.sel?.kind === 'room') renderInspector();
  }).catch(() => { });
}

// ---------- 3. Real-time 3D Split-Screen Before/After Compare ----------
const COMPARE = { on: false, mode: 'split', split: 0.5, baseKey: 'listing', baseLabel: 'Fra annonsen', scene: null, sun: null, hemi: null, amb: null };
function compareBaseOptions() {
  const opts = [
    { key: 'listing', label: 'Fra annonsen', get: () => defaultState() },
    { key: PALERMO_ID, label: PALERMO_NAME, get: () => palermoState() },
    { key: 'budsjett', label: 'Planlagt oppussing (budsjett)', get: () => budgetState() },
    { key: 'oppussing', label: 'Oppussing', get: () => rehabState() },
    { key: 'renovated', label: 'Ferdig oppusset', get: () => renovatedState() },
  ];
  for (const d of store.designs) {
    if (d.id === store.active || opts.some(o => o.key === d.id || o.label === d.name)) continue;
    opts.push({ key: 'saved:' + d.id, label: d.name, get: () => normalize(JSON.parse(LS.get(PFX + 'd.' + d.id) || 'null')) || defaultState() });
  }
  return opts;
}
function compareDispose() {
  if (!COMPARE.scene) return;
  COMPARE.scene.traverse(o => { if (o.geometry && !o.userData?.sharedGeo) o.geometry.dispose(); });
  COMPARE.scene = null; COMPARE.sun = null; COMPARE.hemi = null; COMPARE.amb = null;
}
function compareSyncLights() {
  if (!COMPARE.scene || !COMPARE.sun) return;
  COMPARE.scene.environment = scene.environment;
  COMPARE.scene.background = scene.background;
  COMPARE.scene.fog = scene.fog;
  COMPARE.sun.position.copy(sun.position);
  COMPARE.sun.target.position.copy(sun.target.position);
  COMPARE.sun.intensity = sun.intensity;
  COMPARE.sun.color.copy(sun.color);
  COMPARE.sun.castShadow = sun.castShadow;
  COMPARE.hemi.intensity = hemi.intensity;
  COMPARE.hemi.color.copy(hemi.color);
  COMPARE.amb.intensity = amb.intensity;
}
function compareBuild(baseKey) {
  compareDispose();
  const opts = compareBaseOptions(), picked = opts.find(o => o.key === baseKey) || opts[0];
  COMPARE.baseKey = picked.key; COMPARE.baseLabel = picked.label;
  const cs = new THREE.Scene();
  cs.environment = scene.environment; cs.background = scene.background; cs.fog = scene.fog;
  const ch = hemi.clone(), ca = amb.clone(), csun = sun.clone();
  csun.target = new THREE.Object3D(); csun.target.position.copy(sun.target.position);
  cs.add(ch, ca, csun, csun.target);
  if (ENV.visible) {
    const outdoors = ENV.clone();
    outdoors.traverse(o => { o.userData.sharedGeo = true; });
    const sky = SKY_DOME.clone();
    sky.userData.sharedGeo = true;
    cs.add(outdoors, sky);
  }

  // Build baseline meshes using existing builders, then restore active design untouched
  const savedState = state, savedSel = view.sel, savedLamps = LAMPS_ON.v;
  const baseState = picked.get();
  baseState.settings.shadows = state.settings.shadows;
  baseState.settings.hour = state.settings.hour;
  baseState.settings.season = state.settings.season;
  baseState.settings.context = state.settings.context;
  state = baseState; LAMPS_ON.v = !!state.settings.lamps;
  syncRooms(); refreshFaces();
  buildWalls(); buildFloors(); buildBalcony(); buildRoof(); buildContext(); buildItems(); buildLamps();
  const moveKeys = ['walls', 'openings', 'trim', 'floors', 'ceil', 'struct', 'roof', 'context', 'items', 'lamps'];
  for (const k of moveKeys) {
    if (!groups[k].children.length) continue;
    const wrap = new THREE.Group();
    wrap.name = 'compare-' + k;
    wrap.add(...[...groups[k].children]);
    cs.add(wrap);
  }
  COMPARE.scene = cs; COMPARE.sun = csun; COMPARE.hemi = ch; COMPARE.amb = ca;

  state = savedState; LAMPS_ON.v = savedLamps; view.sel = savedSel;
  syncRooms(); rebuild({ all: true }); updateSun();
  compareSyncLights();
}
function compareRender(cam) {
  if (!COMPARE.on || !COMPARE.scene) return false;
  const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
  compareSyncLights();
  renderer.setViewport(0, 0, w, h);
  if (COMPARE.mode === 'peek') {
    renderer.setScissorTest(false);
    renderer.render(COMPARE.scene, cam);
    return true;
  }
  const sx = Math.round(clamp(COMPARE.split, 0.05, 0.95) * w);
  renderer.setScissorTest(true);
  renderer.setScissor(0, 0, sx, h);
  renderer.render(COMPARE.scene, cam);
  renderer.setScissor(sx, 0, Math.max(1, w - sx), h);
  renderer.render(scene, cam);
  renderer.setScissorTest(false);
  return true;
}
function compareUpdateUI() {
  const on = COMPARE.on, split = COMPARE.mode === 'split';
  document.body.classList.toggle('comparing', on);
  $('#compareBtn')?.classList.toggle('on', on);
  $('#compareBtn')?.setAttribute('aria-pressed', String(on));
  const div = $('#compareDivider'), lt = $('#cmpLeftTag'), rt = $('#cmpRightTag'), bar = $('#compareBar');
  div.hidden = !on || !split;
  lt.hidden = !on;
  rt.hidden = !on || !split;
  bar.hidden = !on;
  if (!on) return;
  div.style.left = (COMPARE.split * 100).toFixed(2) + '%';
  lt.textContent = split ? `Før · ${COMPARE.baseLabel}` : `Før · ${COMPARE.baseLabel} (B for å bytte)`;
  rt.textContent = `Nå · ${activeDesign()?.name || 'Aktivt forslag'}`;
  const opts = compareBaseOptions();
  bar.innerHTML = `<span style="font-size:12px;color:var(--muted)">Sammenlign med</span>
    <select id="cmpBaseSel" aria-label="Sammenligningsforslag">${opts.map(o => `<option value="${esc(o.key)}"${o.key === COMPARE.baseKey ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</select>
    <button class="btn${split ? ' on' : ''}" id="cmpModeBtn">${split ? 'Delt visning' : 'Helskjerm'}</button>
    <button class="btn" id="cmpCloseBtn">Ferdig</button>`;
  $('#cmpBaseSel', bar).onchange = e => { compareBuild(e.target.value); compareUpdateUI(); markDirty(); };
  $('#cmpModeBtn', bar).onclick = () => { COMPARE.mode = COMPARE.mode === 'split' ? 'peek' : 'split'; compareUpdateUI(); markDirty(); };
  $('#cmpCloseBtn', bar).onclick = compareClose;
}
function compareOpen(baseKey = COMPARE.baseKey) {
  if (FILM.on) filmStop();
  if (placing) cancelTools();
  COMPARE.on = true;
  compareBuild(baseKey);
  compareUpdateUI();
  markDirty();
}
function compareClose() {
  if (!COMPARE.on) return;
  COMPARE.on = false;
  compareDispose();
  compareUpdateUI();
  markDirty();
}
function compareOnSwitch() {
  if (COMPARE.on) { compareUpdateUI(); markDirty(); }
}
function compareKey(shift) {
  if (!COMPARE.on) { compareOpen('listing'); toast('Dra skillelinjen for å sammenligne. Trykk B for å avslutte.'); return; }
  if (shift) { COMPARE.mode = COMPARE.mode === 'split' ? 'peek' : 'split'; compareUpdateUI(); markDirty(); }
  else compareClose();
}
$('#compareBtn')?.addEventListener('click', () => COMPARE.on ? compareClose() : compareOpen('listing'));
// Drag handler for split-screen divider
{
  const div = $('#compareDivider');
  let dragging = false;
  const setFromX = clientX => {
    const r = stage.getBoundingClientRect();
    COMPARE.split = clamp((clientX - r.left) / Math.max(1, r.width), 0.06, 0.94);
    div.style.left = (COMPARE.split * 100).toFixed(2) + '%';
    markDirty();
  };
  div?.addEventListener('pointerdown', e => { dragging = true; div.setPointerCapture(e.pointerId); setFromX(e.clientX); e.stopPropagation(); });
  div?.addEventListener('pointermove', e => { if (dragging) { setFromX(e.clientX); e.stopPropagation(); } });
  div?.addEventListener('pointerup', e => { dragging = false; try { div.releasePointerCapture(e.pointerId); } catch { } });
  div?.addEventListener('pointercancel', () => { dragging = false; });
}

// ---------- 4. Curated Room Camera Presets ("Views") ----------
const CAMERA_VIEWS = [
  { name: 'Hele boligen', tag: '3D', mode: '3d', pos: [10.8, 10.5, 13.2], target: [4.4, 0.5, 3.2] },
  { name: 'Stue · Fra annonsen', roomId: 'r_living', tag: 'Gå inn', mode: 'walk', pos: [4.46, 7.71], yaw: -.68, pitch: -.135 },
  { name: 'Stue · Sofa og vestvindu', roomId: 'r_living', tag: 'Gå inn', mode: 'walk', pos: [4.25, 5.28], yaw: -2.09, pitch: -.15 },
  { name: 'Spisestue · Utsikt mot Øyeren', roomId: 'r_dining', tag: 'Gå inn', mode: 'walk', pos: [4.78, 3.98], yaw: -.018, pitch: -.17 },
  { name: 'Kjøkken · Ved vinduet', roomId: 'r_kitchen', tag: 'Gå inn', mode: 'walk', pos: [3.14, 1.18], yaw: 1.54, pitch: -.18 },
  { name: 'Bad · Fra døren', roomId: 'r_bath', tag: 'Gå inn', mode: 'walk', pos: [1.79, 3.12], yaw: 2.15, pitch: -.32 },
  { name: 'Bad · Servant og speil', roomId: 'r_bath', tag: 'Gå inn', mode: 'walk', pos: [1.15, 2.91], yaw: -3.06, pitch: -.24 },
  { name: 'Entré og gang · Spiletak', roomId: 'r_entry', tag: 'Gå inn', mode: 'walk', pos: [2.42, 4.95], yaw: -0.16, pitch: 0.14 },
  { name: 'Soverom 1 · Hovedsoverom', roomId: 'r_bed1', tag: 'Gå inn', mode: 'walk', pos: [6.87, 3.36], yaw: -.68, pitch: -.22 },
  { name: 'Soverom 2 · Kontor og gjesterom', roomId: 'r_bed2', tag: 'Gå inn', mode: 'walk', pos: [3.15, 5.85], yaw: 2.45, pitch: -0.24 },
  { name: 'Balkong · Utsikt mot øst', roomId: 'balcony', tag: 'Gå inn', mode: 'walk', pos: [4.55, -.76], yaw: -1.18, pitch: -.34 },
  { name: 'Plantegning', tag: 'Plan', mode: 'plan' },
];
function goCameraView(v) {
  if (FILM.on) filmStop();
  if (v.mode === 'plan') { setView('plan'); }
  else if (v.mode === '3d') {
    setView('3d');
    persp.position.set(...v.pos);
    controls.target.set(...v.target);
    controls.update();
  } else {
    setView('walk');
    walkStop();
    walk.pos = [...v.pos];
    walk.yaw = v.yaw;
    walk.pitch = v.pitch ?? -0.06;
  }
  $('#viewsMenu').hidden = true;
  markDirty();
  if (typeof EDITOR_UI === 'undefined' || EDITOR_UI?.mode !== 'experience') toast(v.name);
}
function renderViewsMenu() {
  const vm = $('#viewsMenu'); if (vm.hidden) return;
  vm.innerHTML = `<div class="row" style="justify-content:space-between"><h4>Kameravinkel</h4><button class="btn icon-only" id="vClose" aria-label="Lukk">✕</button></div>
    <div class="list">${CAMERA_VIEWS.map((v, i) => `<button class="view-item" data-camv="${i}"><span>${esc(v.name)}</span><small>${v.tag}</small></button>`).join('')}</div>`;
  $('#vClose', vm).onclick = () => { vm.hidden = true; };
  $$('[data-camv]', vm).forEach(b => b.onclick = () => goCameraView(CAMERA_VIEWS[+b.dataset.camv]));
}
$('#viewsBtn')?.addEventListener('click', () => {
  const vm = $('#viewsMenu');
  if (!$('#designsMenu').hidden) $('#designsMenu').hidden = true;
  if (!$('#toolsMenu').hidden) closeToolsMenu();
  vm.hidden = !vm.hidden;
  renderViewsMenu();
});
$('#designsBtn')?.addEventListener('click', () => {
  const vm = $('#viewsMenu'); if (vm) vm.hidden = true;
  if (!$('#toolsMenu').hidden) closeToolsMenu();
}, true);

// ---------- 4b. Tools popover & first-time Welcome Card ----------
function closeToolsMenu() {
  const tm = $('#toolsMenu'), tb = $('#toolsBtn');
  if (tm) tm.hidden = true;
  if (tb) tb.setAttribute('aria-expanded', 'false');
}
function syncToolsDot() {
  const active = view.tool !== 'select' || view.low || view.lock || !view.furniture || !!state?.settings?.shadows;
  const dot = $('#toolsDot'), btn = $('#toolsBtn');
  if (dot) dot.hidden = !active;
  if (btn) btn.classList.toggle('on', active);
}
$('#toolsBtn')?.addEventListener('click', () => {
  const tm = $('#toolsMenu'), tb = $('#toolsBtn');
  if (!$('#designsMenu').hidden) $('#designsMenu').hidden = true;
  if (!$('#viewsMenu').hidden) $('#viewsMenu').hidden = true;
  tm.hidden = !tm.hidden;
  tb.setAttribute('aria-expanded', String(!tm.hidden));
});
$('#toolsClose')?.addEventListener('click', closeToolsMenu);
for (const id of ['#sunInfoBtn', '#photosBtn', '#filmBtn', '#shotBtn', '#tWall', '#tMeasure']) {
  $(id)?.addEventListener('click', closeToolsMenu);
}
// Close open top-bar popovers when clicking outside them
document.addEventListener('pointerdown', e => {
  const t = e.target;
  if (t.closest('.menu, #designsBtn, #viewsBtn, #toolsBtn')) return;
  if (!$('#designsMenu').hidden) $('#designsMenu').hidden = true;
  if (!$('#viewsMenu').hidden) $('#viewsMenu').hidden = true;
  if (!$('#toolsMenu').hidden) closeToolsMenu();
});

const ONBOARD_KEY = 'msv11c.onboarded';
function openWelcome() {
  if (!$('#designsMenu').hidden) $('#designsMenu').hidden = true;
  if (!$('#viewsMenu').hidden) $('#viewsMenu').hidden = true;
  if (!$('#toolsMenu').hidden) closeToolsMenu();
  const wc = $('#welcomeCard'); if (!wc) return;
  wc.hidden = false;
  $('#welcomeGo')?.focus();
}
function closeWelcome(remember = true) {
  const wc = $('#welcomeCard'); if (!wc || wc.hidden) return;
  wc.hidden = true;
  if (remember) LS.set(ONBOARD_KEY, '1');
}
$('#helpBtn')?.addEventListener('click', openWelcome);
$('#welcomeClose')?.addEventListener('click', () => closeWelcome(true));
$('#welcomeGo')?.addEventListener('click', () => closeWelcome(true));
$('#welcomeCard')?.addEventListener('click', e => { if (e.target === $('#welcomeCard')) closeWelcome(true); });
$('#wStartFurnish')?.addEventListener('click', () => { closeWelcome(true); furnishForRoom('r_living'); frameRoom('r_living'); });
$('#wStartStyle')?.addEventListener('click', () => { closeWelcome(true); openTab('rooms'); select({ kind: 'room', id: 'r_living' }); frameRoom('r_living'); });
$('#wStartWalk')?.addEventListener('click', () => { closeWelcome(true); goToRoom('r_living'); });

addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const wc = $('#welcomeCard');
  if (wc && !wc.hidden) { e.stopImmediatePropagation(); closeWelcome(true); return; }
  if (!$('#toolsMenu').hidden) { e.stopImmediatePropagation(); closeToolsMenu(); return; }
  if (!$('#viewsMenu').hidden) { e.stopImmediatePropagation(); $('#viewsMenu').hidden = true; return; }
  if (!$('#designsMenu').hidden) { e.stopImmediatePropagation(); $('#designsMenu').hidden = true; return; }
}, true);

syncToolsDot();

// ---------- 5. Zero-backend Shareable Design Links (#design=...) ----------
function bytesToB64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64UrlToBytes(str) {
  const pad = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(pad), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function encodeDesignPayload(obj) {
  const raw = new TextEncoder().encode(JSON.stringify(obj));
  if (typeof CompressionStream === 'function') {
    const cs = new CompressionStream('deflate-raw');
    const w = cs.writable.getWriter(); w.write(raw); w.close();
    const buf = await new Response(cs.readable).arrayBuffer();
    return 'z.' + bytesToB64Url(new Uint8Array(buf));
  }
  return 'p.' + bytesToB64Url(raw);
}
async function decodeDesignPayload(token) {
  const isZip = token.startsWith('z.');
  const bytes = b64UrlToBytes(token.slice(2));
  if (isZip && typeof DecompressionStream === 'function') {
    const ds = new DecompressionStream('deflate-raw');
    const w = ds.writable.getWriter(); w.write(bytes); w.close();
    const txt = await new Response(ds.readable).text();
    return JSON.parse(txt);
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}
async function copyShareLink() {
  try {
    const token = await encodeDesignPayload({ v: 1, name: activeDesign()?.name || 'Shared design', state });
    const url = new URL(location.href);
    url.hash = 'design=' + token;
    const str = url.toString();
    await navigator.clipboard.writeText(str);
    toast(`Share link copied (${(str.length / 1024).toFixed(1)} KB)`);
  } catch {
    toast('Could not copy link automatically');
  }
}
async function tryLoadSharedHash() {
  const m = location.hash.match(/#design=([zp]\.[A-Za-z0-9_-]+)/);
  if (!m) return;
  try {
    const data = await decodeDesignPayload(m[1]);
    const s = normalize(data.state || data);
    if (!s) return;
    newDesign((data.name || 'Shared design') + ' (shared)', s);
    history.replaceState(null, '', location.pathname + location.search);
    toast(`Opened shared design “${data.name || 'Shared'}”`);
  } catch {
    toast('Shared design link could not be decoded');
  }
}

// ---------- 6. Startup deep links (?room=...) & cross-tab sync ----------
applyPlannerTheme();
tryLoadSharedHash();
{
  const roomParam = new URLSearchParams(location.search).get('room');
  if (roomParam) {
    setTimeout(() => {
      const r = findRoom(roomParam);
      if (r) {
        openTab('rooms');
        if (typeof editorFocusRoom === 'function') editorFocusRoom(r.id);
        else { select({ kind: 'room', id: r.id }); frameRoom(r.id); }
      }
    }, 220);
  }
}
addEventListener('storage', e => {
  if (e.key === THEME_KEY) { applyPlannerTheme(); themeChanged(); }
  if (e.key === CALIB_KEY) {
    const cal = readCalibration();
    if (cal && Math.abs(cal.ceilH - state.settings.ceilH) > 0.005) {
      state.settings.ceilH = cal.ceilH;
      rebuild({ all: true });
      if (curTab === 'build') renderLeft();
      if (view.sel?.kind === 'room') renderInspector();
      toast(`Takhøyden er oppdatert til ${fmtM(cal.ceilH)}`);
    }
  }
  if (e.key === BUDGET_STATE_KEY && view.sel?.kind === 'room') renderInspector();
});

// Expose tools for console & automated testing
Object.assign(window.__planner, { compareOpen, compareClose, compareKey, COMPARE, goCameraView, CAMERA_VIEWS, copyShareLink, roomBudgetEstimate, openCostsModal, buildPlanGuides, planLabels, openWelcome, closeWelcome, furnishForRoom, swapItemCategory, syncToolsDot });
