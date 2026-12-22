// ---------- default state: Mor Smes veg 11C as surveyed (Anticimex sketch + photos) ----------
// Plan coordinates in metres: x to the right, z down the plan. Top of plan (-z) faces east (balcony, lake).
const SETTINGS = {
  ceilMode: 'flat', ceilH: survey.budget.ceilingHeight, ceilHigh: 3.3, lowSide: 'east', showRoof: false, roofMat: 'roof_membrane',
  extFinish: 'clad_cream', skirting: '#C08A58', cornice: true, wallT: survey.wall / 1000, hour: 10, season: 'autumn',
  lamps: false, shadows: false, context: true, labels: true, snap: 0.05, balconyFloor: 'deck_dark',
};
const BUILDING = { z0: -survey.exterior/1000, z1: (survey.zEnd+survey.exterior)/1000 };
const BALC = { x0: survey.balcony.x/1000, x1: (survey.balcony.x+survey.balcony.width)/1000,
  z0: -(survey.balcony.depth+survey.exterior)/1000, z1: BUILDING.z0 };
const livingOpening = survey.openings.o_lwin;
const livingWindowX = (survey.xEast - livingWindow.center) / 1000;
const livingCurtainWidth = Math.min(livingWindow.frame, 2 * (livingWindow.center - 105)) / 1000;
const bedroomOpening = survey.openings.o_b2door;

// Measure the full frame from each inside corner. The living room ends
// at the bedroom partition, partway along the shared outside wall.
function openingRun(w, o, walls) {
  const door = o.type === 'door' && o.casingWidth && w.id === 'i4' && o.id === 'o_b2door';
  if (!door && !(o.type === 'window' && o.frameInset && w.id === 'e3' && o.id === 'o_lwin')) return null;
  const { L } = wallFrame(w);
  const inset = door ? o.casingWidth : o.frameInset;
  const side = walls.find(wall => wall.id === (door ? 'e4' : 'e2'));
  const divider = walls.find(wall => wall.id === 'i5');
  const start = (side?.t || 0) / 2;
  const end = divider ? Math.min(L, (door ? L : dist(w.a, divider.b)) - divider.t / 2) : L;
  const width = end - start - 2 * inset;
  if (width < .3) return null;
  const min = start + inset + o.w / 2;
  return { min, max: Math.max(min, end - inset - o.w / 2), width };
}

function upgradeBedroomDoor(s) {
  const wall = s.walls.find(w => w.id === 'i4');
  const door = wall?.openings?.find(o => o.id === 'o_b2door');
  if (door?.type !== 'door' || door.pos !== 1.12 || door.w !== .8 || door.casingWidth != null ||
      wall.a[0] !== 1.17 || wall.a[1] !== 5.4 || wall.b[0] !== 3.6 || wall.b[1] !== 5.4 ||
      wall.t !== .1 || wall.open || wall.openings.length !== 1) return;
  const {pos,w,casingWidth} = bedroomOpening;
  Object.assign(door, {pos,w,casingWidth});
}

function upgradeLivingWindow(s) {
  const wall = s.walls.find(w => w.id === 'e3');
  const window = wall?.openings?.find(o => o.id === 'o_lwin');
  // Do not overwrite a customised opening, a moved wall or a neighbouring cut.
  if (window?.type !== 'window' || window.w !== 2 || window.pos !== 1.33 || window.frameInset != null ||
      wall.a[0] !== 8.93 || wall.a[1] !== 8.52 || wall.b[0] !== 1.17 || wall.b[1] !== 8.52 || wall.t !== .2 ||
      wall.openings.some(o => o !== window && Math.abs(o.pos - livingOpening.pos) < (o.w + livingOpening.w) / 2 + livingOpening.frameInset)) return;
  const {pos,w,frameInset} = livingOpening;
  Object.assign(window, {pos,w,frameInset});
  for (const it of s.items) {
    if (it.rot !== 180) continue;
    if (it.type === 'radiator' && it.x === 7.6 && it.z === 8.37 && it.w === 1.8) it.x = livingWindowX;
    if (it.type !== 'curtain') continue;
    if (it.x === 7.6 && it.z === 8.36 && it.w === 2.6) Object.assign(it, { x: livingWindowX, w: livingCurtainWidth });
    if (it.x === 7.62 && it.z === 8.29 && it.w === 2.36 && it.mount === 'pocket')
      Object.assign(it, { x: livingWindowX, w: livingWindow.frame / 1000 });
  }
}

