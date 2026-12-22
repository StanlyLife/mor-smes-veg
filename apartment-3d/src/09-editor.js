// Editor chrome only. Navigation never writes apartment geometry or design history.
// `var` deliberately lets guarded hooks run before this final source file initializes.
var EDITOR_UI = {
  mode: 'edit', drawerOpen: !matchMedia('(max-width:860px)').matches, roomId: null, saved: null,
  evening: LS.get('msv11c.studioEvening') !== '0',
  chapterSignature: '', transientSignature: '',
  overviewPending: !/[?&](?:room|shots|record)(?:=|&|$)/.test(location.search) && !/^#(?:design|prosjekt)=/.test(location.hash),
};

function editorRoomFaces() {
  const order = ['r_living', 'r_dining', 'r_kitchen', 'r_bed1', 'r_bed2', 'r_entry', 'r_bath'];
  return FACES.filter(f => typeof f.room?.id === 'string' && f.room.id).slice().sort((a, b) => {
    const rank = id => { const index = order.indexOf(id); return index < 0 ? order.length : index; };
    return rank(a.room.id) - rank(b.room.id);
  });
}

function editorCurrentRoomId() {
  if (EDITOR_UI) return EDITOR_UI.roomId;
  return view.sel?.kind === 'balcony' ? 'balcony' : view.sel?.kind === 'room' ? view.sel.id : null;
}

// The balcony has its own inspector and camera, but isn't an indoor room or budget row.
function editorLocations() {
  const rooms = editorRoomFaces().map(f => ({ id: f.room.id, name: f.room.name, area: f.face.innerArea }));
  rooms.push({ id: 'balcony', name: 'Balkong', area: (BALC.x1 - BALC.x0) * (BALC.z1 - BALC.z0) });
  return rooms;
}

function editorLocationSelection(id) {
  return id === 'balcony' ? { kind: 'balcony' } : { kind: 'room', id };
}

function editorSetClass(element, name, on) {
  if (element.classList.contains(name) !== on) element.classList.toggle(name, on);
}

// Fit built apartment geometry into the unobscured canvas without changing the projection.
function editorFrameOverview() {
  if (!EDITOR_UI || EDITOR_UI.mode !== 'edit' || FILM.on || COMPARE.on) return false;
  EDITOR_UI.overviewPending = false;
  editorCloseMenus();
  editorCloseDrawerOnMobile();
  if (view.mode !== '3d') setView('3d');
  setTool('select');
  EDITOR_UI.roomId = null;
  select(null);
  return editorFitApartment();
}

// Project the actual footprint, including the recessed entrance and the balcony.
// A single bounding box adds empty corners that shrink the apartment on screen.
function editorFitApartment() {
  const points = [];
  for (const outer of OUTER) {
    for (const [x, z] of offsetPoly(outer.poly, outer.ws, -1)) {
      points.push(new THREE.Vector3(x, -0.26, z), new THREE.Vector3(x, ceilAt(x, z), z));
    }
  }
  for (const x of [BALC.x0 - .15, BALC.x1 + .15]) {
    points.push(new THREE.Vector3(x, 2.55, BALC.z0 - .2), new THREE.Vector3(x, -.32, BALC.z0));
  }
  if (state.settings.showRoof) {
    const roof = new THREE.Box3().setFromObject(groups.roof);
    if (!roof.isEmpty()) for (const x of [roof.min.x, roof.max.x]) for (const z of [roof.min.z, roof.max.z])
      points.push(new THREE.Vector3(x, roof.max.y, z));
  }
  return editorFitBounds(points, new THREE.Vector3(-.21, 1.71, 1));
}

function editorFrameRoom(points, height) {
  if (!EDITOR_UI || !points.length) return false;
  // Steeper sightlines reveal floors in narrow rooms behind full-height walls.
  const size = Math.abs(areaSigned(points));
  const direction = height ? new THREE.Vector3(.4, 2, -1)
    : new THREE.Vector3(.48, clamp(12 / Math.sqrt(size), 1.85, 5), 1);
  const corners = points.flatMap(([x, z]) => [
    new THREE.Vector3(x, -0.05, z), new THREE.Vector3(x, height ?? ceilAt(x, z), z)
  ]);
  return editorFitBounds(corners, direction, true);
}

