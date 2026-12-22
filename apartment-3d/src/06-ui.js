// ---------- history ----------
let history = [], future = [], lastSnap = null;
function commit() {
  const s = JSON.stringify(state); if (s === lastSnap) return;
  refreshPalermoFloor();
  history.push(lastSnap); if (history.length > 150) history.shift(); future = []; lastSnap = s;
  updateUndo(); scheduleSave(); renderLeftLight();
}
function undo() { if (placing) { cancelPlacement(); return; } if (!history.length) return; future.push(lastSnap); lastSnap = history.pop(); state = JSON.parse(lastSnap); afterReplace(); }
function redo() { if (placing || !future.length) return; history.push(lastSnap); lastSnap = future.pop(); state = JSON.parse(lastSnap); afterReplace(); }
function afterReplace() { if (placing) cancelTools(); clearSwap(); validSel(); LAMPS_ON.v = !!state.settings.lamps; updateSun(); rebuild({ all: true }); renderLeft(); renderInspector(); renderHint(); updateUndo(); scheduleSave(); if (typeof syncToolsDot === 'function') syncToolsDot(); if (typeof editorSync === 'function') editorSync(); }
function updateUndo() { $('#undoBtn').disabled = !history.length; $('#redoBtn').disabled = !future.length; }
function validSel() {
  const s = view.sel; if (!s) return;
  const ok = s.kind === 'item' ? findItem(s.id) : s.kind === 'wall' ? findWall(s.id) : s.kind === 'opening' ? findWall(s.wallId)?.openings.find(o => o.id === s.opId) : s.kind === 'room' ? findRoom(s.id) : true;
  if (!ok) view.sel = null;
}

// ---------- small UI helpers ----------
let toastT = 0;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2600); }
function confirmBtn(btn, label, fn) { btn.addEventListener('click', () => { if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = label; fn(); return; } btn.dataset.armed = 1; btn.textContent = 'Trykk igjen for å bekrefte'; setTimeout(() => { if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = label; } }, 3500); }); }
const QUICK = ['#F2F1ED', '#E7E2D7', '#D9C3A0', '#C4864A', '#5D4231', '#2B2B2B', '#5B6E86', '#3E584A', '#7FA090', '#B77457', '#D9A23A', '#8C8478'];
function swGrid(id, keys, cur, o = {}) {
  let h = `<div class="sw-grid" data-sw="${id}">`;
  if (o.def) h += `<button class="sw def${!cur ? ' on' : ''}" data-key="" aria-pressed="${!cur}" title="Bruk rommets overflate">Rom</button>`;
  for (const k of keys) h += `<button class="sw${k === cur ? ' on' : ''}" data-key="${k}" aria-pressed="${k === cur}" title="${esc(matName(k))}" aria-label="${esc(matName(k))}" style="${swatchCss(k)}"></button>`;
  if (o.custom) h += `<input type="color" id="${id}-custom" value="${cur && cur[0] === '#' ? cur : '#d8d2c6'}" title="Egen farge" aria-label="Egen farge">`;
  return h + `</div><div class="swname" id="${id}-name">${esc(o.def && !cur ? 'Romstandard' : matName(cur))}</div>`;
}
function bindSw(root, id, fn) {
  const g = root.querySelector(`[data-sw="${id}"]`); if (!g) return;
  const nm = root.querySelector('#' + id + '-name'), orig = nm ? nm.textContent : '';
  g.addEventListener('click', e => { const b = e.target.closest('button[data-key]'); if (b) fn(b.dataset.key || null, false); });
  if (nm) {
    const curText = () => { const on = g.querySelector('button.on'); return on ? (on.dataset.key ? matName(on.dataset.key) : 'Romstandard') : orig; };
    const showName = e => { const b = e.target.closest('button[data-key]'); if (b) nm.textContent = b.dataset.key ? matName(b.dataset.key) : 'Romstandard'; };
    g.addEventListener('pointerover', showName);
    g.addEventListener('focusin', showName);
    g.addEventListener('focusout', () => { nm.textContent = curText(); });
    g.addEventListener('pointerleave', () => { nm.textContent = curText(); });
  }
  const c = root.querySelector('#' + id + '-custom'); if (c) { c.addEventListener('input', () => fn(c.value, true)); c.addEventListener('change', () => fn(c.value, false)); }
}
const wallKeys = () => matKeys('w');

// ---------- selection & inspector ----------
function select(s) {
  if (swapTarget && (s?.kind !== 'item' || s.id !== swapTarget.id)) clearSwap();
  view.sel = s; refreshSelection(); renderInspector(); renderHint();
  if (curTab === 'rooms') renderLeft();
  if (s?.kind === 'item') editorRevealItem(findItem(s.id));
}
function deleteSelection() {
  const s = view.sel; if (!s) return;
  if (s.kind === 'item') { if (view.lock) return; clearSwap(); state.items = state.items.filter(i => i.id !== s.id); const o = itemObjs.get(s.id); if (o) { groups.items.remove(o); itemObjs.delete(s.id); } buildLamps(); buildPlanGuides(); renderer.shadowMap.needsUpdate = true; }
  else if (s.kind === 'wall') { state.walls = state.walls.filter(w => w.id !== s.id); syncRooms(); rebuild({ walls: true, items: true }); }
  else if (s.kind === 'opening') { const w = findWall(s.wallId); w.openings = w.openings.filter(o => o.id !== s.opId); rebuild({ walls: true }); }
  else return;
  view.sel = null; commit(); refreshSelection(); renderInspector(); renderHint(); markDirty();
}
function duplicateItem(it) { if (it) startPlacing(it.type, 'copy', it); }
const insp = $('#insp');
insp.addEventListener('toggle', e => { if (e.target.matches('[data-room-dimensions]')) refreshSelection(); }, true);
function head(title, sub) { return `<div class="ihead"><h3>${title}${sub ? `<small>${sub}</small>` : ''}</h3><button class="btn icon-only" id="inspClose" aria-label="Lukk">✕</button></div>`; }
function renderInspector() {
  const s = view.sel; if (!s || view.tool !== 'select') { insp.hidden = true; if (typeof editorSync === 'function') editorSync(); return; }
  const selectionKey = [s.kind, s.id, s.wallId, s.opId].join(':');
  const sameSelection = insp.dataset.selection === selectionKey;
  const activeTab = sameSelection && $('.room-tabs [aria-selected="true"]', insp)?.id;
  const openSections = sameSelection ? $$('details', insp).map((el, i) => el.open ? i : -1) : [];
  const scrollTop = sameSelection ? $('.pbody', insp)?.scrollTop || 0 : 0;
  const focused = sameSelection && insp.contains(document.activeElement) ? document.activeElement : null;
  const focusId = focused?.id;
  const draftName = focusId === 'rm-name' ? focused.value : null;
  const focusSwatch = focused?.matches('[data-key]') ? { group: focused.closest('[data-sw]')?.dataset.sw, key: focused.dataset.key } : null;
  let h = '';
  if (s.kind === 'item') h = itemPanel(findItem(s.id));
  else if (s.kind === 'wall') h = wallPanel(findWall(s.id), s);
  else if (s.kind === 'opening') { const w = findWall(s.wallId); h = openingPanel(w, w?.openings.find(o => o.id === s.opId)); }
  else if (s.kind === 'room') h = roomPanel(findRoom(s.id), s);
  else if (s.kind === 'balcony') h = balconyPanel();
  else if (s.kind === 'roof') h = roofPanel();
  if (!h) { insp.hidden = true; if (typeof editorSync === 'function') editorSync(); return; }
  insp.innerHTML = h; insp.hidden = false; insp.dataset.selection = selectionKey;
  $$('details', insp).forEach((el, i) => { if (openSections.includes(i)) el.open = true; });
  $('#inspClose', insp).onclick = () => {
    const mobile = matchMedia('(max-width:860px)').matches;
    if (s.kind === 'item') { select(null); return; }
    if (mobile && view.mode === 'plan') return editorResetPlan();
    select(null);
    if (mobile && view.mode === '3d') editorFitApartment();
  };
  wire[s.kind]?.(s);
  if (s.kind === 'room') wireRoomTabs(activeTab);
  const focusTarget = focusId ? $('#' + CSS.escape(focusId), insp) : focusSwatch?.group ? $(`[data-sw="${CSS.escape(focusSwatch.group)}"] [data-key="${CSS.escape(focusSwatch.key)}"]`, insp) : null;
  if (focusTarget && draftName !== null) focusTarget.value = draftName;
  focusTarget?.focus({ preventScroll: true });
  if ($('.pbody', insp)) $('.pbody', insp).scrollTop = scrollTop;
  if (s.kind === 'room') refreshSelection();
  if (typeof editorSync === 'function') editorSync();
}
function sideRooms(w, s) {
  const { L, d, n } = wallFrame(w), names = new Set();
  for (let i = 1; i < 10; i++) { const u = L * i / 10, p = add(add(w.a, mul(d, u)), mul(n, s * (w.t / 2 + 0.06))); const r = roomAtPt(p[0], p[1]); names.add(r ? r.name : 'Ute'); }
  return [...names].join(' / ');
}
// Keep the catalog's keys and product names stable for filtering and saved designs.
const FURNITURE_LABELS = {
  All: 'Alle', Living: 'Stue', Dining: 'Spisestue', Bedroom: 'Soverom', Kitchen: 'Kjøkken',
  Bath: 'Bad', Outdoor: 'Ute', Decor: 'Interiør', Structure: 'Bygg',
  Sofas: 'Sofaer', Armchairs: 'Lenestoler', 'TV & media': 'TV og lyd', Instruments: 'Instrumenter', Bookshelves: 'Bokhyller',
  'Coffee & side tables': 'Sofa- og sidebord', 'Dining tables': 'Spisebord', 'Chairs & benches': 'Stoler og benker',
  'Sideboards & vitrines': 'Skjenker og vitrineskap', 'Plants & decor': 'Planter og pynt',
  'Rugs & textiles': 'Tepper og tekstiler', Lighting: 'Belysning', Beds: 'Senger', Wardrobes: 'Garderober',
  'Dressers & nightstands': 'Kommoder og nattbord', 'Desks & office': 'Skrivebord og kontor',
  'Cabinets & islands': 'Underskap og kjøkkenøyer', 'Wall cabinets': 'Overskap', Appliances: 'Hvitevarer',
  Backsplash: 'Sprutplater', 'Vanity & storage': 'Servantskap og oppbevaring', 'Shower & tub': 'Dusj og badekar',
  Seating: 'Sittemøbler', 'Tables & grill': 'Bord og grill', 'Wall & mirrors': 'Veggpynt og speil', Hallway: 'Gang',
  Fixtures: 'Fast inventar', Architectural: 'Bygningsdeler',
  curved: 'Buet', round: 'Rund eller oval', chaise: 'Sjeselong eller hjørne', fluted: 'Riller og spiler',
  glass: 'Glass og vitriner', extendable: 'Uttrekkbar', boucle: 'Bouclé og plysj', nordic: 'Nordisk treverk',
  industrial: 'Metall og industristil', wall: 'Vegghengt',
};
const furnitureLabel = key => FURNITURE_LABELS[key] || key;

// Keep the original catalogue names searchable alongside the Norwegian labels.
const ITEM_NAMES = {
  sofa: '3-seters sofa', sofa2: '2-seters sofa', sofa_l: 'Hjørnesofa', armchair: 'Lenestol',
  footstool: 'Polstret fotskammel', pouf: 'Rund puff', coffee: 'Sofabord', coffee_round: 'Rundt sofabord',
  tvbench: 'TV-benk', bookshelf: 'Bokhylle', sideboard: 'Skjenk', floorlamp: 'Gulvlampe', tablelamp: 'Bordlampe',
  rug: 'Gulvteppe', rug_round: 'Rundt teppe', curtain: 'Gardiner', dining: 'Spisebord', dining_round: 'Rundt spisebord',
  chair: 'Spisestol', stool: 'Barkrakk', bench: 'Benk', pendant: 'Taklampe', track: 'Lysskinne', spots: 'Takspotter',
  bed_double: 'Dobbeltseng', bed_single: 'Enkeltseng', nightstand: 'Nattbord', wardrobe: 'Garderobeskap',
  closet: 'Skyvedørsgarderobe', dresser: 'Kommode', desk: 'Skrivebord med skuffer', office_chair: 'Kontorstol',
  island: 'Kjøkkenøy', fridge: 'Høyt kjøleskap', upper: 'Overskap', upper_open: 'Åpne vegghyller',
  spice: 'Smal skuffeseksjon', hood: 'Ventilator med skap', backsplash: 'Sprutplate', base: 'Underskap',
  sink: 'Benkeskap med dobbel vask', oven: 'Stekeovn og induksjonstopp', dishwasher: 'Oppvaskmaskin',
  counter_open: 'Åpen kjøkkenbenk', toilet: 'Vegghengt toalett', vanity: 'Servantskap med vask', tall_bath: 'Høyskap',
  shower: 'Dusj med glassdører', bathtub: 'Badekar', washer: 'Vaskemaskin', mirror_led: 'Speil med lys',
  towel: 'Håndkletørker', grill: 'Gassgrill', lounger: 'Solstol', side_table: 'Sidebord', art: 'Veggbilde',
  shelf: 'Vegghylle', mirror: 'Speil', box: 'Kasse', column: 'Søyle', sconce: 'Vegglampe', petal: 'Blomstret taklampe',
  display: 'Vitrineskap med lys', coffee_block: 'Sofabord i stein', side_drum: 'Rundt sidebord', chair_uph: 'Polstret spisestol',
  sideboard_fluted: 'Skjenk med spiler', lamp_ceramic: 'Bordlampe i keramikk', tall_cab: 'Høyskap til kjøleskap',
  olive_tree: 'Oliventre i potte', olive_vase: 'Olivengrener i vase', walnut_wall: 'Panelvegg i valnøtt med LED',
  nightstand_float: 'Vegghengt nattbord i valnøtt', globe_flush: 'Taklampe i opalglass', kitchen_decor: 'Fjøler og urter',
  sofa_cloud: 'Buet sofa i bouclé', sofa_u: 'U-sofa', sofa_daybed: 'Dagseng i eik', chair_boucle_swivel: 'Svingstol i bouclé',
  table_fluted_round: 'Rundt søylebord med spiler', table_oval_twin: 'Ovalt bord med to søyler', table_tulip: 'Tulipanbord i marmor',
  chair_wishbone: 'Y-stol', chair_cantilever: 'Stol i skinn med meier', chair_boucle_dining: 'Spisestol i bouclé',
  coffee_nesting: 'Runde satsbord', coffee_pebble: 'Avrundet sofabord', coffee_glass_brass: 'Sofabord i glass og messing',
  vitrine_arch: 'Vitrineskap med bue', shelf_string: 'String vegghylle', tv_curved_fluted: 'Avrundet TV-benk med spiler',
  tv_media_wall: 'Innebygd TV-vegg', lamp_arc: 'Buet gulvlampe', pendant_layered: 'Pendellampe med flere skjermer',
  pendant_linear: 'Taklampe med tre kupler', plant_olive: 'Oliventre i potte', mirror_arch: 'Buet gulvspeil',
  ikea_poang: 'POÄNG lenestol', ikea_skogsta: 'SKOGSTA spisebord', ikea_milsbo: 'MILSBO vitrineskap',
  jysk_allese: 'ALLESE sjeselongsofa', jysk_egedal: 'EGEDAL 2,5-seter', jysk_gedved: 'GEDVED 3-seter',
  jysk_vejlby: 'VEJLBY sovesofa med sjeselong', jysk_gistrup: 'GISTRUP 2-seter', jysk_hundested: 'HUNDESTED stol i bouclé',
  jysk_lyngvig_tv: 'LYNGVIG TV-benk med sjalusi', jysk_markskel_tv: 'MARKSKEL TV-benk', jysk_trappedal: 'TRAPPEDAL stigehylle',
  jysk_horsens: 'HORSENS bokhylle', jysk_lyngvig_sb: 'LYNGVIG skjenk med sjalusi', jysk_markskel_vit: 'MARKSKEL vitrineskap',
  jysk_dokkedal: 'DOKKEDAL sofabord', jysk_taps: 'TAPS sidebord', jysk_marstrand: 'MARSTRAND rundt spisebord',
  jysk_kalby: 'KALBY eikebord', jysk_aabenraa: 'AABENRAA spisebord', jysk_jonstrup: 'JONSTRUP spisestol',
  jysk_bistrup: 'BISTRUP vattert stol', jysk_skagen_bench: 'SKAGEN benk i eik', jysk_vedde: 'VEDDE kommode med tre skuffer',
  jysk_limfjorden: 'LIMFJORDEN kommode med seks skuffer', jysk_gentofte: 'GENTOFTE garderobeskap', jysk_mora: 'MORA balkongsofa',
  ikea_soderhamn: 'SÖDERHAMN med sjeselong', ikea_kivik_ch: 'KIVIK med sjeselong', ikea_vimle: 'VIMLE 3-seter med sjeselong',
  ikea_eskilstuna: 'ESKILSTUNA med høy rygg', ikea_jattebo: 'JÄTTEBO 3-seters modulsofa', ikea_landskrona: 'LANDSKRONA 3-seter',
  ikea_ektorp: 'EKTORP sofa', ikea_strandmon: 'STRANDMON ørelappstol', ikea_dyvlinge: 'DYVLINGE svingstol',
  ikea_stockholm_ct: 'STOCKHOLM ovalt sofabord', ikea_besta_tv: 'BESTÅ TV-benk', ikea_besta_wall_tv: 'BESTÅ vegghengt TV-benk',
  ikea_stockholm_tv: 'STOCKHOLM TV-benk i valnøtt', ikea_fjallbo_tv: 'FJÄLLBO TV-benk', ikea_hemnes_tv: 'HEMNES TV-benk',
  ikea_billy: 'BILLY bokhylle', ikea_billy_glass: 'BILLY / OXBERG med glassdører', ikea_billy_160: 'BILLY dobbel bokhylle',
  ikea_hemnes_book: 'HEMNES bokhylle', ikea_fjallbo_shelf: 'FJÄLLBO hylle', ikea_kallax: 'KALLAX hylle 4 × 2',
  ikea_lohals: 'LOHALS juteteppe', ikea_ekedalen: 'EKEDALEN uttrekksbord', ikea_nordviken: 'NORDVIKEN svart uttrekksbord',
  ikea_lisabo: 'LISABO bord i ask', ikea_morbylanga: 'MÖRBYLÅNGA eikebord', ikea_odger: 'ODGER stol',
  ikea_bergmund: 'BERGMUND spisestol', ikea_ekedalen_bench: 'EKEDALEN benk', ikea_stockholm_sb: 'STOCKHOLM skjenk i valnøtt',
  ikea_havsta_vit: 'HAVSTA vitrineskap', ikea_sinnerlig: 'SINNERLIG pendellampe i bambus', ikea_malm_6: 'MALM kommode med seks skuffer',
  ikea_pax: 'PAX garderobeskap', ikea_alex_desk: 'ALEX skrivebord', ikea_hemnes_shoe: 'HEMNES skoskap', ikea_nammaro: 'NÄMMARÖ balkongstol',
};
const shortItemName = d => ITEM_NAMES[d.type] || (d.brand && d.name.startsWith(d.brand + ' ') ? d.name.slice(d.brand.length + 1) : d.name);