// Migrate only the known old survey values, never a moved wall, added
// opening, edited width, door type, height or custom center. Do this once.
function upgradeSurvey(s) {
  if (s.surveyVersion >= SURVEY_VERSION) return;
  upgradeLivingWindow(s);
  upgradeBedroomDoor(s);
  for (const [id,pos,width] of [['i1',1.32,.72],['i1',1.3,.8],['i7',1.25,1.8]]) {
    const wall = s.walls.find(w => w.id === id);
    const ref = survey.walls.find(w => w.id === id);
    if (!wall || wall.open || wall.openings?.length !== 1 || wall.t !== ref.t ||
        ![...wall.a,...wall.b].every((v,i) => v === [...ref.a,...ref.b][i])) continue;
    const old = wall.openings[0], next = ref.openings[0];
    if (old.id === next.id && old.type === next.type && old.pos === pos && old.w === width &&
        old.h === next.h && !old.sill) Object.assign(old, {pos:next.pos, w:next.w});
  }
  s.surveyVersion = SURVEY_VERSION;
}
const SURVEY_VERSION = 1;
const STATE_VERSION = 3;
const WALLPAPER_ROOMS = ['r_living', 'r_dining', 'r_bed1', 'r_bed2', 'r_entry']; // old structured wallpaper (listing)
const kitchenDepth = survey.bounds.r_kitchen.bottom;
const kitchenCenter = kitchenDepth / 2;
const sinkLine = (survey.rooms.r_kitchen[0][1] - survey.guide.back/2) / 1000;
function insideSurveyRoom(it, id) {
  const b = survey.bounds[id];
  return it.x >= b.x && it.x <= b.right && it.z >= b.z && it.z <= b.bottom;
}
const inKitchen = it => insideSurveyRoom(it,'r_kitchen');
function defaultState() {
  // Each editable design owns a separate copy of the shared measurements.
  const walls = JSON.parse(JSON.stringify(survey.walls));
  const R = (id, name, o = {}) => ({
    id, name, anchor: [...survey.bounds[id].center], floor: 'oak_honey', wall: 'paint_listing', ceil: 'paint_white', drop: 0, skirt: true,
    ref: [...survey.budget[id].dimensions[0]], ...o
  });
  const rooms = [
    R('r_kitchen','Kjøkken'), R('r_dining','Spisestue'), R('r_bed1','Soverom 1'),
    R('r_living','Stue'), R('r_bed2','Soverom 2'), R('r_entry','Entré'),
    R('r_bath','Bad', {floor:'tile_greige',wall:'tile_greige',drop:survey.bathDrop/1000,skirt:false}),
  ];
  for (const r of rooms) if (WALLPAPER_ROOMS.includes(r.id)) r.wall = 'wallpaper_struct';
  const items = [];
  const I = (type, x, z, rot = 0, o = {}) => { const d = CAT[type]; items.push(Object.assign({ id: uid('i'), type, x, z, rot, w: d.w, d: d.d, h: d.h, y: d.y || 0 }, itemDefaults(d), o)); };
  // ---- Kjøkken: U-shape, white routed "cathedral" fronts, marble-look counter, white 15x15 tiles, double sink
  const cabinetOptions = [{},{},{style:'drawers',n:5},{style:'drawers',n:3},{unit:'rack'}];
  survey.cabinets.forEach(({type,x,z,rot,w,d},i) => I(type,x,z,rot,{w,d,...cabinetOptions[i]}));
  const {endDepth,back,width,bays} = survey.guide;
  const bayCenter = i => (endDepth+bays[i].x+bays[i].w/2)/1000;
  I('oven', bayCenter(0), back/2000, 0);
  I('dishwasher', bayCenter(1), (back+width+bays[1].d/2)/1000, 180);
  for (const side of [-1,1]) I('fridge',bayCenter(2)+side*bays[2].w/4000,(back+width+bays[2].d/2-25)/1000,180);
  I('upper', bayCenter(2), (back+width+bays[2].d/2-25)/1000, 180, { y: 1.88, h: 0.34, w: bays[2].w/1000, d: bays[2].d/1000, cornice: true });   // cabinet above the fridges
  I('upper', 0.175, 0.53, 90, { w: 0.36 }); I('upper', 0.175, kitchenCenter, 90, { w: 0.8, glass: true }); I('upper', 0.175, 1.69, 90, { w: 0.36 });
  I('upper_open', 0.625, 0.175, 0, { w: 0.55 }); I('hood', 1.2, 0.175, 0); I('spice', 1.61, 0.175, 0);
  I('upper', 1.125, kitchenDepth-.175, 180, { w: 1.55 }); I('upper_open', 2.1, kitchenDepth-.175, 180, { w: 0.4 });
  I('backsplash', 0.006, kitchenCenter, 90, { w: kitchenDepth }); I('backsplash', 1.175, kitchenDepth-.006, 180, { w: 2.35 });
  I('backsplash', 0.45, 0.006, 0, { w: 0.9 }); I('backsplash', 1.2, 0.006, 0, { w: 0.6, h: 0.51, c1: 'marble_white' }); I('backsplash', 1.63, 0.006, 0, { w: 0.26 });
  I('spots', 1.8, 1.1, 0);
  // ---- Bad (2019): stone-look tiles, mosaic shower floor, wall-hung toilet, driftwood vanity, LED mirror
  // pipe shaft beside the shower; behind the toilet a full-height installation wall runs from the shaft to the hall wall (sketch), toilet centred on it
  for (const {x,z,...size} of [survey.builtIns.shaft,survey.builtIns.cistern]) I('box',x,z,0,{...size,c1:'tile_greige'});
  I('toilet', 1.58, 2.75, 0);
  I('shower', 0.42, 3.46, 90, { w: 1.32, d: 0.84 });
  I('vanity', 1.28, 3.89, 180); I('mirror_led', 1.28, 4.11, 180, { w: 0.55 }); I('tall_bath', 1.87, 4.01, 180, { w: 0.34, y: 0.42, h: 1.66 }); // tall cabinet hangs beside the vanity, by the door
  // ---- Entré / gang: white framed sliding wardrobe, black mirror, velvet pouf
  const closet = ({x,z,rot,...size}, options={}) => I('closet',x,z,rot,{...size,...options});
  closet(survey.builtIns.hall, {doors:2,front:'frame3'}); I('mirror', 2.6, 2.335, 0);
  I('pouf', 2.6, 2.6, 0); I('rug', 1.75, 4.88, 90, { w: 0.6, d: 0.9, pat: 'plain', c1: '#3A3D40' }); I('track', 2.6, 3.4, 90, { w: 0.8 });
  // ---- Spisestue: espresso table for four, beech chairs, striped rug, track light, wall mirror
  I('rug', 4.82, 1.5, 90, { w: 2.3, d: 1.6, pat: 'stripes', c1: '#E6E3DB', c2: '#2F4766' });
  I('dining', 4.82, 1.5, 90);
  I('chair', 4.3, 1.2, 90); I('chair', 4.3, 1.8, 90); I('chair', 5.34, 1.2, 270); I('chair', 5.34, 1.8, 270);
  I('radiator', 5.94, 1.9, 270, { w: 0.8 }); I('track', 4.82, 1.5, 90, { w: 1.2 });
  I('mirror', 5.975, 1.2, 270, { w: 1.0, h: 0.35, y: 1.35 });
  // ---- Stue: blue tufted corner sofa, dark coffee table, cream wave rug, grey TV bench, vintage oak sideboard
  I('rug', 7.45, 6.0, 90, { w: 3.0, d: 2.0 });
  I('sofa_l', 8.355, 5.705, 270, { w: 2.85, side: 'L', cl: 2.1 });
  I('coffee', 7.3, 5.95, 90); I('sideboard', 8.605, 7.85, 270); I('tablelamp', 8.62, 8.05, 270, { y: 0.85, style: 'mushroom', c1: '#C9A04B', c2: '#B38B3E' });
  I('tvbench', 3.85, 6.95, 90); I('tv', 3.86, 6.95, 90);
  I('footstool', 5.6, 8.1, 0); I('radiator', livingWindowX, 8.37, 180, { w: 1.8 });
  I('pendant', 6.6, 6.35, 0, { style: 'drum', h: 0.3, w: 0.45, c1: '#EDE3D0' });
  I('curtain', livingWindowX, 8.36, 180, { w: livingCurtainWidth, c1: '#7A8DA0' });
  I('art', 8.81, 5.6, 270, { w: 0.9, h: 0.6, y: 1.3 }); I('shelf', 8.72, 4.75, 270, { w: 0.6, y: 1.55 });
  // ---- Soverom 1: navy bed base, light headboard, black nightstands, grey lamps, full-width white wardrobe
  closet(survey.builtIns.bedroom);
  I('rug', 7.25, 1.7, 90, { w: 2.3, d: 1.6, pat: 'shag', c1: '#A9A9AB' });
  I('bed_double', 7.805, 1.7, 270); I('nightstand', 8.645, 0.48, 270); I('nightstand', 8.645, 2.92, 270);
  I('tablelamp', 8.645, 0.48, 270, { y: 0.55 }); I('tablelamp', 8.645, 2.92, 270, { y: 0.55 });
  I('radiator', 7.16, 0.05, 0, { w: 1.0 }); I('curtain', 7.16, 0.06, 0, { w: 1.7, c1: '#8A9CB0' });
  I('art', 8.81, 1.7, 270, { w: 1.0, h: 0.7, y: 1.35, c1: '#3F6D86', c2: '#C9A86A' }); I('spots', 7.4, 2.0, 0);
  // ---- Soverom 2 (office): white desk with drawers, beech chair, oak + mirror wardrobe (not included in the sale)
  I('desk', 1.52, 7.7, 90); I('chair', 2.05, 7.75, 270, { c1: 'wood_beech' });
  I('wardrobe', 1.56, 6.35, 90, { w: 1.0, c1: 'wood_oak', mirror: true, sliding: true, doors: 2 });
  I('radiator', 2.97, 8.37, 180, { w: 0.9 }); I('curtain', 2.86, 8.36, 180, { w: 1.38, c1: '#8C8784' });
  I('rug', 2.55, 7.0, 90, { w: 1.5, d: 0.8, pat: 'kilim', c1: '#2D3346', c2: '#E8E6E2' }); I('spots', 2.4, 6.9, 0);
  // ---- Balkong: grill, sage loungers, round rug, flowers
  I('grill', 3.95, -1.5, 90); I('lounger', 6.3, -1.15, 200); I('lounger', 7.05, -0.75, 250); I('side_table', 6.85, -1.55, 0);
  I('rug_round', 6.4, -1.0, 0, { w: 1.5, c1: '#E2D8C6', c2: '#B9A27F' });
  return { v: STATE_VERSION, surveyVersion: SURVEY_VERSION, settings: { ...SETTINGS }, walls, rooms, items };
}

