// ---------- 02d-shapes.js: Sculptural, diverse Nordic & IKEA/Designer furniture silhouettes ----------
// Every builder here creates a distinct architectural form so browsing the catalog offers true geometric variety.

// ---- 1. Curved bouclé cloud sofa (organic crescent silhouette) ----
function sofaCloud(p) {
  const g = G(), f = fab(p.c1 || '#EAE4D8', 'woven'), fs = fab(tone(p.c1 || '#EAE4D8', -0.06), 'woven');
  const { w, d, h } = p, segs = 13, span = w * 0.88, curveZ = d * 0.24, seatH = 0.42;
  // curved low plinth & segmented organic bean seat cushions
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1), u = (t - 0.5) * 2; // -1 .. +1
    const x = u * (span / 2), z = (u * u - 0.45) * curveZ;
    const ang = -Math.atan2(2 * u * curveZ, span / 2);
    const depth = d * (0.76 - 0.10 * u * u);
    const base = cushion(g, span / segs + 0.14, 0.20, depth, x, 0.04, z, fs, 0.06);
    base.rotation.y = ang;
    const seat = cushion(g, span / segs + 0.12, seatH - 0.22, depth - 0.04, x, 0.22, z + 0.02, f, 0.075);
    seat.rotation.y = ang;
    // enveloping curved bolster backrest tapering gently at tips
    const bh = (h - 0.14) * (0.76 + 0.24 * Math.cos(u * Math.PI * 0.5));
    const back = cushion(g, span / segs + 0.13, bh, 0.26, x - Math.sin(ang) * (depth * 0.34), 0.14, z - Math.cos(ang) * (depth * 0.34), f, 0.10);
    back.rotation.y = ang;
  }
  if (p.c3) {
    const pm = fab(p.c3, 'linen');
    pillow(g, 0.44, 0.40, 0.16, -span * 0.30, seatH - 0.02, -0.04, pm, -0.24, 0.12, 0.35);
    pillow(g, 0.44, 0.40, 0.16, span * 0.30, seatH - 0.02, -0.04, pm, -0.24, -0.12, -0.35);
  }
  return g;
}

// ---- 2. U-shaped family sectional sofa (twin forward chaise wings) ----
function sofaU(p) {
  const g = G(), f = fab(p.c1 || '#CFC8BC', 'woven'), l = mat(p.c2 || '#202224', 0.45);
  const { w, d, h } = p, leg = 0.05, arm = 0.16, bk = 0.20, seatH = 0.43;
  const bodyD = 0.90, wingW = Math.min(0.92, w * 0.29), zBack = -d / 2;
  // main rear bar + both forward chaise wings
  cushion(g, w, 0.22, bodyD, 0, leg, zBack + bodyD / 2, f, 0.025);
  for (const s of [-1, 1]) {
    const wx = s * (w / 2 - wingW / 2);
    cushion(g, wingW, 0.22, d - bodyD + 0.04, wx, leg, zBack + bodyD + (d - bodyD) / 2 - 0.02, f, 0.025);
    cushion(g, arm, 0.56, Math.min(d * 0.72, bodyD + 0.15), s * (w / 2 - arm / 2), leg, zBack + Math.min(d * 0.72, bodyD + 0.15) / 2, f, 0.045);
    // wing chaise mattress cushion
    cushion(g, wingW - arm + 0.02, seatH - leg - 0.21, d - bk - 0.02, s * (w / 2 - arm - (wingW - arm) / 2), leg + 0.21, zBack + bk + (d - bk) / 2, f, 0.055);
  }
  // continuous backrest across full width
  cushion(g, w, h - leg - 0.04, bk, 0, leg, zBack + bk / 2, f, 0.05);
  // center seats (2 generous seats between the twin wings)
  const midW = w - 2 * wingW, nMid = Math.max(2, Math.round(midW / 0.72));
  for (let i = 0; i < nMid; i++) {
    const mx = -midW / 2 + (i + 0.5) * midW / nMid;
    cushion(g, midW / nMid - 0.012, seatH - leg - 0.21, bodyD - bk - 0.01, mx, leg + 0.21, zBack + bk + (bodyD - bk) / 2, f, 0.055);
  }
  // plush loose back cushions across full width
  const bSpan = w - 2 * arm, nb = Math.max(4, Math.round(bSpan / 0.68)), bw = bSpan / nb;
  for (let i = 0; i < nb; i++) {
    cushion(g, bw - 0.018, h - seatH + 0.06, 0.18, -bSpan / 2 + (i + 0.5) * bw, seatH - 0.02, zBack + bk + 0.09, f, 0.065);
  }
  for (const sx of [-1, 1]) for (const lz of [zBack + 0.10, zBack + bodyD - 0.10, d / 2 - 0.10]) {
    cy(g, 0.022, 0.02, leg, sx * (w / 2 - 0.12), 0, lz, l, 10);
  }
  if (p.c3) for (const s of [-1, 1]) pillow(g, 0.44, 0.40, 0.15, s * (w / 2 - arm - 0.26), seatH, zBack + bk + 0.24, fab(p.c3, 'linen'), -0.25, s * 0.12);
  return g;
}

// ---- 3. Nordic solid-oak frame daybed (futon + cylindrical bolsters) ----
function sofaDaybed(p) {
  const g = G(), m = woodOr(p.c2 || 'wood_oak', 0.48), f = fab(p.c1 || '#D8D1C5', 'linen');
  const { w, d, h } = p, leg = 0.24;
  // exposed mortised oak perimeter rails + corner posts
  for (const sx of [-1, 1]) {
    bx(g, 0.045, leg + 0.08, 0.045, sx * (w / 2 - 0.025), 0, d / 2 - 0.025, m, { r: 0.004 });
    bx(g, 0.045, h, 0.045, sx * (w / 2 - 0.025), 0, -d / 2 + 0.025, m, { r: 0.004 });
    bx(g, 0.036, 0.06, d - 0.04, sx * (w / 2 - 0.025), leg, 0, m, { r: 0.004 });
  }
  for (const sz of [-1, 1]) bx(g, w - 0.04, 0.065, 0.032, 0, leg, sz * (d / 2 - 0.025), m, { r: 0.004 });
  // slatted oak backrest rail
  bx(g, w - 0.04, 0.042, 0.03, 0, h - 0.042, -d / 2 + 0.025, m, { r: 0.004 });
  const slats = Math.max(10, Math.round(w / 0.14));
  for (let i = 1; i < slats; i++) {
    bx(g, 0.024, h - leg - 0.06, 0.018, -w / 2 + i * w / slats, leg + 0.04, -d / 2 + 0.025, m, { r: 0.002 });
  }
  // crisp tailored futon mattress + 2 back cushions + signature cylindrical end bolsters
  cushion(g, w - 0.06, 0.16, d - 0.07, 0, leg + 0.04, 0.015, f, 0.045);
  const bm = fab(p.c3 || tone(p.c1 || '#D8D1C5', -0.09), 'woven');
  for (const s of [-1, 1]) {
    const bol = cy(g, 0.095, 0.095, d - 0.18, 0, 0, 0, bm, 24);
    bol.rotation.x = Math.PI / 2;
    bol.position.set(s * (w / 2 - 0.16), leg + 0.28, 0.02);
    cushion(g, (w - 0.46) / 2, 0.34, 0.15, s * ((w - 0.46) / 4 + 0.01), leg + 0.20, -d / 2 + 0.16, f, 0.055);
  }
  return g;
}

