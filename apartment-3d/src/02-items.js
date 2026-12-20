// ---------- furniture & fixtures: parametric builders ----------
// Local frame: footprint centred on origin, back at -d/2, front at +d/2, floor at y = 0. Sizes in metres, real-world defaults.
const CAT = {};
const CATS = ['Living', 'Dining', 'Bedroom', 'Kitchen', 'Bath', 'Outdoor', 'Decor', 'Structure'];
function def(type, o) { CAT[type] = Object.assign({ type, colors: [], params: [], wallSnap: false, y: 0 }, o); }
const META = new Set(['type', 'name', 'cat', 'sub', 'rooms', 'tags', 'brand', 'url', 'chaise', 'chaiseW', 'extW', 'colors', 'params', 'wallSnap', 'build', 'hang', 'lamp', 'y', 'w', 'd', 'h']);
function itemDefaults(d) { const o = {}; for (const k in d) if (!META.has(k)) o[k] = d[k]; return o; }
const G = () => new THREE.Group();
const LAMPS_ON = { v: false };
const isHex = c => typeof c === 'string' && c[0] === '#';
function shadeMat(c, double = true) {
  const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.9, sheen: 0.4, sheenColor: new THREE.Color('#ffffff'), side: double ? THREE.DoubleSide : THREE.FrontSide, transmission: 0 });
  if (LAMPS_ON.v) { m.emissive = new THREE.Color('#ffd19a'); m.emissiveIntensity = 1.65; }
  m.envMapIntensity = ENV_I.v; return m;
}
const woodOr = (c, r = 0.5) => isHex(c) ? mat(c, r) : getMat(c);
const BLACKM = mat('#1d1e21', 0.42, 0.55), BRASS = mat('#b8955c', 0.3, 0.9), CHROME = mat('#dfe3e6', 0.1, 1);
const PORC = new THREE.MeshPhysicalMaterial({ color: '#fbfbf9', roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.08 }); MATC.set('porcelain', PORC);
const OPAL = new THREE.MeshPhysicalMaterial({ color: '#f6f2ea', roughness: 0.35, transmission: 0, emissive: '#000000' }); MATC.set('opal', OPAL);

