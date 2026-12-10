// ---------- 02c-nordic.js: Real-world JYSK & IKEA Norway furniture catalog ----------
// Every item uses real mounted dimensions (m) verified from JYSK.no / IKEA.com/no/no.

// ---- Bespoke builder: JYSK ALLESE chaise longue sofa (246 x 88/131 x 68 cm, low-profile channel-tufted) ----
function sofaAllese(p) {
  const g = G(), f = fab(p.c1, 'woven'), fs = fab(tone(p.c1, -0.07), 'woven'), legM = mat(p.c2 || '#1d1e21', 0.45);
  const { w, d, h } = p, cl = Math.max(p.cl || 1.31, d + 0.25), cw = Math.min(w * 0.42, 0.90);
  const leg = 0.04, arm = 0.20, bk = 0.22, seatH = 0.42, x0 = -w / 2, z0 = -d / 2;
  // low recessed black ABS feet (keeps the grounded lounge silhouette)
  for (const [lx, lz] of [[x0 + 0.14, z0 + 0.14], [w / 2 - 0.14, z0 + 0.14], [w / 2 - 0.14, d / 2 - 0.14], [x0 + cw + 0.12, d / 2 - 0.14], [x0 + 0.14, z0 + cl - 0.14], [x0 + cw - 0.14, z0 + cl - 0.14]]) {
    cy(g, 0.024, 0.02, leg, lx, 0, lz, legM, 12);
  }
  // continuous grounded base plinths (main sofa + chaise deck)
  const deckH = seatH - leg - 0.15;
  cushion(g, w, deckH, d, 0, leg, 0, fs, 0.03);
  cushion(g, cw, deckH, cl - d + 0.06, x0 + cw / 2, leg, z0 + d + (cl - d) / 2 - 0.03, fs, 0.03);
  // low contemporary armrests (left chaise arm runs slightly shorter, right arm runs full depth)
  const armH = Math.min(h - leg - 0.04, 0.56);
  cushion(g, arm, armH, d - 0.04, w / 2 - arm / 2, leg, 0.01, f, 0.055);
  cushion(g, arm, armH, Math.min(cl * 0.72, d + 0.06), x0 + arm / 2, leg, z0 + Math.min(cl * 0.72, d + 0.06) / 2 + 0.01, f, 0.055);
  // integrated low backrest shell (68 cm total height)
  cushion(g, w, h - leg, bk, 0, leg, z0 + bk / 2, f, 0.055);
  // plush seat cushions (wide chaise bed + 2 generous main seats)
  const sy = leg + deckH - 0.01, sh = seatH - sy, sd = d - bk + 0.02;
  const chInner = cw - arm;
  cushion(g, chInner + 0.04, sh, cl - bk, x0 + arm + chInner / 2 - 0.01, sy, z0 + bk + (cl - bk) / 2, f, 0.055);
  const mainStart = x0 + cw, mainW = w / 2 - arm - mainStart, seats = Math.max(2, Math.round(mainW / 0.72));
  for (let i = 0; i < seats; i++) {
    const sx = mainStart + (i + 0.5) * mainW / seats;
    cushion(g, mainW / seats - 0.012, sh, sd, sx, sy, z0 + bk + sd / 2 - 0.01, f, 0.055);
  }
  // signature ALLESE vertical channel-tufted / fluted backrest ribs
  const innerL = x0 + arm + 0.02, innerR = w / 2 - arm - 0.02, span = innerR - innerL;
  const nCh = Math.max(8, Math.round(span / 0.19)), chW = span / nCh, bh = h - seatH + 0.04;
  for (let i = 0; i < nCh; i++) {
    const cx = innerL + (i + 0.5) * chW;
    cushion(g, chW - 0.012, bh, 0.13, cx, seatH - 0.04, z0 + bk + 0.035, f, 0.045);
  }
  // subtle vertical channel ribs on the front seat apron for authentic fluted tailoring
  const apronRibs = Math.max(6, Math.round(mainW / 0.22));
  for (let i = 0; i < apronRibs; i++) {
    const rx = mainStart + (i + 0.5) * mainW / apronRibs;
    bx(g, mainW / apronRibs - 0.014, deckH - 0.03, 0.016, rx, leg + 0.015, d / 2 - 0.004, f, { r: 0.008 });
  }
  // coordinating soft corner cushions
  if (p.c3) {
    const pm = fab(p.c3, 'linen');
    pillow(g, 0.44, 0.38, 0.14, x0 + arm + 0.24, seatH - 0.01, z0 + bk + 0.16, pm, -0.22, 0.08, 0.35);
    pillow(g, 0.44, 0.38, 0.14, w / 2 - arm - 0.24, seatH - 0.01, z0 + bk + 0.16, pm, -0.22, -0.08, -0.35);
  }
  if (p.side === 'R') g.scale.x = -1;
  return g;
}

// ---- Retro tapered mid-century sofa (JYSK EGEDAL 170 x 81 x 82 cm) ----
function sofaRetro(p) {
  const g = G(), f = fab(p.c1, 'woven'), fb = fab(tone(p.c1, -0.26), 'woven'), l = woodOr(p.c2 || 'wood_oak', 0.48);
  const { w, d, h } = p, leg = 0.20, sy = leg + 0.14;
  // slim floating deck + continuous bench seat
  bx(g, w - 0.12, 0.14, d - 0.08, 0, leg, 0, f, { r: 0.025 });
  cushion(g, w - 0.24, 0.12, d - 0.18, 0, sy - 0.01, 0.05, f, 0.05);
  // signature flared outward mid-century wing armrests
  for (const s of [-1, 1]) {
    const arm = cushion(g, 0.11, 0.34, d - 0.08, s * (w / 2 - 0.08), leg + 0.10, 0.01, f, 0.045);
    arm.rotation.z = -s * 0.18;
  }
  // sleek reclined buttoned single backrest
  const bk = new THREE.Group(); bk.position.set(0, sy + 0.08, -d / 2 + 0.16); bk.rotation.x = -0.17; g.add(bk);
  cushion(bk, w - 0.18, h - sy - 0.06, 0.14, 0, 0, 0, f, 0.055);
  tuft(g, fb, -(w / 2 - 0.22), w / 2 - 0.22, 0.12, h - sy - 0.18, 0.072, 4, 2, bk);
  // splayed Nordic oak dowel legs
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lg = cy(g, 0.019, 0.012, leg + 0.02, sx * (w / 2 - 0.14), 0, sz * (d / 2 - 0.10), l, 14);
    lg.rotation.z = -sx * 0.14; lg.rotation.x = sz * 0.08;
  }
  if (p.c3) for (const s of [-1, 1]) pillow(g, 0.38, 0.38, 0.13, s * (w / 2 - 0.28), sy + 0.10, -d / 2 + 0.28, fab(p.c3, 'linen'), -0.25, s * 0.15);
  return g;
}

// ---- Structured high-arm Scandinavian sofa (JYSK GEDVED 210 x 84 x 85 cm) ----
function sofaShelter(p) {
  const g = G(), f = fab(p.c1, 'woven'), l = woodOr(p.c2 || 'wood_oak', 0.45);
  const { w, d, h } = p, leg = 0.16, arm = 0.12, bk = 0.14, sy = leg + 0.17;
  // exposed wooden under-frame trim rail
  bx(g, w - 0.04, 0.04, d - 0.04, 0, leg, 0, l, { r: 0.004 });
  cushion(g, w, 0.14, d, 0, leg + 0.035, 0, f, 0.015);
  // crisp tall shelter arms + flush straight back
  cushion(g, w, h - leg - 0.06, bk, 0, leg + 0.04, -d / 2 + bk / 2, f, 0.03);
  for (const s of [-1, 1]) cushion(g, arm, h - leg - 0.18, d - 0.02, s * (w / 2 - arm / 2), leg + 0.04, 0.01, f, 0.03);
  // 3 crisp box-piped seats + 3 tall loose cushions
  const inner = w - 2 * arm, cw = inner / 3;
  for (let i = 0; i < 3; i++) {
    const cx = -inner / 2 + (i + 0.5) * cw;
    cushion(g, cw - 0.01, 0.14, d - bk + 0.01, cx, sy, bk / 2, f, 0.035);
    cushion(g, cw - 0.016, h - sy - 0.14, 0.16, cx, sy + 0.12, -d / 2 + bk + 0.08, f, 0.05);
  }
  woodLegs(g, w - 0.04, d - 0.04, leg, l, 0.08);
  if (p.c3) for (const s of [-1, 1]) pillow(g, 0.40, 0.36, 0.13, s * (w / 2 - arm - 0.22), sy + 0.13, -d / 2 + bk + 0.22, fab(p.c3, 'linen'), -0.24, s * 0.14);
  return g;
}

// ---- Compact curved tub loveseat (JYSK GISTRUP 137 x 76 x 78 cm) ----
function sofaTub(p) {
  const g = G(), f = fab(p.c1, 'woven'), l = woodOr(p.c2 || 'wood_oak', 0.48);
  const { w, d, h } = p, leg = 0.20, sy = leg + 0.15;
  // curved pill-shaped seat deck + plush single bench cushion
  slab(g, w - 0.06, d - 0.06, 0.15, 0, leg, 0.02, f, (d - 0.06) * 0.35, 0.02);
  slab(g, w - 0.18, d - 0.16, 0.12, 0, sy - 0.01, 0.04, f, (d - 0.16) * 0.32, 0.035);
  // continuous horseshoe barrel back wrapping seamlessly into curved arms
  const segs = 11, rx = w / 2 - 0.07, rz = d / 2 - 0.07;
  for (let i = 0; i < segs; i++) {
    const a = -Math.PI * 0.12 + (i / (segs - 1)) * (Math.PI * 1.24);
    const x = Math.cos(a) * rx, z = -Math.sin(a) * rz + 0.03;
    const taper = Math.sin((i / (segs - 1)) * Math.PI);
    const segH = (h - leg) * (0.64 + 0.36 * taper);
    const piece = cushion(g, 0.24, segH, 0.13, x, leg + 0.04, z, f, 0.055);
    piece.rotation.y = a - Math.PI / 2;
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lg = cy(g, 0.018, 0.012, leg + 0.02, sx * (w / 2 - 0.18), 0, sz * (d / 2 - 0.14), l, 12);
    lg.rotation.z = -sx * 0.12; lg.rotation.x = sz * 0.08;
  }
  return g;
}

// ---- Signature tufted leather/fabric sofa (IKEA LANDSKRONA 204 x 89 x 78 cm) ----
function sofaLandskrona(p) {
  const g = G(), f = fab(p.c1, 'woven'), fb = fab(tone(p.c1, -0.32), 'woven'), l = woodOr(p.c2 || 'wood_oak', 0.45);
  const { w, d, h } = p, leg = 0.16, arm = 0.10, bk = 0.13, sy = leg + 0.12;
  // ultra-clean slim mid-century frame box
  bx(g, w, 0.12, d, 0, leg, 0, f, { r: 0.012 });
  bx(g, w, h - leg - 0.02, bk, 0, leg, -d / 2 + bk / 2, f, { r: 0.016 });
  for (const s of [-1, 1]) bx(g, arm, 0.44, d, s * (w / 2 - arm / 2), leg, 0, f, { r: 0.016 });
  // 2 wide crisp tufted seat cushions + 2 wide tufted back cushions (classic LANDSKRONA proportions!)
  const inner = w - 2 * arm, cw = inner / 2;
  for (let i = 0; i < 2; i++) {
    const cx = -inner / 2 + (i + 0.5) * cw;
    cushion(g, cw - 0.014, 0.15, d - bk + 0.01, cx, sy, bk / 2, f, 0.028);
    // seat top button tufts
    const st = new THREE.Group(); st.position.set(cx, sy + 0.152, bk / 2); st.rotation.x = -Math.PI / 2; g.add(st);
    tuft(g, fb, -cw * 0.34, cw * 0.34, -0.18, 0.18, 0, 3, 2, st);
    // crisp straight tufted back cushion
    const bc = new THREE.Group(); bc.position.set(cx, sy + 0.14, -d / 2 + bk + 0.08); bc.rotation.x = -0.10; g.add(bc);
    cushion(bc, cw - 0.016, h - sy - 0.14, 0.15, 0, 0, 0, f, 0.032);
    tuft(g, fb, -cw * 0.34, cw * 0.34, 0.08, h - sy - 0.24, 0.077, 3, 2, bc);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, 0.014, 0.010, leg, sx * (w / 2 - 0.07), 0, sz * (d / 2 - 0.07), l, 12);
  if (p.c3) for (const s of [-1, 1]) pillow(g, 0.42, 0.38, 0.14, s * (w / 2 - arm - 0.24), sy + 0.14, -d / 2 + bk + 0.24, fab(p.c3, 'linen'), -0.25, s * 0.1);
  return g;
}