// ---- 4. IKEA POÄNG cantilevered bentwood armchair (68 x 82 x 100 cm) ----
function chairPoang(p) {
  const g = G(), m = woodOr(p.c2 || 'wood_beech', 0.48), f = fab(p.c1 || '#E3DDD2', 'woven');
  const { w, d, h } = p, sx = w / 2 - 0.025;
  // iconic laminated birch cantilevered S-curve runners (no rear vertical legs!)
  for (const s of [-1, 1]) {
    const x = s * sx;
    tube(g, [
      [x, 0.025, -d * 0.44], [x, 0.025, d * 0.36], [x, 0.18, d * 0.42],
      [x, 0.46, d * 0.34], [x, 0.56, d * 0.20], [x, 0.52, -d * 0.26], [x, 0.24, -d * 0.28],
    ], 0.018, m, 36);
    // backrest wooden side rails
    tube(g, [
      [x, 0.28, -d * 0.26], [x, 0.56, -d * 0.34], [x, h - 0.06, -d * 0.46],
    ], 0.016, m, 20);
  }
  // crossbars
  for (const [y, z] of [[0.03, d * 0.28], [0.03, -d * 0.34], [0.32, d * 0.26], [0.27, -d * 0.22], [h - 0.08, -d * 0.45]]) {
    bx(g, w - 0.05, 0.024, 0.028, 0, y, z, m, { r: 0.004 });
  }
  // continuous reclined tufted cushion + headrest bolster
  const seat = new THREE.Group(); seat.position.set(0, 0.34, 0.04); seat.rotation.x = -0.14; g.add(seat);
  cushion(seat, w - 0.10, 0.085, d * 0.56, 0, 0, 0, f, 0.035);
  const back = new THREE.Group(); back.position.set(0, 0.36, -d * 0.24); back.rotation.x = -0.32; g.add(back);
  cushion(back, w - 0.10, h - 0.36, 0.085, 0, 0, 0, f, 0.035);
  cushion(back, w - 0.12, 0.16, 0.11, 0, h - 0.52, 0.02, f, 0.05); // signature headrest pillow
  return g;
}

// ---- 5. Round bouclé swivel cuddle chair (95 x 92 x 76 cm) ----
function chairBoucleSwivel(p) {
  const g = G(), f = fab(p.c1 || '#ECE6DA', 'woven'), b = woodOr(p.c2 || 'wood_oak', 0.48);
  const { w, d, h } = p, r = Math.min(w, d) / 2;
  // wooden circular swivel plinth
  cy(g, r * 0.72, r * 0.76, 0.06, 0, 0, 0, b, 36);
  // thick plush circular drum seat
  cy(g, r * 0.90, r * 0.88, 0.34, 0, 0.06, 0.02, f, 36);
  // continuous horseshoe barrel bouclé back
  const segs = 13;
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1), a = -Math.PI * 0.10 + t * Math.PI * 1.20;
    const x = Math.cos(a) * (r * 0.84), z = -Math.sin(a) * (r * 0.84) + 0.02;
    const sh = (h - 0.10) * (0.62 + 0.38 * Math.sin(t * Math.PI));
    const seg = cushion(g, 0.22, sh, 0.16, x, 0.10, z, f, 0.075);
    seg.rotation.y = a - Math.PI / 2;
  }
  if (p.c3) pillow(g, 0.38, 0.36, 0.14, 0.06, 0.40, -r * 0.28, fab(p.c3, 'linen'), -0.26, -0.08, -0.2);
  return g;
}

// ---- 6. Fluted pillar round dining table (Ø120 x 75 cm) ----
function tableFlutedRound(p) {
  const g = G(), m = woodOr(p.c1 || 'wood_oak', 0.46), { w, h } = p, r = w / 2, colR = Math.min(0.24, r * 0.38);
  // chamfered round tabletop
  const top = lathe([[0, h - 0.036], [r - 0.022, h - 0.036], [r, h - 0.018], [r, h - 0.004], [r - 0.004, h], [0, h]], 56);
  if (hasTex(m)) worldUV(top);
  g.add(new THREE.Mesh(top, m));
  // bold ribbed / fluted cylindrical central pedestal column
  cy(g, colR * 0.94, colR * 0.94, h - 0.036, 0, 0, 0, m, 32);
  const flutes = 28;
  for (let i = 0; i < flutes; i++) {
    const a = i * Math.PI * 2 / flutes;
    cy(g, 0.015, 0.015, h - 0.04, Math.cos(a) * colR, 0, Math.sin(a) * colR, m, 8);
  }
  cy(g, colR * 1.12, colR * 1.14, 0.022, 0, 0, 0, m, 36);
  return g;
}

// ---- 7. Oval twin-pedestal dining table (200 x 100 x 75 cm) ----
function tableOvalTwin(p) {
  const g = G(), m = woodOr(p.c1 || 'wood_walnut', 0.44), { w, d, h } = p;
  // smooth extruded stadium/oval tabletop
  const oval = new THREE.Shape();
  oval.absellipse(0, 0, w / 2, d / 2, 0, Math.PI * 2, false, 0);
  const topGeo = new THREE.ExtrudeGeometry(oval, { depth: 0.032, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3, curveSegments: 56 });
  topGeo.rotateX(-Math.PI / 2); worldUV(topGeo);
  const top = new THREE.Mesh(topGeo, m); top.position.y = h - 0.038; g.add(top);
  // twin fluted sculptural pillar legs
  for (const sx of [-1, 1]) {
    const px = sx * (w * 0.25), pr = Math.min(0.16, d * 0.16);
    cy(g, pr * 0.92, pr * 0.92, h - 0.038, px, 0, 0, m, 24);
    for (let i = 0; i < 18; i++) {
      const a = i * Math.PI * 2 / 18;
      cy(g, 0.014, 0.014, h - 0.042, px + Math.cos(a) * pr, 0, Math.sin(a) * pr, m, 8);
    }
    cy(g, pr * 1.12, pr * 1.14, 0.02, px, 0, 0, m, 28);
  }
  return g;
}

// ---- 8. IKEA SKOGSTA X-trestle solid acacia dining table (160 x 81 x 74 cm) ----
function tableTrestleX(p) {
  const g = G(), m = woodOr(p.c1 || 'wood_honey', 0.50), { w, d, h } = p;
  slab(g, w, d, 0.042, 0, h - 0.042, 0, m, 0.012, 0.005);
  // bold X-shaped wooden trestle end frames + thick central beam stretcher
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 - 0.24), span = d - 0.16, diag = Math.hypot(span, h - 0.05);
    const ang = Math.atan2(span, h - 0.05);
    for (const s of [-1, 1]) {
      const leg = bx(g, 0.065, diag, 0.065, x, 0, 0, m, { r: 0.005, vgrain: true });
      leg.position.y = (h - 0.04) / 2;
      leg.rotation.x = s * ang;
    }
    bx(g, 0.06, 0.045, span, x, h - 0.088, 0, m, { r: 0.004 });
    bx(g, 0.06, 0.035, span + 0.04, x, 0, 0, m, { r: 0.004 });
  }
  bx(g, w - 0.34, 0.06, 0.06, 0, (h - 0.04) * 0.44, 0, m, { r: 0.005 });
  return g;
}

// ---- 9. Mid-century sculptural Tulip oval table (160 x 95 x 74 cm) ----
function tableTulip(p) {
  const g = G(), topM = woodOr(p.c1 || 'marble_white', 0.28), pedM = mat(p.c2 || '#F4F3EF', 0.32);
  const { w, d, h } = p;
  const oval = new THREE.Shape(); oval.absellipse(0, 0, w / 2, d / 2, 0, Math.PI * 2, false, 0);
  const topGeo = new THREE.ExtrudeGeometry(oval, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.012, bevelSegments: 4, curveSegments: 56 });
  topGeo.rotateX(-Math.PI / 2); worldUV(topGeo);
  const top = new THREE.Mesh(topGeo, topM); top.position.y = h - 0.030; g.add(top);
  // flaring trumpet pedestal stretched softly into oval
  const ped = lathe([[0, 0], [0.29, 0], [0.27, 0.03], [0.14, 0.09], [0.068, 0.26], [0.062, h - 0.16], [0.15, h - 0.05], [0.22, h - 0.03], [0, h - 0.03]], 48);
  const pedMesh = new THREE.Mesh(ped, pedM);
  pedMesh.scale.set(1.38, 1, 0.92);
  g.add(pedMesh);
  return g;
}