function editorCanvasArea() {
  const cr = canvas.getBoundingClientRect();
  if (!cr.width || !cr.height) return false;
  const visibleRect = id => {
    const element = $(id);
    if (!element || element.hidden || element.inert) return null;
    const css = getComputedStyle(element);
    return css.display === 'none' || css.visibility === 'hidden' ? null : element.getBoundingClientRect();
  };
  let x0 = 16, x1 = cr.width - 16, y0 = 16, y1 = cr.height - 16;
  const inspector = visibleRect('#insp');
  if (cr.width > 860) {
    const left = visibleRect('#left'), right = inspector;
    if (left) x0 = Math.max(x0, left.right - cr.left + 22);
    if (right) x1 = Math.min(x1, right.left - cr.left - 22);
  } else if (inspector) y1 = Math.min(y1, inspector.top - cr.top - 18);
  const toolbar = visibleRect('#editorViewportBar');
  if (toolbar) y0 = Math.max(y0, toolbar.bottom - cr.top + (cr.width > 1100 ? 2 : 12));
  for (const id of ['#editorRoomBadge', '#editorHistoryBar', '#editorZoomBar', '#hint']) {
    const rect = visibleRect(id);
    if (rect) y1 = Math.min(y1, rect.top - cr.top - 12);
  }
  // A mobile drawer overlays the view; fitting still uses the canvas below its controls.
  if (x1 - x0 < 80 || y1 - y0 < 60) return false;
  return { cr, x0, x1, y0, y1 };
}

// Keep the selected piece clear of the inspector, without resetting the user's
// angle or zoom. Only translate the camera when the centre would be obscured.
function editorRevealItem(item) {
  if (!item || view.mode === 'walk' || EDITOR_UI?.mode !== 'edit' || COMPARE.on || FILM.on) return;
  const area = editorCanvasArea();
  if (!area) return;
  const { cr, x0, x1, y0, y1 } = area;
  camera.updateMatrixWorld();
  const center = new THREE.Vector3(item.x, itemY(item) + (item.h || 0) / 2, item.z);
  const ndc = center.clone().project(camera);
  if (ndc.z < -1 || ndc.z > 1) return;
  const x = (1 + ndc.x) * cr.width / 2, y = (1 - ndc.y) * cr.height / 2;
  const px = Math.min(60, (x1 - x0) / 4), py = Math.min(60, (y1 - y0) / 4);
  const tx = clamp(x, x0 + px, x1 - px), ty = clamp(y, y0 + py, y1 - py);
  if (tx === x && ty === y) return;
  const target = new THREE.Vector3(2 * tx / cr.width - 1, 1 - 2 * ty / cr.height, ndc.z).unproject(camera);
  const shift = center.sub(target);
  controls.target.add(shift);
  if (view.mode === 'plan') controls.apply();
  else { camera.position.add(shift); controls.update(); }
  markDirty();
}

