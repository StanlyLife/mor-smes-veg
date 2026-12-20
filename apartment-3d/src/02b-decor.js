// ---------- pieces for the "Renovated" design: walnut, travertine, bronze and linen (from the client's mood renders) ----------
M('herring_warm', 'Varmbrun eik · Fiskebein', 'f', { gen: 'herring', o: { base: '#85562F', vary: 0.24, w: 0.09, L: 0.54, contrast: 0.34, seed: 31 }, rough: 0.62, clearcoat: 0.16, clearcoatRough: 0.44, bump: 1.15, rot: -45 });
M('herring_dark', 'Mørkebrun eik · Fiskebein', 'f', { gen: 'herring', o: { base: '#5C3B28', vary: 0.2, w: 0.09, L: 0.54, contrast: 0.32, seed: 32 }, rough: 0.58, clearcoat: 0.20, clearcoatRough: 0.42, bump: 1.15, rot: -45 });
M('herring_walnut_dark', 'Mørk valnøtt · Fiskebein', 'f', { gen: 'herring', o: { base: '#50301C', vary: 0.28, w: 0.10, L: 0.60, contrast: 0.30, rings: 10, seed: 47 }, rough: 0.42, clearcoat: 0.36, clearcoatRough: 0.26, bump: 0.95, rot: -45 });
M('paint_taupe', 'Taupe', 'wc', { color: '#786757', rough: 0.92 });
M('paint_umber_taupe', 'Mørk gråbrun', 'wc', { color: '#5A4C3E', rough: 0.93 });
M('paint_beige', 'Beige', 'wc', { color: '#CBBDA6', rough: 0.92 });
M('paint_studio_green', 'F&B Studio Green nr. 93', 'wc', { color: '#28342A', rough: 0.94 });
M('paint_olive_heritage', 'F&B Olive nr. 13', 'wc', { color: '#50543B', rough: 0.93 });
M('limewash_marrakesh', 'Jotun 1623 Marrakesh kalkmaling', 'w', { gen: 'limewash', o: { base: '#807060', vary: 0.32, size: 2.4, seed: 73 }, rough: 0.94, bump: 0.85 });
M('limewash_sand', 'Varm sand · Kalkmaling', 'w', { gen: 'limewash', o: { base: '#BFB095', vary: 0.28, size: 2.4, seed: 74 }, rough: 0.94, bump: 0.8 });
M('vinyl_herring_dark', 'Mørk klikkvinyl · Fiskebein', 'f', { gen: 'herring', o: { base: '#523829', vary: 0.16, w: 0.12, L: 0.6, contrast: 0.26, seed: 41 }, rough: 0.62, clearcoat: 0.14, clearcoatRough: 0.46, bump: 1.1, rot: -45 });
M('gerflor_herring', 'Gerflor Blomma Natural · Fiskebein', 'f', { gen: 'herring', o: { base: '#C6A378', vary: 0.15, w: 0.12, L: 0.6, contrast: 0.24, seed: 42 }, rough: 0.68, bump: 1, rot: -45 });
M('tile_dove_60', 'Genesis Dove 60×60 · Veggflis', 'fw', { gen: 'tiles', o: { base: '#CFCBC2', grout: '#BDB8AF', tw: 0.6, th: 0.6, cols: 2, rows: 2, vary: 0.04, gw: 0.002, stone: { ang: -0.35 } }, rough: 0.42, bump: 1.2 });
M('mosaic_terra', 'Terra Chiaro 5×5 · Gulvmosaikk', 'fw', { gen: 'tiles', o: { base: '#CBBFA9', grout: '#B3A690', tw: 0.05, th: 0.05, cols: 20, rows: 20, vary: 0.11, gw: 0.003 }, rough: 0.55, bump: 1.4 });
M('oak_saeljan', 'SÄLJAN · Eikelaminat', 'k', wood('#C49B6C', { pw: 0.045, rows: 16, pl: 0.9, vary: 0.14, bevel: 0.0005, contrast: 0.25, seed: 43, res: 512 }, 0.35));
GEN.slats = o => { // Deco HDPS slatted panel: repeating light-oak slats with dark recessed shadow grooves
  const S = o.res || 512, n = o.n || 12, size = o.size || 0.484, ppm = S / size, R = rng(o.seed || 44);
  const out = woodCanvases(S, (D, B, Rg) => {
    for (let q = 0; q < D.length; q += 4) { D[q] = 28; D[q + 1] = 24; D[q + 2] = 20; D[q + 3] = 255; B[q] = B[q + 1] = B[q + 2] = 0; B[q + 3] = 255; Rg[q] = Rg[q + 1] = Rg[q + 2] = 235; Rg[q + 3] = 255; }
    const pitch = S / n, gap = Math.max(4, Math.round(pitch * 0.34));
    for (let i = 0; i < n; i++) {
      const y0 = Math.round(i * pitch + gap / 2), h = Math.max(4, Math.round(pitch - gap));
      woodRect(D, B, Rg, S, 0, y0, S, h, true, ppm, tone(o.base, (R() - 0.5) * 0.09), R() * 4e9, { bevel: 0.0015, contrast: 0.22, rings: 26 });
    }
  }, o.vertical);
  return { ...out, size: [size, size] };
};
M('slats_oak', 'Deco HDPS · Spiler i lys eik', 'wc', { gen: 'slats', o: { base: '#CFAF85', n: 12, size: 0.484, seed: 44 }, rough: 0.6, bump: 2.2 });
M('slats_oak_z', 'Deco HDPS · Lys eik på tvers', 'c', { gen: 'slats', o: { base: '#CFAF85', n: 12, size: 0.484, vertical: true, seed: 45 }, rough: 0.6, bump: 2.2 });
M('wallpaper_struct', 'Hvit strukturtapet (dagens)', 'w', { gen: 'struct', o: { base: '#ECEAE4', size: 0.5 }, rough: 0.88, bump: 1.4 });
GEN.struct = o => { // embossed vinyl wallpaper: irregular raised blobs a few millimetres across; tiles every o.size metres
  const S = 512, mk = () => { const c = mkCanvas(S, S); return [c, c.getContext('2d')]; }, [c, g] = mk(), [b, gb] = mk(), D = g.createImageData(S, S), B = gb.createImageData(S, S), base = hexRgb(o.base); ntab();
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const q = (y * S + x) * 4, r = clamp((nt(x, y) * 0.55 + nt(x * 2 + 77, y * 2 + 31) * 0.45 - 0.44) * 4.5, 0, 1), k = 0.94 + 0.06 * r;
    D.data[q] = base[0] * k; D.data[q + 1] = base[1] * k; D.data[q + 2] = base[2] * k; D.data[q + 3] = 255; B.data[q] = B.data[q + 1] = B.data[q + 2] = 50 + 190 * r; B.data[q + 3] = 255;
  }
  g.putImageData(D, 0, 0); gb.putImageData(B, 0, 0); return { c, size: [o.size, o.size], bump: b };
};
M('paint_greige_warm', 'Varm greige', 'wc', { color: '#B3A690', rough: 0.9 });
M('tile_white_vert', 'Hvit flis 7,5×30 · Stående', 'w', { gen: 'tiles', o: { base: '#F4F2EC', grout: '#E2DED5', tw: 0.075, th: 0.3, cols: 12, rows: 3, vary: 0.035, sheen: 1, gw: 0.002 }, rough: 0.18, clearcoat: 0.65, clearcoatRough: 0.12, bump: 1.2 });
M('quartz_white', 'Hvit kvarts', 'k', { gen: 'marble', o: { base: '#F2F0EB', vein: '#B5B0A6', size: 1.4, veins: 12 }, rough: 0.18, clearcoat: 0.55, clearcoatRough: 0.15 });
M('travertine', 'Travertin', 'mk', { gen: 'travertine', o: { base: '#DDD1BC', size: 1.5 }, rough: 0.55, clearcoat: 0.12, clearcoatRough: 0.45, bump: 1.1 });
M('wood_walnut_mid', 'Mellombrun valnøttfinér', 'm', { ...veneer('#5B3D2A', { seed: 33, vary: 0.08, cathedral: 0.35, contrast: 0.22, rings: 9 }), rough: 0.46, clearcoat: 0.22, clearcoatRough: 0.38, bump: 0.26 });
M('walnut_architect', 'Oljet amerikansk valnøttfinér', 'mw', { ...veneer('#3E2517', { seed: 49, vary: 0.14, cathedral: 0.75, contrast: 0.28, rings: 8, res: 1024 }), rough: 0.44, clearcoat: 0.28, clearcoatRough: 0.32, bump: 0.30 });
M('ceramic_speckle', 'Spettet keramikk', 'm', { gen: 'noise', o: { base: '#DDD6C9', size: 0.4, chips: ['#8E8576', '#A79E8E', '#5F584E'], chipN: 2500, cmin: 1, cmax: 2.5, grain: 8 }, rough: 0.45 });
GEN.travertine = o => { // banded limestone with small open pores (not tiled: one tile covers 1.5 m)
  const S = 512, mk = () => { const c = mkCanvas(S, S); return [c, c.getContext('2d')]; }, [c, g] = mk(), [b, gb] = mk();
  const D = g.createImageData(S, S), B = gb.createImageData(S, S), lt = hexRgb(o.base), dk = hexRgb(tone(o.base, -0.13));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const q = (y * S + x) * 4, band = fbm(x / 220 + 3, y / 7 + fbm(x / 90, y / 60, 2) * 4, 3), cloud = fbm(x / 50 + 11, y / 50 + 5, 2);
    const t = clamp(0.5 + (band - 0.5) * 1.6 + (cloud - 0.5) * 0.4, 0, 1), pore = vnoise(x / 3, y / 1.4) > 0.84 && band < 0.5, k = pore ? 0.78 : 1, n = 10 * (vnoise(x / 1.3, y / 1.3) - 0.5);
    for (let ch = 0; ch < 3; ch++) D.data[q + ch] = (dk[ch] + (lt[ch] - dk[ch]) * t) * k + n;
    D.data[q + 3] = 255; B.data[q] = B.data[q + 1] = B.data[q + 2] = pore ? 40 : 190 + 40 * t; B.data[q + 3] = 255;
  }
  g.putImageData(D, 0, 0); gb.putImageData(B, 0, 0); return { c, size: [o.size, o.size], bump: b };
};
META.add('lampI'); META.add('lampR');
const BRONZE = mat('#7C5A35', 0.24, 0.90);