// ---- 10. Scandinavian Wishbone Y-back chair (CH24-inspired, 55 x 51 x 76 cm) ----
function chairWishbone(p) {
  const g = G(), m = woodOr(p.c1 || 'wood_oak', 0.46), cord = fab(p.c2 || '#D9C9A8', 'linen');
  const { w, d, h } = p, sh = 0.44;
  // woven paper-cord seat pad + slender wooden perimeter frame
  bx(g, w - 0.06, 0.032, d - 0.08, 0, sh - 0.032, 0.02, cord, { r: 0.008 });
  for (const sz of [-1, 1]) {
    const r = cy(g, 0.014, 0.014, w - 0.04, 0, 0, 0, m, 12);
    r.rotation.z = Math.PI / 2; r.position.set(0, sh - 0.02, sz * (d / 2 - 0.05) + 0.02);
  }
  // 4 tapered round wooden legs (rear legs gently angled back)
  for (const sx of [-1, 1]) {
    cy(g, 0.016, 0.011, sh + 0.20, sx * (w / 2 - 0.05), 0, d / 2 - 0.07, m, 12);
    const rl = cy(g, 0.016, 0.011, h - 0.04, sx * (w / 2 - 0.06), 0, -d / 2 + 0.08, m, 12);
    rl.rotation.x = -0.10;
  }
  // sweeping steam-bent semicircular arm/back top rail
  const railPts = [];
  for (let i = 0; i <= 16; i++) {
    const a = -0.05 + (i / 16) * (Math.PI + 0.10);
    const rx = w / 2 - 0.03, rz = d / 2 - 0.05;
    railPts.push([Math.cos(a) * rx, h - 0.05 - (1 - Math.sin(a)) * 0.09, -Math.sin(a) * rz + 0.03]);
  }
  tube(g, railPts, 0.016, m, 32);
  // signature central Y-shaped wishbone backrest splat
  bx(g, 0.038, (h - sh) * 0.48, 0.014, 0, sh, -d / 2 + 0.05, m, { r: 0.004 });
  for (const s of [-1, 1]) {
    const fork = bx(g, 0.024, (h - sh) * 0.56, 0.014, s * 0.052, sh + (h - sh) * 0.40, -d / 2 + 0.04, m, { r: 0.004 });
    fork.rotation.z = -s * 0.46;
  }
  return g;
}

// ---- 11. Cantilever Chrome & Leather Bauhaus chair (50 x 56 x 82 cm) ----
function chairCantilever(p) {
  const g = G(), fm = p.c2 === '#202224' ? BLACKM : CHROME, lth = mat(p.c1 || '#8A5634', 0.36);
  const { w, d, h } = p, sh = 0.45, sx = w / 2 - 0.02;
  // continuous S-curve cantilever tubular frame (zero rear vertical legs!)
  for (const s of [-1, 1]) {
    const x = s * sx;
    tube(g, [
      [x, 0.014, -d / 2 + 0.06], [x, 0.014, d / 2 - 0.06],
      [x, sh - 0.02, d / 2 - 0.05], [x, sh - 0.01, -d / 2 + 0.07],
      [x, h - 0.04, -d / 2 + 0.04],
    ], 0.013, fm, 32);
  }
  // rear floor stabilizer + top crossbar
  tube(g, [[-sx, 0.014, -d / 2 + 0.06], [sx, 0.014, -d / 2 + 0.06]], 0.013, fm, 10);
  tube(g, [[-sx, h - 0.04, -d / 2 + 0.04], [sx, h - 0.04, -d / 2 + 0.04]], 0.013, fm, 10);
  // taut saddle leather seat & sling backrest
  cushion(g, w - 0.05, 0.032, d - 0.13, 0, sh - 0.012, 0.01, lth, 0.012);
  cushion(g, w - 0.05, 0.25, 0.028, 0, h - 0.29, -d / 2 + 0.055, lth, 0.012);
  return g;
}

// ---- 12. Curved open-back bouclé tub dining chair (56 x 54 x 78 cm) ----
function chairBoucleDining(p) {
  const g = G(), f = fab(p.c1 || '#EAE4D8', 'woven'), l = woodOr(p.c2 || 'wood_oak', 0.45);
  const { w, d, h } = p, sh = 0.46, r = w / 2 - 0.03;
  // thick plush circular cushion seat
  cy(g, r, r * 0.96, 0.085, 0, sh - 0.06, 0.02, f, 32);
  // floating curved horseshoe wraparound padded bolster back (airy open gap below!)
  const segs = 11;
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1), a = -Math.PI * 0.06 + t * Math.PI * 1.12;
    const x = Math.cos(a) * r, z = -Math.sin(a) * (d / 2 - 0.06) + 0.02;
    const seg = cushion(g, 0.12, 0.16, 0.075, x, h - 0.17, z, f, 0.035);
    seg.rotation.y = a - Math.PI / 2;
  }
  // 2 slender wooden back struts + 4 tapered legs
  for (const sx of [-1, 1]) {
    cy(g, 0.013, 0.013, h - sh - 0.06, sx * (r * 0.62), sh - 0.02, -d / 2 + 0.11, l, 10);
    for (const sz of [-1, 1]) {
      const lg = cy(g, 0.016, 0.011, sh - 0.04, sx * (r * 0.68), 0, sz * (r * 0.62) + 0.02, l, 12);
      lg.rotation.z = -sx * 0.08; lg.rotation.x = sz * 0.08;
    }
  }
  return g;
}

// ---- 13. Nesting twin round coffee tables (staggered heights, 115 x 78 x 45 cm) ----
function coffeeNesting(p) {
  const g = G(), m1 = woodOr(p.c1 || 'wood_oak', 0.46), m2 = woodOr(p.c2 || 'travertine', 0.52), lm = mat('#222426', 0.4, 0.5);
  const { w, d, h } = p, r1 = Math.min(d * 0.48, 0.38), r2 = r1 * 0.76, h2 = h * 0.78;
  // larger taller round table (left)
  const x1 = -w * 0.17, z1 = -d * 0.04;
  cy(g, r1, r1, 0.024, x1, h - 0.024, z1, m1, 44);
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + 0.4; cy(g, 0.012, 0.010, h - 0.02, x1 + Math.cos(a) * r1 * 0.72, 0, z1 + Math.sin(a) * r1 * 0.72, lm, 10); }
  // smaller lower overlapping table (right-front)
  const x2 = w * 0.22, z2 = d * 0.10;
  cy(g, r2, r2, 0.024, x2, h2 - 0.024, z2, m2, 40);
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; cy(g, 0.011, 0.009, h2 - 0.02, x2 + Math.cos(a) * r2 * 0.72, 0, z2 + Math.sin(a) * r2 * 0.72, lm, 10); }
  return g;
}

// ---- 14. Organic pebble / kidney coffee table on 3 chunky Japandi pillars (125 x 82 x 36 cm) ----
function coffeePebble(p) {
  const g = G(), m = woodOr(p.c1 || 'wood_oak', 0.48), { w, d, h } = p;
  const s = new THREE.Shape();
  s.moveTo(-w * 0.46, 0);
  s.bezierCurveTo(-w * 0.48, d * 0.46, w * 0.06, d * 0.52, w * 0.36, d * 0.34);
  s.bezierCurveTo(w * 0.54, d * 0.18, w * 0.50, -d * 0.36, w * 0.14, -d * 0.42);
  s.bezierCurveTo(-w * 0.18, -d * 0.48, -w * 0.44, -d * 0.36, -w * 0.46, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.032, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.007, bevelSegments: 3, curveSegments: 48 });
  geo.rotateX(-Math.PI / 2); worldUV(geo);
  const top = new THREE.Mesh(geo, m); top.position.y = h - 0.039; g.add(top);
  // 3 chunky sculptural cylindrical pillar legs
  for (const [lx, lz, rr] of [[-w * 0.25, -d * 0.14, 0.065], [w * 0.24, -d * 0.16, 0.058], [w * 0.04, d * 0.22, 0.072]]) {
    cy(g, rr, rr, h - 0.038, lx, 0, lz, m, 24);
  }
  return g;
}