// ---- Distinct dining tables: A-frame oak (KALBY), Black steel sled (AABENRAA), Chunky butcher-block (MÖRBYLÅNGA) ----
function tableAFrame(p) {
  const g = G(), m = woodOr(p.c1 || 'wood_oak', 0.45), { w, d, h } = p;
  slab(g, w, d, 0.036, 0, h - 0.036, 0, m, 0.04, 0.006);
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 - 0.24);
    bx(g, 0.045, 0.045, d - 0.18, x, h - 0.08, 0, m, { r: 0.004 });
    bx(g, 0.04, 0.04, d - 0.28, x, 0.22, 0, m, { r: 0.004 });
    for (const sz of [-1, 1]) {
      const lg = bx(g, 0.048, h - 0.03, 0.055, x, 0, sz * (d / 2 - 0.16), m, { r: 0.004, vgrain: true });
      lg.rotation.x = sz * 0.14; lg.rotation.z = -sx * 0.06;
    }
  }
  bx(g, w - 0.52, 0.045, 0.045, 0, 0.22, 0, m, { r: 0.004 });
  return g;
}
function tableSled(p) {
  const g = G(), m = woodOr(p.c1 || 'wood_oak', 0.48), fm = mat(p.c2 || '#1f2124', 0.42, 0.55), { w, d, h } = p;
  slab(g, w, d, 0.038, 0, h - 0.038, 0, m, 0.015, 0.004);
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 - 0.16);
    // bold rectangular U-frame industrial steel sled legs
    bx(g, 0.05, 0.025, d - 0.12, x, 0, 0, fm, { r: 0.003 });
    bx(g, 0.05, 0.025, d - 0.12, x, h - 0.06, 0, fm, { r: 0.003 });
    for (const sz of [-1, 1]) bx(g, 0.05, h - 0.04, 0.035, x, 0, sz * (d / 2 - 0.08), fm, { r: 0.003 });
  }
  return g;
}
function tableChunky(p) {
  const g = G(), m = woodOr(p.c1 || 'wood_oak', 0.5), { w, d, h } = p;
  // heavy 4.8 cm plank tabletop with subtle plank groove + thick architectural posts
  slab(g, w, d, 0.048, 0, h - 0.048, 0, m, 0.01, 0.004);
  bx(g, w - 0.18, 0.05, d - 0.18, 0, h - 0.095, 0, m);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, 0.085, h - 0.048, 0.085, sx * (w / 2 - 0.14), 0, sz * (d / 2 - 0.12), m, { r: 0.004, vgrain: true });
  return g;
}

// ---- Moulded scoop-shell open-back chair (IKEA ODGER) ----
function chairScoop(p) {
  const g = G(), s = mat(p.c1 || '#E8E3D9', 0.62), l = mat(p.c2 || p.c1 || '#E8E3D9', 0.62), { w, d, h } = p, sh = 0.45;
  // rounded concave scoop seat
  slab(g, w - 0.02, d - 0.06, 0.032, 0, sh - 0.02, 0.02, s, 0.14, 0.008);
  // sweeping curved half-arm / wraparound backrest with open oval lumbar cutout
  const n = 9, rx = w / 2 - 0.025, rz = d / 2 - 0.05;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), a = -Math.PI * 0.04 + t * Math.PI * 1.08;
    const x = Math.cos(a) * rx, z = -Math.sin(a) * rz + 0.02;
    const topBand = bx(g, 0.095, 0.16, 0.026, x, h - 0.17 - (1 - Math.sin(t * Math.PI)) * 0.14, z, s, { r: 0.012 });
    topBand.rotation.y = a - Math.PI / 2;
  }
  for (const sx of [-1, 1]) {
    bx(g, 0.032, 0.19, 0.032, sx * (w / 2 - 0.05), sh, -0.02, s, { r: 0.01 });
    for (const sz of [-1, 1]) {
      const lg = cy(g, 0.016, 0.012, sh, sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.07), l, 12);
      lg.rotation.z = -sx * 0.10; lg.rotation.x = sz * 0.10;
    }
  }
  return g;
}

// ---- Tapered A-frame leaning ladder shelf (JYSK TRAPPEDAL) ----
function shelfLadder(p) {
  const g = G(), fm = mat(p.c2 || '#202224', 0.45, 0.55), wm = woodOr(p.c1 || 'wood_oak', 0.52);
  const { w, d, h } = p, R = rng(strHash((p.id || 'lad') + 'tr'));
  const dBot = Math.max(d, 0.36), dTop = Math.max(0.18, dBot * 0.52);
  // back vertical uprights + angled front ladder rails
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 - 0.012);
    bx(g, 0.02, h, 0.02, x, 0, -dBot / 2 + 0.012, fm);
    const lean = Math.atan2(dBot - dTop, h);
    const frontLen = Math.hypot(h, dBot - dTop);
    const rail = bx(g, 0.02, frontLen, 0.02, x, 0, (dBot + dTop) / 4 - dBot / 2 + 0.01, fm);
    rail.position.y = h / 2; rail.rotation.x = -lean;
  }
  const n = 5;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), y = 0.14 + t * (h - 0.22);
    const sd = dBot + (dTop - dBot) * t, sz = -dBot / 2 + sd / 2;
    slab(g, w - 0.02, sd, 0.022, 0, y, sz, wm, 0.004, 0.003);
    if (i < n - 1) {
      if (i % 2 === 0) {
        booksUpright(g, -w / 2 + 0.06, y + 0.022, sz, 6, R);
        vase(g, w / 2 - 0.13, y + 0.022, sz, 0.8, mat('#D8D0C2', 0.45), i % 3);
      } else {
        bookStack(g, -w * 0.16, y + 0.022, sz, 3, R);
        bowl(g, w * 0.2, y + 0.022, sz, 0.075, mat('#3E5346', 0.45));
      }
    }
  }
  return g;
}

// ---- Thick-framed Danish contrasting bookcase (JYSK HORSENS) ----
function bookcaseHorsens(p) {
  const g = G(), m = woodOr(p.c1 || 'wood_oak', 0.5), backM = mat('#2C2E30', 0.82), { w, d, h } = p;
  const R = rng(strHash((p.id || 'hs') + 'h')), th = 0.042;
  // bold 4.2 cm outer perimeter frame + dark recessed architectural back
  for (const s of [-1, 1]) bx(g, th, h, d, s * (w / 2 - th / 2), 0, 0, m, { r: 0.003, vgrain: true });
  bx(g, w, th, d, 0, 0, 0, m, { r: 0.003 });
  bx(g, w, th, d, 0, h - th, 0, m, { r: 0.003 });
  bx(g, w - 2 * th, h - 2 * th, 0.01, 0, th, -d / 2 + 0.008, backM);
  const n = 5;
  for (let i = 1; i < n; i++) {
    const y = th + i * (h - 2 * th) / n;
    bx(g, w - 2 * th, 0.022, d - 0.03, 0, y, 0.005, m, { r: 0.002 });
    if (i % 2 === 1) booksUpright(g, -w / 2 + th + 0.04, y + 0.022, 0, 7, R);
    else { bookStack(g, -w * 0.14, y + 0.022, 0.01, 3, R); vase(g, w * 0.22, y + 0.022, 0.01, 0.85, mat('#E4DDD0', 0.4), i % 3); }
  }
  return g;
}

// ---- Modular chaise longue builder (IKEA SÖDERHAMN, KIVIK, VIMLE, ESKILSTUNA, JYSK VEJLBY, MORA) ----
function sofaChaise(p, style) {
  const g = G(), f = fab(p.c1), l = woodOr(p.c2 || '#222426', 0.4);
  const { w, d, h } = p, cl = Math.max(p.cl || 1.51, d + 0.3);
  const cw = style === 'mora' ? 0.68 : style === 'vejlby' ? 0.84 : 0.93;
  const x0 = -w / 2, z0 = -d / 2;
  const isSod = style === 'soderhamn', isKiv = style === 'kivik', isMora = style === 'mora';
  const isVim = style === 'vimle', isEsk = style === 'eskilstuna', isVej = style === 'vejlby';
  const leg = isSod ? 0.14 : isMora ? 0.16 : isVej ? 0.08 : 0.05;
  const arm = isKiv ? 0.24 : isMora ? 0.05 : isVim ? 0.16 : isEsk ? 0.15 : isVej ? 0.14 : 0.10;
  const bk = isSod ? 0.11 : isMora ? 0.06 : isEsk ? 0.20 : 0.17;
  const baseH = isSod ? 0.12 : isMora ? 0.10 : isVej ? 0.24 : 0.22;
  const sy = leg + baseH;

  if (isMora) { // slim black steel outdoor frame + cushions
    const fm = mat(p.c2 || '#242628', 0.45, 0.5);
    bx(g, w, 0.05, d, 0, leg, 0, fm, { r: 0.008 });
    bx(g, cw, 0.05, cl - d, x0 + cw / 2, leg, z0 + d + (cl - d) / 2, fm, { r: 0.008 });
    bx(g, w, h - leg - 0.1, 0.04, 0, leg + 0.05, z0 + 0.02, fm, { r: 0.008 });
    for (const s of [-1, 1]) bx(g, 0.04, 0.34, d - 0.04, s * (w / 2 - 0.02), leg + 0.05, 0, fm, { r: 0.006 });
    for (const [lx, lz] of [[x0 + 0.04, z0 + 0.04], [w / 2 - 0.04, z0 + 0.04], [w / 2 - 0.04, d / 2 - 0.04], [x0 + cw, d / 2 - 0.04], [x0 + 0.04, z0 + cl - 0.04], [x0 + cw - 0.04, z0 + cl - 0.04]]) {
      bx(g, 0.035, leg, 0.035, lx, 0, lz, fm, { r: 0.004 });
    }
    cushion(g, cw - 0.06, 0.12, cl - 0.1, x0 + cw / 2 + 0.01, leg + 0.05, z0 + 0.06 + (cl - 0.1) / 2, f, 0.035);
    cushion(g, w - cw - 0.06, 0.12, d - 0.1, x0 + cw + (w - cw) / 2 - 0.02, leg + 0.05, 0.02, f, 0.035);
    const nb = 3, bw = (w - 0.1) / nb;
    for (let i = 0; i < nb; i++) cushion(g, bw - 0.02, h - leg - 0.2, 0.13, x0 + 0.05 + (i + 0.5) * bw, leg + 0.17, z0 + 0.11, f, 0.045);
  } else {
    // base decks
    cushion(g, w, baseH, d, 0, leg, 0, f, isVim ? 0.04 : 0.02);
    cushion(g, cw, baseH, cl - d + 0.02, x0 + cw / 2, leg, z0 + d + (cl - d) / 2 - 0.01, f, isVim ? 0.04 : 0.02);
    // backrest
    cushion(g, w, (isSod ? 0.55 : h - leg - (isEsk ? 0.12 : 0.06)), bk, 0, leg, z0 + bk / 2, f, 0.04);
    // arms
    const armH = isKiv ? 0.50 : isVim || isVej ? 0.58 : isEsk ? 0.56 : 0.42;
    cushion(g, arm, armH, d, w / 2 - arm / 2, leg, 0, f, isVim ? 0.065 : 0.04);
    if (!isSod) cushion(g, arm, armH, isVej ? Math.min(cl * 0.7, d + 0.04) : d, x0 + arm / 2, leg, 0, f, isVim ? 0.065 : 0.04);
    // seat cushions
    const sh = isSod ? 0.14 : isVim ? 0.19 : 0.18;
    const chW = isSod ? cw - 0.02 : cw - arm;
    cushion(g, chW, sh, cl - bk - 0.02, x0 + (isSod ? 0.01 : arm) + chW / 2, sy, z0 + bk + (cl - bk) / 2, f, isVim ? 0.065 : 0.05);
    const mStart = x0 + cw, mW = w / 2 - arm - mStart, n = Math.max(2, Math.round(mW / 0.85));
    for (let i = 0; i < n; i++) {
      const sx = mStart + (i + 0.5) * mW / n;
      cushion(g, mW / n - 0.012, sh, d - bk - 0.02, sx, sy, z0 + bk + (d - bk) / 2, f, isVim ? 0.065 : 0.05);
    }
    // back cushions
    const bSpan = w - (isSod ? arm + 0.06 : 2 * arm), bn = Math.max(3, Math.round(bSpan / 0.78)), bw = bSpan / bn;
    for (let i = 0; i < bn; i++) {
      const bx0 = x0 + (isSod ? 0.04 : arm) + (i + 0.5) * bw;
      if (isSod) {
        pillow(g, bw - 0.04, 0.50, 0.20, bx0, sy + sh - 0.04, z0 + bk + 0.15, f, -0.22);
        pillow(g, 0.44, 0.40, 0.14, bx0 + 0.05, sy + sh - 0.03, z0 + bk + 0.28, fab(p.c3 || tone(p.c1, -0.08), 'linen'), -0.28);
      } else if (isEsk) {
        // tall split lumbar + upper headrest bolster
        const bh = h - sy - sh + 0.06;
        cushion(g, bw - 0.02, bh * 0.55, 0.20, bx0, sy + sh - 0.03, z0 + bk + 0.11, f, 0.07);
        cushion(g, bw - 0.025, bh * 0.48, 0.18, bx0, sy + sh + bh * 0.50, z0 + bk + 0.09, f, 0.075);
      } else {
        cushion(g, bw - 0.018, h - sy - sh + 0.04, 0.18, bx0, sy + sh - 0.04, z0 + bk + 0.10, f, isVim ? 0.075 : 0.06);
      }
    }
    // legs
    const legR = isSod ? 0.011 : isVej ? 0.020 : 0.024;
    for (const [lx, lz] of [[x0 + 0.08, z0 + 0.08], [w / 2 - 0.08, z0 + 0.08], [w / 2 - 0.08, d / 2 - 0.08], [x0 + cw, d / 2 - 0.08], [x0 + 0.08, z0 + cl - 0.08], [x0 + cw - 0.08, z0 + cl - 0.08]]) {
      cy(g, legR, legR * 0.85, leg, lx, 0, lz, isSod ? CHROME : l, 12);
    }
  }
  if (p.side === 'R') g.scale.x = -1;
  return g;
}