// soft light wash (LED strips, lit shelves, wall lights), drawn only while the lamps are on; faces +z
const GLOWTEX = {};
function glowTex(kind) {
  if (GLOWTEX[kind]) return GLOWTEX[kind];
  const c = mkCanvas(128, 128), g = c.getContext('2d');
  if (kind === 'radial') { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }
  else {
    const v = g.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(0.3, 'rgba(255,255,255,.45)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 128, 128);
    g.globalCompositeOperation = 'destination-in'; const h = g.createLinearGradient(0, 0, 128, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.12, 'rgba(0,0,0,1)'); h.addColorStop(0.88, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = h; g.fillRect(0, 0, 128, 128);
  }
  return (GLOWTEX[kind] = new THREE.CanvasTexture(c));
}
function glow(g, w, h, x, y, z, color = '#ffcf8f', a = 0.5, kind = 'top') {
  if (!LAMPS_ON.v) return null;
  const m = new THREE.MeshBasicMaterial({ map: glowTex(kind), color, transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false });
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); me.position.set(x, y + h / 2, z); me.userData.ns = true; me.userData.noAO = true; g.add(me); return me;
}
const ledMat = () => LAMPS_ON.v ? new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffcb7a', emissiveIntensity: 2.3 }) : mat('#d9d4ca', 0.5);

// ---------- small styling objects ----------
const VASES = [[[0, 0], [0.05, 0], [0.075, 0.05], [0.085, 0.11], [0.06, 0.17], [0.03, 0.2], [0.032, 0.22], [0, 0.22]], [[0, 0], [0.04, 0], [0.09, 0.06], [0.1, 0.1], [0.09, 0.14], [0.05, 0.17], [0.045, 0.19], [0, 0.19]], [[0, 0], [0.035, 0], [0.04, 0.12], [0.045, 0.24], [0.035, 0.26], [0, 0.26]]];
function vase(g, x, y, z, s, m, shape = 0) { const me = new THREE.Mesh(lathe(VASES[shape % 3].map(([r, h]) => [r * s, h * s]), 32), m); me.position.set(x, y, z); g.add(me); return me; }
const BOOKC = ['#6B5A48', '#C9BBA2', '#3F4A3C', '#8A6D50', '#E6DFD2', '#5A4A42', '#A39885'];
function bookStack(g, x, y, z, n, R) { // lying books; returns the height of the top
  let yy = y;
  for (let i = 0; i < n; i++) { const t = 0.022 + R() * 0.018, b = bx(g, 0.22 + R() * 0.06, t, 0.16 + R() * 0.05, x + (R() - 0.5) * 0.02, yy, z + (R() - 0.5) * 0.02, mat(BOOKC[Math.floor(R() * BOOKC.length)], 0.8), { r: 0.002 }); b.rotation.y = (R() - 0.5) * 0.2; yy += t; }
  return yy;
}
function booksUpright(g, x, y, z, n, R) { let xx = x; for (let i = 0; i < n; i++) { const t = 0.02 + R() * 0.02, h = 0.18 + R() * 0.06; bx(g, t, h, 0.15 + R() * 0.04, xx, y, z, mat(BOOKC[Math.floor(R() * BOOKC.length)], 0.8), { r: 0.002 }); xx += t + 0.002; } return xx; }
const BOTTLE = lathe([[0, 0], [0.037, 0], [0.038, 0.2], [0.03, 0.235], [0.013, 0.262], [0.013, 0.31], [0, 0.31]], 24);
const WINEGLASS = lathe([[0, 0], [0.035, 0], [0.035, 0.003], [0.005, 0.008], [0.004, 0.1], [0.022, 0.11], [0.038, 0.15], [0.034, 0.205], [0.0335, 0.205], [0.036, 0.15], [0.02, 0.112], [0, 0.112]], 24);
const BOTTLEM = ['#2a1a12', '#1f2a1c', '#3b1a1c', '#6e4a1c'].map(c => { const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 }); m.envMapIntensity = 1; return m; });
function bottle(g, x, y, z, k) { const b = new THREE.Mesh(BOTTLE, BOTTLEM[k % BOTTLEM.length]); b.position.set(x, y, z); g.add(b); cy(g, 0.0385, 0.0385, 0.07, x, y + 0.06, z, mat(['#EDE6D6', '#D8C9A6', '#F3F0E8'][k % 3], 0.8), 24); }
function wineGlass(g, x, y, z) { const m = new THREE.Mesh(WINEGLASS, GLASS); m.position.set(x, y, z); g.add(m); }
function bowl(g, x, y, z, r, m) { const me = new THREE.Mesh(lathe([[0, 0], [r * 0.45, 0], [r * 0.85, r * 0.22], [r, r * 0.5], [r * 0.96, r * 0.52], [r * 0.8, r * 0.27], [r * 0.4, r * 0.08], [0, r * 0.07]], 40), m); me.position.set(x, y, z); g.add(me); return me; }
function candle(g, x, y, z, h = 0.08, r = 0.028) {
  cy(g, r, r, h, x, y, z, mat('#F2EDE3', 0.7), 20);
  if (LAMPS_ON.v) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffb347', emissiveIntensity: 3 })); f.scale.y = 2; f.position.set(x, y + h + 0.016, z); f.userData.ns = true; g.add(f); }
}
function candlestick(g, x, y, z, h) { const m = new THREE.Mesh(lathe([[0, 0], [0.04, 0], [0.04, 0.008], [0.012, 0.02], [0.009, h * 0.5], [0.014, h * 0.55], [0.008, h * 0.6], [0.008, h - 0.012], [0.018, h - 0.008], [0.018, h], [0, h]], 24), BRASS); m.position.set(x, y, z); g.add(m); candle(g, x, y + h, z, 0.2, 0.011); }