// ---- 15. Glass & Brass/Black Steel Frame coffee table (120 x 65 x 42 cm) ----
function coffeeGlassFrame(p) {
  const g = G(), fm = p.c1 === '#b8955c' ? BRASS : mat(p.c1 || '#202224', 0.32, 0.75), shM = woodOr(p.c2 || 'marble_white', 0.35);
  const { w, d, h } = p, r = 0.011;
  // tubular metal perimeter cage
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, r * 2, h, r * 2, sx * (w / 2 - r), 0, sz * (d / 2 - r), fm, { r: 0.002 });
  for (const y of [0.10, h - r * 2]) {
    for (const sz of [-1, 1]) bx(g, w, r * 2, r * 2, 0, y, sz * (d / 2 - r), fm);
    for (const sx of [-1, 1]) bx(g, r * 2, r * 2, d, sx * (w / 2 - r), y, 0, fm);
  }
  // clear tempered glass top + lower stone display shelf
  const gl = bx(g, w - 0.03, 0.010, d - 0.03, 0, h - 0.014, 0, GLASS);
  gl.userData.ns = true; gl.userData.noAO = true;
  slab(g, w - 0.04, d - 0.04, 0.018, 0, 0.104, 0, shM, 0.004, 0.003);
  return g;
}

// ---- 16. Arched-top glass display vitrine (95 x 40 x 205 cm) ----
function vitrineArch(p) {
  const g = G(), m = woodOr(p.c1 || 'wood_oak', 0.48), backM = mat('#ECE6DA', 0.8), { w, d, h } = p;
  const R = rng(strHash((p.id || 'va') + 'arch'));
  const archR = w / 2, straightH = h - archR, lowH = 0.68, th = 0.028;
  // extruded full arch outer shell + inner recessed back
  const archShape = (W, H, rad) => {
    const sh = new THREE.Shape();
    sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, H);
    sh.absarc(0, H, rad, 0, Math.PI, false); sh.closePath();
    return sh;
  };
  const backGeo = new THREE.ExtrudeGeometry(archShape(w - 0.04, straightH, archR - 0.02), { depth: 0.012, bevelEnabled: false, curveSegments: 36 });
  const back = new THREE.Mesh(backGeo, backM); back.position.z = -d / 2 + 0.01; g.add(back);
  // solid outer side walls + curved arch hood ring
  for (const s of [-1, 1]) bx(g, th, straightH, d, s * (w / 2 - th / 2), 0, 0, m, { vgrain: true });
  const hoodShape = archShape(w, straightH, archR);
  const hole = new THREE.Path();
  hole.moveTo(-(w / 2 - th), 0); hole.lineTo(w / 2 - th, 0); hole.lineTo(w / 2 - th, straightH);
  hole.absarc(0, straightH, archR - th, 0, Math.PI, false); hole.closePath();
  hoodShape.holes.push(hole);
  const shellGeo = new THREE.ExtrudeGeometry(hoodShape, { depth: d, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 36 });
  worldUV(shellGeo);
  const shell = new THREE.Mesh(shellGeo, m); shell.position.z = -d / 2; g.add(shell);
  // lower solid fluted cupboard doors
  bx(g, w - 2 * th, lowH, d - 0.02, 0, 0, -0.01, m);
  for (const s of [-1, 1]) {
    front(g, (w - 2 * th) / 2 - 0.006, lowH - 0.08, 0.02, s * ((w - 2 * th) / 4), 0.07, d / 2 - 0.01, p.c1 || 'wood_oak', 'fluted');
    handle(g, 'knob', s * 0.04, lowH - 0.14, d / 2 + 0.002, 0.3, false, BRASS);
  }
  // upper display shelves with ceramic bowls, vases & glasses + curved glass pane
  for (let i = 0; i < 3; i++) {
    const y = lowH + 0.32 + i * 0.32;
    const sw = y > straightH ? Math.sqrt(Math.max(0.04, (archR - th) ** 2 - (y - straightH) ** 2)) * 2 : w - 2 * th;
    bx(g, sw, 0.018, d - 0.06, 0, y, -0.01, m);
    if (i === 0) { for (let k = 0; k < 4; k++) wineGlass(g, -sw * 0.32 + k * (sw * 0.21), y + 0.018, 0); }
    else if (i === 1) { bowl(g, -sw * 0.2, y + 0.018, 0, 0.09, PORC); vase(g, sw * 0.22, y + 0.018, 0, 0.9, mat('#6B5A48', 0.4), 0); }
    else { bookStack(g, -sw * 0.12, y + 0.018, 0, 2, R); vase(g, sw * 0.18, y + 0.018, 0, 0.85, mat('#D8D0C2', 0.4), 2); }
  }
  // arched glass pane + vertical center mullion
  const glShape = new THREE.Shape();
  glShape.moveTo(-(w / 2 - th), lowH); glShape.lineTo(w / 2 - th, lowH); glShape.lineTo(w / 2 - th, straightH);
  glShape.absarc(0, straightH, archR - th, 0, Math.PI, false); glShape.closePath();
  const glMesh = new THREE.Mesh(new THREE.ShapeGeometry(glShape, 36), GLASS);
  glMesh.position.z = d / 2 - 0.015; glMesh.userData.ns = true; glMesh.userData.noAO = true; g.add(glMesh);
  bx(g, 0.022, h - lowH - th, 0.018, 0, lowH, d / 2 - 0.012, m);
  return g;
}

// ---- 17. IKEA MILSBO 4-sided metal & glass display cabinet (73 x 42 x 175 cm) ----
function vitrineMilsbo(p) {
  const g = G(), fm = mat(p.c1 || '#202224', 0.38, 0.55), { w, d, h } = p, leg = 0.22;
  const R = rng(strHash((p.id || 'ml') + 'm'));
  // 4 slim steel legs + bottom/top steel trays
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, 0.024, h, 0.024, sx * (w / 2 - 0.012), 0, sz * (d / 2 - 0.012), fm, { r: 0.002 });
  bx(g, w, 0.036, d, 0, leg, 0, fm, { r: 0.002 });
  bx(g, w, 0.032, d, 0, h - 0.032, 0, fm, { r: 0.002 });
  // center glass-door vertical stile + brass/black handles
  bx(g, 0.022, h - leg - 0.03, 0.018, 0, leg + 0.03, d / 2 - 0.012, fm);
  for (const s of [-1, 1]) handle(g, 'bar', s * 0.036, leg + (h - leg) * 0.52, d / 2, 0.2, false, fm, 0.14);
  // 4-sided clear glass enclosure
  const bodyH = h - leg - 0.064;
  for (const sz of [-1, 1]) {
    const gl = bx(g, w - 0.04, bodyH, 0.005, 0, leg + 0.036, sz * (d / 2 - 0.012), GLASS);
    gl.userData.ns = true; gl.userData.noAO = true;
  }
  for (const sx of [-1, 1]) {
    const gl = bx(g, 0.005, bodyH, d - 0.04, sx * (w / 2 - 0.012), leg + 0.036, 0, GLASS);
    gl.userData.ns = true; gl.userData.noAO = true;
  }
  // 3 floating glass shelves with styled objects + small greenery
  for (let i = 1; i <= 3; i++) {
    const y = leg + 0.036 + i * (bodyH / 4);
    const sh = bx(g, w - 0.05, 0.008, d - 0.05, 0, y, 0, GLASS);
    sh.userData.ns = true; sh.userData.noAO = true;
    if (i === 1) { bookStack(g, -w * 0.16, y + 0.008, 0, 3, R); vase(g, w * 0.18, y + 0.008, 0, 0.85, mat('#C9BBA2', 0.4), 1); }
    else if (i === 2) { for (let k = 0; k < 4; k++) wineGlass(g, -w * 0.28 + k * (w * 0.18), y + 0.008, 0); }
    else { bowl(g, -w * 0.15, y + 0.008, 0, 0.085, PORC); cy(g, 0.055, 0.042, 0.10, w * 0.18, y + 0.008, 0, mat('#C48660', 0.7), 16); blob(g, 0.08, w * 0.18, y + 0.15, 0, mat('#4D6B4A', 0.8), 1.1, 0.9, 1.1); }
  }
  return g;
}