function editorFitBounds(points, direction, closeUp = false, allowGap = true) {
  if (!EDITOR_UI || EDITOR_UI.mode !== 'edit' || view.mode !== '3d' || FILM.on || COMPARE.on || !points.length) return false;
  onResize();
  const area = editorCanvasArea();
  if (!area) return false;
  const { cr, x0, x1, y1 } = area;
  let { y0 } = area;
  // Let the balcony extend between the tool groups when there is clearance.
  // Check projected points against the actual buttons before using the tighter fit.
  const toolbar = $('#editorViewportBar');
  const tryGap = allowGap && !closeUp && cr.width > 1100 && !state.settings.showRoof && EDITOR_UI.evening;
  if (tryGap) y0 = 10;
  const minX = x0 / cr.width * 2 - 1, maxX = x1 / cr.width * 2 - 1;
  const minY = 1 - y1 / cr.height * 2, maxY = 1 - y0 / cr.height * 2;
  const tanY = Math.tan(persp.fov * DEG / 2), tanX = tanY * persp.aspect;
  const center = new THREE.Box3().setFromPoints(points).getCenter(new THREE.Vector3());
  direction.normalize();
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), direction).normalize();
  // Above a phone sheet the optical axis sits below the room. Compensate for
  // that tilt so the nearest wall doesn't fill the visible part of the view.
  if (cr.width <= 860 && minY + maxY > 0) {
    const tilt = Math.atan((minY + maxY) * tanY / 2);
    const limit = 87 * DEG - Math.asin(direction.y);
    direction.applyAxisAngle(right, -Math.min(limit, tilt));
  }
  const up = new THREE.Vector3().crossVectors(direction, right).normalize();

  // Each projected point gives a lower and upper limit for lateral camera shift.
  // At the nearest usable distance the tightest limits meet on one axis.
  let left = -Infinity, bottom = -Infinity, rightEdge = Infinity, top = Infinity;
  let distance = controls.minDistance;
  for (const point of points) {
    const delta = point.clone().sub(center);
    const x = delta.dot(right) / tanX, y = delta.dot(up) / tanY, depth = delta.dot(direction);
    left = Math.max(left, -minX * depth - x);
    rightEdge = Math.min(rightEdge, -maxX * depth - x);
    bottom = Math.max(bottom, -minY * depth - y);
    top = Math.min(top, -maxY * depth - y);
    distance = Math.max(distance, depth + persp.near + 1);
  }
  distance = Math.max(distance, (left - rightEdge) / (maxX - minX), (bottom - top) / (maxY - minY));
  distance *= closeUp ? 1.18 : 1.01;
  const shiftX = (left + rightEdge + (maxX + minX) * distance) * tanX / 2;
  const shiftY = (bottom + top + (maxY + minY) * distance) * tanY / 2;
  if (tryGap) {
    const buttons = Array.from(toolbar.children, group => group.getBoundingClientRect());
    const rowBottom = Math.max(...buttons.map(r => r.bottom)) - cr.top + 9;
    const projected = points.map(point => {
      const delta = point.clone().sub(center), depth = distance - delta.dot(direction);
      return {
        x: cr.width * (1 + (delta.dot(right) + shiftX) / (depth * tanX)) / 2,
        y: cr.height * (1 - (delta.dot(up) + shiftY) / (depth * tanY)) / 2,
      };
    });
    const upper = projected.filter(p => p.y < rowBottom);
    const freeLeft = buttons[0].right - cr.left + 10, freeRight = buttons[1].left - cr.left - 10;
    if (upper.some(p => p.x < freeLeft || p.x > freeRight))
      return editorFitBounds(points, direction, closeUp, false);
  }
  controls.target.copy(center).addScaledVector(right, -shiftX).addScaledVector(up, -shiftY);
  persp.position.copy(controls.target).addScaledVector(direction, distance);
  controls.update();
  saved3d.pos.copy(persp.position); saved3d.target.copy(controls.target);
  markDirty();
  return true;
}

// A studio backdrop is presentation only; daylight, materials and saved settings stay intact.
// updateSky passes "sky" after producing its natural colours, including during initial load.
function editorApplyViewport(source) {
  if (!EDITOR_UI) return;
  if (source === 'sky' || !EDITOR_UI.naturalViewport) {
    EDITOR_UI.naturalViewport = {
      background: scene.background?.clone ? scene.background.clone() : scene.background,
      fog: scene.fog?.color.clone(),
    };
  }
  const studio = EDITOR_UI.mode === 'edit' && ['3d', 'plan'].includes(view.mode) && !view.underlay && !FILM.on && !document.body.classList.contains('filming');
  const outdoors = view.mode !== 'plan' && !view.underlay;
  groups.context.visible = !studio;
  ENV.visible = !studio && outdoors;
  SKY_DOME.visible = !studio && outdoors;
  const natural = EDITOR_UI.naturalViewport;
  const canPreview = studio && view.mode === '3d' && !COMPARE.on;
  const evening = canPreview && EDITOR_UI.evening;
  EDITOR_UI.eveningActive = evening;
  const button = $('#studioLightBtn');
  button.hidden = !canPreview;
  button.setAttribute('aria-pressed', String(evening));
  button.title = evening ? 'Slå av kveldsvisning' : 'Vis mørk bakgrunn og kveldslys';
  const backdrop = new THREE.Color(evening ? '#242527' : cssVar('--scene-bottom'));
  scene.background = evening ? studioBackdrop() : studio ? backdrop : natural.background;
  selGroup.visible = !COMPARE.on && !FILM.on && EDITOR_UI.mode === 'edit';
  editorStudioShadow(canPreview, backdrop.g < .2);
  // The 3D renderer tone-maps its clear colour as well as the apartment.
  if (canPreview && backdrop.g > 0.2 && QUALITY.high) backdrop.multiplyScalar(2.45);
  if (scene.fog && natural.fog) scene.fog.color.copy(studio ? backdrop : natural.fog);
  const comparisonContext = COMPARE.scene?.getObjectByName('compare-context');
  if (comparisonContext) comparisonContext.visible = !studio;
  if (COMPARE.scene) { COMPARE.scene.background = scene.background; COMPARE.scene.fog = scene.fog; }
  if (EDITOR_UI.studio !== studio) {
    EDITOR_UI.studio = studio;
    renderer.shadowMap.needsUpdate = true;
  }
  if (source === 'rebuild' && EDITOR_UI.overviewPending) {
    EDITOR_UI.overviewPending = false;
    requestAnimationFrame(() => {
      if (view.sel || EDITOR_UI.mode !== 'edit' || view.mode !== '3d') return;
      if (new URLSearchParams(location.search).get('mode') === 'experience') return editorSetMode('experience');
      const firstRoom = editorRoomFaces()[0];
      if (curTab === 'rooms' && matchMedia('(min-width:861px)').matches && firstRoom) editorFocusRoom(firstRoom.room.id, { wide: true });
      else editorFrameOverview();
    });
  }
  markDirty();
}