// ---------- lights ----------
function sconce(p) { // bronze wall light with a frosted glass cylinder
  const g = G(), m = mat(p.c2, 0.32, 0.85), { d, h } = p, zc = d / 2 - 0.045, ya = h * 0.26;
  bx(g, 0.07, 0.16, 0.012, 0, ya - 0.08, -d / 2 + 0.006, m, { r: 0.004 });
  const arm = cy(g, 0.007, 0.007, d - 0.05, 0, 0, 0, m, 10); arm.rotation.x = Math.PI / 2; arm.position.set(0, ya, -d / 2 + 0.012 + (d - 0.05) / 2);
  cy(g, 0.03, 0.022, 0.03, 0, ya - 0.02, zc, m, 24);
  cy(g, 0.034, 0.034, h * 0.64, 0, ya + 0.01, zc, shadeMat(p.c1, false), 32);
  cy(g, 0.037, 0.037, 0.008, 0, ya + 0.01 + h * 0.64, zc, m, 24);
  glow(g, 0.7, 0.9, 0, ya + 0.15 - 0.45, -d / 2 + 0.002, '#ffcf8f', 0.45, 'radial');
  return g;
}
function petalGeo(len, wid, cup, lift) { // one petal: tapered at the hub, rounded tip, cupped across, tip curling up
  const geo = new THREE.PlaneGeometry(1, 1, 10, 16), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) * 2, t = pos.getY(i) + 0.5, hw = wid / 2 * Math.pow(Math.sin(Math.PI * (0.12 + 0.82 * t)), 0.75);
    pos.setXYZ(i, 0.03 + t * len, cup * u * u * (hw / (wid / 2)) + lift * t * t, u * hw);
  }
  geo.computeVertexNormals(); return geo;
}
function petalLamp(p) { // petal ceiling light: n linen petals around a bronze hub; 'flush' sits close to the ceiling
  const g = G(), r = p.w / 2, n = p.petals || 8, metal = mat(p.c2, 0.32, 0.85), sh = shadeMat(p.c1), flush = p.style === 'flush';
  const hubY = flush ? 0.07 : 0.1, len = r * 0.9, pg = petalGeo(len, len * (flush ? 0.66 : 0.58), 0.03, flush ? 0.09 : 0.07);
  g.add(new THREE.Mesh(lathe([[0, p.h], [0.07, p.h], [0.07, p.h - 0.012], [0.055, p.h - 0.022], [0, p.h - 0.022]], 32), metal));
  cy(g, 0.006, 0.006, Math.max(0.01, p.h - hubY - 0.02), 0, hubY, 0, metal, 10);
  g.add(new THREE.Mesh(lathe([[0, hubY - 0.035], [0.03, hubY - 0.03], [0.045, hubY - 0.005], [0.03, hubY + 0.02], [0, hubY + 0.025]], 32), metal));
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(pg, sh); m.position.y = hubY - 0.012; m.rotation.order = 'YZX'; m.rotation.y = (i + 0.5) * 2 * Math.PI / n; m.rotation.z = flush ? 0.32 : 0.14; g.add(m); }
  if (LAMPS_ON.v) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffd9a0', emissiveIntensity: 2.2 })); b.position.y = hubY + 0.01; b.userData.ns = true; g.add(b); }
  return g;
}
// ---------- living room ----------
function displayUnit(p) { // walnut cabinet with open shelves above, LED strip under every shelf
  const g = G(), { w, d, h } = p, body = woodOr(p.c1, 0.45), top = woodOr(p.c2, 0.35), back = woodOr(p.c3 || p.c1, 0.55), R = rng(strHash(p.id || 'disp'));
  const baseH = 0.88, sd = Math.min(0.32, d - 0.06), zc = -d / 2 + sd / 2, led = ledMat();
  bx(g, w - 0.04, 0.08, d - 0.06, 0, 0, -0.03, DARK);
  bx(g, w, baseH - 0.11, d - 0.02, 0, 0.08, -0.01, body, { vgrain: true });
  slab(g, w + 0.01, d + 0.005, 0.03, 0, baseH - 0.03, 0, top, 0.004, 0.003);
  const n = Math.max(1, Math.round(w / 0.42)), dw = w / n;
  for (let i = 0; i < n; i++) { const x = -w / 2 + dw * (i + 0.5); front(g, dw - 0.004, baseH - 0.115, 0.019, x, 0.082, d / 2 - 0.0095, p.c1, 'flat'); bx(g, 0.012, 0.12, 0.012, x + (n === 1 || i % 2 === 0 ? 1 : -1) * (dw / 2 - 0.04), baseH - 0.3, d / 2 + 0.012, BRONZE, { r: 0.004 }); }
  const y0 = baseH, H = h - y0, ns = 3;
  bx(g, w - 0.04, H - 0.03, 0.014, 0, y0, -d / 2 + 0.007, back, { vgrain: true });
  for (const s of [-1, 1]) bx(g, 0.022, H, sd, s * (w / 2 - 0.011), y0, zc, body, { vgrain: true });
  bx(g, w, 0.03, sd, 0, h - 0.03, zc, body);
  const lv = [...Array(ns)].map((_, i) => y0 + (H - 0.03) * (i + 1) / (ns + 1));
  for (const y of lv) slab(g, w - 0.044, sd - 0.01, 0.025, 0, y, zc - 0.005, body, 0.002, 0.003);
  const floors = [y0, ...lv.map(v => v + 0.025)], tops = [...lv, h - 0.03], xl = -w / 2 + 0.07, xr = w / 2 - 0.07, zs = zc + 0.01;
  for (let i = 0; i < floors.length; i++) {
    const y = floors[i], yc = tops[i];
    bx(g, w - 0.08, 0.005, 0.02, 0, yc - 0.006, zc + sd / 2 - 0.035, led);
    glow(g, w - 0.04, (yc - y) * 0.98, 0, y, -d / 2 + 0.016, '#ffbe66', 0.78);
    if (p.fill === 'bar') {
      if (i === 0) for (let k = 0; k < 3; k++) bottle(g, xl + 0.02 + k * 0.09, y, zs, k + 1);
      else if (i === 1) { const m = Math.max(2, Math.floor((xr - xl) / 0.085)); for (let k = 0; k < m; k++) bottle(g, xl + 0.02 + k * (xr - xl - 0.04) / (m - 1), y, zs, k); }
      else if (i === 2) { const m = Math.max(2, Math.floor((xr - xl) / 0.08)); for (let k = 0; k < m; k++) wineGlass(g, xl + 0.02 + k * (xr - xl - 0.04) / (m - 1), y, zs); }
      else { vase(g, xl + 0.06, y, zs, 0.9, GLASS, 1); bottle(g, xr - 0.05, y, zs, 2); }
    } else if (p.fill !== 'none') {
      const cer = () => mat(['#D9D2C5', '#6E5B4A', '#2E2B28', '#B9A48A'][Math.floor(R() * 4)], 0.4);
      if (i === 0) { bookStack(g, xl + 0.1, y, zs, 3, R); vase(g, xr - 0.07, y, zs, 1.1, cer(), 1); }
      else if (i === 1) { vase(g, xl + 0.08, y, zs, 0.9, cer(), 0); bowl(g, xr - 0.1, y, zs, 0.08, cer()); }
      else if (i === 2) { booksUpright(g, xl, y, zs, 6, R); vase(g, xr - 0.06, y, zs, 0.7, cer(), 2); }
      else { vase(g, (xl + xr) / 2, y, zs, 1.0, cer(), R() < 0.5 ? 0 : 1); }
    }
  }
  return g;
}
function coffeeBlock(p) { // thick stone top on two plinths
  const g = G(), m = woodOr(p.c1, 0.5), { w, d, h } = p, t = 0.08;
  bx(g, w, t, d, 0, h - t, 0, m, { r: 0.01 });
  for (const s of [-1, 1]) bx(g, 0.22, h - t, d * 0.66, s * (w / 2 - 0.3), 0, 0, m, { r: 0.006 });
  if (p.decor) { const R = rng(strHash(p.id || 'cb')), yb = bookStack(g, -w * 0.18, h, -0.03, 2, R); candle(g, -w * 0.18 + 0.06, yb, 0.0, 0.07); candle(g, -w * 0.18 - 0.04, yb, -0.05, 0.1); bowl(g, w * 0.24, h, 0.08, 0.11, BRONZE); if (!HERO_MODELS.has('olive_vase')) vase(g, w * 0.06, h, -0.14, 0.95, mat('#5E4A38', 0.35), 1); }
  return g;
}
// ---------- dining ----------
function chairUph(p) { // upholstered chair with a wrap-around back on tapered walnut legs
  const g = G(), wd = woodOr(p.c1, 0.45), f = fab(p.c2), { w, d, h } = p, sh = 0.47;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = cy(g, 0.016, 0.011, sh - 0.075, sx * (w / 2 - 0.05), 0, sz * (d / 2 - 0.065), wd, 12); l.rotation.x = sz * 0.05; l.rotation.z = -sx * 0.03; }
  cushion(g, w, 0.1, d - 0.04, 0, sh - 0.1, 0.02, f, 0.04);
  const bw = w + 0.01, bh = h - sh + 0.07, geo = new THREE.BoxGeometry(bw, bh, 0.055, 18, 6, 1), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), u = x / (bw / 2), t = (y + bh / 2) / bh; pos.setX(i, x * (1 - 0.08 * t)); pos.setZ(i, pos.getZ(i) + 0.075 * u * u); pos.setY(i, y - 0.03 * u * u * t); }
  geo.computeVertexNormals(); worldUV(geo);
  const back = new THREE.Mesh(geo, f); back.position.set(0, sh - 0.07 + bh / 2, -d / 2 + 0.04); back.rotation.x = -0.1; g.add(back);
  return g;
}
function sideboardFluted(p) { // reeded walnut doors on tapered legs
  const g = G(), { w, d, h } = p, body = woodOr(p.c2, 0.45), leg = 0.16;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = sqLeg(g, 0.04, 0.026, leg, sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.06), body); l.rotation.z = -sx * 0.06; }
  bx(g, w, h - leg - 0.025, d - 0.02, 0, leg, -0.01, body, { r: 0.004 });
  slab(g, w + 0.01, d + 0.005, 0.025, 0, h - 0.025, 0, body, 0.006, 0.004);
  const n = Math.max(1, Math.round(w / 0.45)), dw = w / n;
  for (let i = 0; i < n; i++) front(g, dw - 0.006, h - leg - 0.05, 0.022, -w / 2 + dw * (i + 0.5), leg + 0.012, d / 2 - 0.006, p.c1, 'fluted');
  if (p.decor) { const R = rng(strHash(p.id || 'sb')); bookStack(g, -w * 0.1, h, 0.0, 2, R); bowl(g, w * 0.08, h, 0.02, 0.12, mat('#3A332C', 0.35)); candlestick(g, w * 0.25, h, -0.06, 0.18); candlestick(g, w * 0.3, h, -0.02, 0.15); vase(g, w * 0.42, h, -0.05, 1.1, mat('#5E4A38', 0.35), 0); }
  return g;
}
function lampCeramic(p) { // table lamp: speckled ceramic body, linen drum shade
  const g = G(), base = woodOr(p.c2, 0.45);
  g.add(new THREE.Mesh(lathe([[0, 0], [0.07, 0], [0.105, 0.04], [0.125, 0.13], [0.115, 0.22], [0.07, 0.29], [0.035, 0.31], [0.035, 0.33], [0, 0.33]], 40), base));
  cy(g, 0.012, 0.012, 0.06, 0, 0.33, 0, BRASS, 12);
  lampShade(g, p.w * 0.4, p.w * 0.5, 0.27, p.h - 0.28, p.c1);
  blob(g, 0.012, 0, p.h + 0.005, 0, BRASS);
  return g;
}
// ---------- kitchen ----------
function tallCab(p) { // full-height column (pantry or integrated fridge) with two doors
  const g = G(), { w, h, d } = p, body = mat(p.c1, 0.5), z = d / 2 - 0.011, lo = (h - 0.1) * 0.62;
  const fk = p.front || 'flat';
  bx(g, w - 0.02, 0.1, d - 0.08, 0, 0, -0.03, DARK);
  bx(g, w, h - 0.1, d - 0.02, 0, 0.1, -0.01, body, { vgrain: true });
  front(g, w - 0.004, lo - 0.004, 0.019, 0, 0.102, z, p.c1, fk);
  front(g, w - 0.004, h - 0.1 - lo - 0.006, 0.019, 0, 0.1 + lo + 0.002, z, p.c1, fk);
  if (p.knob && p.knob !== 'none') {
    const x = -w / 2 + (fk === 'shaker' ? .031 : .045);
    handle(g, p.knob, x, .1 + lo - .25, z + .0095, w, false, cabinetMetal(fk), .4);
    handle(g, p.knob, x, .1 + lo + .148, z + .0095, w, false, cabinetMetal(fk), .19);
  }
  return g;
}
function glassDoors(g, p, n, z) { // framed clear-glass doors with a lit interior, glasses and white dishes
  const { w, h, d } = p, dw = w / n, fm = mat(p.c1, 0.42), inside = woodOr(p.c1, 0.55), R = rng(strHash(p.id || 'gd')), fw = 0.05;
  bx(g, w - 0.036, h - 0.036, 0.006, 0, 0.018, -d / 2 + 0.016, mat('#E9E2D4', 0.6));
  for (const y of [h / 3, 2 * h / 3]) slab(g, w - 0.04, d - 0.07, 0.014, 0, y, -0.02, inside, 0.002, 0.002);
  const led = ledMat();
  for (let k = 0; k < 3; k++) {
    const y = k === 0 ? 0.018 : k * h / 3 + 0.014, yc = k === 2 ? h - 0.018 : (k + 1) * h / 3;
    bx(g, w - 0.06, 0.005, 0.015, 0, yc - 0.006, d / 2 - 0.06, led); glow(g, w - 0.05, (yc - y) * 0.95, 0, y, -d / 2 + 0.02, '#ffd29a', 0.6);
    const xs = -w / 2 + 0.08, xe = w / 2 - 0.08;
    if (k === 2) { const m = Math.max(2, Math.floor((xe - xs) / 0.08)); for (let i = 0; i < m; i++) wineGlass(g, xs + i * (xe - xs) / (m - 1), y, -0.03); }
    else if (k === 1) { for (let i = 0; i < 2; i++) bowl(g, xs + 0.04 + i * 0.16, y, -0.03, 0.065, PORC); for (let i = 0; i < 3; i++) cy(g, 0.04, 0.036, 0.09, xe - 0.02 - i * 0.09, y, -0.02, PORC, 24); }
    else { for (let i = 0; i < 6; i++) cy(g, 0.11, 0.1, 0.012, xs + 0.1, y + i * 0.013, -0.04, PORC, 32); for (let i = 0; i < 3; i++) bowl(g, xe - 0.08, y + i * 0.03, -0.03, 0.07, PORC); }
  }
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + dw * (i + 0.5);
    bx(g, dw - 0.004, fw, 0.019, x, 0.002, z, fm); bx(g, dw - 0.004, fw, 0.019, x, h - fw - 0.002, z, fm);
    for (const s of [-1, 1]) bx(g, fw, h - 2 * fw - 0.004, 0.019, x + s * (dw / 2 - fw / 2 - 0.002), fw + 0.002, z, fm);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(dw - 2 * fw, h - 2 * fw - 0.004), GLASS); pane.position.set(x, h / 2, z + 0.004); pane.userData.noAO = true; g.add(pane);
    if (p.knob && p.knob !== 'none') handle(g, p.knob, x + (n === 1 || i % 2 === 0 ? 1 : -1) * (dw / 2 - 0.03), Math.min(h / 2, p.knob === 'bar' ? .148 : .08), z + .0095, dw, false, STEEL, Math.min(.19, h * .77));
  }
}
// moody atmospheric oil-painting landscape (rich museum depth & dark gallery frame)
function landscapeMat(c1, c2, seed, aspect) {
  const k = 'land2' + c1 + c2 + seed + aspect.toFixed(2); if (RUGTEX.has(k)) return RUGTEX.get(k);
  const W = 1024, H = Math.round(W / aspect), cv = mkCanvas(W, H), g = cv.getContext('2d'), R = rng(seed), hz = H * (0.48 + R() * 0.08);
  const sky = g.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, tone(c1, -0.36)); sky.addColorStop(0.6, tone(c1, -0.06)); sky.addColorStop(1, '#dfc99e');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // Atmospheric luminous clouds
  for (let i = 0; i < 85; i++) { g.fillStyle = rgba(tone(c1, R() < 0.55 ? 0.28 : -0.32), 0.14); g.beginPath(); g.ellipse(R() * W, R() * hz * 0.92, 65 + R() * 180, 14 + R() * 38, 0, 0, 7); g.fill(); }
  const ridge = (y0, amp, col, a, f) => { g.fillStyle = rgba(col, a); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) g.lineTo(x, y0 - amp * fbm(x / f + y0, y0 * 0.01, 3)); g.lineTo(W, H); g.fill(); };
  ridge(hz, H * 0.16, mixHex(c1, c2, 0.52), 0.72, 220); ridge(hz + H * 0.04, H * 0.12, tone(c2, -0.25), 0.85, 140);
  const water = '#d4bf96', wx = W * (0.36 + R() * 0.28); g.fillStyle = water; g.beginPath(); g.moveTo(wx - W * 0.04, hz + H * 0.05); g.bezierCurveTo(wx + W * 0.1, hz + H * 0.15, wx - W * 0.3, hz + H * 0.3, wx - W * 0.15, H); g.lineTo(wx + W * 0.32, H); g.bezierCurveTo(wx + W * 0.05, hz + H * 0.3, wx + W * 0.2, hz + H * 0.14, wx + W * 0.04, hz + H * 0.05); g.fill();
  for (let i = 0; i < 55; i++) { g.strokeStyle = rgba('#f5e7c4', 0.32); g.lineWidth = 1.2 + R() * 2.4; const y = hz + H * 0.08 + R() * H * 0.4, x = wx - W * 0.1 + (R() - 0.5) * W * 0.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 22 + R() * 55, y); g.stroke(); }
  const tree = (cx, cy, r, dark) => { for (let i = 0; i < 290; i++) { const a = R() * 6.28, rr = r * Math.sqrt(R()); g.fillStyle = rgba(tone(c2, (R() - 0.55) * 0.55 - (dark ? 0.42 : 0.24)), 0.24 + R() * 0.28); g.beginPath(); g.ellipse(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 1.15, 5 + R() * 14, 3 + R() * 9, R() * 3, 0, 7); g.fill(); } g.strokeStyle = rgba(tone(c2, -0.65), 0.7); g.lineWidth = 3.5; g.beginPath(); g.moveTo(cx, cy + r * 0.55); g.lineTo(cx + (R() - 0.5) * 6, cy + r * 1.6); g.stroke(); };
  for (let i = 0; i < 10; i++) { const left = i < 5, cx = left ? R() * W * 0.34 : W * (0.66 + R() * 0.34), r = H * (0.09 + R() * 0.11); tree(cx, hz - r * 0.22 + R() * H * 0.14, r, i % 2 === 0); }
  for (let i = 0; i < 7; i++) tree(W * (0.14 + R() * 0.72), hz - H * 0.02, H * 0.045, false);
  // Deep dark vignette foreground bank (classical oil contrast)
  g.fillStyle = rgba(tone(c2, -0.62), 0.92); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, H - H * 0.11 - H * 0.08 * fbm(x / 85, 7, 2)); g.lineTo(W, H); g.fill();
  const vig = g.createRadialGradient(W * 0.5, H * 0.46, W * 0.2, W * 0.5, H * 0.5, W * 0.65);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(18,14,10,0.42)'); g.fillStyle = vig; g.fillRect(0, 0, W, H);
  const id = g.getImageData(0, 0, W, H), dd = id.data; for (let i = 0; i < dd.length; i += 4) { const p = i / 4, v = (vnoise((p % W) / 1.5, Math.floor(p / W) / 1.5) - 0.5) * 18; dd[i] += v; dd[i + 1] += v; dd[i + 2] += v; } g.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  const m = new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 0.004, roughness: 0.62 }); RUGTEX.set(k, m); return m;
}
// Two paper prints rendered at catalogue resolution, with the same editable
// pigment and frame colours as the original artwork. Caches survive room edits.
function printMat(p) {
  const key = ['print', p.style, p.c1, p.c2, p.w, p.h].join('|');
  if (RUGTEX.has(key)) return RUGTEX.get(key);
  const W = 896, H = Math.round(W / clamp(p.w / p.h, .7, 2.8));
  const cv = mkCanvas(W, H), ctx = cv.getContext('2d'), R = rng(213);
  ctx.fillStyle = '#F2EBDD'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  const inset = Math.min(W, H) * .09;
  ctx.beginPath(); ctx.rect(inset, inset, W - 2 * inset, H - 2 * inset); ctx.clip();
  const wash = ctx.createLinearGradient(0, 0, 0, H);
  wash.addColorStop(0, p.c1); wash.addColorStop(.5, '#F1EADB'); wash.addColorStop(1, tone(p.c1, -.12));
  ctx.fillStyle = wash; ctx.fillRect(0, 0, W, H);
  if (p.style === 'fjord') {
    const horizon = .64 * H;
    ctx.fillStyle = '#EFD5AC'; ctx.beginPath(); ctx.arc(.65*W, .415*H, .065*H, 0, 2*Math.PI); ctx.fill();
    for (let k = 0; k < 7; k++) {
      const c = mixHex('#F1E6D8', tone(p.c2, -.56), .21 + .126 * k);
      for (let x = 0; x < W; x++) {
        const side = k % 2 ? x / W : 1 - x / W;
        const height = (side ** (1 + .3*k) * .5 + .18 * fbm(x / 171, 80 + k, 7) - .05*k) * H;
        if (height < 0) continue;
        ctx.fillStyle = c; ctx.fillRect(x, horizon - height, 1, height);
        ctx.fillStyle = rgba(c, .57); ctx.fillRect(x, horizon, 1, height * .91);
      }
    }
    for (let j = 0; j < 2200; j++) {
      ctx.fillStyle = rgba(R() > .4 ? '#F9EDD2' : p.c2, .14 + R()*.2);
      ctx.fillRect(R() * W, horizon + R() * H * .29, 1 + R() * 33, .6 + R());
    }
  } else {
    ctx.fillStyle = '#B9754E'; ctx.beginPath(); ctx.arc(.37*W, .415*H, .17*Math.min(W,H), 0, 2*Math.PI); ctx.fill();
    for (const [i, ink] of ['#A99978', p.c2, '#E3D5B9', '#413E34'].entries()) {
      ctx.fillStyle = ink; ctx.beginPath(); ctx.moveTo(0,H);
      for (let x = 0; x <= W; x++) {
        const swell = .11 * Math.sin(x / W * 6.2 + i * 2.25) + .02 * fbm(x / 184, i, 5);
        ctx.lineTo(x, (.48 + i * .107 + swell) * H + R());
      }
      ctx.lineTo(W,H); ctx.fill();
    }
  }
  ctx.restore();
  const print = ctx.getImageData(0, 0, W, H);
  for (let i = 0; i < print.data.length; i += 4) {
    const ink = (R() - .5) * 31;
    for (let j = 0; j < 3; j++) print.data[i+j] += ink;
  }
  ctx.putImageData(print, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: .67, envMapIntensity: ENV_I.v });
  RUGTEX.set(key, m);
  return m;
}
function landscapeArt(p) {
  const g = G(), fm = mat(p.c3 || '#281E17', .43, .23), fw = .021;
  for (const [w, h, x, y] of [[p.w, fw, 0, 0], [p.w, fw, 0, p.h - fw], [fw, p.h, -p.w / 2 + fw / 2, 0], [fw, p.h, p.w / 2 - fw / 2, 0]]) bx(g, w, h, 0.042, x, y, 0, fm, { r: 0.003 });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(p.w - 2 * fw, p.h - 2 * fw), p.style !== 'landscape' ? printMat(p) : landscapeMat(p.c1, p.c2, strHash(p.id || 'l'), (p.w - 2 * fw) / (p.h - 2 * fw))); pl.position.set(0, p.h / 2, 0.006); g.add(pl);
  bx(g, p.w - 2 * fw, p.h - 2 * fw, 0.012, 0, fw, -0.008, mat('#e8e4dc', 0.9));
  return g;
}
{ const base = CAT.art.build; CAT.art.style = 'abstract'; CAT.art.params = [{ k: 'style', label: 'Motif', type: 'select', opts: [['abstract', 'Abstract'], ['landscape', 'Misty landscape'], ['fjord', 'Fjordlys'], ['coast', 'Kystlandskap']] }]; CAT.art.build = p => ['landscape', 'fjord', 'coast'].includes(p.style) ? landscapeArt(p) : base(p); }
CAT.dining.style = 'classic'; CAT.dining.params = [{ k: 'style', label: 'Shape', type: 'select', opts: [['classic', 'Square legs, apron'], ['soft', 'Rounded corners, tapered legs']] }];
const KNOBS = { k: 'knob', label: 'Handles', type: 'select', opts: [['knob', 'Knobs (current)'], ['bar', 'Bar handles'], ['none', 'Handleless']] };
for (const t of ['base', 'sink', 'oven', 'dishwasher', 'counter_open', 'upper']) CAT[t].params = [...CAT[t].params, KNOBS];