// ---- 18. Nordic String wall-mounted modular shelving (120 x 30 x 115 cm) ----
function shelfString(p) {
  const g = G(), wm = woodOr(p.c1 || 'wood_oak', 0.48), fm = mat(p.c2 || '#202224', 0.4, 0.55);
  const { w, d, h } = p, R = rng(strHash((p.id || 'str') + 's'));
  // 3 signature slender steel wire ladder side gables
  for (const x of [-w / 2 + 0.01, 0, w / 2 - 0.01]) {
    for (const z of [-d / 2 + 0.015, d / 2 - 0.015]) cy(g, 0.004, 0.004, h, x, 0, z, fm, 8);
    const rungs = Math.max(8, Math.round(h / 0.10));
    for (let i = 0; i <= rungs; i++) {
      bx(g, 0.006, 0.006, d - 0.03, x, i * h / rungs, 0, fm);
    }
  }
  // staggered shelves (left bay 3 open shelves, right bay integrated sliding-door cabinet + 2 shelves)
  const bayW = w / 2 - 0.02;
  for (const y of [0.10, 0.48, 0.88]) {
    bx(g, bayW, 0.018, d - 0.02, -w / 4, y, 0, wm, { r: 0.002 });
  }
  booksUpright(g, -w / 2 + 0.04, 0.118, 0, 7, R);
  bookStack(g, -w * 0.34, 0.498, 0, 3, R); vase(g, -w * 0.14, 0.498, 0, 0.85, mat('#DCD4C6', 0.4), 0);
  bowl(g, -w * 0.25, 0.898, 0, 0.085, mat('#3E4E42', 0.45));
  // right bay sliding cabinet box + top shelf
  bx(g, bayW, 0.38, d - 0.02, w / 4, 0.10, -0.005, wm, { r: 0.003 });
  const cb = G(); cb.position.x = w / 4;
  cabinetFronts(cb, bayW - 0.01, 0.36, d, 0.11, p.c1 || 'wood_oak', 2, 0, { kind: 'flat', knob: 'knob', z: d / 2 - 0.01 });
  g.add(cb);
  bx(g, bayW, 0.018, d - 0.02, w / 4, 0.82, 0, wm, { r: 0.002 });
  booksUpright(g, 0.05, 0.838, 0, 6, R);
  return g;
}

// ---- 19. Curved-end fluted bullnose TV console (180 x 42 x 48 cm) ----
function tvCurvedFluted(p) {
  const g = G(), m = woodOr(p.c1 || 'wood_oak', 0.48), lm = p.c2 === '#b8955c' ? BRASS : mat(p.c2 || '#202224', 0.35, 0.7);
  const { w, d, h } = p, leg = 0.15, bh = h - leg, rad = d / 2;
  // pill-shaped rounded top & bottom slabs
  slab(g, w, d, 0.024, 0, h - 0.024, 0, m, rad - 0.01, 0.004);
  slab(g, w, d, 0.024, 0, leg, 0, m, rad - 0.01, 0.004);
  slab(g, w - 0.02, d - 0.02, bh - 0.044, 0, leg + 0.022, 0, m, rad - 0.02, 0.002);
  // continuous vertical fluted slats wrapping the straight front AND both curved semicircular ends!
  const flatW = Math.max(0.2, w - d), nf = Math.max(20, Math.round(flatW / 0.026));
  for (let i = 0; i < nf; i++) {
    const x = -flatW / 2 + (i + 0.5) * flatW / nf;
    cy(g, 0.009, 0.009, bh - 0.048, x, leg + 0.024, d / 2 - 0.006, m, 8);
  }
  for (const s of [-1, 1]) {
    const cx = s * (flatW / 2);
    for (let i = 0; i < 14; i++) {
      const a = -Math.PI / 2 + (i / 13) * Math.PI;
      cy(g, 0.009, 0.009, bh - 0.048, cx + s * Math.cos(a) * (rad - 0.006), leg + 0.024, Math.sin(a) * (rad - 0.006), m, 8);
    }
    // slender arched metal sled legs under each curved end
    for (const sz of [-1, 1]) cy(g, 0.012, 0.010, leg, cx, 0, sz * (rad * 0.58), lm, 12);
    bx(g, 0.018, 0.014, rad * 1.16, cx, 0.014, 0, lm);
  }
  return g;
}

// ---- 20. Full Built-in TV Media Wall Unit (260 x 42 x 220 cm) ----
function tvMediaWall(p) {
  const g = G(), m = woodOr(p.c1 || 'wood_walnut', 0.48), accM = woodOr(p.c2 || '#EAE6DE', 0.52);
  const { w, d, h } = p, R = rng(strHash((p.id || 'mw') + 'w'));
  const lowH = 0.44, towerW = Math.min(0.54, w * 0.22), midW = w - 2 * towerW, bridgeY = h - 0.42;
  // full-width low media console base
  bx(g, w, lowH - 0.05, d - 0.02, 0, 0.05, -0.01, accM, { r: 0.004 });
  cabinetFronts(g, w - 0.02, lowH - 0.08, d, 0.065, p.c2 || '#EAE6DE', 4, 0, { kind: 'flat', knob: 'none', z: d / 2 - 0.01 });
  // subtle vertical acoustic wood back panel behind the TV alcove
  bx(g, midW, bridgeY - lowH, 0.018, 0, lowH, -d / 2 + 0.012, m);
  const slats = Math.max(18, Math.round(midW / 0.045));
  for (let i = 0; i < slats; i++) {
    bx(g, 0.022, bridgeY - lowH, 0.018, -midW / 2 + (i + 0.5) * midW / slats, lowH, -d / 2 + 0.024, m);
  }
  // integrated wall-mounted flat TV in the center alcove
  const tvW = Math.min(1.24, midW - 0.24), tvH = tvW * 0.57;
  bx(g, tvW, tvH, 0.022, 0, lowH + 0.24, -d / 2 + 0.048, mat('#101215', 0.25, 0.3), { r: 0.006 });
  bx(g, tvW - 0.02, tvH - 0.02, 0.004, 0, lowH + 0.25, -d / 2 + 0.060, new THREE.MeshPhysicalMaterial({ color: '#06080b', roughness: 0.06, clearcoat: 1 }));
  // flanking left & right tall display bookcase towers
  for (const s of [-1, 1]) {
    const tx = s * (w / 2 - towerW / 2);
    bx(g, towerW, h - lowH, 0.014, tx, lowH, -d / 2 + 0.008, m);
    for (const ss of [-1, 1]) bx(g, 0.022, h - lowH, d - 0.04, tx + ss * (towerW / 2 - 0.011), lowH, -0.02, m);
    for (let i = 1; i <= 4; i++) {
      const sy = lowH + i * ((h - lowH) / 5);
      bx(g, towerW - 0.04, 0.02, d - 0.06, tx, sy, -0.02, m);
      if (i % 2 === 1) booksUpright(g, tx - towerW / 2 + 0.04, sy + 0.02, -0.02, 5, R);
      else vase(g, tx, sy + 0.02, -0.02, 0.85, mat('#E5DFD3', 0.4), i % 3);
    }
  }
  // top bridge cabinet + warm alcove LED wash
  bx(g, w, h - bridgeY, d - 0.04, 0, bridgeY, -0.02, accM, { r: 0.003 });
  cabinetFronts(g, midW - 0.02, h - bridgeY - 0.02, d - 0.02, bridgeY + 0.01, p.c2 || '#EAE6DE', 2, 0, { kind: 'flat', knob: 'none', z: d / 2 - 0.028 });
  if (LAMPS_ON.v) bx(g, midW - 0.08, 0.006, 0.014, 0, bridgeY - 0.005, -d / 2 + 0.08, ledMat());
  return g;
}