function editorSync() {
  if (!EDITOR_UI) return;
  const rooms = editorLocations();
  const experience = EDITOR_UI.mode === 'experience';
  if (!experience) {
    if (view.sel?.kind === 'room') EDITOR_UI.roomId = view.sel.id;
    else if (view.sel?.kind === 'balcony') EDITOR_UI.roomId = 'balcony';
    else if (view.sel?.kind === 'item') {
      const item = findItem(view.sel.id);
      EDITOR_UI.roomId = item && inBalcony(item.x, item.z) ? 'balcony' : item && roomAtPt(item.x, item.z)?.id;
    } else if (view.mode !== 'walk' || view.sel) EDITOR_UI.roomId = null;
  }
  if (!rooms.some(room => room.id === EDITOR_UI.roomId)) EDITOR_UI.roomId = experience ? rooms[0]?.id : null;
  const blocked = FILM.on || COMPARE.on;
  const drawerOpen = EDITOR_UI.drawerOpen && !experience;
  document.body.dataset.editorMode = EDITOR_UI.mode;
  document.body.dataset.editorDrawer = curTab;
  editorSetClass(document.body, 'editor-drawer-closed', !drawerOpen);
  const left = $('#left');
  left.inert = !drawerOpen || blocked;
  left.setAttribute('aria-hidden', String(!drawerOpen || blocked));
  editorSetClass(left, 'open', drawerOpen);
  const inspectorBlocked = experience || blocked || (matchMedia('(max-width:860px)').matches && drawerOpen);
  insp.inert = inspectorBlocked || insp.hidden;
  insp.setAttribute('aria-hidden', String(inspectorBlocked || insp.hidden));
  insp.toggleAttribute('data-editor-obscured', inspectorBlocked);

  const overview = !experience && view.mode === '3d' && !view.sel && view.tool === 'select' && !placing;
  for (const [id, active] of [['#editorPlanBtn', !experience], ['#editorExperienceBtn', experience], ['#editorOverviewBtn', overview]]) {
    const button = $(id);
    if (!button) continue;
    editorSetClass(button, 'on', active);
    button.setAttribute('aria-pressed', String(active));
  }
  for (const button of $$('#viewSeg button[data-view]')) button.setAttribute('aria-pressed', String(view.mode === button.dataset.view));
  const titles = { rooms: 'Rommene', furnish: 'Møbler', build: 'Rom og lys', listing: 'Boligen' };
  const drawerTitle = $('#editorDrawerTitle');
  if (drawerTitle) drawerTitle.textContent = titles[curTab] || titles.rooms;
  const drawerButton = $('#editorDrawerBtn');
  if (drawerButton) {
    drawerButton.setAttribute('aria-expanded', String(drawerOpen));
    drawerButton.setAttribute('aria-label', `${drawerOpen ? 'Lukk' : 'Åpne'} ${titles[curTab]?.toLocaleLowerCase('nb-NO') || 'sidepanel'}`);
    const label = $('span', drawerButton);
    if (label) label.textContent = curTab === 'rooms' ? 'Rom' : titles[curTab];
  }
  $('#menuBtn')?.setAttribute('aria-expanded', String(drawerOpen));

  for (const button of $$('[data-room], [data-balc]', left)) {
    const active = (button.dataset.room || 'balcony') === EDITOR_UI.roomId;
    editorSetClass(button, 'on', active);
    button.setAttribute('aria-current', String(active));
  }

  const selected = rooms.find(room => room.id === EDITOR_UI.roomId);
  const badge = $('#editorRoomBadge');
  if (badge) {
    const rimLabel = EDITOR_UI.evening && view.mode === '3d' && view.sel?.kind === 'room' && state.settings.labels;
    badge.hidden = !selected || blocked || (!experience && !rimLabel && (view.mode !== 'walk' || !!view.sel));
    if (selected) {
      const index = rooms.indexOf(selected) + 1;
      const number = String(index).padStart(2, '0');
      const area = `${selected.area.toLocaleString('nb-NO', { maximumFractionDigits: 1 })} m²`;
      if (experience) badge.innerHTML = `<span>${number} / ${esc(area)}</span><strong>${esc(selected.name)}</strong>`;
      else badge.textContent = `${number} / ${selected.name} · ${area}`;
      badge.setAttribute('aria-label', `Rediger ${selected.name}`);
    }
  }
  const chapters = $('#editorChapterBar');
  if (chapters) {
    chapters.hidden = !experience || blocked || !rooms.length;
    const signature = rooms.map(room => `${room.id}:${room.name}`).join('|');
    if (signature !== EDITOR_UI.chapterSignature) {
      EDITOR_UI.chapterSignature = signature;
      const fragment = document.createDocumentFragment();
      for (const [index, room] of rooms.entries()) {
        const button = document.createElement('button');
        button.type = 'button'; button.dataset.editorRoom = room.id;
        button.setAttribute('aria-label', `Opplev ${room.name}`);
        const number = document.createElement('span');
        number.className = 'editor-chapter-number'; number.textContent = String(index + 1).padStart(2, '0');
        const label = document.createElement('b');
        label.className = 'editor-chapter-label'; label.textContent = room.name;
        button.append(number, label); fragment.append(button);
      }
      chapters.replaceChildren(fragment);
    }
    for (const button of $$('[data-editor-room]', chapters)) {
      const active = button.dataset.editorRoom === EDITOR_UI.roomId;
      editorSetClass(button, 'on', active);
      button.setAttribute('aria-current', String(active));
    }
  }
  editorApplyViewport();
}