def('sconce', { name: 'Wall light', cat: 'Living', w: 0.1, d: 0.16, h: 0.34, y: 1.45, c1: '#F4EBDD', c2: '#94704A', lamp: true, lampI: 0.9, lampR: 3.5, colors: [['c1', 'Glass'], ['c2', 'Metal']], wallSnap: true, build: sconce });
def('petal', { name: 'Petal ceiling light', cat: 'Dining', w: 0.7, d: 0.7, h: 0.75, hang: true, c1: '#EADBC2', c2: '#94704A', style: 'pendant', petals: 8, lamp: true, colors: [['c1', 'Petals'], ['c2', 'Metal']], params: [{ k: 'style', label: 'Mount', type: 'select', opts: [['pendant', 'Pendant'], ['flush', 'Close to the ceiling']] }, { k: 'h', label: 'Drop from ceiling', type: 'len', min: 0.2, max: 1.6 }, { k: 'petals', label: 'Petals', type: 'int', min: 5, max: 12 }], build: petalLamp });
def('display', { name: 'Lit display shelving', cat: 'Living', w: 0.8, d: 0.42, h: 2.25, c1: 'wood_walnut', c2: 'wood_walnut', c3: 'wood_walnut', fill: 'decor', colors: [['c1', C.body, 'm'], ['c2', C.top, 'm'], ['c3', 'Back panel', 'm']], params: [{ k: 'fill', label: 'Contents', type: 'select', opts: [['decor', 'Vases and books'], ['bar', 'Bar: bottles and glasses'], ['none', 'Empty']] }], wallSnap: true, build: displayUnit });
def('coffee_block', { name: 'Stone coffee table', cat: 'Living', w: 1.2, d: 0.7, h: 0.4, c1: 'travertine', decor: true, colors: [['c1', C.main, 'm']], params: [{ k: 'decor', label: 'Styling (books, candles, bowl)', type: 'bool' }], build: coffeeBlock });
def('side_drum', { name: 'Drum side table', cat: 'Living', w: 0.4, d: 0.4, h: 0.55, c1: '#94704A', colors: [['c1', C.main]], build: p => { const g = G(), m = mat(p.c1, 0.3, 0.85), r = p.w / 2, h = p.h; g.add(new THREE.Mesh(lathe([[0, 0], [r * 0.85, 0], [r * 0.85, 0.012], [r * 0.6, 0.05], [r * 0.48, h * 0.45], [r * 0.6, h - 0.09], [r * 0.98, h - 0.035], [r, h], [0, h]], 48), m)); return g; } });
def('chair_uph', { name: 'Upholstered dining chair', cat: 'Dining', w: 0.5, d: 0.56, h: 0.86, c1: 'wood_walnut', c2: '#D9D0C1', colors: [['c1', C.legs, 'm'], ['c2', C.seat]], build: chairUph });
def('sideboard_fluted', { name: 'Fluted sideboard', cat: 'Living', w: 1.8, d: 0.45, h: 0.8, c1: '#5E4231', c2: 'wood_walnut', decor: true, colors: [['c1', C.front], ['c2', C.body, 'm']], params: [{ k: 'decor', label: 'Styling (candles, bowl, books)', type: 'bool' }], wallSnap: true, build: sideboardFluted });
def('lamp_ceramic', { name: 'Ceramic table lamp', cat: 'Decor', w: 0.4, d: 0.4, h: 0.66, y: 0.8, c1: '#EFE6D6', c2: 'ceramic_speckle', lamp: true, colors: [['c1', 'Shade'], ['c2', 'Base', 'm']], build: lampCeramic });
def('tall_cab', { name: 'Tall cabinet / built-in fridge', cat: 'Kitchen', w: 0.6, d: 0.6, h: 2.36, c1: '#F2F2EF', knob: 'bar', colors: [['c1', C.front]], params: [KNOBS], wallSnap: true, build: tallCab });