const ITEM_OPTIONS = {
  Fabric: 'Stoff', Legs: 'Bein', Pillows: 'Puter', Body: 'Skrog', Top: 'Plate', Fronts: 'Fronter',
  Countertop: 'Benkeplate', Frame: 'Ramme', Seat: 'Sete', Colour: 'Farge', Duvet: 'Dyne', 'Bed base': 'Sengebunn',
  Headboard: 'Sengegavl', Shade: 'Lampeskjerm', Base: 'Base', Pattern: 'Mønster', 'Colour 1': 'Farge 1', 'Colour 2': 'Farge 2',
  'Arc & shade': 'Bue og skjerm', 'Bamboo shade': 'Bambusskjerm', 'Bar finish': 'Overflate på stang',
  Cushion: 'Pute', Cushions: 'Puter', Floor: 'Gulv', Foliage: 'Bladverk', Glass: 'Glass', Leather: 'Skinn',
  Petals: 'Kronblader', Planter: 'Potte', Rail: 'Skinne', Shelves: 'Hyller', Surface: 'Overflate',
  'Tall top': 'Øvre plate', 'Low top': 'Nedre plate', Veneer: 'Finér', 'Wood shelving': 'Trehyller',
  Brass: 'Messing', Cabinets: 'Skap', Cord: 'Ledning', Doors: 'Dører', 'Lower shelf': 'Nederste hylle',
  'Marble base': 'Marmorfot', Metal: 'Metall', Pedestal: 'Sokkel', Spots: 'Spotter', Weave: 'Vev',
  'Wire frame': 'Trådramme', 'Back panel': 'Bakplate', Bolsters: 'Pølleputer',
  'Brushed brass inlay in shadow gap': 'Børstet messing i skyggefugen', 'Chaise depth': 'Sjeselongdybde',
  Contents: 'Innhold', 'Corner side': 'Hjørneside', 'Door style': 'Dørtype', Drawers: 'Skuffer',
  'End unit': 'Endemodul', 'Front style': 'Fronttype', 'Glass doors': 'Glassdører', Handles: 'Håndtak',
  'Hung from': 'Oppheng', 'Mirror door': 'Speildør', Motif: 'Motiv', Mount: 'Montering', Orientation: 'Retning',
  'Return length': 'Lengde på kortside', Shape: 'Form', 'Side glass': 'Glass på siden', 'Sliding doors': 'Skyvedører',
  'Storage baskets': 'Oppbevaringskurver', 'Top moulding': 'Topplist', Left: 'Venstre', Right: 'Høyre',
  'Vertical (77 × 147)': 'Stående (77 × 147)', 'Horizontal (147 × 77)': 'Liggende (147 × 77)',
  Abstract: 'Abstrakt', 'Misty landscape': 'Landskap i tåke', 'Routed, arched (current)': 'Frest bue (dagens)',
  Flat: 'Glatt', 'Square legs, apron': 'Firkantede bein og sarg', 'Rounded corners, tapered legs': 'Runde hjørner og smale bein',
  'Vases and books': 'Vaser og bøker', 'Bar: bottles and glasses': 'Flasker og glass', Empty: 'Tomt',
  'Drum shade': 'Sylinderformet skjerm', Mushroom: 'Soppform', Drum: 'Sylinder', Dome: 'Kuppel', Globe: 'Kule',
  'FORSAND / Flat': 'FORSAND / Glatt', 'BERGSBO / Framed': 'BERGSBO / Ramme', 'TYSSEDAL / Panel': 'TYSSEDAL / Fylling',
  'Framed panels': 'Rammefronter', 'Raised panel': 'Profilert fylling', 'Knobs (current)': 'Knotter (dagens)',
  'Bar handles': 'Bøylehåndtak', Handleless: 'Uten håndtak', None: 'Ingen', Pendant: 'Pendel',
  'Close to the ceiling': 'Tett mot taket', Plain: 'Ensfarget', Stripes: 'Striper', Border: 'Bord', Waves: 'Bølger',
  Shaggy: 'Lang lugg', 'Chunky wool knit': 'Grov ullstrikk', 'Jute weave': 'Jutevev', 'Bottle rack': 'Flaskestativ',
  'Rod on the wall': 'Stang på vegg', 'Track in a ceiling pocket': 'Skinne i taknisje',
  'Styling (books, bowl, vase)': 'Bøker, skål og vase', 'Styling (books, candles, bowl)': 'Bøker, lys og skål',
  'Styling (candles, bowl, books)': 'Lys, skål og bøker',
};
function itemOptionLabel(label) {
  const extended = label.match(/^Extended \((\d+) cm w\/ lea(?:f|ves)\)$/);
  return esc(extended ? `Med ileggsplater (${extended[1]} cm)` : ITEM_OPTIONS[label] || label);
}
function itemPanel(it) {
  if (!it) return ''; const d = CAT[it.type];
  const dims = itemSizeText(it);
  let h = head(esc(shortItemName(d)), `${d.brand ? d.brand + ' · ' : ''}${esc(furnitureLabel(itemSub(d)))} · ${dims}`) + '<div class="pbody">';
  h += `<div class="item-actions" role="group" aria-label="Plassering">
    <button class="btn primary" id="it-move" title="${view.lock ? 'Lås opp møblene' : 'Velg en ny plassering på gulvet'}">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${view.lock ? 'M6 10h12v11H6zM8 10V7a4 4 0 0 1 8 0' : 'M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4M18 8l4 4-4 4'}"/></svg>
      ${view.lock ? 'Lås opp' : 'Flytt'}</button>
    ${turnButtons('it')}
  </div>
  <div class="qbar">
    <button class="btn" id="it-dup" title="Plasser en kopi (⌘/Ctrl+D)">Dupliser</button>
    <button class="btn" id="it-swap" title="Prøv et annet møbel på samme sted">Bytt</button>
    <button class="btn danger" id="it-del" title="Fjern (Del)">Fjern</button>
  </div>
  <details class="acc item-finishes" ${matchMedia('(max-width:860px)').matches ? '' : 'open'}><summary>Utseende og tilvalg</summary><div class="acc-body">`;
  if (d.url) h += `<a class="item-link" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">Se produktet${d.brand ? ' hos ' + esc(d.brand) : ''} ↗</a>`;
  if (it.type === 'walnut_wall') h += `<a class="item-link" href="./byggeguide.html">Byggeguide og tegninger for forslag 3 ↗</a>`;
  for (const [k, label, cat] of d.colors) {
    h += `<div class="sec"><h4>${itemOptionLabel(label)}</h4>`;
    if (cat) h += swGrid('itc-' + k, cat === 'w' ? wallKeys() : cat === 'm' ? [...matKeys('m'), ...QUICK] : matKeys(cat), it[k], { custom: true });
    else h += `<div class="sw-grid" data-sw="itc-${k}">${QUICK.map(c => `<button class="sw${c === it[k] ? ' on' : ''}" data-key="${c}" style="background:${c}" title="${c}" aria-label="${c}"></button>`).join('')}<input type="color" id="itc-${k}-custom" value="${it[k] && it[k][0] === '#' ? it[k] : '#888888'}" aria-label="Egen farge"></div>`;
    h += '</div>';
  }
  const params = (d.params || []).filter(p => p.k !== 'h');
  if (params.length) {
    h += '<div class="sec"><h4>Tilvalg</h4>';
    for (const p of params) {
      const v = p.k === 'decor' && SURFACE_DECOR[it.type] ? surfaceDecor(it, state) : it[p.k] ?? d[p.k];
      if (p.type === 'select') h += `<label class="field"><span>${itemOptionLabel(p.label)}</span><select id="itp-${p.k}">${p.opts.map(([a, b]) => `<option value="${a}"${a === v ? ' selected' : ''}>${itemOptionLabel(b)}</option>`).join('')}</select></label>`;
      else if (p.type === 'bool') h += `<label class="check"><input type="checkbox" id="itp-${p.k}"${v ? ' checked' : ''}> ${itemOptionLabel(p.label)}</label>`;
      else if (p.type === 'int') h += `<label class="field"><span>${itemOptionLabel(p.label)}</span><input type="number" id="itp-${p.k}" min="${p.min}" max="${p.max}" step="1" value="${v || Math.max(1, Math.round(it.w / 0.9))}"></label>`;
      else if (p.type === 'len') h += `<label class="field"><span>${itemOptionLabel(p.label)} (cm)</span><input type="number" id="itp-${p.k}" min="${cm(p.min)}" max="${cm(p.max)}" step="1" value="${cm(v)}"></label>`;
    }
    h += '</div>';
  }
  h += '</div></details>';
  const sizeField = (key, label, min) => {
    const value = itemCm(it[key]), step = Number.isInteger(value) && Number.isInteger(itemCm(d[key])) ? 1 : 0.1;
    return `<label class="field"><span>${label} (cm)</span><input type="number" id="it-${key}" min="${min}" step="${step}" value="${value}"></label>`;
  };
  h += `<details class="acc"><summary>Mål og vinkel</summary><div class="acc-body">
    <div class="grid3">
      ${sizeField('w', 'Bredde', 5)}
      ${sizeField('d', 'Dybde', 1)}
      ${sizeField('h', d.hang ? 'Nedheng' : 'Høyde', 1)}
    </div>
    ${d.hang ? '' : `<label class="field"><span>Høyde over gulvet (cm)</span><input type="number" id="it-y" min="0" step="1" value="${cm(it.y || 0)}"></label>`}
    <label class="field"><span>Vinkel <b id="it-rotv">${Math.round(it.rot)}°</b></span><input type="range" id="it-rot" min="0" max="359" step="1" value="${Math.round(it.rot)}"></label>
    <p class="note">Dra valgt møbel eller bruk piltastene for 1 cm. Hold Skift for 10 cm. Q og E snur 15°. Alt slår av festing mens du drar.</p>
  </div></details></div>`;
  return h;
}
const wire = {
  item(s) {
    const it = findItem(s.id), d = CAT[it.type], live = (fn, rebuildObj = true) => e => { fn(e.target); rebuildObj ? rebuildItem(it) : moveItemObj(it); refreshSelection(); if (e.type === 'change') commit(); };
    for (const k of ['w', 'd', 'h']) { const el = $('#it-' + k, insp); const f = live(t => { const v = parseFloat(t.value); if (v > 0) it[k] = v / 100; }); el.addEventListener('input', f); el.addEventListener('change', f); }
    const y = $('#it-y', insp); if (y) { const f = live(t => { it.y = Math.max(0, parseFloat(t.value) || 0) / 100; }, false); y.addEventListener('input', f); y.addEventListener('change', f); }
    const r = $('#it-rot', insp), f = live(t => { it.rot = +t.value; $('#it-rotv', insp).textContent = it.rot + '°'; }, false); r.addEventListener('input', f); r.addEventListener('change', f);
    if (view.lock) for (const el of $$('#it-rot, #it-y, #it-swap, #it-del, [data-turn]', insp)) el.disabled = true;
    $('#it-move', insp).onclick = () => view.lock ? setLock(false) : startPlacing(it.type, 'move', it);
    bindTurnButtons(insp);
    $('#it-swap', insp).onclick = () => swapItemCategory(it);
    for (const [k] of d.colors) bindSw(insp, 'itc-' + k, (v, isLive) => { it[k] = v; rebuildItem(it); refreshSelection(); if (!isLive) { commit(); renderInspector(); } });
    for (const p of d.params || []) {
      const el = $('#itp-' + p.k, insp); if (!el) continue;
      el.addEventListener('change', () => { it[p.k] = p.type === 'bool' ? el.checked : p.type === 'int' ? parseInt(el.value) : p.type === 'len' ? (parseFloat(el.value) || 0) / 100 : el.value; rebuildItem(it); refreshSelection(); commit(); });
    }
    $('#it-dup', insp).onclick = () => duplicateItem(it);
    $('#it-del', insp).onclick = deleteSelection;
  },
  wall(s) {
    const w = findWall(s.id);
    const setOpen = on => { w.open = on; if (on) w.openings = []; else delete w.open; rebuild({ walls: true }); syncRooms(); commit(); renderInspector(); refreshSelection(); toast(on ? 'Åpen passasje' : 'Veggen er satt opp'); };
    if (w.open) { $('#wl-close', insp).onclick = () => setOpen(false); confirmBtn($('#wl-del', insp), 'Fjern linjen', deleteSelection); return; }
    $('#wl-open', insp).onclick = () => setOpen(true);
    const t = $('#wl-t', insp), apply = e => { const v = parseFloat(t.value); if (v >= 3) { w.t = v / 100; rebuild({ walls: true }); if (e.type === 'change') { syncRooms(); commit(); } } };
    t.addEventListener('input', apply); t.addEventListener('change', apply);
    for (const side of ['A', 'B']) bindSw(insp, 'wf-' + side, (v, isLive) => { w.finish = w.finish || {}; if (v) w.finish[side] = v; else delete w.finish[side]; buildWalls(); refreshSelection(); if (!isLive) { commit(); renderInspector(); } });
    $$('[data-op]', insp).forEach(b => b.onclick = () => select({ kind: 'opening', wallId: w.id, opId: b.dataset.op }));
    $$('[data-add]', insp).forEach(b => b.onclick = () => addOpening(w, b.dataset.add, s.at));
    confirmBtn($('#wl-del', insp), 'Slett vegg', deleteSelection);
  },
  opening(s) {
    const w = findWall(s.wallId), o = w.openings.find(q => q.id === s.opId), { L } = wallFrame(w);
    const upd = (e, fn) => {
      fn();
      const run = openingRun(w, o, state.walls);
      o.pos = clamp(o.pos, run?.min ?? o.w / 2 + .02, run?.max ?? L - o.w / 2 - .02);
      if (e.type === 'change') { rebuild({ walls: true }); commit(); renderInspector(); }
      else buildWalls();
      refreshSelection();
    };
    const num = (id, fn) => { const el = $(id, insp); if (!el) return; const f = e => upd(e, () => fn(parseFloat(el.value))); el.addEventListener('input', f); el.addEventListener('change', f); };
    num('#op-w', v => { if (v >= 30) o.w = Math.min(v / 100, openingRun(w, o, state.walls)?.width ?? Infinity); });
    num('#op-h', v => { if (v >= 20) o.h = v / 100; }); num('#op-s', v => { if (v >= 0) o.sill = v / 100; });
    num('#op-pos', v => { if (Number.isFinite(v)) o.pos = +(v / 100 + (openingRun(w, o, state.walls)?.min ?? o.w / 2)).toFixed(4); });
    num('#op-open', v => { o.open = v; });
    const ty = $('#op-type', insp); ty.addEventListener('change', e => upd(e, () => { delete o.frameInset; delete o.casingWidth; o.type = ty.value; Object.assign(o, OPENING_DEFAULTS[ty.value], { pos: o.pos }); }));
    for (const id of ['hinge', 'swing', 'panes']) { const el = $('#op-' + id, insp); if (el) el.addEventListener('change', e => upd(e, () => { o[id] = id === 'hinge' ? el.value : parseInt(el.value); })); }
    bindSw(insp, 'op-col', (v, isLive) => { o.color = v; buildWalls(); if (!isLive) commit(); });
    $('#op-wall', insp).onclick = () => select({ kind: 'wall', id: w.id, side: 'A', at: o.pos });
    $('#op-del', insp).onclick = deleteSelection;
  },
  room(s) {
    const r = findRoom(s.id);
    const nm = $('#rm-name', insp);
    nm.addEventListener('change', () => {
      nm.value = nm.value.trim() || r.name;
      if (nm.value === r.name) return;
      r.name = nm.value; commit(); markDirty(); renderLeft();
    });
    $('#rm-furnish', insp)?.addEventListener('click', () => furnishForRoom(r.id));
    $$('[data-pal]', insp).forEach(b => b.onclick = () => {
      const list = r.id === 'r_bath' ? ROOM_PALETTES.bath : ROOM_PALETTES.dry;
      const p = list[+b.dataset.pal]; if (!p) return;
      r.floor = p.floor; r.wall = p.wall; r.ceil = p.ceil;
      if ('colorDrench' in p) r.colorDrench = p.colorDrench; else delete r.colorDrench;
      if (r.id === 'r_bath') {
        for (const it of state.items) {
          if (it.type === 'box' && it.x < 2.2 && it.z > 2.2 && it.z < 4.3) it.c1 = p.wall;
          if (it.type === 'shower') it.c1 = p.floor;
        }
        rebuild({ walls: true, items: true });
      } else {
        buildWalls(); buildFloors();
      }
      commit(); renderInspector(); renderLeft();
      toast(`${r.name} har fått stilen «${p.name}»`);
    });
    bindSw(insp, 'rf', (v) => { r.floor = v; buildFloors(); commit(); renderInspector(); renderLeft(); });
    bindSw(insp, 'rw', (v, isLive) => { r.wall = v; buildWalls(); if (!isLive) { commit(); renderInspector(); } });
    bindSw(insp, 'rc', (v, isLive) => { r.ceil = v; buildFloors(); if (!isLive) { commit(); renderInspector(); } });
    if (r.id === 'r_entry') bindSw(insp, 'rhc', (v, isLive) => { if (v) r.hallCeil = v; else delete r.hallCeil; buildFloors(); if (!isLive) { commit(); renderInspector(); } });
    $('#rm-cost-link', insp)?.addEventListener('click', e => { if (typeof handleCostsNav === 'function') handleCostsNav(e, r.id); });
    const dr = $('#rm-drop', insp), f = e => { r.drop = clamp(parseFloat(dr.value) || 0, 0, 80) / 100; rebuild({ walls: true, items: true }); if (e.type === 'change') commit(); };
    dr.addEventListener('input', f); dr.addEventListener('change', f);
    $('#rm-pocket', insp)?.addEventListener('change', e => { if (e.target.value) { r.pocket = e.target.value; if ((r.drop || 0) < 0.05) r.drop = 0.07; } else delete r.pocket; rebuild({ walls: true, items: true }); commit(); renderInspector(); });
    $('#rm-skirt', insp).addEventListener('change', e => { r.skirt = e.target.checked; buildWalls(); commit(); });
    $('#rm-drench', insp)?.addEventListener('change', e => { r.colorDrench = e.target.checked; buildWalls(); commit(); });
    $('#rm-panels', insp).addEventListener('change', e => { if (e.target.value) r.panels = e.target.value; else delete r.panels; buildWalls(); commit(); });
    $('#rm-allfloor', insp).onclick = () => { state.rooms.forEach(q => { if (q.id !== 'r_bath' || q.id === r.id) q.floor = r.floor; }); buildFloors(); commit(); renderLeft(); toast('Gulvet er oppdatert i alle tørre rom'); };
    $('#rm-clear', insp).onclick = () => { let n = 0; for (const w of state.walls) for (const side of ['A', 'B']) { if (!w.finish?.[side]) continue; const { L, d, n: nn } = wallFrame(w), sg = side === 'A' ? 1 : -1, p = add(add(w.a, mul(d, L / 2)), mul(nn, sg * (w.t / 2 + 0.06))); if (roomAtPt(p[0], p[1])?.id === r.id) { delete w.finish[side]; n++; } } buildWalls(); commit(); toast(n ? `Antall veggflater tilbakestilt: ${n}` : 'Alle veggflater følger allerede rommet'); };
    $('#rm-walk', insp).onclick = () => goToRoom(r.id);
    $('#rm-plan', insp)?.addEventListener('click', () => { if (view.mode !== 'plan') setView('plan'); frameRoom(r.id); });
    $('#rm-window', insp)?.addEventListener('click', () => select({ kind: 'opening', wallId: 'e3', opId: 'o_lwin' }));
    $('#rm-door', insp)?.addEventListener('click', () => select({ kind: 'opening', wallId: 'i4', opId: 'o_b2door' }));
    $$('[data-photo]', insp).forEach(b => b.onclick = () => openPhoto(+b.dataset.photo, 'listing'));
    $$('[data-render]', insp).forEach(b => b.onclick = () => openPhoto(+b.dataset.render, 'renders'));
  },
  balcony() { bindSw(insp, 'bf', v => { state.settings.balconyFloor = v; buildBalcony(); commit(); renderInspector(); }); },
  roof() {
    bindSw(insp, 'rfm', v => { state.settings.roofMat = v; buildRoof(); commit(); renderInspector(); });
    $('#rf-show', insp).addEventListener('change', e => { state.settings.showRoof = e.target.checked; buildRoof(); commit(); });
  },
};
function wallPanel(w, s) {
  if (!w) return ''; const { L } = wallFrame(w), ext = !roomAtPt(...(() => { const { d, n } = wallFrame(w), p = add(add(w.a, mul(d, L / 2)), mul(n, -(w.t / 2 + 0.06))); return p; })());
  if (w.open) return head('Åpen passasje', `${fmtM(openClear(w))} mellom vegghjørnene`) + `<div class="pbody"><div class="row"><button class="btn" id="wl-close">Sett opp vegg</button><button class="btn danger" id="wl-del">Fjern linjen</button></div></div>`;
  let h = head('Vegg', `${fmtM(L)} lang · ${cm(w.t)} cm tykk`) + '<div class="pbody">';
  h += `<label class="field"><span>Tykkelse (cm)</span><input type="number" id="wl-t" min="3" max="60" step="1" value="${cm(w.t)}"></label>`;
  const order = s.side === 'B' ? ['B', 'A'] : ['A', 'B'];
  for (const side of order) h += `<div class="sec"><h4>Side mot ${esc(sideRooms(w, side === 'A' ? 1 : -1))}${side === s.side ? ' · valgt' : ''}</h4>${swGrid('wf-' + side, [...wallKeys(), ...matKeys('x')], w.finish?.[side] || null, { def: true, custom: true })}</div>`;
  h += `<div class="sec"><h4>Dører og vinduer</h4><div class="list">${(w.openings || []).map(o => `<button class="li" data-op="${o.id}"><span class="nm">${OPENING_NAMES[o.type]}</span><span class="val">${openingCm(o.w)} × ${cm(o.h)}</span></button>`).join('') || '<p class="note">Ingen dører eller vinduer.</p>'}</div>
    <div class="row"><button class="btn" data-add="door">+ Dør</button><button class="btn" data-add="window">+ Vindu</button><button class="btn" data-add="opening">+ Åpning</button></div></div>`;
  h += `<div class="sec"><div class="row"><button class="btn" id="wl-open">Lag åpen passasje</button><button class="btn danger" id="wl-del">Slett vegg</button></div></div></div>`;
  return h;
}
const OPENING_NAMES = { door: 'Dør', window: 'Vindu', opening: 'Åpen passasje', balcony: 'Balkongdør', front: 'Ytterdør' };
const OPENING_DEFAULTS = { door: { w: 0.8, h: 2.02, sill: 0, hinge: 'start', swing: 1, open: 75 }, window: { w: 1.0, h: 1.2, sill: 0.85, panes: 2 }, opening: { w: 0.9, h: 2.05, sill: 0 }, balcony: { w: 0.85, h: 2.05, sill: 0, hinge: 'start', swing: -1, open: 0 }, front: { w: 0.9, h: 2.05, sill: 0, hinge: 'start', swing: 1, open: 0 } };
function addOpening(w, type, at) {
  const { L } = wallFrame(w), o = { id: uid('o'), type, pos: 0, ...OPENING_DEFAULTS[type] };
  o.pos = clamp(at ?? L / 2, o.w / 2 + 0.02, L - o.w / 2 - 0.02);
  if (o.w > L - 0.04) { toast('Veggen er for kort for denne åpningen'); return; }
  w.openings = w.openings || []; w.openings.push(o); rebuild({ walls: true }); commit(); select({ kind: 'opening', wallId: w.id, opId: o.id });
}
function livingWindowDetails(w, o) {
  if (!o?.frameInset) return '';
  const run = openingRun(w, o, state.walls);
  if (!run) return '';
  const inset = openingCm(o.frameInset);
  const fromCorner = openingCm(o.pos - run.min);
  const provisional = fromCorner === livingWindow.corner / 10;
  return `<div class="sec"><h4>Stuevindu</h4><dl class="facts">
    <dt>Hele karmen</dt><dd>${openingCm(o.w + 2 * o.frameInset)} cm</dd>
    <dt>Vindusfelt</dt><dd>${openingCm(o.w)} cm</dd>
    <dt>På hver side</dt><dd>${inset} cm</dd>
    <dt>Til sofaveggen${provisional ? ' (anslag)' : ''}</dt><dd>${fromCorner} cm</dd>
  </dl></div>`;
}
function bedroomDoorDetails(w, o) {
  if (!o?.casingWidth) return '';
  const run = openingRun(w, o, state.walls);
  if (!run) return '';
  const outer = o.w + 2 * o.casingWidth;
  const left = openingCm(o.pos - run.min), right = openingCm(run.max - o.pos);
  return `<div class="sec"><h4>Dørvegg mot gangen · ${openingCm(run.width + 2 * o.casingWidth)} cm</h4>
    <dl class="facts">
      <dt>Venstre hjørne til list</dt><dd>${left} cm</dd>
      <dt>Dør med lister (anslag)</dt><dd>${openingCm(outer)} cm</dd>
      <dt>List til høyre hjørne</dt><dd>${right} cm</dd>
    </dl></div>`;
}
function openingPanel(w, o) {
  if (!w || !o) return ''; const { L } = wallFrame(w), isDoor = ['door', 'balcony', 'front'].includes(o.type);
  const bedroom = bedroomDoorDetails(w, o);
  let h = head(OPENING_NAMES[o.type], bedroom ? 'Soverom 2 · sett mot gangen' : `I en ${fmtM(L)} lang vegg`) + '<div class="pbody">';
  h += bedroom || livingWindowDetails(w, o);
  if (o.type === 'opening' && ['o_dopen','o_kdoor'].includes(o.id)) {
    const base = survey.openings[o.id];
    h += `<p class="note">Fri bredde mellom karmene. Fotoanslag ${String(openingCm(base.w)).replace('.',',')} cm. Kontroller ved gulvet før du kapper.</p>`;
  }
  h += `<label class="field"><span>Type</span><select id="op-type">${Object.entries(OPENING_NAMES).map(([k, v]) => `<option value="${k}"${k === o.type ? ' selected' : ''}>${v}</option>`).join('')}</select></label>`;
  h += `<div class="grid3"><label class="field"><span>${bedroom ? 'Uten lister' : 'Bredde'}</span><input type="number" id="op-w" min="30" step="0.1" value="${openingCm(o.w)}"></label><label class="field"><span>Høyde</span><input type="number" id="op-h" min="20" step="1" value="${cm(o.h)}"></label><label class="field"><span>Brystning</span><input type="number" id="op-s" min="0" step="1" value="${cm(o.sill || 0)}"></label></div>`;
  const run = openingRun(w, o, state.walls);
  if (run) h += `<label class="field"><span>${bedroom ? 'Fra venstre hjørne til list' : 'Fra sofavegg til karm'} (cm)</span><input type="number" id="op-pos" min="0" max="${openingCm(run.max - run.min)}" step="0.05" value="${openingCm(o.pos - run.min)}"></label>`;
  else h += `<label class="field"><span>Avstand fra veggenden (cm)</span><input type="range" id="op-pos" min="2" max="${Math.max(2, cm(L - o.w) - 2)}" step="0.05" value="${openingCm(o.pos - o.w / 2)}"></label>`;
  if (isDoor) h += `<div class="grid2"><label class="field"><span>Hengsler</span><select id="op-hinge"><option value="start"${o.hinge !== 'end' ? ' selected' : ''}>Venstre</option><option value="end"${o.hinge === 'end' ? ' selected' : ''}>Høyre</option></select></label>
    <label class="field"><span>Åpnes mot</span><select id="op-swing"><option value="1"${o.swing !== -1 ? ' selected' : ''}>${esc(sideRooms(w, 1))}</option><option value="-1"${o.swing === -1 ? ' selected' : ''}>${esc(sideRooms(w, -1))}</option></select></label></div>
    <label class="field"><span>Åpningsvinkel</span><input type="range" id="op-open" min="0" max="110" step="5" value="${o.open || 0}"></label>`;
  if (o.type === 'window') h += `<label class="field"><span>Antall ruter</span><select id="op-panes">${[1, 2, 3, 4].map(n => `<option${n === (o.panes || 1) ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
  if (o.type !== 'opening') h += `<div class="sec"><h4>${isDoor ? 'Dørfarge' : 'Karmfarge'}</h4><div class="sw-grid" data-sw="op-col">${['#F4F3EF', '#E7E6E1', '#2B2B2B', '#5D4231', '#C4864A', '#3E584A', '#2D3D54'].map(c => `<button class="sw${c === o.color ? ' on' : ''}" data-key="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}<input type="color" id="op-col-custom" value="${o.color || '#f4f3ef'}" aria-label="Egen farge"></div></div>`;
  h += `<div class="row"><button class="btn" id="op-wall">Rediger veggen</button><button class="btn danger" id="op-del">Fjern</button></div></div>`;
  return h;
}
const ROOM_PALETTES = {
  dry: [
    { name: 'Boutique Hotel', sub: 'Mørk valnøtt · umbra', floor: 'herring_walnut_dark', wall: 'paint_umber_taupe', ceil: 'paint_warm', colorDrench: true, dots: ['#492E1F', '#6E5F4F', '#EEE7DA'] },
    { name: 'Valnøtt og kalk', sub: 'Mørkt fiskebein · Marrakesh', floor: 'herring_walnut_dark', wall: 'limewash_marrakesh', ceil: 'paint_warm', dots: ['#492E1F', '#93816E', '#EEE7DA'] },
    { name: 'Palermo', sub: 'Mørk eik med frise · varm sand', floor: 'palermo', wall: 'limewash_sand', ceil: 'paint_white', dots: ['#94613D', '#BFB095', '#F3F1EA'] },
    { name: 'Planlagt oppussing', sub: 'Gerflor eik · varmhvit', floor: 'gerflor_herring', wall: 'paint_warm', ceil: 'paint_white', dots: ['#C6A378', '#EEE7DA', '#F3F1EA'] },
    { name: 'Studio Green', sub: 'Mørk valnøtt · dyp grønn', floor: 'herring_walnut_dark', wall: 'paint_studio_green', ceil: 'paint_warm', colorDrench: true, dots: ['#492E1F', '#2F3B31', '#EEE7DA'] },
  ],
  bath: [
    { name: 'Planlagte fliser', sub: 'Terra · Dove · eikespiler', floor: 'mosaic_terra', wall: 'tile_dove_60', ceil: 'slats_oak', dots: ['#CBBFA9', '#CFCBC2', '#CFAF85'] },
    { name: 'Original 2019', sub: 'Greige stein · hvitt tak', floor: 'tile_greige', wall: 'tile_greige', ceil: 'paint_white', dots: ['#C3B6A8', '#C3B6A8', '#F3F1EA'] },
    { name: 'Mørkt spa', sub: 'Mørk stein · spiler', floor: 'tile_dark', wall: 'microcement', ceil: 'slats_oak', dots: ['#4A4C4E', '#D2CDC4', '#CFAF85'] },
    { name: 'Lyst spa', sub: 'Sømløs mikrosement', floor: 'microcement', wall: 'microcement', ceil: 'paint_white', dots: ['#D2CDC4', '#D2CDC4', '#F3F1EA'] },
  ],
};
function wireRoomTabs(activeTab) {
  const tabs = $$('.room-tabs [role="tab"]', insp);
  const activate = tab => {
    for (const button of tabs) {
      const active = button === tab;
      button.tabIndex = active ? 0 : -1;
      button.setAttribute('aria-selected', String(active));
      $('#' + button.getAttribute('aria-controls'), insp).hidden = !active;
    }
    $('.pbody', insp).scrollTop = 0;
    refreshSelection();
  };
  for (const [index, tab] of tabs.entries()) {
    tab.onclick = () => activate(tab);
    tab.onkeydown = e => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault(); e.stopPropagation();
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1
        : (index + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      tabs[next].focus(); activate(tabs[next]);
    };
  }
  if (activeTab === 'rm-details-tab') activate(tabs[1]);
}

function finishPicker(label, key, grid) {
  const name = matName(key);
  return `<details class="acc finish"><summary>
    <i class="sample" aria-hidden="true" style="${esc(swatchCss(key))}"></i>
    <span>${label}<small title="${esc(name)}">${esc(key === 'gerflor_herring' ? 'Gerflor · Fiskebein' : name)}</small></span>
  </summary><div class="acc-body">${grid}</div></details>`;
}

const guideForRoom={r_living:'#stue-1-akse',r_dining:'#spisestue-1-akse',r_kitchen:'#kjokken-1',r_entry:'#gang-1-akse',r_bed1:'#soverom1-1-akse',r_bed2:'#soverom2-1-akse'};
function roomPanel(r, s) {
  if (!r) return ''; const f = FACES.find(x => x.room.id === r.id);
  const pals = r.id === 'r_bath' ? ROOM_PALETTES.bath : ROOM_PALETTES.dry;
  const hall = r.id === 'r_entry' ? `<div class="sec"><h4>Gang til bad</h4>${swGrid('rhc', matKeys('c'), r.hallCeil || null, { def: true, custom: true })}</div>` : '';
  let h = `<div class="ihead room-head">
    <h3><input type="text" id="rm-name" value="${esc(r.name)}" aria-label="Romnavn" title="Endre romnavn"><small>${f ? fmtA(f.face.innerArea) : ''}</small></h3>
    <button class="btn icon-only" id="inspClose" aria-label="Lukk"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m5 5 14 14m0-14L5 19"/></svg></button>
  </div>
  <div class="room-tabs" role="tablist" aria-label="Rominnstillinger">
    <button id="rm-materials-tab" role="tab" aria-selected="true" aria-controls="rm-materials">Materialer</button>
    <button id="rm-details-tab" role="tab" aria-selected="false" aria-controls="rm-details" tabindex="-1">Detaljer</button>
  </div>
  <div class="pbody">
    <section id="rm-materials" role="tabpanel" aria-labelledby="rm-materials-tab">
      ${finishPicker('Gulv', r.floor, swGrid('rf', matKeys('f'), r.floor) +
        (r.id === 'r_bath' ? '' : '<a class="item-link" href="./gulvguide.html' + (guideForRoom[r.id] || '') + '">Leggeguide for Palermo ↗</a>'))}
      ${finishPicker('Vegger', r.wall, swGrid('rw', wallKeys(), r.wall, { custom: true }))}
      ${finishPicker('Tak', r.ceil, swGrid('rc', matKeys('c'), r.ceil, { custom: true }) + hall)}
      <details class="acc finish style-picker"><summary>
        <i class="sample" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M12 2a10 10 0 1 0 0 20c3.3 0 1-4 4-4h1a5 5 0 0 0 5-5C22 7 18 2 12 2Z"/><circle cx="7" cy="9" r="1"/><circle cx="12" cy="6" r="1"/><circle cx="17" cy="9" r="1"/><circle cx="6" cy="14" r="1"/></svg></i>
        <span>Romstil</span></summary><div class="acc-body"><div class="palettes">${pals.map((p, i) => `<button class="pal-btn" data-pal="${i}" type="button"><span class="pal-dots">${p.dots.map(c => `<i style="background:${c}"></i>`).join('')}</span><b>${esc(p.name)}</b><small>${esc(p.sub)}</small></button>`).join('')}</div></div>
      </details>
      ${roomCostHtml(r)}
    </section>
    <section id="rm-details" role="tabpanel" aria-labelledby="rm-details-tab" hidden>`;
  if (r.id === 'r_bed1') h += `<div class="sec"><h4>Byggeguide (Forslag 3)</h4><a class="item-link" href="./byggeguide.html">Valnøttvegg med kuttplan og tegninger ↗</a></div>`;
  if (f) h += `<details class="acc" data-room-dimensions><summary>Mål og vegglengder</summary><div class="acc-body">${dimsSection(f.face.inner, survey.budget[r.id]?.dimensions[0] ?? r.ref, r.refNote, r)}<button class="btn" id="rm-plan" style="justify-content:center">Mål i plantegningen</button></div></details>`;
  if (r.id === 'r_living') {
    const wall = findWall('e3');
    const details = livingWindowDetails(wall, wall?.openings?.find(o => o.id === 'o_lwin'));
    if (details) h += details + '<button class="btn" id="rm-window">Rediger vinduet</button>';
  }
  if (r.id === 'r_bed2') {
    const wall = findWall('i4');
    const details = bedroomDoorDetails(wall, wall?.openings?.find(o => o.id === 'o_b2door'));
    if (details) h += details + '<button class="btn" id="rm-door">Rediger døra</button>';
  }
  const pw = f ? [...new Set(f.face.ws)].filter(w => w && !w.open && (w.openings || []).some(o => o.type === 'window' || o.type === 'balcony')) : [], ip = f ? interiorPoint(f.face.poly) : [0, 0];
  const compass = w => { const m = [(w.a[0] + w.b[0]) / 2 - ip[0], (w.a[1] + w.b[1]) / 2 - ip[1]]; return Math.abs(m[0]) > Math.abs(m[1]) ? (m[0] > 0 ? 'sør' : 'nord') : (m[1] > 0 ? 'vest' : 'øst'); };
  const pocketSel = pw.length || r.pocket ? `<label class="field"><span>Gardinskinne i taket</span><select id="rm-pocket">${[['', 'Ingen'], ...pw.map(w => [w.id, 'Langs vinduene mot ' + compass(w)])].map(([k, v]) => `<option value="${k}"${(r.pocket || '') === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>` : '';
  h += `<details class="acc"><summary>Takhøyde, lister og panel</summary><div class="acc-body">
    <label class="field"><span>Nedsenket tak (cm)</span><input type="number" id="rm-drop" min="0" max="80" step="1" value="${cm(r.drop || 0)}"></label>
    ${pocketSel}
    <label class="check"><input type="checkbox" id="rm-skirt"${r.skirt !== false ? ' checked' : ''}> Gulvlister</label>
    <label class="check"><input type="checkbox" id="rm-drench"${r.colorDrench ? ' checked' : ''}> Lister og karmer i veggfargen</label>
    <label class="field"><span>Veggpanel</span><select id="rm-panels">${[['', 'Ingen'], ['tall', 'Høye speilpaneler'], ['dado', 'Brystningslist og speilpaneler']].map(([k, v]) => `<option value="${k}"${(r.panels || '') === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
    <div class="row"><button class="btn" id="rm-allfloor">Bruk gulvet i alle tørre rom</button><button class="btn" id="rm-clear">Tilbakestill vegger</button></div>
  </div></details>`;
  const ph = photosOk ? PHOTOS.map((p, i) => [p, i]).filter(([p]) => p[1] === r.name) : [];
  const rr = RENDERS.map((p, i) => [p, i]).filter(([p]) => p[1] === r.name);
  if (rr.length) h += `<details class="acc"><summary>Inspirasjon</summary><div class="acc-body"><div class="photos renders">${rr.map(([p, i]) => `<button data-render="${i}" aria-label="${esc(p[2])}"><img src="${RENDER_BASE}${p[0]}.webp" alt="${esc(p[2])}" loading="lazy"></button>`).join('')}</div></div></details>`;
  if (ph.length) h += `<details class="acc"><summary>Bilder fra annonsen</summary><div class="acc-body"><div class="photos">${ph.map(([p, i]) => `<button data-photo="${i}" aria-label="${esc(p[2])}"><img src="${PHOTO_BASE}${p[0]}.jpg" alt="${esc(p[2])}" loading="lazy"></button>`).join('')}</div></div></details>`;
  return h + `</section></div>
    <div class="cta-row">
      <button class="btn primary" id="rm-furnish"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M4 11V8q0-4 4-4h8q4 0 4 4v3M4 18v2m16-2v2M3 11a2 2 0 0 1 2 2v1h14v-1a2 2 0 1 1 4 0v5H1v-5a2 2 0 0 1 2-2Z"/></svg>Møbler rommet</button>
      <button class="btn" id="rm-walk">Gå inn</button>
    </div>`;
}
// measurements of a room: overall size vs the listing, then every wall face as a chain split at openings
function dimsSection(poly, ref, refNote, room) {
  const edges = polyEdges(poly), xs = poly.map(p => p[0]), zs = poly.map(p => p[1]);
  const W = Math.max(...xs) - Math.min(...xs), L = Math.max(...zs) - Math.min(...zs);
  let h = `<div class="sec"><h4>Innvendige mål</h4><dl class="facts"><dt>${room?.id === 'r_entry' ? 'Yttermål for L-formen' : 'Mål på plantegningen'}</dt><dd>${W.toFixed(2)} × ${L.toFixed(2)} m</dd>`;
  if (room?.id === 'r_entry') {
    const parts = survey.budget.r_entry.dimensions;
    h += parts.map(([w,l],i) => `<dt>${i ? 'Gang til bad' : 'Entré'} · grunnmål</dt><dd>${w.toFixed(2)} × ${l.toFixed(2)} m</dd>`).join('');
    h += `<dt>Åpning mot stua · grunnmål</dt><dd>${survey.guide.passage/10} cm</dd>`;
  } else if (ref) {
    const ok = Math.abs(W - ref[0]) < 0.006 && (ref[1] == null || Math.abs(L - ref[1]) < 0.006);
    h += `<dt>Grunnmål</dt><dd>${ref[0].toFixed(2)}${ref[1] != null ? ' × ' + ref[1].toFixed(2) + ' m' : ' m bredde'} <span class="${ok ? 'ok' : 'warn'}">${ok ? '✓' : '≠'}</span></dd>`;
  }
  if (room) {
    const cs = poly.map(p => ceilAt(p[0], p[1]) - (room.drop || 0)), lo = Math.min(...cs), hi = Math.max(...cs);
    h += `<dt>Takhøyde</dt><dd>${hi - lo < 0.01 ? lo.toFixed(2) : lo.toFixed(2) + '–' + hi.toFixed(2)} m</dd>`;
  }
  h += `</dl><div>`;
  for (const e of edges) h += `<div class="dimrow"><span>${e.name}vegg</span><span class="dl">${e.L.toFixed(2)} m</span>${e.segs.length > 1 ? `<span class="dc">${e.segs.map(sg => sg.type === 'wall' ? segmentM(sg.t1 - sg.t0) : `<i>${OPN[sg.type]} ${segmentM(sg.t1 - sg.t0)}</i>`).join(' · ')}</span>` : ''}</div>`;
  return (h + `</div></div>`).replace(/(\d)\.(\d)/g, '$1,$2');
}
function balconyPanel() {
  return head('Balkong', `${fmtM(BALC.x1-BALC.x0)} × ${fmtM(BALC.z1-BALC.z0)} · Overbygd mot øst`) + `<div class="pbody">${dimsSection([[BALC.x0, BALC.z0], [BALC.x1, BALC.z0], [BALC.x1, BALC.z1], [BALC.x0, BALC.z1]])}<div class="sec"><h4>Balkonggulv</h4>${swGrid('bf', matKeys('d'), state.settings.balconyFloor)}</div></div>`;
}
function roofPanel() {
  return head('Yttertak', 'Pulttak med membran') + `<div class="pbody"><label class="check"><input type="checkbox" id="rf-show"${state.settings.showRoof ? ' checked' : ''}> Vis yttertak</label><div class="sec"><h4>Taktekking</h4>${swGrid('rfm', matKeys('r'), state.settings.roofMat)}</div></div>`;
}

// ---------- hint bar ----------
function turnButtons(prefix) {
  return ['venstre', 'høyre'].map((side, n) => {
    const label = 'Snu 90° mot ' + side;
    return `<button class="btn turn" id="${prefix}-${n ? 'r' : 'l'}90" data-turn="${n ? -90 : 90}"
      aria-label="${label}" title="${label} (${n ? 'R' : 'Skift+R'})">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path transform="${n ? 'translate(24 0) scale(-1 1)' : ''}" d="M4 4v6h6M4.3 10A8.2 8.2 0 1 1 5 16"/></svg>90°</button>`;
  }).join('');
}
function bindTurnButtons(root) {
  for (const b of $$('[data-turn]', root)) b.onclick = () => adjustFurniture(+b.dataset.turn);
}
function renderHint() {
  const h = $('#hint'); let txt = '', extra = '';
  if (placing) {
    const verb = { add: 'Plasser', move: 'Flytt hit', copy: 'Plasser kopi', swap: 'Bytt' }[placing.action];
    txt = `<b>${esc(shortItemName(CAT[placing.type]))}</b> · <span id="placementStatus"></span><small>Trykk på gulvet eller dra til ønsket sted</small>`;
    extra = `<div class="placement-controls">
      <button class="btn" id="hintCancel">Avbryt</button>
      ${turnButtons('hint')}
      <button class="btn primary" id="hintPlace" title="Bekreft plassering (Enter)">${verb}</button>
    </div>
    <div class="fine-position" role="group" aria-label="Finjuster plassering">
      <span>1 cm</span>
      ${[['left','venstre',-90],['up','opp',0],['down','ned',180],['right','høyre',90]].map(([key,label,angle]) =>
        `<button class="btn" data-nudge="${key}" title="Flytt 1 cm ${label}" aria-label="Flytt 1 cm ${label}"><svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"><path transform="rotate(${angle} 12 12)" d="M5 11l7-7 7 7M12 4v16"/></svg></button>`).join('')}
    </div>`;
  } else if (view.tool === 'wall') {
    txt = 'Klikk på gulvet for å tegne vegger. Dobbeltklikk for å avslutte.';
    extra = '<button class="btn primary" id="hintDone">Ferdig</button>';
  } else if (view.tool === 'measure') {
    txt = 'Velg to punkter for å måle';
    if (measures.length) extra = '<button class="btn" id="hintClear">Fjern mål</button>';
    extra += '<button class="btn primary" id="hintDone">Ferdig</button>';
  } else if (view.mode === 'plan') {
    extra = `<label class="check" style="font-size:12px"><input type="checkbox" id="hintClearances"${view.clearances ? ' checked' : ''}> Dørslag og kollisjoner</label>`;
    if (UNDER.ok) extra += `<label class="check" style="font-size:12px"><input type="checkbox" id="hintUnder"${view.underlay ? ' checked' : ''}> Original plantegning</label>`;
  }
  h.innerHTML = txt || extra ? `${txt ? `<span class="txt">${txt}</span>` : ''}${extra}` : '';
  if (placing) {
    bindTurnButtons(h);
    for (const b of $$('[data-nudge]', h)) b.onclick = e => adjustFurniture(b.dataset.nudge, e.shiftKey);
    $('#hintCancel').onclick = cancelPlacement;
    $('#hintPlace').onclick = () => confirmPlacement();
    drawGhost();
  }
  $('#hintDone')?.addEventListener('click', () => setTool('select'));
  $('#hintClearances')?.addEventListener('change', e => { view.clearances = e.target.checked; buildPlanGuides(); markDirty(); });
  $('#hintClear')?.addEventListener('click', () => { measures.length = 0; drawToolPreview(); renderHint(); });
  $('#hintUnder')?.addEventListener('change', e => { view.underlay = e.target.checked; FLOORT.clear(); updateSky(); rebuild({ all: true }); updateUnderlay(); });
}

// ---------- left panel ----------
let curTab = 'rooms', furnCat = 'All', furnSub = 'All', furnBrand = 'All', furnTag = 'All', furnSize = 'All', furnSort = 'featured', furnQ = '', furnContext = '';
let furnFilterOpen = false, furnWide = false, swapTarget = null;
function clearSwap() {
  if (!swapTarget) return;
  swapTarget = null; furnContext = '';
  if (curTab === 'furnish') renderLeft();
}
try { curTab = localStorage.getItem('msv11c.tab') || 'rooms'; } catch { }
if (!['rooms', 'furnish', 'build', 'listing'].includes(curTab)) curTab = 'rooms';
function setFurnWide(on) {
  furnWide = !!on && curTab === 'furnish';
  $('#left')?.classList.toggle('wide', furnWide);
  const wb = $('#furnWideBtn');
  if (wb) { wb.classList.toggle('on', furnWide); wb.setAttribute('aria-pressed', String(furnWide)); }
}
function openTab(tab) {
  if (!['rooms', 'furnish', 'build', 'listing'].includes(tab)) return;
  if (tab !== 'furnish') clearSwap();
  if (placing) cancelTools();
  curTab = tab;
  try { localStorage.setItem('msv11c.tab', curTab); } catch { }
  if (curTab !== 'furnish') setFurnWide(false);
  if (typeof editorOpenDrawer === 'function') editorOpenDrawer(false);
  renderLeft();
}
const SUB_ORDER = [
  'Sofas', 'Armchairs', 'TV & media', 'Instruments', 'Bookshelves', 'Coffee & side tables',
  'Dining tables', 'Chairs & benches', 'Sideboards & vitrines', 'Plants & decor',
  'Rugs & textiles', 'Lighting', 'Beds', 'Wardrobes', 'Dressers & nightstands', 'Desks & office',
  'Cabinets & islands', 'Wall cabinets', 'Appliances', 'Backsplash',
  'Vanity & storage', 'Shower & tub', 'Seating', 'Tables & grill',
  'Wall & mirrors', 'Hallway', 'Fixtures', 'Architectural',
];
const ROOM_SUB_ORDER = {
  Living: ['Sofas', 'Armchairs', 'TV & media', 'Instruments', 'Bookshelves', 'Coffee & side tables', 'Sideboards & vitrines', 'Plants & decor', 'Rugs & textiles', 'Lighting', 'Wall & mirrors', 'Fixtures'],
  Dining: ['Dining tables', 'Chairs & benches', 'Sideboards & vitrines', 'Lighting', 'Plants & decor', 'Rugs & textiles', 'Bookshelves', 'Wall & mirrors', 'Fixtures'],
  Bedroom: ['Beds', 'Wardrobes', 'Dressers & nightstands', 'Desks & office', 'Instruments', 'Bookshelves', 'Sofas', 'Armchairs', 'Plants & decor', 'Rugs & textiles', 'Lighting', 'Wall & mirrors', 'Fixtures'],
  Decor: ['Plants & decor', 'Wall & mirrors', 'Hallway', 'Lighting', 'Chairs & benches', 'Wardrobes'],
};
function subOrderFor(cat) { return ROOM_SUB_ORDER[cat] || SUB_ORDER; }
const TAG_LABELS = {
  curved: 'Curved / Organic',
  round: 'Round / Oval',
  chaise: 'Chaise / L-shape',
  fluted: 'Fluted / Slatted',
  glass: 'Glass / Vitrine',
  extendable: 'Extendable',
  boucle: 'Bouclé / Plush',
  nordic: 'Nordic wood',
  industrial: 'Metal / Industrial',
  wall: 'Wall / Floating',
};
const TAG_ORDER = Object.keys(TAG_LABELS);
const STD_META = {
  sofa: ['Sofas', null, ['nordic']], sofa2: ['Sofas', null, ['nordic']], sofa_l: ['Sofas', null, ['chaise']],
  armchair: ['Armchairs', null, ['nordic']], footstool: ['Armchairs'], pouf: ['Armchairs', null, ['round']],
  coffee: ['Coffee & side tables', null, ['nordic']], coffee_round: ['Coffee & side tables', null, ['round']], coffee_block: ['Coffee & side tables'], side_drum: ['Coffee & side tables', null, ['round']],
  tvbench: ['TV & media'], tv: ['TV & media', null, ['wall']],
  bookshelf: ['Bookshelves', ['Living', 'Bedroom']], display: ['Bookshelves', ['Living', 'Dining'], ['glass']],
  sideboard: ['Sideboards & vitrines', ['Dining', 'Living'], ['nordic']], sideboard_fluted: ['Sideboards & vitrines', ['Dining', 'Living'], ['fluted']],
  rug: ['Rugs & textiles', ['Living', 'Dining', 'Bedroom']], rug_round: ['Rugs & textiles', ['Living', 'Dining', 'Bedroom'], ['round']], curtain: ['Rugs & textiles', ['Living', 'Dining', 'Bedroom']],
  floorlamp: ['Lighting', ['Living', 'Dining', 'Bedroom', 'Decor']], sconce: ['Lighting', ['Living', 'Dining', 'Bedroom', 'Decor'], ['wall']],
  pendant: ['Lighting', ['Dining', 'Living', 'Decor'], ['round']], petal: ['Lighting', ['Dining', 'Living', 'Decor'], ['curved']], track: ['Lighting', ['Dining', 'Kitchen', 'Decor'], ['industrial']],
  tablelamp: ['Lighting', ['Decor', 'Living', 'Dining', 'Bedroom']], lamp_ceramic: ['Lighting', ['Decor', 'Living', 'Dining', 'Bedroom'], ['round']], spots: ['Lighting', ['Decor', 'Kitchen', 'Dining', 'Bath']],
  radiator: ['Fixtures', ['Living', 'Dining', 'Bedroom']],
  dining: ['Dining tables', null, ['nordic']], dining_round: ['Dining tables', null, ['round']],
  chair: ['Chairs & benches', null, ['nordic']], chair_uph: ['Chairs & benches', null, ['curved']], stool: ['Chairs & benches', ['Dining', 'Kitchen'], ['round']], bench: ['Chairs & benches', ['Dining', 'Decor'], ['nordic']],
  bed_double: ['Beds'], bed_single: ['Beds'],
  wardrobe: ['Wardrobes', ['Bedroom', 'Decor']], closet: ['Wardrobes', ['Bedroom', 'Decor']],
  dresser: ['Dressers & nightstands'], nightstand: ['Dressers & nightstands'], nightstand_float: ['Dressers & nightstands', ['Bedroom'], ['wall', 'nordic']],
  walnut_wall: ['Wall & mirrors', ['Bedroom', 'Living'], ['wall', 'fluted']],
  globe_flush: ['Lighting', ['Bedroom', 'Living', 'Dining', 'Decor'], ['round']],
  kitchen_decor: ['Plants & decor', ['Kitchen', 'Decor'], ['nordic']],
  olive_tree: ['Plants & decor', ['Living', 'Dining', 'Bedroom', 'Decor'], ['nordic']],
  olive_vase: ['Plants & decor', ['Dining', 'Living', 'Bedroom', 'Decor'], ['round']],
  desk: ['Desks & office'], office_chair: ['Desks & office'],
  base: ['Cabinets & islands'], sink: ['Cabinets & islands'], counter_open: ['Cabinets & islands'], island: ['Cabinets & islands'], tall_cab: ['Cabinets & islands'],
  upper: ['Wall cabinets', null, ['wall']], upper_open: ['Wall cabinets', null, ['wall']], spice: ['Wall cabinets', null, ['wall']],
  oven: ['Appliances'], dishwasher: ['Appliances'], fridge: ['Appliances'], hood: ['Appliances'],
  backsplash: ['Backsplash', null, ['wall']],
  vanity: ['Vanity & storage'], tall_bath: ['Vanity & storage', null, ['wall']], mirror_led: ['Vanity & storage', null, ['wall', 'glass']],
  shower: ['Shower & tub', null, ['glass']], bathtub: ['Shower & tub'],
  toilet: ['Fixtures'], washer: ['Fixtures'], towel: ['Fixtures', null, ['wall']],
  lounger: ['Seating'], grill: ['Tables & grill'], side_table: ['Tables & grill', null, ['round']],
  art: ['Wall & mirrors', ['Decor', 'Living', 'Dining', 'Bedroom'], ['wall']], shelf: ['Wall & mirrors', ['Decor', 'Living', 'Dining', 'Bedroom'], ['wall']], mirror: ['Wall & mirrors', ['Decor', 'Bedroom', 'Living'], ['wall', 'glass']],
  box: ['Architectural'], column: ['Architectural'],
};
const itemSub = d => d.sub || STD_META[d.type]?.[0] || d.cat;
const itemRooms = d => d.rooms || STD_META[d.type]?.[1] || [d.cat];
const itemTags = d => d.tags || STD_META[d.type]?.[2] || [];

const ROOM_TO_CAT = { r_living: 'Living', r_dining: 'Dining', r_kitchen: 'Kitchen', r_bed1: 'Bedroom', r_bed2: 'Bedroom', r_bath: 'Bath', r_entry: 'Decor', balcony: 'Outdoor' };
function furnishForRoom(roomId) {
  clearSwap();
  const r = roomId === 'balcony' ? { name: 'Balkong' } : findRoom(roomId);
  furnCat = ROOM_TO_CAT[roomId] || 'All';
  furnSub = 'All'; furnBrand = 'All'; furnTag = 'All'; furnSize = 'All'; furnQ = '';
  furnContext = r ? r.name : '';
  openTab('furnish');
}
function swapItemCategory(it) {
  const d = CAT[it.type]; if (!d) return;
  furnCat = d.cat; furnSub = itemSub(d); furnBrand = 'All'; furnTag = 'All'; furnSize = 'All'; furnQ = '';
  swapTarget = it;
  furnContext = `Bytt ${shortItemName(d)}`;
  openTab('furnish');

}
function renderLeft() {
  const rS = $('#roomStrip')?.scrollLeft || 0, sS = $('#subStrip')?.scrollLeft || 0;
  $$('.tabs button').forEach(b => {
    const active = b.dataset.tab === curTab;
    b.classList.toggle('on', active);
    b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(active)); b.setAttribute('aria-controls', 'leftBody'); b.tabIndex = active ? 0 : -1;
  });
  const el = $('#leftBody');
  el.setAttribute('role', 'tabpanel');
  el.setAttribute('aria-labelledby', $(`.tabs button[data-tab="${curTab}"]`)?.id || 'tabRooms');
  el.classList.toggle('furn-mode', curTab === 'furnish');
  el.innerHTML = ({ rooms: roomsTab, furnish: furnishTab, build: buildTab, listing: listingTab }[curTab])();
  ({ rooms: wireRooms, furnish: wireFurnish, build: wireBuild, listing: wireListing }[curTab])(el);
  if (curTab === 'furnish') {
    const rs = $('#roomStrip', el), ss = $('#subStrip', el);
    if (rs) { rs.scrollLeft = rS; rs.querySelector('button.on')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }); }
    if (ss) { ss.scrollLeft = sS; ss.querySelector('button.on')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }); }
  }
  if (typeof editorSync === 'function') editorSync();
}
function renderLeftLight() { if (curTab === 'rooms') renderLeft(); }
$$('.tabs button').forEach(b => b.onclick = () => openTab(b.dataset.tab));
function roomsTab() {
  const fs = typeof editorRoomFaces === 'function' ? editorRoomFaces() : FACES.filter(f => f.room.id);
  const activeId = typeof editorCurrentRoomId === 'function' ? editorCurrentRoomId() : view.sel?.kind === 'room' ? view.sel.id : null;
  return `<button id="editorOverviewBtn" aria-pressed="false" title="Vis hele boligen i 3D"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="m2 7 10-5 10 5-10 5Zm0 5 10 5 10-5M2 17l10 5 10-5"/></svg>Hele boligen</button>
    <div class="editor-room-list" aria-label="Rom">${fs.map((f, i) => `<button class="li editor-room-row${activeId === f.room.id ? ' on' : ''}" data-room="${esc(f.room.id)}" aria-current="${activeId === f.room.id ? 'true' : 'false'}"><span class="editor-room-number">${String(i + 1).padStart(2, '0')}</span><span class="editor-room-copy nm">${esc(f.room.name)}</span><span class="editor-room-area val">${fmtA(f.face.innerArea)}</span></button>`).join('')}
    <button class="li editor-room-row${view.sel?.kind === 'balcony' ? ' on' : ''}" data-balc="1"><span class="editor-room-number">${String(fs.length + 1).padStart(2, '0')}</span><span class="editor-room-copy nm">Balkong</span><span class="editor-room-area val">${fmtA((BALC.x1 - BALC.x0) * (BALC.z1 - BALC.z0))}</span></button></div>`;
}
function wireRooms(el) {
  $$('[data-room]', el).forEach(b => { b.onclick = e => {
    if (typeof editorFocusRoom === 'function' && editorFocusRoom(b.dataset.room, { focus: e.detail === 0 })) return;
    setTool('select'); select({ kind: 'room', id: b.dataset.room }); frameRoom(b.dataset.room);
  }; });
  $('[data-balc]', el).onclick = e => editorFocusRoom('balcony', { focus: e.detail === 0 });
}
function furnishTab() {
  const allItems = Object.values(CAT), q = furnQ.trim().toLowerCase();
  const qNorm = q
    .replace(/sjeselong/g, 'chaise').replace(/spisebord/g, 'dining table').replace(/sofabord/g, 'coffee table')
    .replace(/kommode/g, 'drawer').replace(/lenestol/g, 'chair').replace(/skjenk/g, 'sideboard')
    .replace(/garderobe/g, 'wardrobe').replace(/bokhylle/g, 'bookcase').replace(/hylle/g, 'shelf')
    .replace(/tv[- ]?benk|mediabenk/g, 'tv bench').replace(/vitrineskap/g, 'vitrine')
    .replace(/spisestol/g, 'dining chair').replace(/benk/g, 'bench').replace(/taklampe|lampe/g, 'lamp')
    .replace(/teppe/g, 'rug').replace(/seng/g, 'bed').replace(/skrivebord/g, 'desk')
    .replace(/plante|tre/g, 'olive tree').replace(/speil/g, 'mirror').replace(/rund|oval/g, 'round')
    .replace(/buet|kurvet/g, 'curved').replace(/spile/g, 'fluted');
  const brandMatch = d => furnBrand === 'All' || (furnBrand === 'Standard' ? !d.brand : d.brand === furnBrand);
  const roomMatch = d => furnCat === 'All' || itemRooms(d).includes(furnCat);
  const tagMatch = d => furnTag === 'All' || itemTags(d).includes(furnTag);
  const sizeMatch = d => furnSize === 'All' || (furnSize === 'sm' ? d.w <= 1.2 : furnSize === 'md' ? d.w <= 1.8 : d.w > 1.8);
  const qMatch = d => {
    if (!q) return true;
    const keys = [d.cat, itemSub(d), ...itemRooms(d), ...itemTags(d)];
    const hay = [shortItemName(d), d.name, d.brand, ...keys, ...keys.map(furnitureLabel), ...itemTags(d).map(t => TAG_LABELS[t])].join(' ').toLowerCase();
    return hay.includes(q) || hay.includes(qNorm);
  };
  const brandCounts = new Map();
  for (const { brand } of allItems) if (brand) brandCounts.set(brand, (brandCounts.get(brand) || 0) + 1);
  const brands = [...brandCounts.keys()];

  const baseRoom = allItems.filter(d => brandMatch(d) && roomMatch(d) && tagMatch(d) && sizeMatch(d) && qMatch(d));
  const subCounts = new Map();
  for (const d of baseRoom) { const s = itemSub(d); subCounts.set(s, (subCounts.get(s) || 0) + 1); }
  const ord = subOrderFor(furnCat);
  const availSubs = [...subCounts.keys()].sort((a, b) => {
    const ia = ord.indexOf(a), ib = ord.indexOf(b);
    return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
  });
  if (furnSub !== 'All' && !subCounts.has(furnSub)) furnSub = 'All';

  // Available tags for current Room + Type + Brand + Size (so user never clicks an empty tag!)
  const tagPool = allItems.filter(d => brandMatch(d) && roomMatch(d) && sizeMatch(d) && qMatch(d) && (furnSub === 'All' || itemSub(d) === furnSub));
  const tagCounts = new Map();
  for (const d of tagPool) for (const t of itemTags(d)) tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
  const availTags = TAG_ORDER.filter(t => tagCounts.has(t) || t === furnTag);

  const sortItems = arr => {
    if (furnSort === 'w_asc') return [...arr].sort((a, b) => a.w - b.w);
    if (furnSort === 'w_desc') return [...arr].sort((a, b) => b.w - a.w);
    if (furnSort === 'az') return [...arr].sort((a, b) => shortItemName(a).localeCompare(shortItemName(b), 'nb-NO'));
    // Use the same catalog order for the featured rotation and brand filters.
    const buckets = brands.map(brand => arr.filter(d => d.brand === brand));
    const out = [], maxL = Math.max(0, ...buckets.map(b => b.length));
    for (let i = 0; i < maxL; i++) for (const b of buckets) if (b[i]) out.push(b[i]);
    return [...out, ...arr.filter(d => !d.brand)];
  };
  const list = sortItems(baseRoom.filter(d => furnSub === 'All' || itemSub(d) === furnSub));

  const filterCount = (furnBrand !== 'All' ? 1 : 0) + (furnTag !== 'All' ? 1 : 0) + (furnSize !== 'All' ? 1 : 0) + (furnSort !== 'featured' ? 1 : 0);
  const brandChips = [['All', 'Alle'], ...brands.map(b => [b, `${b} (${brandCounts.get(b)})`]), ['Standard', 'Standard']];
  const sizeChips = [['All', 'Alle bredder'], ['sm', '≤ 120 cm'], ['md', '≤ 180 cm'], ['lg', '> 180 cm']];
  const sortOpts = [['featured', 'Utvalgte'], ['w_asc', 'Smalest først'], ['w_desc', 'Bredest først'], ['az', 'Navn A–Å']];
  const featBadge = d => {
    const t = itemTags(d);
    if (t.includes('extendable')) return 'UTTREKK';
    if (d.chaise) return 'SJESELONG';
    if (t.includes('curved') && !d.brand?.includes('JYSK')) return 'BUET';
    if (t.includes('glass')) return 'GLASS';
    if (t.includes('fluted')) return 'RILLER';
    if (t.includes('round')) return 'RUND';
    if (t.includes('wall') && d.y > 0.1) return 'VEGG';
    return '';
  };
  const cardHtml = d => {
    const fb = featBadge(d);
    return `<button class="card" data-type="${d.type}" title="${esc(shortItemName(d))}"><span class="card-thumb"><img alt="" data-thumb="${d.type}" ${THUMBS.has(d.type) ? `src="${THUMBS.get(d.type)}"` : ''}>${d.brand ? `<span class="brand-tag ${d.brand.toLowerCase()}">${d.brand.toUpperCase()}</span>` : ''}${fb ? `<span class="feat-tag">${fb}</span>` : ''}</span><b>${esc(shortItemName(d))}</b><small>${itemSizeText(d)}</small></button>`;
  };

  // Active removable chips
  const activePills = [];
  if (furnContext) activePills.push(`<button class="af-chip" data-clear="ctx" type="button">${esc(furnContext)} ✕</button>`);
  if (furnBrand !== 'All') activePills.push(`<button class="af-chip" data-clear="brand" type="button">${esc(furnBrand)} ✕</button>`);
  if (furnTag !== 'All') activePills.push(`<button class="af-chip" data-clear="tag" type="button">${esc(furnitureLabel(furnTag))} ✕</button>`);
  if (furnSize !== 'All') activePills.push(`<button class="af-chip" data-clear="size" type="button">${furnSize === 'sm' ? '≤ 120 cm' : furnSize === 'md' ? '≤ 180 cm' : '> 180 cm'} ✕</button>`);
  if (furnSort !== 'featured') activePills.push(`<button class="af-chip" data-clear="sort" type="button">${esc(sortOpts.find(x => x[0] === furnSort)?.[1] || furnSort)} ✕</button>`);

  const drawerHtml = furnFilterOpen ? `<div class="furn-drawer" id="furnDrawer">
    <div class="furn-row"><div class="fsec-lbl">Merke</div><div class="chips" role="group" aria-label="Merke">${brandChips.map(([k, l]) => `<button data-brand="${esc(k)}" class="${k === furnBrand ? 'on' : ''}">${esc(l)}</button>`).join('')}</div></div>
    ${availTags.length ? `<div class="furn-row"><div class="fsec-lbl">Form og stil</div><div class="chips subchips" role="group" aria-label="Form og stil"><button data-tag="All" class="${furnTag === 'All' ? 'on' : ''}">Alle</button>${availTags.map(t => `<button data-tag="${t}" class="${t === furnTag ? 'on' : ''}">${esc(furnitureLabel(t))}<span class="cnt">${tagCounts.get(t) || 0}</span></button>`).join('')}</div></div>` : ''}
    <div class="furn-row"><div class="fsec-lbl">Bredde</div><div class="chips" role="group" aria-label="Bredde">${sizeChips.map(([k, l]) => `<button data-size="${k}" class="${k === furnSize ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <label class="field"><span>Sorter etter</span><select id="furnSortSel">${sortOpts.map(([k, l]) => `<option value="${k}"${k === furnSort ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
    <div class="furn-drawer-foot"><button class="btn" id="furnResetAll" type="button" style="padding:3px 9px;font-size:12px">Nullstill</button><button class="btn primary" id="furnDrawerDone" type="button" style="padding:3px 10px;font-size:12px">Vis ${list.length} treff</button></div>
  </div>` : '';

  let bodyHtml = '';
  if (!list.length) {
    bodyHtml = '<p class="note">Ingen treff med disse filtrene. <button class="af-clear" id="furnEmptyReset" type="button">Nullstill alle filtre</button></p>';
  } else if (furnSub === 'All' && !q && furnSort === 'featured' && availSubs.length > 1) {
    bodyHtml = availSubs.map(sub => {
      const grp = sortItems(baseRoom.filter(d => itemSub(d) === sub));
      return `<div class="cat-group"><div class="cat-gh"><h4>${esc(furnitureLabel(sub))}</h4><button class="cat-more" data-sub="${esc(sub)}" type="button">Vis ${grp.length} ▸</button></div><div class="cards">${grp.map(cardHtml).join('')}</div></div>`;
    }).join('');
  } else {
    bodyHtml = `<div class="cards">${list.map(cardHtml).join('')}</div>`;
  }

  const labelSummary = `${list.length} treff`;

  return `<div class="furn-dock">
      <div class="furn-bar">
        <div class="furn-search">
          <input type="search" id="furnQ" placeholder="Søk etter møbler…" value="${esc(furnQ)}" aria-label="Søk etter møbler">
          ${furnQ ? '<button class="furn-clear-q" id="furnClearQ" type="button" aria-label="Tøm søket">✕</button>' : ''}
        </div>
        <button class="btn furn-fbtn${furnFilterOpen || filterCount ? ' on' : ''}" id="furnFilterBtn" type="button" aria-expanded="${furnFilterOpen}" title="Filtrer etter merke, form, stil og bredde">Filter${filterCount ? `<span class="fbadge">${filterCount}</span>` : ''}</button>
        <button class="btn icon-only only-wide${furnWide ? ' on' : ''}" id="furnWideBtn" type="button" aria-pressed="${furnWide}" title="Bytt mellom to og tre kolonner" aria-label="Vis tre kolonner">↔</button>
      </div>
      <div class="hstrip" id="roomStrip" role="group" aria-label="Rom">${['All', ...CATS].map(c => `<button data-cat="${c}" class="${c === furnCat ? 'on' : ''}">${esc(furnitureLabel(c))}</button>`).join('')}</div>
      ${availSubs.length > 1 ? `<div class="hstrip substrip" id="subStrip" role="group" aria-label="Møbeltype"><button data-sub="All" class="${furnSub === 'All' ? 'on' : ''}">Alle<span class="cnt">${baseRoom.length}</span></button>${availSubs.map(s => `<button data-sub="${esc(s)}" class="${s === furnSub ? 'on' : ''}">${esc(furnitureLabel(s))}<span class="cnt">${subCounts.get(s)}</span></button>`).join('')}</div>` : ''}
      ${activePills.length ? `<div class="active-filters">${activePills.join('')}<button class="af-clear" id="furnClearAll" type="button">Nullstill</button></div>` : ''}
      ${drawerHtml}
    </div>
    <div class="furn-scroll" id="furnScroll">
      <div class="furn-meta"><span><b>${esc(labelSummary)}</b></span><span>${swapTarget ? 'Velg en erstatning' : 'Velg for å prøve'}</span></div>
      ${bodyHtml}
    </div>`;
}
function wireFurnish(el) {
  const q = $('#furnQ', el);
  q.addEventListener('input', () => { furnQ = q.value; const pos = q.selectionStart; renderLeft(); const n = $('#furnQ'); n.focus(); n.setSelectionRange(pos, pos); });
  $('#furnClearQ', el)?.addEventListener('click', () => { furnQ = ''; renderLeft(); $('#furnQ')?.focus(); });
  $('#furnFilterBtn', el)?.addEventListener('click', () => { furnFilterOpen = !furnFilterOpen; renderLeft(); });
  $('#furnDrawerDone', el)?.addEventListener('click', () => { furnFilterOpen = false; renderLeft(); });
  $('#furnWideBtn', el)?.addEventListener('click', () => setFurnWide(!furnWide));
  const resetAll = () => { swapTarget = null; furnBrand = 'All'; furnTag = 'All'; furnSize = 'All'; furnSort = 'featured'; furnContext = ''; furnQ = ''; renderLeft(); };
  $('#furnResetAll', el)?.addEventListener('click', resetAll);
  $('#furnClearAll', el)?.addEventListener('click', resetAll);
  $('#furnEmptyReset', el)?.addEventListener('click', () => { furnCat = 'All'; furnSub = 'All'; resetAll(); });
  $$('[data-clear]', el).forEach(b => b.onclick = () => {
    const k = b.dataset.clear;
    if (k === 'ctx') { swapTarget = null; furnContext = ''; furnCat = 'All'; furnSub = 'All'; }
    else if (k === 'brand') furnBrand = 'All';
    else if (k === 'tag') furnTag = 'All';
    else if (k === 'size') furnSize = 'All';
    else if (k === 'sort') furnSort = 'featured';
    renderLeft();
  });
  $$('[data-brand]', el).forEach(b => b.onclick = () => { furnBrand = b.dataset.brand; renderLeft(); });
  $$('[data-tag]', el).forEach(b => b.onclick = () => { furnTag = b.dataset.tag; renderLeft(); });
  $$('[data-size]', el).forEach(b => b.onclick = () => { furnSize = b.dataset.size; renderLeft(); });
  $('#furnSortSel', el)?.addEventListener('change', e => { furnSort = e.target.value; renderLeft(); });
  $$('[data-cat]', el).forEach(b => b.onclick = () => { swapTarget = null; furnCat = b.dataset.cat; furnSub = 'All'; furnContext = ''; renderLeft(); });
  $$('[data-sub]', el).forEach(b => b.onclick = () => { furnSub = b.dataset.sub; renderLeft(); });
  $$('[data-type]', el).forEach(b => b.onclick = () => {
    const original = swapTarget;
    if (!original) return startPlacing(b.dataset.type);
    if (view.lock || view.sel?.id !== original.id || !state.items.includes(original)) {
      clearSwap();
      return;
    }
    startPlacing(b.dataset.type, 'swap', original);
  });
  // Mouse-wheel horizontal scrolling on single-line filter strips
  $$('.hstrip', el).forEach(strip => {
    strip.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { strip.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  });
  const imgs = $$('img[data-thumb]:not([src])', el); let i = 0;
  const step = () => { if (i >= imgs.length) return; const im = imgs[i++]; if (im.isConnected) im.src = thumbFor(im.dataset.thumb); setTimeout(step, 0); }; step();
}
let thumbR = null; const THUMBS = new Map();
function thumbFor(type) {
  if (THUMBS.has(type)) return THUMBS.get(type);
  try {
    if (!thumbR) { thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); thumbR.setSize(160, 120); thumbR.outputColorSpace = THREE.SRGBColorSpace; thumbR.toneMapping = THREE.AgXToneMapping; }
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#8a8070', 1.7)); const dl = new THREE.DirectionalLight('#ffffff', 2.2); dl.position.set(3, 5, 4); sc.add(dl);
    const it = newItem(type, 0, 0); it.id = 'thumb-' + type; const o = CAT[type].build(it); sc.add(o);
    const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), r = Math.max(0.15, b.getSize(new THREE.Vector3()).length() / 2);
    const cam = new THREE.PerspectiveCamera(32, 4 / 3, 0.01, 100); cam.position.set(c.x + r * 1.7, c.y + r * 1.3, c.z + r * 2.4); cam.lookAt(c);
    thumbR.render(sc, cam); const url = thumbR.domElement.toDataURL('image/png'); THUMBS.set(type, url); o.traverse(m => { if (m.geometry && !m.userData?.sharedGeo) m.geometry.dispose(); }); return url;
  } catch { return ''; }
}
function buildTab() {
  const S = state.settings, hh = Math.floor(S.hour), mm = Math.round((S.hour - hh) * 60);
  return `<details class="acc" open><summary>Dagslys og lamper</summary><div class="acc-body">
    <div class="row" style="margin-bottom:6px"><button class="btn" id="b-mood-hotel">Kveldslys</button><button class="btn" id="b-mood-day">Dagslys</button></div>
    <label class="field"><span>Klokkeslett <b id="b-hrv">${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}</b></span><input type="range" id="b-hr" min="5" max="22" step="0.25" value="${S.hour}"></label>
    <label class="field"><span>Årstid</span><select id="b-season">${[['winter', 'Vinter (desember)'], ['spring', 'Vår (mars)'], ['summer', 'Sommer (juni)'], ['autumn', 'Høst (september)']].map(([k, v]) => `<option value="${k}"${k === S.season ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
    <label class="check"><input type="checkbox" id="b-lamps"${S.lamps ? ' checked' : ''}> Slå på lamper</label>
  </div></details>
  <details class="acc" open><summary>Himling, tak og lister</summary><div class="acc-body">
    <div class="seg" role="group"><button id="b-flat" class="${S.ceilMode === 'flat' ? 'on' : ''}">Flat himling</button><button id="b-vault" class="${S.ceilMode === 'vaulted' ? 'on' : ''}">Åpent til mønet</button></div>
    <label class="field"><span>${S.ceilMode === 'vaulted' ? 'Laveste takhøyde' : 'Takhøyde'}: <b id="b-chv">${S.ceilH.toFixed(2)} m</b></span><input type="range" id="b-ch" min="2.0" max="3.4" step="0.01" value="${S.ceilH}"></label>
    <div class="cal-note"><span>Delt med budsjettet</span><span class="cal-pill">${Math.abs(S.ceilH - SETTINGS.ceilH) > 0.005 ? 'Justert' : 'Antatt ' + fmtM(SETTINGS.ceilH)}</span></div>
    ${S.ceilMode === 'vaulted' ? `<label class="field"><span>Høyeste takhøyde <b id="b-hhv">${S.ceilHigh.toFixed(2)} m</b></span><input type="range" id="b-hh" min="2.5" max="4.5" step="0.01" value="${S.ceilHigh}"></label>` : ''}
    <label class="field"><span>Taket heller mot</span><select id="b-low"><option value="east"${S.lowSide === 'east' ? ' selected' : ''}>Øst (balkong)</option><option value="west"${S.lowSide === 'west' ? ' selected' : ''}>Vest (stue)</option></select></label>
    <label class="check"><input type="checkbox" id="b-roof"${S.showRoof ? ' checked' : ''}> Vis yttertak</label>
    <label class="check"><input type="checkbox" id="b-corn"${S.cornice ? ' checked' : ''}> Vis taklister</label>
    <label class="field"><span>Listverk</span><select id="b-trim"><option value="simple"${S.trim !== 'classic' ? ' selected' : ''}>Enkelt (som i annonsen)</option><option value="classic"${S.trim === 'classic' ? ' selected' : ''}>Klassisk (12 cm gulv- og taklist)</option></select></label>
  </div></details>
  <details class="acc"><summary>Vegger og fasade</summary><div class="acc-body">
    <div class="row"><button class="btn" id="b-draw">Tegn ny vegg</button><label class="field" style="flex:1"><span>Tykkelse</span><select id="b-wt">${[0.07, 0.1, 0.15, 0.2].map(v => `<option value="${v}"${v === S.wallT ? ' selected' : ''}>${cm(v)} cm</option>`).join('')}</select></label></div>
    <div class="sec"><h4>Gulvlister</h4><div class="sw-grid" data-sw="b-sk">${['#EEEDE8', '#FFFFFF', '#C4864A', '#D0AC7C', '#5D4231', '#2B2B2B'].map(c => `<button class="sw${c === S.skirting ? ' on' : ''}" data-key="${c}" style="background:${c}" title="${c}" aria-label="${c}"></button>`).join('')}<input type="color" id="b-sk-custom" value="${S.skirting}" aria-label="Egen farge"></div></div>
    <div class="sec"><h4>Utvendig kledning</h4>${swGrid('b-ext', matKeys('x'), S.extFinish)}</div>
  </div></details>
  <details class="acc"><summary>Visning og innstillinger</summary><div class="acc-body">
    <label class="check"><input type="checkbox" id="b-hq"${QUALITY.high ? ' checked' : ''}> Myke skygger (høy kvalitet)</label>
    <label class="check"><input type="checkbox" id="b-labels"${S.labels ? ' checked' : ''}> Romnavn og areal</label>
    <label class="check"><input type="checkbox" id="b-ctx"${S.context ? ' checked' : ''}> Omgivelser i gåmodus</label>
    <label class="field"><span>Fest til rutenett</span><select id="b-snap">${[[0, 'Av'], [0.01, '1 cm'], [0.05, '5 cm'], [0.1, '10 cm']].map(([v, l]) => `<option value="${v}"${v === S.snap ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
    <button class="btn danger" id="b-reset">Tilbakestill til annonsen</button>
  </div></details>`;
}
function wireBuild(el) {
  const S = state.settings, all = () => { rebuild({ all: true }); };
  $('#b-flat', el).onclick = () => { S.ceilMode = 'flat'; all(); commit(); renderLeft(); };
  $('#b-vault', el).onclick = () => { S.ceilMode = 'vaulted'; all(); commit(); renderLeft(); };
  const rng2 = (id, key, lab) => { const r = $(id, el); if (!r) return; r.addEventListener('input', () => { S[key] = +r.value; $(lab, el).textContent = S[key].toFixed(2) + ' m'; all(); }); r.addEventListener('change', () => { if (key === 'ceilH' && typeof syncCalibCeilH === 'function') syncCalibCeilH(S.ceilH); commit(); renderLeft(); if (view.sel?.kind === 'room') renderInspector(); }); };
  rng2('#b-ch', 'ceilH', '#b-chv'); rng2('#b-hh', 'ceilHigh', '#b-hhv');
  $('#b-low', el).onchange = e => { S.lowSide = e.target.value; all(); commit(); };
  $('#b-roof', el).onchange = e => { S.showRoof = e.target.checked; buildRoof(); refreshSelection(); commit(); };
  $('#b-corn', el).onchange = e => { S.cornice = e.target.checked; buildWalls(); commit(); };
  $('#b-trim', el).onchange = e => { S.trim = e.target.value; buildWalls(); commit(); };
  $('#b-draw', el).onclick = () => setTool('wall');
  $('#b-wt', el).onchange = e => { S.wallT = +e.target.value; commit(); };
  bindSw(el, 'b-sk', (v, live) => { S.skirting = v; buildWalls(); if (!live) { commit(); renderLeft(); } });
  bindSw(el, 'b-ext', v => { S.extFinish = v; buildWalls(); commit(); renderLeft(); });
  const hr = $('#b-hr', el); hr.addEventListener('input', () => { S.hour = +hr.value; S.shadows = true; const h = Math.floor(S.hour), m = Math.round((S.hour - h) * 60); $('#b-hrv', el).textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; updateSun(); }); hr.addEventListener('change', commit);
  $('#b-mood-hotel', el)?.addEventListener('click', () => { Object.assign(S, { hour: 18.25, season: 'autumn', shadows: true, lamps: true }); LAMPS_ON.v = true; updateSun(); rebuild({ items: true, walls: true }); commit(); renderLeft(); toast('Kveldslys'); });
  $('#b-mood-day', el)?.addEventListener('click', () => { Object.assign(S, { hour: 13.0, season: 'summer', shadows: true, lamps: false }); LAMPS_ON.v = false; updateSun(); rebuild({ items: true, walls: true }); commit(); renderLeft(); toast('Dagslys'); });
  $('#b-season', el).onchange = e => { S.season = e.target.value; if (S.shadows) { S.hour = goldenHour(S.season); renderLeft(); } updateSun(); commit(); };
  $('#b-lamps', el).onchange = e => { S.lamps = e.target.checked; LAMPS_ON.v = S.lamps; updateSun(); rebuild({ items: true, walls: true }); commit(); };
  $('#b-hq', el).disabled = !canComposite;
  $('#b-hq', el).onchange = e => { QUALITY.high = canComposite && e.target.checked; updateSun(); onResize(); editorApplyViewport(); refreshSelection(); try { localStorage.setItem('msv11c.hq', QUALITY.high ? '1' : '0'); } catch { } markDirty(); };
  $('#b-labels', el).onchange = e => { S.labels = e.target.checked; editorSync(); commit(); };
  $('#b-ctx', el).onchange = e => { S.context = e.target.checked; buildContext(); editorApplyViewport(); commit(); };
  $('#b-snap', el).onchange = e => { S.snap = +e.target.value; commit(); };
  confirmBtn($('#b-reset', el), 'Tilbakestill til annonsen', () => { state = defaultState(); syncRooms(); view.sel = null; afterReplace(); commit(); toast('Forslaget er tilbakestilt'); });
}
const PHOTO_BASE = '../listing/images/';
const PHOTOS = [['01', 'Balkong', 'Balcony with the view east to Øyeren'], ['02', 'Utsikt', 'View over Fjerdingby and the lake'], ['03', 'Stue', 'Living room toward the dining room'], ['04', 'Stue', 'Living room, west window'], ['05', 'Plan', 'Floor plan (Anticimex)'], ['06', 'Stue', 'Living room, TV wall'], ['07', 'Stue', 'Living room, corner sofa'], ['08', 'Stue', 'Living room'], ['09', 'Stue', 'Opening to the dining room'], ['10', 'Spisestue', 'Dining room and balcony door'], ['11', 'Spisestue', 'Dining room toward the living room'], ['12', 'Spisestue', 'Balcony door, open'], ['13', 'Balkong', 'Covered balcony'], ['14', 'Stue', 'Details'], ['15', 'Balkong', 'Balcony, yellow cladding'], ['16', 'Balkong', 'Balcony toward the south'], ['17', 'Spisestue', 'View through the balcony door'], ['18', 'Spisestue', 'Dining room toward the kitchen'], ['19', 'Kjøkken', 'Kitchen with counter under the window'], ['20', 'Kjøkken', 'Kitchen, U-shape'], ['21', 'Kjøkken', 'Kitchen toward the dining room'], ['22', 'Soverom 1', 'Main bedroom'], ['23', 'Soverom 1', 'Main bedroom, sliding wardrobe'], ['24', 'Soverom 2', 'Bedroom 2 as office'], ['25', 'Soverom 2', 'Bedroom 2 from the door'], ['26', 'Soverom 2', 'Bedroom 2, wardrobe (not included)'], ['27', 'Bad', 'Bathroom from the hallway'], ['28', 'Bad', 'Bathroom, washer and vanity'], ['29', 'Bad', 'Shower with glass doors'], ['30', 'Bad', 'Bathroom details'], ['31', 'Entré', 'Hallway wardrobe'], ['32', 'Entré', 'Entrance door'], ['33', 'Bygg', 'Building from outside'], ['34', 'Bygg', 'Parking'], ['35', 'Bygg', 'Shared barbecue area'], ['36', 'Bygg', 'Shared garden']];
let photosOk = false;
const RENDER_BASE = 'renders/';
const RENDERS = [['stue', 'Stue', 'Renovated living room'], ['kjokken', 'Kjøkken', 'Renovated kitchen'], ['spisestue-1', 'Spisestue', 'Renovated dining room'], ['spisestue-2', 'Spisestue', 'Renovated dining room, alternative'], ['soverom-1', 'Soverom 1', 'Floating American walnut panel wall & Marrakesh limewash']];
function listingTab() {
  const F = [['Status', 'Sold (FINN 476645768)'], ['Asking price', '3 250 000 kr'], ['Total incl. debt', '3 632 710 kr'], ['Shared debt', '300 370 kr'], ['Monthly costs', '6 768 kr'], ['Internal area', 'BRA-i 69 m²'], ['Storage', '2 basement rooms, 8 m²'], ['Balcony', '8 m², east, covered'], ['Floor', '3rd (top)'], ['Built', '1963'], ['Energy label', 'D'], ['Heating', 'District heating (since 2023), radiators'], ['Bathroom', 'Renovated 2019'], ['Parking', 'Fixed space']];
  const TG = [['tg3', 'TG3', 'Bathroom: the floor drain sits only inside the shower zone, so water outside the shower cannot reach it.'], ['tg2', 'TG2', 'Bathroom: mould on silicone, hollow tiles, floor cracks, weak fall to drain, threshold upstand not verified.'], ['tg2', 'TG2', 'Kitchen: copper water pipes and cast-iron waste pipes near end of life.'], ['tg2', 'TG2', 'Radiators and pipework: old.'], ['tg2', 'TG2', 'Windows (unknown year, 1986) and doors: worn and old.'], ['tg2', 'TG2', 'Roof not inspected; age of roofing unknown. Balcony deck tiles worn.'], ['hms', 'HMS', 'Balcony railing is under 1.0 m.']];
  return `<div class="sec"><h4>Mor Smes veg 11C, 2008 Fjerdingby</h4><dl class="facts">${F.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div>
    <div class="sec"><h4>Innvendige grunnmål</h4><dl class="facts">${state.rooms.filter(r=>survey.budget[r.id]?.dimensions).map(r=>`<dt>${esc(r.name)}</dt><dd>${survey.budget[r.id].dimensions.map(pair=>pair.map(v=>v.toFixed(2).replace('.',',')).join(' × ')).join(' + ')} m</dd>`).join('')}<dt>Balkong</dt><dd>${fmtM(BALC.x1-BALC.x0)} × ${fmtM(BALC.z1-BALC.z0)}</dd></dl></div>
    <div class="sec"><h4>Condition report (Anticimex, Sept 2026)</h4><div class="tg">${TG.map(([c, l, t]) => `<div><span class="pill ${c}">${l}</span><span>${t}</span></div>`).join('')}</div></div>
    ${photosOk ? `<div class="sec"><h4>Photos</h4><div class="photos">${PHOTOS.map((p, i) => `<button data-photo="${i}" aria-label="${esc(p[2])}"><img src="${PHOTO_BASE}${p[0]}.jpg" alt="${esc(p[2])}" loading="lazy"></button>`).join('')}</div></div>` : ''}
    <div class="sec"><h4>Links</h4><p class="note"><a href="https://www.finn.no/realestate/homes/ad.html?finnkode=476645768" target="_blank" rel="noopener">FINN listing</a> · <a href="https://www.krogsveen.no/kjope/boliger-til-salgs/786467d4-52b3-40a7-bb65-fe641826f310" target="_blank" rel="noopener">Krogsveen page</a></p></div>`;
}
function wireListing(el) { $$('[data-photo]', el).forEach(b => b.onclick = () => openPhoto(+b.dataset.photo, 'listing')); }
let lbIdx = 0, lbSet = 'listing';
// set: 'listing', 'renders', or a list of { src, alt, label } (the filtered photo gallery)
const photoList = set => Array.isArray(set) ? set : set === 'renders'
  ? RENDERS.map(p => ({ src: `${RENDER_BASE}${p[0]}.webp`, alt: p[2], label: `${p[1]} · ${p[2]}` }))
  : PHOTOS.map(p => ({ src: `${PHOTO_BASE}${p[0]}.jpg`, alt: p[2], label: `${p[0]} · ${p[1]} · ${p[2]}` }));
function openPhoto(i, set = lbSet) {
  lbSet = set; const L = photoList(set);
  lbIdx = (i + L.length) % L.length; const p = L[lbIdx], lb = $('#lightbox');
  lb.innerHTML = `<img src="${p.src}" alt="${esc(p.alt)}"><div class="row"><button class="btn" id="lbPrev">‹ Prev</button><span>${esc(p.label)}</span><button class="btn" id="lbNext">Next ›</button><button class="btn" id="lbClose">Close</button></div>`;
  lb.hidden = false; $('#lbPrev').onclick = () => openPhoto(lbIdx - 1); $('#lbNext').onclick = () => openPhoto(lbIdx + 1); $('#lbClose').onclick = () => lb.hidden = true;
  lb.onclick = e => { if (e.target === lb) lb.hidden = true; };
}
// the lightbox takes its keys before anything else (a dialog underneath, the planner shortcuts)
addEventListener('keydown', e => {
  const lb = $('#lightbox'); if (lb.hidden || !['Escape', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  e.stopImmediatePropagation();
  if (e.key === 'Escape') lb.hidden = true; else openPhoto(lbIdx + (e.key === 'ArrowLeft' ? -1 : 1));
}, true);

// ---------- designs & saving ----------
const LS = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } }, del(k) { try { localStorage.removeItem(k); } catch { } } };
const PFX = 'msv11c.';
const store = { db: null, uid: null, designs: [], active: null, status: 'Denne nettleseren', saveT: 0, chain: Promise.resolve() };
function readIndex() {
  const designs = new Map(), validId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]+$/.test(id);
  try {
    const rows = JSON.parse(LS.get(PFX + 'index'));
    if (Array.isArray(rows)) for (const d of rows) {
      if (validId(d?.id) && typeof d.name === 'string') designs.set(d.id, d);
    }
  } catch { /* Recover from the individual records below. */ }
  // The data and index are independent writes. A full browser or a closed
  // tab can leave a complete design without its row. Never reseed over it.
  const prefix = PFX + 'd.';
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(prefix)) continue;
      const id = key.slice(prefix.length);
      if (!validId(id) || designs.has(id)) continue;
      const label = SEEDS.find(([key]) => key === id)?.[1] || id;
      const project = /^(p[a-f0-9]{24})_/.exec(id)?.[1];
      designs.set(id, {id, name: label + ' (gjenfunnet)', updatedAt: 0, project});
    }
  } catch { /* Storage unavailable. saveNow will show the export warning. */ }
  return [...designs.values()];
}
function writeIndex() { return LS.set(PFX + 'index', JSON.stringify(store.designs)) && LS.set(PFX + 'active', store.active); }
function activeDesign() { return store.designs.find(d => d.id === store.active); }
function syncDesignLabel() { const el = $('#activeDesignLabel'); if (el) el.textContent = activeDesign()?.name || 'Designs'; }
function normalize(s) {
  if (!s || !Array.isArray(s.walls) || !Array.isArray(s.items) || !Array.isArray(s.rooms)) return null;
  // A newer file may contain products this build cannot render. Never
  // autosave a partial design on top of its only complete copy.
  if (s.v > STATE_VERSION || s.surveyVersion > SURVEY_VERSION || s.items.some(i => !i || !CAT[i.type])) return null;
  s.settings = { ...SETTINGS, ...(s.settings || {}) };
  upgradeSurvey(s); upgradeRehab(s);
  if (s.v >= STATE_VERSION) return s; // Only older schemas used the original bathroom and door defaults.
  for (const r of s.rooms) if (WALLPAPER_ROOMS.includes(r.id) && r.wall === 'paint_listing') r.wall = 'wallpaper_struct';
  // earlier models had a low cistern box (36 cm, or run to the door wall) with a washer beside it, and hung the tall cabinet over the vanity;
  // the sketch shows a full-height installation wall from the pipe shaft to the hall wall, the toilet centred on it and no washer
  for (const it of s.items) {
    const at = (x, z) => Math.abs(it.x - x) < 0.02 && Math.abs(it.z - z) < 0.02;
    if (it.type === 'box' && ((at(1.28, 2.405) && Math.abs(it.w - 0.36) < 0.01) || (at(1.58, 2.405) && Math.abs(it.w - 0.96) < 0.01))) Object.assign(it, survey.builtIns.cistern);
    else if (it.type === 'toilet' && at(1.28, 2.75)) it.x = 1.58;
    else if (it.type === 'vanity' && at(1.55, 3.89)) it.x = 1.28;
    else if (it.type === 'mirror_led' && at(1.4, 4.11)) it.x = 1.28;
    else if (it.type === 'tall_bath' && at(1.9, 4.01) && Math.abs(it.h - 1.2) < 0.01) Object.assign(it, { x: 1.87, w: 0.34, y: 0.42, h: 1.66 });
  }
  // openings re-measured on the sketch (balcony door, kitchen-dining opening, bathroom door); the bedroom 1 door no longer swings into the bed
  const op = (wid, oid) => s.walls.find(w => w.id === wid)?.openings?.find(o => o.id === oid);
  const bd = op('e1b', 'o_bdoor'); if (bd && Math.abs(bd.pos - 0.59) < 0.005 && Math.abs(bd.w - 0.85) < 0.005) Object.assign(bd, { pos: survey.openings.o_bdoor.pos, w: survey.openings.o_bdoor.w, open: bd.open ?? survey.openings.o_bdoor.open });
  const ba = op('i3', 'o_bath'); if (ba && Math.abs(ba.pos - 1.08) < 0.005) ba.pos = survey.openings.o_bath.pos;
  const b1 = op('i9', 'o_b1door'); if (b1 && b1.open === 80) b1.open = survey.openings.o_b1door.open;
  // earlier models put a wall and door between the entrance and the living room; it is an open passage
  const i6 = s.walls.find(w => w.id === 'i6' && (w.openings || []).some(o => o.id === 'o_edoor')); if (i6) { i6.open = true; i6.openings = i6.openings.filter(o => o.id !== 'o_edoor'); }
  const en = s.rooms.find(r => r.id === 'r_entry'); if (en?.refNote) en.refNote = en.refNote.replace('to the living-room doorway', 'to the open passage into the living room');
  return s;
}
const SEEDS = [[RENOVATED_ID, 'Renovated', renovatedState], [REHAB_ID, 'Oppussing', rehabState], [BUDGET_ID, 'Planlagt oppussing (budsjett)', budgetState], [PALERMO_ID, PALERMO_NAME, palermoState]];
const surveyBackupKey = id => PFX + 'beforeSurvey.' + SURVEY_VERSION + '.' + id;
function readDesign(id) {
  try {
    const json = LS.get(PFX + 'd.' + id);
    const design = normalize(JSON.parse(json));
    if (!design) return null;
    const original = JSON.parse(json);
    if ((original.surveyVersion ?? 0) < SURVEY_VERSION &&
        (JSON.stringify(original.walls) !== JSON.stringify(design.walls) ||
         JSON.stringify(original.items) !== JSON.stringify(design.items))) {
      // A migration must not overwrite the only copy of the old geometry.
      const key = surveyBackupKey(id);
      if (LS.get(key) === null && !LS.set(key, json)) {
        toast('Mangler plass til en sikkerhetskopi. Forslaget er uendret.');
        return null;
      }
    }
    return design;
  } catch { return null; }
}
function loadInitial() {
  store.designs = readIndex(); store.active = LS.get(PFX + 'active');
  let s = activeDesign() ? readDesign(store.active) : null;
  if (s && (s.v || 1) < STATE_VERSION) { const old = activeDesign(); if (old && !old.name.includes('older model')) old.name += ' (older model)'; s = null; }
  const existing = !!s;
  if (!s) { s = defaultState(); const d = { id: uid('d'), name: 'As listed', updatedAt: Date.now() }; store.designs.unshift(d); store.active = d.id; }
  store.seededIds = [];
  for (const [id, name, fn] of SEEDS) {
    if (LS.get(PFX + 'seed.' + id) || store.designs.some(d => d.id === id) || LS.get(PFX + 'd.' + id) !== null) continue;
    if (existing) {
      if (!LS.set(PFX + 'd.' + id, JSON.stringify(fn()))) continue;
      store.designs.push({ id, name, updatedAt: Date.now() });
      store.seededIds.push(id);
      continue;
    }
    if (store.active && !LS.set(PFX + 'd.' + store.active, JSON.stringify(s))) break;
    s = fn(); store.designs.push({ id, name, updatedAt: Date.now() }); store.active = id; store.seeded = name; store.seededIds.push(id);
  }
  for (const [id] of SEEDS) if (store.designs.some(d => d.id === id)) LS.set(PFX + 'seed.' + id, '1');
  return s;
}
function scheduleSave() {
  if (FILM.on) return;
  clearTimeout(store.saveT);
  store.saveT = setTimeout(saveNow, 900);
  setStatus('Lagrer…');
}
function flushDesign() { if (store.saveT) saveNow(); }
addEventListener('pagehide', flushDesign);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushDesign(); });
function saveNow() {
  if (FILM.on) return;
  clearTimeout(store.saveT); store.saveT = 0;
  const d = activeDesign(); if (!d) return false;
  d.updatedAt = Date.now(); const json = JSON.stringify(state);
  const local = LS.set(PFX + 'd.' + d.id, json) && writeIndex();
  if (store.db) cloudWrite(d, json);
  if (local) setStatus('Lagret i denne nettleseren');
  else {
    setStatus('Kunne ikke lagre i nettleseren. Eksporter en kopi.');
    toast('Lagring i nettleseren feilet. Eksporter en kopi fra Mine forslag.');
  }
  return local;
}
function cloudWrite(d, json) {
  store.chain = store.chain.then(() => store.db.collection('data/users/' + store.uid).doc('d_' + d.id).set({ name: d.name, updatedAt: d.updatedAt, json }))
    .then(() => setStatus('Lagret på Claude-kontoen din')).catch(e => setStatus(e?.code === 'quota_exceeded' ? 'Skylagringen er full. Lagret i nettleseren.' : 'Lagret i denne nettleseren'));
}
function setStatus(s) { store.status = s; const el = $('#dStatus'); if (el) el.textContent = s; }
async function cloudInit() {
  if (!window.claude?.use) return;
  try {
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    store.db = db; store.uid = id;
    const snap = await db.collection('data/users/' + id).get();
    const cloud = snap.docs.filter(x => x.exists && x.id.startsWith('d_')).map(x => ({ id: x.id.slice(2), ...x.data() }));
    const savedSeeds = history.length ? [] : store.seededIds.filter(id => cloud.some(c => c.id === id)); // copies saved from another browser win over the fresh ones seeded here
    for (const id of savedSeeds) { const loc = store.designs.find(d => d.id === id); if (loc) loc.updatedAt = 0; }
    for (const c of cloud) {
      const loc = store.designs.find(d => d.id === c.id);
      if (!loc) store.designs.push({ id: c.id, name: c.name, updatedAt: c.updatedAt });
      if (!loc || (c.updatedAt || 0) > (loc.updatedAt || 0)) { LS.set(PFX + 'd.' + c.id, c.json); if (loc) { loc.name = c.name; loc.updatedAt = c.updatedAt; } }
    }
    const newest = [...store.designs].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
    const vOf = id => { try { return JSON.parse(LS.get(PFX + 'd.' + id) || '{}').v || 1; } catch { return 1; } };
    for (const d of store.designs) if (vOf(d.id) < STATE_VERSION && !d.name.includes('older model')) d.name += ' (older model)';
    if (savedSeeds.includes(store.active)) switchDesign(store.active, true);
    else if (!history.length && newest && newest.id !== store.active && cloud.some(c => c.id === newest.id) && vOf(newest.id) >= STATE_VERSION) switchDesign(newest.id, true);
    for (const d of store.designs) if (!cloud.some(c => c.id === d.id)) { const j = d.id === store.active ? JSON.stringify(state) : LS.get(PFX + 'd.' + d.id); if (j) cloudWrite(d, j); }
    writeIndex(); setStatus('Lagret på Claude-kontoen din'); syncDesignLabel(); renderDesigns();
  } catch { }
}
function switchDesign(id, quiet) {
  const s = readDesign(id);
  if (!s) { toast('Kunne ikke åpne forslaget. Den lagrede filen er uendret.'); return false; }
  store.active = id; writeIndex(); state = s; history = []; future = []; lastSnap = JSON.stringify(state); view.sel = null;
  LAMPS_ON.v = !!state.settings.lamps; syncDesignLabel(); afterReplace(); if (typeof compareOnSwitch === 'function') compareOnSwitch(); if (!quiet) toast('Åpnet «' + activeDesign().name + '»');
  return true;
}
function newDesign(name, s) {
  if (!saveNow()) return;
  const d = { id: uid('d'), name, updatedAt: Date.now() };
  if (activeDesign()?.project) {
    d.project = activeDesign().project;
    d.id = d.project + '_' + d.id;
  }
  if (!LS.set(PFX + 'd.' + d.id, JSON.stringify(s))) return toast('Ikke nok plass til et nytt forslag.');
  store.designs.push(d);
  if (!switchDesign(d.id, true) || !saveNow()) return false;
  renderDesigns(); toast('Opprettet «' + name + '»');
  return true;
}
function deleteDesign(id) {
  if (store.designs.length < 2) { toast('Behold minst ett forslag'); return; }
  const source = store.designs.find(d => d.id === id);
  if (source?.project && !store.designs.some(d => d !== source && d.project === source.project)) {
    const prefix = projectPrefix(source);
    if (prefix !== PFX) {
      try {
        for (const key of Object.keys(localStorage)) if (key.startsWith(prefix)) LS.del(key);
      } catch { /* Local storage may have been disabled. */ }
    }
  }
  store.designs = store.designs.filter(d => d.id !== id); LS.del(PFX + 'd.' + id); LS.del(surveyBackupKey(id));
  if (store.db) store.chain = store.chain.then(() => store.db.collection('data/users/' + store.uid).doc('d_' + id).delete()).catch(() => { });
  if (store.active === id) switchDesign(store.designs[0].id, true); writeIndex(); renderDesigns();
}
const menu = $('#designsMenu');
function renderDesigns() {
  if (menu.hidden) return;
  const ds = [...store.designs].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  menu.innerHTML = `<div class="row" style="justify-content:space-between"><h4>Mine forslag</h4><button class="btn icon-only" id="dClose" aria-label="Lukk">✕</button></div>
    <div class="list">${ds.map(d => `<div class="design-row${d.id === store.active ? ' on' : ''}"><button class="nm" data-open="${d.id}"><b>${esc(d.name)}</b><br><small>${new Date(d.updatedAt || Date.now()).toLocaleString('nb-NO', { dateStyle: 'medium', timeStyle: 'short' })}</small></button>${d.id === store.active ? '' : `<button class="btn icon-only danger" data-del="${d.id}" aria-label="Slett ${esc(d.name)}">✕</button>`}</div>`).join('')}</div>
    <label class="field"><span>Navn på aktivt forslag</span><input type="text" id="dName" value="${esc(activeDesign()?.name || '')}"></label>
    <div class="row"><button class="btn" id="dDup">Lag kopi</button><button class="btn" id="dNew">Nytt fra annonsen</button><button class="btn" id="dPalermo">Nytt fra Palermo</button><button class="btn" id="dBudget">Nytt fra Budsjett</button><button class="btn" id="dReno">Nytt fra Renovated</button><button class="btn" id="dRehab">Nytt fra Oppussing</button></div>
    <div class="row"><button class="btn primary" id="dShare">Del prosjekt</button><button class="btn" id="dExport">Eksporter fil</button><button class="btn" id="dImport">Importer fil</button><button class="btn" id="dShot">Lagre bilde</button></div>
    <p class="status" id="dStatus">${esc(store.status)}</p>`;
  $('#dClose').onclick = () => { menu.hidden = true; };
  const previous = LS.get(surveyBackupKey(store.active));
  if (previous) {
    const backup = document.createElement('button');
    backup.className = 'btn';
    backup.textContent = 'Last ned kopi fra før nye mål';
    backup.onclick = () => offerFile('mor-smes-veg-11c-for-maalendring.json', previous);
    $('#dExport').after(backup);
  }
  $$('[data-open]', menu).forEach(b => b.onclick = () => {
    menu.hidden = true;
    if (b.dataset.open === store.active) return;
    if (!saveNow()) return;
    if (!switchDesign(b.dataset.open)) return;
    if (view.mode === '3d' && !COMPARE.on) {
      const first = editorRoomFaces()[0];
      if (curTab === 'rooms' && matchMedia('(min-width:861px)').matches && first) editorFocusRoom(first.room.id, { wide: true });
      else editorFrameOverview();
    }
  });
  $$('[data-del]', menu).forEach(b => confirmBtn(b, '✕', () => deleteDesign(b.dataset.del)));
  $('#dName').onchange = e => { const d = activeDesign(); if (d) { d.name = e.target.value.trim() || d.name; syncDesignLabel(); saveNow(); renderDesigns(); } };
  $('#dDup').onclick = () => newDesign((activeDesign()?.name || 'Forslag') + ' (kopi)', JSON.parse(JSON.stringify(state)));
  $('#dNew').onclick = () => { const s = defaultState(); newDesign('Forslag ' + (store.designs.length + 1), s); };
  $('#dPalermo').onclick = () => newDesign('Palermo ' + (store.designs.length + 1), palermoState());
  $('#dBudget').onclick = () => newDesign('Budsjett ' + (store.designs.length + 1), budgetState());
  $('#dReno').onclick = () => newDesign('Renovated ' + (store.designs.length + 1), renovatedState());
  $('#dRehab').onclick = () => newDesign('Oppussing ' + (store.designs.length + 1), rehabState());
  $('#dShare').onclick = openSharing;
  $('#dExport').onclick = () => offerFile(`mor-smes-veg-11c-${(activeDesign()?.name || 'design').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`, JSON.stringify({ app: 'msv11c-planner', v: 1, name: activeDesign()?.name, state }, null, 1));
  $('#dImport').onclick = () => $('#importFile').click();
  $('#dShot').onclick = snapshot;
}
$('#designsBtn').onclick = () => { menu.hidden = !menu.hidden; renderDesigns(); };
$('#importFile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const j = JSON.parse(await f.text()), s = normalize(j.state || j); if (!s) throw 0; newDesign(j.name ? j.name + ' (importert)' : 'Importert forslag', s); }
  catch { toast('Filen inneholder ikke et gyldig forslag'); }
});
let dlNs;
async function offerFile(name, data) {
  if (window.claude?.use) {
    if (dlNs === undefined) dlNs = await window.claude.use('downloads').catch(() => null);
    if (!dlNs) { toast('Saving files is not available in this view'); return; }
    try { await dlNs.save({ filename: name, data }); toast('Lagret ' + name); } catch (err) { if (err?.code !== 'declined') toast('Kunne ikke lagre filen'); }
    return;
  }
  const blob = data instanceof Blob ? data : new Blob([data], { type: 'application/json' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
function snapshot() {
  renderFrame(); const url = renderer.domElement.toDataURL('image/png');
  const bin = atob(url.split(',')[1]), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  offerFile(`mor-smes-veg-11c-${view.mode}.png`, new Blob([arr], { type: 'image/png' }));
}
$('#shotBtn').onclick = snapshot;
$('#filmBtn').onclick = () => FILM.on ? filmStop() : filmPlay();

// ---------- top bar wiring & start ----------
$$('#viewSeg button').forEach(b => b.onclick = () => setView(b.dataset.view));
$$('#toolSeg button').forEach(b => b.onclick = () => setTool(b.dataset.tool));
$('#undoBtn').onclick = undo; $('#redoBtn').onclick = redo; $('#lowBtn').onclick = toggleLow; $('#furnBtn').onclick = () => setFurniture(!view.furniture); $('#lockBtn').onclick = () => setLock(!view.lock); setLock(LS.get(PFX + 'lock') === '1'); $('#sunBtn').onclick = () => toggleShadows();
$('#menuBtn').onclick = () => { if (typeof editorToggleDrawer === 'function') editorToggleDrawer(); else $('#left').classList.toggle('open'); };
const themeChanged = () => { updateSky(); refreshSelection(); drawToolPreview(); };
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', themeChanged);
new MutationObserver(themeChanged).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

state = loadInitial(); syncRooms(); LAMPS_ON.v = !!state.settings.lamps; lastSnap = JSON.stringify(state);
if (store.seeded) setTimeout(() => toast('Åpnet «' + store.seeded + '»'), 2500);
const SHOTS = new URLSearchParams(location.search).get('shots');
if (/[?&]record\b/.test(location.search) || SHOTS) { // headless video export (film/record.js) or check frames (?shots=t,t[&overlay]); progress and errors go to the local server
  const say = m => fetch('/__film/status-' + Date.now() + '.txt', { method: 'POST', body: String(m) }).catch(() => { });
  addEventListener('error', e => say('error ' + e.message + ' ' + e.filename + ':' + e.lineno)); addEventListener('unhandledrejection', e => say('rejection ' + (e.reason?.stack || e.reason)));
  say('loaded ' + navigator.userAgent);
  setTimeout(async () => { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 5000))]); say('start');
    if (!SHOTS) return filmRecord({ done: true }).catch(e => say('fail ' + e.stack));
    try { await filmPlay(); for (const t of SHOTS.split(',')) await filmShot(+t, 'shot-' + t + '.jpg', /[?&]overlay\b/.test(location.search) ? 0.5 : 0); await fetch('/__film/shots-done.txt', { method: 'POST', body: 'ok' }); } catch (e) { say('fail ' + e.stack); }
  }, 4000);
}
makeControls(); syncDesignLabel(); renderLeft(); renderHint(); updateUndo();
// build the scene after the loading note has painted (wood, fabric and tile textures are generated on first use)
setTimeout(() => {
  updateSun(); rebuild({ all: true }); onResize(); renderLeft(); saveNow(); requestAnimationFrame(frame);
  initEnvMaps();
  initHeroAssets(() => {
    THUMBS.clear();
    if (FILM.on) return;
    // Furniture without a downloaded alternative already has its final meshes.
    const models = new Set(['sofa', 'sofa_l', 'armchair', 'bed_double', 'curtain', 'petal', 'sconce', 'chair_uph',
      'sideboard_fluted', 'lamp_ceramic', 'coffee_block', 'olive_tree', 'olive_vase', 'globe_flush', 'coffee', 'desk', 'sideboard']);
    for (const it of state.items) if (models.has(it.type)) rebuildItem(it);
    refreshSelection();
    markDirty();
  });
}, 60);
// The private listing folder is a sibling of apartment-3d. A standalone
// public build has no such folder and should not request those photos.
if (location.pathname.includes('/apartment-3d/') || location.protocol === 'file:') {
  const p = new Image(); p.onload = () => { photosOk = true; if (curTab === 'listing') renderLeft(); }; p.src = PHOTO_BASE + '01.jpg';
  const u = $('#underImg'); u.onload = () => { UNDER.ok = true; renderHint(); }; u.src = PHOTO_BASE + '05.jpg';
}
cloudInit();
window.__planner = { get state() { return state; }, get camera() { return camera; }, CAT, THREE, newItem, itemObjs, setView, setTool, select, goToRoom, walk, persp, get controls() { return controls; }, markDirty, switchDesign, store, HERO_MODELS, ENV_MAPS, AO_MAPS, updateSun, rebuild };
