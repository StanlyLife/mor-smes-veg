// ---------- "Renovated": the client's mood renders applied to the flat ----------
// Living room: taupe walls with tall frame panels, warm herringbone oak, lit walnut display shelves and bar cabinet, taupe sofa under a misty
//   landscape with bronze wall lights, travertine coffee table, two armchairs, bronze drum tables, chunky wool rug, petal ceiling light.
// Dining room (the first of the two dining renders): greige walls with dado rail and panels, rounded walnut table for four, upholstered chairs,
//   fluted walnut sideboard with a ceramic lamp under a landscape, petal pendant, jute rug. The radiator moves under the window.
// Kitchen: U-shape in walnut with handleless fronts, two full-height columns, lit glass-front wall cabinets, white quartz, white vertical tiles,
//   dark herringbone floor. Bedrooms, bathroom, entrance wardrobe and balcony stay as listed. Classic tall skirting and crown moulding throughout.
const RENOVATED_ID = 'renovated', REHAB_ID = 'oppussing', BUDGET_ID = 'budsjett';
// "Planlagt oppussing (budsjett)": matches the exact budgeted scope in budget/costs.json:
// - 6 dry rooms: Gerflor Virtuo 55 Blomma Natural herringbone click vinyl, smooth painted rehab boards, filled flat ceilings (no dropped plasterboard / crown mouldings).
// - Bathroom: Genesis Dove 60x60 walls, Terra Chiaro 5x5 mosaic floor, Deco HDPS light-oak slatted ceiling (spiletak).
// - Hallway to bathroom (Gang til bad): Deco HDPS light-oak slatted ceiling (entrance ceiling stays painted white).
// - Kitchen: IKEA METOD U-shape (~15 modules) with Noremax profiled silk-matte fronts, SÄLJAN oak laminate worktop, integrated tall fridge+freezer, steam oven + induction hob, integrated dishwasher & hood.
function budgetState() {
  const s = defaultState(), room = id => s.rooms.find(r => r.id === id);
  Object.assign(s.settings, { trim: 'simple', skirting: '#F3F1EC', cornice: false, lamps: true });
  for (const r of s.rooms) {
    if (r.id === 'r_bath') {
      Object.assign(r, { floor: 'mosaic_terra', wall: 'tile_dove_60', ceil: 'slats_oak', drop: 0.2, skirt: false });
    } else {
      Object.assign(r, { floor: 'gerflor_herring', wall: 'paint_warm', ceil: 'paint_white', drop: 0 });
      delete r.panels; delete r.pocket;
    }
  }
  const entry = room('r_entry');
  if (entry) entry.hallCeil = 'slats_oak_z';
  // update bathroom shaft/installation boxes and shower mosaic to match tile-on-tile spec
  for (const it of s.items) {
    if (it.type === 'box' && it.c1 === 'tile_greige') it.c1 = 'tile_dove_60';
    if (it.type === 'shower') it.c1 = 'mosaic_terra';
  }
  // replace kitchen cabinets/appliances with budgeted IKEA METOD + Noremax profiled fronts + SÄLJAN oak laminate (same U-shape & hookups)
  const inKitchen = it => it.x > -0.1 && it.x < 3.6 && it.z > -0.1 && it.z < 2.27;
  s.items = s.items.filter(it => !inKitchen(it));
  const items = [], I = (type, x, z, rot = 0, o = {}) => { const d = CAT[type]; items.push(Object.assign({ id: uid('i'), type, x, z, rot, w: d.w, d: d.d, h: d.h, y: d.y || 0 }, itemDefaults(d), o)); };
  const K = { c1: '#D8D1C5', c2: 'oak_saeljan', front: 'shaker', knob: 'bar' };
  I('base', 0.3, 1.11, 90, { ...K, w: 2.22 });
  I('base', 0.75, 0.3, 0, { ...K, w: 0.3, style: 'drawers', n: 3 });
  I('oven', 1.2, 0.3, 0, K);
  I('base', 1.8, 0.3, 0, { ...K, w: 0.6, style: 'drawers', n: 3 });
  I('base', 2.4, 0.3, 0, { ...K, w: 0.6, style: 'drawers', n: 3 });
  I('base', 3.125, 0.3, 0, { ...K, w: 0.85, style: 'drawers', n: 3 });
  I('sink', 1.05, 1.92, 180, { ...K, w: 0.9 });
  I('dishwasher', 1.8, 1.92, 180, { ...K, front: 'shaker' });
  I('base', 2.225, 1.92, 180, { ...K, w: 0.25 });
  I('tall_cab', 2.65, 1.92, 180, { c1: K.c1, front: 'shaker', knob: 'bar' });
  I('tall_cab', 3.25, 1.92, 180, { c1: K.c1, front: 'shaker', knob: 'bar' });
  const U = { c1: K.c1, front: 'shaker', knob: 'bar', cornice: false, h: 0.8 };
  I('upper', 0.175, 0.53, 90, { ...U, w: 0.36 });
  I('upper', 0.175, 1.11, 90, { ...U, w: 0.8, glass: false });
  I('upper', 0.175, 1.69, 90, { ...U, w: 0.36 });
  I('upper', 0.625, 0.175, 0, { ...U, w: 0.55 });
  I('hood', 1.2, 0.175, 0, { c1: K.c1, h: 0.8 });
  I('upper', 1.675, 0.175, 0, { ...U, w: 0.35 });
  I('upper', 1.125, 2.045, 180, { ...U, w: 1.55 });
  I('upper', 2.1, 2.045, 180, { ...U, w: 0.4 });
  I('backsplash', 0.006, 1.11, 90, { w: 2.22, c1: 'tile_white_vert' });
  I('backsplash', 1.175, 2.214, 180, { w: 2.35, c1: 'tile_white_vert' });
  I('backsplash', 0.9, 0.006, 0, { w: 1.8, c1: 'tile_white_vert' });
  I('spots', 1.8, 1.1, 0);
  s.items = [...items, ...s.items];
  s.budgetPreset = 1;
  return s;
}
// "Oppussing": dark herringbone click vinyl in every dry room, rehab boards over the old structured wallpaper painted beige,
// new classic skirting and crown moulding, wall mouldings in the living room, dining room and hall. Furniture as listed.
// The ceilings come down 7 cm on levelled battens and plasterboard, hiding the surface cables and the uneven concrete; the living room
// gets a curtain pocket along the window wall with floor-length curtains on a hidden track.
const REHAB_DROP = 0.07;
function rehabCeiling(s) {
  for (const r of s.rooms) if (r.id !== 'r_bath') r.drop = REHAB_DROP;
  const lv = s.rooms.find(r => r.id === 'r_living'); if (lv && s.walls.some(w => w.id === 'e3')) lv.pocket = 'e3';
  for (const it of s.items) {
    if (it.type === 'closet' && it.h > s.settings.ceilH - REHAB_DROP - 0.01) it.h = +(s.settings.ceilH - REHAB_DROP - 0.01).toFixed(3);
    if (it.type === 'curtain' && Math.abs(it.x - 7.6) < 0.05 && Math.abs(it.z - 8.36) < 0.05) Object.assign(it, { x: 7.62, z: 8.29, w: 2.36, h: s.settings.ceilH - 0.01, mount: 'pocket', c1: '#D8CDBD' });
  }
  s.rehab = 2;
}
function upgradeRehab(s) {
  const lv = s.rooms.find(r => r.id === 'r_living');
  if (s.rehab >= 2 || s.reno || s.settings.trim !== 'classic' || lv?.floor !== 'vinyl_herring_dark' || lv.drop) return;
  rehabCeiling(s);
}
function rehabState() {
  const s = defaultState();
  Object.assign(s.settings, { trim: 'classic', skirting: '#F3F1EC', cornice: true });
  for (const r of s.rooms) {
    if (r.id === 'r_bath') continue;
    r.floor = 'vinyl_herring_dark'; r.wall = 'paint_beige';
    if (['r_living', 'r_dining', 'r_entry'].includes(r.id)) r.panels = 'tall';
  }
  rehabCeiling(s);
  return s;
}
// bring a saved earlier version of the design up to date, leaving anything the user changed
function upgradeRenovated(s) {
  if (s.reno >= 5 || s.settings.trim !== 'classic' || s.rooms.find(r => r.id === 'r_living')?.panels !== 'tall') return;
  if ((s.reno || 1) < 2) {
    for (const r of s.rooms) if ((r.id === 'r_dining' || r.id === 'r_entry') && r.wall === 'paint_greige') r.wall = 'paint_greige_warm';
    const swap = { '#8C7A66': '#7A6856', '#958370': '#85725F', '#6F6A4B': '#5F5C3E' };
    for (const it of s.items) if (it.type === 'sofa' || it.type === 'armchair') for (const k of ['c1', 'c3']) if (swap[it[k]]) it[k] = swap[it[k]];
  }
  // v3 realism upgrade: boutique hotel dark walnut herringbone, color-drenching, golden-dusk shadows, Forslag 3 Soverom 1
  Object.assign(s.settings, { shadows: true, hour: 18.25, season: 'autumn', lamps: true });
  for (const r of s.rooms) {
    if (r.id === 'r_bath') continue;
    if (['herring_warm', 'herring_dark', 'oak_honey'].includes(r.floor)) r.floor = 'herring_walnut_dark';
    if (r.id === 'r_living') { if (r.wall === 'paint_taupe') r.wall = 'paint_umber_taupe'; r.colorDrench = true; }
    if (r.id === 'r_dining') r.colorDrench = true;
    if (r.id === 'r_bed1' && ['paint_listing', 'wallpaper_struct', 'paint_white'].includes(r.wall)) {
      r.wall = 'limewash_marrakesh'; r.ceil = 'paint_warm';
    }
  }
  if (!s.items.some(it => it.type === 'walnut_wall')) {
    const inBed1 = it => it.x > 6.05 && it.x < 8.93 && it.z > -0.1 && it.z < 4.23;
    s.items = s.items.filter(it => !inBed1(it));
    const addBed = [], I = (type, x, z, rot = 0, o = {}) => { const d = CAT[type]; addBed.push(Object.assign({ id: uid('i'), type, x, z, rot, w: d.w, d: d.d, h: d.h, y: d.y || 0 }, itemDefaults(d), o)); };
    I('walnut_wall', 8.81, 1.78, 270, { w: 3.30, h: 2.12, c1: 'walnut_architect', brass: true });
    I('sconce', 8.71, 0.64, 270, { y: 1.18, c1: '#FAF2E2', c2: '#B89452' });
    I('sconce', 8.71, 2.92, 270, { y: 1.18, c1: '#FAF2E2', c2: '#B89452' });
    I('globe_flush', 7.38, 1.85, 0, { w: 0.24, d: 0.24, h: 0.28, c1: '#FFF8EC', c2: '#B08C4F' });
    I('bed_double', 7.765, 1.78, 270, { c1: '#F4F1EA', c2: '#B5A897', c3: '#D5CBBF', c4: '#5A614A' });
    I('nightstand_float', 8.62, 0.64, 270, { c1: 'walnut_architect' });
    I('nightstand_float', 8.62, 2.92, 270, { c1: 'walnut_architect' });
    I('rug', 7.32, 1.78, 90, { w: 2.5, d: 1.75, pat: 'chunky', c1: '#E5DDD0', c2: '#D4CBB8' });
    I('closet', 7.47, 3.89, 180, { w: 2.72, d: 0.58, c1: '#E8E2D8' });
    I('radiator', 7.16, 0.05, 0, { w: 1.0 });
    I('curtain', 7.16, 0.07, 0, { w: 1.75, c1: '#DDD4C5' });
    s.items = [...s.items, ...addBed];
  }
  if (!s.items.some(it => it.type === 'olive_tree')) {
    const I = (type, x, z, rot = 0, o = {}) => { const d = CAT[type]; s.items.push(Object.assign({ id: uid('i'), type, x, z, rot, w: d.w, d: d.d, h: d.h, y: d.y || 0 }, itemDefaults(d), o)); };
    I('olive_tree', 6.06, 8.04, 25, { w: 0.72, d: 0.72, h: 1.72, c1: 'ceramic_speckle' });
    I('olive_tree', 5.64, 3.84, 210, { w: 0.56, d: 0.56, h: 1.45, c1: 'ceramic_speckle' });
    I('olive_vase', 4.82, 2.0, 20, { y: 0.75, w: 0.34, d: 0.34, h: 0.46, c1: '#4E3F33' });
  } else {
    for (const it of s.items) {
      if (it.type === 'olive_tree' && Math.abs(it.x - 5.12) < 0.05) { it.x = 6.06; it.z = 8.04; }
      if (it.type === 'walnut_wall' && Math.abs(it.h - 2.16) < 0.02) it.h = 2.12;
      if (it.type === 'petal' && it.x > 6.5 && it.z < 3.5) { it.type = 'globe_flush'; it.w = 0.24; it.d = 0.24; it.h = 0.28; it.c1 = '#FFF8EC'; it.c2 = '#B08C4F'; }
      if (it.type === 'display' && it.c1 === 'wood_walnut') { it.c1 = 'walnut_architect'; it.c3 = 'walnut_architect'; }
    }
  }
  if (!s.items.some(it => it.type === 'kitchen_decor')) {
    const I = (type, x, z, rot = 0, o = {}) => { const d = CAT[type]; s.items.push(Object.assign({ id: uid('i'), type, x, z, rot, w: d.w, d: d.d, h: d.h, y: d.y || 0 }, itemDefaults(d), o)); };
    I('kitchen_decor', 0.26, 0.72, 90);
    I('olive_vase', 2.45, 0.28, 30, { y: 0.91, w: 0.28, d: 0.28, h: 0.36, c1: '#C5BBAE' });
  }
  s.reno = 5;
}
function renovatedState() {
  const s = defaultState(), S = s.settings, room = id => s.rooms.find(r => r.id === id);
  Object.assign(S, { trim: 'classic', skirting: '#F3F1EC', cornice: true, lamps: true, shadows: true, hour: 18.25, season: 'autumn' });
  Object.assign(room('r_living'), { floor: 'herring_walnut_dark', wall: 'paint_umber_taupe', panels: 'tall', colorDrench: true });
  Object.assign(room('r_dining'), { floor: 'herring_walnut_dark', wall: 'paint_greige_warm', panels: 'dado', colorDrench: true });
  Object.assign(room('r_entry'), { floor: 'herring_walnut_dark', wall: 'paint_greige_warm' });
  Object.assign(room('r_kitchen'), { floor: 'herring_walnut_dark', wall: 'paint_white' });
  Object.assign(room('r_bed1'), { floor: 'herring_walnut_dark', wall: 'limewash_marrakesh', ceil: 'paint_warm' });
  Object.assign(room('r_bed2'), { floor: 'herring_walnut_dark', wall: 'paint_beige' });
  const inside = (it, x0, x1, z0, z1) => it.x > x0 && it.x < x1 && it.z > z0 && it.z < z1;
  s.items = s.items.filter(it =>
    !inside(it, 3.6, 8.93, 4.23, 8.52) &&
    !inside(it, 3.6, 6.05, -0.1, 4.23) &&
    !inside(it, -0.1, 3.6, -0.1, 2.27) &&
    !inside(it, 6.05, 8.93, -0.1, 4.23)
  );
  const items = [], I = (type, x, z, rot = 0, o = {}) => { const d = CAT[type]; items.push(Object.assign({ id: uid('i'), type, x, z, rot, w: d.w, d: d.d, h: d.h, y: d.y || 0 }, itemDefaults(d), o)); };

  // ---- Stue (inside x 3.65–8.83, z 4.28–8.42; back wall toward Soverom 1 at z 4.28, window wall z 8.42)
  I('petal', 7.25, 6.05, 0, { style: 'flush', w: 0.62, h: 0.26 });
  I('rug', 7.25, 5.85, 0, { w: 3.0, d: 2.2, pat: 'chunky', c1: '#E3DBCD', c2: '#D3C9B7' });
  I('display', 6.13, 4.49, 0, { w: 0.58, d: 0.42, fill: 'decor', c1: 'walnut_architect', c2: 'walnut_architect', c3: 'walnut_architect' });
  I('sofa', 7.45, 4.75, 0, { w: 2.0, d: 0.92, c1: '#7A6856', c2: 'wood_walnut', c3: '#5F5C3E' });
  I('art', 7.45, 4.3, 0, { style: 'landscape', w: 1.2, h: 0.8, y: 1.24, c1: '#CFC7B4', c2: '#4E5A43', c3: '#8B6B3E' });
  I('sconce', 6.62, 4.36, 0); I('sconce', 8.28, 4.36, 0);
  I('display', 8.62, 5.75, 270, { w: 0.8, d: 0.42, fill: 'bar', c1: 'walnut_architect', c2: 'travertine', c3: 'walnut_architect' });
  I('tablelamp', 8.66, 6.0, 270, { y: 0.88, style: 'mushroom', c1: '#B08A4E', c2: '#94704A', w: 0.22, d: 0.22, h: 0.34 });
  I('coffee_block', 7.45, 5.85, 0, { decor: true });
  I('armchair', 5.95, 5.95, 90, { c1: '#85725F', c2: 'wood_walnut' }); I('side_drum', 6.05, 5.15, 0);
  I('armchair', 8.15, 6.75, 218, { c1: '#85725F', c2: 'wood_walnut' }); I('side_drum', 8.55, 7.45, 0, { h: 0.5 });
  I('tvbench', 3.86, 6.95, 90, { w: 1.8, d: 0.42, h: 0.5, c1: 'wood_walnut', c2: '#2a2a2a' }); I('tv', 3.87, 6.95, 90, { y: 0.5 });
  I('olive_tree', 6.06, 8.04, 25, { w: 0.72, d: 0.72, h: 1.72, c1: 'ceramic_speckle' });
  I('radiator', 7.6, 8.37, 180, { w: 1.8 }); I('curtain', 7.6, 8.36, 180, { w: 2.6, c1: '#E4DCCD' });

  // ---- Spisestue (inside x 3.65–5.99, z 0.0–4.18; Soverom 1 wall at x 5.99, kitchen opening in the wall at x 3.65)
  I('petal', 4.82, 2.0, 0, { style: 'pendant', w: 0.72, h: 0.62 });
  I('rug', 4.82, 2.0, 90, { w: 2.5, d: 1.75, pat: 'jute', c1: '#BDA785', c2: '#A08A68' });
  I('dining', 4.82, 2.0, 90, { w: 1.6, d: 0.9, style: 'soft', c1: 'wood_walnut' });
  I('olive_vase', 4.82, 2.0, 20, { y: 0.75, w: 0.34, d: 0.34, h: 0.46, c1: '#4E3F33' });
  for (const z of [1.62, 2.38]) { I('chair_uph', 4.27, z, 90); I('chair_uph', 5.37, z, 270); }
  I('sideboard_fluted', 5.765, 1.3, 270, { w: 1.8, decor: true });
  I('art', 5.97, 1.4, 270, { style: 'landscape', w: 1.15, h: 0.8, y: 1.25, c1: '#D3C6AE', c2: '#55603F', c3: '#8B6B3E' });
  I('lamp_ceramic', 5.78, 0.68, 270, { y: 0.8 });
  I('art', 3.67, 2.95, 90, { style: 'landscape', w: 0.5, h: 0.68, y: 1.3, c1: '#D8CDB8', c2: '#5D6448', c3: '#9C7B45' });
  I('olive_tree', 5.64, 3.84, 210, { w: 0.56, d: 0.56, h: 1.45, c1: 'ceramic_speckle' });
  I('radiator', 5.29, 0.05, 0, { w: 0.8, h: 0.42, y: 0.1 });

  // ---- Soverom 1 (Forslag 3: floating American walnut panel wall, 10 mm shadow gaps + brass inlay, 2850K LED halo, Marrakesh limewash)
  I('globe_flush', 7.38, 1.85, 0, { w: 0.24, d: 0.24, h: 0.28, c1: '#FFF8EC', c2: '#B08C4F' });
  I('walnut_wall', 8.81, 1.78, 270, { w: 3.30, h: 2.12, c1: 'walnut_architect', brass: true });
  I('sconce', 8.71, 0.64, 270, { y: 1.18, c1: '#FAF2E2', c2: '#B89452' });
  I('sconce', 8.71, 2.92, 270, { y: 1.18, c1: '#FAF2E2', c2: '#B89452' });
  I('bed_double', 7.765, 1.78, 270, { c1: '#F4F1EA', c2: '#B5A897', c3: '#D5CBBF', c4: '#5A614A' });
  I('nightstand_float', 8.62, 0.64, 270, { c1: 'walnut_architect' });
  I('nightstand_float', 8.62, 2.92, 270, { c1: 'walnut_architect' });
  I('rug', 7.32, 1.78, 90, { w: 2.5, d: 1.75, pat: 'chunky', c1: '#E5DDD0', c2: '#D4CBB8' });
  I('closet', 7.47, 3.89, 180, { w: 2.72, d: 0.58, c1: '#E8E2D8' });
  I('radiator', 7.16, 0.05, 0, { w: 1.0 });
  I('curtain', 7.16, 0.07, 0, { w: 1.75, c1: '#DDD4C5' });

  // ---- Kjøkken (inside x 0–3.55, z 0–2.22; window x 1.95–3.45 in the east wall z 0, opening to the dining room in the wall at x 3.55)
  const K = { c1: 'wood_walnut_mid', c2: 'quartz_white', front: 'flat', knob: 'none' };
  I('spots', 1.8, 1.1, 0);
  I('base', 0.3, 1.11, 90, { ...K, w: 2.22 });
  I('base', 0.8, 0.3, 0, { ...K, w: 0.4, style: 'drawers', n: 3 }); I('oven', 1.3, 0.3, 0, K);
  I('base', 1.9, 0.3, 0, { ...K, w: 0.6, style: 'drawers', n: 3 }); I('base', 2.525, 0.3, 0, { ...K, w: 0.65, style: 'drawers', n: 3 }); I('base', 3.2, 0.3, 0, { ...K, w: 0.7, style: 'drawers', n: 3 });
  I('sink', 1.05, 1.92, 180, { ...K, w: 0.9 }); I('dishwasher', 1.8, 1.92, 180, K); I('base', 2.225, 1.92, 180, { ...K, w: 0.25 });
  I('tall_cab', 2.65, 1.92, 180, { c1: K.c1, knob: 'none' }); I('tall_cab', 3.25, 1.92, 180, { c1: K.c1, knob: 'none' });
  const U = { c1: K.c1, front: 'flat', knob: 'none', cornice: false, h: 0.86 };
  I('upper', 0.175, 0.54, 90, { ...U, w: 0.38 }); I('upper', 0.175, 1.11, 90, { ...U, w: 0.76, glass: true }); I('upper', 0.175, 1.68, 90, { ...U, w: 0.38 });
  I('upper', 0.5, 0.175, 0, { ...U, w: 1.0 }); I('hood', 1.3, 0.175, 0, { c1: K.c1, h: 0.86 }); I('upper_open', 1.75, 0.175, 0, { c1: K.c1, w: 0.3, h: 0.86, cornice: false });
  I('upper', 0.6, 2.045, 180, { ...U, w: 1.2 }); I('upper', 1.775, 2.045, 180, { ...U, w: 1.15 });
  I('backsplash', 0.006, 1.11, 90, { w: 2.22, c1: 'tile_white_vert' }); I('backsplash', 1.175, 2.214, 180, { w: 2.35, c1: 'tile_white_vert' }); I('backsplash', 0.975, 0.006, 0, { w: 1.95, c1: 'tile_white_vert' });
  I('kitchen_decor', 0.26, 0.72, 90);
  I('olive_vase', 2.45, 0.28, 30, { y: 0.91, w: 0.28, d: 0.28, h: 0.36, c1: '#C5BBAE' });

  s.items = [...items, ...s.items]; // new lights first so they get the lamp slots
  s.reno = 5;
  return s;
}