// ---------- room detection: faces of the planar wall graph ----------
function analyzeWalls(walls) {
  const tol = 0.02, pieces = [];
  for (const w of walls) {
    const L = dist(w.a, w.b); if (L < 0.05) continue;
    const ts = [0, 1];
    for (const o of walls) {
      if (o === w) continue;
      for (const p of [o.a, o.b]) if (distSeg(p, w.a, w.b) < tol) ts.push(clamp(projT(p, w.a, w.b), 0, 1));
      const ii = segInter(w.a, w.b, o.a, o.b);
      if (ii && ii[0] > 1e-4 && ii[0] < 1 - 1e-4 && ii[1] > -1e-4 && ii[1] < 1 + 1e-4) ts.push(ii[0]);
    }
    ts.sort((a, b) => a - b);
    const u = []; for (const t of ts) if (!u.length || (t - u[u.length - 1]) * L > tol) u.push(t);
    for (let i = 0; i < u.length - 1; i++) pieces.push({ p0: lerp2(w.a, w.b, u[i]), p1: lerp2(w.a, w.b, u[i + 1]), wall: w });
  }
  const nodes = [];
  const nodeOf = p => { for (let i = 0; i < nodes.length; i++) if (dist(nodes[i], p) < tol) return i; nodes.push([p[0], p[1]]); return nodes.length - 1; };
  const em = new Map();
  for (const pc of pieces) { const i = nodeOf(pc.p0), j = nodeOf(pc.p1); if (i === j) continue; const k = i < j ? i + '_' + j : j + '_' + i; if (!em.has(k)) em.set(k, { i, j, wall: pc.wall }); }
  let edges = [...em.values()];
  for (let changed = true; changed;) {
    const deg = new Map(); edges.forEach(e => { deg.set(e.i, (deg.get(e.i) || 0) + 1); deg.set(e.j, (deg.get(e.j) || 0) + 1); });
    const ne = edges.filter(e => deg.get(e.i) > 1 && deg.get(e.j) > 1); changed = ne.length !== edges.length; edges = ne;
  }
  const out = new Map();
  for (const e of edges) for (const [u, v] of [[e.i, e.j], [e.j, e.i]]) {
    const a = nodes[u], b = nodes[v]; if (!out.has(u)) out.set(u, []);
    out.get(u).push({ to: v, ang: Math.atan2(b[1] - a[1], b[0] - a[0]), wall: e.wall });
  }
  out.forEach(l => l.sort((p, q) => p.ang - q.ang));
  const seen = new Set(), faces = [];
  out.forEach((list, u0) => list.forEach(h0 => {
    if (seen.has(u0 + '>' + h0.to)) return;
    const poly = [], ws = []; let cu = u0, ch = h0;
    for (let guard = 0; guard < 400; guard++) {
      const k = cu + '>' + ch.to; if (seen.has(k)) break; seen.add(k);
      poly.push(nodes[cu]); ws.push(ch.wall);
      const v = ch.to, lst = out.get(v), idx = lst.findIndex(x => x.to === cu);
      const nx = lst[(idx - 1 + lst.length) % lst.length]; cu = v; ch = nx;
    }
    if (poly.length >= 3) faces.push({ poly, ws, area: areaSigned(poly) });
  }));
  if (!faces.length) return { rooms: [], outer: [] };
  const big = faces.reduce((a, b) => Math.abs(b.area) > Math.abs(a.area) ? b : a);
  const sg = -Math.sign(big.area);
  const norm1 = f => { if (f.area >= 0) return f; const n = f.poly.length; return { poly: [...f.poly].reverse(), ws: f.poly.map((_, k) => f.ws[(2 * n - 2 - k) % n]), area: -f.area }; };
  const roomsF = faces.filter(f => Math.sign(f.area) === sg && Math.abs(f.area) > 0.25).map(norm1);
  const outer = faces.filter(f => Math.sign(f.area) !== sg && Math.abs(f.area) > 0.25).map(norm1);
  for (const f of roomsF) { f.inner = offsetPoly(f.poly, f.ws, 1); f.innerArea = Math.abs(areaSigned(f.inner)); }
  return { rooms: roomsF, outer };
}
function offsetPoly(poly, ws, dir) { // dir 1 = inward (by half wall thickness), -1 = outward; poly must be CCW (positive area)
  const n = poly.length, lines = [];
  for (let k = 0; k < n; k++) { const a = poly[k], b = poly[(k + 1) % n], d = norm(sub(b, a)), inw = mul([-d[1], d[0]], dir); lines.push({ p: add(a, mul(inw, (ws[k]?.t || 0.1) / 2)), d }); }
  const res = [];
  for (let k = 0; k < n; k++) {
    const L1 = lines[(k - 1 + n) % n], L2 = lines[k], den = cross(L1.d, L2.d);
    if (Math.abs(den) < 1e-6) { res.push(L2.p); continue; }
    const t = cross(sub(L2.p, L1.p), L2.d) / den; res.push(add(L1.p, mul(L1.d, t)));
  }
  return res;
}
function interiorPoint(poly) {
  const c = poly.reduce((s, p) => add(s, p), [0, 0]).map(v => v / poly.length);
  if (pip(c, poly)) return c;
  const tris = THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(p[0], p[1])), []);
  let best = null, ba = 0;
  for (const t of tris) { const [a, b, d] = t.map(i => poly[i]); const ar = Math.abs(areaSigned([a, b, d])); if (ar > ba) { ba = ar; best = [(a[0] + b[0] + d[0]) / 3, (a[1] + b[1] + d[1]) / 3]; } }
  return best || c;
}
// assign stored room records to faces (pure); unmatched faces get a temporary record
function matchRooms(faces, rooms) {
  const used = new Set();
  return faces.map(f => {
    const inside = rooms.filter(r => !used.has(r.id) && pip(r.anchor, f.poly));
    inside.forEach(r => used.add(r.id));
    return { face: f, room: inside[0] || null, merged: inside.slice(1) };
  });
}
// commit room records to the current wall layout (merge, split, create, drop)
function syncRooms() {
  const { rooms: faces } = analyzeWalls(state.walls);
  const m = matchRooms(faces, state.rooms), next = [];
  let n = 1;
  for (const x of m) {
    let r = x.room;
    if (!r) {
      while (state.rooms.some(q => q.name === 'Room ' + n) || next.some(q => q.name === 'Room ' + n)) n++;
      r = { id: uid('r'), name: 'Room ' + n, anchor: interiorPoint(x.face.inner), floor: 'oak_honey', wall: 'paint_white', ceil: 'paint_white', drop: 0, skirt: true };
    } else if (x.merged.length) {
      const names = [r.name, ...x.merged.map(q => q.name)];
      r = { ...r, name: [...new Set(names)].join(' + ') };
    }
    if (!pip(r.anchor, x.face.poly)) r = { ...r, anchor: interiorPoint(x.face.inner) };
    next.push(r);
  }
  state.rooms = next;
}