// ---- Classic slipcovered rolled-arm sofa (IKEA EKTORP 218 x 88 x 88 cm) ----
function sofaEktorp(p) {
  const g = G(), f = fab(p.c1, 'linen'), fs = fab(tone(p.c1, -0.05), 'linen');
  const { w, d, h } = p, arm = 0.20, bk = 0.20, sy = 0.28, sh = 0.17;
  // tailored pleated floor-length skirt + base
  bx(g, w, sy, d, 0, 0.012, 0, fs, { r: 0.014 });
  bx(g, w + 0.012, 0.17, d + 0.012, 0, 0.01, 0, f, { r: 0.01 });
  // backrest shell
  cushion(g, w - 0.06, h - 0.14, bk, 0, 0.14, -d / 2 + bk / 2, f, 0.06);
  // signature rolled arms (rounded body + cylindrical roll cap)
  for (const s of [-1, 1]) {
    const ax = s * (w / 2 - arm / 2);
    cushion(g, arm, 0.48, d - 0.04, ax, 0.14, 0.01, f, 0.06);
    const roll = cy(g, arm * 0.52, arm * 0.52, d - 0.06, 0, 0, 0, f, 20);
    roll.rotation.x = Math.PI / 2;
    roll.position.set(ax, 0.59, 0.01);
  }
  // 3 deep plump seat cushions + 3 loose back cushions
  const inner = w - 2 * arm, n = 3, cw = inner / n;
  for (let i = 0; i < n; i++) {
    const cx = -inner / 2 + (i + 0.5) * cw;
    cushion(g, cw - 0.012, sh, d - bk + 0.03, cx, sy, bk / 2 + 0.01, f, 0.07);
    const bc = new THREE.Group(); bc.position.set(cx, sy + sh - 0.02, -d / 2 + bk + 0.08); bc.rotation.x = -0.14; g.add(bc);
    cushion(bc, cw - 0.016, h - sy - sh + 0.04, 0.18, 0, 0, 0, f, 0.075);
  }
  if (p.c3) {
    const pm = fab(p.c3, 'linen');
    for (const s of [-1, 1]) pillow(g, 0.44, 0.40, 0.15, s * (w / 2 - arm - 0.24), sy + sh - 0.01, -d / 2 + bk + 0.24, pm, -0.25, s * 0.12);
  }
  return g;
}

// ---- Styled bookcase / wide bookcase (IKEA BILLY 160, HEMNES, JYSK HORSENS) ----
function bookcaseStyled(p, style) {
  const g = G(), m = woodOr(p.c1 || '#F2F1ED', 0.48), { w, d, h } = p;
  const isCrown = style === 'hemnes';
  const th = 0.02, plinth = isCrown ? 0.10 : 0.08, topH = isCrown ? 0.05 : 0.022;
  const R = rng(strHash((p.id || 'bk') + style));
  // carcass
  for (const s of [-1, 1]) bx(g, th, h - topH, d, s * (w / 2 - th / 2), 0, 0, m, { r: 0.002, vgrain: true });
  bx(g, w, plinth, d - 0.02, 0, 0, -0.01, m, { r: 0.002 });
  bx(g, w, h - topH, 0.008, 0, 0, -d / 2 + 0.004, m);
  if (isCrown) {
    slab(g, w + 0.05, d + 0.035, 0.032, 0, h - 0.032, 0.008, m, 0.006, 0.004);
    bx(g, w + 0.016, 0.026, d + 0.012, 0, h - 0.054, 0.004, m, { r: 0.003 });
  } else {
    bx(g, w, topH, d, 0, h - topH, 0, m, { r: 0.002 });
  }
  const bays = w > 1.1 ? 2 : 1;
  if (bays === 2) bx(g, th, h - topH - plinth, d - 0.01, 0, plinth, 0, m, { vgrain: true });
  const shelves = Math.max(4, Math.round((h - plinth - topH) / 0.34));
  const bayW = (w - (bays + 1) * th) / bays;
  for (let i = 0; i < shelves; i++) {
    const y = plinth + i * (h - plinth - topH) / shelves;
    bx(g, w - 2 * th, 0.018, d - 0.016, 0, y, 0.002, m, { r: 0.002 });
    if (i === 0) continue;
    for (let b = 0; b < bays; b++) {
      const x0 = -w / 2 + th + b * (bayW + th), x1 = x0 + bayW;
      const mode = (i + b) % 3;
      if (mode === 0) {
        let x = x0 + 0.025;
        while (x < x1 - 0.14) {
          const bw = 0.018 + R() * 0.03, bh = 0.18 + R() * 0.09, bd = d * (0.58 + R() * 0.22);
          bx(g, bw, bh, bd, x + bw / 2, y + 0.018, -d / 2 + bd / 2 + 0.016, mat(BOOKC[Math.floor(R() * BOOKC.length)], 0.72), { r: 0.002 });
          x += bw + 0.003; if (R() < 0.14) x += 0.08;
        }
      } else if (mode === 1) {
        bookStack(g, x0 + bayW * 0.3, y + 0.018, 0.0, 3, R);
        vase(g, x0 + bayW * 0.74, y + 0.018, 0.0, 0.85, mat('#D9D2C4', 0.4), (i + b) % 3);
      } else {
        booksUpright(g, x0 + 0.03, y + 0.018, -0.01, Math.min(9, Math.max(4, Math.floor(bayW / 0.045))), R);
        bowl(g, x1 - 0.12, y + 0.018, 0.01, 0.075, mat('#5C5349', 0.45));
      }
    }
  }
  return g;
}

// ---- Glass-door bookcase / vitrine (IKEA BILLY/OXBERG, IKEA HAVSTA, JYSK MARKSKEL) ----
function vitrineCabinet(p, style) {
  const g = G(), m = woodOr(p.c1 || '#F2F1ED', 0.46), topM = woodOr(p.c2 || p.c1 || '#F2F1ED', 0.48);
  const { w, d, h } = p, isMark = style === 'markskel', isHav = style === 'havsta', isBilly = style === 'billy';
  const lowH = isMark ? 0.62 : isHav ? 0.74 : 0.82, topH = isBilly ? 0.022 : 0.045;
  const upH = h - lowH - topH, th = 0.022, zF = d / 2 - 0.012;
  // main box & back
  for (const s of [-1, 1]) bx(g, th, h - topH, d - 0.01, s * (w / 2 - th / 2), 0, -0.005, m, { r: 0.002, vgrain: true });
  bx(g, w, h - topH, 0.008, 0, 0, -d / 2 + 0.004, m);
  bx(g, w - 2 * th, 0.024, d - 0.02, 0, lowH - 0.024, -0.006, isMark ? topM : m);
  if (isBilly) {
    bx(g, w, topH, d, 0, h - topH, 0, m, { r: 0.002 });
  } else {
    slab(g, w + 0.05, d + 0.035, 0.03, 0, h - 0.03, 0.008, topM, 0.006, 0.004);
    bx(g, w + 0.018, 0.02, d + 0.012, 0, h - 0.048, 0.004, m, { r: 0.002 });
  }
  // lower solid base (drawers for MARKSKEL, framed doors for BILLY/OXBERG & HAVSTA)
  bx(g, w, 0.08, d - 0.03, 0, 0, -0.012, m);
  if (isMark) {
    cabinetFronts(g, w - 0.03, lowH - 0.11, d, 0.09, p.c1 || '#F2F1ED', 1, 2, { kind: 'drawer', knob: 'knob', z: zF });
  } else {
    cabinetFronts(g, w - 0.02, lowH - 0.10, d, 0.085, p.c1 || '#F2F1ED', 2, 0, { kind: isHav ? 'panel1' : 'frame3', knob: 'knob', z: zF });
  }
  // upper glass-door display section (shelves + plates, glasses, books + warm LED glow)
  const upG = G(); upG.position.set(0, lowH, 0); g.add(upG);
  const sub = { id: p.id, w: w - 2 * th, h: upH, d: d - 0.02, c1: p.c1 || '#F2F1ED', knob: 'knob' };
  glassDoors(upG, sub, 2, zF);
  return g;
}

// ---- Industrial black steel & wood shelf (IKEA FJÄLLBO shelf, JYSK TRAPPEDAL) ----
function shelfIndustrial(p, style) {
  const g = G(), fm = mat(p.c2 || '#202224', 0.45, 0.55), wm = woodOr(p.c1 || 'wood_oak', 0.55);
  const { w, d, h } = p, isFj = style === 'fjallbo', R = rng(strHash((p.id || 'sh') + style));
  const post = 0.022;
  // 4 steel uprights
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, post, h, post, sx * (w / 2 - post / 2), 0, sz * (d / 2 - post / 2), fm, { r: 0.002 });
  // shelves
  const n = isFj ? 4 : 5, startY = isFj ? 0.08 : 0.14;
  for (let i = 0; i < n; i++) {
    const y = i === n - 1 ? h - 0.022 : startY + i * ((h - startY - 0.022) / (n - 1));
    slab(g, w - 0.01, d - 0.01, 0.022, 0, y, 0, i === n - 1 || !isFj ? wm : fm, 0.004, 0.003);
    if (i < n - 1 && (!isFj || i >= 1)) {
      if (i % 2 === 1) {
        booksUpright(g, -w / 2 + 0.06, y + 0.022, -0.01, Math.min(8, Math.floor(w / 0.09)), R);
        vase(g, w / 2 - 0.14, y + 0.022, 0.0, 0.85, mat('#D8D0C2', 0.45), i % 3);
      } else {
        bookStack(g, -w * 0.22, y + 0.022, 0, 3, R);
        bowl(g, w * 0.22, y + 0.022, 0.01, 0.085, mat('#4D554B', 0.5));
      }
    }
  }
  if (isFj) { // lower perforated metal mesh doors on bottom bay
    const doorH = (h - startY - 0.022) / (n - 1) - 0.026;
    const meshM = mat('#2a2d30', 0.5, 0.6);
    for (const sx of [-1, 1]) {
      const dx = sx * (w / 4 - 0.01), dw = w / 2 - 0.036;
      bx(g, dw, doorH, 0.014, dx, startY + 0.024, d / 2 - 0.012, fm, { r: 0.002 });
      bx(g, dw - 0.036, doorH - 0.036, 0.016, dx, startY + 0.042, d / 2 - 0.012, meshM);
      handle(g, 'knob', dx - sx * (dw / 2 - 0.045), startY + doorH * 0.58, d / 2, dw, false, fm);
    }
  } else { // slim side diagonal brace bars on TRAPPEDAL
    for (const s of [-1, 1]) bx(g, 0.012, h - 0.2, 0.012, s * (w / 2 - 0.011), 0.12, -d / 2 + 0.011, fm);
  }
  return g;
}