// ---------- Blender 5.3 Hero GLB integrations + Forslag 3 Walnut Panel Wall & Olive Greenery ----------
function voileMat() {
  const k = 'mat_voile';
  if (MATC.has(k)) return MATC.get(k);
  const m = new THREE.MeshPhysicalMaterial({ color: '#FAF8F4', roughness: 0.85, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false, sheen: 0.35, sheenColor: new THREE.Color('#ffffff') });
  m.envMapIntensity = ENV_I.v * 0.6; MATC.set(k, m); return m;
}
function leafMat(col) {
  const k = 'leaf|' + col;
  if (MATC.has(k)) return MATC.get(k);
  const m = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.56, side: THREE.DoubleSide, sheen: 0.25, sheenColor: new THREE.Color('#a4b096') });
  m.envMapIntensity = ENV_I.v * 0.8; MATC.set(k, m); return m;
}

// Wrap existing hero furniture builders with Blender 5.3 sculpted GLBs (instant fallback to procedural if offline/Artifact)
{
  const baseSofa = CAT.sofa.build;
  CAT.sofa.build = p => {
    const h = heroClone('sofa_hotel', {
      slot_c1: fab(p.c1, 'linen'),
      slot_c1_dark: fab(tone(isHex(p.c1) ? p.c1 : '#7A6856', -0.14), 'linen'),
      slot_c2: woodOr(p.c2, 0.44),
      slot_c3: fab(p.c3 || '#5F5C3E', 'velvet'),
    }, p.w, p.d, p.h);
    return h || baseSofa(p);
  };
  const baseArm = CAT.armchair.build;
  CAT.armchair.build = p => {
    const h = heroClone('armchair_hotel', {
      slot_c1: fab(p.c1, 'linen'),
      slot_c1_dark: fab(tone(isHex(p.c1) ? p.c1 : '#85725F', -0.14), 'linen'),
      slot_c2: woodOr(p.c2, 0.44),
    }, p.w, p.d, p.h);
    return h || baseArm(p);
  };
  const baseBed = CAT.bed_double.build;
  CAT.bed_double.build = p => {
    const h = heroClone('bed_hotel', {
      slot_c1: fab(p.c1, 'linen'),
      slot_c1_dark: fab(tone(isHex(p.c3 || p.c1) ? (p.c3 || p.c1) : '#9E8E7B', -0.22), 'linen'),
      slot_c2: fab(p.c2, 'woven'),
      slot_c3: fab(p.c3 || p.c2, 'linen'),
      slot_linen_white: fab('#F5F2EB', 'linen'),
      slot_throw: fab(p.c4 || '#5A614A', 'woven'),
      slot_dark: DARK,
    }, p.w, p.d, p.h);
    return h || baseBed(p);
  };
  const baseCurtain = CAT.curtain.build;
  CAT.curtain.build = p => {
    const g = G();
    const h = heroClone('curtain_hotel', {
      slot_c1: fab(p.c1, 'linen'),
      slot_voile: voileMat(),
      slot_brass: BRASS,
    }, p.w, p.d, p.h);
    if (!h) return baseCurtain(p);
    if (p.mount === 'pocket') {
      h.position.z = -p.d * .9;
      h.traverse(o => { if (o.name === 'curtain_hotel_brass') o.visible = false; });
    }
    g.add(h);
    return g;
  };
  const basePetal = CAT.petal.build;
  CAT.petal.build = p => {
    const h = heroClone('petal_lamp', {
      slot_opal: shadeMat(p.c1, true),
      slot_brass: mat(p.c2 || '#94704A', 0.28, 0.88),
    }, p.w, p.w, 0.26);
    if (!h) return basePetal(p);
    const g = G(), metal = mat(p.c2 || '#94704A', 0.28, 0.88);
    g.add(h);
    // Stem + ceiling canopy up to p.h
    g.add(new THREE.Mesh(lathe([[0, p.h], [0.068, p.h], [0.068, p.h - 0.012], [0.052, p.h - 0.022], [0, p.h - 0.022]], 28), metal));
    cy(g, 0.006, 0.006, Math.max(0.02, p.h - 0.14), 0, 0.12, 0, metal, 12);
    if (LAMPS_ON.v) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), new THREE.MeshStandardMaterial({ color: '#fff8e8', emissive: '#ffd58e', emissiveIntensity: 2.4 }));
      b.position.y = 0.095; b.userData.ns = true; g.add(b);
    }
    return g;
  };
  const baseSconce = CAT.sconce.build;
  CAT.sconce.build = p => {
    const g = G(), op = new THREE.MeshPhysicalMaterial({ color: p.c1 || '#FFF8EC', roughness: 0.18, clearcoat: 0.45, emissive: LAMPS_ON.v ? new THREE.Color('#ffcb74') : new THREE.Color('#000000'), emissiveIntensity: LAMPS_ON.v ? 2.4 : 0 });
    op.envMapIntensity = ENV_I.v;
    const h = heroClone('sconce_brass', { slot_brass: mat(p.c2 || '#B08C4F', 0.24, 0.92), slot_opal: op }, p.w * 1.4, p.d, p.h);
    if (!h) return baseSconce(p);
    g.add(h);
    // Warm architectural radial + vertical cone wall wash behind sconce
    glow(g, 0.62, 1.15, 0, -0.38, -p.d / 2 + 0.004, '#ffba62', 0.66, 'radial');
    glow(g, 0.34, 0.42, 0, 0.02, -p.d / 2 + 0.006, '#ffe2a6', 0.55, 'radial');
    return g;
  };
  const baseChair = CAT.chair_uph.build;
  CAT.chair_uph.build = p => {
    const h = heroClone('chair_boucle', { slot_c1: fab(p.c2, 'woven'), slot_c2: woodOr(p.c1, 0.44) }, p.w, p.d, p.h);
    return h || baseChair(p);
  };
  const baseSideboard = CAT.sideboard_fluted.build;
  CAT.sideboard_fluted.build = p => {
    const h = heroClone('sideboard_fluted', {
      slot_c1: woodOr(p.c1 === '#5E4231' ? 'walnut_architect' : p.c1, 0.46),
      slot_c2: woodOr(p.c2, 0.48),
      slot_dark: DARK,
      slot_brass: BRASS,
    }, p.w, p.d, p.h);
    if (!h) return baseSideboard(p);
    const g = G(); g.add(h);
    if (p.decor) {
      const R = rng(strHash(p.id || 'sb'));
      bookStack(g, -p.w * 0.14, p.h, 0.0, 2, R);
      bowl(g, p.w * 0.04, p.h, 0.02, 0.11, mat('#3A332C', 0.35));
      candlestick(g, p.w * 0.22, p.h, -0.05, 0.19);
      candlestick(g, p.w * 0.27, p.h, -0.01, 0.15);
      const ov = heroClone('olive_vase', { slot_pot: mat('#4A3A2D', 0.38), slot_bark: mat('#5B4A3A', 0.88), slot_leaf_a: leafMat('#4A5D3C'), slot_leaf_b: leafMat('#6F7E62') }, 0.38, 0.38, 0.50);
      if (ov) { ov.position.set(p.w * 0.38, p.h, -0.04); g.add(ov); }
    }
    return g;
  };
  const baseLampCer = CAT.lamp_ceramic.build;
  CAT.lamp_ceramic.build = p => {
    const h = heroClone('lamp_ceramic', {
      slot_c2: woodOr(p.c2, 0.46),
      slot_opal: shadeMat(p.c1, true),
      slot_brass: BRASS,
    }, p.w, p.d, p.h);
    return h || baseLampCer(p);
  };
  const baseCoffeeBlock = CAT.coffee_block.build;
  CAT.coffee_block.build = p => {
    const g = baseCoffeeBlock(p);
    if (p.decor) {
      const ov = heroClone('olive_vase', { slot_pot: mat('#4E3F33', 0.36), slot_bark: mat('#5B4A3A', 0.88), slot_leaf_a: leafMat('#4A5D3C'), slot_leaf_b: leafMat('#6F7E62') }, 0.34, 0.34, 0.44);
      if (ov) { ov.position.set(p.w * 0.06, p.h, -0.10); g.add(ov); }
    }
    return g;
  };
}

