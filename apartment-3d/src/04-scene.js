// ---------- renderer, scene, lights ----------
let state = null;
const view = { mode: '3d', tool: 'select', low: false, sel: null, underlay: false, furniture: true, lock: false, clearances: true };
const canvas = $('#c'), stage = $('#stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#e6ebe9', 260, 1900);
const ENV_MAPS = { fallback: null, warm: null, day: null };
const AO_MAPS = { floor: null, ceil: null }, AO_MATS = new Map();
{ const pm = new THREE.PMREMGenerator(renderer); ENV_MAPS.fallback = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture; scene.environment = ENV_MAPS.fallback; pm.dispose(); }
function syncEnvMap() {
  const S = state?.settings;
  const isWarm = warmth > 0.30 || (S?.lamps && (S.hour >= 17.5 || S.hour <= 7.5));
  const target = (isWarm ? ENV_MAPS.warm : ENV_MAPS.day) || ENV_MAPS.warm || ENV_MAPS.day || ENV_MAPS.fallback;
  if (target && scene.environment !== target) {
    scene.environment = target;
    if (typeof compareSyncLights === 'function') compareSyncLights();
  }
}
function initEnvMaps() {
  if (!['http:', 'https:'].includes(location.protocol) || window.claude?.use) return;
  const rgbe = new RGBELoader();
  const loadHdr = file => new Promise(res => rgbe.load('env/' + file, tex => res(tex), undefined, () => res(null)));
  Promise.all([loadHdr('hotel_warm.hdr'), loadHdr('daylight_nordic.hdr')]).then(([tWarm, tDay]) => {
    if (!tWarm && !tDay) return;
    const pm = new THREE.PMREMGenerator(renderer);
    pm.compileEquirectangularShader();
    if (tWarm) { ENV_MAPS.warm = pm.fromEquirectangular(tWarm).texture; tWarm.dispose(); }
    if (tDay) { ENV_MAPS.day = pm.fromEquirectangular(tDay).texture; tDay.dispose(); }
    pm.dispose();
    PERF.push(['hdri', (tWarm ? 1 : 0) + (tDay ? 1 : 0)]);
    syncEnvMap(); markDirty();
  });
  const tl = new THREE.TextureLoader();
  const loadAo = (key, file) => new Promise(res => {
    tl.load('lightmaps/' + file, tex => {
      tex.colorSpace = THREE.NoColorSpace;
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = Math.min(4, maxAniso);
      AO_MAPS[key] = tex;
      AO_MATS.clear();
      res(true);
    }, undefined, () => res(false));
  });
  Promise.all([loadAo('floor', 'floor_ao.webp'), loadAo('ceil', 'ceil_ao.webp')]).then(r => {
    if (r.some(Boolean)) { PERF.push(['lightmaps', r.filter(Boolean).length]); if (state) { buildFloors(); markDirty(); } }
  });
}
const groups = {};
for (const k of ['walls', 'openings', 'trim', 'floors', 'ceil', 'struct', 'roof', 'context', 'items', 'planGuides', 'helpers', 'lamps']) { groups[k] = new THREE.Group(); scene.add(groups[k]); }
const persp = new THREE.PerspectiveCamera(50, 1, 0.05, 4000);
const ortho = new THREE.OrthographicCamera(-10, 10, 10, -10, -100, 300);
ortho.up.set(0, 0, -1);
let camera = persp;
const CENTER = new THREE.Vector3(4.4, 0.5, 3.2);
persp.position.set(10.8, 10.5, 13.2);

const hemi = new THREE.HemisphereLight('#eef3f6', '#d6cdbd', 1.1);
const amb = new THREE.AmbientLight('#ffffff', 0.35);
const sun = new THREE.DirectionalLight('#fff3e0', 2.6);
const QUALITY = { high: (() => { try { const v = localStorage.getItem('msv11c.hq'); return v ? v === '1' : !matchMedia('(pointer: coarse)').matches; } catch { return true; } })() };
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 90 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
sun.target.position.set(4.4, 0, 3.2);
scene.add(hemi, amb, sun, sun.target);