// ---- Bespoke Nordic TV benches (STOCKHOLM, FJÄLLBO, HEMNES, BESTÅ wall, MARKSKEL) ----
function tvBenchStyled(p, style) {
  const g = G(), { w, d, h } = p;
  if (style === 'stockholm') {
    const m = woodOr(p.c1 || 'wood_walnut', 0.42), leg = 0.18, bh = h - leg;
    slab(g, w, d, 0.024, 0, h - 0.024, 0, m, 0.02, 0.004);
    slab(g, w, d, 0.024, 0, leg, 0, m, 0.02, 0.004);
    bx(g, w - 0.02, bh - 0.04, d - 0.03, 0, leg + 0.02, -0.01, m, { r: 0.004, vgrain: true });
    // center slatted sliding panel + solid side doors
    const n = 18, sw = (w * 0.44) / n;
    for (let i = 0; i < n; i++) bx(g, sw * 0.65, bh - 0.05, 0.016, -w * 0.22 + (i + 0.5) * sw, leg + 0.025, d / 2 - 0.01, m, { r: 0.002, vgrain: true });
    for (const s of [-1, 1]) front(g, w * 0.26, bh - 0.05, 0.018, s * (w * 0.36), leg + 0.025, d / 2 - 0.01, p.c1 || 'wood_walnut', 'flat');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const lg = cy(g, 0.02, 0.013, leg + 0.01, sx * (w / 2 - 0.10), 0, sz * (d / 2 - 0.07), m, 14);
      lg.rotation.z = -sx * 0.08; lg.rotation.x = sz * 0.05;
    }
  } else if (style === 'fjallbo') {
    const wm = woodOr(p.c1 || 'wood_oak', 0.55), fm = mat(p.c2 || '#202224', 0.45, 0.55), leg = 0.12;
    slab(g, w, d, 0.026, 0, h - 0.026, 0, wm, 0.004, 0.003);
    bx(g, w - 0.01, 0.018, d - 0.01, 0, leg, 0, fm);
    bx(g, w - 0.02, 0.014, d - 0.02, 0, h - 0.17, 0, fm);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, 0.022, h - 0.024, 0.022, sx * (w / 2 - 0.012), 0, sz * (d / 2 - 0.012), fm);
    const dw = (w - 0.06) / 3, dh = h - leg - 0.19;
    for (let i = 0; i < 3; i++) {
      const dx = -w / 2 + 0.03 + (i + 0.5) * dw;
      bx(g, dw - 0.012, dh, 0.014, dx, leg + 0.018, d / 2 - 0.012, fm);
      bx(g, dw - 0.044, dh - 0.036, 0.016, dx, leg + 0.036, d / 2 - 0.012, mat('#2d3034', 0.55, 0.6));
      handle(g, 'knob', dx, leg + dh * 0.72, d / 2, dw, false, fm);
    }
  } else if (style === 'hemnes') {
    const m = woodOr(p.c1 || '#F2F1ED', 0.46), topM = woodOr(p.c2 || 'wood_oak', 0.48), leg = 0.09, openH = 0.16;
    slab(g, w + 0.03, d + 0.02, 0.028, 0, h - 0.028, 0, topM, 0.006, 0.004);
    bx(g, w, h - leg - 0.028, d - 0.02, 0, leg, -0.01, m, { r: 0.003 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, 0.045, leg, 0.045, sx * (w / 2 - 0.03), 0, sz * (d / 2 - 0.035), m, { r: 0.003 });
    // dark recessed open media cubbies under top + 3 classic drawers
    const cw = (w - 0.06) / 3, drH = h - leg - openH - 0.05;
    for (let i = 0; i < 3; i++) {
      const cx = -w / 2 + 0.03 + (i + 0.5) * cw;
      bx(g, cw - 0.02, openH - 0.02, 0.02, cx, h - 0.028 - openH + 0.01, d / 2 - 0.018, mat('#26282a', 0.8));
      front(g, cw - 0.012, drH, 0.018, cx, leg + 0.015, d / 2 - 0.008, p.c1 || '#F2F1ED', 'drawer');
      handle(g, 'knob', cx, leg + 0.015 + drH * 0.55, d / 2 + 0.002, cw, true, BLACKM);
    }
  } else if (style === 'wall') {
    const m = woodOr(p.c1 || '#F1EFEA', 0.44);
    bx(g, w, h, d - 0.02, 0, 0, -0.01, m, { r: 0.004 });
    cabinetFronts(g, w - 0.012, h - 0.012, d, 0.006, p.c1 || '#F1EFEA', 3, 0, { kind: 'flat', knob: 'none', z: d / 2 - 0.008 });
    if (LAMPS_ON.v) { // subtle floating LED strip under cabinet
      bx(g, w - 0.14, 0.005, 0.012, 0, -0.004, -d / 2 + 0.06, ledMat());
    }
  } else { // markskel: white Nordic carcass, natural oak top, 2 side cupboards + open middle shelf + drawer
    const m = woodOr(p.c1 || '#F3F2EE', 0.46), topM = woodOr(p.c2 || 'wood_oak', 0.48), leg = 0.08;
    slab(g, w + 0.03, d + 0.02, 0.028, 0, h - 0.028, 0, topM, 0.006, 0.004);
    bx(g, w, h - leg - 0.028, d - 0.02, 0, leg, -0.01, m, { r: 0.003 });
    bx(g, w - 0.02, leg, d - 0.04, 0, 0, -0.01, m);
    const sw = (w - 0.06) / 3, bh = h - leg - 0.05;
    for (const s of [-1, 1]) {
      const sx = s * (w / 2 - 0.03 - sw / 2);
      front(g, sw - 0.01, bh, 0.018, sx, leg + 0.012, d / 2 - 0.008, p.c1 || '#F3F2EE', 'panel1');
      handle(g, 'knob', sx - s * (sw / 2 - 0.055), leg + bh * 0.55, d / 2 + 0.002, sw, false, BLACKM);
    }
    bx(g, sw - 0.02, bh * 0.44, 0.02, 0, leg + bh * 0.52, d / 2 - 0.018, mat('#2a2c2f', 0.8));
    front(g, sw - 0.012, bh * 0.46, 0.018, 0, leg + 0.012, d / 2 - 0.008, p.c1 || '#F3F2EE', 'drawer');
    handle(g, 'knob', 0, leg + bh * 0.25, d / 2 + 0.002, sw, true, BLACKM);
  }
  return g;
}

// ---- IKEA STOCKHOLM walnut sideboard (160 x 40 x 81 cm) ----
function sideboardStockholm(p) {
  const g = G(), m = woodOr(p.c1 || 'wood_walnut', 0.42), { w, d, h } = p, leg = 0.20, bh = h - leg;
  slab(g, w, d, 0.024, 0, h - 0.024, 0, m, 0.016, 0.004);
  bx(g, w, bh - 0.024, d - 0.02, 0, leg, -0.01, m, { r: 0.004, vgrain: true });
  const sideW = w * 0.32, midW = w - 2 * sideW - 0.02;
  for (const s of [-1, 1]) front(g, sideW - 0.008, bh - 0.032, 0.018, s * (w / 2 - sideW / 2), leg + 0.008, d / 2 - 0.008, p.c1 || 'wood_walnut', 'flat');
  cabinetFronts(g, midW, bh - 0.032, d, leg + 0.008, p.c1 || 'wood_walnut', 1, 3, { kind: 'flat', knob: 'none', z: d / 2 - 0.008 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lg = cy(g, 0.022, 0.014, leg + 0.01, sx * (w / 2 - 0.11), 0, sz * (d / 2 - 0.07), m, 14);
    lg.rotation.z = -sx * 0.07; lg.rotation.x = sz * 0.05;
  }
  if (p.decor) { const R = rng(strHash(p.id || 'stsb')); bookStack(g, -w * 0.22, h, 0, 2, R); bowl(g, 0.05, h, 0.02, 0.11, mat('#E6DFD2', 0.4)); vase(g, w * 0.34, h, -0.04, 1.0, mat('#3E4A40', 0.38), 1); }
  return g;
}

// ---- Extendable rectangular dining table (IKEA EKEDALEN 120/180, NORDVIKEN 152/223) ----
function diningTableExt(p) {
  const extW = CAT[p.type]?.extW || p.w * 1.45;
  return table({ ...p, w: p.extended ? extW : p.w });
}

// ---- Nordic dining bench (JYSK SKAGEN, IKEA EKEDALEN) ----
function diningBench(p) {
  const g = G(), m = woodOr(p.c1 || 'wood_oak', 0.48), { w, d, h } = p;
  slab(g, w, d, 0.034, 0, h - 0.034, 0, m, 0.016, 0.005);
  bx(g, w - 0.18, 0.045, d - 0.12, 0, h - 0.078, 0, m, { r: 0.003 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lg = cy(g, 0.02, 0.014, h - 0.034, sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.06), m, 14);
    lg.rotation.z = -sx * 0.06; lg.rotation.x = sz * 0.06;
  }
  return g;
}

// ---- Quilted Nordic dining chair on tapered steel legs (JYSK BISTRUP) ----
function chairBistrup(p) {
  const g = G(), f = fab(p.c1 || '#5E6856', 'woven'), l = mat(p.c2 || '#202224', 0.4, 0.55);
  const { w, d, h } = p, sh = 0.46;
  cushion(g, w, 0.06, d - 0.06, 0, sh - 0.03, 0.02, f, 0.028);
  const bk = new THREE.Group(); bk.position.set(0, sh, -d / 2 + 0.07); bk.rotation.x = -0.13; g.add(bk);
  cushion(bk, w - 0.02, h - sh, 0.055, 0, 0, 0, f, 0.028);
  // signature subtle vertical stitch channels on backrest
  for (const sx of [-0.11, 0, 0.11]) bx(bk, 0.006, h - sh - 0.06, 0.008, sx, 0.03, 0.026, fab(tone(p.c1 || '#5E6856', -0.18), 'woven'));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lg = cy(g, 0.013, 0.009, sh - 0.01, sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.07), l, 12);
    lg.rotation.z = -sx * 0.08; lg.rotation.x = sz * 0.08;
  }
  return g;
}

// ---- Handwoven bamboo lantern pendant (IKEA SINNERLIG Ø50) ----
function pendantWoven(p) {
  const g = G(), r = p.w / 2, sh = 0.54, m = woodOr(p.c1 || 'wood_beech', 0.72), cm = mat(p.c2 || '#222222', 0.5);
  cy(g, 0.003, 0.003, Math.max(0.05, p.h - sh), 0, sh, 0, cm, 8);
  g.add(new THREE.Mesh(lathe([[0, p.h], [0.055, p.h], [0.055, p.h - 0.02], [0, p.h - 0.025]], 20), cm));
  // woven bamboo lantern ribs + warm glowing inner shade
  const body = new THREE.Mesh(lathe([[r * 0.32, sh], [r * 0.76, sh * 0.84], [r, sh * 0.52], [r * 0.92, sh * 0.2], [r * 0.52, 0.01]], 36), shadeMat(p.c1 === 'wood_beech' ? '#CFA674' : (p.c1 || '#CFA674'), true));
  g.add(body);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI * 2 / 12;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(sh * 0.50, 0.006, 6, 28, Math.PI * 0.85), m);
    rib.position.y = sh * 0.50; rib.rotation.y = a; rib.rotation.z = -Math.PI * 0.42; rib.scale.set(r / (sh * 0.50), 1, 1);
    g.add(rib);
  }
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), LAMPS_ON.v ? new THREE.MeshStandardMaterial({ color: '#fff6e0', emissive: '#ffcf86', emissiveIntensity: 2.2 }) : OPAL);
  bulb.position.y = sh * 0.45; g.add(bulb);
  return g;
}

// ---- Ribbed modular sofa (IKEA JÄTTEBO 240 x 95 x 71 cm) ----
function sofaJattebo(p) {
  const g = G(), f = fab(p.c1, 'woven'), { w, d, h } = p, arm = 0.24, bk = 0.24, seatH = 0.46;
  cushion(g, w, seatH - 0.03, d, 0, 0.03, 0, f, 0.045);
  cushion(g, w, h - 0.03, bk, 0, 0.03, -d / 2 + bk / 2, f, 0.05);
  for (const s of [-1, 1]) cushion(g, arm, h - 0.03, d, s * (w / 2 - arm / 2), 0.03, 0, f, 0.05);
  // subtle vertical corduroy-block module seams (3 modules)
  const modW = (w - 2 * arm) / 3;
  for (let i = 0; i < 3; i++) {
    const mx = -w / 2 + arm + (i + 0.5) * modW;
    cushion(g, modW - 0.015, 0.16, d - bk + 0.01, mx, seatH - 0.15, bk / 2, f, 0.05);
    cushion(g, modW - 0.02, h - seatH + 0.06, 0.14, mx, seatH - 0.06, -d / 2 + bk + 0.04, f, 0.05);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, 0.025, 0.025, 0.03, sx * (w / 2 - 0.12), 0, sz * (d / 2 - 0.12), BLACKM, 10);
  return g;
}