// Potted Mediterranean Olive Tree (Blender 5.3 hero model with fallback)
function oliveTree(p) {
  const h = heroClone('olive_tree', {
    slot_pot: woodOr(p.c1 || 'ceramic_speckle', 0.65),
    slot_soil: mat('#2E241C', 0.96),
    slot_bark: mat('#5E4E3E', 0.88),
    slot_leaf_a: leafMat('#4C5F3E'),
    slot_leaf_b: leafMat('#728065'),
  }, p.w, p.d, p.h);
  if (h) return h;
  const g = G();
  cy(g, 0.18, 0.14, 0.4, 0, 0, 0, woodOr(p.c1 || 'ceramic_speckle', 0.65), 24);
  cy(g, 0.025, 0.015, p.h * 0.55, 0, 0.36, 0, mat('#5E4E3E', 0.9), 10);
  blob(g, 0.28, 0, p.h * 0.78, 0, leafMat('#4C5F3E'), 1.1, 1.2, 1.1);
  return g;
}
function oliveVase(p) {
  const h = heroClone('olive_vase', {
    slot_pot: mat(p.c1 || '#4E3F33', 0.38),
    slot_bark: mat('#5B4A3A', 0.88),
    slot_leaf_a: leafMat('#4A5D3C'),
    slot_leaf_b: leafMat('#718064'),
  }, p.w, p.d, p.h);
  if (h) return h;
  const g = G(); vase(g, 0, 0, 0, 1.0, mat(p.c1 || '#4E3F33', 0.38), 1); return g;
}

