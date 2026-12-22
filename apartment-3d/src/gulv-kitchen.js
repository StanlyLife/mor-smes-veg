// Dimensions in mm. The origin is the inside corner of the exposed floor.
// Only the plan is to scale. The window and near counter are cut down so the
// floor stays visible when looking across the room from the sink side.
function buildKitchenShell({ THREE, group, length: L, width: W, phase, box, wood, tube,
  doorCenter, doorWidth, bays, reveal=survey.guide.reveal }) {
  const {endDepth,back:unitDepth}=survey.guide;
  const overview = phase === 'overview', rear = overview ? 910 : 76, near = 68;
  const jambA = doorCenter - doorWidth / 2, jambB = doorCenter + doorWidth / 2;
  const finish = (color, roughness = .75, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const plaster = finish('#e0d8ca'), ivory = finish('#f1eade'), seam = finish('#8c857a');
  const bronze = finish('#876343', .36, .32), steel = finish('#b5babe', .33, .38);
  const graphite = finish('#303738', .44, .18), trim = finish('#fff8eb');
  const top = overview ? finish('#ded7cc', .35) : finish('#ccc3b3');
  // Original cabinetry relative to the clear aisle.
  // The cooker, dishwasher, fridge and freezer have all been removed.
  const [cooker, washer, cold] = bays;
  const [wideUnit,narrowUnit] = survey.cabinets.slice(2,4).map(item=>item.w*1000);
  const drawers = cooker.x + cooker.w, middle = drawers + wideUnit, rack = middle + narrowUnit;
  // Only draw the surveyed drawer stacks and bottle rack if the measured
  // distance to the end wall still accommodates them and both supports.
  const roomForRack = rack + 184 < L;
  const back = [[0, cooker.x], ...(roomForRack
    ? [[drawers, middle], [middle, rack], [rack, L]]
    : [[drawers, L]])];
  const front = [[-endDepth, washer.x], [washer.x + washer.w, cold.x]];
  // Keep the fixed cabinets even where a recess stops short of the wall.
  // Deeper bays extend the shell on their own side only.
  const backDepth = Math.max(unitDepth, cooker.d), frontDepth = Math.max(unitDepth, washer.d, cold.d);
  const z0 = -backDepth, z1 = W + frontDepth, cz = (z0 + z1) / 2;
  const fills = [
    [cooker, z0, -cooker.d], [washer, W + washer.d, z1], [cold, W + cold.d, z1]
  ].filter(([, start, end]) => end > start);
  function add(geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  function pot(x, y, z, bottom, rim, height, mat) {
    return add(new THREE.CylinderGeometry(rim, bottom, height, 24), mat, x, y + height / 2, z);
  }

  // Shade only the actual wall and cabinet footprints, so the substrate
  // continues seamlessly through the aisle into all three empty bays.
  const span = L + endDepth + 80 + reveal, depth = z1 - z0 + 160, cx = (L - endDepth - 80 + reveal) / 2;
  box(cx, -126, cz, span - 18, 32, depth - 18, graphite);
  box(cx, -94, cz, span, 93, depth, finish('#a49f95'));
  const bed = new THREE.PlaneGeometry(span, depth, Math.ceil(span / 40), Math.ceil(depth / 40));
  bed.rotateX(-Math.PI / 2);
  const points = bed.attributes.position, shade = [], mix = new THREE.Color('#d0cabe');
  for (let i = 0; i < points.count; i++) {
    const x = cx + points.getX(i), z = cz + points.getZ(i);
    const door = Math.max(0, Math.min(z - jambA, jambB - z));
    let edge = Math.min(x, z - z0, z1 - z, Math.hypot(Math.max(0, L - x), door));
    for (const [a, b] of back) edge = Math.min(edge, Math.hypot(Math.max(0, a - x, x - b), Math.max(0, z)));
    for (const [a, b] of front) edge = Math.min(edge, Math.hypot(Math.max(0, a - x, x - b), Math.max(0, W - z)));
    for (const [bay, a, b] of fills) edge = Math.min(edge,
      Math.hypot(Math.max(0, bay.x - x, x - bay.x - bay.w), Math.max(0, a - z, z - b)));
    edge = Math.max(0, edge);
    const k = 1 - .38 * Math.exp(-edge / 52) + .035 * Math.sin(i * 71 + Math.sin(x * z));
    shade.push(mix.r * k, mix.g * k, mix.b * k);
  }
  bed.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
  add(bed, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), cx, 0, cz).castShadow = false;

  // The rough opening to the dining room is offset from the aisle.
  const wall = overview ? 1280 : 85;
  const win=survey.openings.o_kwin, glazing=win.w*1000;
  const wx=L-survey.guide.length+win.pos*1000-survey.exterior/2-endDepth;
  if (overview) {
    box(cx, 0, z0 - 40, span, 919, 80, plaster);
    for (const [a,b] of [[cx-span/2,wx-glazing/2],[wx+glazing/2,cx+span/2]]) {
      box((a+b)/2, 919, z0-40, b-a, wall-919, 80, plaster);
    }
  } else box(cx, 0, z0 - 40, span, wall, 80, plaster);
  box(-endDepth-40, 0, cz + 40, 80, wall, depth - 80, plaster);
  box((L - endDepth + reveal) / 2, 0, z1 + 40, L + endDepth + reveal, 84, 80, plaster);
  for (const [lo, hi, side] of [[z0, jambA, -1], [jambB, z1, 1]]) {
    const h = overview ? (side < 0 ? rear : 170) : 85;
    box(L + reveal/2, 0, (lo + hi) / 2 + side * 24, reveal, h, hi - lo - 48, plaster);
    box(L + reveal/2, 0, (side < 0 ? hi : lo) + side * 24, reveal, h + 1, 48, trim);
  }

  // Worktops are cut away above all empty bays. The front run is a shallow
  // horizontal section to keep the exposed floor visible from the sink side.
  box(-endDepth/2, 0, (W + z0) / 2, endDepth, rear - 30, W - z0, seam);
  box(-endDepth/2, rear - 30, (W + z0) / 2, endDepth, 30, W - z0, top);
  for (const [bay, a, b] of fills) {
    box(bay.x + bay.w / 2, 0, (a + b) / 2, bay.w, near, b - a, plaster);
  }
  for (const [a, b] of front) {
    box((a + b) / 2, 0, (W + z1) / 2, b - a, near - 16, frontDepth, ivory);
    box((a + b) / 2, near - 16, (W + z1) / 2, b - a, 16, frontDepth, top);
  }
  for (const [a, b] of back) {
    const x = (a + b) / 2, w = b - a;
    box(x, rear - 30, z0 / 2, w, 30, backDepth, top);
    if (a === rack && overview) {
      // Existing narrow bottle rack plus end support under the east window.
      box(a + 80, 0, z0 / 2, 160, rear - 30, backDepth, ivory);
      box(L - 12, 0, z0 / 2, 24, rear - 30, backDepth, ivory);
      box((a + 160 + L - 24) / 2, 0, -17, w - 184, 18, 34, seam);
      for (let i = 0; i < 5; i++) box(a + 80, 104 + i * 152, -5, 126, 129, 12, bronze);
    } else {
      box(x, 0, z0 / 2, w, rear - 30, backDepth, seam);
    }
  }
  if (!overview) return;

  // Ivory routed fronts on the end run. The two existing drawer stacks
  // beside the cooker recess have five and three drawers respectively.
  const inset = finish('#d6cebf');
  for (const z of [W * .25, W * .75]) {
    box(-11, 88, z, 23, 786, W / 2 - 7, ivory);
    box(1, 141, z, 5, 664, W / 2 - 94, inset);
    box(5, 156, z, 4, 632, W / 2 - 124, ivory);
    box(12, 638, z + Math.sign(W / 2 - z) * (W / 4 - 34), 17, 144, 15, bronze);
  }
  const fronts = [[cooker.x / 2, cooker.x, 1]];
  if (roomForRack) fronts.push([drawers + wideUnit/2, wideUnit, 5], [middle + narrowUnit/2, narrowUnit, 3]);
  for (const [x, w, n] of fronts) {
    if (w < 100) continue;
    const step = 790 / n;
    for (let i = 0; i < n; i++) {
      const bottom = 88 + i * step;
      box(x, bottom, -10, w - 6, step - 7, 22, ivory);
      box(x, bottom + 21, 1, w - 54, step - 49, 5, inset);
      box(x, bottom + 32, 5, w - 76, step - 71, 3, ivory);
      box(x, bottom + step - 55, 11, Math.min(w * .48, 168), 15, 17, bronze);
    }
  }

  // Window on the east wall with a low sill behind the original open counter.
  // A moved cooker can put its recess under the sill. Cut away the
  // projecting trim there so the full floor remains visible from above.
  const underWindow = drawers > wx - glazing/2 - 10 && cooker.x < wx + glazing/2 + 10;
  const sill = underWindow ? 80 : 115, frameZ = z0 + (underWindow ? -26 : 26);
  box(wx, 919, z0 + (underWindow ? -40 : 27), glazing+20, 38, sill, trim);
  box(wx, 957, z0 + (underWindow ? -40 : 4), glazing-10, wall - 957, 14, finish('#acc1c4'));
  for (const dx of [17-glazing/2, glazing/2-17]) box(wx + dx, 957, frameZ, 38, wall - 957, 52, trim);
  box(wx, wall - 29, frameZ, glazing, 30, 52, trim);

  // Recessed double sink and curved tap in the cutaway worktop.
  if (washer.x >= 860) {
    const basin = finish('#657176', .39, .27);
    box(450, near, W + 280, 817, 7, 437, steel);
    for (const x of [230, 561]) {
      box(x, near + 7, W + 280, 306, 4, 370, graphite);
      box(x, near + 11, W + 280, 279, 1, 340, basin);
      pot(x, near + 12, W + 353, 38, 38, 2, steel);
      pot(x, near + 14, W + 353, 23, 23, 1, graphite);
    }
    for (let x = 750; x < 850; x += 30) box(x, near + 7, W + 280, 9, 5, 347, basin);
    pot(396, near, W + 531, 34, 31, 58, steel);
    tube([[396, near + 36, W + 531], [396, 292, W + 531], [396, 365, W + 465],
      [358, 338, W + 379], [356, 302, W + 373]], 16, steel);
  }

  // A small ceramic herb pot and two pantry jars stand clear of the work area.
  if (drawers <= L - 520) {
    const leaf = [finish('#304733'), finish('#667c48'), finish('#87965a')];
    const x = L - 260, z = -375;
    pot(x, rear, z, 79, 112, 175, trim);
    pot(x, rear + 175, z, 98, 98, 2, bronze);
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4, r = 60 + (i % 5) * 20, y = rear + 315 - .61 * r;
      const blade = add(new THREE.SphereGeometry(1, 8, 5), leaf[i % 3],
        x + r * Math.cos(a), y, z - r * Math.sin(a));
      blade.scale.set(113, 16, 45);
      blade.rotation.set(0, a, .99 - r / 194, 'YXZ');
    }
  }
  for (const [dx, dz, h] of [[-347, -325, 227], [-196, -248, 146]]) {
    pot(dx, rear, dz, 79, 79, h, trim);
    pot(dx, rear + h, dz, 80, 80, 19, wood);
  }
}