// ---- Wingback armchair (IKEA STRANDMON 82 x 96 x 101 cm) ----
function chairStrandmon(p) {
  const g = G(), f = fab(p.c1), fb = fab(tone(p.c1, -0.28)), l = woodOr(p.c2 || 'wood_espresso', 0.45);
  const { w, d, h } = p, leg = 0.19, arm = 0.12;
  cushion(g, w - 0.04, 0.16, d - 0.12, 0, leg, 0.03, f, 0.03);
  cushion(g, w - 2 * arm - 0.02, 0.14, d - 0.24, 0, leg + 0.15, 0.08, f, 0.055); // seat cushion
  for (const s of [-1, 1]) {
    cushion(g, arm, 0.34, d - 0.14, s * (w / 2 - arm / 2), leg + 0.08, 0.04, f, 0.055);
    // signature flared side wing ("ear")
    const wing = cushion(g, 0.09, 0.44, 0.30, s * (w / 2 - 0.06), h - 0.46, -d / 2 + 0.22, f, 0.04);
    wing.rotation.y = s * -0.18;
  }
  // tall reclined tufted backrest
  const bk = new THREE.Group(); bk.position.set(0, leg + 0.24, -d / 2 + 0.18); bk.rotation.x = -0.16; g.add(bk);
  cushion(bk, w - 0.14, h - leg - 0.24, 0.16, 0, 0, 0, f, 0.06);
  tuft(g, fb, -w / 2 + 0.2, w / 2 - 0.2, 0.16, h - leg - 0.38, 0.082, 2, 3, bk);
  woodLegs(g, w - 0.08, d - 0.16, leg, l, 0.06);
  return g;
}

// ---- Ribbed swivel lounge chair (IKEA DYVLINGE 63 x 76 x 68 cm) ----
function chairDyvlinge(p) {
  const g = G(), f = fab(p.c1, 'velvet'), { w, d, h } = p;
  // 5-star chrome swivel spider base
  cy(g, 0.025, 0.025, 0.14, 0, 0.04, 0, CHROME, 16);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    const arm = bx(g, 0.31, 0.018, 0.026, Math.cos(a) * 0.155, 0.035, Math.sin(a) * 0.155, CHROME, { r: 0.005 });
    arm.rotation.y = -a;
    cy(g, 0.02, 0.02, 0.035, Math.cos(a) * 0.29, 0, Math.sin(a) * 0.29, BLACKM, 12);
  }
  // low reclined ribbed lounge shell
  const seat = new THREE.Group(); seat.position.set(0, 0.18, 0.04); seat.rotation.x = -0.16; g.add(seat);
  const segs = 4, sd = (d - 0.14) / segs;
  for (let i = 0; i < segs; i++) cushion(seat, w, 0.17, sd - 0.01, 0, 0, -d / 2 + 0.18 + (i + 0.5) * sd, f, 0.065);
  const back = new THREE.Group(); back.position.set(0, 0.24, -d / 2 + 0.22); back.rotation.x = -0.34; g.add(back);
  for (let i = 0; i < 4; i++) cushion(back, w, 0.125, 0.17, 0, i * 0.118, 0, f, 0.055);
  return g;
}

// ---- Plush teddy/bouclé lounge chair (JYSK HUNDESTED 91 x 88 x 98 cm) ----
function chairHundested(p) {
  const g = G(), f = fab(p.c1, 'woven'), l = woodOr(p.c2 || 'wood_oak', 0.5), { w, d, h } = p, leg = 0.22;
  cushion(g, w - 0.06, 0.22, d - 0.08, 0, leg, 0.02, f, 0.08);
  for (const s of [-1, 1]) cushion(g, 0.18, 0.32, d - 0.14, s * (w / 2 - 0.11), leg + 0.14, 0.03, f, 0.08);
  const bk = new THREE.Group(); bk.position.set(0, leg + 0.2, -d / 2 + 0.2); bk.rotation.x = -0.15; g.add(bk);
  cushion(bk, w - 0.14, h - leg - 0.22, 0.20, 0, 0, 0, f, 0.09);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lg = cy(g, 0.022, 0.014, leg + 0.02, sx * (w / 2 - 0.14), 0, sz * (d / 2 - 0.14), l, 14);
    lg.rotation.z = -sx * 0.08; lg.rotation.x = sz * 0.08;
  }
  return g;
}

// ---- JYSK LYNGVIG fluted tambour sideboard / TV bench ----
function lyngvigUnit(p) {
  const g = G(), m = woodOr(p.c1 || 'wood_oak', 0.5), { w, d, h } = p, leg = h > 0.65 ? 0.20 : 0.16, bh = h - leg;
  // rounded outer carcass
  slab(g, w, d, 0.024, 0, h - 0.024, 0, m, 0.08, 0.004);
  slab(g, w, d, 0.024, 0, leg, 0, m, 0.08, 0.004);
  bx(g, w - 0.06, bh - 0.04, d - 0.04, 0, leg + 0.02, -0.01, m, { r: 0.02, vgrain: true });
  // signature vertical tambour slatted front
  const n = Math.max(24, Math.round(w / 0.022)), sw = (w - 0.08) / n;
  for (let i = 0; i < n; i++) {
    const sx = -(w - 0.08) / 2 + (i + 0.5) * sw;
    bx(g, sw * 0.72, bh - 0.048, 0.014, sx, leg + 0.024, d / 2 - 0.012, m, { r: 0.003, vgrain: true });
  }
  // 4 splayed oak legs
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lg = cy(g, 0.02, 0.013, leg + 0.01, sx * (w / 2 - 0.12), 0, sz * (d / 2 - 0.08), m, 14);
    lg.rotation.z = -sx * 0.07; lg.rotation.x = sz * 0.05;
  }
  return g;
}

// ---- IKEA STOCKHOLM oval walnut surfboard coffee table (180 x 59 x 40 cm) ----
function stockholmCoffee(p) {
  const g = G(), m = woodOr(p.c1 || 'wood_walnut', 0.42), { w, d, h } = p;
  const oval = (ww, dd) => {
    const s = new THREE.Shape();
    s.absellipse(0, 0, ww / 2, dd / 2, 0, Math.PI * 2, false, 0);
    return s;
  };
  const topGeo = new THREE.ExtrudeGeometry(oval(w, d), { depth: 0.026, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 3, curveSegments: 48 });
  topGeo.rotateX(-Math.PI / 2); worldUV(topGeo);
  const top = new THREE.Mesh(topGeo, m); top.position.y = h - 0.031; g.add(top);
  // lower slatted magazine shelf
  for (let i = 0; i < 6; i++) {
    const z = -d * 0.25 + i * (d * 0.5 / 5);
    bx(g, w * 0.68, 0.014, 0.022, 0, 0.14, z, m, { r: 0.003 });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lg = cy(g, 0.02, 0.013, h - 0.028, sx * (w * 0.34), 0, sz * (d * 0.28), m, 14);
    lg.rotation.z = -sx * 0.07; lg.rotation.x = sz * 0.06;
  }
  return g;
}

// ---- IKEA KALLAX 4x2 cube shelving unit (77 x 39 x 147 cm, vertical or horizontal) ----
function kallaxShelf(p) {
  const g = G(), m = woodOr(p.c1 || '#F2F1ED', 0.45), horiz = p.orient === 'H';
  const W = horiz ? p.h : p.w, H = horiz ? p.w : p.h, D = p.d, th = 0.036, div = 0.018;
  const cols = horiz ? 4 : 2, rows = horiz ? 2 : 4;
  bx(g, W, th, D, 0, 0, 0, m, { r: 0.003 });
  bx(g, W, th, D, 0, H - th, 0, m, { r: 0.003 });
  for (const s of [-1, 1]) bx(g, th, H - 2 * th, D, s * (W / 2 - th / 2), th, 0, m, { r: 0.003 });
  const iw = W - 2 * th, ih = H - 2 * th;
  for (let c = 1; c < cols; c++) bx(g, div, ih, D - 0.004, -iw / 2 + c * iw / cols, th, 0, m);
  for (let r = 1; r < rows; r++) bx(g, iw, div, D - 0.004, 0, th + r * ih / rows - div / 2, 0, m);
  if (p.boxes) { // subtle woven baskets in bottom cubes
    const bm = fab('#C6B79E', 'woven');
    for (let c = 0; c < cols; c++) {
      const cw = iw / cols - div - 0.02, ch = ih / rows - div - 0.02;
      bx(g, cw, ch, D - 0.04, -iw / 2 + (c + 0.5) * iw / cols, th + 0.005, 0, bm, { r: 0.01 });
    }
  }
  return g;
}

// ---- Moulded Nordic shell dining chair (JYSK JONSTRUP / IKEA ODGER) ----
function chairShell(p) {
  const g = G(), s = fab(p.c1, 'woven'), l = woodOr(p.c2 || 'wood_oak', 0.45), { w, d, h } = p, sh = 0.45;
  cushion(g, w, 0.055, d - 0.06, 0, sh - 0.03, 0.02, s, 0.025);
  const bk = new THREE.Group(); bk.position.set(0, sh, -d / 2 + 0.08); bk.rotation.x = -0.14; g.add(bk);
  cushion(bk, w - 0.02, h - sh, 0.055, 0, 0, 0, s, 0.028);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lg = cy(g, 0.016, 0.011, sh - 0.01, sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.07), l, 12);
    lg.rotation.z = -sx * 0.09; lg.rotation.x = sz * 0.09;
  }
  return g;
}

// ---- IKEA HEMNES slim 4-compartment shoe cabinet (107 x 22 x 101 cm) ----
function shoeCabinet(p) {
  const g = G(), m = woodOr(p.c1 || '#F3F2EE', 0.45), { w, d, h } = p;
  slab(g, w + 0.03, d + 0.02, 0.028, 0, h - 0.028, 0, m, 0.006, 0.004);
  bx(g, w, h - 0.14, d - 0.02, 0, 0.11, -0.01, m, { r: 0.003 });
  for (const s of [-1, 1]) bx(g, 0.04, 0.12, d - 0.03, s * (w / 2 - 0.03), 0, -0.01, m, { r: 0.003 });
  const cw = (w - 0.05) / 2, ch = (h - 0.18) / 2;
  for (let c = 0; c < 2; c++) for (let r = 0; r < 2; r++) {
    const x = -w / 2 + 0.025 + (c + 0.5) * cw, y = 0.13 + r * ch;
    front(g, cw - 0.014, ch - 0.014, 0.018, x, y, d / 2 - 0.008, p.c1 || '#F3F2EE', 'drawer');
    handle(g, 'knob', x, y + ch * 0.62, d / 2 + 0.002, cw, true, BLACKM);
  }
  return g;
}

// ---- IKEA NÄMMARÖ slatted acacia balcony armchair (56 x 62 x 78 cm) ----
function outdoorArmchair(p) {
  const g = G(), m = woodOr(p.c2 || 'wood_honey', 0.65), f = fab(p.c1 || '#E6E0D3', 'linen'), { w, d, h } = p, sh = 0.41;
  for (const s of [-1, 1]) {
    bx(g, 0.035, sh + 0.22, 0.035, s * (w / 2 - 0.02), 0, d / 2 - 0.04, m, { r: 0.004 });
    bx(g, 0.035, h, 0.035, s * (w / 2 - 0.02), 0, -d / 2 + 0.04, m, { r: 0.004 });
    bx(g, 0.04, 0.025, d - 0.04, s * (w / 2 - 0.02), sh + 0.21, 0, m, { r: 0.005 });
  }
  for (let i = 0; i < 6; i++) bx(g, w - 0.06, 0.018, 0.055, 0, sh - 0.02, -d / 2 + 0.1 + i * 0.082, m, { r: 0.003 });
  for (let i = 0; i < 4; i++) bx(g, w - 0.06, 0.055, 0.018, 0, sh + 0.06 + i * 0.078, -d / 2 + 0.04, m, { r: 0.003 });
  cushion(g, w - 0.08, 0.06, d - 0.14, 0, sh, 0.02, f, 0.025);
  cushion(g, w - 0.10, 0.34, 0.06, 0, sh + 0.05, -d / 2 + 0.09, f, 0.025);
  return g;
}

// ---- JYSK MARSTRAND round / extendable dining table (Ø110 or 110 x 200 cm) ----
function marstrandTable(p) {
  const g = G(), m = woodOr(p.c1 || '#F2F1ED', 0.45), { h } = p, ext = !!p.extended;
  if (!ext) return table({ ...p, w: p.w, d: p.w }, true);
  slab(g, 2.0, p.w, 0.03, 0, h - 0.03, 0, m, p.w / 2 - 0.02, 0.006);
  for (const sx of [-0.46, 0.46]) cy(g, 0.06, 0.09, h - 0.04, sx, 0, 0, m, 24);
  bx(g, 1.0, 0.04, 0.12, 0, 0.15, 0, m, { r: 0.006 });
  return g;
}

