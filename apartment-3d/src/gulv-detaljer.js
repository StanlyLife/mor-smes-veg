// Local 1:1 detail views in millimetres. These are demonstration pieces, not
// measurements of the existing floor or a template for cutting around a leg.
function buildFloorDetails(step, { THREE, group, box, tube, label, dimension, wood, plank, animate, frame }) {
  const finish = (color, roughness = .72, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const graphite = finish('#303a39'), seam = finish('#151d1d'), ivory = finish('#eae3d6');
  const alloy = finish('#cbd3d1', .34, .35), amber = finish('#f3a244', .49);
  const tick = finish('#273431'), guide = finish('#ffe1a1');
  function add(parent, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function part() {
    const node = new THREE.Group();
    group.add(node);
    return node;
  }
  function ease(t, start, end) {
    const v = Math.max(0, Math.min(1, (t - start) / (end - start)));
    return v * v * (3 - 2 * v);
  }
  // A shallow recess in an otherwise flat substrate. Core and surface meet at
  // the same height along the cut faces. Vertex shading keeps this inexpensive.
  function substrate(w, d, h, recess = () => 0) {
    const color = new THREE.Color('#c6bfb2'), colors = [];
    const top = new THREE.PlaneGeometry(w, d, 80, 36);
    top.rotateX(-Math.PI / 2);
    const p = top.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const depth = recess(p.getX(i), p.getZ(i));
      p.setY(i, -depth);
      const k = 1 + .055 * Math.cos(i * 137.27 + Math.sin(i)) - .044 * depth;
      colors.push(k * color.r, k * color.g, k * color.b);
    }
    top.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    top.computeVertexNormals();
    add(group, top, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    const skin = h * .26;
    box(0, -h, 0, w, h - skin, d, finish('#8d887f'));
    // Keep the centre hollow beneath the measuring area.
    for (const side of [-1, 1]) {
      box(0, -skin, side * (d / 2 - .5), w, skin - .015, 1, finish('#b7aea0'));
      box(side * (w / 2 - .5), -skin, 0, 1, skin - .015, d - 2, finish('#b7aea0'));
    }
  }

  if (step === 2) {
    frame([0, 16, 0], 1490, 744, 32, -24);
    // The flat shoulders support the rule. The 3 mm example is at the limit
    // for a metre. It does not establish approval over a 20 cm span.
    const x = 138;
    substrate(1210, 590, 78, (u, v) =>
      3 * (1 - ease(Math.abs(u - x), 52, 314)) * (1 - ease(Math.abs(v), 228, 278)));
    const rule = part();
    box(0, 0, 0, 984, 77, 32, alloy, rule);
    for (const side of [-1, 1]) {
      box(side * 496, 0, 0, 8, 77, 32, graphite, rule);
      box(0, 6, side * 16.2, 984, 4, .7, graphite, rule);
      box(0, 54, side * 16.2, 984, 15, .7, finish('#235d51'), rule);
      box(0, 52, side * 16.2, 984, 2, .7, ivory, rule);
    }
    // Recessed grip markings and a machined top face.
    for (const u of [-307, 307]) {
      box(u, 20, 16.6, 134, 25, 1, graphite, rule);
      box(u, 24, 17.2, 120, 17, 1, seam, rule);
    }
    for (let n = -9; n < 10; n++) {
      const tickLength = n % 2 ? 9 : 17;
      box(n * 50, 77, 16 - tickLength / 2, 2, .4, tickLength, tick, rule);
    }
    dimension([-500, 217, -116], [500, 217, -116], '1 m');
    // Gauge rises by 1 mm every 18 mm. At the end of insertion its 3 mm mark
    // meets the near face of the rule. The tip starts on the low surface.
    const gauge = part(), slope = new THREE.Shape();
    slope.moveTo(0, 0);
    slope.lineTo(162, 0);
    slope.lineTo(162, 9);
    slope.closePath();
    const wedge = new THREE.ExtrudeGeometry(slope, { depth: 62, bevelEnabled: false });
    wedge.translate(0, 0, -31);
    wedge.rotateY(-Math.PI / 2);
    add(gauge, wedge, amber);
    for (let n = 1; n < 9; n++) {
      const w = n === 3 ? 61 : n % 2 ? 19 : 32;
      box((w - 62) / 2, n, n * 18, w, .25, 1.7, tick, gauge);
    }
    box(0, 0, 182, 62, 13, 40, graphite, gauge);
    for (let n = 0; n < 4; n++) box(0, 13, 170 + n * 8, 46, 1.5, 3, alloy, gauge);
    tube([[0, 14, 184], [0, 14, 257], [-108, 14, 329]], 2, amber, gauge);
    const reading=label('Målekile', [-108, 14, 329], 'amber', gauge);
    animate(t => {
      rule.position.z = -183 * (1 - ease(t, 0, .44));
      reading.el.textContent=t>=.97 ? 'Avlesning · 3 mm' : 'Målekile';
      gauge.position.set(x, -3, 16 - 54 + 60 * (1 - ease(t, .47, .97)));
    });
  }

  if (step === 3) {
    frame([4, 42, 0], 270, 221, 28, 21);
    substrate(192, 123, 16);
    // The outer radius of the stationary base touches x=0, so x=8 is the
    // nearest permissible board edge even though the shaft itself is narrower.
    const foot = (r1, r2, y, h, mat) => add(group,
      new THREE.CylinderGeometry(r2, r1, h, 40), mat, -26, y + h / 2, -8);
    foot(26, 26, 0, 4, seam);
    foot(26, 22, 4, 2, graphite);
    foot(22, 22, 6, 9, graphite);
    foot(16, 16, 15, 25, seam);
    for (let n = 0; n < 8; n++) foot(17, 17, 16 + n * 3, 1.5, graphite);
    foot(21, 21, 40, 4, graphite);
    foot(20, 20, 44, 30, graphite);
    foot(23, 23, 74, 3, seam);
    box(-26, 77, -8, 60, 3, 60, graphite);
    box(-44, 80, -10, 102, 15, 103, wood);
    box(-44, 95, -10, 102, 1.2, 103, ivory);
    box(-44, 80, 41.5, 102, 16.2, 1, ivory);
    label('Fast skapfot', [-31, 57, 12], 'ink');

    const spacer = part(), board = part();
    box(4, 0, -8, 8, 23, 27, amber, spacer);
    for (let n = 0; n < 3; n++) box(4, 23, -16 + 8 * n, 6, .8, 3, guide, spacer);
    // The integrated 1 mm backing is part of the 6 mm product.
    box(51, 0, 0, 86, 1, 123, graphite, board);
    box(51, 1, 0, 86, 5, 123, plank, board);
    box(51, 1, 61.51, 86, 4.4, .08, finish('#80604a'), board);
    for (const x of [0, 8]) tube([[x, 7, 6], [x, 7, 69]], .48, guide);
    dimension([0, 7, 65], [8, 7, 65], '8 mm', 'amber');
    animate(t => {
      spacer.position.y = 37 * (1 - ease(t, 0, .42));
      board.position.x = 23 * (1 - ease(t, .44, .96));
    });
  }
}