function editorOpenDrawer(focus = false) {
  if (!EDITOR_UI) return;
  if (EDITOR_UI.mode === 'experience') editorSetMode('edit');
  EDITOR_UI.drawerOpen = true;
  editorSync();
  if (focus) $('#editorDrawerClose')?.focus({ preventScroll: true });
}

function editorCloseDrawer(focus = false) {
  if (!EDITOR_UI) return;
  EDITOR_UI.drawerOpen = false;
  editorSync();
  if (focus) $('#editorDrawerBtn')?.focus({ preventScroll: true });
}

function editorToggleDrawer() {
  if (!EDITOR_UI) return;
  if (EDITOR_UI.mode === 'experience' || !EDITOR_UI.drawerOpen) editorOpenDrawer(true);
  else editorCloseDrawer(true);
}

function editorCloseDrawerOnMobile() {
  if (EDITOR_UI && matchMedia('(max-width:860px)').matches) editorCloseDrawer();
}

function editorCloseMenus() {
  closeToolsMenu();
  $('#designsMenu').hidden = true;
  $('#viewsMenu').hidden = true;
}

function editorSnapshot() {
  return {
    mode: view.mode, underlay: view.underlay, selection: view.sel ? { ...view.sel } : null, roomId: EDITOR_UI.roomId,
    designId: activeDesign()?.id,
    drawerOpen: EDITOR_UI.drawerOpen,
    position: persp.position.toArray(), target: controls.target.toArray(),
    orthoPosition: ortho.position.toArray(), zoom: ortho.zoom,
    walk: { pos: [...walk.pos], yaw: walk.yaw, pitch: walk.pitch },
  };
}