// =========================================================================
// JYSK NORWAY CATALOG (24 verified products)
// =========================================================================
def('jysk_allese', {
  name: 'JYSK ALLESE chaise sofa', brand: 'JYSK', cat: 'Living', sub: 'Sofas', tags: ['chaise', 'fluted'],
  url: 'https://jysk.no/stue/sofaer/sjeselongsofa-allese-venstrevendt-beige-stoff',
  w: 2.46, d: 0.88, h: 0.68, cl: 1.31, side: 'L', chaise: true, chaiseW: 0.90,
  c1: '#D6CCB9', c2: '#1d1e21', c3: '#C4B7A2',
  colors: [['c1', C.fab], ['c3', C.pil], ['c2', C.legs]],
  params: [SIDE, { k: 'cl', label: 'Chaise depth', type: 'len', min: 1.15, max: 1.65 }],
  wallSnap: true, build: sofaAllese,
});
def('jysk_egedal', {
  name: 'JYSK EGEDAL retro 2.5-seat', brand: 'JYSK', cat: 'Living', sub: 'Sofas', tags: ['nordic'],
  url: 'https://jysk.no/stue/sofaer/sofa-egedal-25-seter-lys-gra',
  w: 1.70, d: 0.81, h: 0.82, c1: '#BEB9B0', c2: 'wood_oak', c3: '#D9CFC0',
  colors: [['c1', C.fab], ['c2', C.legs, 'm'], ['c3', C.pil]],
  wallSnap: true, build: sofaRetro,
});
def('jysk_gedved', {
  name: 'JYSK GEDVED shelter 3-seat', brand: 'JYSK', cat: 'Living', sub: 'Sofas', tags: ['nordic'],
  url: 'https://jysk.no/stue/sofaer/sofa-gedved-3-seter-gra',
  w: 2.10, d: 0.84, h: 0.85, c1: '#8D8F91', c2: 'wood_oak', c3: '#DDD5C8',
  colors: [['c1', C.fab], ['c2', C.legs, 'm'], ['c3', C.pil]],
  wallSnap: true, build: sofaShelter,
});
def('jysk_vejlby', {
  name: 'JYSK VEJLBY chaise sofa bed', brand: 'JYSK', cat: 'Living', sub: 'Sofas', tags: ['chaise'],
  url: 'https://jysk.no/stue/sovesofaer/sovesofa-sjeselong-vejlby-lys-sandfarget',
  w: 2.43, d: 0.86, h: 0.89, cl: 1.56, side: 'L', chaise: true, chaiseW: 0.84,
  c1: '#D5CBB9', c2: 'wood_oak',
  colors: [['c1', C.fab], ['c2', C.legs, 'm']],
  params: [SIDE, { k: 'cl', label: 'Chaise depth', type: 'len', min: 1.35, max: 1.70 }],
  wallSnap: true, build: p => sofaChaise(p, 'vejlby'),
});
def('jysk_gistrup', {
  name: 'JYSK GISTRUP tub loveseat', brand: 'JYSK', cat: 'Living', sub: 'Sofas', rooms: ['Living', 'Bedroom'], tags: ['curved'],
  url: 'https://jysk.no/stue/sofaer/sofa-gistrup-2-seter-gra',
  w: 1.37, d: 0.76, h: 0.78, c1: '#A7A39B', c2: 'wood_oak',
  colors: [['c1', C.fab], ['c2', C.legs, 'm']],
  wallSnap: true, build: sofaTub,
});
def('jysk_hundested', {
  name: 'JYSK HUNDESTED bouclé chair', brand: 'JYSK', cat: 'Living', sub: 'Armchairs', tags: ['boucle', 'nordic'],
  url: 'https://jysk.no/stue/lenestoler/lenestol-hundested-off-white-teddystoff-eik',
  w: 0.91, d: 0.88, h: 0.98, c1: '#EAE4D8', c2: 'wood_oak',
  colors: [['c1', C.fab], ['c2', C.legs, 'm']],
  build: chairHundested,
});
def('jysk_lyngvig_tv', {
  name: 'JYSK LYNGVIG tambour TV 120', brand: 'JYSK', cat: 'Living', sub: 'TV & media', tags: ['fluted', 'nordic'],
  url: 'https://jysk.no/stue/tv-benker/tv-benk-lyngvig-120-2-sjalusidorer-natur-eik',
  w: 1.20, d: 0.40, h: 0.50, c1: 'wood_oak',
  colors: [['c1', C.main, 'm']], wallSnap: true, build: lyngvigUnit,
});
def('jysk_markskel_tv', {
  name: 'JYSK MARKSKEL TV bench 160', brand: 'JYSK', cat: 'Living', sub: 'TV & media', tags: ['nordic'],
  url: 'https://jysk.no/stue/tv-benker/tv-benk-markskel-2-dorer-1-skuff-hvit-eik',
  w: 1.60, d: 0.43, h: 0.53, c1: '#F3F2EE', c2: 'wood_oak',
  colors: [['c1', C.body, 'm'], ['c2', C.top, 'm']], wallSnap: true,
  build: p => tvBenchStyled(p, 'markskel'),
});
def('jysk_trappedal', {
  name: 'JYSK TRAPPEDAL ladder shelf', brand: 'JYSK', cat: 'Living', sub: 'Bookshelves', rooms: ['Living', 'Bedroom'], tags: ['industrial'],
  url: 'https://jysk.no/oppbevaring/bokhyller-og-romdelere/bokhylle-trappedal-5-hyller-eik-svart',
  w: 0.70, d: 0.36, h: 1.78, c1: 'wood_oak', c2: '#202224',
  colors: [['c1', 'Shelves', 'm'], ['c2', C.frame]], wallSnap: true,
  build: shelfLadder,
});
def('jysk_horsens', {
  name: 'JYSK HORSENS framed bookcase', brand: 'JYSK', cat: 'Living', sub: 'Bookshelves', rooms: ['Living', 'Bedroom'], tags: ['nordic'],
  url: 'https://jysk.no/oppbevaring/bokhyller-og-romdelere/bokhylle-horsens-5-hyller-hvit',
  w: 0.70, d: 0.30, h: 1.97, c1: 'wood_oak',
  colors: [['c1', C.body, 'm']], wallSnap: true,
  build: bookcaseHorsens,
});
def('jysk_lyngvig_sb', {
  name: 'JYSK LYNGVIG tambour sideboard', brand: 'JYSK', cat: 'Dining', sub: 'Sideboards & vitrines', rooms: ['Dining', 'Living'], tags: ['fluted', 'nordic'],
  url: 'https://jysk.no/spisestue/skjenker-og-vitrineskap/skjenk-lyngvig-160-2-sjalusidorer-natur-eik',
  w: 1.60, d: 0.40, h: 0.80, c1: 'wood_oak',
  colors: [['c1', C.main, 'm']], wallSnap: true, build: lyngvigUnit,
});
def('jysk_markskel_vit', {
  name: 'JYSK MARKSKEL glass vitrine', brand: 'JYSK', cat: 'Dining', sub: 'Sideboards & vitrines', rooms: ['Dining', 'Living'], tags: ['glass', 'nordic'],
  url: 'https://jysk.no/spisestue/skjenker-og-vitrineskap/vitrineskap-markskel-2-dorer-hvit-eik',
  w: 0.90, d: 0.43, h: 1.98, c1: '#F3F2EE', c2: 'wood_oak',
  colors: [['c1', C.body, 'm'], ['c2', C.top, 'm']], wallSnap: true,
  build: p => vitrineCabinet(p, 'markskel'),
});
def('jysk_dokkedal', {
  name: 'JYSK DOKKEDAL coffee table', brand: 'JYSK', cat: 'Living', sub: 'Coffee & side tables', tags: ['industrial'],
  url: 'https://jysk.no/stue/sofabord-og-hjornebord/sofabord-dokkedal-75x115-betongfarget-svart',
  w: 1.15, d: 0.75, h: 0.45, c1: 'concrete', c2: '#1f2124',
  colors: [['c1', C.top, 'm'], ['c2', C.frame]],
  build: p => { const g = G(), fm = mat(p.c2, 0.4, 0.5); slab(g, p.w, p.d, 0.025, 0, p.h - 0.025, 0, woodOr(p.c1, 0.6), 0.008, 0.003); bx(g, p.w - 0.08, 0.015, p.d - 0.08, 0, 0.14, 0, fm); for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, 0.024, p.h - 0.02, 0.024, sx * (p.w / 2 - 0.03), 0, sz * (p.d / 2 - 0.03), fm); return g; },
});
def('jysk_taps', {
  name: 'JYSK TAPS tripod side table', brand: 'JYSK', cat: 'Living', sub: 'Coffee & side tables', tags: ['round', 'nordic'],
  url: 'https://jysk.no/stue/sofabord-og-hjornebord/hjornebord-taps-o55-hvit-bambus',
  w: 0.55, d: 0.55, h: 0.45, c1: '#F2F1ED', c2: 'wood_oak',
  colors: [['c1', C.top, 'm'], ['c2', C.legs, 'm']],
  build: p => { const g = G(), r = p.w / 2; cy(g, r, r, 0.022, 0, p.h - 0.022, 0, woodOr(p.c1, 0.45), 40); for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; const lg = cy(g, 0.016, 0.011, p.h - 0.01, Math.cos(a) * r * 0.62, 0, Math.sin(a) * r * 0.62, woodOr(p.c2, 0.5), 12); lg.rotation.z = -Math.cos(a) * 0.11; lg.rotation.x = Math.sin(a) * 0.11; } return g; },
});
def('jysk_marstrand', {
  name: 'JYSK MARSTRAND round Ø110', brand: 'JYSK', cat: 'Dining', sub: 'Dining tables', tags: ['round', 'extendable'],
  url: 'https://jysk.no/spisestue/spisebord/spisebord-marstrand-o110-hvit-2-ileggsplater',
  w: 1.10, d: 1.10, h: 0.75, extended: false, c1: '#F3F2EE', c2: '#F3F2EE',
  colors: [['c1', C.main, 'm']],
  params: [{ k: 'extended', label: 'Extended (200 cm w/ leaves)', type: 'bool' }],
  build: marstrandTable,
});
def('jysk_kalby', {
  name: 'JYSK KALBY A-leg oak table', brand: 'JYSK', cat: 'Dining', sub: 'Dining tables', tags: ['nordic'],
  url: 'https://jysk.no/spisestue/spisebord/spisebord-kalby-90x160-250-lys-eik',
  w: 1.60, d: 0.90, h: 0.75, c1: 'wood_oak',
  colors: [['c1', C.main, 'm']], build: tableAFrame,
});
def('jysk_aabenraa', {
  name: 'JYSK AABENRAA sled-leg table', brand: 'JYSK', cat: 'Dining', sub: 'Dining tables', tags: ['industrial'],
  url: 'https://jysk.no/spisestue/spisebord/spisebord-aabenraa-80x120-eik-svart',
  w: 1.20, d: 0.80, h: 0.75, c1: 'wood_oak', c2: '#1f2124',
  colors: [['c1', C.top, 'm'], ['c2', C.legs]], build: tableSled,
});
def('jysk_jonstrup', {
  name: 'JYSK JONSTRUP cognac chair', brand: 'JYSK', cat: 'Dining', sub: 'Chairs & benches', tags: ['nordic'],
  url: 'https://jysk.no/spisestue/spisestoler/spisestol-jonstrup-konjakk-eikefarget',
  w: 0.45, d: 0.53, h: 0.87, c1: '#A87148', c2: 'wood_oak',
  colors: [['c1', C.seat], ['c2', C.legs, 'm']], build: chairShell,
});
def('jysk_bistrup', {
  name: 'JYSK BISTRUP quilted chair', brand: 'JYSK', cat: 'Dining', sub: 'Chairs & benches', tags: ['industrial'],
  url: 'https://jysk.no/spisestue/spisestoler/spisestol-bistrup-olivengronn-svart',
  w: 0.44, d: 0.53, h: 0.87, c1: '#5E6856', c2: '#202224',
  colors: [['c1', C.seat], ['c2', C.legs]], build: chairBistrup,
});
def('jysk_skagen_bench', {
  name: 'JYSK SKAGEN oak dining bench', brand: 'JYSK', cat: 'Dining', sub: 'Chairs & benches', rooms: ['Dining', 'Decor'], tags: ['nordic'],
  url: 'https://jysk.no/spisestue/spisebordsbenker',
  w: 1.40, d: 0.38, h: 0.45, c1: 'wood_oak',
  colors: [['c1', C.main, 'm']], build: diningBench,
});
def('jysk_vedde', {
  name: 'JYSK VEDDE 3-drawer chest', brand: 'JYSK', cat: 'Bedroom', sub: 'Dressers & nightstands', tags: ['nordic'],
  url: 'https://jysk.no/oppbevaring/kommoder/kommode-vedde-3-skuffer-villeik',
  w: 0.91, d: 0.43, h: 0.79, c1: 'wood_oak',
  colors: [['c1', C.main, 'm']], wallSnap: true,
  build: p => { const g = G(), m = woodOr(p.c1, 0.5); bx(g, p.w, p.h - 0.04, p.d - 0.02, 0, 0.04, -0.01, m, { r: 0.004 }); cabinetFronts(g, p.w - 0.02, p.h - 0.08, p.d, 0.06, p.c1, 1, 3, { kind: 'flat', knob: 'bar', z: p.d / 2 - 0.01 }); return g; },
});
def('jysk_limfjorden', {
  name: 'JYSK LIMFJORDEN 6-drawer', brand: 'JYSK', cat: 'Bedroom', sub: 'Dressers & nightstands', tags: ['nordic'],
  url: 'https://jysk.no/oppbevaring/kommoder/kommode-limfjorden-33-skuffer-hvit',
  w: 1.61, d: 0.48, h: 0.79, c1: '#F2F1ED',
  colors: [['c1', C.main, 'm']], wallSnap: true,
  build: p => { const g = G(), m = woodOr(p.c1, 0.45); bx(g, p.w, p.h, p.d - 0.02, 0, 0, -0.01, m, { r: 0.003 }); for (const s of [-1, 1]) { const c = G(); c.position.x = s * (p.w / 4); cabinetFronts(c, p.w / 2 - 0.02, p.h - 0.08, p.d, 0.06, p.c1, 1, 3, { kind: 'flat', knob: 'none', z: p.d / 2 - 0.01 }); g.add(c); } return g; },
});
def('jysk_gentofte', {
  name: 'JYSK GENTOFTE wardrobe 143', brand: 'JYSK', cat: 'Bedroom', sub: 'Wardrobes', tags: ['nordic'],
  url: 'https://jysk.no/oppbevaring/garderobeskap/garderobeskap-gentofte-143x220-eik',
  w: 1.43, d: 0.62, h: 2.20, c1: 'wood_oak', doors: 3, sliding: false, mirror: true, front: 'flat',
  colors: [['c1', C.front, 'm']],
  params: [{ k: 'doors', label: 'Doors', type: 'int', min: 2, max: 4 }, { k: 'mirror', label: 'Mirror door', type: 'bool' }],
  wallSnap: true, build: wardrobe,
});
def('jysk_mora', {
  name: 'JYSK MORA balcony lounge', brand: 'JYSK', cat: 'Outdoor', sub: 'Seating', tags: ['chaise', 'industrial'],
  url: 'https://jysk.no/hage/loungesett/loungesett-mora-4-seter-svart',
  w: 1.77, d: 0.69, h: 0.76, cl: 1.41, side: 'L', chaise: true, chaiseW: 0.68,
  c1: '#8D8982', c2: '#232528',
  colors: [['c1', 'Cushions'], ['c2', C.frame]],
  params: [SIDE], build: p => sofaChaise(p, 'mora'),
});