// Optional styling lives on the furniture so it follows rotation, edits and undo.
// Preserve explicit choices and leave existing user-placed objects alone.
// Keep small styling attached to the host so it follows edits and can be
// removed with the same surface-decor switch as the boards and herbs.
function soapPump(g, x, y, z) {
  const bottle = new THREE.Mesh(lathe([[0, 0], [.031, 0], [.035, .005], [.035, .116],
    [.032, .125], [.017, .134], [.014, .148], [0, .148]], 18), mat('#5a2c15', .2, .09));
  bottle.position.set(x, y, z);
  g.add(bottle);
  cy(g, .0355, .0355, .069, x, y + .028, z, mat('#d8cbb2', .59), 18);
  cy(g, .016, .016, .021, x, y + .139, z, BLACKM, 16);
  cy(g, .005, .005, .018, x, y + .16, z, BLACKM, 12);
  bx(g, .014, .007, .056, x, y + .176, z + .017, BLACKM, { r: .002 }).rotation.y = -.42;
}
function kitchenUtensils(g, x, z) {
  const wood = woodOr('wood_oak', .5);
  const pot = new THREE.Mesh(lathe([[.045, 0], [.061, .006], [.063, .143], [.061, .15],
    [.056, .15], [.056, .14], [.054, .059], [0, .055]], 24), mat('#a69c85', .43));
  pot.position.set(x, .91, z);
  g.add(pot);
  for (const [dx, tilt, height, dz] of [[-.031, .26, .19, .006], [.014, -.15, .232, -.015], [.028, -.29, .178, .019]]) {
    const m = tilt === -.29 ? BLACKM : wood;
    const stick = cy(g, .008, .007, height, x + dx, .97, z + dz, m, 12);
    stick.rotation.z = tilt;
    const px = x + dx - Math.sin(tilt) * (height / 2 + .037);
    const py = .97 + height / 2 + Math.cos(tilt) * (height / 2 + .037);
    const end = m === BLACKM ? bx(g, .054, .082, .011, px, py - .041, z + dz, m, { r: .004 })
      : blob(g, .027, px, py, z + dz, m, 1, 1.72, .34);
    end.rotation.z = tilt;
    end.rotation.y = dx * 15;
  }
}
const SURFACE_DECOR = { desk: 'Bøker og vase', sideboard: 'Grønne grener', coffee: 'Bordpynt', dining: 'Bordpynt', shelf: 'Bøker og keramikk', base: 'Kjøkkenutstyr og urter', vanity: 'Såpedispenser', sink: 'Såpedispenser' };
for (const [type, label] of Object.entries(SURFACE_DECOR)) {
  CAT[type].params.push({ k: 'decor', label, type: 'bool' });
}
function surfaceDecor(it, design) {
  if (it.decor != null) return it.decor;
  if (!design?.budgetPreset || (it.type === 'base' && it.w < 2)) return false;
  const a = (it.rot || 0) * DEG;
  return !design.items.some(other => {
    if (other === it || other.type === 'backsplash' || Math.abs((other.y || 0) - (it.y || 0) - it.h) > .08) return false;
    const x = other.x - it.x, z = other.z - it.z;
    const lx = x * Math.cos(a) - z * Math.sin(a);
    // Leave the right end of the sideboard free for the existing lamp.
    if (it.type === 'sideboard' && lx > .1 * it.w) return false;
    return Math.abs(lx) <= it.w / 2 &&
      Math.abs(z * Math.cos(a) + x * Math.sin(a)) <= it.d / 2;
  });
}
function styleSurface(g, it) {
  if (!SURFACE_DECOR[it.type] || !surfaceDecor(it, state)) return;
  if (it.type === 'sink' || it.type === 'vanity') {
    const sink = it.type === 'sink';
    if (it.w >= .4 && it.d >= .24)
      soapPump(g, sink ? -Math.min(.445, it.w * .387) : it.w * .408,
        sink ? .914 : it.h, sink ? -Math.min(.196, it.d * .345) : -it.d * .27);
    return;
  }
  if (it.type === 'base') {
    const set = kitchenDecor(it);
    set.position.set(-Math.min(.32, it.w * .16), .91, -it.d / 2 + .17);
    set.scale.setScalar(Math.min(1, it.w / .91, it.d / .42));
    g.add(set);
    if (it.w >= 1.45 && it.d > .4) kitchenUtensils(g, .31, -it.d / 2 + .13);
    return;
  }
  const shelf = it.type === 'shelf', coffee = it.type === 'coffee';
  const h = shelf ? .025 : it.type === 'sideboard' ? it.h - .005 : it.h;
  const props = G();
  props.position.y = h;
  props.scale.setScalar(Math.min(1, it.w / (shelf ? .54 : .87), it.d / (shelf ? .21 : .49)));
  g.add(props);
  if (it.type === 'desk' || it.type === 'sideboard') {
    const desk = it.type === 'desk';
    const leaves = oliveVase({ w: .39, d: .34, h: desk ? .4 : .54, c1: desk ? '#787760' : '#68503c' });
    leaves.position.set(desk ? -.36 : -.24, 0, -.016);
    props.add(leaves);
    if (desk) bookStack(props, .32, 0, -.05, 3, rng(36));
  } else if (shelf) {
    booksUpright(props, -.22, 0, 0, 5, rng(23));
    vase(props, .067, 0, .008, .85, mat('#6b5241', .48), 2);
    vase(props, .174, 0, -.01, .65, mat('#c2b69e', .65), 1);
  } else if (coffee) {
    const leaves = oliveVase({ w: .4, d: .36, h: .43, c1: '#b49776' });
    leaves.position.set(.16, 0, -.025);
    leaves.rotation.y = .48;
    props.add(leaves);
    const top = bookStack(props, -.165, 0, .035, 2, rng(51));
    bowl(props, -.17, top, .04, .077, mat('#efe6d1', .3));
  } else {
    bowl(props, -.11, 0, .005, .14, mat('#93846d', .34));
    vase(props, .14, 0, -.04, 1.15, mat('#526052', .32), 2);
    vase(props, .24, 0, .05, .7, mat('#e7decb', .56), 0);
  }
}