// ambient occlusion (soft contact shadows in corners, under furniture) + 4x MSAA, through an effect composer
// Photographic filmic S-curve contrast, subtle rich vibrance & 24mm architectural lens vignette
const GRADE_SHADER = {
  uniforms: { tDiffuse: { value: null }, uContrast: { value: 0.16 }, uSat: { value: 1.12 }, uVig: { value: 0.17 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uContrast; uniform float uSat; uniform float uVig; varying vec2 vUv;
    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 c = tex.rgb;
      // Subtle photographic S-curve for deeper blacks & crisp warm highlights
      vec3 sc = c * c * (3.0 - 2.0 * c);
      c = mix(c, sc, uContrast);
      // Gentle vibrance/saturation lift (preserves skin/linen neutrality while enriching walnut & brass)
      float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(luma), c, uSat);
      // Natural 24mm architectural lens vignette
      vec2 p = (vUv - 0.5) * vec2(1.18, 1.0);
      float vig = smoothstep(0.95, 0.28, length(p));
      c *= mix(1.0 - uVig, 1.0, vig);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), tex.a);
    }`,
};
let composer = null, renderPass = null, gtao = null, bloom = null, gradePass = null;
function setupComposer() {
  const w = canvas.clientWidth || 800, h = canvas.clientHeight || 600, pr = renderer.getPixelRatio();
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: 4 }));
  renderPass = new RenderPass(scene, persp); composer.addPass(renderPass);
  gtao = new GTAOPass(scene, persp, w, h);
  gtao.updateGtaoMaterial({ radius: 0.44, distanceExponent: 1.45, thickness: 1.25, scale: 1.32, samples: 12 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 12 });
  const ov = gtao.overrideVisibility.bind(gtao);
  gtao.overrideVisibility = function () { ov(); this.scene.traverse(o => { if (o.userData.noAO || o.isLineSegments2 || (o.material && !Array.isArray(o.material) && o.material.transparent) || o.userData.env) o.visible = false; }); };
  composer.addPass(gtao);
  bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.24, 0.52, 0.92); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  gradePass = new ShaderPass(GRADE_SHADER); composer.addPass(gradePass);
}
function renderFrame(fast) {
  if (typeof compareRender === 'function' && compareRender(camera)) return;
  if (!fast && QUALITY.high && view.mode !== 'plan' && !view.underlay) {
    if (!composer) setupComposer();
    renderPass.camera = camera; gtao.camera = camera;
    bloom.enabled = (!!state.settings.shadows && warmth > 0.22) || (!!state.settings.lamps && (warmth > 0.18 || dayLevel < 0.55));
    composer.render();
  } else renderer.render(scene, camera);
}
let dirty = true;
const markDirty = () => { dirty = true; };
function clear(g) { for (const c of [...g.children]) { g.remove(c); c.traverse(o => { if (o.geometry && !o.userData?.sharedGeo) o.geometry.dispose(); }); } }
function mixHex(a, b, t) { const A = hexRgb(a), B = hexRgb(b); return rgbHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
function cssVar(n) { const v = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return /^#[0-9a-f]{6}$/i.test(v) ? v : '#cccccc'; }

// ---------- sun & 360° Norwegian Øyeren sky dome ----------
const skyCanvas = mkCanvas(1024, 512), skyTex = new THREE.CanvasTexture(skyCanvas);
skyTex.colorSpace = THREE.SRGBColorSpace; skyTex.wrapS = THREE.RepeatWrapping;
const SKY_DOME = new THREE.Mesh(
  new THREE.SphereGeometry(520, 48, 24),
  new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })
);
SKY_DOME.position.set(4.4, 2.0, 3.2); SKY_DOME.userData.env = true; SKY_DOME.userData.noAO = true; SKY_DOME.renderOrder = -10;
scene.add(SKY_DOME);
function sunPos(hour = state.settings.hour, season = state.settings.season) {
  const lat = 59.95 * DEG;
  const decl = ({ winter: -23.44, spring: 0, summer: 23.44, autumn: 0 }[season] ?? 0) * DEG;
  const noon = { winter: 12.25, spring: 12.2, summer: 13.25, autumn: 13.1 }[season] ?? 12.5;
  const H = (hour - noon) * 15 * DEG;
  const alt = Math.asin(clamp(Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(H), -1, 1));
  let az = Math.acos(clamp((Math.sin(decl) - Math.sin(alt) * Math.sin(lat)) / ((Math.cos(alt) * Math.cos(lat)) || 1e-6), -1, 1));
  if (H > 0) az = 2 * Math.PI - az;
  return { alt, az };
}
// evening time when the sun stands about 6° above the horizon (golden hour) for the chosen season
function goldenHour(season) { for (let h = 13; h < 23; h += 0.05) if (sunPos(h, season).alt < 6 * DEG) return Math.round((h - 0.05) * 4) / 4; return 19; }
let dayLevel = 1, warmth = 0;
function updateSun() {
  const S = state.settings, shadows = !!S.shadows;
  let { alt, az } = sunPos();
  if (!shadows) { alt = 50 * DEG; az = 200 * DEG; } // even, shadow-free daylight from high in the south
  const dir = new THREE.Vector3(-Math.cos(az) * Math.cos(alt), Math.sin(alt), -Math.sin(az) * Math.cos(alt)); // plan: north = -x, east = -z
  sun.position.copy(sun.target.position).addScaledVector(dir, 45);
  dayLevel = shadows ? clamp(Math.sin(alt) * 4 + 0.15, 0, 1) : 1;
  warmth = shadows && alt > -2 * DEG ? clamp(1 - (alt / DEG - 3) / 20, 0, 1) : 0;
  if (shadows) {
    sun.intensity = alt > 0 ? (2.8 + 0.5 * warmth) * clamp((alt / DEG + 1) / 3, 0, 1) : 0;
    sun.color.set(mixHex('#fff4e3', '#ff8636', warmth));
  } else { sun.intensity = 0.75; sun.color.set('#fff8ef'); }
  const eve = S.lamps && (warmth > 0.25 || dayLevel < 0.55 || S.hour >= 17.5 || S.hour <= 7.5);
  hemi.intensity = eve ? 0.11 : (0.16 + 0.56 * dayLevel) * (1 - 0.52 * warmth);
  hemi.color.set(eve ? '#ffd7ae' : mixHex('#eef5fb', '#ffd0a2', warmth));
  hemi.groundColor.set(eve ? '#22140b' : mixHex('#9a8d7b', '#3a2618', warmth));
  const ei = eve ? 0.30 : ((0.16 + 0.44 * dayLevel) * (1 - 0.45 * warmth) + (S.lamps ? 0.10 : 0));
  if (Math.abs(ei - ENV_I.v) > 0.005) {
    ENV_I.v = ei;
    for (const m of MATC.values()) m.envMapIntensity = ei;
    for (const m of AO_MATS.values()) m.envMapIntensity = ei;
  }
  amb.intensity = eve ? 0.018 : ((0.05 + 0.08 * dayLevel) * (1 - 0.55 * warmth) + (S.lamps ? 0.04 : 0));
  renderer.toneMappingExposure = eve ? 1.12 : (1.04 + 0.08 * warmth);
  const wantShadow = shadows && view.mode !== 'plan' && sun.intensity > 0.05;
  if (sun.castShadow !== wantShadow) sun.castShadow = wantShadow;
  const sb = $('#sunBtn'); if (sb) { sb.classList.toggle('on', shadows); sb.setAttribute('aria-pressed', shadows); }
  renderer.shadowMap.needsUpdate = true;
  syncEnvMap(); updateSky(); buildLamps(); buildRays();
  if (typeof compareSyncLights === 'function') compareSyncLights();
  markDirty();
}
function updateSky() {
  const g = skyCanvas.getContext('2d'), W = 1024, H = 512, hy = 274;
  const eve = warmth > 0.25 || dayLevel < 0.45, night = clamp(1 - dayLevel, 0, 1);
  // Crisp Nordic twilight (cobalt zenith -> coral-gold horizon) vs vivid sunny Nordic blue sky
  const zenith = eve ? mixHex('#182a4c', '#0b1222', night * 0.55) : '#3874c2';
  const mid = eve ? mixHex('#5d658a', '#1b2640', night * 0.55) : '#7fb4e6';
  const hor = eve ? mixHex('#e8995e', '#45343c', night * 0.65) : '#d4e8f8';
  const gr = g.createLinearGradient(0, 0, 0, hy);
  gr.addColorStop(0, zenith); gr.addColorStop(0.54, mid); gr.addColorStop(0.84, eve ? mixHex(mid, hor, 0.72) : '#b5d6f2'); gr.addColorStop(1, hor);
  g.fillStyle = gr; g.fillRect(0, 0, W, hy + 4);

  // Soft sunlit Nordic cumulus / evening wispy clouds
  const R = rng(eve ? 88 : 42);
  for (let i = 0; i < 42; i++) {
    const cx = R() * W, cy = 45 + R() * (hy - 95), rw = 40 + R() * 110, rh = 7 + R() * 18;
    const cCol = eve ? (cy > hy - 85 ? 'rgba(255,196,136,0.32)' : 'rgba(180,165,195,0.18)') : 'rgba(255,255,255,0.56)';
    for (const ox of [-W, 0, W]) {
      const cg = g.createRadialGradient(cx + ox, cy, rh * 0.1, cx + ox, cy, rw);
      cg.addColorStop(0, cCol); cg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = cg; g.save(); g.translate(cx + ox, cy); g.scale(1, rh / rw); g.beginPath(); g.arc(0, 0, rw, 0, 7); g.fill(); g.restore();
    }
  }

  // Lower hemisphere: Øyeren water shimmer + dark pine forested valley below horizon
  const gnd = g.createLinearGradient(0, hy - 4, 0, H);
  gnd.addColorStop(0, eve ? '#485974' : '#6192b8');
  gnd.addColorStop(0.18, eve ? '#2c3d52' : '#4a7ba0');
  gnd.addColorStop(0.45, eve ? '#1f2b24' : '#3a5738');
  gnd.addColorStop(1, eve ? '#141c17' : '#2a3f27');
  g.fillStyle = gnd; g.fillRect(0, hy - 4, W, H - hy + 4);

  // Layered Norwegian mountain & forested ridge silhouettes rising cleanly into window view!
  const ridge = (y0, amp, freq, col, ph) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, hy + 18);
    for (let x = 0; x <= W; x += 4) {
      const a = (x / W) * Math.PI * 2;
      const h = (Math.sin(a * freq + ph) * 0.5 + Math.sin(a * freq * 2.1 + ph * 1.6) * 0.32 + Math.sin(a * freq * 5.3 + ph * 2.7) * 0.18) * 0.5 + 0.5;
      g.lineTo(x, y0 - amp * h);
    }
    g.lineTo(W, hy + 18); g.closePath(); g.fill();
  };
  ridge(hy - 6, 36, 3, eve ? '#394761' : '#7496b2', 0.4);
  ridge(hy + 2, 26, 5, eve ? '#273540' : '#4c7058', 2.0);
  ridge(hy + 12, 16, 9, eve ? '#1a2720' : '#355336', 4.1);

  // Subtle warm twilight reflection band on Øyeren lake + distant cozy shoreline lights at dusk
  if (eve) {
    const ref = g.createLinearGradient(0, hy + 8, 0, hy + 48);
    ref.addColorStop(0, 'rgba(244,174,114,0.40)'); ref.addColorStop(1, 'rgba(244,174,114,0)');
    g.fillStyle = ref; g.fillRect(0, hy + 8, W, 40);
    for (let i = 0; i < 75; i++) {
      g.fillStyle = R() < 0.7 ? 'rgba(255,214,142,0.82)' : 'rgba(255,244,210,0.60)';
      g.fillRect(R() * W, hy + 4 + R() * 14, 1.8 + R() * 1.6, 1.6);
    }
  }
  skyTex.needsUpdate = true;
  SKY_DOME.visible = view.mode !== 'plan' && !view.underlay;
  scene.background = view.underlay ? null : new THREE.Color(eve ? '#1b2638' : '#b7d6ee');
  scene.fog.color.set(eve ? '#2d3748' : '#c8dff2');
  markDirty();
}
function buildLamps() {
  clear(groups.lamps);
  if (!state.settings.lamps) return;
  let n = 0, hasKitchenUpper = false;
  for (const it of state.items) {
    if (it.type === 'upper' && it.x < 3.6 && it.z < 2.25) hasKitchenUpper = true;
    const d = CAT[it.type]; if (!itemShown(it)) continue;
    const rad = (it.rot || 0) * DEG, fx = Math.sin(rad), fz = Math.cos(rad);
    const rx = Math.cos(rad), rz = -Math.sin(rad);
    if (it.type === 'display' && n < 16) {
      // Warm amber spill from lit walnut shelving & bar cabinet onto nearby sofa & walls
      const l = new THREE.PointLight('#ffbb62', 1.45, 3.0, 2.0);
      l.position.set(it.x + fx * 0.28, 1.48, it.z + fz * 0.28);
      groups.lamps.add(l); n++; continue;
    }
    if (!d?.lamp || n >= 16) continue;
    if (it.type === 'walnut_wall') {
      // Two evenly spaced 2850K indirect top-halo point lights bathing the entire 3.30 m Marrakesh band & ceiling
      const span = Math.min(1.05, it.w * 0.30);
      for (const s of [-1, 1]) {
        if (n >= 16) break;
        const l = new THREE.PointLight('#ffbd62', 2.2, 3.8, 2.0);
        l.position.set(it.x + fx * 0.20 + rx * s * span, (it.y || 0) + it.h + 0.08, it.z + fz * 0.20 + rz * s * span);
        groups.lamps.add(l); n++;
      }
      continue;
    }
    let lx = it.x, ly, lz = it.z;
    let col = '#ffd08e', inten = d.lampI ?? (d.hang ? 4.8 : 2.2), range = d.lampR ?? (d.hang ? 6.0 : 3.6), decay = 2.0;
    if (it.type === 'sconce') {
      lx = it.x + fx * 0.16; lz = it.z + fz * 0.16; ly = (it.y || 0) + it.h * 0.60;
      col = '#ffba64'; inten = 2.1; range = 3.6;
    } else if (it.type === 'tablelamp' || it.type === 'lamp_ceramic') {
      lx = it.x; lz = it.z; ly = (it.y || 0) + it.h * 0.72;
      col = '#ffc272'; inten = 2.0; range = 3.4;
    } else {
      ly = d.hang ? ceilAt(it.x, it.z) - (roomAtPt(it.x, it.z)?.drop || 0) - it.h - 0.08 : (it.y || 0) + it.h * 0.85;
    }
    const l = new THREE.PointLight(col, inten, range, decay);
    l.position.set(lx, ly, lz);
    groups.lamps.add(l); n++;
  }
  if (hasKitchenUpper && n < 16) {
    // Rich warm under-cabinet LED wash across the U-shaped kitchen white quartz & vertical tiles
    const kl = new THREE.PointLight('#ffd08a', 2.1, 3.8, 2.0);
    kl.position.set(1.15, 1.32, 1.12);
    groups.lamps.add(kl);
  }
}
// ---------- light rays through the windows (soft additive volumes from each sunlit pane to the floor or the far wall) ----------
const RAY_MAT = new THREE.ShaderMaterial({
  uniforms: { uColor: { value: new THREE.Color('#ffc27a') }, uStrength: { value: 0.3 } },
  vertexShader: 'attribute vec2 rayUv; varying vec2 vR; void main() { vR = rayUv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 uColor; uniform float uStrength; varying vec2 vR;
    float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
    void main() {
      float edge = pow(sin(3.14159 * clamp(vR.x, 0.0, 1.0)), 2.4);
      float fall = pow(1.0 - clamp(vR.y, 0.0, 1.0), 1.6) * smoothstep(0.0, 0.14, vR.y);
      float dust = 0.7 + 0.3 * n(vec2(vR.x * 16.0, vR.y * 3.0)) + 0.15 * step(0.985, h(floor(vec2(vR.x * 90.0, vR.y * 140.0))));
      gl_FragColor = vec4(uColor * uStrength * edge * fall * dust, 1.0);
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});
const RAYS = new THREE.Group(); RAYS.userData.noAO = true; scene.add(RAYS);
function buildRays() {
  clear(RAYS);
  const S = state.settings;
  if (!S.shadows || view.mode === 'plan' || view.low || !sun.castShadow || !state.walls) return;
  const D = sun.target.position.clone().sub(sun.position).normalize(); // direction the light travels
  if (D.y > -0.01) return;
  RAY_MAT.uniforms.uColor.value.set(mixHex('#fff1d6', '#ffa458', warmth));
  RAY_MAT.uniforms.uStrength.value = 0.07 + 0.13 * warmth;
  const hd = norm([D.x, D.z]), hl = Math.hypot(D.x, D.z);
  for (const w of state.walls) {
    const { d, n } = wallFrame(w), ht = w.t / 2;
    for (const o of w.openings || []) {
      if (o.type !== 'window' && o.type !== 'balcony') continue;
      const c = add(w.a, mul(d, o.pos)), pA = add(c, mul(n, ht + 0.1)), pB = add(c, mul(n, -(ht + 0.1)));
      const rA = roomAtPt(pA[0], pA[1]), rB = roomAtPt(pB[0], pB[1]); if (!!rA === !!rB) continue;
      const s = rA ? 1 : -1, nIn = [n[0] * s, n[1] * s], facing = D.x * nIn[0] + D.z * nIn[1]; if (facing <= 0.03) continue;
      const gw = o.type === 'balcony' ? o.w - 0.24 : o.w - 0.16, y0 = o.type === 'balcony' ? 0.25 : (o.sill || 0) + 0.1, y1 = (o.sill || 0) + o.h - 0.12;
      const base = add(c, mul(nIn, ht));
      let wd = 9; for (const w2 of state.walls) { if (w2 === w || w2.open) continue; const ii = segInter(base, add(base, mul(hd, 20)), w2.a, w2.b); if (ii && ii[0] > 0 && ii[1] >= 0 && ii[1] <= 1) wd = Math.min(wd, ii[0] * 20 - w2.t / 2); }
      const tWall = wd / Math.max(hl, 1e-3);
      const near = [[-gw / 2, y0], [gw / 2, y0], [gw / 2, y1], [-gw / 2, y1]].map(([u, y]) => new THREE.Vector3(base[0] + d[0] * u, y, base[1] + d[1] * u));
      const far = near.map(p => p.clone().addScaledVector(D, Math.min(p.y / -D.y, tWall, 9)));
      const pos = [], uv = [], idx = [];
      for (let k = 0; k < 4; k++) {
        const a = near[k], b = near[(k + 1) % 4], bf = far[(k + 1) % 4], af = far[k], i0 = pos.length / 3;
        for (const [p, u, v] of [[a, 0, 0], [b, 1, 0], [bf, 1, 1], [af, 0, 1]]) { pos.push(p.x, p.y, p.z); uv.push(u, v); }
        idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('rayUv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
      const m = new THREE.Mesh(geo, RAY_MAT); m.userData.noAO = true; m.renderOrder = 5; m.frustumCulled = false; RAYS.add(m);
    }
  }
}
// ---------- furniture visibility (kitchen, bathroom, built-ins and radiators always stay) ----------
const FIXED_TYPES = new Set(['closet', 'radiator', 'box', 'column', 'backsplash']);
const isFixture = it => FIXED_TYPES.has(it.type) || ['Kitchen', 'Bath', 'Structure'].includes(CAT[it.type]?.cat);
const itemShown = it => view.furniture || isFixture(it);
function applyFurniture() { for (const it of state.items) { const o = itemObjs.get(it.id); if (o) o.visible = itemShown(it); } buildLamps(); renderer.shadowMap.needsUpdate = true; if (view.mode === 'plan') buildPlanGuides(); markDirty(); }

// ---------- environment ----------
function buildGround() {
  const cv = mkCanvas(1024, 1024), g = cv.getContext('2d'), R = rng(21);
  g.fillStyle = '#5e704c'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) { g.fillStyle = ['#6c7e54', '#526442', '#7d855b', '#495a3c', '#7c7e6e'][Math.floor(R() * 5)]; g.save(); g.translate(R() * 1024, R() * 1024); g.rotate(R() * 3); g.fillRect(-20, -12, 24 + R() * 68, 14 + R() * 34); g.restore(); }
  // Øyeren lake to the east (-z) with subtle water shimmer
  const lake = g.createLinearGradient(0, 0, 0, 320); lake.addColorStop(0, '#5a788b'); lake.addColorStop(1, '#7999ab');
  g.fillStyle = lake; g.beginPath(); g.moveTo(0, 60); for (let x = 0; x <= 1024; x += 24) g.lineTo(x, 300 + Math.sin(x / 90) * 40 + Math.sin(x / 33) * 12); g.lineTo(1024, 0); g.lineTo(0, 0); g.fill();
  g.fillStyle = '#4f6249'; g.fillRect(0, 0, 1024, 70);
  g.strokeStyle = '#8b8981'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 560); g.bezierCurveTo(300, 520, 700, 600, 1024, 540); g.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(115, 48), new THREE.MeshLambertMaterial({ map: t }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(4.4, -6.8, 3.2); ground.receiveShadow = true;

  // Layered Norwegian Fjerdingby / Øyeren forested hill panorama around the horizon
  const hcv = mkCanvas(2048, 256), hg = hcv.getContext('2d');
  hg.clearRect(0, 0, 2048, 256);
  const ridgeLayer = (yBase, amp, freq, col, seedOff) => {
    hg.fillStyle = col; hg.beginPath(); hg.moveTo(0, 256);
    for (let x = 0; x <= 2048; x += 8) {
      const a = (x / 2048) * Math.PI * 2;
      const n = Math.sin(a * freq + seedOff) * 0.5 + Math.sin(a * freq * 2.3 + seedOff * 1.7) * 0.3 + Math.sin(a * freq * 5.7 + seedOff * 3.1) * 0.2;
      hg.lineTo(x, yBase - amp * (0.5 + 0.5 * n));
    }
    hg.lineTo(2048, 256); hg.closePath(); hg.fill();
  };
  ridgeLayer(120, 64, 3, '#6e818a', 0.5);   // distant hazy blue-grey mountains across Øyeren
  ridgeLayer(162, 52, 5, '#54695c', 2.1);   // mid-distance forested ridge
  ridgeLayer(200, 38, 9, '#3e5241', 4.3);   // near pine tree silhouette line
  const ht = new THREE.CanvasTexture(hcv); ht.colorSpace = THREE.SRGBColorSpace; ht.wrapS = THREE.RepeatWrapping;
  const hills = new THREE.CylinderGeometry(1180, 1180, 145, 96, 1, true);
  const hm = new THREE.Mesh(hills, new THREE.MeshLambertMaterial({ map: ht, transparent: true, alphaTest: 0.02, side: THREE.BackSide }));
  hm.position.set(4.4, 24, 3.2);

  const env = new THREE.Group(); env.add(ground);

  // Lush Scandinavian pine & birch treetops framing windows (fog: false so foliage stays vivid through windows!)
  const RT = rng(404);
  const trunkM = new THREE.MeshLambertMaterial({ color: '#45362b', fog: false });
  const birchM = new THREE.MeshLambertMaterial({ color: '#cfc9be', fog: false });
  const pineMats = ['#233722', '#2c4228', '#1d2f1d'].map(c => new THREE.MeshLambertMaterial({ color: c, fog: false }));
  const birchMats = ['#3a552c', '#486834', '#58783e'].map(c => new THREE.MeshLambertMaterial({ color: c, fog: false }));
  const addTree = (tx, tz, scale, isBirch) => {
    const tr = new THREE.Group();
    const h = (7.2 + RT() * 3.8) * scale;
    const baseY = -6.8;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.10 * scale, 0.18 * scale, h * 0.72, 7), isBirch ? birchM : trunkM);
    trunk.position.y = baseY + h * 0.36; tr.add(trunk);
    if (isBirch) {
      const lm = birchMats[Math.floor(RT() * birchMats.length)];
      for (let k = 0; k < 4; k++) {
        const cr = new THREE.Mesh(new THREE.IcosahedronGeometry((1.05 + RT() * 0.45) * scale, 1), lm);
        cr.position.set((RT() - 0.5) * 1.1 * scale, baseY + h * (0.68 + k * 0.08), (RT() - 0.5) * 1.1 * scale);
        cr.scale.set(1.1, 0.90 + RT() * 0.2, 1.05); tr.add(cr);
      }
    } else {
      const lm = pineMats[Math.floor(RT() * pineMats.length)];
      for (let k = 0; k < 4; k++) {
        const t2 = k / 3;
        const cone = new THREE.Mesh(new THREE.ConeGeometry((1.7 - t2 * 1.0) * scale, (2.8 - t2 * 0.6) * scale, 8), lm);
        cone.position.y = baseY + h * (0.48 + t2 * 0.18); tr.add(cone);
      }
    }
    tr.position.set(tx, 0, tz);
    env.add(tr);
  };
  // West yard trees (visible through Stue & Soverom 2 windows at z = 8.42)
  for (const [tx, tz, sc, b] of [
    [11.5, 16.5, 1.05, true], [6.5, 20.5, 1.12, false], [1.5, 19.0, 1.0, true],
    [-4.0, 22.0, 1.15, false], [14.5, 23.5, 1.1, false], [8.8, 26.0, 1.2, true],
    [3.5, 28.5, 1.15, false], [17.0, 14.0, 0.95, true], [-1.5, 15.5, 0.95, false],
  ]) addTree(tx, tz, sc, b);
  // East slope treetops flanking the open Øyeren lake vista (kept clear of Spisestue center x=3..7)
  for (const [tx, tz, sc, b] of [
    [-5.5, -14.5, 0.90, true], [-1.2, -19.5, 0.85, false], [10.8, -16.5, 0.92, true],
    [14.5, -13.0, 1.0, false], [16.0, -5.5, 1.05, true], [17.0, 4.0, 1.1, false],
  ]) addTree(tx, tz, sc, b);

  env.userData.env = true; return env;
}
const ENV = buildGround(); scene.add(ENV);
let facadeM = null;
function facadeMat() {
  if (facadeM) return facadeM;
  const cv = mkCanvas(512, 256), g = cv.getContext('2d'); g.fillStyle = '#D9D4C8'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(i * 12.8, 0, 2, 256); }
  g.fillStyle = '#39434a'; g.fillRect(130, 70, 150, 110); g.fillStyle = '#f2f0ea'; g.fillRect(124, 180, 162, 8);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 4, 1 / 2.7);
  facadeM = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }); return facadeM;
}
function buildContext() {
  clear(groups.context);
  ENV.visible = view.mode !== 'plan' && !view.underlay;
  SKY_DOME.visible = ENV.visible;
  if (!state.settings.context || view.mode === 'plan') return;
  const g = groups.context, f = facadeMat(), dark = mat('#3a3d40', 0.9), con = mat('#a6a39c', 0.9);
  bx(g, 33.03, 6.55, 8.82, -24 + 33.03 / 2, -6.8, 4.21, f, { uv: true });
  bx(g, 23.8, 2.95, 8.82, -24 + 23.8 / 2, -0.25, 4.21, f, { uv: true });
  bx(g, 23.8, 0.2, 9.4, -24 + 23.8 / 2, 2.7, 4.21, dark);
  bx(g, 1.27, 2.95, 4.28, -0.2 + 1.27 / 2, -0.25, 4.34 + 4.28 / 2, con);
  for (const y of [-2.95, -5.65]) { bx(g, BALC.x1 - BALC.x0, 0.18, 2.0, (BALC.x0 + BALC.x1) / 2, y - 0.2, -1.2, con); bx(g, BALC.x1 - BALC.x0, 0.85, 0.04, (BALC.x0 + BALC.x1) / 2, y, -2.18, mat('#E7E4DC', 0.8)); }
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
}

// ---------- geometry of the apartment ----------
function ceilAt(x, z) {
  const S = state.settings; if (S.ceilMode !== 'vaulted') return S.ceilH;
  let t = (z - BUILDING.z0) / (BUILDING.z1 - BUILDING.z0); if (S.lowSide === 'west') t = 1 - t;
  return S.ceilH + (S.ceilHigh - S.ceilH) * clamp(t, 0, 1);
}
const TEMP_ROOM = { id: null, name: 'New room', floor: 'oak_honey', wall: 'paint_white', ceil: 'paint_white', drop: 0, skirt: true };
let FACES = [], OUTER = [];
function refreshFaces() {
  const a = analyzeWalls(state.walls); OUTER = a.outer;
  FACES = matchRooms(a.rooms, state.rooms).map(x => ({ face: x.face, room: x.room || TEMP_ROOM }));
}
function faceAt(x, z) { return FACES.find(f => pip([x, z], f.face.poly)) || null; }
function roomAtPt(x, z) { return faceAt(x, z)?.room || null; }
function inBalcony(x, z) { return x > BALC.x0 && x < BALC.x1 && z > BALC.z0 && z < -0.05; }

function computeExt(walls) {
  const m = new Map();
  for (const w of walls) {
    const { d } = wallFrame(w), r = { s: 0, e: 0, freeS: true, freeE: true };
    for (const end of ['a', 'b']) {
      const P = w[end]; let ext = 0, touched = false, col = false;
      for (const o of walls) {
        if (o === w || distSeg(P, o.a, o.b) >= 0.02) continue;
        touched = true;
        if (Math.abs(cross(d, wallFrame(o).d)) < 0.05) col = true; else ext = Math.max(ext, o.t / 2 - 0.002);
      }
      if (col) ext = 0;
      if (end === 'a') { r.s = ext; r.freeS = !touched; } else { r.e = ext; r.freeE = !touched; }
    }
    m.set(w.id, r);
  }
  return m;
}
function junctions(w, walls) {
  const { L } = wallFrame(w), us = [];
  for (const o of walls) {
    if (o === w) continue;
    for (const p of [o.a, o.b]) if (distSeg(p, w.a, w.b) < 0.02) us.push(projT(p, w.a, w.b) * L);
    const ii = segInter(w.a, w.b, o.a, o.b); if (ii && ii[0] > 0 && ii[0] < 1 && ii[1] > 0 && ii[1] < 1) us.push(ii[0] * L);
  }
  return us;
}
function alongBox(g, P, d, ua, ub, y0, h, off, depth, m) {
  const me = new THREE.Mesh(new THREE.BoxGeometry(ub - ua, h, depth), m), c = P((ua + ub) / 2, y0 + h / 2, off);
  me.position.set(c[0], c[1], c[2]); me.rotation.y = Math.atan2(-d[1], d[0]); g.add(me); return me;
}
let EXT = new Map();
function buildWalls() {
  clear(groups.walls); clear(groups.openings); clear(groups.trim);
  const S = state.settings, walls = state.walls.filter(w => !w.open); EXT = computeExt(walls);
  if (view.mode === 'plan') for (const w of state.walls) if (w.open) buildOpenMark(w);
  const cut = view.low ? 1.05 : Infinity;
  for (const w of walls) {
    const { L, d, n } = wallFrame(w); if (L < 0.05) continue;
    const ht = w.t / 2, e = EXT.get(w.id), u0 = -e.s, u1 = L + e.e;
    const P = (u, y, o) => [w.a[0] + d[0] * u + n[0] * o, y, w.a[1] + d[1] * u + n[1] * o];
    const topAt = u => Math.min(ceilAt(w.a[0] + d[0] * u, w.a[1] + d[1] * u), cut);
    const ops = (w.openings || []).map(o => ({ o, l: clamp(o.pos - o.w / 2, 0.01, L - 0.01), r: clamp(o.pos + o.w / 2, 0.01, L - 0.01) }))
      .filter(x => x.r - x.l > 0.1 && x.o.sill < topAt(x.o.pos) - 0.05);
    const bps = [u0, u1]; ops.forEach(x => bps.push(x.l, x.r));
    junctions(w, walls).forEach(u => { if (u > u0 + 0.01 && u < u1 - 0.01) bps.push(u); });
    const B = [...new Set(bps.map(v => Math.round(v * 1e4) / 1e4))].sort((a, b) => a - b);
    const roomSide = (u, s) => { const p = P(u, 0, s * (ht + 0.06)); return roomAtPt(p[0], p[2]); };
    const sideMat = (u, s) => w.finish?.[s > 0 ? 'A' : 'B'] || roomSide(u, s)?.wall || S.extFinish;
    const mb = new MB(), nA = [n[0], 0, n[1]], nB = [-n[0], 0, -n[1]], zones = { 1: [], '-1': [] };
    for (let i = 0; i < B.length - 1; i++) {
      const ua = B[i], ub = B[i + 1]; if (ub - ua < 1e-4) continue;
      const um = (ua + ub) / 2, op = ops.find(x => um > x.l && um < x.r), ta = topAt(ua), tb = topAt(ub);
      const mA = sideMat(um, 1), mBk = sideMat(um, -1);
      for (const s of [1, -1]) zones[s].push({ ua, ub, room: roomSide(um, s), door: !!op && op.o.sill < 0.05, op: !!op, mk: s > 0 ? mA : mBk });
      const pcs = [];
      if (!op) pcs.push([0, ta, 0, tb]);
      else {
        const sill = op.o.sill, head = sill + op.o.h;
        if (sill > 0.001) pcs.push([0, Math.min(sill, ta), 0, Math.min(sill, tb)]);
        if (head < Math.min(ta, tb) - 0.001) pcs.push([head, ta, head, tb]);
      }
      for (const [a0, a1, b0, b1] of pcs) {
        mb.quad(mA, P(ua, a0, ht), P(ub, b0, ht), P(ub, b1, ht), P(ua, a1, ht), nA, [[ua, a0], [ub, b0], [ub, b1], [ua, a1]]);
        mb.quad(mBk, P(ua, a0, -ht), P(ub, b0, -ht), P(ub, b1, -ht), P(ua, a1, -ht), nB, [[-ua, a0], [-ub, b0], [-ub, b1], [-ua, a1]]);
        mb.quad('_e', P(ua, a1, ht), P(ub, b1, ht), P(ub, b1, -ht), P(ua, a1, -ht), [0, 1, 0]);
        if (a0 > 0) mb.quad('_e', P(ua, a0, ht), P(ub, b0, ht), P(ub, b0, -ht), P(ua, a0, -ht), [0, -1, 0]);
      }
    }
    for (const x of ops) {
      const sill = x.o.sill, hl = Math.min(sill + x.o.h, topAt(x.l)), hr = Math.min(sill + x.o.h, topAt(x.r));
      if (hl > sill) mb.quad('_e', P(x.l, sill, ht), P(x.l, sill, -ht), P(x.l, hl, -ht), P(x.l, hl, ht), [d[0], 0, d[1]]);
      if (hr > sill) mb.quad('_e', P(x.r, sill, ht), P(x.r, sill, -ht), P(x.r, hr, -ht), P(x.r, hr, ht), [-d[0], 0, -d[1]]);
    }
    if (e.freeS) mb.quad('_e', P(u0, 0, ht), P(u0, 0, -ht), P(u0, topAt(u0), -ht), P(u0, topAt(u0), ht), [-d[0], 0, -d[1]]);
    if (e.freeE) mb.quad('_e', P(u1, 0, ht), P(u1, 0, -ht), P(u1, topAt(u1), -ht), P(u1, topAt(u1), ht), [d[0], 0, d[1]]);
    const mesh = mb.mesh(k => k === '_e' ? EDGE : getMat(k));
    mesh.castShadow = mesh.receiveShadow = true; mesh.userData = { kind: 'wall', wallId: w.id };
    groups.walls.add(mesh);
    if (!view.low) for (const x of ops) buildOpening(w, { d, n, ht }, x.o, roomSide(x.o.pos, 1), roomSide(x.o.pos, -1));
    buildTrim(w, { d, ht, u0, u1, es: e.s, ee: e.e }, zones, P);
  }
  renderer.shadowMap.needsUpdate = true;
}
// an open passage that only bounds two rooms: dashes on the floor in the plan view
const OPEN_MAT = new THREE.MeshBasicMaterial({ color: '#8a8f93' });
function buildOpenMark(w) {
  const { L, d } = wallFrame(w), g = new THREE.Group(), n = Math.max(2, Math.round(L / 0.16));
  for (let i = 0; i < n; i++) { const u0 = (i + 0.2) * L / n, u1 = (i + 0.8) * L / n; alongBox(g, (u, y, o) => [w.a[0] + d[0] * u, y, w.a[1] + d[1] * u], d, u0, u1, 0.01, 0.01, 0, 0.035, OPEN_MAT); }
  const hit = alongBox(g, (u, y, o) => [w.a[0] + d[0] * u, y, w.a[1] + d[1] * u], d, 0, L, 0.005, 0.02, 0, 0.14, OPEN_MAT); hit.visible = true; hit.material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  g.traverse(m => { if (m.isMesh) m.userData = { kind: 'wall', wallId: w.id, noAO: true }; });
  groups.walls.add(g);
}
// profiled moulding (skirting, cornice) extruded along a wall face; shape x = out from the wall, y = up
function profileRun(g, P, d, n, ua, ub, y0, s, shape, m) {
  const L = ub - ua; if (L < 0.01) return;
  const geo = new THREE.ExtrudeGeometry(shape, { depth: L, bevelEnabled: false, curveSegments: 8 });
  const out = new THREE.Vector3(n[0] * s, 0, n[1] * s), up = new THREE.Vector3(0, 1, 0), along = new THREE.Vector3(d[0], 0, d[1]);
  const o = s > 0 ? P(ub, y0, s * 0) : P(ua, y0, s * 0), z = s > 0 ? along.clone().negate() : along;
  const me = new THREE.Mesh(geo, m); me.matrixAutoUpdate = false; me.matrix.makeBasis(out, up, z).setPosition(o[0], o[1], o[2]); g.add(me); return me;
}
const SKIRT = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.013, 0); s.lineTo(0.013, 0.05); s.bezierCurveTo(0.013, 0.062, 0.008, 0.066, 0.004, 0.07); s.lineTo(0, 0.07); s.closePath(); return s; })();
const SKIRT_TALL = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.016, 0); s.lineTo(0.016, 0.092); s.bezierCurveTo(0.016, 0.104, 0.007, 0.104, 0.007, 0.112); s.lineTo(0.007, 0.12); s.lineTo(0, 0.12); s.closePath(); return s; })();
const CROWN = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.01, 0); s.lineTo(0.012, 0.008); s.lineTo(0.02, 0.01); s.quadraticCurveTo(0.026, 0.07, 0.084, 0.08); s.lineTo(0.088, 0.088); s.lineTo(0.1, 0.09); s.lineTo(0.1, 0.11); s.lineTo(0, 0.11); s.closePath(); return s; })();
const COVE = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.006, 0); s.quadraticCurveTo(0.008, 0.042, 0.048, 0.044); s.lineTo(0.05, 0.05); s.lineTo(0, 0.05); s.closePath(); return s; })();
function roomPaintHex(r) {
  if (!r?.wall) return null;
  if (r.wall[0] === '#') return r.wall;
  const def = MATS[r.wall];
  return def?.color || def?.o?.base || null;
}
function buildTrim(w, fr, zones, P) {
  const S = state.settings, { d, ht } = fr, n = [-d[1], d[0]], skDef = mat(S.skirting, 0.5), coDef = mat('#F3F2EE', 0.7), g = groups.trim, classic = S.trim === 'classic';
  for (const s of [1, -1]) {
    const runs = [];
    for (const z of zones[s]) {
      if (!z.room) continue;
      const last = runs[runs.length - 1];
      if (last && last.room === z.room && Math.abs(last.ub - z.ua) < 1e-4 && last.door === z.door) last.ub = z.ub; else runs.push({ ...z });
    }
    const Pf = (u, y, off) => P(u, y, s * ht + off);
    for (const r of runs) {
      const drenchHex = r.room.colorDrench ? roomPaintHex(r.room) : null;
      const sk = drenchHex ? mat(drenchHex, 0.42) : skDef;
      const co = drenchHex ? mat(drenchHex, 0.54) : coDef;
      if (r.room.skirt !== false && !r.door) profileRun(g, Pf, d, n, r.ua, r.ub, 0, s, classic ? SKIRT_TALL : SKIRT, sk);
      if (S.cornice && S.ceilMode === 'flat' && !view.low && view.mode !== 'plan' && !hasPocket(r.room, w.id)) profileRun(g, Pf, d, n, r.ua, r.ub, S.ceilH - (r.room.drop || 0) - (classic ? 0.11 : 0.05), s, classic ? CROWN : COVE, co);
    }
    // picture-frame wall panelling (room.panels: 'tall' | 'dado'), painted like the wall, between doors and windows
    if (view.low || view.mode === 'plan') continue;
    const spans = [];
    for (const z of zones[s]) { if (!z.room?.panels) continue; const last = spans[spans.length - 1]; if (!z.op && last && !last.op && last.room === z.room && last.mk === z.mk && Math.abs(last.ub - z.ua) < 1e-4) last.ub = z.ub; else spans.push({ ...z }); }
    for (const sp of spans) if (!sp.op && !MATS[sp.mk]?.gen) panelRun(g, P, d, s, ht, Math.abs(sp.ua - fr.u0) < 1e-3 ? sp.ua + 2 * fr.es : sp.ua, Math.abs(sp.ub - fr.u1) < 1e-3 ? sp.ub - 2 * fr.ee : sp.ub, S.ceilH - (sp.room.drop || 0) - (S.cornice ? (classic ? 0.11 : 0.05) : 0), sp.room.panels, mat('#' + getMat(sp.mk).color.getHexString(), 0.7), classic);
  }
  g.traverse(m => { if (m.isMesh) m.receiveShadow = true; });
}
// moulding bar along a wall face: bevelled sides (front face 40% of the base) so it shades like real trim instead of reading as dark lines
function mouldBar(g, P, d, s, ht, ua, ub, y0, h, depth, m, vertical) {
  const geo = new THREE.BoxGeometry(ub - ua, h, depth), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) if (pos.getZ(i) * s > 0) { if (vertical) pos.setX(i, pos.getX(i) * 0.4); else pos.setY(i, pos.getY(i) * 0.4); }
  geo.computeVertexNormals();
  const me = new THREE.Mesh(geo, m), c = P((ua + ub) / 2, y0 + h / 2, s * (ht + depth / 2));
  me.position.set(c[0], c[1], c[2]); me.rotation.y = Math.atan2(-d[1], d[0]); me.receiveShadow = true; g.add(me); return me;
}
function panelRun(g, P, d, s, ht, ua, ub, top, style, m, classic) {
  const bw = 0.034, dp = 0.012, m0 = 0.16, gap = 0.12, L = ub - ua - 2 * m0, sk = classic ? 0.12 : 0.07;
  if (L < 0.3) return;
  const rows = style === 'dado' ? [[sk + 0.1, 0.74], [1.02, top - 0.22]] : [[sk + 0.16, top - 0.26]];
  if (style === 'dado') mouldBar(g, P, d, s, ht, ua + 0.06, ub - 0.06, 0.86, 0.055, 0.02, m, false);
  for (const [y0, y1] of rows) {
    if (y1 - y0 < 0.25) continue;
    const n = Math.max(1, Math.round((L + gap) / ((y1 - y0 > 1 ? 0.95 : 0.75) + gap))), pw = (L - (n - 1) * gap) / n;
    for (let i = 0; i < n; i++) {
      const a = ua + m0 + i * (pw + gap), b = a + pw;
      mouldBar(g, P, d, s, ht, a, b, y0, bw, dp, m, false); mouldBar(g, P, d, s, ht, a, b, y1 - bw, bw, dp, m, false);
      mouldBar(g, P, d, s, ht, a, a + bw, y0 + bw * 0.7, y1 - y0 - bw * 1.4, dp, m, true); mouldBar(g, P, d, s, ht, b - bw, b, y0 + bw * 0.7, y1 - y0 - bw * 1.4, dp, m, true);
    }
  }
}
function buildOpening(w, fr, o, roomA, roomB) {
  const { d, ht } = fr, g = new THREE.Group();
  g.position.set(w.a[0] + d[0] * o.pos, 0, w.a[1] + d[1] * o.pos); g.rotation.y = Math.atan2(-d[1], d[0]);
  const white = mat('#F5F4F0', 0.5), W = o.w, H = o.h, S = o.sill || 0;
  const sides = []; if (roomA) sides.push(1); if (roomB) sides.push(-1);
  const sideMatFor = s => { const rm = s > 0 ? roomA : roomB; const h = rm?.colorDrench ? roomPaintHex(rm) : null; return h ? mat(h, 0.42) : white; };
  const casing = (s, y0, top) => { const cm = sideMatFor(s), z = s * (ht + 0.009); bx(g, 0.07, top - y0 + 0.07, 0.018, -W / 2 - 0.035, y0, z, cm, { r: 0.005 }); bx(g, 0.07, top - y0 + 0.07, 0.018, W / 2 + 0.035, y0, z, cm, { r: 0.005 }); bx(g, W + 0.14, 0.07, 0.018, 0, top, z, cm, { r: 0.005 }); };
  const lever = (parent, x, y, z, dirx, zs) => { const rose = cy(parent, 0.026, 0.026, 0.01, x, 0, 0, STEEL, 24); rose.rotation.x = Math.PI / 2; rose.position.set(x, y, z); const neck = cy(parent, 0.009, 0.009, 0.04, x, 0, 0, STEEL, 12); neck.rotation.x = Math.PI / 2; neck.position.set(x, y, z + zs * 0.02); const lv = bx(parent, 0.13, 0.017, 0.017, x - dirx * 0.06, y - 0.0085, z + zs * 0.042, STEEL, { r: 0.007 }); return lv; };
  if (o.type === 'window') {
    const fw = 0.055, fd = 0.1, fm = mat(o.color || '#F5F4F0', 0.42), panes = o.panes || 1, inner = sides.length ? sides[0] : 1;
    bx(g, W, fw, fd, 0, S, 0, fm, { r: 0.004 }); bx(g, W, fw, fd, 0, S + H - fw, 0, fm, { r: 0.004 });
    bx(g, fw, H, fd, -W / 2 + fw / 2, S, 0, fm, { r: 0.004 }); bx(g, fw, H, fd, W / 2 - fw / 2, S, 0, fm, { r: 0.004 });
    const pw = (W - 2 * fw) / panes, sw = 0.048, sz = inner * 0.012, gh = H - 2 * fw;
    for (let i = 0; i < panes; i++) {
      const px = -W / 2 + fw + pw * (i + 0.5);
      bx(g, pw - 0.008, sw, 0.058, px, S + fw + 0.003, sz, fm, { r: 0.006 }); bx(g, pw - 0.008, sw, 0.058, px, S + H - fw - sw - 0.003, sz, fm, { r: 0.006 });
      for (const s of [-1, 1]) bx(g, sw, gh - 0.006, 0.058, px + s * (pw / 2 - sw / 2 - 0.004), S + fw + 0.003, sz, fm, { r: 0.006 });
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(pw - 2 * sw - 0.006, gh - 2 * sw - 0.006), GLASS); gl.position.set(px, S + H / 2, sz); gl.userData.noAO = true; g.add(gl);
      bx(g, pw - 2 * sw, 0.012, 0.01, px, S + fw + sw, sz + inner * 0.02, fm, { r: 0.004 });
      if (i === 0 || i === panes - 1) { const hx = px + (i === 0 && panes > 1 ? 1 : -1) * (pw / 2 - sw / 2 - 0.004); const hb = bx(g, 0.022, 0.05, 0.02, hx, S + H / 2 - 0.025, sz + inner * 0.035, fm, { r: 0.006 }); const hl = bx(g, 0.016, 0.11, 0.016, hx, S + H / 2 - 0.12, sz + inner * 0.05, fm, { r: 0.007 }); }
      if (i > 0) bx(g, 0.03, gh, fd * 0.9, -W / 2 + fw + pw * i, S + fw, 0, fm, { r: 0.004 });
    }
    for (const s of sides) { bx(g, W + 0.12, 0.025, ht + 0.045, 0, S - 0.025, s * (ht + 0.045) / 2, white, { r: 0.008 }); casing(s, S, S + H); }
    if (sides.length === 1) { const xs = -sides[0]; bx(g, W + 0.06, 0.012, ht + 0.06, 0, S - 0.035, xs * (ht + 0.06) / 2, mat('#7d8184', 0.4, 0.6), { r: 0.004 }); }
  } else {
    const cs = o.type === 'opening' ? (o.casing === false ? [] : (sides.length ? sides : [1, -1])) : sides;
    for (const s of cs) casing(s, 0, H);
    if (o.type === 'opening') { // lining on the reveal of a cased opening
      const openM = (roomA?.colorDrench ? sideMatFor(1) : roomB?.colorDrench ? sideMatFor(-1) : white);
      for (const s of [-1, 1]) bx(g, 0.016, H, 2 * ht + 0.004, s * (W / 2 - 0.008), 0, 0, openM, { r: 0.003 }); bx(g, W, 0.016, 2 * ht + 0.004, 0, H - 0.016, 0, openM, { r: 0.003 });
    } else {
      const dir = o.hinge === 'end' ? -1 : 1, sw = o.swing || 1, lw = W - 0.03, lh = H - 0.015, col = o.color || (o.type === 'front' ? '#E7E6E1' : '#F4F3EF');
      for (const s of [-1, 1]) bx(g, 0.03, H, 2 * ht + 0.004, s * (W / 2 - 0.015), 0, 0, white, { r: 0.004 }); bx(g, W, 0.03, 2 * ht + 0.004, 0, H - 0.03, 0, white, { r: 0.004 });
      const piv = new THREE.Group(); piv.position.set(-dir * (W / 2 - 0.03), 0, sw * (ht - 0.03)); piv.rotation.y = -(o.open || 0) * DEG * sw * dir; g.add(piv);
      const leaf = new THREE.Group(); leaf.position.x = dir * (lw - 0.03) / 2; piv.add(leaf);
      const LW = lw - 0.03;
      if (o.type === 'balcony') {
        const fm = mat(col, 0.45); bx(leaf, 0.09, lh, 0.055, -LW / 2 + 0.045, 0.005, 0, fm, { r: 0.006 }); bx(leaf, 0.09, lh, 0.055, LW / 2 - 0.045, 0.005, 0, fm, { r: 0.006 });
        bx(leaf, LW, 0.1, 0.055, 0, lh - 0.095, 0, fm, { r: 0.006 }); bx(leaf, LW, 0.22, 0.055, 0, 0.005, 0, fm, { r: 0.006 });
        const gl = new THREE.Mesh(new THREE.PlaneGeometry(LW - 0.18, lh - 0.32), GLASS); gl.position.set(0, 0.225 + (lh - 0.32) / 2, 0); gl.userData.noAO = true; leaf.add(gl);
      } else if (o.type === 'door' && isHex(col)) front(leaf, LW, lh, 0.04, 0, 0.005, 0, col, 'panel3', true);
      else { front(leaf, LW, lh, 0.045, 0, 0.005, 0, col, 'flat'); if (o.type === 'front') { const ph = cy(leaf, 0.008, 0.008, 0.05, 0, 0, 0, CHROME, 12); ph.rotation.x = Math.PI / 2; ph.position.set(0, 1.55, 0); } }
      for (const zf of [1, -1]) lever(leaf, dir * (LW / 2 - 0.07), 1.0, zf * 0.02, dir, zf);
      if (o.type === 'front') { const cyl = cy(leaf, 0.017, 0.017, 0.012, 0, 0, 0, CHROME, 20); cyl.rotation.x = Math.PI / 2; cyl.position.set(dir * (LW / 2 - 0.07), 1.12, 0.026); }
      for (const hy of [0.25, lh - 0.25]) { const hg = cy(g, 0.008, 0.008, 0.1, -dir * (W / 2 - 0.03), hy, sw * (ht - 0.03), STEEL, 10); }
    }
  }
  g.traverse(m => { if (m.isMesh) { const ns = m.userData.noAO; m.userData = { kind: 'opening', wallId: w.id, opId: o.id, noAO: ns }; if (m.material !== GLASS) { m.castShadow = true; m.receiveShadow = true; } } });
  groups.openings.add(g);
}
function shapeGeo(poly, yFn, up) {
  const geo = new THREE.ShapeGeometry(new THREE.Shape(poly.map(p => new THREE.Vector2(p[0], p[1]))));
  const pos = geo.attributes.position, uv1 = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getY(i);
    pos.setXYZ(i, x, yFn(x, z), z);
    uv1[i * 2] = clamp(x / 9.2, 0, 1);
    uv1[i * 2 + 1] = clamp(1 - z / 8.8, 0, 1);
  }
  geo.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2));
  if (up) { const idx = geo.index.array; for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } }
  geo.computeVertexNormals(); return geo;
}
function aoMat(base, kind) {
  const tex = AO_MAPS[kind];
  if (!tex || view.underlay || !state?.walls || state.walls.length !== 16) return base;
  const k = base.uuid + '|' + kind;
  if (!AO_MATS.has(k)) {
    const c = base.clone();
    c.aoMap = tex;
    c.aoMapIntensity = kind === 'floor' ? 0.92 : 0.98;
    c.envMapIntensity = ENV_I.v;
    AO_MATS.set(k, c);
  }
  return AO_MATS.get(k);
}
// curtain pocket (room.pocket = wall id): a slot along that wall in a lowered ceiling, open up to the main ceiling, with the curtain track inside
const POCKET_W = 0.15;
const DIMC = new Map(), dimMat = (m, k) => { const key = m.uuid + k; if (!DIMC.has(key)) { const c = m.clone(); c.color = m.color.clone().multiplyScalar(k); DIMC.set(key, c); } return DIMC.get(key); }; // the shade inside the pocket
const hasPocket = (r, wid) => !!r && r.pocket === wid && (r.drop || 0) >= 0.03;
function clipHalf(poly, n, c) { // the part of the polygon where n·p >= c
  if (!poly) return null;
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], dp = n[0] * p[0] + n[1] * p[1] - c, dq = n[0] * q[0] + n[1] * q[1] - c;
    if (dp >= 0) out.push(p);
    if ((dp >= 0) !== (dq >= 0)) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return out.length >= 3 && Math.abs(areaSigned(out)) > 1e-4 ? out : null;
}
function pocketSplit(f) {
  const r = f.room, w = state.walls.find(x => !x.open && hasPocket(r, x.id)); if (!w) return null;
  const { L, d, n } = wallFrame(w), ip = interiorPoint(f.face.poly), s = Math.sign(n[0] * (ip[0] - w.a[0]) + n[1] * (ip[1] - w.a[1])) || 1;
  const N = [n[0] * s, n[1] * s], na = N[0] * w.a[0] + N[1] * w.a[1], da = d[0] * w.a[0] + d[1] * w.a[1], ht = w.t / 2, v = na + ht + POCKET_W, e = 0.3, poly = f.face.poly;
  const near = clipHalf(poly, [-N[0], -N[1]], -v), slot = clipHalf(clipHalf(near, d, da - e), [-d[0], -d[1]], -(da + L + e)); if (!slot) return null;
  const main = [clipHalf(poly, N, v), clipHalf(near, [-d[0], -d[1]], -(da - e)), clipHalf(near, d, da + L + e)].filter(Boolean);
  const on = slot.filter(p => Math.abs(N[0] * p[0] + N[1] * p[1] - v) < 1e-4), us = (on.length > 1 ? on : slot).map(p => d[0] * p[0] + d[1] * p[1] - da);
  const u0 = Math.min(...us), u1 = Math.max(...us), um = (u0 + u1) / 2, at = o => [w.a[0] + d[0] * um + N[0] * o, w.a[1] + d[1] * um + N[1] * o];
  const extras = m => {
    const top = ceilAt(...at(ht)), dr = r.drop, ry = Math.atan2(-d[1], d[0]), out = [];
    const fa = new THREE.Mesh(new THREE.BoxGeometry(u1 - u0, dr, 0.0125), dimMat(m, 0.9)), pf = at(ht + POCKET_W + 0.00625); fa.position.set(pf[0], top - dr / 2, pf[1]); fa.rotation.y = ry; out.push(fa);
    const tr = new THREE.Mesh(new THREE.BoxGeometry(u1 - u0 - 0.02, 0.014, 0.024), mat('#C9CBCC', 0.35, 0.6)), pt = at(ht + POCKET_W - 0.025); tr.position.set(pt[0], top - 0.009, pt[1]); tr.rotation.y = ry; out.push(tr);
    out.forEach(o => { o.castShadow = o.receiveShadow = true; }); return out;
  };
  return { main, slot, extras };
}
const FLOORT = new Map();
function floorMat(key) {
  const base = getMat(key); if (!view.underlay) return base;
  if (!FLOORT.has(key)) { const m = base.clone(); m.transparent = true; m.opacity = 0.35; m.depthWrite = false; FLOORT.set(key, m); }
  return FLOORT.get(key);
}
function buildFloors() {
  clear(groups.floors); clear(groups.ceil);
  for (const f of FACES) {
    const r = f.room;
    const fm = new THREE.Mesh(shapeGeo(f.face.poly, () => 0, true), aoMat(floorMat(r.floor), 'floor')); fm.receiveShadow = true; fm.userData = { kind: 'floor', roomId: r.id }; groups.floors.add(fm);
    const cm = aoMat(getMat(r.ceil), 'ceil'), cy = (x, z) => ceilAt(x, z) - (r.drop || 0), ps = pocketSplit(f);
    if (!ps && r.hallCeil && r.id === 'r_entry') {
      const hallPoly = clipHalf(f.face.poly, [0, -1], -4.21);
      const entryPoly = clipHalf(f.face.poly, [0, 1], 4.21);
      if (hallPoly) { const hc = new THREE.Mesh(shapeGeo(hallPoly, cy, false), aoMat(getMat(r.hallCeil), 'ceil')); hc.castShadow = hc.receiveShadow = true; hc.userData = { kind: 'ceiling', roomId: r.id }; groups.ceil.add(hc); }
      if (entryPoly) { const ec = new THREE.Mesh(shapeGeo(entryPoly, cy, false), cm); ec.castShadow = ec.receiveShadow = true; ec.userData = { kind: 'ceiling', roomId: r.id }; groups.ceil.add(ec); }
    } else {
      const pieces = ps ? [...ps.main.map(p => [p, cy]), [ps.slot, (x, z) => ceilAt(x, z) - 0.002]] : [[f.face.poly, cy]];
      for (const [poly, yf] of pieces) { const c = new THREE.Mesh(shapeGeo(poly, yf, false), ps && poly === ps.slot ? dimMat(cm, 0.78) : cm); c.castShadow = c.receiveShadow = true; c.userData = { kind: 'ceiling', roomId: r.id }; groups.ceil.add(c); }
      if (ps) for (const o of ps.extras(getMat(r.ceil))) { o.userData = { kind: 'ceiling', roomId: r.id }; groups.ceil.add(o); }
    }
  }
  if (view.underlay) return;
  for (const o of OUTER) {
    const poly = offsetPoly(o.poly, o.ws, -1), geo = new THREE.ExtrudeGeometry(new THREE.Shape(poly.map(p => new THREE.Vector2(p[0], p[1]))), { depth: 0.25, bevelEnabled: false });
    geo.rotateX(Math.PI / 2); geo.translate(0, -0.006, 0);
    const m = new THREE.Mesh(geo, mat('#9c9a94', 0.9)); m.receiveShadow = true; groups.floors.add(m);
  }
}
function buildBalcony() {
  clear(groups.struct);
  const B = BALC, S = state.settings, g = groups.struct, w = B.x1 - B.x0, dp = B.z1 - B.z0, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2;
  const deck = new THREE.Mesh(shapeGeo([[B.x0, B.z0], [B.x1, B.z0], [B.x1, B.z1], [B.x0, B.z1]], () => -0.04, true), getMat(S.balconyFloor)); deck.receiveShadow = true; g.add(deck);
  bx(g, w, 0.18, dp, cx, -0.23, cz, mat('#a5a29b', 0.9));
  const steel = mat('#9da3a6', 0.45, 0.6), panel = mat('#ECEAE3', 0.8), rh = 0.95;
  const edges = [[[B.x0, B.z0], [B.x1, B.z0]], [[B.x0, B.z0], [B.x0, B.z1]], [[B.x1, B.z0], [B.x1, B.z1]]];
  for (const [a, b] of edges) {
    const L = dist(a, b), d = norm(sub(b, a)), ry = Math.atan2(-d[1], d[0]), mid = lerp2(a, b, 0.5);
    for (const [hh, y, th, m] of [[0.05, rh - 0.05, 0.05, steel], [0.73, 0.12, 0.015, panel]]) { const me = bx(g, L, hh, th, mid[0], y, mid[1], m); me.rotation.y = ry; }
    const n = Math.max(1, Math.round(L / 1.3)); for (let i = 0; i <= n; i++) { const p = lerp2(a, b, i / n); cy(g, 0.022, 0.022, rh, p[0], -0.04, p[1], steel, 10); }
  }
  for (const x of [B.x0 + 0.06, B.x1 - 0.06]) cy(g, 0.04, 0.04, 2.55, x, -0.04, B.z0 + 0.06, steel, 12);
  const soffit = new THREE.Mesh(shapeGeo([[B.x0 - 0.15, B.z0 - 0.15], [B.x1 + 0.15, B.z0 - 0.15], [B.x1 + 0.15, B.z1], [B.x0 - 0.15, B.z1]], () => 2.52, false), getMat('ceil_boards')); g.add(soffit);
  const gut = cy(g, 0.05, 0.05, w + 0.3, cx, 0, B.z0 - 0.2, mat('#6f7477', 0.4, 0.6), 12); gut.rotation.z = Math.PI / 2; gut.position.y = 2.47;
  g.traverse(m => { if (m.isMesh) { m.userData = { kind: 'balcony' }; m.castShadow = true; m.receiveShadow = true; } });
  deck.castShadow = false;
}
function roofY(x, z) {
  const S = state.settings, span = BUILDING.z1 - BUILDING.z0, t = S.lowSide === 'west' ? BUILDING.z1 - z : z - BUILDING.z0;
  return S.ceilMode === 'vaulted' ? S.ceilH + 0.35 + t * (S.ceilHigh - S.ceilH) / span : S.ceilH + 0.45 + t * 0.45 / span;
}
function buildRoof() {
  clear(groups.roof);
  const S = state.settings; if (!S.showRoof || view.mode === 'plan') return;
  const x0 = -0.45, x1 = 9.36, z0 = -2.55, z1 = 8.97, th = 0.28, mb = new MB();
  const T = (x, z) => [x, roofY(x, z), z], Bt = (x, z) => [x, roofY(x, z) - th, z];
  mb.quad(S.roofMat, T(x0, z0), T(x1, z0), T(x1, z1), T(x0, z1), [0, 1, 0], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
  mb.quad('_s', Bt(x0, z0), Bt(x1, z0), Bt(x1, z1), Bt(x0, z1), [0, -1, 0]);
  mb.quad('_f', Bt(x0, z0), Bt(x1, z0), T(x1, z0), T(x0, z0), [0, 0, -1]); mb.quad('_f', Bt(x0, z1), Bt(x1, z1), T(x1, z1), T(x0, z1), [0, 0, 1]);
  mb.quad('_f', Bt(x0, z0), Bt(x0, z1), T(x0, z1), T(x0, z0), [-1, 0, 0]); mb.quad('_f', Bt(x1, z0), Bt(x1, z1), T(x1, z1), T(x1, z0), [1, 0, 0]);
  const m = mb.mesh(k => k === '_s' ? mat('#EDEBE5', 0.9) : k === '_f' ? mat('#3b3e41', 0.8) : getMat(k));
  m.castShadow = true; m.receiveShadow = true; m.userData = { kind: 'roof' }; groups.roof.add(m);
}
// ---------- items + grounded physical contact shadows ----------
const itemObjs = new Map();
let CONTACT_TEX = null;
function contactShadowTex() {
  if (CONTACT_TEX) return CONTACT_TEX;
  const S = 256, cv = mkCanvas(S, S), g = cv.getContext('2d');
  // Smooth rounded-rectangle drop shadow with double falloff (tight core darkness + wide soft penumbra)
  g.clearRect(0, 0, S, S);
  const pad = 42, r = 38;
  const rrect = (x, y, w, h, rad) => { g.beginPath(); g.moveTo(x + rad, y); g.lineTo(x + w - rad, y); g.quadraticCurveTo(x + w, y, x + w, y + rad); g.lineTo(x + w, y + h - rad); g.quadraticCurveTo(x + w, y + h, x + w - rad, y + h); g.lineTo(x + rad, y + h); g.quadraticCurveTo(x, y + h, x, y + h - rad); g.lineTo(x, y + rad); g.quadraticCurveTo(x, y, x + rad, y); g.closePath(); };
  for (let i = 0; i < 16; i++) {
    const t = i / 15, inset = pad * (0.2 + 0.95 * t), rad = r * (1.2 - 0.5 * t);
    g.fillStyle = `rgba(14, 8, 4, ${(0.045 + 0.065 * t * t).toFixed(3)})`;
    rrect(inset, inset, S - 2 * inset, S - 2 * inset, rad);
    g.fill();
  }
  return (CONTACT_TEX = new THREE.CanvasTexture(cv));
}
const SHADOW_HEAVY = new Set(['sofa', 'sofa2', 'sofa_l', 'bed_double', 'bed_single', 'coffee_block', 'display', 'sideboard_fluted', 'sideboard', 'tvbench', 'closet', 'wardrobe', 'base', 'sink', 'oven', 'dishwasher', 'tall_cab']);
const SHADOW_LIGHT = new Set(['armchair', 'dining', 'dining_round', 'coffee', 'coffee_round', 'chair_uph', 'chair', 'olive_tree', 'side_drum', 'desk', 'dresser', 'nightstand', 'pouf', 'footstool', 'nightstand_float']);
function rugTopAt(x, z) {
  let y = 0;
  for (const r of state?.items || []) {
    if (r.type !== 'rug' && r.type !== 'rug_round') continue;
    const a = (r.rot || 0) * DEG, dx = x - r.x, dz = z - r.z;
    const lx = dx * Math.cos(a) - dz * Math.sin(a), lz = dx * Math.sin(a) + dz * Math.cos(a);
    if (Math.abs(lx) < r.w / 2 + 0.05 && Math.abs(lz) < r.d / 2 + 0.05) {
      y = Math.max(y, r.pat === 'shag' ? 0.025 : r.pat === 'chunky' ? 0.021 : 0.011);
    }
  }
  return y;
}
function addContactShadow(o, it) {
  const heavy = SHADOW_HEAVY.has(it.type), light = SHADOW_LIGHT.has(it.type);
  if (!heavy && !light) return;
  const isFloat = it.type === 'nightstand_float';
  const pad = heavy ? 1.15 : isFloat ? 1.38 : 1.20;
  const op = heavy ? 0.64 : isFloat ? 0.34 : 0.46;
  const m = new THREE.MeshBasicMaterial({ map: contactShadowTex(), transparent: true, opacity: op, depthWrite: false });
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(it.w * pad, it.d * pad), m);
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = isFloat ? -(it.y || 0) + rugTopAt(it.x, it.z) + 0.005 : rugTopAt(it.x, it.z) + 0.004;
  sh.userData = { itemId: it.id, ns: true, noAO: true };
  sh.renderOrder = 2;
  o.add(sh);
}
function itemY(it) { const d = CAT[it.type]; return d?.hang ? ceilAt(it.x, it.z) - (roomAtPt(it.x, it.z)?.drop || 0) - it.h : (it.y || 0); }
function makeItemObj(it) {
  const d = CAT[it.type]; if (!d) return null;
  const o = new THREE.Group(); o.add(d.build(it));
  o.position.set(it.x, itemY(it), it.z); o.rotation.y = (it.rot || 0) * DEG;
  o.traverse(m => { if (m.isMesh) { m.userData.itemId = it.id; m.castShadow = !m.userData.ns && m.material !== GLASS; m.receiveShadow = true; } });
  addContactShadow(o, it);
  o.userData.itemId = it.id; o.visible = itemShown(it); return o;
}
function buildItems() { clear(groups.items); itemObjs.clear(); for (const it of state.items) { const o = makeItemObj(it); if (o) { groups.items.add(o); itemObjs.set(it.id, o); } } renderer.shadowMap.needsUpdate = true; }
function rebuildItem(it) {
  const old = itemObjs.get(it.id); if (old) { groups.items.remove(old); old.traverse(m => { if (m.geometry && !m.userData?.sharedGeo) m.geometry.dispose(); }); }
  const o = makeItemObj(it); if (o) { groups.items.add(o); itemObjs.set(it.id, o); }
  renderer.shadowMap.needsUpdate = true;
  if (view.mode === 'plan') buildPlanGuides();
  markDirty();
}
function moveItemObj(it) { const o = itemObjs.get(it.id); if (o) { o.position.set(it.x, itemY(it), it.z); o.rotation.y = (it.rot || 0) * DEG; } renderer.shadowMap.needsUpdate = true; if (view.mode === 'plan') buildPlanGuides(); markDirty(); }

// ---------- Plan-view architectural 2D door-swing arcs & furniture clearance checks ----------
const planLabels = [];
function pointHitsItem(px, pz, maxY) {
  for (const it of state.items) {
    const d = CAT[it.type];
    if (!d || !itemShown(it) || d.hang || it.type.startsWith('rug') || it.h < 0.08 || (it.y || 0) >= maxY || it.type === 'backsplash') continue;
    const a = (it.rot || 0) * DEG, dx = px - it.x, dz = pz - it.z;
    const lx = dx * Math.cos(a) - dz * Math.sin(a), lz = dx * Math.sin(a) + dz * Math.cos(a);
    if (Math.abs(lx) < it.w / 2 + 0.02 && Math.abs(lz) < it.d / 2 + 0.02) return it;
    if (it.type === 'sofa_l' || CAT[it.type]?.chaise) {
      const cl = it.cl || 1.5, cw = CAT[it.type]?.chaiseW || it.d, sx = it.side === 'R' ? -1 : 1, cx = sx * (-it.w / 2 + cw / 2), cz = -it.d / 2 + cl / 2;
      if (Math.abs(lx - cx) < cw / 2 + 0.02 && Math.abs(lz - cz) < cl / 2 + 0.02) return it;
    }
  }
  return null;
}
function buildPlanGuides() {
  clear(groups.planGuides); planLabels.length = 0;
  if (view.mode !== 'plan' || !view.clearances || !state?.walls) return;
  const g = groups.planGuides, y = 0.045;
  const okCol = cssVar('--blue'), warnCol = cssVar('--danger');
  const okLine = new THREE.LineBasicMaterial({ color: okCol, depthTest: false, transparent: true, opacity: 0.8 });
  const warnLine = new THREE.LineBasicMaterial({ color: warnCol, depthTest: false, transparent: true, opacity: 0.95 });
  const okFill = new THREE.MeshBasicMaterial({ color: okCol, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthTest: false, depthWrite: false });
  const warnFill = new THREE.MeshBasicMaterial({ color: warnCol, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthTest: false, depthWrite: false });
  for (const w of state.walls) {
    if (w.open) continue;
    const { d, n } = wallFrame(w), ht = w.t / 2;
    for (const o of w.openings || []) {
      if (!['door', 'balcony', 'front'].includes(o.type)) continue;
      const dir = o.hinge === 'end' ? -1 : 1, sw = o.swing || 1, R = Math.max(0.4, o.w - 0.05);
      const cx = w.a[0] + d[0] * o.pos, cz = w.a[1] + d[1] * o.pos;
      const px = cx - dir * (o.w / 2 - 0.03) * d[0] + sw * (ht - 0.03) * n[0];
      const pz = cz - dir * (o.w / 2 - 0.03) * d[1] + sw * (ht - 0.03) * n[1];
      let clash = null;
      const arcPts = [new THREE.Vector3(px, y, pz)], shapePts = [[px, pz]];
      const steps = 20;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * (Math.PI / 2);
        const ax = px + d[0] * (dir * R * Math.cos(a)) + n[0] * (sw * R * Math.sin(a));
        const az = pz + d[1] * (dir * R * Math.cos(a)) + n[1] * (sw * R * Math.sin(a));
        arcPts.push(new THREE.Vector3(ax, y, az));
        shapePts.push([ax, az]);
        if (!clash && i > 1) {
          for (const rf of [0.55, 0.82, 0.98]) {
            const tx = px + d[0] * (dir * R * rf * Math.cos(a)) + n[0] * (sw * R * rf * Math.sin(a));
            const tz = pz + d[1] * (dir * R * rf * Math.cos(a)) + n[1] * (sw * R * rf * Math.sin(a));
            const hit = pointHitsItem(tx, tz, o.h);
            if (hit) { clash = hit; break; }
          }
        }
      }
      arcPts.push(new THREE.Vector3(px, y, pz));
      const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(arcPts), clash ? warnLine : okLine);
      ln.renderOrder = 992; ln.userData.noAO = true; g.add(ln);
      // shaded quarter-circle sector
      const pos = [];
      for (let i = 1; i < shapePts.length - 1; i++) {
        pos.push(px, y - 0.002, pz, shapePts[i][0], y - 0.002, shapePts[i][1], shapePts[i + 1][0], y - 0.002, shapePts[i + 1][1]);
      }
      const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const sMesh = new THREE.Mesh(sGeo, clash ? warnFill : okFill);
      sMesh.renderOrder = 991; sMesh.userData.noAO = true; g.add(sMesh);
      if (clash) {
        const midA = Math.PI / 4;
        const lx = px + d[0] * (dir * R * 0.65 * Math.cos(midA)) + n[0] * (sw * R * 0.65 * Math.sin(midA));
        const lz = pz + d[1] * (dir * R * 0.65 * Math.cos(midA)) + n[1] * (sw * R * 0.65 * Math.sin(midA));
        planLabels.push({ p: new THREE.Vector3(lx, y + 0.05, lz), text: `Swing clash: ${CAT[clash.type]?.name || clash.type}`, cls: 'clash' });
      }
    }
  }
}

function rebuild(o = { all: true }) {
  const t0 = performance.now(); refreshFaces();
  let t = performance.now(); const lap = n => { PERF.push([n, Math.round(performance.now() - t)]); t = performance.now(); };
  if (o.all || o.walls) { buildWalls(); lap('walls'); buildFloors(); lap('floors'); buildRays(); }
  else if (o.floors) buildFloors();
  if (o.all || o.balcony) buildBalcony();
  if (o.all || o.roof) buildRoof();
  if (o.all || o.context) buildContext();
  if (o.all || o.items) { buildItems(); lap('items'); }
  if (o.all || o.lamps) buildLamps();
  if (o.all || o.walls || o.items || o.guides) buildPlanGuides();
  if (typeof refreshSelection === 'function') refreshSelection();
  renderer.shadowMap.needsUpdate = true;
  PERF.push(['rebuild', Math.round(performance.now() - t0)]); markDirty();
}