// ---------- door and front textures: routed kitchen doors, panel doors, wardrobe frames, leaded glass ----------
function frontMat(kind, w, h, color) {
  const key = `f|${kind}|${w.toFixed(2)}|${h.toFixed(2)}|${color}`;
  if (MATC.has(key)) return MATC.get(key);
  const ppm = 520, cw = clamp(Math.round(w * ppm), 16, 1280), ch = clamp(Math.round(h * ppm), 16, 1280), sx = cw / w, sy = ch / h;
  const cv = mkCanvas(cw, ch), g = cv.getContext('2d'), X = v => v * sx, Y = v => v * sy;
  g.fillStyle = color; g.fillRect(0, 0, cw, ch);
  const groove = path => { g.lineJoin = 'round'; g.save(); g.translate(1.6, 1.8); g.strokeStyle = 'rgba(0,0,0,.24)'; g.lineWidth = 5; path(); g.stroke(); g.restore(); g.save(); g.translate(-1.2, -1.2); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2.5; path(); g.stroke(); g.restore(); };
  const rrect = (x0, y0, x1, y1, r) => () => { g.beginPath(); g.roundRect(X(x0), Y(y0), X(x1 - x0), Y(y1 - y0), r); };
  const cath = (m, arch, wave) => () => { // cathedral outline: arched top with shoulders, wavy bottom (as on the kitchen doors)
    const x0 = X(m), x1 = X(w - m), y0 = Y(m), y1 = Y(h - m), cx = (x0 + x1) / 2, a = Y(arch), wv = Y(wave);
    g.beginPath(); g.moveTo(x0, y1 - wv * 0.15); g.lineTo(x0, y0 + a);
    g.bezierCurveTo(x0 + (cx - x0) * 0.04, y0 + a * 0.2, cx - (cx - x0) * 0.62, y0, cx, y0);
    g.bezierCurveTo(cx + (x1 - cx) * 0.62, y0, x1 - (x1 - cx) * 0.04, y0 + a * 0.2, x1, y0 + a);
    g.lineTo(x1, y1 - wv * 0.15);
    g.bezierCurveTo(x1 - (x1 - cx) * 0.3, y1 + wv * 0.15, cx + (x1 - cx) * 0.4, y1 - wv, cx, y1 - wv);
    g.bezierCurveTo(cx - (cx - x0) * 0.4, y1 - wv, x0 + (cx - x0) * 0.3, y1 + wv * 0.15, x0, y1 - wv * 0.15);
    g.closePath();
  };
  const raised = (x0, y0, x1, y1) => { // raised panel, light from the top left
    const a = X(x0), b = Y(y0), c = X(x1), d = Y(y1), bv = 9;
    const gr = g.createLinearGradient(a, b, c, d); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(0,0,0,.05)'); g.fillStyle = gr; g.fillRect(a + bv, b + bv, c - a - 2 * bv, d - b - 2 * bv);
    g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.moveTo(a, b); g.lineTo(c, b); g.lineTo(c - bv, b + bv); g.lineTo(a + bv, b + bv); g.lineTo(a + bv, d - bv); g.lineTo(a, d); g.fill();
    g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.moveTo(c, b); g.lineTo(c, d); g.lineTo(a, d); g.lineTo(a + bv, d - bv); g.lineTo(c - bv, d - bv); g.lineTo(c - bv, b + bv); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 1.5; g.strokeRect(a, b, c - a, d - b);
  };
  if (kind === 'cath') { if (w >= 0.3) groove(cath(0.055, Math.min(0.045, h * 0.065), Math.min(0.04, h * 0.06))); else groove(rrect(0.04, 0.05, w - 0.04, h - 0.05, 10)); }
  else if (kind === 'drawer') groove(rrect(0.035, Math.min(0.03, h * 0.18), w - 0.035, h - Math.min(0.03, h * 0.18), 8));
  else if (kind === 'glass') {
    const path = cath(0.065, Math.min(0.05, h * 0.07), Math.min(0.045, h * 0.065));
    g.save(); path(); g.clip();
    const gr = g.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, '#6a6655'); gr.addColorStop(0.5, '#4d4a3e'); gr.addColorStop(1, '#3a3830'); g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
    for (const f of [0.36, 0.66]) { g.fillStyle = 'rgba(232,214,160,.6)'; g.fillRect(0, ch * f, cw, 5); for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(240,240,236,${0.35 + 0.1 * (i % 3)})`; g.fillRect(cw * (0.1 + i * 0.14), ch * f - 30, cw * 0.08, 30); } }
    const sh = g.createLinearGradient(0, 0, cw, ch); sh.addColorStop(0, 'rgba(255,255,255,.18)'); sh.addColorStop(0.4, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = 'rgba(250,250,247,.85)'; g.lineWidth = 3;
    for (const f of [1 / 3, 2 / 3]) { g.beginPath(); g.moveTo(cw * f, 0); g.lineTo(cw * f, ch); g.stroke(); g.beginPath(); g.moveTo(0, ch * f); g.lineTo(cw, ch * f); g.stroke(); }
    g.fillStyle = '#fff'; for (const fx of [1 / 3, 2 / 3]) for (const fy of [1 / 3, 2 / 3]) { g.beginPath(); g.arc(cw * fx, ch * fy, 5, 0, 7); g.fill(); }
    g.restore(); groove(path);
  }
  else if (kind === 'fluted') { // vertical reeds over straight grain
    plankFill(g, 0, 0, cw, ch, color, rng(strHash(key)), false, 0, false);
    const n = Math.max(4, Math.round(w / 0.026)), pw = cw / n;
    for (let i = 0; i < n; i++) { const x0 = i * pw, gr = g.createLinearGradient(x0, 0, x0 + pw, 0); gr.addColorStop(0, 'rgba(0,0,0,.34)'); gr.addColorStop(0.2, 'rgba(255,255,255,.08)'); gr.addColorStop(0.45, 'rgba(255,255,255,.16)'); gr.addColorStop(0.8, 'rgba(0,0,0,.06)'); gr.addColorStop(1, 'rgba(0,0,0,.36)'); g.fillStyle = gr; g.fillRect(x0, 0, pw, ch); }
  }
  else if (kind === 'panel3') { const m = 0.11; for (const [lo, hi] of [[0.58, 0.92], [0.34, 0.52], [0.07, 0.28]]) raised(m, h * (1 - hi), w - m, h * (1 - lo)); }
  else if (kind === 'panel1') raised(0.06, 0.06, w - 0.06, h - 0.06);
  else if (kind === 'frame3') { const m = 0.07, s = (h - 2 * m) / 3; for (let i = 0; i < 3; i++) groove(rrect(m, m + i * s + 0.01, w - m, m + (i + 1) * s - 0.01, 2)); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  const bt = new THREE.CanvasTexture(cv); bt.anisotropy = maxAniso;
  const mm = new THREE.MeshStandardMaterial({ map: t, bumpMap: kind === 'glass' ? null : bt, bumpScale: 0.008, roughness: kind === 'glass' ? 0.12 : 0.42 }); mm.envMapIntensity = ENV_I.v; MATC.set(key, mm); return mm;
}
// Bake the narrow shadow at the joint into each panel. The bevels, rails
// and centre all batch under a single finish regardless of cabinet size.
function shakerPanel(g, w, h, t, x, y, z, finish, inset) {
  const key = 'shaker|' + finish.uuid;
  if (!MATC.has(key)) {
    const m = finish.clone();
    m.vertexColors = true;
    MATC.set(key, m);
  }
  let panel;
  if (inset) {
    const plane = new THREE.PlaneGeometry(w, h, 3, 3);
    const p = plane.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (i % 4 === 1 || i % 4 === 2) p.setX(i, Math.sign(p.getX(i)) * (w / 2 - .012));
      if (i >= 4 && i < 12) p.setY(i, Math.sign(p.getY(i)) * (h / 2 - .012));
    }
    if (hasTex(finish)) worldUV(plane, true);
    panel = new THREE.Mesh(plane.toNonIndexed(), MATC.get(key));
    panel.position.set(x, y + h / 2, z + t / 2);
    g.add(panel);
  } else panel = bx(g, w, h, t, x, y, z, MATC.get(key), { r: .002, vgrain: h > w });
  const geo = panel.geometry, pos = geo.attributes.position;
  const shade = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const edge = Math.min(w / 2 - Math.abs(pos.getX(i)), h / 2 - Math.abs(pos.getY(i)));
    const v = inset ? .52 + .37 * Math.min(1, edge / .01) : .49 + .51 * Math.min(1, edge / .0018);
    shade.fill(v, i * 3, i * 3 + 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  return panel;
}
// a door/drawer front with its pattern on the +z face (and -z when both = true); softened edges
function front(g, w, h, t, x, y, z, color, kind = 'flat', both = false) {
  const side = isHex(color) ? mat(color, 0.42) : getMat(color);
  if (kind === 'shaker' && Math.min(w, h) > .145) {
    // Recessed centre panel and four rails catch the actual light. They
    // share a finish, so batchParts merges the whole set in each cabinet.
    const rail = Math.min(.058, w * .22, h * .24);
    for (const s of [-1, 1]) {
      shakerPanel(g, rail, h, t, x + s * (w - rail) / 2, y, z, side);
      shakerPanel(g, w - 2 * rail, rail, t, x, y + (s > 0 ? h - rail : 0), z, side);
    }
    return shakerPanel(g, w - 2 * rail, h - 2 * rail, t - .007, x, y + rail, z - .0035, side, true);
  }
  const fm = !isHex(color) || kind === 'flat' ? side : frontMat(kind, w, h, color);
  const geo = new RoundedBoxGeometry(w, h, t, 2, Math.min(0.003, t / 2 - 1e-4));
  if (!isHex(color)) worldUV(geo, true);
  // RoundedBoxGeometry emits six contiguous, equally sized face groups in ±X, ±Y, ±Z order.
  const face = geo.groups[0].count;
  geo.clearGroups();
  if (side !== fm) {
    geo.addGroup(0, 4 * face, 0);
    geo.addGroup(4 * face, (both ? 2 : 1) * face, 1);
    if (!both) geo.addGroup(5 * face, face, 0);
  }
  const me = new THREE.Mesh(geo, side === fm ? side : [side, fm]); me.position.set(x, y + h / 2, z); g.add(me);
  if (!isHex(color) && kind !== 'flat') { const p = bx(g, w - 0.12, h - 0.12, 0.008, x, y + 0.06, z + t / 2, side, { r: 0.003, vgrain: true }); p.userData.ns = true; }
  return me;
}
const KNOB = (() => { const g = lathe([[0, 0], [0.005, 0], [0.005, 0.012], [0.012, 0.017], [0.015, 0.024], [0.013, 0.029], [0, 0.031]], 20); g.rotateX(Math.PI / 2); return g; })();
function handle(g, type, x, y, z, w, horiz, m = STEEL, len = 0.2) {
  if (type === 'none') return;
  if (type === 'bar') {
    const L = horiz ? Math.min(0.42, w * 0.6) : len, bar = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, L, 14), m);
    if (horiz) bar.rotation.z = Math.PI / 2; bar.position.set(x, y, z + 0.03); g.add(bar);
    for (const s of [-1, 1]) { const so = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 10), m); so.rotation.x = Math.PI / 2; so.position.set(x + (horiz ? s * L * 0.42 : 0), y + (horiz ? 0 : s * L * 0.42), z + 0.015); g.add(so); }
    return;
  }
  const k = new THREE.Mesh(KNOB, m); k.position.set(x, y, z); g.add(k);
}
const cabinetMetal = kind => kind === 'shaker' ? mat('#817566', .31, .82) : STEEL;
// doors or drawers across a cabinet front. o: { kind, knob, upper, z }
function cabinetFronts(g, w, h, d, y, c, n, drawers, o = {}) {
  const kind = o.kind || 'flat', z = o.z ?? d / 2, knob = o.knob || 'knob';
  if (drawers) {
    const dh = h / drawers;
    for (let i = 0; i < drawers; i++) {
      const yy = y + i * dh + .002;
      front(g, w - .004, dh - .004, .019, 0, yy, z, c, kind === 'cath' ? 'drawer' : kind);
      const dy = kind === 'shaker' ? dh - Math.min(.034, dh * .15) : dh * (knob === 'bar' ? .78 : .6);
      handle(g, knob, 0, yy + dy, z + .0095, w, true, cabinetMetal(kind));
    }
    return;
  }
  const dw = w / n;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + dw * (i + 0.5), s = n === 1 ? 1 : (i % 2 ? -1 : 1);
    front(g, dw - 0.004, h - 0.004, 0.019, x, y + 0.002, z, c, kind);
    const edge = Math.min(h / 2, knob === 'bar' ? .148 : .07);
    const stile = kind === 'shaker' ? Math.min(.031, dw * .12) : .045;
    handle(g, knob, x + s * (dw / 2 - stile), y + (o.upper ? edge : h - edge), z + .0095, dw, false,
      cabinetMetal(kind), Math.min(.19, h * .77));
  }
}

// ---------- seating ----------
function cushion(g, w, h, d, x, y, z, m, r = 0.06) { return bx(g, w, h, d, x, y, z, m, { r: Math.min(r, h / 2 - 0.002), seg: 2 }); }

// Bake the darker cloth at seams and compression points into the vertices. Share
// the same vertex-colour variant as the imported upholstery, including its maps.
function sewnMesh(g, geo, m, shade, x, y, z, double = false) {
  const key = (double ? 'drape|' : 'vc|') + m.uuid;
  if (!MATC.has(key)) {
    const cloth = m.clone();
    cloth.vertexColors = true;
    if (double) cloth.side = THREE.DoubleSide;
    MATC.set(key, cloth);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, MATC.get(key));
  mesh.position.set(x, y, z);
  g.add(mesh);
  return mesh;
}

// Indexed upholstery shell. Side rings form two narrow rolled seams. The face
// grid passes through the actual tuft centres so each pad needs just one mesh.
function sofaPad(g, w, h, d, x, y, z, m, upright = false) {
  if (Math.min(w, h, d) < .13) return cushion(g, w, h, d, x, y, z, m);
  const span = upright ? h : d, depth = upright ? d : h;
  const columns = clamp(Math.round(w / .22), 2, 5);
  const count = upright ? 4 * columns : 8;
  const geo = worldUV(new THREE.BoxGeometry(w, span, depth, count, 8, 8));
  const pos = geo.attributes.position, shade = [], seams = new Map();
  const inset = [.002, .001, 0, .006, .029], profile = [0, .43, .51, .71, 1];
  for (let i = 0; i < pos.count; i++) {
    const a = pos.getX(i), b = pos.getY(i), c = pos.getZ(i);
    const u = a * 2 / w, v = b * 2 / span, t = c * 2 / depth;
    // Adjacent box faces have split UVs. Keep a smooth normal across the joins.
    const ix = Math.round((u + 1) * count / 2), iy = Math.round((v + 1) * 4), iz = Math.round((t + 1) * 4);
    if ((ix === 0 || ix === count) + (iy === 0 || iy === 8) + (iz === 0 || iz === 8) >= 2) {
      const key = (ix * 9 + iy) * 9 + iz;
      if (!seams.has(key)) seams.set(key, []);
      seams.get(key).push(i);
    }
    const ring = Math.round(Math.abs(t) * 4);
    const u2 = u * u, v2 = v * v, loft = (1 - u2) * (1 - v2);
    const taper = inset[ring], edge = profile[ring];
    const px = a - u * (taper + .014 * v2 ** 4);
    const py = b - v * (taper + .014 * u2 ** 4);
    let tuftDepth = 0;
    if (upright && t > .99) {
      const column = (u + 1) * columns / 2;
      const dx = (column - Math.floor(column) - .5) * w / columns;
      const dy = (Math.abs(v) - .5) * span / 2;
      tuftDepth = Math.exp(-(dx * dx + dy * dy) / .0014);
    }
    const pz = Math.sign(c) * edge * (depth / 2 - .014 * (1 - loft)) - .014 * tuftDepth;
    pos.setXYZ(i, px, py, pz);
    const occlusion = .82 + .18 * loft - .32 * tuftDepth - (ring === 1 ? .21 : 0);
    shade.push(occlusion, occlusion, occlusion);
  }
  const mesh = sewnMesh(g, geo, m, shade, x, y + h / 2, z);
  const normal = geo.attributes.normal, average = new THREE.Vector3(), tmp = new THREE.Vector3();
  for (const indices of seams.values()) {
    average.set(0, 0, 0);
    for (const i of indices) average.add(tmp.fromBufferAttribute(normal, i));
    average.normalize();
    for (const i of indices) normal.setXYZ(i, average.x, average.y, average.z);
  }
  if (!upright) mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

function pillow(g, w, h, t, x, y, z, m, rx = 0, rz = 0, ry = 0) {
  const geo = pillowGeo(w, h, t, 14), pos = geo.attributes.position, shade = [];
  const phase = (x + z) * 13;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) * 2 / w, v = pos.getY(i) * 2 / h, puff = pos.getZ(i) * 2 / t;
    const along = Math.sin(14 * u + 3 * v + phase), across = Math.cos(16 * v - u * 2 + phase);
    const crease = (along * v ** 4 + across * u ** 4) * Math.abs(puff);
    // Both sides meet at the same gathered edge. The upper hem dips under its own weight.
    const sag = Math.max(0, v) ** 3 * Math.exp(-8 * u * u);
    pos.setY(i, pos.getY(i) - h * (.065 * sag + .008 * along * v * v));
    pos.setZ(i, pos.getZ(i) * (1 + .24 * crease) + t * .036 * (along + across));
    const occlusion = .73 + .27 * Math.min(1, Math.abs(puff) * 2) + .1 * crease;
    shade.push(occlusion, occlusion, occlusion);
  }
  const me = sewnMesh(g, geo, m, shade, x, y + h / 2, z);
  me.rotation.set(rx, ry, rz, 'YXZ');
  return me;
}
function tuft(g, m, x0, x1, y0, y1, z, nx, ny, parent) { const geo = new THREE.SphereGeometry(0.009, 10, 8); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const b = new THREE.Mesh(geo, m); b.position.set(x0 + (x1 - x0) * (i + 0.5) / nx + (j % 2 ? (x1 - x0) / nx / 2 * 0 : 0), y0 + (y1 - y0) * (j + 0.5) / ny, z); b.scale.z = 0.5; (parent || g).add(b); } }
function woodLegs(g, w, d, h, m, inset = 0.05) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, 0.018, 0.012, h, sx * (w / 2 - inset), 0, sz * (d / 2 - inset), m, 16); }
function backCushion(g, f, w, h, x, y, z, rot, rotY = 0) {
  const pad = sofaPad(g, w, h, .16, 0, 0, 0, f, true);
  pad.rotation.set(rot, rotY, 0, 'YXZ');
  pad.position.applyQuaternion(pad.quaternion).add(new THREE.Vector3(x, y, z));
  return pad;
}
function sofa(p) {
  const g = G(), f = fab(p.c1), l = woodOr(p.c2), { w, d, h } = p, arm = 0.14, leg = 0.13;
  cushion(g, w, 0.2, d, 0, leg, 0, f, 0.025);
  cushion(g, w, h - leg - 0.02, 0.17, 0, leg, -d / 2 + 0.085, f, 0.05);
  for (const s of [-1, 1]) { cushion(g, arm, 0.6 - leg, d, s * (w / 2 - arm / 2), leg, 0, f, 0.06); }
  const n = Math.max(1, Math.round((w - 2 * arm) / 0.62)), cw = (w - 2 * arm) / n, sy = leg + 0.2;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + arm + cw * (i + 0.5);
    sofaPad(g, cw - 0.012, 0.15, d - 0.2, x, sy, 0.09, f);
    backCushion(g, f, cw - 0.02, h - sy - 0.18, x, sy + 0.13, -d / 2 + 0.24, -0.12);
  }
  woodLegs(g, w, d, leg, l);
  if (p.c3 && w > 1.2) { const pm = fab(p.c3, 'velvet'); for (const s of [-1, 1]) pillow(g, 0.42, 0.39, 0.18, s * (w / 2 - arm - 0.3), sy + 0.13, -d / 2 + 0.42, pm, -0.32, s * 0.1); }
  return g;
}

// Folded linen draped from the arm onto the seat. Distances run inward from
// the outside of the arm, keeping the throw within the sofa's footprint.
function sofaThrow(g, w, d) {
  const path = [[.012, .587], [.03, .599], [.085, .605], [.132, .585], [.157, .555],
    [.174, .514], [.202, .493], [.24, .483], [.31, .487], [.42, .482], [.46, .485], [.47, .479]];
  const n = 24, geo = new THREE.PlaneGeometry(1, 1, n, path.length - 1);
  const { position, uv } = geo.attributes, shade = [];
  let along = 0;
  for (let j = 0; j < path.length; j++) {
    const [inset, height] = path[j];
    if (j) along += Math.hypot(inset - path[j - 1][0], height - path[j - 1][1]);
    for (let i = 0; i <= n; i++) {
      const k = j * (n + 1) + i, u = 1 - i / n;
      const fold = .5 + .27 * Math.sin(23 * u + 3 * along) + .22 * Math.sin(39 * u - 4 * along);
      const depth = d / 2 - .06 - u * Math.min(.315, d - .63) - along * .04;
      position.setXYZ(k, w / 2 - inset - .012 * fold, height + .02 * fold, depth);
      uv.setXY(k, u * .37, along);
      const tone = .7 + .3 * fold - (j === path.length - 2 || i === 1 || i === n - 1 ? .19 : 0);
      shade.push(tone, tone, tone);
    }
  }
  sewnMesh(g, geo, fab('#DED1BD', 'linen'), shade, 0, 0, 0, true);
}

function sofaL(p) {
  const g = G(), f = fab(p.c1), l = woodOr(p.c2), { w, d, h } = p, cl = Math.max(p.cl || 1.8, d + 0.5), arm = 0.14, leg = 0.13, bk = 0.17;
  const x0 = -w / 2, z0 = -d / 2, sy = leg + 0.2;
  const sectional = p.c3 && w > d + .55 && heroClone('sectional', {
    slot_c1: f, slot_c2: l, slot_c3: fab(p.c3, 'velvet'), slot_throw: fab('#DED1BD', 'linen')
  });
  if (sectional) {
    // Keep the corner square while stretching each run from its 95 cm joint.
    sectional.traverse(part => {
      if (!part.isMesh) return;
      const sx = part.name.startsWith('Long_') ? (w - d) / 1.9 : d / .95;
      const sz = part.name.startsWith('Return_') ? (cl - d) / 1.15 : d / .95;
      part.scale.set(sx, h / .78, sz);
      part.position.set(d - .95 * sx, 0, d - .95 * sz);
    });
    sectional.position.set(x0, 0, z0);
    g.add(sectional);
    if (p.side === 'R') g.scale.x = -1;
    return g;
  }
  cushion(g, w, 0.2, d, 0, leg, 0, f, 0.025); cushion(g, d, 0.2, cl - d + 0.02, x0 + d / 2, leg, z0 + d + (cl - d) / 2 - 0.01, f, 0.025);
  cushion(g, w, h - leg - 0.02, bk, 0, leg, z0 + bk / 2, f, 0.05); cushion(g, bk, h - leg - 0.02, cl, x0 + bk / 2, leg, z0 + cl / 2, f, 0.05);
  cushion(g, arm, 0.6 - leg, d, w / 2 - arm / 2, leg, 0, f, 0.06); cushion(g, d, 0.6 - leg, arm, x0 + d / 2, leg, z0 + cl - arm / 2, f, 0.06);
  const mainS = x0 + d, mainL = w / 2 - arm - mainS, n = Math.max(1, Math.round(mainL / 0.62));
  for (let i = 0; i < n; i++) {
    const x = mainS + mainL / n * (i + 0.5);
    sofaPad(g, mainL / n - 0.012, 0.15, d - bk - 0.02, x, sy, bk / 2, f);
    backCushion(g, f, mainL / n - 0.02, h - sy - 0.18, x, sy + 0.13, z0 + bk + 0.07, -0.12);
  }
  const cornerX = x0 + (d + bk) / 2;
  sofaPad(g, d - bk - 0.012, 0.15, d - bk - 0.02, cornerX, sy, bk / 2, f);
  backCushion(g, f, d - bk - 0.04, h - sy - 0.18, cornerX, sy + 0.13, z0 + bk + 0.07, -0.12);
  const retS = z0 + d, retL = cl - d - arm, m2 = Math.max(1, Math.round(retL / 0.62));
  for (let i = 0; i < m2; i++) {
    const z = retS + retL / m2 * (i + .5);
    sofaPad(g, d - bk - .02, .15, retL / m2 - .012, cornerX, sy, z, f);
    backCushion(g, f, retL / m2 - .02, h - sy - .18, x0 + bk + .07, sy + .13, z, -.12, Math.PI / 2);
  }
  woodLegs(g, w, d, leg, l); cy(g, 0.018, 0.012, leg, x0 + 0.05, 0, z0 + cl - 0.05, l, 16); cy(g, 0.018, 0.012, leg, x0 + d - 0.05, 0, z0 + cl - 0.05, l, 16);
  if (p.c3) {
    const pm = fab(p.c3, 'velvet');
    pillow(g, .43, .38, .17, mainS + mainL - .34, sy + .12, z0 + .42, pm, -.31, -.09, -.16);
    pillow(g, .45, .40, .18, x0 + .42, sy + .12, z0 + d + .25, pm, -.27, .12, Math.PI / 2);
    pillow(g, .44, .36, .16, mainS + .31, sy + .13, z0 + .43, pm, -.38, .07, .24);
    if (mainL > .85 && d >= .85) sofaThrow(g, w, d);
  }
  if (p.side === 'R') g.scale.x = -1;
  return g;
}
function table(p, round) {
  const g = G(), m = woodOr(p.c1, 0.45), l = woodOr(p.c2 || p.c1, 0.45), { w, d, h } = p;
  if (round) {
    const r = w / 2, top = lathe([[0, h - 0.035], [r - 0.012, h - 0.035], [r, h - 0.028], [r, h - 0.008], [r - 0.008, h], [0, h]], 64); if (hasTex(m)) worldUV(top); g.add(new THREE.Mesh(top, m));
    const ped = lathe([[0.02, 0], [Math.min(0.26, r * 0.55), 0], [Math.min(0.26, r * 0.55), 0.015], [0.06, 0.04], [0.035, 0.12], [0.03, h - 0.1], [0.06, h - 0.045], [0, h - 0.035]], 40); if (hasTex(l)) worldUV(ped, true); g.add(new THREE.Mesh(ped, l));
  } else if (p.style === 'soft') {
    slab(g, w, d, 0.034, 0, h - 0.034, 0, m, 0.14, 0.008);
    bx(g, w - 0.36, 0.06, d - 0.3, 0, h - 0.094, 0, l, { r: 0.004 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const lg = cy(g, 0.028, 0.016, h - 0.034, sx * (w / 2 - 0.15), 0, sz * (d / 2 - 0.13), l, 16); lg.rotation.z = -sx * 0.035; lg.rotation.x = sz * 0.035; }
  } else {
    slab(g, w, d, 0.032, 0, h - 0.032, 0, m, 0.035, 0.006);
    for (const s of [-1, 1]) { bx(g, w - 0.2, 0.07, 0.022, 0, h - 0.105, s * (d / 2 - 0.08), l, { r: 0.004 }); bx(g, 0.022, 0.07, d - 0.2, s * (w / 2 - 0.08), h - 0.105, 0, l, { r: 0.004 }); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) sqLeg(g, 0.05, 0.03, h - 0.032, sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.08), l);
  }
  return g;
}
function chair(p) { // dining chair: tapered legs, upholstered seat, curved top rail and spindles (as in the dining room)
  const g = G(), m = woodOr(p.c1, 0.45), s = fab(p.c2), { w, d, h } = p, sh = 0.43, back = -d / 2 + 0.03, lean = 0.08;
  bx(g, w, 0.04, d - 0.03, 0, sh - 0.04, 0.005, m, { r: 0.008 });
  cushion(g, w - 0.03, 0.045, d - 0.07, 0, sh - 0.005, 0.02, s, 0.02);
  for (const sx of [-1, 1]) {
    sqLeg(g, 0.036, 0.026, sh - 0.04, sx * (w / 2 - 0.025), 0, d / 2 - 0.035, m);
    const post = sqLeg(g, 0.032, 0.03, h, sx * (w / 2 - 0.025), 0, back, m); post.rotation.x = -lean * 0.5; post.position.z = back - Math.sin(lean * 0.5) * h / 2;
  }
  const railGeo = new THREE.BoxGeometry(w - 0.02, 0.065, 0.022, 16, 1, 1), rp = railGeo.attributes.position;
  for (let i = 0; i < rp.count; i++) { const x = rp.getX(i); rp.setZ(i, rp.getZ(i) - 0.05 * (x / (w / 2)) * (x / (w / 2)) * -1 - 0.05); }
  railGeo.computeVertexNormals(); if (hasTex(m)) worldUV(railGeo); const rail = new THREE.Mesh(railGeo, m); rail.position.set(0, h - 0.04, back - lean * 0.45 + 0.05); g.add(rail);
  for (let i = 0; i < 5; i++) { const x = -w / 2 + 0.07 + i * (w - 0.14) / 4, sp = cy(g, 0.009, 0.009, h - sh - 0.08, x, sh + 0.02, back - 0.005, m, 10); sp.rotation.x = -lean * 0.45; sp.position.z = back + (0.05 * (x / (w / 2)) ** 2 - 0.036) / 2; }
  return g;
}
// ---------- lamps ----------
function lampShade(g, rTop, rBot, hgt, y, c) { const geo = lathe([[rBot, 0], [rTop, hgt]], 48); const me = new THREE.Mesh(geo, shadeMat(c)); me.position.y = y; g.add(me); const rim = new THREE.Mesh(new THREE.TorusGeometry(rBot, 0.003, 6, 48), mat('#d8d4cc', 0.5)); rim.rotation.x = Math.PI / 2; rim.position.y = y; g.add(rim); const rim2 = rim.clone(); rim2.geometry = new THREE.TorusGeometry(rTop, 0.003, 6, 48); rim2.position.y = y + hgt; g.add(rim2); return me; }
// ---------- beds & storage ----------
function bed(p) {
  const g = G(), base = fab(p.c2), { w, d, h } = p;
  cushion(g, w, 0.27, d - 0.1, 0, 0.05, 0.05, base, 0.03); woodLegs(g, w - 0.04, d - 0.2, 0.05, BLACKM, 0.06);
  const sheets = fab('#F5F2EB', 'linen'), linen = fab(p.c1, 'linen'), blanket = fab(p.c4 || '#5A614A');
  cushion(g, w - 0.02, 0.22, d - 0.13, 0, 0.31, 0.055, sheets, 0.06);
  const duvet = duvetGeo(w, d * .68, .17, strHash(p.id || 'bed'));
  const pos = duvet.attributes.position, shade = [], center = d * .16 - .03;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const loft = Math.max(0, 1 - (x * 2 / w) ** 2) * Math.max(0, 1 - (z / (d * .34)) ** 2);
    const drop = Math.max(0, -pos.getY(i));
    pos.setY(i, pos.getY(i) + .026 * loft);
    const drape = Math.max(0, Math.abs(x) - w / 2);
    pos.setX(i, x - Math.sign(x) * drape * (.4 + .11 * Math.sin(22 * z + x)));
    const occlusion = .92 + .08 * loft - drop;
    shade.push(occlusion, occlusion, occlusion);
  }
  sewnMesh(g, duvet, linen, shade, 0, .55, center, true);
  const fold = cushion(g, w + .03, .06, .22, 0, .55, d / 2 - d * .68 + .06, linen, .026);
  fold.rotation.x = .05;
  // Follow the duvet grid to keep the throw in contact even on a resized bed.
  const n = Math.round(Math.sqrt(pos.count)), start = Math.floor(n * .49), rows = Math.floor(n * .3);
  const cover = new THREE.PlaneGeometry(1, 1, n - 1, rows), tones = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i < n; i++) {
    const index = (start + j) * n + i, k = j * n + i;
    const x = pos.getX(index), y = pos.getY(index), z = pos.getZ(index);
    const roll = Math.sin(x * 18 + z * 11) * .003 + Math.sin(j / rows * Math.PI) * .006;
    const overhang = Math.max(0, Math.abs(x) - w / 2);
    cover.attributes.position.setXYZ(k, x + Math.sign(x) * overhang * .4, y + .009 + roll, z);
    cover.attributes.uv.setXY(k, i * (w + .34) / (n - 1), z);
    const tint = (j === 1 || j === rows - 1 ? .79 : .96) + roll * 6;
    tones.push(tint, tint, tint);
  }
  sewnMesh(g, cover, blanket, tones, 0, .55, center, true);
  const pn = w > 1.2 ? 2 : 1, pw = w > 1.2 ? (w - 0.2) / 2 : w - 0.16;
  for (let i = 0; i < pn; i++) pillow(g, pw, .45, .2, pn === 2 ? (i ? 1 : -1) * (pw / 2 + .04) : 0, .45, -d / 2 + .33, sheets, -.98, i ? .04 : -.04);
  if (w > 1.2) pillow(g, .45, .32, .15, w * .1, .55, -d / 2 + .52, blanket, -.35, -.07);
  cushion(g, w, h - 0.03, 0.1, 0, 0.03, -d / 2 + 0.05, fab(p.c3 || p.c2), 0.04);
  return g;
}
function wardrobe(p) {
  const g = G(), c = p.c1, { w, h, d } = p, fk = p.front || 'flat';
  bx(g, w, h, d - 0.03, 0, 0, -0.015, woodOr(c, 0.5), { vgrain: true });
  const n = p.doors || Math.max(1, Math.round(w / 0.9)), dw = w / n;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + dw * (i + 0.5), z = d / 2 - 0.02 + (p.sliding ? (i % 2) * 0.025 : 0);
    if (p.mirror && i === Math.floor(n / 2)) { bx(g, dw - 0.006, h - 0.02, 0.018, x, 0.01, z, mat('#DADAD6', 0.4), { r: 0.003 }); bx(g, dw - 0.04, h - 0.06, 0.004, x, 0.03, z + 0.011, MIRROR); }
    else front(g, dw - 0.006, h - 0.02, 0.018, x, 0.01, z, c, fk);
    if (!p.sliding) handle(g, 'bar', x + (i % 2 ? -1 : 1) * (dw / 2 - 0.05), h * 0.5, z + 0.009, dw, false, STEEL, 0.3);
    else bx(g, 0.012, 0.18, 0.006, x + (i % 2 ? -1 : 1) * (dw / 2 - 0.03), h * 0.48, z + 0.012, mat('#cfcfcb', 0.4, 0.5));
  }
  if (p.sliding) { bx(g, w, 0.045, d * 0.4, 0, h - 0.045, d / 2 - d * 0.2, mat('#d4d3cf', 0.35, 0.5)); bx(g, w, 0.012, d * 0.3, 0, 0, d / 2 - d * 0.15, mat('#d4d3cf', 0.35, 0.5)); }
  return g;
}
const RUGTEX = new Map();
function rugMat(pat, c1, c2, w, d) {
  const k = pat + c1 + c2 + w.toFixed(2) + d.toFixed(2); if (RUGTEX.has(k)) return RUGTEX.get(k);
  const S = 1024, cv = mkCanvas(S, S), g = cv.getContext('2d'); g.fillStyle = c1; g.fillRect(0, 0, S, S);
  if (pat === 'stripes') { g.fillStyle = c2; for (let i = 0; i < 9; i++) g.fillRect(i * 116 + 36, 0, 44 + (i % 3) * 12, S); for (let i = 0; i < 9; i++) g.fillRect(i * 116 + 96, 0, 7, S); }
  if (pat === 'border') { g.strokeStyle = c2; g.lineWidth = 52; g.strokeRect(80, 80, S - 160, S - 160); g.lineWidth = 12; g.strokeRect(168, 168, S - 336, S - 336); }
  if (pat === 'waves') { g.strokeStyle = c2; g.lineWidth = 9; for (let i = -6; i < 30; i++) { g.beginPath(); for (let x = 0; x <= S; x += 16) g.lineTo(x, i * 40 + Math.sin(x / 70) * 22 + Math.sin(x / 23 + i) * 4); g.stroke(); } }
  if (pat === 'kilim') { g.fillStyle = c2; for (let r = 0; r < 12; r++) for (let c = 0; c < 8; c++) { const x = c * 128 + 64, y = r * 85 + 42; g.beginPath(); g.moveTo(x, y - 30); g.lineTo(x + 40, y); g.lineTo(x, y + 30); g.lineTo(x - 40, y); g.closePath(); if ((r + c) % 2) g.fill(); else { g.lineWidth = 8; g.strokeStyle = c2; g.stroke(); } } }
  if (pat === 'chunky') { // hand-knotted wool: organic chunky bouclé loops with deep crevice shadows
    const R2 = rng(19);
    for (let y = 0; y < S + 10; y += 9) for (let x = ((Math.round(y / 9)) % 2) * 4 - 5; x < S + 8; x += 8) {
      const sh = (R2() - 0.5) * 0.12, lc = tone(c1, sh);
      const gr = g.createRadialGradient(x - 1, y - 1, 1, x, y, 6);
      gr.addColorStop(0, tone(lc, 0.14)); gr.addColorStop(0.55, lc); gr.addColorStop(1, tone(lc, -0.34));
      g.fillStyle = gr; g.beginPath(); g.ellipse(x + (R2() - 0.5) * 1.5, y + (R2() - 0.5) * 1.5, 4.9, 5.7, (R2() - 0.5) * .51, 0, 7); g.fill();
    }
  }
  if (pat === 'jute') { // chunky basket weave
    const s = 32, R2 = rng(9);
    for (let y = 0; y < S; y += s) for (let x = 0; x < S; x += s) { const hz = ((x + y) / s) % 2; for (let k = 0; k < 4; k++) { const col = tone(k % 2 ? c1 : c2, (R2() - 0.5) * 0.14), gr = hz ? g.createLinearGradient(0, y + k * 8, 0, y + k * 8 + 8) : g.createLinearGradient(x + k * 8, 0, x + k * 8 + 8, 0); gr.addColorStop(0, tone(col, -0.32)); gr.addColorStop(0.5, tone(col, 0.12)); gr.addColorStop(1, tone(col, -0.32)); g.fillStyle = gr; if (hz) g.fillRect(x, y + k * 8, s, 8); else g.fillRect(x + k * 8, y, 8, s); } }
  }
  if (pat === 'chunky' || pat === 'jute') {
    for (let i = 0; i < 9; i++) {
      g.lineWidth = 1.8;
      g.strokeStyle = rgba(i % 2 === 0 ? tone(c2, -.22) : tone(c1, .24), .66);
      g.strokeRect(i * 1.35, i * 1.35, S - 2.7*i, S - 2.7*i);
    }
  }
  const R = rng(5), id = g.getImageData(0, 0, S, S), dd = id.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const q = (y * S + x) * 4, v = (R() - 0.5) * (pat === 'shag' || pat === 'jute' ? 46 : 26) + (vnoise(x / 2.2, y / 6) - 0.5) * 18; dd[q] += v; dd[q + 1] += v; dd[q + 2] += v; }
  g.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; t.repeat.set(1 / w, 1 / d); t.offset.set(0.5, 0.5);
  const nm = new THREE.CanvasTexture(heightToNormal(cv, pat === 'chunky' ? 2.4 : pat === 'jute' ? 1.9 : 1.1));
  nm.wrapS = nm.wrapT = THREE.RepeatWrapping; nm.repeat.copy(t.repeat); nm.offset.copy(t.offset); nm.anisotropy = maxAniso;
  const ns = pat === 'chunky' ? 0.95 : pat === 'jute' ? 0.78 : 0.45;
  const m = new THREE.MeshPhysicalMaterial({ map: t, normalMap: nm, normalScale: new THREE.Vector2(ns, ns), roughness: 0.96, sheen: 0.55, sheenRoughness: 0.75, sheenColor: new THREE.Color(tone(c1, 0.25)) });
  m.envMapIntensity = ENV_I.v * 0.45; RUGTEX.set(k, m); return m;
}
function rug(g, w, d, p, round) {
  const m = rugMat(p.pat, p.c1, p.c2, w, d), th = p.pat === 'shag' ? 0.025 : p.pat === 'chunky' ? 0.02 : 0.01;
  const shape = round ? new THREE.Shape().absarc(0, 0, w / 2, 0, Math.PI * 2) : roundRect(w, d, 0.02);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: th, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.004, bevelSegments: 2, curveSegments: round ? 24 : 5 });
  geo.rotateX(-Math.PI / 2); const me = new THREE.Mesh(geo, m); me.userData.ns = true; g.add(me);
  const uv = geo.attributes.uv, pos = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i), -pos.getZ(i));
  if (!round && (p.pat === 'stripes' || p.pat === 'kilim')) { const fr = mat(tone(p.c1, 0.05), 0.95); for (const s of [-1, 1]) for (let i = 0; i < Math.floor(w / 0.025); i++) { const f = bx(g, 0.004, 0.003, 0.05, -w / 2 + 0.0125 + i * 0.025, 0, s * (d / 2 + 0.025), fr); f.userData.ns = true; } }
  return me;
}
function curtain(p) { // gathered panels with irregular folds, hem and rings on a brass rod, or hung from a track hidden in a ceiling pocket
  const g = G(), key = 'cur|' + p.c1;
  if (!MATC.has(key)) { const m = fab(p.c1, 'linen').clone(); m.side = THREE.DoubleSide; MATC.set(key, m); }
  const pocket = p.mount === 'pocket', m = MATC.get(key), pw = Math.min(0.55, p.w * 0.24), ph = p.h - (pocket ? 0.016 : 0.06), R = rng(strHash(p.id || 'c'));
  for (const s of [-1, 1]) {
    const geo = new THREE.PlaneGeometry(pw, ph, 48, 12), pos = geo.attributes.position, ph1 = R() * 6, ph2 = R() * 6;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), u = x / pw + 0.5, fall = 0.75 + 0.25 * (0.5 - y / ph); pos.setZ(i, (Math.sin(u * Math.PI * 9 + ph1) * 0.028 + Math.sin(u * Math.PI * 17 + ph2) * 0.008) * fall); }
    geo.computeVertexNormals(); worldUV(geo);
    const me = new THREE.Mesh(geo, m); me.position.set(s * (p.w / 2 - pw / 2), 0.012 + ph / 2, 0); g.add(me);
    if (!pocket) for (let i = 0; i < 9; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0025, 6, 16), BRASS); ring.position.set(s * (p.w / 2 - pw / 2) - pw / 2 + i * pw / 8, p.h - 0.02, -0.01); g.add(ring); }
  }
  if (pocket) return g;
  const rod = cy(g, 0.01, 0.01, p.w + 0.12, 0, 0, -0.01, BRASS, 16); rod.rotation.z = Math.PI / 2; rod.position.y = p.h - 0.02;
  for (const s of [-1, 1]) { blob(g, 0.022, s * (p.w / 2 + 0.07), p.h - 0.02, -0.01, BRASS); bx(g, 0.012, 0.05, 0.07, s * (p.w / 2 - 0.02), p.h - 0.035, -0.035, BRASS); }
  return g;
}
function artMat(c1, c2, seed) {
  const k = 'art' + c1 + c2 + seed; if (RUGTEX.has(k)) return RUGTEX.get(k);
  const cv = mkCanvas(512, 512), g = cv.getContext('2d'), R = rng(seed), gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, tone(c1, 0.4)); gr.addColorStop(0.6, tone(c1, 0.1)); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { g.strokeStyle = rgba(i % 3 ? c2 : tone(c1, -0.35), 0.2 + R() * 0.45); g.lineWidth = 1.5 + R() * 9; g.lineCap = 'round'; g.beginPath(); const x = R() * 512; g.moveTo(x, 512); g.quadraticCurveTo(x + (R() - 0.5) * 120, 330, x + (R() - 0.5) * 80, 120 + R() * 240); g.stroke(); }
  const id = g.getImageData(0, 0, 512, 512), d = id.data; for (let i = 0; i < d.length; i += 4) { const v = (vnoise((i / 4) % 512 / 1.5, Math.floor(i / 2048) / 1.5) - 0.5) * 14; d[i] += v; d[i + 1] += v; d[i + 2] += v; } g.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 0.004, roughness: 0.75 }); RUGTEX.set(k, m); return m;
}

// ---------- kitchen ----------
function counterTop(g, w, d, y, m) { // 30 mm laminate top with a rounded front edge
  const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2 - 0.01, 0); s.quadraticCurveTo(d / 2, 0, d / 2, 0.01); s.lineTo(d / 2, 0.02); s.quadraticCurveTo(d / 2, 0.03, d / 2 - 0.01, 0.03); s.lineTo(-d / 2, 0.03); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 6 }); geo.rotateY(-Math.PI / 2); geo.translate(w / 2, 0, 0); worldUV(geo);
  const me = new THREE.Mesh(geo, m); me.position.y = y; g.add(me); return me;
}
// A stepped escutcheon, separate mixer and pull-out spray head.
function faucet(g, x, y, z, reach, hgt, swing = 0) {
  cy(g, .029, .031, .006, x, y, z, CHROME, 20);
  if (hgt < .2) {
    cy(g, .02, .023, hgt - .02, x, y + .005, z, CHROME, 20);
    bx(g, .038, .022, reach + .018, x, y + hgt - .068, z + reach / 2 - .002, CHROME, { r: .007 });
    cy(g, .011, .011, .006, x, y + hgt - .073, z + reach - .01, STEEL, 14);
    cy(g, .018, .019, .005, x, y + hgt - .015, z, BLACKM, 18);
    bx(g, .037, .014, .106, x, y + hgt - .011, z + .032, CHROME, { r: .006 }).rotation.x = -.08;
    return;
  }
  cy(g, .022, .024, .111, x, y + .005, z, CHROME, 20);
  cy(g, .019, .019, .006, x, y + .116, z, BLACKM, 18);
  cy(g, .014, .022, .009, x, y + .122, z, CHROME, 20);
  // Angle the outlet over one bowl so the jet clears the central bridge.
  const dx = Math.sin(swing) * reach, dz = Math.cos(swing) * reach;
  const bend = (height, t) => [x + dx * t, y + hgt * height, z + dz * t];
  tube(g, [[x, y + .13, z], bend(.7, 0), bend(.92, .14), bend(1, .5),
    bend(.92, .86), bend(.7, 1)], .013, CHROME, 22);
  cy(g, .013, .015, .006, x + dx, y + hgt * .7 - .005, z + dz, BLACKM, 14);
  cy(g, .015, .018, .046, x + dx, y + hgt * .7 - .051, z + dz, STEEL, 18);
  cy(g, .013, .013, .002, x + dx, y + hgt * .7 - .053, z + dz, BLACKM, 14);
  const hub = cy(g, .018, .019, .04, x, y, z, CHROME, 16);
  hub.rotation.z = -Math.PI / 2;
  hub.position.set(x + .025, y + .066, z);
  cy(g, .0045, .005, .082, x + .039, y + .076, z + .008, CHROME, 12).rotation.x = .19;
}
// Fine printed markings stay in three shared maps. Only the knobs, door,
// vent and raised ceramic edge need silhouettes or cast shadows.
function applianceGlass(key, w, h, paint) {
  if (!MATC.has(key)) {
    const c = mkCanvas(w, h), ctx = c.getContext('2d');
    ctx.fillStyle = '#17181a';
    ctx.fillRect(0, 0, w, h);
    paint(ctx);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = maxAniso;
    const m = new THREE.MeshStandardMaterial({ map, roughness: .17, metalness: .29 });
    m.envMapIntensity = ENV_I.v;
    MATC.set(key, m);
  }
  return MATC.get(key);
}
function inductionPrint(c) {
  c.strokeStyle = '#909093';
  c.lineWidth = 1.55;
  for (const [x, y, r] of [[132, 109, 89], [376, 109, 68], [132, 302, 74], [376, 298, 99]]) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(x - 9, y); c.lineTo(x + 9, y);
    c.moveTo(x, y - 9); c.lineTo(x, y + 9);
    c.stroke();
  }
  c.fillStyle = '#b9babc';
  for (let i = 0; i < 16; i++) c.fillRect(194 + i * 9, 419 - i * .33, 3, 3 + i * .66);
  c.font = '18px sans-serif';
  c.fillText('−', 168, 427);
  c.fillText('+', 349, 427);
  c.beginPath(); c.arc(123, 420, 8, -1.05, Math.PI + 1.05); c.stroke();
  c.fillRect(122, 408, 2, 11);
  c.beginPath(); c.arc(400, 420, 8, 0, Math.PI * 2); c.stroke();
  c.fillRect(399, 414, 2, 7);
  c.fillRect(399, 419, 5, 2);
}
function ovenPrint(c) {
  const falloff = c.createRadialGradient(256, 234, 0, 256, 234, 243);
  falloff.addColorStop(0, '#292726');
  falloff.addColorStop(1, '#0b0b0b');
  c.fillStyle = falloff;
  c.fillRect(42, 85, 428, 300);
  c.strokeStyle = '#171716';
  c.lineWidth = 5;
  for (let i = 0; i < 4; i++) {
    c.beginPath(); c.arc(256, 224, 34 + 9 * i, 0, Math.PI * 2); c.stroke();
  }
  for (const y of [191, 273]) {
    c.fillStyle = '#363433';
    c.fillRect(54, y, 404, 3);
    c.fillStyle = '#171717';
    c.fillRect(54, y + 3, 404, 11);
    for (let j = 0; j < 35; j++) {
      c.fillStyle = '#353232';
      c.fillRect(68 + 11 * j, y - 5, 2, 5);
    }
  }
  c.fillStyle = '#858486';
  for (let i = 0; i < 8; i++) c.fillRect(224 + 8 * i, 412, 5, 6);
}
function ovenAppliance(g, w, d, H) {
  const z = d / 2, fw = w - .012;
  const glass = mat('#17181a', .17, .29);
  bx(g, fw, .6, .027, 0, .106, z - .005, glass, { r: .005 });
  const door = new THREE.Mesh(new THREE.PlaneGeometry(fw - .012, .582),
    applianceGlass('oven-door', 512, 448, ovenPrint));
  door.position.set(0, .407, z + .0088);
  g.add(door);
  bx(g, fw - .006, .009, .014, 0, .106, z + .003, STEEL, { r: .002 });
  bx(g, fw, .024, .021, 0, .708, z - .006, BLACKM);
  for (const y of [.71, .721]) bx(g, fw - .02, .003, .006, 0, y, z + .006, STEEL);
  bx(g, fw, .136, .026, 0, .733, z - .005, glass, { r: .004 });
  bx(g, fw * .81, .024, .025, 0, .636, z + .057, STEEL, { r: .007 });
  for (const s of [-1, 1]) {
    const x = s * fw * .332;
    bx(g, .031, .024, .049, x, .636, z + .032, STEEL, { r: .004 });
    for (const [r, depth, offset, m] of [[.031, .005, .01, BLACKM], [.026, .022, .023, STEEL], [.023, .002, .034, CHROME]]) {
      const k = cy(g, r, r, depth, 0, 0, 0, m, 24);
      k.rotation.x = Math.PI / 2;
      k.position.set(x, .801, z + offset);
    }
    bx(g, .002, .013, .003, x, .812, z + .035, BLACKM);
    for (let i = -3; i <= 3; i++) bx(g, .002, .003, .002, x + .039 * Math.sin(i * .64), .801 + .039 * Math.cos(i * .64), z + .009, STEEL);
  }
  const display = new THREE.Mesh(new THREE.PlaneGeometry(.165, .054), applianceGlass('oven-clock', 192, 64, c => {
    c.fillStyle = '#e1d3b8'; c.font = '32px monospace'; c.textAlign = 'center'; c.fillText('12:00', 96, 42);
    c.fillStyle = '#adadae'; c.font = '22px sans-serif'; c.fillText('−', 17, 39); c.fillText('+', 175, 39);
  }));
  display.position.set(0, .801, z + .0084);
  g.add(display);
  const pw = Math.min(w - .02, .58), pd = Math.min(d - .05, .51);
  slab(g, pw, pd, .006, 0, H + .03, 0, glass, .008, .002);
  const hob = new THREE.Mesh(new THREE.PlaneGeometry(pw - .012, pd - .012),
    applianceGlass('induction', 512, 448, inductionPrint));
  hob.rotation.x = -Math.PI / 2;
  hob.position.y = H + .03625;
  g.add(hob);
}
// Sweep the lip down to the drain instead of hiding the bowl below a
// solid cabinet. The cutout and inner wall use the same perimeter.
function insetBowl(g, deck, x, top, z, w, d, radius, profile, m) {
  const hole = roundRect(w, d, radius).getPoints(5);
  deck.holes.push(new THREE.Path(hole.map(v => new THREE.Vector2(x + v.x, v.y - z))));
  const verts = [], idx = [];
  for (const [scale, y] of profile) {
    for (const v of hole) {
      const i = verts.length / 3;
      verts.push(x + v.x * scale, top + y, z - v.y * scale);
      if (i >= hole.length && i % hole.length !== 0) {
        const prev = i - hole.length;
        idx.push(prev - 1, prev, i, prev - 1, i, i - 1);
      }
    }
  }
  const centre = verts.length / 3;
  verts.push(x, top + profile.at(-1)[1], z);
  for (let i = centre - hole.length; i < centre - 1; i++) idx.push(i, i + 1, centre);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, m));
}
// A recessed stainless insert. Cut through the rim and worktop so the drain
// and curved sides remain visible from a standing position.
function sinkTop(g, w, d, H, worktop) {
  const width = Math.min(w * .92, 1), depth = Math.min(.5, d * .87);
  const count = width > .65 ? 2 : 1, bw = Math.min(.324, width * .41);
  const bd = depth * .75, top = H + .034;
  const deck = roundRect(width, depth, .021);
  const steel = mat('#899198', .28, .83), drain = mat('#32373c', .36, .76);
  const margin = (d - depth) / 2;
  for (const side of [-1, 1]) {
    bx(g, (w - width) / 2 + .013, .03, d, side * ((w + width) / 4 - .0065), H, 0, worktop, { r: .002 });
    bx(g, width - .026, .03, margin + .012, 0, H, side * ((d + depth) / 4 - .006), worktop, { r: .002 });
  }
  const centers = count === 2 ? [width / 2 - bw / 2 - .03, width / 2 - 1.5 * bw - .054] : [0];
  for (const x of centers) {
    insetBowl(g, deck, x, top, .016, bw, bd, .044,
      [[1, 0], [.974, -.007], [.91, -.135], [.875, -.148], [.78, -.155]], steel);
    cy(g, .032, .033, .003, x, top - .155, .065, STEEL);
    cy(g, .025, .025, .003, x, top - .152, .065, drain);
    cy(g, .016, .016, .003, x, top - .149, .065, CHROME);
  }
  const surface = new THREE.ExtrudeGeometry(deck, { depth: .005, bevelEnabled: false, curveSegments: 5 });
  surface.rotateX(-Math.PI / 2);
  surface.translate(0, top - .005, 0);
  g.add(new THREE.Mesh(surface, STEEL));
  const room = width / 2 + centers.at(-1) - bw / 2 - .04;
  for (let i = .015; i < room; i += .026) {
    bx(g, .007, .003, bd * .88, -width / 2 + .02 + i, top, .012, STEEL, { r: .0014 });
  }
  faucet(g, count === 1 ? 0 : (centers[0] + centers[1]) / 2, top, -.40 * depth, .21, .32, count === 1 ? 0 : -.59);
}
function baseCab(p, kind) {
  const g = G(), c = p.c1, body = mat(c, 0.5), { w, d } = p, H = 0.88, fk = p.front || 'cath', z = d / 2 - 0.011;
  if (kind === 'sink') sinkTop(g, w, d, H, mat(p.c2, .3));
  else counterTop(g, w, d, H, mat(p.c2, 0.3));
  if (kind === 'open') {
    bx(g, 0.02, H, d - 0.03, w / 2 - 0.01, 0, -0.015, body, { r: 0.002 });
    const uw = p.unit === 'drawers' ? Math.min(0.5, w * 0.45) : 0.16, u = G();
    bx(u, uw, 0.1, d - 0.08, 0, 0, -0.03, DARK); bx(u, uw, H - 0.1, d - 0.03, 0, 0.1, -0.015, body, { r: 0.002 });
    if (p.unit === 'drawers') cabinetFronts(u, uw, H - 0.1, d, 0.1, c, 1, 3, { kind: fk, z, knob: p.knob });
    else { const hole = mat(tone(c, -0.18), 0.7); for (let i = 0; i < 4; i++) { bx(u, uw - 0.03, 0.14, 0.01, 0, 0.14 + i * 0.18, -d / 2 + 0.05, hole); const b = cy(u, 0.035, 0.035, uw - 0.04, 0, 0, 0.05, mat(['#3a2a22', '#5a6b3a', '#7a2e2a', '#2b3a2f'][i], 0.15, 0.1), 16); b.rotation.z = Math.PI / 2; b.position.set(0, 0.21 + i * 0.18, 0.03); } }
    u.position.x = -w / 2 + uw / 2; g.add(u);
    return g;
  }
  bx(g, w, 0.1, d - 0.08, 0, 0, -0.03, DARK);
  if (kind === 'sink') {
    for (const side of [-1, 1]) bx(g, .018, H - .1, d - .02, side * (w / 2 - .009), .1, -.01, body);
    bx(g, w - .036, H - .1, .018, 0, .1, -d / 2 + .009, body);
  } else bx(g, w, H - 0.1, d - 0.02, 0, 0.1, -0.01, body, { r: 0.002 });
  if (kind === 'oven') {
    ovenAppliance(g, w, d, H);
  } else if (kind === 'sink') {
    cabinetFronts(g, w, H - 0.1, d, 0.1, c, Math.max(1, Math.round(w / 0.45)), 0, { kind: fk, z, knob: p.knob });
  } else if (kind === 'dish' && fk === 'shaker') {
    cabinetFronts(g, w, H - .1, d, .1, c, 1, 1, { kind: fk, z, knob: p.knob });
  } else if (kind === 'dish') {
    front(g, w - 0.004, H - 0.18, 0.019, 0, 0.102, z, c, 'flat');
    bx(g, w - 0.004, 0.075, 0.02, 0, H - 0.078, z, mat('#1c1d20', 0.3), { r: 0.003 });
    bx(g, 0.06, 0.008, 0.002, w / 2 - 0.08, H - 0.045, z + 0.011, mat('#76e0a0', 0.4));
    if (p.knob !== 'none') handle(g, 'bar', 0, H - 0.11, z + 0.0095, w, true);
  } else cabinetFronts(g, w, H - 0.1, d, 0.1, c, Math.max(1, Math.round(w / 0.45)), p.style === 'drawers' ? (p.n || 4) : 0, { kind: fk, z, knob: p.knob });
  return g;
}
function cornice(g, w, d, y, m) { // small cove moulding on top of wall cabinets
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.03, 0); s.quadraticCurveTo(0.012, 0.012, 0.03, 0.045); s.lineTo(0, 0.045); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: w + 0.04, bevelEnabled: false, curveSegments: 6 }); geo.rotateY(-Math.PI / 2); geo.translate((w + 0.04) / 2, 0, 0);
  const me = new THREE.Mesh(geo, m); me.position.set(0, y, d / 2 - 0.01); g.add(me);
  bx(g, w + 0.02, 0.012, d + 0.01, 0, y + 0.045, 0.005, m);
}
function cookerHood(p) {
  const g = G(), { w, h, d } = p, m = mat(p.c1, .5);
  bx(g, w, h - .058, d - .02, 0, .058, -.01, m, { r: .002 });
  cabinetFronts(g, w, h - .058, d, .058, p.c1, 1, 0,
    { kind: p.front || 'cath', upper: true, z: d / 2 - .011, knob: p.knob });
  if (p.cornice !== false) cornice(g, w, d, h, m);
  bx(g, w - .004, .056, d + .08, 0, 0, .04, STEEL, { r: .005 });
  bx(g, w - .018, .041, .006, 0, .007, d / 2 + .08, BLACKM, { r: .002 });
  for (let i = 0; i < 4; i++) {
    const button = cy(g, .006, .006, .006, 0, 0, 0, STEEL, 12);
    button.rotation.x = Math.PI / 2;
    button.position.set(w / 2 - .052 - i * .023, .027, d / 2 + .084);
  }
  bx(g, w - .065, .005, d - .02, 0, -.004, .011, BLACKM);
  for (let i = -9; i <= 9; i++) bx(g, .009, .004, d - .036, i * (w - .09) / 18, -.006, .011, STEEL);
  bx(g, w - .09, .005, .019, 0, -.004, d / 2 + .041, ledMat());
  return g;
}
function upperCab(p) {
  const g = G(), c = p.c1, { w, h, d } = p, z = d / 2 - 0.011, fk = p.front || 'cath', body = mat(c, 0.5);
  if (p.glass && fk === 'flat') { for (const s of [-1, 1]) bx(g, 0.018, h, d - 0.02, s * (w / 2 - 0.009), 0, -0.01, body, { vgrain: true }); bx(g, w, 0.018, d - 0.02, 0, 0, -0.01, body); bx(g, w, 0.018, d - 0.02, 0, h - 0.018, -0.01, body); bx(g, w, h, 0.01, 0, 0, -d / 2 + 0.005, body); } // hollow behind clear glass
  else bx(g, w, h, d - 0.02, 0, 0, -0.01, body, { r: 0.002 });
  const n = Math.max(1, Math.round(w / 0.42));
  if (p.glass && fk === 'flat') glassDoors(g, p, n, z);
  else if (p.glass) {
    const dw = w / n, inside = mat('#e9e3d2', 0.6); bx(g, w - 0.04, h - 0.04, 0.005, 0, 0.02, -d / 2 + 0.02, inside);
    for (let i = 0; i < n; i++) { front(g, dw - 0.004, h - 0.004, 0.019, -w / 2 + dw * (i + 0.5), 0.002, z, c, 'glass'); handle(g, p.knob || 'knob', -w / 2 + dw * (i + 0.5) + (n === 1 || i % 2 === 0 ? 1 : -1) * (dw / 2 - 0.045), Math.min(h / 2, p.knob === 'bar' ? .148 : .07), z + .0095, dw, false, STEEL, Math.min(.19, h * .77)); }
  } else cabinetFronts(g, w, h, d, 0, c, n, 0, { kind: fk, upper: true, z, knob: p.knob });
  if (p.cornice !== false) cornice(g, w, d, h, body);
  const led = LAMPS_ON.v ? new THREE.MeshStandardMaterial({ color: '#fff4dc', emissive: '#ffcf80', emissiveIntensity: 2.2 }) : mat('#e9e6dd', 0.5);
  bx(g, w - 0.06, 0.008, 0.03, 0, -0.008, d / 2 - 0.07, led);
  if (p.y > 1.2 && p.y < 1.7) glow(g, w, 0.5, 0, -0.5, -d / 2 + .018, '#ffb955', 1.55); // warm under-cabinet LED wash on splashback
  return g;
}
function upperOpen(p) {
  const g = G(), m = mat(p.c1, 0.5), { w, h, d } = p, R = rng(strHash(p.id || 'o'));
  for (const s of [-1, 1]) bx(g, 0.018, h, d, s * (w / 2 - 0.009), 0, 0, m, { r: 0.002 });
  bx(g, w, 0.018, d, 0, 0, 0, m); bx(g, w, 0.018, d, 0, h - 0.018, 0, m); bx(g, w, h, 0.01, 0, 0, -d / 2 + 0.005, isHex(p.c1) ? mat(tone(p.c1, -0.05), 0.6) : getMat(p.c1));
  for (let i = 1; i < 3; i++) bx(g, w - 0.036, 0.016, d - 0.02, 0, i * h / 3, 0, m, { r: 0.002 });
  if (w > 0.45) bx(g, 0.016, h - 0.036, d - 0.02, 0, 0.018, 0, m);
  for (let i = 0; i < 3; i++) { // a few plates, bowls and mugs
    const y = 0.018 + i * h / 3 + (i ? 0.016 : 0), x = -w / 4 + (R() - 0.5) * 0.05;
    if (i === 0) for (let k = 0; k < 6; k++) cy(g, 0.11, 0.1, 0.012, x, y + k * 0.013, 0, PORC, 32);
    else if (i === 1) { const bwl = lathe([[0.03, 0], [0.06, 0.01], [0.075, 0.05], [0.072, 0.052], [0.055, 0.012], [0.025, 0.004]], 32); for (let k = 0; k < 2; k++) { const b = new THREE.Mesh(bwl, PORC); b.position.set(x, y + k * 0.03, 0); g.add(b); } }
    else for (let k = 0; k < 2; k++) { cy(g, 0.04, 0.036, 0.09, x + k * 0.1, y, 0.02, mat(['#2f4766', '#d9d4ca'][k], 0.3), 24); const hd = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 8, 16, Math.PI), mat(['#2f4766', '#d9d4ca'][k], 0.3)); hd.rotation.z = -Math.PI / 2; hd.position.set(x + k * 0.1 + 0.04, y + 0.045, 0.02); g.add(hd); }
  }
  if (p.cornice !== false) cornice(g, w, d, h, m);
  return g;
}
// ---------- bathroom ----------
function toilet(p) {
  const g = G(), { w, d, h } = p;
  const ceramic = p.c1 !== '#FBFBF9' ? mat(p.c1, .17) : PORC;
  const shell = new THREE.Mesh(lathe([[0, .115], [.19, .12], [.32, .15], [.413, .21], [.476, .286],
    [.493, .35], [.5, .37], [.49, .378], [0, .378]], 32), ceramic);
  shell.scale.set(w, h / .42, d - .06);
  shell.position.z = .03;
  g.add(shell);
  bx(g, w * .78, h * .56, d * .39, 0, h * .34, -d * .305, ceramic, { r: .032, seg: 2 });
  // Two slim layers and the recessed gasket between the seat and lid.
  for (const [y, width, depth, height, m] of [[.377, .476, .451, .016, ceramic], [.393, .463, .437, .004, DARK], [.397, .49, .451, .023, ceramic]]) {
    const lid = new THREE.Mesh(lathe([[0, 0], [width - .015, 0], [width, height * .25], [width, height * .78], [width - .015, height], [0, height]], 32), m);
    lid.scale.set(w, h / .42, (d - .06) * depth * 2);
    lid.position.set(0, y * h / .42, .041);
    g.add(lid);
  }
  for (const s of [-1, 1]) cy(g, .017, .017, .023, s * .074, h * .894, -d * .348, STEEL, 14);
  bx(g, .248, .161, .012, 0, .92, -d / 2 + .006, STEEL, { r: .005 });
  for (const [x, r] of [[-.051, .047], [.055, .034]]) {
    for (const [radius, z, m] of [[r, .013, BLACKM], [r - .003, .016, CHROME]]) {
      const btn = cy(g, radius, radius, .003, 0, 0, 0, m, 28);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(x, 1, -d / 2 + z);
    }
  }
  return g;
}
function bathVanity(p) {
  const g = G(), { w, d, h } = p, body = woodOr(p.c1, .5);
  for (const s of [-1, 1]) bx(g, .017, .42, d - .02, s * (w / 2 - .0085), h - .47, -.01, body, { r: .003, vgrain: true });
  bx(g, w - .034, .016, d - .02, 0, h - .47, -.01, body);
  bx(g, w - .034, .404, .014, 0, h - .454, -d / 2 + .007, body);
  cabinetFronts(g, w, .42, d, h - .47, p.c1, 1, 2, { kind: 'flat', knob: 'bar', z: d / 2 - .01 });
  const rim = roundRect(w + .004, d + .004, .014), depth = d * .64, z = d * .074;
  insetBowl(g, rim, 0, h, z, w * .676, depth, .06, [[1, 0], [.972, -.003], [.95, -.013],
    [.84, -.084], [.785, -.10], [.66, -.108], [.2, -.118]], PORC);
  const surface = new THREE.ExtrudeGeometry(rim, { depth: .044, bevelEnabled: true, bevelSize: .003,
    bevelThickness: .003, bevelSegments: 2, curveSegments: 5 });
  surface.rotateX(-Math.PI / 2);
  surface.translate(0, h - .047, 0);
  g.add(new THREE.Mesh(surface, PORC));
  cy(g, .023, .024, .004, 0, h - .118, z, BLACKM, 20);
  cy(g, .019, .021, .004, 0, h - .114, z, CHROME, 20);
  bx(g, .047, .007, .004, 0, h - .041, z - depth * .454, BLACKM, { r: .001 });
  faucet(g, 0, h, -d * .368, Math.min(.145, d * .33), .175);
  return g;
}
function bathMirror(p) {
  const g = G(), { w, h } = p, led = ledMat();
  bx(g, w - .04, h - .04, .023, 0, .02, -.008, mat(p.c1, .37), { r: .006 });
  bx(g, w, h, .008, 0, 0, .007, STEEL, { r: .003 });
  bx(g, w - .006, h - .006, .006, 0, .003, .013, MIRROR, { r: .002 });
  for (const s of [-1, 1]) bx(g, .017, h * .824, .003, s * (w / 2 - .052), h * .088, .016, led, { r: .001 });
  const sensor = new THREE.Mesh(new THREE.RingGeometry(.009, .011, 24), led);
  sensor.position.set(0, .041, .0164);
  g.add(sensor);
  return g;
}
function shower(p) {
  const g = G(), { w, d, h } = p;
  const fl = bx(g, w, .008, d, 0, 0, 0, mat(p.c1), { uv: true });
  fl.userData.ns = true;
  bx(g, .123, .003, .123, 0, .008, .1, STEEL);
  for (let i = -4; i <= 4; i++) bx(g, .006, .001, .096, i * .011, .011, .1, BLACKM);
  // Offset sliding panels with polished tracks and paired pulls.
  for (const s of [-1, 1]) {
    const z = d / 2 + s * .011;
    const gl = bx(g, w / 2 + .012, h - .032, .008, s * (w / 4 - .018), .017, z, GLASS);
    gl.userData.ns = gl.userData.noAO = true;
    bx(g, .018, h - .032, .012, -s * .019, .017, z, STEEL, { r: .003 });
    bx(g, .027, h, .042, s * (w / 2 - .014), 0, d / 2, CHROME, { r: .004 });
    cy(g, .008, .008, .22, s * .09, h * .53 - .11, z + .041, CHROME, 12);
    for (const sign of [-1, 1]) {
      const stud = cy(g, .011, .011, .05, 0, 0, 0, CHROME, 12);
      stud.rotation.x = Math.PI / 2;
      stud.position.set(s * .09, h * .53 + sign * .087, z + .016);
    }
  }
  for (const y of [.008, h - .022]) bx(g, w, .021, .045, 0, y, d / 2, CHROME, { r: .004 });
  if (p.side && p.side !== 'none') {
    const x = (p.side === 'L' ? -1 : 1) * (w / 2 - .004);
    const gl = bx(g, .008, h - .029, d, x, .017, 0, GLASS);
    gl.userData.ns = gl.userData.noAO = true;
    bx(g, .016, h, .022, x, 0, -d / 2 + .011, STEEL);
  }
  // Thermostatic mixer, wall brackets, riser, rain head and hand spray.
  const z = -d / 2 + .082, y = h * .514, arm = Math.min(.32, d * .375);
  for (const s of [-1, 1]) {
    const cap = cy(g, .037, .037, .014, 0, 0, 0, STEEL, 20);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(s * .075, y, -d / 2 + .007);
    const pipe = cy(g, .015, .015, .075, 0, 0, 0, CHROME, 14);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(s * .075, y, z - .035);
    const control = cy(g, .025, .025, .062, 0, 0, 0, CHROME, 20);
    control.rotation.z = Math.PI / 2;
    control.position.set(s * .124, y, z);
    bx(g, .024, .008, .012, s * .124, y + .022, z, BLACKM);
  }
  const mixer = cy(g, .024, .024, .184, 0, 0, 0, STEEL, 20);
  mixer.rotation.z = Math.PI / 2;
  mixer.position.set(0, y, z);
  cy(g, .012, .012, h - y, 0, y, z, CHROME, 14);
  bx(g, .022, .02, .084, 0, h - .113, z - .042, CHROME, { r: .004 });
  tube(g, [[0, h, z], [0, h + .061, z + .008], [0, h + .09, z + .045],
    [0, h + .09, z + arm - .037], [0, h + .073, z + arm], [0, h + .037, z + arm]], .012, CHROME, 16);
  cy(g, .118, .121, .016, 0, h + .027, z + arm, CHROME, 32);
  cy(g, .112, .112, .005, 0, h + .022, z + arm, BLACKM, 32);
  const sprayY = h * .794;
  bx(g, .112, .034, .048, -.041, sprayY - .017, z + .012, STEEL, { r: .008 });
  cy(g, .021, .012, .193, -.086, sprayY - .055, z + .036, CHROME, 14);
  for (const [r, dz, m] of [[.052, .04, CHROME], [.047, .052, BLACKM]]) {
    const disk = cy(g, r, r, .016, 0, 0, 0, m, 20);
    disk.rotation.x = Math.PI / 2;
    disk.position.set(-.086, sprayY + .158, z + dz);
  }
  tube(g, [[.044, y, z], [.047, y - .32, z + .052], [-.035, y - .422, z + .087],
    [-.133, y - .34, z + .098], [-.134, y + .063, z + .078], [-.086, sprayY - .055, z + .036]], .007, STEEL, 28);
  return g;
}
// ---------- outdoor ----------
function lounger(p) {
  const g = G(), f = woodOr(p.c2, 0.6), { w, d } = p;
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - .02);
    bx(g, .035, .035, d, x, .33, 0, f, { r: .006 });
    for (const z of [-.42 * d, .42 * d]) {
      sqLeg(g, .035, .031, .58, x, 0, z, f);
      cy(g, .012, .014, .012, x, 0, z, BLACKM, 8);
    }
    bx(g, .048, .032, d * .95, x, .58, 0, f, { r: .007 });
  }
  for (let i = 0; i < 7; i++) bx(g, w - 0.06, 0.016, 0.06, 0, 0.35, -d / 2 + 0.2 + i * 0.085, f, { r: 0.004 });
  const back = new THREE.Group(); back.position.set(0, 0.36, -d / 2 + 0.12); back.rotation.x = -0.32; g.add(back);
  for (let i = 0; i < 6; i++) bx(back, w - 0.06, 0.06, 0.016, 0, 0.05 + i * 0.085, 0, f, { r: 0.004 });
  for (const s of [-1, 1]) bx(back, .028, .5, .026, s * (w / 2 - .04), -.025, -.016, f);
  const cm = fab(p.c1);
  sofaPad(g, w - .085, .13, d - .2, 0, .36, .074, cm);
  sofaPad(back, w - .1, .44, .13, 0, .054, .075, cm, true);
  pillow(g, .4, .28, .12, 0, .477, -d / 2 + .292, fab('#E8EEE8'), -.5, .05);
  return g;
}

const C = { fab: 'Fabric', legs: 'Legs', pil: 'Pillows', body: 'Body', top: 'Top', front: 'Fronts', counter: 'Countertop', frame: 'Frame', seat: 'Seat', main: 'Colour', duvet: 'Duvet', base: 'Bed base', head: 'Headboard' };
const SIDE = { k: 'side', label: 'Corner side', type: 'select', opts: [['L', 'Left'], ['R', 'Right']] };
const FRONTS = { k: 'front', label: 'Front style', type: 'select', opts: [['cath', 'Routed, arched (current)'], ['shaker', 'Shaker'], ['flat', 'Flat']] };
// Living
def('sofa', { name: '3-seat sofa', cat: 'Living', w: 2.04, d: 0.89, h: 0.78, c1: '#5D6A80', c2: 'wood_walnut', c3: '#D19A35', colors: [['c1', C.fab], ['c2', C.legs, 'm'], ['c3', C.pil]], wallSnap: true, build: sofa });
def('sofa2', { name: '2-seat sofa', cat: 'Living', w: 1.64, d: 0.89, h: 0.78, c1: '#8C8478', c2: 'wood_walnut', c3: '#C9B79C', colors: [['c1', C.fab], ['c2', C.legs, 'm'], ['c3', C.pil]], wallSnap: true, build: sofa });
def('sofa_l', { name: 'Corner sofa', cat: 'Living', w: 2.85, d: 0.95, h: 0.78, cl: 2.1, side: 'L', c1: '#5D6A80', c2: 'wood_walnut', c3: '#D19A35', colors: [['c1', C.fab], ['c2', C.legs, 'm'], ['c3', C.pil]], params: [SIDE, { k: 'cl', label: 'Return length', type: 'len', min: 1.2, max: 3.5 }], wallSnap: true, build: sofaL });
def('armchair', { name: 'Armchair', cat: 'Living', w: 0.78, d: 0.84, h: 0.78, c1: '#B8A68C', c2: 'wood_walnut', colors: [['c1', C.fab], ['c2', C.legs, 'm']], build: sofa });
def('footstool', { name: 'Upholstered footstool', cat: 'Living', w: 0.9, d: 0.45, h: 0.43, c1: '#435473', c2: 'wood_walnut', colors: [['c1', C.fab], ['c2', C.legs, 'm']], build: p => { const g = G(), f = fab(p.c1, 'velvet'); cushion(g, p.w, p.h - 0.13, p.d, 0, 0.13, 0, f, 0.05); const top = new THREE.Group(); top.position.y = p.h + 0.001; top.rotation.x = -Math.PI / 2; g.add(top); tuft(g, fab(tone(p.c1, -0.35)), -p.w / 2 + 0.07, p.w / 2 - 0.07, -p.d / 2 + 0.07, p.d / 2 - 0.07, 0, 6, 2, top); woodLegs(g, p.w, p.d, 0.13, woodOr(p.c2)); return g; } });
def('pouf', { name: 'Round pouf', cat: 'Living', w: 0.4, d: 0.4, h: 0.42, c1: '#1E2230', colors: [['c1', C.fab]], build: p => { const g = G(), r = p.w / 2, f = fab(p.c1, 'velvet'); const body = lathe([[0, 0], [r - 0.02, 0], [r, 0.02], [r + 0.005, p.h * 0.5], [r, p.h - 0.03], [r - 0.04, p.h - 0.002], [0, p.h + 0.005]], 48); g.add(new THREE.Mesh(body, f)); for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), fab(tone(p.c1, -0.4))); const a = i / 6 * Math.PI * 2; b.position.set(Math.cos(a) * r * 0.5, p.h - 0.002, Math.sin(a) * r * 0.5); g.add(b); } return g; } });
def('coffee', { name: 'Coffee table', cat: 'Living', w: 1.2, d: 0.6, h: 0.45, c1: 'wood_espresso', colors: [['c1', C.main, 'm']], build: p => { const g = G(), m = woodOr(p.c1, 0.4); slab(g, p.w, p.d, 0.035, 0, p.h - 0.035, 0, m, 0.012, 0.005); for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, 0.045, p.h - 0.035, 0.045, sx * (p.w / 2 - 0.04), 0, sz * (p.d / 2 - 0.04), m, { r: 0.006, vgrain: true }); for (const s of [-1, 1]) bx(g, p.w - 0.1, 0.03, 0.022, 0, 0.1, s * (p.d / 2 - 0.04), m, { r: 0.004 }); const n = 8; for (let i = 0; i < n; i++) bx(g, p.w - 0.1, 0.016, (p.d - 0.12) / n - 0.012, 0, 0.13, -p.d / 2 + 0.06 + (i + 0.5) * (p.d - 0.12) / n, m, { r: 0.003 }); return g; } });
def('coffee_round', { name: 'Round coffee table', cat: 'Living', w: 0.8, d: 0.8, h: 0.42, c1: 'wood_oak', c2: '#2a2a2a', colors: [['c1', C.top, 'm'], ['c2', C.legs, 'm']], build: p => table(p, true) });
def('tvbench', { name: 'TV bench', cat: 'Living', w: 1.5, d: 0.4, h: 0.45, c1: '#7E766E', c2: '#2a2a2a', colors: [['c1', C.body, 'm'], ['c2', C.legs, 'm']], wallSnap: true, build: p => { const g = G(); bx(g, p.w, p.h - 0.08, p.d - 0.02, 0, 0.08, -0.01, woodOr(p.c1, 0.5), { r: 0.006 }); cabinetFronts(g, p.w - 0.02, p.h - 0.11, p.d, 0.095, p.c1, 3, 0, { kind: 'flat', knob: 'none', z: p.d / 2 - 0.01 }); for (let i = 0; i < 3; i++) bx(g, 0.12, 0.012, 0.006, -p.w / 3 + i * p.w / 3, p.h - 0.06, p.d / 2 + 0.001, mat(tone(isHex(p.c1) ? p.c1 : '#7E766E', -0.2), 0.5)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, 0.012, 0.012, 0.08, sx * (p.w / 2 - 0.05), 0, sz * (p.d / 2 - 0.06), woodOr(p.c2, 0.4), 12); return g; } });
def('tv', { name: 'TV 55"', cat: 'Living', w: 1.23, d: 0.06, h: 0.71, y: 0.45, c1: '#111214', colors: [['c1', C.frame]], wallSnap: true, build: p => { const g = G(), f = mat(p.c1, 0.35, 0.3); bx(g, p.w, p.h, 0.012, 0, 0.06, 0.012, f, { r: 0.004 }); bx(g, p.w * 0.7, p.h * 0.6, 0.035, 0, 0.06 + p.h * 0.2, -0.01, f, { r: 0.01 }); const scr = new THREE.MeshPhysicalMaterial({ color: '#07090c', roughness: 0.06, clearcoat: 1, metalness: 0.1 }); bx(g, p.w - 0.012, p.h - 0.012, 0.002, 0, 0.066, 0.0185, scr); if (p.y < 0.9) for (const s of [-1, 1]) { const ft = bx(g, 0.05, 0.065, 0.22, s * (p.w / 2 - 0.12), 0, 0.01, f, { r: 0.006 }); ft.rotation.z = s * 0.3; } return g; } });
def('bookshelf', { name: 'Bookshelf', cat: 'Living', w: 0.8, d: 0.28, h: 2.02, c1: '#F2F1ED', colors: [['c1', C.body, 'm']], wallSnap: true, build: p => { const g = G(), m = woodOr(p.c1, 0.5), { w, d, h } = p, R = rng(strHash(p.id || 'b')); for (const s of [-1, 1]) bx(g, 0.018, h, d, s * (w / 2 - 0.009), 0, 0, m, { r: 0.002, vgrain: true }); bx(g, w, 0.018, d, 0, h - 0.018, 0, m); bx(g, w, h, 0.006, 0, 0, -d / 2 + 0.003, m); const n = Math.max(2, Math.round(h / 0.36)); for (let i = 0; i < n; i++) { const y = 0.05 + i * (h - 0.06) / n; bx(g, w - 0.036, 0.018, d - 0.02, 0, y, 0, m); let x = -w / 2 + 0.03; while (x < w / 2 - 0.07 && i > 0) { const bw = 0.018 + R() * 0.035, bh = 0.18 + R() * 0.1, bd = d * (0.6 + R() * 0.2); const bk = bx(g, bw, bh, bd, x + bw / 2, y + 0.018, -d / 2 + bd / 2 + 0.01, mat(['#7a3b2e', '#2e4a5c', '#c9b79c', '#3d5a40', '#d9a23a', '#e6e2da', '#22262d'][Math.floor(R() * 7)], 0.7), { r: 0.003 }); if (R() < 0.08) bk.rotation.z = 0.15; x += bw + 0.003; if (R() < 0.07) x += 0.12; } } return g; } });
def('sideboard', { name: 'Sideboard', cat: 'Living', w: 1.0, d: 0.45, h: 0.85, c1: 'wood_oak_grey', c2: 'wood_oak_grey', colors: [['c1', C.body, 'm'], ['c2', C.legs, 'm']], wallSnap: true, build: p => { const g = G(), m = woodOr(p.c1, 0.55); bx(g, p.w, p.h - 0.16, p.d - 0.02, 0, 0.12, -0.01, m, { r: 0.004 }); slab(g, p.w + 0.04, p.d + 0.025, 0.03, 0, p.h - 0.035, 0, m, 0.01, 0.008); bx(g, p.w + 0.01, 0.025, p.d + 0.005, 0, 0.11, 0, m, { r: 0.006 }); cabinetFronts(g, p.w, p.h - 0.2, p.d, 0.14, p.c1, 2, 0, { kind: 'panel1', z: p.d / 2 - 0.01, knob: 'knob' }); g.children.filter(o => o.geometry === KNOB).forEach(k => k.material = BRASS); const leg = lathe([[0.012, 0], [0.018, 0.01], [0.024, 0.045], [0.02, 0.08], [0.026, 0.105], [0.022, 0.12]], 20); if (hasTex(woodOr(p.c2))) worldUV(leg, true); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = new THREE.Mesh(leg, woodOr(p.c2, 0.55)); l.position.set(sx * (p.w / 2 - 0.05), 0, sz * (p.d / 2 - 0.05)); g.add(l); } return g; } });
def('floorlamp', { name: 'Floor lamp', cat: 'Living', w: 0.42, d: 0.42, h: 1.6, c1: '#EFE8DA', c2: '#2a2a2a', colors: [['c1', 'Shade'], ['c2', C.frame]], lamp: true, build: p => { const g = G(), m = mat(p.c2, 0.35, 0.6); g.add(new THREE.Mesh(lathe([[0, 0], [0.15, 0], [0.155, 0.008], [0.14, 0.022], [0.02, 0.03], [0, 0.03]], 40), m)); cy(g, 0.01, 0.01, p.h - 0.32, 0, 0.03, 0, m, 12); lampShade(g, 0.15, 0.2, 0.3, p.h - 0.31, p.c1); return g; } });
def('tablelamp', { name: 'Table lamp', cat: 'Decor', w: 0.26, d: 0.26, h: 0.45, y: 0.55, c1: '#8E9196', c2: '#202020', style: 'drum', colors: [['c1', 'Shade'], ['c2', 'Base']], params: [{ k: 'style', label: 'Shape', type: 'select', opts: [['drum', 'Drum shade'], ['mushroom', 'Mushroom']] }], lamp: true, build: p => { const g = G(), bm = mat(p.c2, 0.3, 0.6); if (p.style === 'mushroom') { g.add(new THREE.Mesh(lathe([[0, 0], [0.07, 0], [0.072, 0.008], [0.012, 0.02], [0.008, p.h * 0.6], [0, p.h * 0.6]], 32), bm)); const sh = new THREE.Mesh(lathe([[0, p.h], [0.05, p.h - 0.005], [0.1, p.h - 0.03], [p.w * 0.5, p.h * 0.62], [0.005, p.h * 0.6]], 48), shadeMat(p.c1, false)); g.add(sh); } else { g.add(new THREE.Mesh(lathe([[0, 0], [0.065, 0], [0.065, 0.015], [0.012, 0.03], [0.009, p.h * 0.58], [0, p.h * 0.58]], 32), bm)); lampShade(g, p.w * 0.36, p.w * 0.5, p.h * 0.42, p.h * 0.58, p.c1); } return g; } });
def('rug', { name: 'Rug', cat: 'Living', w: 2.4, d: 1.7, h: 0.01, c1: '#E4E0D8', c2: '#B9B2A8', pat: 'waves', colors: [['c1', 'Base'], ['c2', 'Pattern']], params: [{ k: 'pat', label: 'Pattern', type: 'select', opts: [['plain', 'Plain'], ['stripes', 'Stripes'], ['border', 'Border'], ['waves', 'Waves'], ['kilim', 'Kilim'], ['shag', 'Shaggy'], ['chunky', 'Chunky wool knit'], ['jute', 'Jute weave']] }], build: p => { const g = G(); rug(g, p.w, p.d, p); return g; } });
def('rug_round', { name: 'Round rug', cat: 'Living', w: 1.6, d: 1.6, h: 0.01, c1: '#D8CBB4', c2: '#B9A27F', pat: 'border', colors: [['c1', 'Base'], ['c2', 'Pattern']], build: p => { const g = G(); rug(g, p.w, p.w, p, true); return g; } });
def('radiator', { name: 'Radiator', cat: 'Living', w: 1.2, d: 0.1, h: 0.5, y: 0.15, c1: '#F1F0EC', colors: [['c1', C.main]], wallSnap: true, build: p => { const g = G(), m = mat(p.c1, 0.35); for (const z of [0.022, -0.022]) { bx(g, p.w, p.h, 0.016, 0, 0, z, m, { r: 0.005 }); const n = Math.floor(p.w / 0.033); for (let i = 0; i < n; i++) bx(g, 0.012, p.h - 0.03, 0.006, -p.w / 2 + 0.017 + i * 0.033, 0.015, z + Math.sign(z) * 0.009, m, { r: 0.002 }); } const gr = mat(tone(p.c1, -0.25), 0.5); bx(g, p.w - 0.02, 0.004, 0.04, 0, p.h - 0.002, 0, gr); for (let i = 0; i < Math.floor(p.w / 0.02); i++) bx(g, 0.004, 0.006, 0.04, -p.w / 2 + 0.015 + i * 0.02, p.h - 0.001, 0, m); const v = cy(g, 0.016, 0.016, 0.06, -p.w / 2 - 0.02, p.h - 0.08, 0.01, CHROME, 16); cy(g, 0.022, 0.022, 0.05, -p.w / 2 - 0.02, p.h - 0.02, 0.01, mat('#f4f4f2', 0.3), 20); cy(g, 0.009, 0.009, p.y || 0.15, -p.w / 2 - 0.02, -(p.y || 0.15), -0.01, CHROME, 10); cy(g, 0.009, 0.009, p.y || 0.15, p.w / 2 + 0.02, -(p.y || 0.15), -0.01, CHROME, 10); return g; } });
def('curtain', { name: 'Curtains', cat: 'Living', w: 1.6, d: 0.12, h: 2.28, c1: '#7A8DA0', mount: 'rod', colors: [['c1', C.fab]], params: [{ k: 'mount', label: 'Hung from', type: 'select', opts: [['rod', 'Rod on the wall'], ['pocket', 'Track in a ceiling pocket']] }], wallSnap: true, build: curtain });
// Dining
def('dining', { name: 'Dining table', cat: 'Dining', w: 1.2, d: 0.8, h: 0.75, c1: 'wood_espresso', colors: [['c1', C.main, 'm']], build: p => table(p) });
def('dining_round', { name: 'Round dining table', cat: 'Dining', w: 1.1, d: 1.1, h: 0.75, c1: 'wood_beech', c2: 'wood_beech', colors: [['c1', C.top, 'm'], ['c2', 'Base', 'm']], build: p => table(p, true) });
def('chair', { name: 'Dining chair', cat: 'Dining', w: 0.44, d: 0.51, h: 0.92, c1: 'wood_beech', c2: '#A9A49B', colors: [['c1', C.frame, 'm'], ['c2', C.seat]], build: chair });
def('stool', { name: 'Bar stool', cat: 'Dining', w: 0.4, d: 0.4, h: 0.66, c1: '#2a2a2a', c2: 'wood_oak', colors: [['c1', C.frame], ['c2', C.seat, 'm']], build: p => { const g = G(), m = mat(p.c1, 0.4, 0.5); g.add(new THREE.Mesh(lathe([[0, p.h - 0.04], [0.17, p.h - 0.04], [0.18, p.h - 0.03], [0.18, p.h - 0.01], [0.17, p.h], [0, p.h]], 40), woodOr(p.c2, 0.45))); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const l = cy(g, 0.012, 0.012, p.h - 0.04, Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14, m, 10); l.rotation.set(Math.sin(a) * 0.08, 0, -Math.cos(a) * 0.08); } const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.007, 8, 40), m); ring.rotation.x = Math.PI / 2; ring.position.y = 0.25; g.add(ring); return g; } });
def('bench', { name: 'Bench', cat: 'Dining', w: 1.2, d: 0.35, h: 0.45, c1: 'wood_oak', colors: [['c1', C.main, 'm']], build: p => { const g = G(), m = woodOr(p.c1, 0.5); slab(g, p.w, p.d, 0.04, 0, p.h - 0.04, 0, m, 0.01, 0.005); for (const s of [-1, 1]) bx(g, 0.04, p.h - 0.04, p.d - 0.06, s * (p.w / 2 - 0.1), 0, 0, m, { r: 0.004, vgrain: true }); return g; } });
def('pendant', { name: 'Ceiling lamp', cat: 'Dining', w: 0.45, d: 0.45, h: 0.7, hang: true, c1: '#EDE6D6', c2: '#2a2a2a', style: 'dome', colors: [['c1', 'Shade'], ['c2', 'Cord']], params: [{ k: 'style', label: 'Shape', type: 'select', opts: [['drum', 'Drum'], ['dome', 'Dome'], ['globe', 'Globe']] }, { k: 'h', label: 'Drop from ceiling', type: 'len', min: 0.2, max: 1.6 }], lamp: true, build: p => { const g = G(), r = p.w / 2, sh = p.style === 'drum' ? 0.2 : p.style === 'dome' ? r * 0.65 : r * 2; cy(g, 0.003, 0.003, Math.max(0.02, p.h - sh), 0, sh, 0, mat(p.c2, 0.5), 6); g.add(Object.assign(new THREE.Mesh(lathe([[0, p.h], [0.055, p.h], [0.055, p.h - 0.015], [0.045, p.h - 0.025], [0, p.h - 0.025]], 24), mat(p.c2, 0.4, 0.3)))); if (p.style === 'dome') { const m = new THREE.Mesh(lathe([[0.015, sh], [0.05, sh - 0.01], [r * 0.7, sh * 0.55], [r * 0.95, sh * 0.12], [r, 0], [r - 0.004, 0]], 48), mat(p.c1, 0.4, 0.2)); m.material = m.material.clone(); m.material.side = THREE.DoubleSide; g.add(m); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), LAMPS_ON.v ? new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffe2b0', emissiveIntensity: 2 }) : OPAL); bulb.position.y = sh * 0.35; g.add(bulb); } else if (p.style === 'globe') blob(g, r, 0, r, 0, shadeMat(p.c1, false)); else { lampShade(g, r, r, sh, 0, p.c1); cy(g, r - .007, r - .007, .003, 0, sh - .01, 0, ledMat(), 32); const dif = cy(g, r - 0.006, r - 0.006, 0.003, 0, 0.004, 0, OPAL, 48); dif.userData.ns = true; } return g; } });
def('track', { name: 'Track light', cat: 'Dining', w: 1.2, d: 0.06, h: 0.16, hang: true, c1: '#F2F2F0', c2: '#F2F2F0', colors: [['c1', 'Rail'], ['c2', 'Spots']], lamp: true, build: p => { const g = G(), rm = mat(p.c1, 0.4), sm = mat(p.c2, 0.4); bx(g, p.w, 0.028, 0.034, 0, p.h - 0.028, 0, rm, { r: 0.006 }); const head = lathe([[0, 0], [0.028, 0], [0.032, 0.01], [0.032, 0.085], [0.024, 0.1], [0, 0.1]], 24); const n = Math.max(2, Math.round(p.w / 0.35)); for (let i = 0; i < n; i++) { const x = -p.w / 2 + (i + 0.5) * p.w / n; cy(g, 0.007, 0.007, 0.045, x, p.h - 0.075, 0, sm, 8); const s = new THREE.Mesh(head, sm); s.position.set(x, p.h - 0.075, 0); s.rotation.x = Math.PI - 0.55 - (i % 2) * 0.3; s.rotation.z = (i - n / 2 + 0.5) * 0.18; g.add(s); } return g; } });
def('spots', { name: 'Ceiling spots', cat: 'Decor', w: 0.3, d: 0.3, h: 0.14, hang: true, c1: '#F2F2F0', colors: [['c1', C.main]], lamp: true, build: p => { const g = G(), m = mat(p.c1, 0.4); g.add(new THREE.Mesh(lathe([[0, p.h], [0.085, p.h], [0.085, p.h - 0.012], [0.07, p.h - 0.02], [0, p.h - 0.02]], 32), m)); const head = lathe([[0, 0], [0.026, 0], [0.03, 0.01], [0.03, 0.075], [0.022, 0.09], [0, 0.09]], 24); for (let i = 0; i < 3; i++) { const a = i * 2.094, s = new THREE.Mesh(head, m); s.position.set(Math.cos(a) * 0.055, p.h - 0.035, Math.sin(a) * 0.055); s.rotation.set(Math.PI + Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); g.add(s); } return g; } });
// Bedroom
def('bed_double', { name: 'Double bed 180', cat: 'Bedroom', w: 1.8, d: 2.05, h: 1.05, c1: '#E3E5EA', c2: '#2F3446', c3: '#E8E4DC', colors: [['c1', C.duvet], ['c2', C.base], ['c3', C.head]], wallSnap: true, build: bed });
def('bed_single', { name: 'Single bed 90', cat: 'Bedroom', w: 0.9, d: 2.05, h: 0.9, c1: '#C9D4DC', c2: '#E8E6E0', c3: '#E8E6E0', colors: [['c1', C.duvet], ['c2', C.base], ['c3', C.head]], wallSnap: true, build: bed });
def('nightstand', { name: 'Nightstand', cat: 'Bedroom', w: 0.4, d: 0.35, h: 0.55, c1: '#26262B', colors: [['c1', C.main]], wallSnap: true, build: p => { const g = G(), m = mat(p.c1, 0.4, 0.4); for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, 0.016, p.h, 0.016, sx * (p.w / 2 - 0.008), 0, sz * (p.d / 2 - 0.008), m, { r: 0.003 }); for (const y of [0.07, p.h - 0.016]) for (const sz of [-1, 1]) bx(g, p.w, 0.016, 0.016, 0, y, sz * (p.d / 2 - 0.008), m, { r: 0.003 }); bx(g, p.w - 0.01, 0.014, p.d - 0.01, 0, p.h - 0.015, 0, m, { r: 0.003 }); bx(g, p.w - 0.03, 0.14, p.d - 0.03, 0, p.h - 0.17, 0, m, { r: 0.004 }); front(g, p.w - 0.035, 0.125, 0.012, 0, p.h - 0.165, p.d / 2 - 0.01, isHex(p.c1) ? tone(p.c1, 0.06) : p.c1, 'flat'); bx(g, 0.06, 0.012, 0.012, 0, p.h - 0.11, p.d / 2 + 0.002, BRASS, { r: 0.004 }); bx(g, p.w - 0.02, 0.01, p.d - 0.02, 0, 0.075, 0, m); return g; } });
def('wardrobe', { name: 'Wardrobe', cat: 'Bedroom', w: 1.0, d: 0.58, h: 2.01, c1: '#F1F0EC', front: 'flat', colors: [['c1', C.front, 'm']], wallSnap: true, params: [{ k: 'doors', label: 'Doors', type: 'int', min: 1, max: 6 }, { k: 'sliding', label: 'Sliding doors', type: 'bool' }, { k: 'mirror', label: 'Mirror door', type: 'bool' }, { k: 'front', label: 'Door style', type: 'select', opts: [['flat', 'Flat'], ['frame3', 'Framed panels'], ['panel1', 'Raised panel']] }], build: wardrobe });
def('closet', { name: 'Built-in sliding wardrobe', cat: 'Bedroom', w: 2.7, d: 0.58, h: 2.36, c1: '#F2F1ED', sliding: true, doors: 3, front: 'flat', colors: [['c1', C.front, 'm']], wallSnap: true, params: [{ k: 'doors', label: 'Doors', type: 'int', min: 1, max: 6 }, { k: 'mirror', label: 'Mirror door', type: 'bool' }, { k: 'front', label: 'Door style', type: 'select', opts: [['flat', 'Flat'], ['frame3', 'Framed panels'], ['panel1', 'Raised panel']] }], build: wardrobe });
def('dresser', { name: 'Chest of drawers', cat: 'Bedroom', w: 0.8, d: 0.48, h: 0.78, c1: '#E9E4DA', colors: [['c1', C.main, 'm']], wallSnap: true, build: p => { const g = G(), m = woodOr(p.c1, 0.5); bx(g, p.w, p.h - 0.1, p.d - 0.02, 0, 0.08, -0.01, m, { r: 0.004 }); slab(g, p.w + 0.02, p.d + 0.01, 0.022, 0, p.h - 0.022, 0, m, 0.006, 0.005); cabinetFronts(g, p.w - 0.02, p.h - 0.12, p.d, 0.09, p.c1, 1, 4, { kind: 'flat', knob: 'knob', z: p.d / 2 - 0.01 }); woodLegs(g, p.w, p.d, 0.08, m, 0.04); return g; } });
def('desk', { name: 'Desk with drawers', cat: 'Bedroom', w: 1.4, d: 0.5, h: 0.75, c1: '#F1F0EC', c2: '#F1F0EC', colors: [['c1', C.top, 'm'], ['c2', C.body, 'm']], wallSnap: true, build: p => { const g = G(), m = woodOr(p.c2, 0.45); slab(g, p.w, p.d, 0.03, 0, p.h - 0.03, 0, woodOr(p.c1, 0.4), 0.006, 0.004); bx(g, 0.025, p.h - 0.03, p.d - 0.04, -p.w / 2 + 0.03, 0, 0, m, { r: 0.003 }); bx(g, p.w - 0.5, 0.1, 0.02, -0.18, p.h - 0.13, -p.d / 2 + 0.03, m, { r: 0.003 }); const g2 = G(); bx(g2, 0.4, 0.6, p.d - 0.06, 0, 0.07, -0.01, m, { r: 0.004 }); cabinetFronts(g2, 0.4, 0.58, p.d - 0.04, 0.075, isHex(p.c2) ? p.c2 : '#F1F0EC', 1, 3, { kind: 'flat', knob: 'bar' }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), BLACKM); w.position.set(sx * 0.16, 0.03, sz * (p.d / 2 - 0.08)); g2.add(w); } g2.position.x = p.w / 2 - 0.22; g.add(g2); return g; } });
def('office_chair', { name: 'Office chair', cat: 'Bedroom', w: 0.62, d: 0.62, h: 1.0, c1: '#5E6670', c2: '#2a2a2a', colors: [['c1', C.seat], ['c2', C.frame]], build: p => { const g = G(), m = mat(p.c2, 0.4, 0.4), f = fab(p.c1); for (let i = 0; i < 5; i++) { const a = i * 1.2566, b = bx(g, 0.3, 0.025, 0.04, Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15, m, { r: 0.008 }); b.rotation.y = -a; const w = new THREE.Mesh(new THREE.SphereGeometry(0.027, 12, 10), BLACKM); w.position.set(Math.cos(a) * 0.29, 0.027, Math.sin(a) * 0.29); g.add(w); } cy(g, 0.022, 0.03, 0.34, 0, 0.08, 0, CHROME, 16); cushion(g, 0.5, 0.08, 0.48, 0, 0.42, 0.02, f, 0.035); const bk = new THREE.Group(); bk.position.set(0, 0.55, -0.22); bk.rotation.x = -0.12; g.add(bk); cushion(bk, 0.46, 0.45, 0.07, 0, 0, 0, f, 0.03); bx(g, 0.05, 0.16, 0.03, 0, 0.42, -0.24, m); for (const s of [-1, 1]) { bx(g, 0.03, 0.18, 0.03, s * 0.24, 0.46, -0.02, m, { r: 0.008 }); bx(g, 0.06, 0.025, 0.24, s * 0.24, 0.64, 0.02, mat('#1c1c1c', 0.6), { r: 0.01 }); } return g; } });
// Kitchen (fronts default to the routed, arched style seen in the photos)
const KC = [['c1', C.front], ['c2', C.counter, 'k']];
const kdef = (type, name, w, kind, extra = {}) => def(type, Object.assign({ name, cat: 'Kitchen', w, d: 0.6, h: 0.91, c1: '#F2F2EF', c2: 'marble_white', front: 'cath', colors: KC, wallSnap: true, params: [FRONTS], build: p => baseCab(p, kind) }, extra));
kdef('base', 'Base cabinet', 0.6, 'doors', { style: 'doors', n: 4, params: [FRONTS, { k: 'style', label: 'Front', type: 'select', opts: [['doors', 'Doors'], ['drawers', 'Drawers']] }, { k: 'n', label: 'Drawers', type: 'int', min: 2, max: 6 }] });
kdef('sink', 'Sink cabinet, double bowl', 0.9, 'sink');
kdef('oven', 'Oven + induction hob', 0.6, 'oven');
kdef('dishwasher', 'Dishwasher', 0.6, 'dish');
kdef('counter_open', 'Counter, open below', 1.05, 'open', { unit: 'rack', params: [{ k: 'unit', label: 'End unit', type: 'select', opts: [['rack', 'Bottle rack'], ['drawers', 'Drawers'], ['none', 'None']] }] });
def('island', { name: 'Kitchen island', cat: 'Kitchen', w: 1.8, d: 0.9, h: 0.91, c1: '#2F3B45', c2: 'oak_natural', colors: KC, build: p => { const g = G(); bx(g, p.w - 0.1, 0.1, p.d - 0.4, 0, 0, -0.15, DARK); bx(g, p.w - 0.1, 0.78, p.d - 0.35, 0, 0.1, -0.15, mat(p.c1, 0.5), { r: 0.003 }); const f = G(); cabinetFronts(f, p.w - 0.1, 0.76, p.d - 0.35, 0.11, p.c1, 1, 3, { kind: 'flat', knob: 'bar' }); f.position.z = -0.15; f.rotation.y = Math.PI; g.add(f); slab(g, p.w, p.d, 0.04, 0, 0.88, 0, mat(p.c2, 0.4), 0.01, 0.005); return g; } });
def('fridge', { name: 'Fridge, tall', cat: 'Kitchen', w: 0.6, d: 0.65, h: 1.86, c1: '#F4F4F1', colors: [['c1', C.front]], wallSnap: true, build: p => { const g = G(), m = mat(p.c1, 0.3); bx(g, p.w, p.h, p.d - 0.05, 0, 0, -0.025, m, { r: 0.006 }); bx(g, p.w - 0.004, p.h - 0.01, 0.05, 0, 0.005, p.d / 2 - 0.025, m, { r: 0.012 }); handle(g, 'bar', -p.w / 2 + 0.05, p.h * 0.55, p.d / 2, 0.6, false, STEEL, 0.7); return g; } });
def('upper', { name: 'Wall cabinet', cat: 'Kitchen', w: 0.8, d: 0.35, h: 0.78, y: 1.42, c1: '#F2F2EF', glass: false, front: 'cath', cornice: true, colors: [['c1', C.front]], params: [{ k: 'glass', label: 'Glass doors', type: 'bool' }, { k: 'cornice', label: 'Top moulding', type: 'bool' }, FRONTS], wallSnap: true, build: upperCab });
def('upper_open', { name: 'Open wall shelves', cat: 'Kitchen', w: 0.5, d: 0.35, h: 0.78, y: 1.42, c1: '#F2F2EF', cornice: true, colors: [['c1', C.main, 'm']], params: [{ k: 'cornice', label: 'Top moulding', type: 'bool' }], wallSnap: true, build: upperOpen });
def('spice', { name: 'Narrow drawer column', cat: 'Kitchen', w: 0.22, d: 0.35, h: 0.78, y: 1.42, c1: '#F2F2EF', colors: [['c1', C.front]], wallSnap: true, build: p => { const g = G(), m = mat(p.c1, 0.5); bx(g, p.w, p.h, p.d - 0.02, 0, 0, -0.01, m, { r: 0.002 }); cabinetFronts(g, p.w, p.h, p.d, 0, p.c1, 1, 5, { kind: 'drawer', z: p.d / 2 - 0.011 }); cornice(g, p.w, p.d, p.h, m); return g; } });
def('hood', { name: 'Cooker hood + cabinet', cat: 'Kitchen', w: 0.6, d: 0.35, h: 0.78, y: 1.42, c1: '#F2F2EF', colors: [['c1', C.front]], wallSnap: true, build: cookerHood });
def('backsplash', { name: 'Wall tiles / panel', cat: 'Kitchen', w: 1.2, d: 0.012, h: 0.51, y: 0.91, c1: 'tile_white_15', colors: [['c1', 'Surface', 'w']], wallSnap: true, build: p => { const g = G(); const m = bx(g, p.w, p.h, 0.012, 0, 0, 0, mat(p.c1), { uv: true }); m.userData.ns = true; return g; } });
// Bath
def('toilet', { name: 'Wall-hung toilet', cat: 'Bath', w: 0.36, d: 0.52, h: 0.42, c1: '#FBFBF9', colors: [['c1', C.main]], wallSnap: true, build: toilet });
def('vanity', { name: 'Vanity with basin', cat: 'Bath', w: 0.8, d: 0.46, h: 0.88, c1: 'wood_driftwood', colors: [['c1', C.body, 'm']], wallSnap: true, build: bathVanity });
def('tall_bath', { name: 'Tall wall cabinet', cat: 'Bath', w: 0.3, d: 0.22, h: 1.2, y: 0.95, c1: 'wood_driftwood', colors: [['c1', C.body, 'm']], wallSnap: true, build: p => { const g = G(); bx(g, p.w, p.h, p.d - 0.02, 0, 0, -0.01, woodOr(p.c1, 0.5), { r: 0.003, vgrain: true }); front(g, p.w - 0.004, p.h - 0.004, 0.018, 0, 0.002, p.d / 2 - 0.01, p.c1, 'flat'); handle(g, 'bar', -p.w / 2 + 0.04, 0.22, p.d / 2 + 0.0, 0.3, false); return g; } });
def('shower', { name: 'Shower with glass doors', cat: 'Bath', w: 1.2, d: 0.9, h: 2.0, c1: 'mosaic_greige', side: 'none', colors: [['c1', 'Floor', 'f']], params: [{ k: 'side', label: 'Side glass', type: 'select', opts: [['none', 'None'], ['L', 'Left'], ['R', 'Right']] }], build: shower });
def('bathtub', { name: 'Bathtub', cat: 'Bath', w: 1.7, d: 0.75, h: 0.58, c1: '#FBFBF9', colors: [['c1', C.main]], wallSnap: true, build: p => { const g = G(); bx(g, p.w, p.h, p.d, 0, 0, 0, PORC, { r: 0.04, seg: 4 }); const inner = new THREE.Mesh(new THREE.SphereGeometry(0.5, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#eef2f3', 0.1)); inner.scale.set(p.w - 0.16, 0.42, p.d - 0.16); inner.rotation.x = Math.PI; inner.position.y = p.h + 0.001; g.add(inner); return g; } });
def('washer', { name: 'Washing machine', cat: 'Bath', w: 0.6, d: 0.6, h: 0.85, c1: '#F7F7F5', colors: [['c1', C.main]], wallSnap: true, build: p => { const g = G(); bx(g, p.w, p.h, p.d, 0, 0, 0, mat(p.c1, 0.3), { r: 0.015 }); const r = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.028, 16, 48), CHROME); r.position.set(0, 0.42, p.d / 2 + 0.012); g.add(r); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.15, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#25343d', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.85 })); dome.scale.y = 0.25; dome.rotation.x = Math.PI / 2; dome.position.set(0, 0.42, p.d / 2 + 0.01); g.add(dome); bx(g, 0.18, 0.07, 0.01, -p.w / 2 + 0.12, p.h - 0.11, p.d / 2, mat('#ececea', 0.35), { r: 0.006 }); bx(g, p.w - 0.25, 0.07, 0.006, 0.08, p.h - 0.11, p.d / 2 + 0.001, mat('#d8d8d5', 0.4)); const k = cy(g, 0.025, 0.025, 0.02, 0.18, 0, 0, CHROME, 24); k.rotation.x = Math.PI / 2; k.position.set(0.18, p.h - 0.075, p.d / 2 + 0.01); return g; } });
def('mirror_led', { name: 'Mirror with light', cat: 'Bath', w: 0.6, d: 0.04, h: 0.75, y: 1.05, c1: '#d9d9d6', colors: [['c1', C.frame]], wallSnap: true, build: bathMirror });
def('towel', { name: 'Heated towel rail', cat: 'Bath', w: 0.5, d: 0.08, h: 0.9, y: 0.4, c1: '#c8ccce', colors: [['c1', C.main]], wallSnap: true, build: p => { const g = G(), m = mat(p.c1, 0.2, 0.9); for (const s of [-1, 1]) cy(g, 0.012, 0.012, p.h, s * p.w / 2, 0, 0.03, m, 12); for (let i = 0; i < 7; i++) { const b = cy(g, 0.008, 0.008, p.w, 0, 0, 0.03, m, 10); b.rotation.z = Math.PI / 2; b.position.y = 0.06 + i * (p.h - 0.1) / 6; } return g; } });
// Outdoor
def('grill', { name: 'Gas grill', cat: 'Outdoor', w: 1.32, d: 0.62, h: 1.15, c1: '#1E1F21', c2: '#9AA0A4', colors: [['c1', C.body], ['c2', 'Doors']], build: p => { const g = G(), m = mat(p.c1, 0.45, 0.35), H = p.h; bx(g, 0.66, 0.6, 0.55, 0, 0.1, 0, m, { r: 0.01 }); for (const s of [-1, 1]) bx(g, 0.305, 0.52, 0.012, s * 0.158, 0.13, 0.28, mat(p.c2, 0.3, 0.75), { r: 0.006 }); for (const s of [-1, 1]) handle(g, 'bar', s * 0.03, 0.55, 0.286, 0.1, false, STEEL); bx(g, 0.68, 0.2, 0.57, 0, 0.7, 0, m, { r: 0.015 }); const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.68, 40, 1, false, 0, Math.PI), m); lid.rotation.z = Math.PI / 2; lid.scale.set(1, 1, 0.85); lid.position.y = 0.9; g.add(lid); handle(g, 'bar', 0, 1.0, 0.27, 0.9, true, STEEL); for (const s of [-1, 1]) slab(g, (p.w - 0.68) / 2, 0.46, 0.025, s * (0.34 + (p.w - 0.68) / 4), 0.875, 0, mat('#55595d', 0.4, 0.5), 0.01, 0.004); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, 0.03, 0.03, 0.1, sx * 0.28, 0, sz * 0.22, BLACKM, 16); for (let i = 0; i < 3; i++) { const k = cy(g, 0.022, 0.022, 0.025, 0, 0, 0, mat('#b3271e', 0.5), 16); k.rotation.x = Math.PI / 2; k.position.set(-0.16 + i * 0.16, 0.8, 0.295); } return g; } });
def('lounger', { name: 'Lounge chair', cat: 'Outdoor', w: 0.66, d: 0.85, h: 0.85, c1: '#E3E6DF', c2: '#9FB2A0', colors: [['c1', 'Cushion'], ['c2', C.frame, 'm']], build: lounger });
def('side_table', { name: 'Side table', cat: 'Outdoor', w: 0.45, d: 0.45, h: 0.5, c1: 'wood_oak', c2: 'wood_oak', colors: [['c1', C.top, 'm'], ['c2', C.legs, 'm']], build: p => table(p, true) });
// Decor
def('art', { name: 'Wall art', cat: 'Decor', w: 0.9, d: 0.03, h: 0.6, y: 1.25, c1: '#7FA3C2', c2: '#D2C08F', c3: '#F4F2EC', colors: [['c1', 'Colour 1'], ['c2', 'Colour 2'], ['c3', C.frame]], wallSnap: true, build: p => { const g = G(), fm = mat(p.c3, 0.45); for (const [w, h, x, y] of [[p.w, 0.025, 0, 0], [p.w, 0.025, 0, p.h - 0.025], [0.025, p.h, -p.w / 2 + 0.0125, 0], [0.025, p.h, p.w / 2 - 0.0125, 0]]) bx(g, w, h, 0.03, x, y, 0, fm, { r: 0.004 }); const pl = new THREE.Mesh(new THREE.PlaneGeometry(p.w - 0.05, p.h - 0.05), artMat(p.c1, p.c2, strHash(p.id || 'a'))); pl.position.set(0, p.h / 2, 0.006); g.add(pl); bx(g, p.w - 0.05, p.h - 0.05, 0.01, 0, 0.025, -0.006, mat('#e8e4dc', 0.9)); return g; } });
def('shelf', { name: 'Wall shelf', cat: 'Decor', w: 0.8, d: 0.22, h: 0.03, y: 1.5, c1: '#F1F0EC', colors: [['c1', C.main, 'm']], wallSnap: true, build: p => { const g = G(), m = woodOr(p.c1, 0.5); slab(g, p.w, p.d, 0.025, 0, 0, 0, m, 0.004, 0.003); for (const s of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(p.d - 0.04, 0); sh.quadraticCurveTo(0.02, -0.02, 0, -0.15); sh.closePath(); const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.018, bevelEnabled: false }); const b = new THREE.Mesh(geo, m); b.rotation.y = -Math.PI / 2; b.position.set(s * (p.w / 2 - 0.12) - 0.009, 0, -p.d / 2); g.add(b); } return g; } });
def('mirror', { name: 'Mirror', cat: 'Decor', w: 0.4, d: 0.03, h: 1.3, y: 0.5, c1: '#1f1f1f', colors: [['c1', C.frame]], wallSnap: true, build: p => { const g = G(); bx(g, p.w, p.h, 0.022, 0, 0, 0, mat(p.c1, 0.4, 0.3), { r: 0.006 }); bx(g, p.w - 0.03, p.h - 0.03, 0.004, 0, 0.015, 0.012, MIRROR); return g; } });
// Structure
def('box', { name: 'Box / built-in', cat: 'Structure', w: 1.0, d: 0.5, h: 2.4, c1: '#F1F0EB', colors: [['c1', 'Surface', 'w']], build: p => { const g = G(); bx(g, p.w, p.h, p.d, 0, 0, 0, mat(p.c1), { uv: true }); return g; } });
def('column', { name: 'Column', cat: 'Structure', w: 0.3, d: 0.3, h: 2.4, c1: '#F1F0EB', colors: [['c1', 'Surface', 'w']], build: p => { const g = G(); bx(g, p.w, p.h, p.d, 0, 0, 0, mat(p.c1), { uv: true }); return g; } });