// A separate, editable furnishing study. Leave surveyed, budgeted and saved designs intact.
const PALERMO_ID = 'palermo', PALERMO_NAME = 'Palermo · Mørk eik';
function palermoState() {
  const s = budgetState();
  for (const room of s.rooms) {
    if (room.id === 'r_bath') continue;
    room.floor = 'palermo';
    room.wall = ['r_living', 'r_bed1'].includes(room.id) ? 'limewash_sand' : 'paint_warm';
  }
  Object.assign(s.settings, { skirting: '#E6DDCD', season: 'spring', hour: 16.75, windowLight: true });
  const addItem = (type, x, z, rot, props = {}) => {
    const d = CAT[type];
    s.items.push({ id: uid('i'), type, x, z, rot, w: d.w, d: d.d, h: d.h, y: d.y || 0, ...itemDefaults(d), ...props });
  };
  // Keep the corner sofa and the surveyed clearances. Move the dining group
  // away from the balcony door and leave the kitchen opening accessible.
  s.items = s.items.filter(it => !(it.x > 3.6 && it.x < 6.05 && it.z >= 0 && it.z < 4.23 && it.type !== 'radiator')
    && !['shelf', 'footstool', 'tablelamp', 'coffee'].includes(it.type));
  for (const it of s.items) {
    if (it.type === 'sofa_l') Object.assign(it, { c1: '#BBA993', c3: '#6A6B45' });
    if (it.type === 'curtain') it.c1 = '#D4C7B3';
    if (it.type === 'rug' && it.z > 0) Object.assign(it, { pat: 'chunky', c1: '#DED3C2', c2: '#BBAE99' });
    if (it.type === 'rug' && it.x > 6 && it.z > 5) Object.assign(it, { x: 7.07, w: 3.05, d: 2.38 });
    if (it.type === 'bed_double') Object.assign(it, { c1: '#F4F0E9', c2: '#9D8872', c3: '#CEC0AB', c4: '#71725A' });
    if (it.type === 'nightstand') it.c1 = 'wood_walnut';
    if (it.type === 'closet') it.c1 = '#D8CFC2';
    if (it.type === 'art') Object.assign(it, { style: it.z > 4 ? 'fjord' : 'coast', w: it.z > 4 ? 1.65 : 1.2, h: .81, y: 1.15, c1: '#D3C6AE', c2: '#495339', c3: '#7B5F3F' });
    if (it.type === 'pendant') Object.assign(it, { w: .59, d: .59, h: .36, x: 6.21, z: 6.15, c1: '#DDD0B7' });
    if (it.type === 'tvbench' || it.type === 'sideboard') it.c1 = 'wood_walnut';
    if (it.type === 'desk') Object.assign(it, { c1: 'wood_oak', c2: '#D8D0BF' });
    if (it.type === 'lounger') Object.assign(it, it.x < 7
      ? { x: 5.87, z: -1.22, rot: 193 } : { x: 6.93, z: -.91, rot: 246 });
    if (it.type === 'side_table') Object.assign(it, { x: 6.99, z: -1.79 });
    if (it.type === 'rug_round' && it.z < 0) Object.assign(it, { x: 6.49, z: -1.19, w: 1.53, d: 1.53 });
    if (it.type === 'grill') Object.assign(it, { x: 4.04, z: -1.61, w: .96 });
  }
  addItem('art', 1.281, 7.71, 90, { style: 'coast', w: .64, h: .74, y: 1.16, c1: '#D9C69F', c2: '#465545', c3: '#604833' });
  addItem('olive_vase', 6.99, -1.79, 26, { y: .50, w: .26, d: .26, h: .34, c1: '#79503C' });
  addItem('coffee_block', 7.18, 6.05, 90, { w: 1.08, d: .63, h: .37 });
  addItem('lamp_ceramic', 8.61, 7.98, 270, { y: .85, w: .32, d: .32, h: .51 });
  addItem('olive_tree', 5.97, 7.97, 25, { w: .86, d: .85, h: 1.85 });
  addItem('sconce', 8.78, 6.85, 270, { y: 1.31 });
  addItem('petal', 4.82, 2.03, 0, { w: .62, d: .62, h: .72 });
  addItem('rug', 4.82, 2.03, 90, { w: 2.38, d: 1.72, pat: 'jute', c1: '#B8A78C', c2: '#958069' });
  addItem('dining', 4.82, 2.03, 90, { w: 1.53, d: .82, style: 'soft', c1: 'wood_walnut', decor: false });
  addItem('olive_vase', 4.82, 2.03, 20, { y: .75, w: .34, d: .34, h: .46, c1: '#685745' });
  for (const z of [1.68, 2.38]) {
    addItem('chair_uph', 4.27, z, 90);
    addItem('chair_uph', 5.37, z, 270);
  }
  addItem('olive_tree', 5.64, 3.84, 210, { w: .56, d: .56, h: 1.45 });
  addItem('art', 5.97, 1.4, 270, { style: 'landscape', w: 1.15, h: .8, y: 1.25, c1: '#D3C6AE', c2: '#55603F', c3: '#8B6B3E' });
  for (const z of [.48, 2.92]) addItem('lamp_ceramic', 8.645, z, 270, { y: .55, w: .29, d: .29, h: .46 });
  return s;
}