function editorRestore(saved) {
  EDITOR_UI.roomId = saved.roomId;
  view.underlay = saved.underlay;
  setView(saved.mode);
  walkStop();
  walk.pos = [...saved.walk.pos]; walk.yaw = saved.walk.yaw; walk.pitch = saved.walk.pitch;
  if (saved.mode === 'plan') {
    ortho.position.fromArray(saved.orthoPosition); ortho.zoom = saved.zoom;
    controls.target.fromArray(saved.target); controls.apply(); ortho.updateProjectionMatrix();
  } else {
    persp.position.fromArray(saved.position); controls.target.fromArray(saved.target);
    controls.update();
  }
  view.sel = saved.designId === activeDesign()?.id ? saved.selection : null;
  validSel();
  select(view.sel);
  EDITOR_UI.drawerOpen = saved.drawerOpen;
  markDirty();
}

function editorRoomCamera(id) {
  return CAMERA_VIEWS.find(v => v.mode === 'walk' && v.roomId === id);
}

function editorFocusRoom(id, options = {}) {
  if (!EDITOR_UI || !editorLocations().some(room => room.id === id)) return false;
  EDITOR_UI.overviewPending = false;
  if (FILM.on) filmStop();
  if (COMPARE.on) compareClose();
  editorCloseMenus();
  EDITOR_UI.roomId = id;
  setTool('select');
  editorCloseDrawerOnMobile();
  if (EDITOR_UI.mode === 'experience' || view.mode === 'walk') {
    const preset = editorRoomCamera(id);
    if (preset) goCameraView(preset); else goToRoom(id);
    editorNavigatedRoom(id);
  } else {
    select(editorLocationSelection(id));
    if (view.mode === '3d' && options.wide) editorFitApartment();
    else frameRoom(id);
  }
  editorSync();
  if (options.focus) {
    const root = EDITOR_UI.mode === 'experience' ? $('#editorChapterBar') : $('#left');
    const button = $$('[data-room], [data-balc], [data-editor-room]', root).find(el => (el.dataset.room || el.dataset.editorRoom || 'balcony') === id);
    if (button && !root.inert && !root.hidden && (EDITOR_UI.mode === 'experience' || EDITOR_UI.drawerOpen)) button.focus({ preventScroll: true });
    else canvas.focus({ preventScroll: true });
  } else if (matchMedia('(max-width:860px)').matches) canvas.focus({ preventScroll: true });
  return true;
}

// Walk mode keeps the room badge available without covering the view with an inspector.
function editorNavigatedRoom(id) {
  if (!EDITOR_UI || !editorLocations().some(room => room.id === id)) return;
  EDITOR_UI.roomId = id;
  if (view.mode === 'walk' && view.sel) select(null);
  else editorSync();
}

function editorSetMode(mode, options = {}) {
  if (!EDITOR_UI || !['edit', 'experience'].includes(mode) || mode === EDITOR_UI.mode) return;
  EDITOR_UI.overviewPending = false;
  if (FILM.on) filmStop();
  if (COMPARE.on) compareClose();
  editorCloseMenus();
  closeWelcome(false);
  if (mode === 'experience') {
    editorSync();
    EDITOR_UI.saved = editorSnapshot();
    EDITOR_UI.mode = mode;
    EDITOR_UI.drawerOpen = false;
    setTool('select');
    select(null);
    editorSync();
    if (EDITOR_UI.roomId) editorFocusRoom(EDITOR_UI.roomId);
  } else {
    const saved = EDITOR_UI.saved;
    EDITOR_UI.saved = null;
    EDITOR_UI.mode = mode;
    if (saved && options.restore !== false) editorRestore(saved);
    else {
      EDITOR_UI.drawerOpen = !matchMedia('(max-width:860px)').matches;
      if (EDITOR_UI.roomId) select(editorLocationSelection(EDITOR_UI.roomId));
    }
    editorSync();
  }
  onResize();
}

$('#editorPlanBtn')?.addEventListener('click', () => editorSetMode('edit'));
$('#editorExperienceBtn')?.addEventListener('click', () => editorSetMode('experience'));
$('#studioLightBtn').addEventListener('click', () => {
  EDITOR_UI.evening = !EDITOR_UI.evening;
  LS.set('msv11c.studioEvening', EDITOR_UI.evening ? '1' : '0');
  editorSync();
  refreshSelection();
});
$('#editorDrawerBtn')?.addEventListener('click', editorToggleDrawer);
$('#editorDrawerClose')?.addEventListener('click', () => editorCloseDrawer(true));
$('#editorRoomBadge')?.addEventListener('click', () => {
  const id = EDITOR_UI.roomId;
  if (EDITOR_UI.mode === 'experience') editorSetMode('edit', { restore: false });
  setView('3d');
  if (id) editorFocusRoom(id);
});
$('#editorChapterBar')?.addEventListener('click', e => {
  const button = e.target.closest('[data-editor-room]');
  if (button) editorFocusRoom(button.dataset.editorRoom, { focus: e.detail === 0 });
});