// ---- 21. Arched over-sofa floor lamp (140 x 38 x 205 cm) ----
function lampArc(p) {
  const g = G(), baseM = woodOr(p.c2 || 'marble_white', 0.25), stemM = p.c1 === '#b8955c' ? BRASS : CHROME;
  const { w, h } = p, xBase = -w * 0.40, xHead = w * 0.40;
  // heavy marble cylindrical counterweight base
  cy(g, 0.17, 0.17, 0.28, xBase, 0, 0, baseM, 32);
  // dramatic sweeping parabolic metal arc
  const pts = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const x = xBase + (xHead - xBase) * Math.pow(t, 0.85);
    const y = 0.26 + Math.sin(t * Math.PI * 0.72) * (h - 0.26);
    pts.push([x, y, 0]);
  }
  tube(g, pts, 0.012, stemM, 40);
  // spun-metal dome shade hanging over sofa/table
  const endY = pts[pts.length - 1][1];
  const dome = new THREE.Mesh(lathe([[0.015, 0.19], [0.09, 0.17], [0.16, 0.09], [0.18, 0], [0.174, 0]], 36), stemM);
  dome.position.set(xHead, endY - 0.20, 0); g.add(dome);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), LAMPS_ON.v ? new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffdc9e', emissiveIntensity: 2.2 }) : OPAL);
  bulb.position.set(xHead, endY - 0.16, 0); g.add(bulb);
  return g;
}

// ---- 22. Danish 3-tier layered PH-style dining pendant (Ø50 cm) ----
function pendantLayered(p) {
  const g = G(), m = mat(p.c1 || '#F2EFE8', 0.32, 0.15), cm = mat(p.c2 || '#222222', 0.5);
  const { w, h } = p, r = w / 2, sh = 0.26;
  cy(g, 0.003, 0.003, Math.max(0.05, h - sh), 0, sh, 0, cm, 8);
  g.add(new THREE.Mesh(lathe([[0, h], [0.055, h], [0.055, h - 0.02], [0, h - 0.025]], 20), cm));
  // 3 iconic concentric overlapping Danish shades + warm inner diffuser
  const tiers = [
    [[0.02, sh], [r * 0.45, sh - 0.02], [r * 0.92, sh * 0.52], [r, sh * 0.40], [r * 0.98, sh * 0.39]],
    [[r * 0.20, sh * 0.56], [r * 0.58, sh * 0.44], [r * 0.72, sh * 0.20], [r * 0.70, sh * 0.19]],
    [[r * 0.14, sh * 0.28], [r * 0.36, sh * 0.22], [r * 0.44, 0.04], [r * 0.42, 0.03]],
  ];
  const m2 = m.clone(); m2.side = THREE.DoubleSide;
  for (const pts of tiers) g.add(new THREE.Mesh(lathe(pts, 44), m2));
  const glowBall = new THREE.Mesh(new THREE.SphereGeometry(r * 0.24, 20, 14), LAMPS_ON.v ? new THREE.MeshStandardMaterial({ color: '#fff7e5', emissive: '#ffd28e', emissiveIntensity: 2.0 }) : OPAL);
  glowBall.position.y = sh * 0.22; g.add(glowBall);
  return g;
}

// ---- 23. Linear 3-globe dining bar chandelier (120 x 24 x 85 cm) ----
function pendantLinear(p) {
  const g = G(), bm = p.c1 === '#b8955c' ? BRASS : mat(p.c1 || '#1f2124', 0.32, 0.75);
  const { w, h } = p, barY = 0.22;
  // ceiling canopy + twin drop rods + sleek horizontal bar
  bx(g, w * 0.52, 0.025, 0.06, 0, h - 0.025, 0, bm, { r: 0.005 });
  for (const s of [-1, 1]) cy(g, 0.005, 0.005, h - barY, s * (w * 0.24), barY, 0, bm, 10);
  const bar = cy(g, 0.011, 0.011, w - 0.08, 0, 0, 0, bm, 14);
  bar.rotation.z = Math.PI / 2; bar.position.y = barY;
  // 3 glowing opal glass globes along the dining table length
  const glM = LAMPS_ON.v ? new THREE.MeshStandardMaterial({ color: '#fff9ed', emissive: '#ffd898', emissiveIntensity: 1.5, roughness: 0.2 }) : OPAL;
  for (const x of [-w * 0.36, 0, w * 0.36]) {
    cy(g, 0.022, 0.022, 0.05, x, barY - 0.04, 0, bm, 16);
    const sph = new THREE.Mesh(new THREE.SphereGeometry(0.105, 28, 20), glM);
    sph.position.set(x, barY - 0.125, 0); g.add(sph);
  }
  return g;
}

// ---- 24. Potted indoor olive / fiddle-leaf tree (65 x 65 x 165 cm) ----
function plantOlive(p) {
  const g = G(), potM = woodOr(p.c2 || 'ceramic_speckle', 0.65), leafM = mat(p.c1 || '#5A7254', 0.82);
  const leafDark = mat(tone(p.c1 || '#5A7254', -0.18), 0.85), trunkM = mat('#6C543E', 0.88);
  const { w, h } = p, potH = 0.36, potR = 0.17;
  // textured ceramic planter + dark soil disc
  const pot = lathe([[0, 0], [potR * 0.72, 0], [potR, potH * 0.55], [potR * 0.94, potH], [potR * 0.86, potH], [potR * 0.84, potH - 0.03], [0, potH - 0.03]], 32);
  g.add(new THREE.Mesh(pot, potM));
  cy(g, potR * 0.83, potR * 0.83, 0.02, 0, potH - 0.035, 0, mat('#33281E', 0.95), 24);
  // organic curved main stem + 3 secondary branches
  const topY = h - 0.24;
  tube(g, [[0, potH - 0.02, 0], [0.02, potH + 0.35, -0.01], [-0.01, topY - 0.22, 0.02]], 0.019, trunkM, 16);
  const branches = [
    [[0.01, topY - 0.42, 0], [0.16, topY - 0.16, 0.08], [0.22, topY + 0.02, 0.12]],
    [[-0.01, topY - 0.38, 0.01], [-0.15, topY - 0.12, 0.06], [-0.21, topY + 0.06, -0.08]],
    [[0, topY - 0.28, -0.01], [0.04, topY - 0.05, -0.15], [-0.04, topY + 0.14, -0.12]],
  ];
  for (const pts of branches) tube(g, pts, 0.010, trunkM, 10);
  // layered organic canopy clusters
  const R = rng(strHash((p.id || 'pl') + 'ol'));
  const clusters = [
    [0, topY + 0.12, 0, 0.18], [0.19, topY + 0.02, 0.11, 0.16], [-0.19, topY + 0.06, -0.06, 0.16],
    [0.06, topY + 0.04, -0.16, 0.15], [-0.10, topY - 0.08, 0.14, 0.14], [0.14, topY - 0.14, -0.08, 0.13],
    [-0.06, topY + 0.20, 0.04, 0.13], [0.10, topY + 0.16, -0.02, 0.12],
  ];
  for (let i = 0; i < clusters.length; i++) {
    const [cx, cyy, cz, cr] = clusters[i];
    blob(g, cr * (w / 0.65), cx, cyy, cz, i % 2 ? leafM : leafDark, 1.15, 0.82 + R() * 0.2, 1.1);
  }
  return g;
}