// =========================================================================
// IKEA NORWAY CATALOG
// =========================================================================
def('ikea_soderhamn', {
  name: 'IKEA SÖDERHAMN deep chaise', brand: 'IKEA', cat: 'Living', sub: 'Sofas', tags: ['chaise', 'nordic'],
  url: 'https://www.ikea.com/no/no/cat/soederhamn-serien-22178/',
  w: 2.79, d: 0.99, h: 0.83, cl: 1.51, side: 'L', chaise: true, chaiseW: 0.93,
  c1: '#DDD8CE', c2: '#b9bec2', c3: '#C8C0B2',
  colors: [['c1', C.fab], ['c3', C.pil]],
  params: [SIDE, { k: 'cl', label: 'Chaise depth', type: 'len', min: 1.35, max: 1.65 }],
  wallSnap: true, build: p => sofaChaise(p, 'soderhamn'),
});
def('ikea_kivik_ch', {
  name: 'IKEA KIVIK wide-arm chaise', brand: 'IKEA', cat: 'Living', sub: 'Sofas', tags: ['chaise'],
  url: 'https://www.ikea.com/no/no/cat/kivik-serien-18329/',
  w: 2.80, d: 0.95, h: 0.83, cl: 1.63, side: 'L', chaise: true, chaiseW: 0.93,
  c1: '#9C988F', c2: '#222426',
  colors: [['c1', C.fab]],
  params: [SIDE, { k: 'cl', label: 'Chaise depth', type: 'len', min: 1.45, max: 1.75 }],
  wallSnap: true, build: p => sofaChaise(p, 'kivik'),
});
def('ikea_vimle', {
  name: 'IKEA VIMLE 3-seat + chaise', brand: 'IKEA', cat: 'Living', sub: 'Sofas', tags: ['chaise'],
  url: 'https://www.ikea.com/no/no/cat/vimle-serien-37817/',
  w: 2.52, d: 0.98, h: 0.83, cl: 1.64, side: 'L', chaise: true, chaiseW: 0.93,
  c1: '#C9C1B4', c2: '#222426',
  colors: [['c1', C.fab]],
  params: [SIDE, { k: 'cl', label: 'Chaise depth', type: 'len', min: 1.45, max: 1.75 }],
  wallSnap: true, build: p => sofaChaise(p, 'vimle'),
});
def('ikea_eskilstuna', {
  name: 'IKEA ESKILSTUNA high-back', brand: 'IKEA', cat: 'Living', sub: 'Sofas', tags: ['chaise'],
  url: 'https://www.ikea.com/no/no/cat/eskilstuna-serien-55059/',
  w: 2.68, d: 0.95, h: 1.00, cl: 1.62, side: 'L', chaise: true, chaiseW: 0.93,
  c1: '#7B7E80', c2: '#202224',
  colors: [['c1', C.fab]],
  params: [SIDE, { k: 'cl', label: 'Chaise depth', type: 'len', min: 1.45, max: 1.75 }],
  wallSnap: true, build: p => sofaChaise(p, 'eskilstuna'),
});
def('ikea_jattebo', {
  name: 'IKEA JÄTTEBO modular 3-seat', brand: 'IKEA', cat: 'Living', sub: 'Sofas', tags: ['curved'],
  url: 'https://www.ikea.com/no/no/cat/jaettebo-serien-59636/',
  w: 2.40, d: 0.95, h: 0.71, c1: '#A5AD9E',
  colors: [['c1', C.fab]], wallSnap: true, build: sofaJattebo,
});
def('ikea_landskrona', {
  name: 'IKEA LANDSKRONA tufted 3-seat', brand: 'IKEA', cat: 'Living', sub: 'Sofas', tags: ['nordic'],
  url: 'https://www.ikea.com/no/no/cat/landskrona-serien-30431/',
  w: 2.04, d: 0.89, h: 0.78, c1: '#7C5A3E', c2: 'wood_oak', c3: '#DDD4C3',
  colors: [['c1', C.fab], ['c2', C.legs, 'm'], ['c3', C.pil]],
  wallSnap: true, build: sofaLandskrona,
});
def('ikea_ektorp', {
  name: 'IKEA EKTORP slipcover sofa', brand: 'IKEA', cat: 'Living', sub: 'Sofas', tags: ['curved'],
  url: 'https://www.ikea.com/no/no/p/ektorp-3-seters-sofa-hallarp-beige-s99320055/',
  w: 2.18, d: 0.88, h: 0.88, c1: '#E5DFD3', c3: '#BEB39F',
  colors: [['c1', C.fab], ['c3', C.pil]],
  wallSnap: true, build: sofaEktorp,
});
def('ikea_strandmon', {
  name: 'IKEA STRANDMON wing chair', brand: 'IKEA', cat: 'Living', sub: 'Armchairs', tags: ['curved'],
  url: 'https://www.ikea.com/no/no/p/strandmon-orelappstol-skiftebo-gul-20361897/',
  w: 0.82, d: 0.96, h: 1.01, c1: '#3F5D4D', c2: 'wood_espresso',
  colors: [['c1', C.fab], ['c2', C.legs, 'm']], build: chairStrandmon,
});
def('ikea_dyvlinge', {
  name: 'IKEA DYVLINGE swivel chair', brand: 'IKEA', cat: 'Living', sub: 'Armchairs', tags: ['curved'],
  url: 'https://www.ikea.com/no/no/p/dyvlinge-svingbar-lenestol-kelinge-gronn-60570831/',
  w: 0.63, d: 0.76, h: 0.68, c1: '#2D6744',
  colors: [['c1', C.fab]], build: chairDyvlinge,
});
def('ikea_stockholm_ct', {
  name: 'IKEA STOCKHOLM oval walnut', brand: 'IKEA', cat: 'Living', sub: 'Coffee & side tables', tags: ['round', 'curved', 'nordic'],
  url: 'https://www.ikea.com/no/no/p/stockholm-sofabord-valnottfiner-70239710/',
  w: 1.80, d: 0.59, h: 0.40, c1: 'wood_walnut',
  colors: [['c1', C.main, 'm']], build: stockholmCoffee,
});
def('ikea_besta_tv', {
  name: 'IKEA BESTÅ TV bench 180', brand: 'IKEA', cat: 'Living', sub: 'TV & media', tags: ['nordic'],
  url: 'https://www.ikea.com/no/no/cat/bestaa-tv-benker-10810/',
  w: 1.80, d: 0.42, h: 0.48, c1: '#F1EFEA', c2: 'wood_oak',
  colors: [['c1', C.front, 'm'], ['c2', C.legs, 'm']], wallSnap: true,
  build: p => { const g = G(); bx(g, p.w, p.h - 0.10, p.d - 0.02, 0, 0.10, -0.01, woodOr(p.c1, 0.45), { r: 0.004 }); cabinetFronts(g, p.w - 0.02, p.h - 0.12, p.d, 0.11, p.c1, 3, 0, { kind: 'flat', knob: 'none', z: p.d / 2 - 0.01 }); for (const x of [-p.w / 2 + 0.06, 0, p.w / 2 - 0.06]) for (const sz of [-1, 1]) cy(g, 0.014, 0.011, 0.10, x, 0, sz * (p.d / 2 - 0.06), woodOr(p.c2, 0.45), 12); return g; },
});
def('ikea_besta_wall_tv', {
  name: 'IKEA BESTÅ floating TV 180', brand: 'IKEA', cat: 'Living', sub: 'TV & media', tags: ['wall', 'nordic'],
  url: 'https://www.ikea.com/no/no/cat/bestaa-tv-benker-10810/',
  w: 1.80, d: 0.40, h: 0.38, y: 0.22, c1: '#EAE6DF',
  colors: [['c1', C.front, 'm']], wallSnap: true,
  build: p => tvBenchStyled(p, 'wall'),
});
def('ikea_stockholm_tv', {
  name: 'IKEA STOCKHOLM walnut TV 160', brand: 'IKEA', cat: 'Living', sub: 'TV & media', tags: ['fluted', 'nordic'],
  url: 'https://www.ikea.com/no/no/p/stockholm-tv-benk-valnottfiner-60239715/',
  w: 1.60, d: 0.40, h: 0.50, c1: 'wood_walnut',
  colors: [['c1', C.main, 'm']], wallSnap: true,
  build: p => tvBenchStyled(p, 'stockholm'),
});
def('ikea_fjallbo_tv', {
  name: 'IKEA FJÄLLBO mesh TV bench', brand: 'IKEA', cat: 'Living', sub: 'TV & media', tags: ['industrial'],
  url: 'https://www.ikea.com/no/no/p/fjaellbo-tv-benk-svart-90339290/',
  w: 1.50, d: 0.36, h: 0.54, c1: 'wood_oak', c2: '#202224',
  colors: [['c1', C.top, 'm'], ['c2', C.frame]], wallSnap: true,
  build: p => tvBenchStyled(p, 'fjallbo'),
});
def('ikea_hemnes_tv', {
  name: 'IKEA HEMNES 3-drawer TV 148', brand: 'IKEA', cat: 'Living', sub: 'TV & media', tags: ['nordic'],
  url: 'https://www.ikea.com/no/no/p/hemnes-tv-benk-hvit-beis-lys-brun-10413528/',
  w: 1.48, d: 0.47, h: 0.57, c1: '#F3F2EE', c2: 'wood_oak',
  colors: [['c1', C.body, 'm'], ['c2', C.top, 'm']], wallSnap: true,
  build: p => tvBenchStyled(p, 'hemnes'),
});
def('ikea_billy', {
  name: 'IKEA BILLY bookcase 80', brand: 'IKEA', cat: 'Living', sub: 'Bookshelves', rooms: ['Living', 'Bedroom'], tags: ['nordic'],
  url: 'https://www.ikea.com/no/no/p/billy-bokhylle-hvit-00263850/',
  w: 0.80, d: 0.28, h: 2.02, c1: '#F2F1ED',
  colors: [['c1', C.body, 'm']], wallSnap: true, build: p => bookcaseStyled(p, 'billy'),
});
def('ikea_billy_glass', {
  name: 'IKEA BILLY / OXBERG glass 80', brand: 'IKEA', cat: 'Living', sub: 'Bookshelves', rooms: ['Living', 'Dining', 'Bedroom'], tags: ['glass'],
  url: 'https://www.ikea.com/no/no/p/billy-oxberg-bokhylle-med-glassdor-hvit-s69017828/',
  w: 0.80, d: 0.30, h: 2.02, c1: '#F2F1ED',
  colors: [['c1', C.body, 'm']], wallSnap: true, build: p => vitrineCabinet(p, 'billy'),
});
def('ikea_billy_160', {
  name: 'IKEA BILLY double bookcase 160', brand: 'IKEA', cat: 'Living', sub: 'Bookshelves', rooms: ['Living', 'Bedroom'], tags: ['nordic'],
  url: 'https://www.ikea.com/no/no/cat/billy-serien-28102/',
  w: 1.60, d: 0.28, h: 2.02, c1: '#F2F1ED',
  colors: [['c1', C.body, 'm']], wallSnap: true, build: p => bookcaseStyled(p, 'billy'),
});
def('ikea_hemnes_book', {
  name: 'IKEA HEMNES crowned bookcase', brand: 'IKEA', cat: 'Living', sub: 'Bookshelves', rooms: ['Living', 'Bedroom'], tags: ['nordic'],
  url: 'https://www.ikea.com/no/no/p/hemnes-bokhylle-hvit-beis-90371765/',
  w: 0.90, d: 0.37, h: 1.97, c1: '#F3F2EE',
  colors: [['c1', C.body, 'm']], wallSnap: true, build: p => bookcaseStyled(p, 'hemnes'),
});
def('ikea_fjallbo_shelf', {
  name: 'IKEA FJÄLLBO mesh shelf 100', brand: 'IKEA', cat: 'Living', sub: 'Bookshelves', rooms: ['Living', 'Dining', 'Bedroom'], tags: ['industrial'],
  url: 'https://www.ikea.com/no/no/p/fjaellbo-hylle-svart-70339291/',
  w: 1.00, d: 0.36, h: 1.36, c1: 'wood_oak', c2: '#202224',
  colors: [['c1', C.top, 'm'], ['c2', C.frame]], wallSnap: true, build: p => shelfIndustrial(p, 'fjallbo'),
});
def('ikea_kallax', {
  name: 'IKEA KALLAX 4×2 cube shelf', brand: 'IKEA', cat: 'Living', sub: 'Bookshelves', rooms: ['Living', 'Bedroom'], tags: ['nordic'],
  url: 'https://www.ikea.com/no/no/p/kallax-hylle-hvit-80275887/',
  w: 0.77, d: 0.39, h: 1.47, orient: 'V', boxes: true, c1: '#F2F1ED',
  colors: [['c1', C.main, 'm']],
  params: [{ k: 'orient', label: 'Orientation', type: 'select', opts: [['V', 'Vertical (77 × 147)'], ['H', 'Horizontal (147 × 77)']] }, { k: 'boxes', label: 'Storage baskets', type: 'bool' }],
  wallSnap: true, build: kallaxShelf,
});
def('ikea_lohals', {
  name: 'IKEA LOHALS jute rug 160×230', brand: 'IKEA', cat: 'Living', sub: 'Rugs & textiles', rooms: ['Living', 'Dining', 'Bedroom'], tags: ['nordic'],
  url: 'https://www.ikea.com/no/no/p/lohals-teppe-flatvevd-natur-50277393/',
  w: 2.30, d: 1.60, h: 0.013, c1: '#C7B08A', c2: '#AD946F', pat: 'jute',
  colors: [['c1', 'Base'], ['c2', 'Weave']], build: p => { const g = G(); rug(g, p.w, p.d, p); return g; },
});
def('ikea_ekedalen', {
  name: 'IKEA EKEDALEN extendable 120/180', brand: 'IKEA', cat: 'Dining', sub: 'Dining tables', tags: ['extendable', 'nordic'],
  url: 'https://www.ikea.com/no/no/p/ekedalen-uttrekkbart-bord-eik-70340807/',
  w: 1.20, d: 0.80, h: 0.75, extW: 1.80, extended: false, c1: 'wood_oak', c2: 'wood_oak',
  colors: [['c1', C.main, 'm']],
  params: [{ k: 'extended', label: 'Extended (180 cm w/ leaf)', type: 'bool' }],
  build: diningTableExt,
});
def('ikea_nordviken', {
  name: 'IKEA NORDVIKEN black 152/223', brand: 'IKEA', cat: 'Dining', sub: 'Dining tables', tags: ['extendable'],
  url: 'https://www.ikea.com/no/no/p/nordviken-uttrekkbart-bord-svart-60488545/',
  w: 1.52, d: 0.95, h: 0.75, extW: 2.23, extended: false, c1: '#232528', c2: '#232528',
  colors: [['c1', C.main, 'm']],
  params: [{ k: 'extended', label: 'Extended (223 cm w/ leaf)', type: 'bool' }],
  build: diningTableExt,
});
def('ikea_lisabo', {
  name: 'IKEA LISABO ash table 140', brand: 'IKEA', cat: 'Dining', sub: 'Dining tables', tags: ['nordic'],
  url: 'https://www.ikea.com/no/no/p/lisabo-bord-askefiner-70294339/',
  w: 1.40, d: 0.78, h: 0.74, style: 'soft', c1: 'wood_beech', c2: 'wood_beech',
  colors: [['c1', C.main, 'm']], build: p => table(p),
});
def('ikea_morbylanga', {
  name: 'IKEA MÖRBYLÅNGA chunky oak', brand: 'IKEA', cat: 'Dining', sub: 'Dining tables', tags: ['nordic'],
  url: 'https://www.ikea.com/no/no/p/moerbylaanga-bord-eikefiner-brunbeiset-50386245/',
  w: 1.40, d: 0.85, h: 0.75, c1: 'wood_oak',
  colors: [['c1', C.main, 'm']], build: tableChunky,
});
def('ikea_odger', {
  name: 'IKEA ODGER scoop chair', brand: 'IKEA', cat: 'Dining', sub: 'Chairs & benches', tags: ['curved', 'nordic'],
  url: 'https://www.ikea.com/no/no/p/odger-stol-hvit-beige-60359996/',
  w: 0.45, d: 0.51, h: 0.81, c1: '#E8E3D9', c2: '#E8E3D9',
  colors: [['c1', C.seat], ['c2', C.legs]], build: chairScoop,
});
def('ikea_bergmund', {
  name: 'IKEA BERGMUND dining chair', brand: 'IKEA', cat: 'Dining', sub: 'Chairs & benches', tags: ['nordic'],
  url: 'https://www.ikea.com/no/no/p/bergmund-stol-eikeeffekt-gunnared-mellomgra-s49384304/',
  w: 0.52, d: 0.59, h: 0.95, c1: 'wood_oak', c2: '#D8D1C4',
  colors: [['c2', C.fab], ['c1', C.legs, 'm']], build: CAT.chair_uph.build,
});
def('ikea_ekedalen_bench', {
  name: 'IKEA EKEDALEN dining bench', brand: 'IKEA', cat: 'Dining', sub: 'Chairs & benches', rooms: ['Dining', 'Decor'], tags: ['nordic'],
  url: 'https://www.ikea.com/no/no/p/ekedalen-benk-eik-40340762/',
  w: 1.05, d: 0.36, h: 0.45, c1: 'wood_oak',
  colors: [['c1', C.main, 'm']], build: diningBench,
});
def('ikea_stockholm_sb', {
  name: 'IKEA STOCKHOLM walnut sideboard', brand: 'IKEA', cat: 'Dining', sub: 'Sideboards & vitrines', rooms: ['Dining', 'Living'], tags: ['nordic'],
  url: 'https://www.ikea.com/no/no/p/stockholm-skjenk-valnottfiner-40239721/',
  w: 1.60, d: 0.40, h: 0.81, c1: 'wood_walnut', decor: true,
  colors: [['c1', C.main, 'm']],
  params: [{ k: 'decor', label: 'Styling (books, bowl, vase)', type: 'bool' }],
  wallSnap: true, build: sideboardStockholm,
});
def('ikea_havsta_vit', {
  name: 'IKEA HAVSTA plinth vitrine', brand: 'IKEA', cat: 'Dining', sub: 'Sideboards & vitrines', rooms: ['Dining', 'Living'], tags: ['glass', 'nordic'],
  url: 'https://www.ikea.com/no/no/cat/havsta-serien-41911/',
  w: 0.81, d: 0.37, h: 2.12, c1: '#5E6860',
  colors: [['c1', C.body, 'm']], wallSnap: true,
  build: p => vitrineCabinet(p, 'havsta'),
});
def('ikea_sinnerlig', {
  name: 'IKEA SINNERLIG bamboo pendant', brand: 'IKEA', cat: 'Dining', sub: 'Lighting', rooms: ['Dining', 'Living'], tags: ['round', 'nordic'],
  url: 'https://www.ikea.com/no/no/p/sinnerlig-taklampe-bambus-handlaget-70315030/',
  w: 0.50, d: 0.50, h: 0.85, hang: true, lamp: true, c1: 'wood_beech', c2: '#222222',
  colors: [['c1', 'Bamboo shade', 'm'], ['c2', 'Cord']],
  params: [{ k: 'h', label: 'Drop from ceiling', type: 'len', min: 0.55, max: 1.5 }],
  build: pendantWoven,
});
def('ikea_malm_6', {
  name: 'IKEA MALM 6-drawer chest', brand: 'IKEA', cat: 'Bedroom', sub: 'Dressers & nightstands', tags: ['nordic'],
  url: 'https://www.ikea.com/no/no/p/malm-kommode-med-6-skuffer-hvit-60403584/',
  w: 1.60, d: 0.48, h: 0.78, c1: '#F3F2EE',
  colors: [['c1', C.main, 'm']], wallSnap: true,
  build: CAT.jysk_limfjorden.build,
});
def('ikea_pax', {
  name: 'IKEA PAX wardrobe 150×236', brand: 'IKEA', cat: 'Bedroom', sub: 'Wardrobes', tags: ['nordic'],
  url: 'https://www.ikea.com/no/no/cat/pax-systemet-19086/',
  w: 1.50, d: 0.58, h: 2.36, c1: '#F2F1ED', doors: 3, sliding: false, mirror: false, front: 'flat',
  colors: [['c1', C.front, 'm']],
  params: [
    { k: 'doors', label: 'Doors', type: 'int', min: 1, max: 6 },
    { k: 'sliding', label: 'Sliding doors', type: 'bool' },
    { k: 'mirror', label: 'Mirror door', type: 'bool' },
    { k: 'front', label: 'Door style', type: 'select', opts: [['flat', 'FORSAND / Flat'], ['frame3', 'BERGSBO / Framed'], ['panel1', 'TYSSEDAL / Panel']] },
  ],
  wallSnap: true, build: wardrobe,
});
def('ikea_alex_desk', {
  name: 'IKEA ALEX desk 132', brand: 'IKEA', cat: 'Bedroom', sub: 'Desks & office', tags: ['nordic'],
  url: 'https://www.ikea.com/no/no/p/alex-skrivebord-hvit-80483438/',
  w: 1.32, d: 0.58, h: 0.76, c1: '#F3F2EE', c2: '#F3F2EE',
  colors: [['c1', C.top, 'm'], ['c2', C.legs, 'm']], wallSnap: true,
  build: p => { const g = G(), m = woodOr(p.c1, 0.45), lm = woodOr(p.c2, 0.4); bx(g, p.w, 0.11, p.d, 0, p.h - 0.11, 0, m, { r: 0.004 }); cabinetFronts(g, p.w - 0.04, 0.09, p.d, p.h - 0.10, p.c1, 2, 0, { kind: 'flat', knob: 'none', z: p.d / 2 - 0.008 }); for (const s of [-1, 1]) { bx(g, 0.025, p.h - 0.11, 0.025, s * (p.w / 2 - 0.05), 0, p.d / 2 - 0.06, lm); bx(g, 0.025, p.h - 0.11, 0.025, s * (p.w / 2 - 0.05), 0, -p.d / 2 + 0.06, lm); bx(g, 0.025, 0.025, p.d - 0.12, s * (p.w / 2 - 0.05), 0.12, 0, lm); } return g; },
});
def('ikea_hemnes_shoe', {
  name: 'IKEA HEMNES shoe cabinet', brand: 'IKEA', cat: 'Decor', sub: 'Hallway', tags: ['nordic', 'wall'],
  url: 'https://www.ikea.com/no/no/p/hemnes-skoskap-med-4-rom-hvit-60156121/',
  w: 1.07, d: 0.22, h: 1.01, c1: '#F3F2EE',
  colors: [['c1', C.main, 'm']], wallSnap: true, build: shoeCabinet,
});
def('ikea_nammaro', {
  name: 'IKEA NÄMMARÖ balcony chair', brand: 'IKEA', cat: 'Outdoor', sub: 'Seating', tags: ['nordic'],
  url: 'https://www.ikea.com/no/no/p/naemmaroe-stol-med-armlener-utendors-lys-brunbeiset-20510302/',
  w: 0.56, d: 0.62, h: 0.78, c1: '#E6E0D3', c2: 'wood_honey',
  colors: [['c1', 'Cushion'], ['c2', C.frame, 'm']], build: outdoorArmchair,
});