// Forslag 3: Floating Architectural American Walnut Panel Wall with 10 mm shadow gaps, recessed brass accent, black switches & 2850K LED halo
function walnutPanelWall(p) {
  const g = G(), { w, d, h } = p;
  const woodM = woodOr(p.c1 || 'walnut_architect', 0.44);
  const backM = mat('#0a0605', 0.96);
  const brassM = mat('#9E7A3D', 0.28, 0.90);
  const swM = mat('#1d1d1f', 0.42, 0.15);
  const gap = 0.010, botClear = 0.010;
  const lowerH = Math.max(0.8, (h - botClear - gap) * 0.72), upperH = Math.max(0.25, h - botClear - gap - lowerH);
  const cols = w > 2.95 ? 6 : 4;
  const colW = (w - (cols - 1) * gap) / cols;
  const cavD = Math.max(0.014, d * 0.48), panD = Math.max(0.012, d - cavD);

  // Deep matte-black recessed backing behind entire assembly (creates crisp 10 mm shadow gaps)
  bx(g, w - 0.014, h - botClear - 0.01, cavD, 0, botClear, -d / 2 + cavD / 2, backM);
  // Delicate recessed brushed-brass hairline accent deep inside the 10 mm horizontal shadow gap
  if (p.brass !== false) {
    bx(g, w - 0.012, 0.0035, 0.002, 0, botClear + lowerH + gap / 2 - 0.00175, -d / 2 + cavD + 0.001, brassM);
  }
  // Individual beveled American walnut veneer panels (bookmatched columns)
  for (let i = 0; i < cols; i++) {
    const cx = -w / 2 + colW / 2 + i * (colW + gap);
    bx(g, colW, lowerH, panD, cx, botClear, d / 2 - panD / 2, woodM, { r: 0.0025, vgrain: true });
    bx(g, colW, upperH, panD, cx, botClear + lowerH + gap, d / 2 - panD / 2, woodM, { r: 0.0025, vgrain: true });
  }
  // Matte-black European double light switches & sockets flanking the bed above both floating nightstands
  if (w >= 2.3) {
    const sx = Math.min(w * 0.36, 1.14);
    for (const s of [-1, 1]) {
      bx(g, 0.145, 0.078, 0.009, s * sx, 0.66, d / 2 + 0.0045, swM, { r: 0.002 });
      bx(g, 0.044, 0.044, 0.006, s * sx - 0.032, 0.677, d / 2 + 0.010, mat('#252528', 0.38), { r: 0.0015 });
      cy(g, 0.019, 0.019, 0.004, s * sx + 0.032, 0.699, d / 2 + 0.009, mat('#151517', 0.5), 16).rotation.x = Math.PI / 2;
    }
  }
  // Blazing 2850K hidden LED alu-profile 28 mm below top edge + luminous warm golden halo on limewash above
  const ledStrip = LAMPS_ON.v ? new THREE.MeshStandardMaterial({ color: '#fff8e2', emissive: '#ffcf76', emissiveIntensity: 3.0 }) : mat('#d9d4ca', 0.5);
  bx(g, w - 0.04, 0.012, 0.014, 0, h - 0.026, -d / 2 + cavD - 0.001, ledStrip);
  if (LAMPS_ON.v) {
    const halo = glow(g, w + 0.22, 0.30, 0, h - 0.02, -d / 2 + 0.004, '#ffc46a', 0.92, 'top');
    if (halo) halo.rotation.z = Math.PI;
    const core = glow(g, w + 0.06, 0.11, 0, h - 0.01, -d / 2 + 0.006, '#ffe8b4', 0.85, 'top');
    if (core) core.rotation.z = Math.PI;
  }
  return g;
}

// Floating minimalist American walnut nightstand with curated hotel bedside styling
function nightstandFloat(p) {
  const g = G(), m = woodOr(p.c1 || 'walnut_architect', 0.44), { w, d, h } = p;
  bx(g, w, h, d - 0.018, 0, 0, -0.009, m, { r: 0.004, vgrain: true });
  front(g, w - 0.006, h - 0.008, 0.018, 0, 0.004, d / 2 - 0.009, p.c1 || 'walnut_architect', 'flat');
  bx(g, 0.065, 0.007, 0.009, 0, h * 0.72, d / 2 + 0.0045, BRASS, { r: 0.002 });
  // Curated bedside styling: stacked linen books + ceramic catch-all + warm glowing amber candle jar
  const R = rng(strHash(p.id || 'ns'));
  bookStack(g, -w * 0.10, h, 0.01, 2, R);
  cy(g, 0.032, 0.030, 0.068, w * 0.25, h, -0.04, mat('#2c221b', 0.22, 0.1), 20);
  if (LAMPS_ON.v) {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffbb52', emissiveIntensity: 3.4 }));
    fl.scale.y = 1.8; fl.position.set(w * 0.25, h + 0.078, -0.04); fl.userData.ns = true; g.add(fl);
  }
  return g;
}

// Minimalist boutique brass & opal glass globe flush-mount ceiling lamp (Soverom 1 Forslag 3)
function globeFlush(p) {
  const op = new THREE.MeshPhysicalMaterial({ color: p.c1 || '#FFF8EC', roughness: 0.16, clearcoat: 0.5, emissive: LAMPS_ON.v ? new THREE.Color('#ffd07a') : new THREE.Color('#000000'), emissiveIntensity: LAMPS_ON.v ? 2.5 : 0 });
  op.envMapIntensity = ENV_I.v;
  const h = heroClone('globe_flush', { slot_brass: mat(p.c2 || '#B08C4F', 0.24, 0.92), slot_opal: op }, p.w, p.d, p.h);
  if (h) return h;
  const g = G();
  cy(g, 0.07, 0.06, 0.03, 0, p.h - 0.03, 0, mat(p.c2 || '#B08C4F', 0.24, 0.92), 24);
  const sp = new THREE.Mesh(new THREE.SphereGeometry(p.w * 0.45, 24, 16), op);
  sp.position.y = p.w * 0.45; sp.userData.ns = true; g.add(sp);
  return g;
}

// Curated kitchen countertop styling: walnut cutting boards, stoneware olive-oil bottles & fresh potted herbs
function kitchenDecor(p) {
  const g = G();
  const wd = woodOr('walnut_architect', 0.46), cer = mat('#DDD5C7', 0.52), oil = mat('#2B3322', 0.14, 0.1), oil2 = mat('#3A281A', 0.14, 0.1);
  // Two leaning oiled walnut cutting boards
  const b1 = bx(g, 0.26, 0.34, 0.018, -0.10, 0, -0.08, wd, { r: 0.008, vgrain: true }); b1.rotation.x = -0.16;
  const b2 = bx(g, 0.20, 0.27, 0.016, -0.04, 0, -0.05, woodOr('wood_oak', 0.5), { r: 0.008, vgrain: true }); b2.rotation.x = -0.22; b2.rotation.y = 0.08;
  // Ceramic tray + olive oil bottles
  cy(g, 0.11, 0.105, 0.016, 0.14, 0, 0.02, cer, 24);
  cy(g, 0.026, 0.028, 0.19, 0.11, 0.016, 0.00, oil, 18); cy(g, 0.009, 0.012, 0.05, 0.11, 0.206, 0.00, BRASS, 12);
  cy(g, 0.022, 0.024, 0.15, 0.17, 0.016, 0.04, oil2, 18); cy(g, 0.008, 0.010, 0.04, 0.17, 0.166, 0.04, BRASS, 12);
  // Fresh potted kitchen herbs (olive-green foliage)
  cy(g, 0.062, 0.050, 0.11, -0.24, 0, 0.04, mat('#C9C0B2', 0.65), 20);
  const lm = leafMat('#466134'), lm2 = leafMat('#5A7842');
  // Tapered, folded leaves grouped by finish when the cabinet is assembled.
  for (let i = 0; i < 31; i++) {
    const a = i * 2.4, r = .019 + (i % 7) * .006;
    const geo = new THREE.PlaneGeometry(.049, .087, 2, 4);
    const pos = geo.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      const v = pos.getY(j) / .087 + .5;
      pos.setXYZ(j, pos.getX(j) * Math.sin(Math.PI * v), v * .087, .062 * v * v + Math.abs(pos.getX(j)) * .32);
    }
    geo.computeVertexNormals();
    const leaf = new THREE.Mesh(geo, i % 2 ? lm : lm2);
    leaf.rotation.y = a;
    leaf.position.set(-.24 + Math.sin(a) * r, .095 + (i % 5) * .006, .04 + Math.cos(a) * r);
    g.add(leaf);
  }
  return g;
}

def('olive_tree', { name: 'Potted olive tree', cat: 'Decor', w: 0.68, d: 0.68, h: 1.68, c1: 'ceramic_speckle', colors: [['c1', 'Planter', 'm']], build: oliveTree });
def('olive_vase', { name: 'Olive branches in vase', cat: 'Decor', w: 0.38, d: 0.38, h: 0.50, y: 0.75, c1: '#4E3F33', colors: [['c1', 'Vase']], build: oliveVase });
def('walnut_wall', { name: 'Floating walnut panel wall (LED)', cat: 'Bedroom', w: 3.55, d: 0.037, h: 2.12, y: 0, c1: 'walnut_architect', brass: true, lamp: true, lampI: 2.2, lampR: 4.0, colors: [['c1', 'Veneer', 'm']], params: [{ k: 'brass', label: 'Brushed brass inlay in shadow gap', type: 'bool' }], wallSnap: true, build: walnutPanelWall });
def('nightstand_float', { name: 'Floating walnut nightstand', cat: 'Bedroom', w: 0.40, d: 0.34, h: 0.20, y: 0.34, c1: 'walnut_architect', colors: [['c1', C.main, 'm']], wallSnap: true, build: nightstandFloat });
def('globe_flush', { name: 'Opal globe ceiling light (brass)', cat: 'Bedroom', w: 0.24, d: 0.24, h: 0.28, hang: true, c1: '#FFF8EC', c2: '#B08C4F', lamp: true, lampI: 4.6, lampR: 5.5, colors: [['c1', 'Glass'], ['c2', 'Brass']], build: globeFlush });
def('kitchen_decor', { name: 'Kitchen counter styling (boards & herbs)', cat: 'Kitchen', w: 0.58, d: 0.24, h: 0.35, y: 0.91, colors: [], build: kitchenDecor });