// ---- 25. Leaning full-length arch floor mirror (75 x 5 x 185 cm) ----
function mirrorArch(p) {
  const g = G(), fm = p.c1 === '#b8955c' ? BRASS : mat(p.c1 || '#1f2124', 0.32, 0.72), { w, h } = p;
  const rad = w / 2, sh = h - rad, fw = 0.024;
  const mkArch = (W, H, r) => {
    const s = new THREE.Shape();
    s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, H);
    s.absarc(0, H, r, 0, Math.PI, false); s.closePath();
    return s;
  };
  const outer = mkArch(w, sh, rad);
  const frameGeo = new THREE.ExtrudeGeometry(outer, { depth: 0.028, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 40 });
  const frame = new THREE.Mesh(frameGeo, fm); frame.position.z = -0.014; g.add(frame);
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(mkArch(w - 2 * fw, sh, rad - fw), 40), MIRROR);
  glass.position.z = 0.016; g.add(glass);
  return g;
}

// Gear4music SDP-2. The 1275 × 275 × 695 mm stand is slightly wider
// than the 1270 × 280 × 80 mm keyboard. The removable rest sits above it.
function sdp2Piano(p) {
  const g = G(), body = mat(p.c1, .58), dark = mat('#15161a', .5);
  const ivory = mat('#f9f8f4', .31), ebony = mat('#101014', .28), trim = mat('#505156', .46);
  g.scale.set(p.w / 1.275, p.h / .775, p.d / .28);

  // Side panels, feet and cross brace
  for (const side of [-1, 1]) {
    bx(g, .031, .018, .275, side * .622, 0, 0, dark, { r: .004 });
    bx(g, .018, .677, .238, side * .622, .018, -.012, body, { r: .002 });
  }
  bx(g, 1.226, .185, .016, 0, .468, -.113, body, { r: .002 });
  bx(g, 1.27, .035, .28, 0, .695, 0, body, { r: .007 });
  bx(g, 1.27, .036, .126, 0, .730, -.077, body, { r: .006 });
  for (const side of [-1, 1]) {
    bx(g, .026, .045, .158, side * .622, .730, .061, body, { r: .004 });
    bx(g, .208, .002, .084, side * .48, .766, -.08, dark);
    for (let i = -6; i <= 6; i++) bx(g, .19, .001, .002, side * .48, .768, -.08 + i * .006, body);
  }
  cy(g, .014, .014, .009, -.329, .766, -.067, trim);
  for (let i = 0; i < 8; i++) bx(g, .012, .003, .009, -.292 + .019 * i, .766, -.067, trim);

  // A0–C8. Skip the black key at each B–C and E–F boundary.
  const pitch = 1.214 / 52;
  bx(g, 1.218, .002, .15, 0, .73, .061, dark);
  bx(g, 1.216, .01, .004, 0, .75, -.013, mat('#862d35'));
  for (let i = 0; i < 52; i++) {
    const x = (i - 25.5) * pitch;
    bx(g, pitch - .0013, .022, .146, x, .732, .062, ivory);
    if (i < 51 && i % 7 !== 1 && i % 7 !== 4)
      bx(g, .013, .013, .092, x + pitch / 2, .754, .036, ebony);
  }
  if (p.musicRest) {
    bx(g, .47, .186, .008, 0, .763, -.092, body, { r: .003 }).rotation.x = -.24;
    bx(g, .47, .008, .04, 0, .766, -.052, body, { r: .003 });
  }
  bx(g, .07, .017, .118, .075, 0, .061, dark, { r: .005 });
  bx(g, .058, .014, .083, .075, .017, .065, trim, { r: .004 }).rotation.x = .09;
  tube(g, [[.075, .009, .004], [.081, .005, -.086], [.15, .022, -.126],
    [.219, .33, -.13], [.24, .697, -.13]], .002, dark, 14);
  return g;
}

// =========================================================================
// REGISTER FURNITURE
// =========================================================================
// Sofas & Lounge
def('sofa_cloud', {
  name: 'Curved bouclé cloud sofa', brand: 'Studio', cat: 'Living', sub: 'Sofas', tags: ['curved', 'boucle'],
  w: 2.35, d: 1.04, h: 0.74, c1: '#EAE4D8', c3: '#C8B8A2',
  colors: [['c1', C.fab], ['c3', C.pil]], wallSnap: true, build: sofaCloud,
});
def('sofa_u', {
  name: 'U-shaped family sectional', brand: 'Studio', cat: 'Living', sub: 'Sofas', tags: ['chaise'],
  w: 3.20, d: 1.58, h: 0.80, c1: '#CFC8BC', c2: '#202224', c3: '#8C7A66',
  colors: [['c1', C.fab], ['c3', C.pil], ['c2', C.legs]], wallSnap: true, build: sofaU,
});
def('sofa_daybed', {
  name: 'Nordic oak-frame daybed', brand: 'Studio', cat: 'Living', sub: 'Sofas', rooms: ['Living', 'Bedroom'], tags: ['nordic'],
  w: 2.00, d: 0.85, h: 0.76, c1: '#DDD6C9', c2: 'wood_oak', c3: '#8A7B69',
  colors: [['c1', C.fab], ['c2', C.frame, 'm'], ['c3', 'Bolsters']], wallSnap: true, build: sofaDaybed,
});
def('ikea_poang', {
  name: 'IKEA POÄNG bentwood chair', brand: 'IKEA', cat: 'Living', sub: 'Armchairs', rooms: ['Living', 'Bedroom'], tags: ['curved', 'nordic'],
  url: 'https://www.ikea.com/no/no/cat/poaeng-serien-07472/',
  w: 0.68, d: 0.82, h: 1.00, c1: '#E3DDD2', c2: 'wood_beech',
  colors: [['c1', C.fab], ['c2', C.frame, 'm']], build: chairPoang,
});
def('chair_boucle_swivel', {
  name: 'Round bouclé swivel chair', brand: 'Studio', cat: 'Living', sub: 'Armchairs', rooms: ['Living', 'Bedroom'], tags: ['curved', 'round', 'boucle'],
  w: 0.95, d: 0.92, h: 0.76, c1: '#ECE6DA', c2: 'wood_oak', c3: '#B77457',
  colors: [['c1', C.fab], ['c2', 'Base', 'm'], ['c3', C.pil]], build: chairBoucleSwivel,
});

// Dining Tables & Chairs
def('table_fluted_round', {
  name: 'Fluted pillar table Ø120', brand: 'Studio', cat: 'Dining', sub: 'Dining tables', tags: ['round', 'fluted', 'nordic'],
  w: 1.20, d: 1.20, h: 0.75, c1: 'wood_oak',
  colors: [['c1', C.main, 'm']], build: tableFlutedRound,
});
def('table_oval_twin', {
  name: 'Oval twin-pillar table 200', brand: 'Studio', cat: 'Dining', sub: 'Dining tables', tags: ['round', 'curved', 'fluted'],
  w: 2.00, d: 1.00, h: 0.75, c1: 'wood_walnut',
  colors: [['c1', C.main, 'm']], build: tableOvalTwin,
});
def('ikea_skogsta', {
  name: 'IKEA SKOGSTA X-trestle table', brand: 'IKEA', cat: 'Dining', sub: 'Dining tables', tags: ['nordic', 'industrial'],
  url: 'https://www.ikea.com/no/no/p/skogsta-spisebord-akasie-70419264/',
  w: 1.60, d: 0.81, h: 0.74, c1: 'wood_honey',
  colors: [['c1', C.main, 'm']], build: tableTrestleX,
});
def('table_tulip', {
  name: 'Tulip oval marble table', brand: 'Studio', cat: 'Dining', sub: 'Dining tables', tags: ['round', 'curved'],
  w: 1.60, d: 0.95, h: 0.74, c1: 'marble_white', c2: '#F4F3EF',
  colors: [['c1', C.top, 'm'], ['c2', 'Pedestal']], build: tableTulip,
});
def('chair_wishbone', {
  name: 'Wishbone Y-back chair', brand: 'Studio', cat: 'Dining', sub: 'Chairs & benches', tags: ['nordic', 'curved'],
  w: 0.55, d: 0.51, h: 0.76, c1: 'wood_oak', c2: '#D9C9A8',
  colors: [['c1', C.frame, 'm'], ['c2', C.seat]], build: chairWishbone,
});
def('chair_cantilever', {
  name: 'Cantilever leather chair', brand: 'Studio', cat: 'Dining', sub: 'Chairs & benches', rooms: ['Dining', 'Bedroom'], tags: ['industrial', 'curved'],
  w: 0.50, d: 0.56, h: 0.82, c1: '#8A5634', c2: '#dfe3e6',
  colors: [['c1', 'Leather'], ['c2', C.frame]], build: chairCantilever,
});
def('chair_boucle_dining', {
  name: 'Curved bouclé dining chair', brand: 'Studio', cat: 'Dining', sub: 'Chairs & benches', tags: ['curved', 'boucle'],
  w: 0.56, d: 0.54, h: 0.78, c1: '#EAE4D8', c2: 'wood_oak',
  colors: [['c1', C.fab], ['c2', C.legs, 'm']], build: chairBoucleDining,
});