function editorResetPlan() {
  editorCloseDrawerOnMobile();
  select(null);
  ortho.zoom = 1; controls.target.set(4.4, 0, 3.0); controls.apply();
}

function editorZoom(factor, cx, cy) {
  if (!Number.isFinite(factor) || factor <= 0 || view.mode === 'walk') return;
  let cr;
  if (cx === undefined) {
    const area = editorCanvasArea();
    if (area) {
      cr = area.cr;
      cx = cr.left + (area.x0 + area.x1) / 2;
      cy = cr.top + (area.y0 + area.y1) / 2;
    }
  }
  if (view.mode === 'plan') controls.zoomBy(factor,cx,cy);
  else {
    const offset = persp.position.clone().sub(controls.target);
    const distance = offset.length(), next = clamp(distance / factor, controls.minDistance, controls.maxDistance);
    if (cx !== undefined && next !== distance) {
      cr ||= canvas.getBoundingClientRect();
      // Slide along the ground so the floor point under the pinch stays
      // under it, without changing the orbit pivot height or tilt.
      const nx = 2 * (cx - cr.left) / cr.width - 1, ny = 1 - 2 * (cy - cr.top) / cr.height;
      const tanY = Math.tan(persp.fov * DEG / 2);
      const ray = new THREE.Vector3(nx * tanY * persp.aspect, ny * tanY, -1).applyQuaternion(persp.quaternion);
      const shift = offset.clone().multiplyScalar(1 - next / distance);
      if (ray.y < -.08) {
        shift.addScaledVector(ray, -shift.y / ray.y);
        controls.target.add(shift);
      }
    }
    persp.position.copy(controls.target).add(offset.setLength(next));
    controls.update();
  }
  markDirty();
}
$('#zoomIn').onclick = () => editorZoom(1.24);
$('#zoomOut').onclick = () => editorZoom(1 / 1.24);
$('#zoomFit').onclick = () => {
  const room = view.sel?.kind === 'balcony' ? 'balcony' : view.sel?.kind === 'room' ? view.sel.id : null;
  if (view.mode === '3d') editorFitApartment();
  else if (room) frameRoom(room);
  else if (view.mode === 'plan') editorResetPlan();
  markDirty();
};
function editorSelectLabel(e) {
  const id = e.target.closest('[data-room-label]')?.dataset.roomLabel;
  if (!id || (e.type === 'keydown' && !['Enter', ' '].includes(e.key))) return;
  e.preventDefault(); e.stopPropagation();
  editorFocusRoom(id, { focus: e.type === 'keydown' });
}
labelsEl.addEventListener('click', editorSelectLabel);
labelsEl.addEventListener('keydown', editorSelectLabel);

// Tabs stay keyboard-operable while the walk shortcut handler is active.
$('#left .tabs')?.addEventListener('keydown', e => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  const tabs = $$('.tabs button[data-tab]'), current = tabs.indexOf(e.target);
  if (current < 0) return;
  e.preventDefault(); e.stopPropagation();
  const index = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (current + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
  openTab(tabs[index].dataset.tab); tabs[index].focus();
});