// Coffee Tables
def('coffee_nesting', {
  name: 'Nesting twin round tables', brand: 'Studio', cat: 'Living', sub: 'Coffee & side tables', tags: ['round', 'curved', 'nordic'],
  w: 1.15, d: 0.78, h: 0.45, c1: 'wood_oak', c2: 'travertine',
  colors: [['c1', 'Tall top', 'm'], ['c2', 'Low top', 'm']], build: coffeeNesting,
});
def('coffee_pebble', {
  name: 'Organic pebble coffee table', brand: 'Studio', cat: 'Living', sub: 'Coffee & side tables', tags: ['curved', 'round', 'nordic'],
  w: 1.25, d: 0.82, h: 0.36, c1: 'wood_oak',
  colors: [['c1', C.main, 'm']], build: coffeePebble,
});
def('coffee_glass_brass', {
  name: 'Glass & brass coffee table', brand: 'Studio', cat: 'Living', sub: 'Coffee & side tables', tags: ['glass', 'industrial'],
  w: 1.20, d: 0.65, h: 0.42, c1: '#b8955c', c2: 'marble_white',
  colors: [['c1', C.frame], ['c2', 'Lower shelf', 'm']], build: coffeeGlassFrame,
});

// Bookshelves, Vitrines & TV Media
def('vitrine_arch', {
  name: 'Arched glass display cabinet', brand: 'Studio', cat: 'Dining', sub: 'Sideboards & vitrines', rooms: ['Dining', 'Living'], tags: ['curved', 'glass', 'fluted'],
  w: 0.95, d: 0.40, h: 2.05, c1: 'wood_oak',
  colors: [['c1', C.body, 'm']], wallSnap: true, build: vitrineArch,
});
def('ikea_milsbo', {
  name: 'IKEA MILSBO metal glass vitrine', brand: 'IKEA', cat: 'Dining', sub: 'Sideboards & vitrines', rooms: ['Dining', 'Living'], tags: ['glass', 'industrial'],
  url: 'https://www.ikea.com/no/no/p/milsbo-vitrineskap-antrasitt-30396448/',
  w: 0.73, d: 0.42, h: 1.75, c1: '#202224',
  colors: [['c1', C.frame]], wallSnap: true, build: vitrineMilsbo,
});
def('shelf_string', {
  name: 'Nordic String wall shelving', brand: 'Studio', cat: 'Living', sub: 'Bookshelves', rooms: ['Living', 'Dining', 'Bedroom'], tags: ['wall', 'nordic'],
  w: 1.20, d: 0.30, h: 1.15, y: 0.90, c1: 'wood_oak', c2: '#202224',
  colors: [['c1', 'Shelves', 'm'], ['c2', 'Wire frame']], wallSnap: true, build: shelfString,
});
def('tv_curved_fluted', {
  name: 'Curved-end fluted TV console', brand: 'Studio', cat: 'Living', sub: 'TV & media', tags: ['curved', 'fluted', 'nordic'],
  w: 1.80, d: 0.42, h: 0.48, c1: 'wood_oak', c2: '#b8955c',
  colors: [['c1', C.body, 'm'], ['c2', C.legs]], wallSnap: true, build: tvCurvedFluted,
});
def('tv_media_wall', {
  name: 'Built-in TV media wall 260', brand: 'Studio', cat: 'Living', sub: 'TV & media', rooms: ['Living'], tags: ['wall', 'fluted'],
  w: 2.60, d: 0.42, h: 2.20, c1: 'wood_walnut', c2: '#EAE6DE',
  colors: [['c1', 'Wood shelving', 'm'], ['c2', 'Cabinets', 'm']], wallSnap: true, build: tvMediaWall,
});

def('gear4music_sdp2', {
  name: 'Gear4music SDP-2 digitalpiano', brand: 'Gear4music', cat: 'Living', sub: 'Instruments', rooms: ['Living', 'Bedroom'],
  tags: ['elpiano', 'el-piano', 'elektrisk piano', 'digital piano', 'electronic piano', 'gear4music piano', 'keyboard', 'sdp2', '88 tangenter'],
  url: 'https://www.gear4music.no/no/Keyboard-and-pianoer/SDP-2-digitalt-oppreist-piano-fra-Gear4music-svart/4UG8',
  w: 1.275, d: .28, h: .775, c1: '#26272b', musicRest: false,
  colors: [['c1', 'Colour']], wallSnap: true, build: sdp2Piano,
  params: [{ k: 'musicRest', label: 'Notestativ', type: 'bool' }],
});

// Sculptural Lighting, Plants & Mirrors
def('lamp_arc', {
  name: 'Arched over-sofa floor lamp', brand: 'Studio', cat: 'Living', sub: 'Lighting', rooms: ['Living', 'Dining', 'Decor'], tags: ['curved'],
  w: 1.40, d: 0.38, h: 2.05, lamp: true, c1: '#b8955c', c2: 'marble_white',
  colors: [['c1', 'Arc & shade'], ['c2', 'Marble base', 'm']], build: lampArc,
});
def('pendant_layered', {
  name: 'Danish layered pendant Ø50', brand: 'Studio', cat: 'Dining', sub: 'Lighting', rooms: ['Dining', 'Living', 'Decor'], tags: ['round', 'curved', 'nordic'],
  w: 0.50, d: 0.50, h: 0.85, hang: true, lamp: true, c1: '#F2EFE8', c2: '#222222',
  colors: [['c1', 'Shade'], ['c2', 'Cord']],
  params: [{ k: 'h', label: 'Drop from ceiling', type: 'len', min: 0.4, max: 1.5 }],
  build: pendantLayered,
});
def('pendant_linear', {
  name: 'Linear 3-globe dining bar', brand: 'Studio', cat: 'Dining', sub: 'Lighting', rooms: ['Dining', 'Kitchen', 'Decor'], tags: ['industrial', 'glass'],
  w: 1.20, d: 0.24, h: 0.85, hang: true, lamp: true, c1: '#b8955c',
  colors: [['c1', 'Bar finish']],
  params: [{ k: 'h', label: 'Drop from ceiling', type: 'len', min: 0.4, max: 1.5 }],
  build: pendantLinear,
});
def('plant_olive', {
  name: 'Potted indoor olive tree', brand: 'Studio', cat: 'Decor', sub: 'Plants & decor', rooms: ['Living', 'Dining', 'Bedroom', 'Decor', 'Outdoor'], tags: ['nordic', 'round'],
  w: 0.65, d: 0.65, h: 1.65, c1: '#5A7254', c2: 'ceramic_speckle',
  colors: [['c1', 'Foliage'], ['c2', 'Planter', 'm']], build: plantOlive,
});
def('mirror_arch', {
  name: 'Leaning arch floor mirror', brand: 'Studio', cat: 'Decor', sub: 'Wall & mirrors', rooms: ['Decor', 'Bedroom', 'Living', 'Dining'], tags: ['curved', 'glass'],
  w: 0.75, d: 0.05, h: 1.85, c1: '#b8955c',
  colors: [['c1', C.frame]], wallSnap: true, build: mirrorArch,
});