document.addEventListener('click', e => {
  if (e.target.closest('#editorOverviewBtn')) {
    editorFrameOverview();
    if (e.detail === 0) (EDITOR_UI.drawerOpen ? $('#editorOverviewBtn') : canvas)?.focus({ preventScroll: true });
    return;
  }
  const modeButton = e.target.closest('#viewSeg button[data-view]');
  if (modeButton && EDITOR_UI.mode === 'experience' && modeButton.dataset.view !== 'walk') editorSetMode('edit', { restore: false });
  if (modeButton?.dataset.view === '3d') editorFrameOverview();
  if (modeButton?.dataset.view === 'plan' && matchMedia('(max-width:860px)').matches) editorResetPlan();
  if (modeButton?.dataset.view === 'walk') {
    editorCloseDrawerOnMobile();
    const preset = editorRoomCamera(EDITOR_UI.roomId);
    if (preset) {
      goCameraView(preset);
      editorNavigatedRoom(preset.roomId);
    } else select(null);
  }
  const cameraButton = e.target.closest('#viewsMenu [data-camv]');
  if (!cameraButton) return;
  const preset = CAMERA_VIEWS[Number(cameraButton.dataset.camv)];
  if (!preset) return;
  editorCloseDrawerOnMobile();
  if (preset.roomId) editorNavigatedRoom(preset.roomId);
  else {
    if (EDITOR_UI.mode === 'experience' && preset.mode !== 'walk') editorSetMode('edit', { restore: false });
    if (preset.mode === '3d') editorFrameOverview();
    if (preset.mode === 'plan') editorResetPlan();
  }
});

const guidePicker = $('.guide-picker');
for (const event of ['pointerdown', 'focusin']) document.addEventListener(event, e => {
  if (guidePicker.open && !guidePicker.contains(e.target)) guidePicker.open = false;
});

// Experience is a view, so a clicked object must not leave a hidden editable selection.
canvas.addEventListener('pointerup', () => {
  if (EDITOR_UI.mode === 'experience' && view.sel) select(null);
});

addEventListener('keydown', e => {
  if (guidePicker.open && e.key === 'Escape') {
    e.preventDefault(); e.stopImmediatePropagation();
    guidePicker.open = false; $('#guideLink').focus(); return;
  }
  if (FILM.on || COMPARE.on || !$('#modal').hidden || !$('#lightbox').hidden || !$('#welcomeCard').hidden) return;
  if (e.key === 'Escape') {
    if (!$('#toolsMenu').hidden || !$('#viewsMenu').hidden || !$('#designsMenu').hidden) return;
    if (EDITOR_UI.mode === 'experience') {
      e.preventDefault(); e.stopImmediatePropagation();
      editorSetMode('edit'); $('#editorExperienceBtn')?.focus({ preventScroll: true });
    } else if (EDITOR_UI.drawerOpen && !ptr.down && !panMode && !view.sel && !placing && view.tool === 'select') {
      e.preventDefault(); e.stopImmediatePropagation(); editorCloseDrawer(true);
    }
    return;
  }
  if (EDITOR_UI.mode !== 'experience' || typing()) return;
  const key = e.key.toLocaleLowerCase(), modifier = e.ctrlKey || e.metaKey;
  if (['delete', 'backspace'].includes(key) || (modifier && ['d', 'z', 'y'].includes(key)) || (!modifier && ['v', 't', 'm', 'l', 'f', 'k', 'g', '1', '2'].includes(key))) {
    e.preventDefault(); e.stopImmediatePropagation();
  }
}, true);

matchMedia('(max-width:860px)').addEventListener('change', e => {
  if (EDITOR_UI.mode !== 'edit') return;
  EDITOR_UI.drawerOpen = !e.matches;
  editorSync();
  requestAnimationFrame(() => {
    if (view.tool !== 'select' || FILM.on || COMPARE.on) return;
    if (placing) return editorRevealItem(placing.item);
    if (view.sel?.kind === 'item') return editorRevealItem(findItem(view.sel.id));
    const room = view.sel?.kind === 'room' ? view.sel.id : view.sel?.kind === 'balcony' ? 'balcony' : null;
    if (room && (view.mode === 'plan' || view.mode === '3d')) frameRoom(room);
    else if (view.mode === '3d' && !view.sel) editorFitApartment();
  });
});
new MutationObserver(() => {
  const signature = `${document.body.classList.contains('filming')}:${document.body.classList.contains('comparing')}`;
  if (signature === EDITOR_UI.transientSignature) return;
  EDITOR_UI.transientSignature = signature; editorSync();
}).observe(document.body, { attributes: true, attributeFilter: ['class'] });

editorSync();
Object.assign(window.__planner, {
  editor: { get mode() { return EDITOR_UI.mode; }, get roomId() { return EDITOR_UI.roomId; }, get drawerOpen() { return EDITOR_UI.drawerOpen; }, setMode: editorSetMode, focusRoom: editorFocusRoom, frameOverview: editorFrameOverview, openDrawer: editorOpenDrawer, closeDrawer: editorCloseDrawer },
});
