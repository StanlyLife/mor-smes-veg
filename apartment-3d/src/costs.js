const numberFormat = new Intl.NumberFormat('nb-NO', { maximumFractionDigits: 0 });
const areaFormat = new Intl.NumberFormat('nb-NO', { maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat('nb-NO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const categories = [
  { key: 'floor', name: 'Gulv' },
  { key: 'walls', name: 'Vegger' },
  { key: 'ceiling', name: 'Tak' },
  { key: 'total', name: 'Totalt' },
];
const $ = id => document.getElementById(id);
let loading = false;
let rawData = null;
let lastComputed = null;
let expandedRooms = new Set();
let tenderTrade = 'all';

// Exact inner room perimeters (m) reconciled to 03-state.js & Oppussingsbudsjett.xlsx at H=2.40 m
const ROOM_PERIMETERS = {
  r_living: 18.64,  // 2 * (5.18 + 4.14)
  r_dining: 13.04,  // 2 * (2.34 + 4.18)
  r_kitchen: 11.54, // 2 * (3.55 + 2.22)
  r_bed1: 13.80,    // 2 * (2.72 + 4.18)
  r_bed2: 10.50,    // 2 * (2.28 + 2.97)
  r_entry: 10.62,   // L-shaped entré + gang til bad
  r_bath: 7.72,     // 2 * (2.06 + 1.80)
};
const ROOM_DIMS_LABEL = {
  r_living: '5,18 × 4,14 m',
  r_dining: '2,34 × 4,18 m',
  r_kitchen: '3,55 × 2,22 m',
  r_bed1: '2,72 × 4,18 m',
  r_bed2: '2,28 × 2,97 m',
  r_entry: '2,28 × 1,09 m + gang 1,39 × 1,94 m',
  r_bath: '2,06 × 1,80 m',
};

const STORAGE = {
  theme: 'msv11c.theme',
  lang: 'msv11c.lang',
  calibration: 'msv11c.calibration',
  budget: 'msv11c.budgetState',
  quotes: 'msv11c.quotes',
};

const I18N = {
  nb: {
    backPlanner: 'Til planleggeren',
    tenderBtn: 'Anbudsgrunnlag',
    downloadExcel: 'Last ned Excel',
    pageTitle: 'Oppussingskostnader',
    configTitle: 'Tilpass budsjettet',
    resetScenario: 'Tilbakestill til Excel',
    scopeLabel: 'Omfang',
    bathModeLabel: 'Bad',
    diyLabel: 'Egeninnsats (trekker fra arbeid)',
    calibLabel: 'Kontrollmål · Takhøyde (synkes med 3D)',
    catFloor: 'Gulv',
    catWalls: 'Vegger',
    catCeiling: 'Tak',
    roomsHeading: 'Overflater per rom',
    extrasHeading: 'Tillegg utenfor Excel-budsjettet',
    extrasMeta: 'Poster som står oppført som «ikke inkludert» i rombudsjettet. Slå på og rediger anslag for et realistisk totalbilde.',
    configuredTotal: 'Ditt valgte scenario',
    workbookScenarios: 'Excel-grunnlag (før reserve og tillegg)',
    quotesHeading: 'Tilbudssporing · Tilbud mot budsjett',
    quotesMeta: 'Loggfør innhentede pristilbud fra håndverkere og sammenlign direkte mot ditt budsjett. Lagres lokalt i nettleseren.',
  },
  en: {
    backPlanner: 'Back to 3D planner',
    tenderBtn: 'Tender brief',
    downloadExcel: 'Download Excel',
    pageTitle: 'Renovation Budget',
    configTitle: 'Configure Scenario',
    resetScenario: 'Reset to Excel baseline',
    scopeLabel: 'Scope',
    bathModeLabel: 'Bathroom',
    diyLabel: 'DIY labour (deducts hired labour)',
    calibLabel: 'Laser calibration · Ceiling height (synced with 3D)',
    catFloor: 'Floors',
    catWalls: 'Walls',
    catCeiling: 'Ceilings',
    roomsHeading: 'Surfaces by Room',
    extrasHeading: 'Unpriced Essentials (outside Excel sheet)',
    extrasMeta: 'Items listed as excluded in the Excel room table. Toggle and edit allowances for a realistic full project total.',
    configuredTotal: 'Your configured scenario',
    workbookScenarios: 'Excel baseline (before reserve & extras)',
    quotesHeading: 'Contractor Quotes vs. Budget',
    quotesMeta: 'Track incoming trade quotes directly against your configured budget. Saved locally in this browser.',
  },
};

function defaultExtras() {
  return [
    {
      id: 'paint',
      on: false,
      label: 'Maling og grunning (vegger + tak)',
      desc: 'Grunning + 2 strøk på sparklede vegger og tak i aktive rom. Materialer skaleres etter areal; haker du av «Male selv» trekkes malerarbeidet fra.',
      materials: 10000,
      labourMin: 22000,
      labourMax: 38000,
      supportsDiy: true,
    },
    {
      id: 'trim',
      on: false,
      label: 'Listverk, gerikter og karmer',
      desc: 'Fotlister, dør-/vindusgerikter og overgangslister i tørre rom (~75 lm), inkl. montering.',
      materials: 9500,
      labourMin: 12000,
      labourMax: 22000,
    },
    {
      id: 'floorPrep',
      on: false,
      label: 'Riving av gammelt gulv og avretting',
      desc: 'Fjerning av eksisterende laminat, bortkjøring og lokal flytsparkling/oppretting før klikkvinyl.',
      materials: 4500,
      labourMin: 10000,
      labourMax: 20000,
    },
    {
      id: 'electrical',
      on: false,
      label: 'Generelt elektroarbeid og el-kontroll',
      desc: 'Kontroll/utbedring av uautoriserte stikkontakter i stue (2025), ekstra punkter, dimmere og belysning.',
      materials: 5000,
      labourMin: 10000,
      labourMax: 22000,
    },
    {
      id: 'kitchenPipes',
      on: false,
      label: 'Utskifting av gamle rør/avløp kjøkken (TG2)',
      desc: 'Tilstandsrapporten varsler eldre kobberrør og støpejernsavløp. Avsetning dersom rørlegger anbefaler bytte ved kjøkkenmontering.',
      materials: 6000,
      labourMin: 14000,
      labourMax: 28000,
    },
  ];
}

function defaultScenario(data) {
  const rooms = {};
  for (const r of (data?.rooms ?? [])) rooms[r.id] = true;
  return {
    rooms,
    diy: { floor: false, wallsInstall: false, wallsFill: false, ceiling: false, kitchenDemo: false, paint: false },
    includeReserve: false,
    includeKitchen: true,
    includeCeilingPanels: true,
    bathMode: 'tileOnTile', // 'none' | 'tileOnTile' | 'fullRehab'
    bathDocExtra: { min: 0, max: 0 },
    bathFullRehab: { min: 260000, max: 380000 },
    extras: defaultExtras(),
  };
}

function defaultQuotes() {
  return [
    { id: 'surfaces', label: 'Tømrer & maler (overflater + ev. listverk/maling)', vendor: '', amount: '', status: 'none' },
    { id: 'bathroom', label: 'Flislegger / våtrom (bad)', vendor: '', amount: '', status: 'none' },
    { id: 'kitchen', label: 'Kjøkken (IKEA / spesialfronter / montering)', vendor: '', amount: '', status: 'none' },
    { id: 'ceilingPanels', label: 'Spiletak (bad og gang)', vendor: '', amount: '', status: 'none' },
    { id: 'technical', label: 'Elektriker & rørlegger (tillegg / kontroll)', vendor: '', amount: '', status: 'none' },
  ];
}

function lsGet(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}
function lsSet(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

let lang = (() => { try { return localStorage.getItem(STORAGE.lang) === 'en' ? 'en' : 'nb'; } catch { return 'nb'; } })();
let calibration = { ceilH: 2.4 };
let scenario = null;
let quotes = defaultQuotes();

function loadPrefs(data) {
  const savedCal = lsGet(STORAGE.calibration, null);
  const baseH = data.assumptions?.ceilingHeight ?? 2.4;
  calibration = { ceilH: Number.isFinite(savedCal?.ceilH) && savedCal.ceilH >= 2.0 && savedCal.ceilH <= 3.4 ? savedCal.ceilH : baseH };

  const def = defaultScenario(data);
  const saved = lsGet(STORAGE.budget, null);
  if (saved && typeof saved === 'object') {
    const rooms = { ...def.rooms };
    if (saved.rooms && typeof saved.rooms === 'object') {
      for (const k of Object.keys(rooms)) if (typeof saved.rooms[k] === 'boolean') rooms[k] = saved.rooms[k];
    }
    const extras = def.extras.map(d => {
      const s = Array.isArray(saved.extras) ? saved.extras.find(x => x.id === d.id) : null;
      if (!s) return d;
      return {
        ...d,
        on: Boolean(s.on),
        materials: Number.isFinite(Number(s.materials)) && Number(s.materials) >= 0 ? Number(s.materials) : d.materials,
        labourMin: Number.isFinite(Number(s.labourMin)) && Number(s.labourMin) >= 0 ? Number(s.labourMin) : d.labourMin,
        labourMax: Number.isFinite(Number(s.labourMax)) && Number(s.labourMax) >= 0 ? Number(s.labourMax) : d.labourMax,
      };
    });
    scenario = {
      rooms,
      diy: { ...def.diy, ...(saved.diy || {}) },
      includeReserve: Boolean(saved.includeReserve),
      includeKitchen: saved.includeKitchen !== false,
      includeCeilingPanels: saved.includeCeilingPanels !== false,
      bathMode: ['none', 'tileOnTile', 'fullRehab'].includes(saved.bathMode) ? saved.bathMode : 'tileOnTile',
      bathDocExtra: {
        min: Number.isFinite(Number(saved.bathDocExtra?.min)) ? Math.max(0, Number(saved.bathDocExtra.min)) : 0,
        max: Number.isFinite(Number(saved.bathDocExtra?.max)) ? Math.max(0, Number(saved.bathDocExtra.max)) : 0,
      },
      bathFullRehab: {
        min: Number.isFinite(Number(saved.bathFullRehab?.min)) ? Math.max(0, Number(saved.bathFullRehab.min)) : def.bathFullRehab.min,
        max: Number.isFinite(Number(saved.bathFullRehab?.max)) ? Math.max(0, Number(saved.bathFullRehab.max)) : def.bathFullRehab.max,
      },
      extras,
    };
    if (scenario.bathDocExtra.max < scenario.bathDocExtra.min) scenario.bathDocExtra.max = scenario.bathDocExtra.min;
    if (scenario.bathFullRehab.max < scenario.bathFullRehab.min) scenario.bathFullRehab.max = scenario.bathFullRehab.min;
  } else {
    scenario = def;
  }

  const savedQ = lsGet(STORAGE.quotes, null);
  const defQ = defaultQuotes();
  if (Array.isArray(savedQ)) {
    quotes = defQ.map(d => {
      const m = savedQ.find(x => x.id === d.id);
      return m ? { ...d, vendor: String(m.vendor || ''), amount: m.amount === '' || m.amount == null ? '' : Number(m.amount), status: String(m.status || 'none') } : d;
    });
  } else {
    quotes = defQ;
  }
}

function saveScenario() {
  lsSet(STORAGE.budget, scenario);
  lsSet(STORAGE.calibration, calibration);
}
function saveQuotes() {
  lsSet(STORAGE.quotes, quotes);
}

let toastTimer = 0;
function showToast(msg) {
  const t = $('costs-toast');
  if (!t) return;
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}

function el(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;
  return element;
}

function assert(condition) {
  if (!condition) throw new Error('Invalid budget data');
}

function amount(value, rounded = true) {
  return numberFormat.format(rounded ? Math.round(value / 100) * 100 : value);
}

function range(cost, unit = false) {
  if (Math.abs(cost.min - cost.max) < 1) return `${amount(cost.min)}${unit ? ' kr' : ''}`;
  return `${amount(cost.min)}–${amount(cost.max)}${unit ? ' kr' : ''}`;
}

function rangeElement(cost, className = '', currency = false) {
  const node = el('span', className);
  node.append(document.createTextNode(range(cost)));
  if (currency) node.append(el('span', 'currency', 'kr'));
  node.title = `${amount(cost.min, false)}–${amount(cost.max, false)} kr før avrunding`;
  return node;
}

// ---------- Strict Excel-to-JSON Validation (unchanged contract) ----------
function validateCost(cost) {
  assert(cost && typeof cost === 'object');
  for (const key of ['materials', 'labourMin', 'labourMax', 'min', 'max']) {
    assert(typeof cost[key] === 'number' && Number.isFinite(cost[key]) && cost[key] >= 0);
  }
  assert(cost.max >= cost.min && cost.labourMax >= cost.labourMin);
  assert(Math.abs(cost.min - cost.materials - cost.labourMin) <= 1);
  assert(Math.abs(cost.max - cost.materials - cost.labourMax) <= 1);
}

function validateBudget(data) {
  assert(data && data.currency === 'NOK' && data.vatIncluded === true);
  assert(Array.isArray(data.rooms) && data.rooms.length > 0);
  assert(typeof data.asOf === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.asOf));
  assert(Number.isFinite(Date.parse(`${data.asOf}T00:00:00Z`)));
  const roomIds = new Set();
  for (const room of data.rooms) {
    assert(typeof room.id === 'string' && /^[a-z0-9_-]+$/i.test(room.id) && !roomIds.has(room.id));
    roomIds.add(room.id);
    assert(typeof room.name === 'string' && room.name.length > 0);
    assert(Number.isFinite(room.floorArea) && room.floorArea > 0 && Number.isFinite(room.wallArea) && room.wallArea > 0);
    for (const { key } of categories) validateCost(room[key]);
    for (const key of ['installationMin', 'installationMax', 'fillingMin', 'fillingMax']) {
      assert(Number.isFinite(room.walls[key]) && room.walls[key] >= 0);
    }
    assert(room.walls.installationMax >= room.walls.installationMin && room.walls.fillingMax >= room.walls.fillingMin);
    assert(room.ceiling.materials === 0);
    for (const bound of ['min', 'max']) {
      assert(Math.abs(room.total[bound] - room.floor[bound] - room.walls[bound] - room.ceiling[bound]) <= 1);
    }
  }
  for (const { key } of categories) {
    validateCost(data.totals?.[key]);
    for (const bound of ['min', 'max']) {
      const sum = data.rooms.reduce((total, room) => total + room[key][bound], 0);
      assert(Math.abs(sum - data.totals[key][bound]) <= data.rooms.length);
    }
  }
  const assumptions = data.assumptions;
  assert(assumptions && typeof assumptions === 'object');
  for (const key of ['wallMaterialPerM2', 'floorMaterialPerM2', 'floorWaste', 'reserve']) {
    assert(Number.isFinite(assumptions[key]) && assumptions[key] >= 0);
  }
  for (const key of ['wallInstallation', 'wallFilling', 'ceilingFilling', 'floorInstallation']) {
    assert(assumptions[key] && Number.isFinite(assumptions[key].min) && Number.isFinite(assumptions[key].max));
    assert(assumptions[key].min >= 0 && assumptions[key].max >= assumptions[key].min);
  }
  if (assumptions.ceilingHeight !== undefined) assert(Number.isFinite(assumptions.ceilingHeight) && assumptions.ceilingHeight > 0);
  if (assumptions.floorPackSize !== undefined) {
    for (const key of ['floorPackSize', 'floorPackCount', 'floorPurchasedArea', 'floorRequiredArea']) {
      assert(Number.isFinite(assumptions[key]) && assumptions[key] >= 0);
    }
    assert(assumptions.floorPackSize > 0 && Number.isInteger(assumptions.floorPackCount));
    assert(Math.abs(assumptions.floorPurchasedArea - assumptions.floorPackSize * assumptions.floorPackCount) <= .001);
    assert(Math.abs(assumptions.floorRequiredArea - data.rooms.reduce((sum, room) => sum + room.floorArea, 0) * (1 + assumptions.floorWaste)) <= .001);
    for (const room of data.rooms) {
      assert(Number.isFinite(room.floor.purchasedArea) && room.floor.purchasedArea >= 0);
      assert(Math.abs(room.floor.materials - room.floor.purchasedArea * assumptions.floorMaterialPerM2) <= 1);
    }
    assert(Math.abs(data.rooms.reduce((sum, room) => sum + room.floor.purchasedArea, 0) - assumptions.floorPurchasedArea) <= .001);
  }
  assert(Array.isArray(data.sources) && data.sources.every(source => typeof source.label === 'string' && typeof source.url === 'string'));
  assert(Array.isArray(data.excluded) && data.excluded.every(item => typeof item === 'string'));
  if (data.bathroom) validateBathroom(data.bathroom, data.totals.total);
  if (data.kitchen) validateKitchen(data.kitchen, data);
  if (data.ceilingPanels) validateCeilingPanels(data.ceilingPanels, data);
  return data;
}

function validateBathroom(bathroom, baseTotal) {
  assert(typeof bathroom.name === 'string' && bathroom.name.length > 0);
  assert(Number.isFinite(bathroom.floorArea) && bathroom.floorArea > 0);
  assert(Number.isFinite(bathroom.wallArea) && bathroom.wallArea > 0);
  assert(bathroom.ceilingPriced === false && typeof bathroom.scope === 'string');
  assert(Array.isArray(bathroom.scenarios) && bathroom.scenarios.length === 2);
  const scenarioIds = new Set();
  for (const s of bathroom.scenarios) {
    assert(['withoutDocumentation', 'withDocumentation'].includes(s.id) && !scenarioIds.has(s.id));
    scenarioIds.add(s.id);
    for (const key of ['floor', 'walls', 'total']) validateCost(s[key]);
    for (const key of ['documentation', 'projectTotal']) {
      assert(s[key] && Number.isFinite(s[key].min) && Number.isFinite(s[key].max) && s[key].max >= s[key].min);
    }
    assert(Math.abs(s.total.materials - s.floor.materials - s.walls.materials) <= 1);
    for (const bound of ['min', 'max']) {
      assert(Math.abs(s.total[bound] - s.floor[bound] - s.walls[bound] - s.documentation[bound]) <= 1);
      assert(Math.abs(s.projectTotal[bound] - baseTotal[bound] - s.total[bound]) <= 1);
    }
  }
  assert(Array.isArray(bathroom.sources) && Array.isArray(bathroom.notes));
}

function validateKitchen(kitchen, data) {
  assert(kitchen.id === 'kitchenFitout' && data.rooms.some(room => room.id === kitchen.roomId));
  assert(Array.isArray(kitchen.items) && kitchen.items.length > 0);
  for (const item of kitchen.items) validateCost(item);
  validateCost(kitchen.total);
  assert(Array.isArray(kitchen.appliances) && kitchen.appliances.length > 0);
  for (const bound of ['min', 'max']) {
    assert(Math.abs(kitchen.projectTotal[bound] - data.totals.total[bound] - kitchen.total[bound]) <= 1);
  }
}

function validateCeilingPanels(panels, data) {
  assert(panels.product && Array.isArray(panels.rooms) && panels.rooms.length === 2);
  validateCost(panels.total);
  assert(data.kitchen && Array.isArray(panels.projectTotals) && panels.projectTotals.length === 3);
}

// ---------- Interactive Computation Engine ----------
function computeScenario(data, sc, cal) {
  const a = data.assumptions;
  const baseH = a.ceilingHeight ?? 2.4;
  const deltaH = cal.ceilH - baseH;
  const activeRooms = data.rooms.filter(r => sc.rooms[r.id] !== false);
  const activeFloorArea = activeRooms.reduce((s, r) => s + r.floorArea, 0);
  const floorRequiredArea = activeFloorArea * (1 + a.floorWaste);
  const packSize = a.floorPackSize || 1.5;
  const floorPackCount = activeFloorArea > 0 ? Math.ceil((floorRequiredArea - 1e-9) / packSize) : 0;
  const floorPurchasedArea = floorPackCount * packSize;

  let diySavingsMin = 0;
  let diySavingsMax = 0;

  const computedRooms = data.rooms.map(r => {
    const included = sc.rooms[r.id] !== false;
    const perim = ROOM_PERIMETERS[r.id] || 0;
    const wallArea = Math.max(0.5, r.wallArea + perim * deltaH);
    const floorArea = r.floorArea;
    const purchasedArea = included && activeFloorArea > 0 ? floorPurchasedArea * (floorArea / activeFloorArea) : 0;
    const floorMat = purchasedArea * a.floorMaterialPerM2;
    const rawFloorLabMin = floorArea * a.floorInstallation.min;
    const rawFloorLabMax = floorArea * a.floorInstallation.max;
    const floorLabMin = sc.diy.floor ? 0 : rawFloorLabMin;
    const floorLabMax = sc.diy.floor ? 0 : rawFloorLabMax;

    const wallMat = wallArea * a.wallMaterialPerM2;
    const rawInstMin = wallArea * a.wallInstallation.min;
    const rawInstMax = wallArea * a.wallInstallation.max;
    const instMin = sc.diy.wallsInstall ? 0 : rawInstMin;
    const instMax = sc.diy.wallsInstall ? 0 : rawInstMax;
    const rawFillMin = wallArea * a.wallFilling.min;
    const rawFillMax = wallArea * a.wallFilling.max;
    const fillMin = sc.diy.wallsFill ? 0 : rawFillMin;
    const fillMax = sc.diy.wallsFill ? 0 : rawFillMax;

    const rawCeilMin = floorArea * a.ceilingFilling.min;
    const rawCeilMax = floorArea * a.ceilingFilling.max;
    const ceilMin = sc.diy.ceiling ? 0 : rawCeilMin;
    const ceilMax = sc.diy.ceiling ? 0 : rawCeilMax;

    if (included) {
      diySavingsMin += (rawFloorLabMin - floorLabMin) + (rawInstMin - instMin) + (rawFillMin - fillMin) + (rawCeilMin - ceilMin);
      diySavingsMax += (rawFloorLabMax - floorLabMax) + (rawInstMax - instMax) + (rawFillMax - fillMax) + (rawCeilMax - ceilMax);
    }

    const floor = {
      materials: included ? floorMat : r.floor.materials,
      labourMin: floorLabMin,
      labourMax: floorLabMax,
      min: (included ? floorMat : r.floor.materials) + floorLabMin,
      max: (included ? floorMat : r.floor.materials) + floorLabMax,
      purchasedArea,
    };
    const walls = {
      materials: wallMat,
      installationMin: instMin,
      installationMax: instMax,
      fillingMin: fillMin,
      fillingMax: fillMax,
      labourMin: instMin + fillMin,
      labourMax: instMax + fillMax,
      min: wallMat + instMin + fillMin,
      max: wallMat + instMax + fillMax,
    };
    const ceiling = {
      materials: 0,
      labourMin: ceilMin,
      labourMax: ceilMax,
      min: ceilMin,
      max: ceilMax,
    };
    const total = {
      materials: floor.materials + walls.materials,
      labourMin: floor.labourMin + walls.labourMin + ceiling.labourMin,
      labourMax: floor.labourMax + walls.labourMax + ceiling.labourMax,
      min: floor.min + walls.min + ceiling.min,
      max: floor.max + walls.max + ceiling.max,
    };
    return { ...r, included, wallArea, floorArea, floor, walls, ceiling, total };
  });

  const sumCat = key => {
    const inc = computedRooms.filter(r => r.included);
    const materials = inc.reduce((s, r) => s + r[key].materials, 0);
    const labourMin = inc.reduce((s, r) => s + r[key].labourMin, 0);
    const labourMax = inc.reduce((s, r) => s + r[key].labourMax, 0);
    return { materials, labourMin, labourMax, min: materials + labourMin, max: materials + labourMax };
  };
  const surfaces = {
    floor: sumCat('floor'),
    walls: sumCat('walls'),
    ceiling: sumCat('ceiling'),
    total: sumCat('total'),
    activeCount: activeRooms.length,
    activeFloorArea,
    activeWallArea: computedRooms.filter(r => r.included).reduce((s, r) => s + r.wallArea, 0),
    floorPackCount,
    floorPurchasedArea,
    floorRequiredArea,
  };

  // Bathroom
  const baseBath = data.bathroom.scenarios[0];
  const docMin = sc.bathDocExtra.min || 0;
  const docMax = Math.max(docMin, sc.bathDocExtra.max || 0);
  const tileOnTileTotal = {
    materials: baseBath.total.materials,
    labourMin: baseBath.total.labourMin + docMin,
    labourMax: baseBath.total.labourMax + docMax,
    min: baseBath.total.min + docMin,
    max: baseBath.total.max + docMax,
  };
  let bathCost = { min: 0, max: 0, materials: 0, labourMin: 0, labourMax: 0 };
  if (sc.bathMode === 'tileOnTile') bathCost = tileOnTileTotal;
  else if (sc.bathMode === 'fullRehab') {
    const mn = sc.bathFullRehab.min, mx = Math.max(mn, sc.bathFullRehab.max);
    bathCost = { min: mn, max: mx, materials: 0, labourMin: mn, labourMax: mx };
  }

  // Kitchen
  const kitchenItems = data.kitchen.items.map(it => {
    const isDemoDiy = it.id === 'demolition' && sc.diy.kitchenDemo;
    if (isDemoDiy && sc.includeKitchen) {
      diySavingsMin += it.labourMin;
      diySavingsMax += it.labourMax;
    }
    const labourMin = isDemoDiy ? 0 : it.labourMin;
    const labourMax = isDemoDiy ? 0 : it.labourMax;
    return { ...it, isDemoDiy, labourMin, labourMax, min: it.materials + labourMin, max: it.materials + labourMax };
  });
  const kitchenActiveTotal = {
    materials: kitchenItems.reduce((s, x) => s + x.materials, 0),
    labourMin: kitchenItems.reduce((s, x) => s + x.labourMin, 0),
    labourMax: kitchenItems.reduce((s, x) => s + x.labourMax, 0),
    min: kitchenItems.reduce((s, x) => s + x.min, 0),
    max: kitchenItems.reduce((s, x) => s + x.max, 0),
  };
  const kitchenCost = sc.includeKitchen ? kitchenActiveTotal : { materials: 0, labourMin: 0, labourMax: 0, min: 0, max: 0 };

  // Ceiling panels (spiletak) + replacement credit (only when r_entry is included and not DIY ceiling)
  const cp = data.ceilingPanels;
  const entryIncluded = sc.rooms.r_entry !== false;
  const creditMin = (entryIncluded && !sc.diy.ceiling) ? cp.replacementCredit.min : 0;
  const creditMax = (entryIncluded && !sc.diy.ceiling) ? cp.replacementCredit.max : 0;
  const ceilingNet = sc.includeCeilingPanels
    ? { min: cp.total.min - creditMin, max: cp.total.max - creditMax, creditMin, creditMax, gross: cp.total }
    : { min: 0, max: 0, creditMin: 0, creditMax: 0, gross: cp.total };

  // Extras (unpriced essentials)
  const extrasComputed = sc.extras.map(ex => {
    const paintDiy = ex.id === 'paint' && sc.diy.paint;
    const lMin = paintDiy ? 0 : ex.labourMin;
    const lMax = paintDiy ? 0 : ex.labourMax;
    if (ex.on && paintDiy) {
      diySavingsMin += ex.labourMin;
      diySavingsMax += ex.labourMax;
    }
    return { ...ex, paintDiy, effLabourMin: lMin, effLabourMax: lMax, min: ex.materials + lMin, max: ex.materials + lMax };
  });
  const extrasTotal = {
    min: extrasComputed.filter(x => x.on).reduce((s, x) => s + x.min, 0),
    max: extrasComputed.filter(x => x.on).reduce((s, x) => s + x.max, 0),
  };

  // Subtotal before reserve
  const subtotalMin = surfaces.total.min + kitchenCost.min + bathCost.min + ceilingNet.min + extrasTotal.min;
  const subtotalMax = surfaces.total.max + kitchenCost.max + bathCost.max + ceilingNet.max + extrasTotal.max;
  const reserveRate = a.reserve ?? 0.15;
  const reserveMin = sc.includeReserve ? subtotalMin * reserveRate : 0;
  const reserveMax = sc.includeReserve ? subtotalMax * reserveRate : 0;
  const grandTotal = { min: subtotalMin + reserveMin, max: subtotalMax + reserveMax };

  const isModified = Math.abs(deltaH) > 0.001
    || Object.values(sc.rooms).some(v => v === false)
    || Object.values(sc.diy).some(Boolean)
    || sc.includeReserve
    || !sc.includeKitchen
    || !sc.includeCeilingPanels
    || sc.bathMode !== 'tileOnTile'
    || docMin > 0 || docMax > 0
    || sc.extras.some(x => x.on);

  return {
    rooms: computedRooms,
    surfaces,
    tileOnTileTotal,
    bathCost,
    kitchenItems,
    kitchenActiveTotal,
    kitchenCost,
    ceilingNet,
    extras: extrasComputed,
    extrasTotal,
    subtotal: { min: subtotalMin, max: subtotalMax },
    reserve: { rate: reserveRate, min: reserveMin, max: reserveMax },
    grandTotal,
    diySavings: { min: diySavingsMin, max: diySavingsMax },
    isModified,
    deltaH,
  };
}

// ---------- Rendering Helpers ----------
function costLine(label, value, className = '') {
  const line = el('div', `cost-line ${className}`.trim());
  line.append(el('dt', '', label), el('dd', '', value));
  return line;
}
function labourRange(min, max) {
  if (min === 0 && max === 0) return '0 kr (egeninnsats)';
  return range({ min, max }, true);
}
function detailCategory(name, lines, cost) {
  const section = el('section', 'detail-category');
  section.append(el('h4', '', name));
  const list = el('dl');
  for (const [label, value] of lines) list.append(costLine(label, value));
  list.append(costLine('Sum', range(cost, true), 'total'));
  section.append(list);
  return section;
}

function roomDetails(room, id) {
  const cell = el('td');
  cell.colSpan = 5;
  cell.setAttribute('role', 'cell');
  const detail = el('div', 'room-detail');
  detail.id = id;
  const heading = el('div', 'detail-heading');
  const title = el('h3', '', `${room.name} · materiell og arbeid`);
  const metaWrap = el('div', 'detail-heading-meta');
  metaWrap.append(el('p', '', `${areaFormat.format(room.wallArea)} m² vegg · ${areaFormat.format(room.floorArea)} m² gulv og tak`));
  const link3d = el('a', 'view-3d-link', 'Vis rom i 3D →');
  link3d.href = `./?room=${encodeURIComponent(room.id)}`;
  metaWrap.append(link3d);
  heading.append(title, metaWrap);

  const grid = el('div', 'detail-grid');
  grid.append(
    detailCategory('Gulv', [
      ['Materiell inkl. kapp', `${amount(room.floor.materials)} kr`],
      ['Legging, arbeid', labourRange(room.floor.labourMin, room.floor.labourMax)],
    ], room.floor),
    detailCategory('Vegger', [
      ['Rehabplater og festemidler', `${amount(room.walls.materials)} kr`],
      ['Montering, arbeid', labourRange(room.walls.installationMin, room.walls.installationMax)],
      ['Sparkling, arbeid', labourRange(room.walls.fillingMin, room.walls.fillingMax)],
    ], room.walls),
    detailCategory('Tak', [
      ['Sparkling, arbeid', labourRange(room.ceiling.labourMin, room.ceiling.labourMax)],
    ], room.ceiling),
  );
  detail.append(heading, grid);
  cell.append(detail);
  return cell;
}

function renderRooms(c) {
  const rows = document.createDocumentFragment();
  for (const room of c.rooms) {
    const row = el('tr', `room-row${room.included ? '' : ' excluded'}`);
    row.id = room.id;
    row.setAttribute('role', 'row');
    const header = el('th');
    header.scope = 'row';
    header.setAttribute('role', 'rowheader');
    const wrap = el('div', 'room-header-wrap');
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.className = 'room-check';
    cb.checked = room.included;
    cb.setAttribute('aria-label', `Inkluder ${room.name} i budsjettet`);
    cb.addEventListener('change', () => {
      scenario.rooms[room.id] = cb.checked;
      saveScenario();
      rerender();
    });

    const detailId = `details-${room.id}`;
    const isExp = expandedRooms.has(room.id);
    const button = el('button', 'room-button');
    button.type = 'button';
    button.setAttribute('aria-expanded', String(isExp));
    button.setAttribute('aria-controls', detailId);
    button.setAttribute('aria-label', `${room.name}: ${isExp ? 'skjul' : 'vis'} materiell og arbeid`);
    const chevron = el('span', 'chevron');
    chevron.setAttribute('aria-hidden', 'true');
    const title = el('span');
    title.append(el('span', 'room-name', room.name), el('span', 'room-area', `${areaFormat.format(room.floorArea)} m² gulv · ${areaFormat.format(room.wallArea)} m² vegg`));
    button.append(chevron, title);
    wrap.append(cb, button);
    header.append(wrap);
    row.append(header);

    for (const { key, name } of categories) {
      const cell = el('td', key === 'total' ? 'room-total' : '');
      cell.setAttribute('role', 'cell');
      const label = el('span', 'mobile-label', name);
      label.setAttribute('aria-hidden', 'true');
      cell.append(label, rangeElement(room[key]));
      row.append(cell);
    }

    const detailRow = el('tr', 'detail-row');
    detailRow.setAttribute('role', 'row');
    detailRow.hidden = !isExp;
    detailRow.append(roomDetails(room, detailId));

    button.addEventListener('click', () => {
      const expanded = !expandedRooms.has(room.id);
      if (expanded) expandedRooms.add(room.id); else expandedRooms.delete(room.id);
      button.setAttribute('aria-expanded', String(expanded));
      button.setAttribute('aria-label', `${room.name}: ${expanded ? 'skjul' : 'vis'} materiell og arbeid`);
      detailRow.hidden = !expanded;
    });
    rows.append(row, detailRow);
  }
  $('rooms').replaceChildren(rows);

  const totalRow = el('tr');
  totalRow.setAttribute('role', 'row');
  const totalHeader = el('th', '', `Sum valgte rom (${c.surfaces.activeCount} av ${c.rooms.length})`);
  totalHeader.scope = 'row';
  totalHeader.setAttribute('role', 'rowheader');
  totalRow.append(totalHeader);
  for (const { key, name } of categories) {
    const cell = el('td');
    cell.setAttribute('role', 'cell');
    const label = el('span', 'mobile-label', name);
    label.setAttribute('aria-hidden', 'true');
    cell.append(label, rangeElement(c.surfaces[key]));
    totalRow.append(cell);
  }
  $('table-total').replaceChildren(totalRow);
}

function renderSources(target, sources) {
  const links = document.createDocumentFragment();
  for (const source of sources) {
    let url;
    try { url = new URL(source.url); } catch { continue; }
    if (!['https:', 'http:'].includes(url.protocol)) continue;
    const item = el('li');
    const link = el('a', '', source.label);
    link.href = url.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    item.append(link);
    if (url.hostname.includes('decosystems.no') && url.pathname.includes('spilepanel-lys-eik')) {
      item.append(el('span', 'badge-warn', '404 ved priskontroll – bekreft pris/lager'));
    }
    links.append(item);
  }
  $(target).replaceChildren(links);
}

function renderBathroom(data, c) {
  const bathroom = data.bathroom;
  $('bathroom-section').hidden = !bathroom;
  if (!bathroom) return;
  $('bathroom-area').textContent = `${areaFormat.format(bathroom.floorArea)} m² gulv · ${areaFormat.format(bathroom.wallArea)} m² vegger · Spiletak prises separat nedenfor`;
  $('bathroom-notice').textContent = `${bathroom.scope} Tilstandsrapporten (Anticimex 11.09.2026) gir TG3 for slukplassering/avrenning og TG2 for bomfliser/fall/sprekker — sjekk med fagperson om flis på flis er forsvarlig, eller sammenlign med full våtromsrenovering til høyre.`;

  const base = bathroom.scenarios[0];
  const cards = document.createDocumentFragment();

  // Card 1: Verified Tile-on-Tile (single consolidated card replacing two identical cards)
  const tileCard = el('article', `bathroom-card${scenario.bathMode === 'tileOnTile' ? ' selected' : ''}`);
  const tHead = el('div', 'bathroom-card-head');
  tHead.append(el('h3', '', 'Alternativ A · Flis på flis (Excel-anslag)'));
  const tBtn = el('button', 'card-select-btn', scenario.bathMode === 'tileOnTile' ? 'Valgt' : 'Velg');
  tBtn.type = 'button';
  tBtn.onclick = () => { scenario.bathMode = 'tileOnTile'; saveScenario(); rerender(); };
  tHead.append(tBtn);

  const surfaces = el('dl', 'bathroom-surfaces');
  surfaces.append(costLine('Gulv (5×5 mosaikk)', range(base.floor, true)), costLine('Vegger (60×60 flis)', range(base.walls, true)));
  const breakdown = el('dl', 'bathroom-breakdown');
  breakdown.append(
    costLine('Materiell, fast anslag', `${amount(base.total.materials)} kr`),
    costLine('Arbeid (inkl. mva. & faktura)', labourRange(base.floor.labourMin + base.walls.labourMin, base.floor.labourMax + base.walls.labourMax)),
    costLine('Eventuelt dokumentasjonstillegg', scenario.bathDocExtra.max === 0 ? '0 kr (standard)' : range(scenario.bathDocExtra, true)),
  );
  const docInputs = el('div', 'bath-rehab-inputs');
  for (const [k, lbl] of [['min', 'Dok.-tillegg min (kr)'], ['max', 'Dok.-tillegg maks (kr)']]) {
    const f = el('label', 'mini-field');
    f.append(el('span', '', lbl));
    const inp = document.createElement('input');
    inp.type = 'number'; inp.min = '0'; inp.step = '500'; inp.value = String(scenario.bathDocExtra[k]);
    inp.addEventListener('change', () => {
      const v = Math.max(0, Number(inp.value) || 0);
      scenario.bathDocExtra[k] = v;
      if (scenario.bathDocExtra.max < scenario.bathDocExtra.min) scenario.bathDocExtra.max = scenario.bathDocExtra.min;
      saveScenario(); rerender();
    });
    f.append(inp);
    docInputs.append(f);
  }
  const tSub = el('div', 'bathroom-subtotal');
  tSub.append(el('span', '', 'Sum flis på flis'), rangeElement(c.tileOnTileTotal, '', true));
  tileCard.append(tHead, surfaces, breakdown, docInputs, tSub);

  // Card 2: Full wet-room renovation (TG3 fix)
  const fullCard = el('article', `bathroom-card${scenario.bathMode === 'fullRehab' ? ' selected' : ''}`);
  const fHead = el('div', 'bathroom-card-head');
  fHead.append(el('h3', '', 'Alternativ B · Full våtromsrenovering (TG3)'));
  const fBtn = el('button', 'card-select-btn', scenario.bathMode === 'fullRehab' ? 'Valgt' : 'Velg');
  fBtn.type = 'button';
  fBtn.onclick = () => { scenario.bathMode = 'fullRehab'; saveScenario(); rerender(); };
  fHead.append(fBtn);

  const fDesc = el('p', 'bath-rehab-desc', 'Totalrenovering som utbedrer TG3-avviket: riving til stender/betong, nytt sluk og korrekt fall i hele rommet, ny membran, våtromsplater, rør/elektro, flislegging og full våtromsdokumentasjon (FDV). Tilleggsanslag utenfor Excel-arket.');
  const fInputs = el('div', 'bath-rehab-inputs');
  for (const [k, lbl] of [['min', 'Lavt anslag (kr)'], ['max', 'Høyt anslag (kr)']]) {
    const f = el('label', 'mini-field');
    f.append(el('span', '', lbl));
    const inp = document.createElement('input');
    inp.type = 'number'; inp.min = '0'; inp.step = '10000'; inp.value = String(scenario.bathFullRehab[k]);
    inp.addEventListener('change', () => {
      const v = Math.max(0, Number(inp.value) || 0);
      scenario.bathFullRehab[k] = v;
      if (scenario.bathFullRehab.max < scenario.bathFullRehab.min) scenario.bathFullRehab.max = scenario.bathFullRehab.min;
      saveScenario(); rerender();
    });
    f.append(inp);
    fInputs.append(f);
  }
  const fSub = el('div', 'bathroom-subtotal');
  fSub.append(el('span', '', 'Sum totalrenovering bad'), rangeElement(scenario.bathFullRehab, '', true));
  fullCard.append(fHead, fDesc, fInputs, fSub);

  cards.append(tileCard, fullCard);
  $('bathroom-options').replaceChildren(cards);

  $('bathroom-documentation-note').textContent = 'Priskontrollen 30.10.2026 fant ingen dokumentert standardprisforskjell mellom flis på flis med og uten dokumentasjon (begge gjelder fakturert fagarbeid inkl. mva.), så tillegget er satt til 0 kr som standard. Du kan legge inn et eventuelt dokumentasjonstillegg hvis et konkret tilbud skiller det ut. Overflatedokumentasjon bekrefter uansett ikke skjult eksisterende membran.';

  const a = bathroom.assumptions;
  const rateRange = rate => `${amount(rate.min, false)}–${amount(rate.max, false)} kr/m²`;
  const rates = [
    ['Gulvfliser, innkjøp', `${amount(a.floorTilePerM2, false)} kr/m²`],
    ['Veggfliser, innkjøp', `${amount(a.wallTilePerM2, false)} kr/m²`],
    ['Kapp, fliser', `${areaFormat.format(a.tileWaste * 100)} %`],
    ['Lim, fug og grunning', `${amount(a.consumablesPerM2, false)} kr/m²`],
    ['Gulv, arbeid', rateRange(a.floorLabour)],
    ['Vegger, arbeid', rateRange(a.wallLabour)],
  ];
  $('bathroom-rates').replaceChildren(...rates.map(([label, value]) => costLine(label, value)));
  const quantities = bathroom.materialQuantities;
  const packs = [];
  if (quantities) {
    packs.push(el('h3', '', 'Hele pakker'));
    const list = el('dl', 'rate-list');
    for (const [key, label] of [['floor', 'Gulvflis'], ['walls', 'Veggflis']]) {
      const q = quantities[key];
      list.append(costLine(label, `${numberFormat.format(q.packCount)} pakker · ${areaFormat.format(q.purchasedArea)} m²`));
    }
    packs.push(list);
  }
  $('bathroom-packs').replaceChildren(...packs);
  $('bathroom-notes').replaceChildren(...bathroom.notes.map(note => el('li', '', note)));
  renderSources('bathroom-sources', bathroom.sources);
}

function kitchenValue(value, label) {
  const cell = el('td');
  cell.setAttribute('role', 'cell');
  const mobileLabel = el('span', 'mobile-label', label);
  mobileLabel.setAttribute('aria-hidden', 'true');
  cell.append(mobileLabel);
  if (typeof value === 'number') {
    const number = el('span', '', value === 0 ? '—' : amount(value));
    number.title = `${amount(value, false)} kr før avrunding`;
    cell.append(number);
  } else if (Math.abs(value.min - value.max) < 1) {
    const number = el('span', '', value.max === 0 ? '—' : amount(value.max));
    number.title = `${amount(value.max, false)} kr før avrunding`;
    cell.append(number);
  } else {
    cell.append(rangeElement(value));
  }
  return cell;
}

function renderKitchen(data, c) {
  const kitchen = data.kitchen;
  const sec = $('kitchen-section');
  sec.hidden = !kitchen;
  if (!kitchen) return;
  sec.classList.toggle('section-dimmed', !scenario.includeKitchen);
  $('kitchen-toggle').checked = scenario.includeKitchen;

  const t = c.kitchenActiveTotal;
  const metrics = [
    ['Materiell, fast anslag', { min: t.materials, max: t.materials }],
    ['Arbeid og tjenester', { min: t.labourMin, max: t.labourMax }],
    ['Sum nytt kjøkken', t],
  ];
  $('kitchen-summary').replaceChildren(...metrics.map(([label, cost], index) => {
    const card = el('div', `kitchen-metric${index === 2 ? ' kitchen-estimate' : ''}`);
    const value = el('p');
    if (Math.abs(cost.min - cost.max) < 1) {
      value.append(el('span', '', amount(cost.min)), el('span', 'currency', 'kr'));
      value.title = `${amount(cost.min, false)} kr før avrunding`;
    } else {
      value.append(rangeElement(cost, '', true));
    }
    card.append(el('span', 'kitchen-metric-label', label), value);
    return card;
  }));
  $('kitchen-items').replaceChildren(...c.kitchenItems.map(item => {
    const row = el('tr');
    row.setAttribute('role', 'row');
    const header = el('th');
    header.scope = 'row';
    header.setAttribute('role', 'rowheader');
    header.append(document.createTextNode(item.label));
    if (item.isDemoDiy) header.append(el('span', 'diy-tag', 'Egeninnsats'));
    const total = kitchenValue(item, 'Totalt');
    total.className = 'kitchen-item-total';
    row.append(header, kitchenValue(item.materials, 'Materiell'), kitchenValue({ min: item.labourMin, max: item.labourMax }, 'Arbeid og tjenester'), total);
    return row;
  }));
  $('kitchen-appliances').replaceChildren(...kitchen.appliances.map(item => costLine(item.label, `${amount(item.materials, false)} kr`)));
  const a = kitchen.assumptions;
  $('kitchen-layout').textContent = `Ca. ${areaFormat.format(a.cabinetModules)} skapmoduler · Ca. ${areaFormat.format(a.worktopLength)} m benkeplate · ${a.frontFinish}`;
  $('kitchen-scope').textContent = kitchen.scope;
  $('kitchen-notes').replaceChildren(...kitchen.notes.map(note => el('li', '', note)));
  renderSources('kitchen-sources', kitchen.sources);
}

function signedAmount(value) {
  return `${value > 0 ? '+' : value < 0 ? '−' : ''}${amount(Math.abs(value))} kr`;
}

function renderCeilingPanels(data, c) {
  const panels = data.ceilingPanels;
  const sec = $('ceiling-section');
  sec.hidden = !panels;
  if (!panels) return;
  sec.classList.toggle('section-dimmed', !scenario.includeCeilingPanels);
  $('ceiling-toggle').checked = scenario.includeCeilingPanels;

  const bathroom = panels.rooms.find(room => room.id === 'bathroom');
  const hallway = panels.rooms.find(room => room.id === 'hallway');
  $('ceiling-area').textContent = `${areaFormat.format(bathroom.area)} m² bad · ${areaFormat.format(hallway.area)} m² gang til badet`;
  const rows = [...panels.rooms.map(room => ({ name: room.name, area: room.area, cost: room.cost })), { name: 'Sum spiletak', cost: panels.total }];
  $('ceiling-rooms').replaceChildren(...rows.map(room => {
    const row = el('tr', room.area === undefined ? 'ceiling-total-row' : '');
    row.setAttribute('role', 'row');
    const header = el('th');
    header.scope = 'row';
    header.setAttribute('role', 'rowheader');
    header.append(document.createTextNode(room.name));
    if (room.area !== undefined) header.append(el('span', 'room-area', `${areaFormat.format(room.area)} m²`));
    const total = kitchenValue(room.cost, 'Totalt');
    total.className = 'kitchen-item-total';
    row.append(header, kitchenValue(room.cost.materials, 'Materiell'), kitchenValue({ min: room.cost.labourMin, max: room.cost.labourMax }, 'Arbeid og tjenester'), total);
    return row;
  }));
  const credit = panels.replacementCredit;
  const creditActive = scenario.rooms.r_entry !== false && !scenario.diy.ceiling;
  $('ceiling-credit').textContent = creditActive
    ? `Erstatter sparkling på ${areaFormat.format(credit.area)} m² i gangen som allerede ligger i rombudsjettet. Fratrekk: ${range(credit, true)}.`
    : `Fratrekk for taksparkling i gang (0 kr) gjelder ikke når Entré er utelatt eller taksparkling er satt som egeninnsats.`;
  $('ceiling-deltas').replaceChildren(
    costLine('Netto tillegg, lavt anslag', signedAmount(panels.total.min - (creditActive ? credit.min : 0))),
    costLine('Netto tillegg, høyt anslag', signedAmount(panels.total.max - (creditActive ? credit.max : 0))),
  );
  $('ceiling-product').textContent = panels.product.label;
  $('ceiling-panel-size').textContent = `${amount(panels.product.unitPrice, false)} kr per panel · ${areaFormat.format(panels.product.panelLength * 100)} × ${areaFormat.format(panels.product.panelWidth * 100)} cm`;
  $('ceiling-details').replaceChildren(...panels.rooms.map(room => {
    const detail = el('div', 'ceiling-room-detail');
    detail.append(el('h3', '', room.name));
    const list = el('dl', 'rate-list');
    list.append(costLine(`${numberFormat.format(room.panelCount)} hele paneler`, `${amount(room.panelMaterials, false)} kr`));
    if (room.adhesive) {
      list.append(
        costLine(`Lim, ${numberFormat.format(room.adhesive.cartridges)} patroner`, `${amount(room.adhesive.materials, false)} kr`),
        costLine('Lister og øvrig tilbehør', `${amount(room.trims, false)} kr`),
      );
    }
    list.append(costLine('Montering, arbeid', range(room.installation, true)));
    if (room.electrical.max > 0) list.append(costLine('Downlights, elektrikerarbeid', range(room.electrical, true)));
    detail.append(list);
    return detail;
  }));
  $('ceiling-notes').replaceChildren(...panels.notes.map(note => el('li', '', note)));
  renderSources('ceiling-sources', [{ label: panels.product.label, url: panels.product.url }, ...panels.sources.filter(source => source.url !== panels.product.url)]);
}

function renderExtras(c) {
  const frag = document.createDocumentFragment();
  for (const ex of c.extras) {
    const card = el('div', `extra-card${ex.on ? ' on' : ''}`);
    const head = el('div', 'extra-head');
    const lbl = el('label', 'extra-check-label');
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = ex.on;
    cb.addEventListener('change', () => {
      const target = scenario.extras.find(x => x.id === ex.id);
      target.on = cb.checked;
      saveScenario();
      rerender();
    });
    const titleWrap = el('span');
    const st = el('strong', '', ex.label);
    if (ex.paintDiy) st.append(el('span', 'diy-tag', 'Male selv'));
    titleWrap.append(st);
    lbl.append(cb, titleWrap);
    head.append(lbl, el('span', 'extra-total', range({ min: ex.min, max: ex.max }, true)));
    card.append(head, el('p', 'extra-desc', ex.desc));

    const inputs = el('div', 'extra-inputs');
    for (const [field, name] of [['materials', 'Materiell (kr)'], ['labourMin', 'Arbeid min (kr)'], ['labourMax', 'Arbeid maks (kr)']]) {
      const wrap = el('label', 'mini-field');
      wrap.append(el('span', '', name));
      const inp = document.createElement('input');
      inp.type = 'number'; inp.min = '0'; inp.step = '500';
      inp.value = String(ex[field]);
      if (ex.paintDiy && field !== 'materials') inp.disabled = true;
      inp.addEventListener('change', () => {
        const target = scenario.extras.find(x => x.id === ex.id);
        const v = Math.max(0, Number(inp.value) || 0);
        target[field] = v;
        if (target.labourMax < target.labourMin) target.labourMax = target.labourMin;
        saveScenario();
        rerender();
      });
      wrap.append(inp);
      inputs.append(wrap);
    }
    card.append(inputs);
    frag.append(card);
  }
  $('extras-list').replaceChildren(frag);
}

function renderProjectTotals(data, c) {
  $('project-section').hidden = !data.kitchen;
  if (!data.kitchen) return;
  const rows = [
    [`Overflater (${c.surfaces.activeCount} rom, takhøyde ${areaFormat.format(calibration.ceilH)} m)`, range(c.surfaces.total, true)],
  ];
  if (scenario.includeKitchen) rows.push(['Nytt kjøkken (IKEA METOD + spesialfronter)', range(c.kitchenCost, true)]);
  if (scenario.bathMode === 'tileOnTile') rows.push(['Bad · flis på flis', range(c.bathCost, true)]);
  else if (scenario.bathMode === 'fullRehab') rows.push(['Bad · full våtromsrenovering (TG3)', range(c.bathCost, true)]);
  if (scenario.includeCeilingPanels) rows.push(['Spiletak (netto etter fratrekk taksparkling)', range(c.ceilingNet, true)]);
  if (c.extrasTotal.max > 0) {
    const n = c.extras.filter(x => x.on).length;
    rows.push([`Tillegg utenfor Excel (${n} ${n === 1 ? 'post' : 'poster'})`, range(c.extrasTotal, true)]);
  }
  if (scenario.includeReserve) {
    rows.push([`Reserve (${Math.round(c.reserve.rate * 100)} %)`, range(c.reserve, true)]);
  }

  const dl = $('project-breakdown');
  const frag = document.createDocumentFragment();
  for (const [k, v] of rows) {
    const r = el('div', 'pb-row');
    r.append(el('dt', '', k), el('dd', '', v));
    frag.append(r);
  }
  if (c.diySavings.max > 0) {
    const sr = el('div', 'pb-row pb-savings');
    sr.append(el('dt', '', 'Spart ved valgt egeninnsats'), el('dd', '', `−${range(c.diySavings, true)}`));
    frag.append(sr);
  }
  const gr = el('div', 'pb-row pb-grand');
  gr.append(el('dt', '', scenario.includeReserve ? 'Estimert total inkl. 15 % reserve' : 'Estimert total (før reserve)'), el('dd', '', range(c.grandTotal, true)));
  frag.append(gr);
  dl.replaceChildren(frag);

  // Excel baseline comparison
  const projects = data.ceilingPanels
    ? [
        ['Overflater + kjøkken + spiletak (uten bad)', data.ceilingPanels.projectTotals[0]],
        ['Overflater + kjøkken + spiletak + flis på flis på bad', data.ceilingPanels.projectTotals[1]],
      ]
    : [['Overflater + nytt kjøkken', data.kitchen.projectTotal]];
  $('project-scope').textContent = `Valgt scenario · Inkl. mva. · ${scenario.includeReserve ? 'Inkl. 15 % reserve' : 'Før reserve'}`;
  $('project-options').replaceChildren(...projects.map(([label, cost]) => {
    const option = el('div', 'project-option');
    const value = el('dd');
    value.append(rangeElement(cost, '', true));
    option.append(el('dt', '', label), value);
    return option;
  }));
}

function tradeBudgets(c) {
  const extraSurface = c.extras.filter(x => x.on && ['paint', 'trim', 'floorPrep'].includes(x.id));
  const extraTech = c.extras.filter(x => x.on && ['electrical', 'kitchenPipes'].includes(x.id));
  return {
    surfaces: {
      min: c.surfaces.total.min + extraSurface.reduce((s, x) => s + x.min, 0),
      max: c.surfaces.total.max + extraSurface.reduce((s, x) => s + x.max, 0),
    },
    bathroom: { min: c.bathCost.min, max: c.bathCost.max },
    kitchen: { min: c.kitchenCost.min, max: c.kitchenCost.max },
    ceilingPanels: { min: Math.max(0, c.ceilingNet.min), max: Math.max(0, c.ceilingNet.max) },
    technical: {
      min: extraTech.reduce((s, x) => s + x.min, 0),
      max: extraTech.reduce((s, x) => s + x.max, 0),
    },
  };
}

function renderQuotes(c) {
  const tb = tradeBudgets(c);
  const body = document.createDocumentFragment();
  let sumQuoted = 0;
  let quotedBudgetMin = 0;
  let quotedBudgetMax = 0;
  let hasQuote = false;

  const statuses = [
    ['none', 'Ikke sendt'],
    ['requested', 'Forespurt'],
    ['received', 'Mottatt'],
    ['selected', 'Valgt'],
  ];

  for (const q of quotes) {
    const b = tb[q.id] || { min: 0, max: 0 };
    const tr = el('tr');
    tr.append(el('td', '', q.label));
    tr.append(el('td', 'num mono', b.max > 0 ? range(b, true) : '0 kr'));

    const tdV = el('td');
    const inV = document.createElement('input');
    inV.type = 'text'; inV.placeholder = 'Firma / kontakt'; inV.value = q.vendor;
    inV.addEventListener('change', () => { q.vendor = inV.value.trim(); saveQuotes(); });
    tdV.append(inV);

    const tdA = el('td', 'num');
    const inA = document.createElement('input');
    inA.type = 'number'; inA.min = '0'; inA.step = '500'; inA.placeholder = '0';
    inA.value = q.amount === '' ? '' : String(q.amount);
    inA.addEventListener('change', () => {
      q.amount = inA.value === '' ? '' : Math.max(0, Number(inA.value) || 0);
      saveQuotes();
      renderQuotes(lastComputed);
    });
    tdA.append(inA);

    const tdS = el('td');
    const sel = document.createElement('select');
    for (const [sv, sl] of statuses) {
      const opt = el('option', '', sl);
      opt.value = sv;
      if (q.status === sv) opt.selected = true;
      sel.append(opt);
    }
    sel.addEventListener('change', () => { q.status = sel.value; saveQuotes(); });
    tdS.append(sel);

    const tdD = el('td', 'num');
    const amt = typeof q.amount === 'number' && Number.isFinite(q.amount) && q.amount > 0 ? q.amount : 0;
    if (amt > 0) {
      hasQuote = true;
      sumQuoted += amt;
      quotedBudgetMin += b.min;
      quotedBudgetMax += b.max;
      if (amt < b.min) tdD.append(el('span', 'delta-pill under', `−${amount(b.min - amt)} kr under`));
      else if (amt > b.max) tdD.append(el('span', 'delta-pill over', `+${amount(amt - b.max)} kr over`));
      else tdD.append(el('span', 'delta-pill in', 'Innenfor anslag'));
    } else {
      tdD.textContent = '—';
    }
    tr.append(tdV, tdA, tdS, tdD);
    body.append(tr);
  }
  $('quotes-body').replaceChildren(body);

  const ftr = el('tr');
  ftr.append(
    el('td', '', 'Sum innhentede tilbud'),
    el('td', 'num mono', range(c.subtotal, true)),
    el('td', '', ''),
    el('td', 'num mono', hasQuote ? `${amount(sumQuoted, false)} kr` : '—'),
    el('td', '', ''),
  );
  const ftd = el('td', 'num');
  if (hasQuote) {
    if (sumQuoted < quotedBudgetMin) ftd.append(el('span', 'delta-pill under', `−${amount(quotedBudgetMin - sumQuoted)} kr`));
    else if (sumQuoted > quotedBudgetMax) ftd.append(el('span', 'delta-pill over', `+${amount(sumQuoted - quotedBudgetMax)} kr`));
    else ftd.append(el('span', 'delta-pill in', 'Innenfor'));
  } else {
    ftd.textContent = '—';
  }
  ftr.append(ftd);
  $('quotes-foot').replaceChildren(ftr);
}

function renderBasis(data) {
  const a = data.assumptions;
  const rateRange = rate => `${amount(rate.min, false)}–${amount(rate.max, false)} kr/m²`;
  const rates = [
    ['Gulv, innkjøpspris', `${amount(a.floorMaterialPerM2, false)} kr/m²`],
    ['Kapp, gulv', `${areaFormat.format(a.floorWaste * 100)} %`],
    ['Gulv, legging', rateRange(a.floorInstallation)],
    ['Vegger, materialanslag', `${amount(a.wallMaterialPerM2, false)} kr/m²`],
    ['Vegger, montering', rateRange(a.wallInstallation)],
    ['Vegger, sparkling', rateRange(a.wallFilling)],
    ['Tak, sparkling', rateRange(a.ceilingFilling)],
  ];
  if (a.floorPackSize !== undefined) {
    rates.splice(2, 0,
      ['Gulv, behov inkl. kapp', `${areaFormat.format(a.floorRequiredArea)} m²`],
      ['Gulv, felles innkjøp', `${numberFormat.format(a.floorPackCount)} × ${areaFormat.format(a.floorPackSize)} m² = ${areaFormat.format(a.floorPurchasedArea)} m²`],
    );
  }
  $('rates').replaceChildren(...rates.map(([label, value]) => costLine(label, value)));
  const scopes = [
    ...(a.ceilingHeight === undefined ? [] : [`Takhøyde ${areaFormat.format(a.ceilingHeight)} m er antatt i Excel-grunnlaget og må kontrollmåles.`]),
    'Gulvareal inkluderer fast innredning. Areal rundt kjøkken og skap må kontrollmåles før bestilling.',
    ...(a.floorPackSize === undefined ? [] : ['Gulvmateriell fordeles etter romareal fra ett felles innkjøp, avrundet til hele pakker.']),
    'Riving av eksisterende gulv og større avretting er ikke priset i romtabellen.',
    ...['floor', 'walls', 'ceiling'].map(key => data.scope?.[key]).filter(value => typeof value === 'string' && value.length > 0),
  ];
  $('surface-scope').replaceChildren(...scopes.map(scope => el('li', '', scope)));
  $('exclusions-scope').textContent = data.excludedScope ?? '';
  $('exclusions').textContent = data.excluded.join(' · ');
  renderSources('sources', data.sources);
  $('as-of').textContent = `Budsjettgrunnlag ${dateFormat.format(new Date(`${data.asOf}T00:00:00Z`))}`;
}

function renderSummaryAndControls(data, c) {
  $('hero-range').replaceChildren(rangeElement(c.grandTotal, '', true));
  $('hero-label').textContent = scenario.includeReserve
    ? 'Valgt prosjekttotal (inkl. 15 % reserve)'
    : 'Valgt prosjekttotal (før reserve)';

  const badges = [];
  if (scenario.includeReserve) badges.push(el('span', 'hero-pill warn', `+15 % reserve (${range(c.reserve, true)})`));
  if (c.diySavings.max > 0) badges.push(el('span', 'hero-pill ok', `Egeninnsats sparer ${range(c.diySavings, true)}`));
  if (scenario.bathMode === 'fullRehab') badges.push(el('span', 'hero-pill warn', 'Inkl. full våtrom (TG3)'));
  if (Math.abs(c.deltaH) > 0.001) badges.push(el('span', 'hero-pill', `Takhøyde ${areaFormat.format(calibration.ceilH)} m`));
  const extrasOn = c.extras.filter(x => x.on).length;
  if (extrasOn > 0) badges.push(el('span', 'hero-pill', `+${extrasOn} tillegg utenfor Excel`));
  $('hero-badges').replaceChildren(...badges);

  for (const { key } of categories.slice(0, 3)) {
    $(`${key}-range`).replaceChildren(rangeElement(c.surfaces[key], '', true));
  }
  $('floor-scope').textContent = `Fiskeben klikkvinyl · ${c.surfaces.floorPackCount} pakker (${areaFormat.format(c.surfaces.floorPurchasedArea)} m²)`;
  $('walls-scope').textContent = `Rehabplater + sparkling · ${areaFormat.format(c.surfaces.activeWallArea)} m²`;
  $('ceiling-scope').textContent = scenario.diy.ceiling ? 'Taksparkling · egeninnsats' : 'Kun sparkling · arbeid';
  $('total-area').textContent = `${c.surfaces.activeCount} av ${c.rooms.length} rom · ${areaFormat.format(c.surfaces.activeFloorArea)} m² gulv · ${areaFormat.format(c.surfaces.activeWallArea)} m² netto vegg`;

  const segData = [
    ['floor-segment', c.surfaces.floor.max],
    ['walls-segment', c.surfaces.walls.max],
    ['ceiling-segment', c.surfaces.ceiling.max + Math.max(0, c.ceilingNet.max)],
    ['kitchen-segment', c.kitchenCost.max],
    ['bath-segment', c.bathCost.max],
    ['extras-segment', c.extrasTotal.max],
  ].filter(([, v]) => v > 0);
  $('composition').replaceChildren(...segData.map(([cls, val]) => {
    const s = el('span', cls);
    s.style.flexGrow = String(val);
    return s;
  }));

  // Sync top config controls
  $('tog-kitchen').setAttribute('aria-pressed', String(scenario.includeKitchen));
  $('tog-ceiling').setAttribute('aria-pressed', String(scenario.includeCeilingPanels));
  $('tog-reserve').setAttribute('aria-pressed', String(scenario.includeReserve));
  for (const btn of document.querySelectorAll('[data-bath-mode]')) {
    btn.classList.toggle('on', btn.dataset.bathMode === scenario.bathMode);
  }
  for (const btn of document.querySelectorAll('[data-diy]')) {
    btn.setAttribute('aria-pressed', String(Boolean(scenario.diy[btn.dataset.diy])));
  }
  const calInp = $('cal-ceilh');
  if (document.activeElement !== calInp) calInp.value = calibration.ceilH.toFixed(2);
  const badge = $('cal-badge');
  if (Math.abs(c.deltaH) > 0.001) {
    badge.textContent = `Kalibrert (${c.deltaH > 0 ? '+' : ''}${Math.round(c.deltaH * 100)} cm)`;
    badge.classList.add('custom');
  } else {
    badge.textContent = 'Antatt 2,40 m';
    badge.classList.remove('custom');
  }
  $('reset-scenario').hidden = !c.isModified;
  $('config-status').textContent = c.isModified
    ? 'Tilpasset scenario aktivt · Lagres lokalt i nettleseren og synkes med 3D-planleggeren.'
    : 'Excel-grunnlag aktivt · Endringer lagres lokalt i nettleseren og synkes med 3D-planleggeren.';
  $('budget-meta').textContent = `Budsjettanslag · Inkl. mva. · ${scenario.includeReserve ? 'Inkl. 15 % reserve' : 'Før reserve'}`;
}

function rerender() {
  if (!rawData) return;
  lastComputed = computeScenario(rawData, scenario, calibration);
  renderSummaryAndControls(rawData, lastComputed);
  renderRooms(lastComputed);
  renderBathroom(rawData, lastComputed);
  renderKitchen(rawData, lastComputed);
  renderCeilingPanels(rawData, lastComputed);
  renderExtras(lastComputed);
  renderProjectTotals(rawData, lastComputed);
  renderQuotes(lastComputed);
}

// ---------- Tender Brief (Anbudsgrunnlag) Generator ----------
function buildTenderText(trade) {
  const d = rawData, c = lastComputed;
  if (!d || !c) return '';
  const lines = [
    'TILBUDSFORESPØRSEL / ANBUDSGRUNNLAG',
    'Eiendom: Mor Smes veg 11C, 2008 Fjerdingby (3. etg., selveier, byggeår 1963, BRA-i 69 m²)',
    `Antatt / kalibrert takhøyde: ${calibration.ceilH.toFixed(2).replace('.', ',')} m (alle mål må kontrollmåles på befaring)`,
    `Dato: ${new Date().toISOString().slice(0, 10)} · Alle priser bes oppgitt i NOK inkl. mva., spesifisert på materiell og arbeid.`,
    '',
  ];

  const addSurfaces = () => {
    lines.push('=== 1. OVERFLATER (TØMRER / MALER) ===');
    lines.push('Rom som inngår:');
    for (const r of c.rooms.filter(x => x.included)) {
      lines.push(`- ${r.name} (${ROOM_DIMS_LABEL[r.id] || ''}): ${areaFormat.format(r.floorArea)} m² gulv/tak · ${areaFormat.format(r.wallArea)} m² netto veggflate`);
    }
    lines.push(`Sum aktive rom: ${areaFormat.format(c.surfaces.activeFloorArea)} m² gulv · ${areaFormat.format(c.surfaces.activeWallArea)} m² netto vegg.`);
    lines.push('Ønsket utførelse:');
    lines.push(`- Gulv: Fiskeben klikkvinyl m/integrert underlag (ref. Gerflor Virtuo 55 Rigid Acoustic Herringbone). Samlet anslått behov inkl. 15 % kapp: ${c.surfaces.floorPackCount} pakker (${areaFormat.format(c.surfaces.floorPurchasedArea)} m²). NB: skal ligge flytende rundt fast kjøkkeninnredning.`);
    if (scenario.diy.floor) lines.push('  (Gulvlegging planlegges som egeninnsats – ber ev. kun om pris på avretting/forarbeid.)');
    lines.push('- Vegger: Montering av 6,5 mm rehabgips over eksisterende strukturert tapet, skjøtsparkling og sliping klart til maling.');
    lines.push('- Tak: Helsparkling av eksisterende betong-/puss-tak i aktive rom (unntatt gang til bad dersom spiletak velges).');
    const extrasSurf = c.extras.filter(x => x.on && ['paint', 'trim', 'floorPrep'].includes(x.id));
    if (extrasSurf.length) {
      lines.push('Ønskede tilleggsposter i samme tilbud:');
      for (const ex of extrasSurf) lines.push(`- ${ex.label}: ${ex.desc}`);
    }
    lines.push('');
  };

  const addBathroom = () => {
    lines.push('=== 2. BAD (FLISLEGGER / VÅTROM) ===');
    lines.push(`Mål (foreløpige): ${areaFormat.format(d.bathroom.floorArea)} m² gulv (2,06 × 1,80 m) · ${areaFormat.format(d.bathroom.wallArea)} m² netto vegg (flishøyde 2,20 m minus dør 0,70 × 2,00 m).`);
    lines.push('Viktig fra tilstandsrapport (Anticimex 11.09.2026):');
    lines.push('- TG3: Sluk kun i dusjsone; vann utenfor dusj når ikke sluk.');
    lines.push('- TG2: Bom i enkelte veggfliser, svertesopp i silikon, riss/mangler i gulvfuger, svakt fall til sluk.');
    lines.push('- Badet ble opplyst pusset opp av fagfolk i 2019.');
    if (scenario.bathMode === 'fullRehab') {
      lines.push('Valgt omfang: FULL VÅTROMSRENOVERING (utbedring av TG3, riving, nytt sluk/fall, ny membran, våtromsplater, rør/elektro, flislegging og komplett FDV/våtromsdokumentasjon).');
    } else {
      lines.push('Valgt omfang: FLIS PÅ FLIS (betinget av faglig godkjenning på befaring).');
      lines.push('- Referanseflis: Terra Chiaro 5×5 mosaikk på gulv (5 pakker / 4,95 m²) og Genesis Dove 60×60 på vegg (12 pakker / 17,28 m²).');
      lines.push('- Ber om pris inkl. rengjøring, rubbing, primer, lim, fug, silikon og sluttdokumentasjon/FDV på utført arbeid, samt vurdering på befaring av om flis på flis kan anbefales.');
    }
    lines.push('');
  };

  const addKitchen = () => {
    lines.push('=== 3. KJØKKEN (MONTERING / RIVING / TILKOPLING) ===');
    lines.push('Rom: Kjøkken 3,55 × 2,22 m (7,88 m²), eksisterende U-form beholdes.');
    lines.push('- System: IKEA METOD (ca. 15 skapmoduler) + malte profilerte spesialfronter (ref. Noremax) + 3 × 246 cm laminatbenkeplate (ref. SÄLJAN) + 6 integrerte hvitevarer.');
    lines.push('- Ber om pris på: kontrollmåling, montering av skrog/benkeplate med hjørneskjøter og tilpasning av spesialfronter, samt ' + (scenario.diy.kitchenDemo ? '(riving utføres som egeninnsats).' : 'riving og bortkjøring av gammelt kjøkken.'));
    lines.push('- Ber også om rørlegger- og elektrikertilkopling ved eksisterende punkter (inkl. komfyrvakt og lekkasjestopper/Waterguard).');
    lines.push('');
  };

  const addCeiling = () => {
    lines.push('=== 4. SPILETAK (BAD OG GANG TIL BAD) ===');
    lines.push(`Produktreferanse: ${d.ceilingPanels.product.label} (fuktbestandig HDPS, 1,2 × 12,1 × 270 cm).`);
    lines.push('- Bad: 2,06 × 1,80 m (3,71 m²) → 15 hele paneler (legges langs 2,06 m). Tilpassing av eksisterende downlights + ventilasjon.');
    lines.push('- Gang til bad: 1,94 × 1,39 m (2,70 m²) → 12 hele paneler (legges langs 1,94 m).');
    lines.push('- NB: Produktets leveringstid/pris må bekreftes før bestilling. Ber om pris på montering (lim/skjult innfesting) og avslutningslister.');
    lines.push('');
  };

  const addTechnical = () => {
    lines.push('=== 5. ELEKTRO & VVS ===');
    lines.push('- Elektro: Tilkopling nytt kjøkken (induksjonstopp, dampovn, ventilator, oppvaskmaskin, kjøl/frys, komfyrvakt), tilpassing av eksisterende downlights i nytt spiletak på bad, samt kontroll/utbedring av 3 uautoriserte stikkontakter i stue fra 2025 (opplyst i egenerklæring).');
    lines.push('- VVS: Tilkopling kjøkkenkum/blandebatteri/oppvaskmaskin + lekkasjestopper (Waterguard). Tilstandsrapporten gir TG2 på eldre kobberrør og støpejernsavløp på kjøkken – ber om vurdering på befaring.');
    lines.push('');
  };

  if (trade === 'all' || trade === 'surfaces') addSurfaces();
  if (trade === 'all' || trade === 'bathroom') addBathroom();
  if (trade === 'all' || trade === 'kitchen') addKitchen();
  if (trade === 'all' || trade === 'ceiling') addCeiling();
  if (trade === 'all' || trade === 'technical') addTechnical();

  lines.push('Vennligst oppgi: fastpris eller tydelig prisintervall inkl. mva., forventet oppstart og varighet, samt hvilke forbehold/tillegg som ikke er med.');
  return lines.join('\n');
}

function openTenderModal() {
  $('tender-preview').textContent = buildTenderText(tenderTrade);
  $('tender-modal').hidden = false;
  $('tender-close').focus();
}
function closeTenderModal() {
  $('tender-modal').hidden = true;
}

// ---------- Theme & Language ----------
function applyTheme() {
  const saved = (() => { try { return localStorage.getItem(STORAGE.theme); } catch { return null; } })();
  if (saved === 'dark' || saved === 'light') document.documentElement.setAttribute('data-theme', saved);
  else document.documentElement.removeAttribute('data-theme');
  const dark = saved === 'dark' || (!saved && matchMedia('(prefers-color-scheme: dark)').matches);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#111517' : '#F3F2EC');
}
function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme');
  const isDark = cur === 'dark' || (!cur && matchMedia('(prefers-color-scheme: dark)').matches);
  const next = isDark ? 'light' : 'dark';
  try { localStorage.setItem(STORAGE.theme, next); } catch {}
  applyTheme();
}
function applyLang() {
  const dict = I18N[lang] || I18N.nb;
  document.documentElement.lang = lang;
  for (const node of document.querySelectorAll('[data-i18n]')) {
    const k = node.dataset.i18n;
    if (dict[k]) node.textContent = dict[k];
  }
  const btn = $('lang-toggle');
  if (btn) btn.textContent = lang === 'nb' ? 'NO' : 'EN';
}

// ---------- Wiring ----------
function wireUI() {
  $('theme-toggle').addEventListener('click', toggleTheme);
  $('lang-toggle').addEventListener('click', () => {
    lang = lang === 'nb' ? 'en' : 'nb';
    try { localStorage.setItem(STORAGE.lang, lang); } catch {}
    applyLang();
  });

  $('tog-kitchen').addEventListener('click', () => { scenario.includeKitchen = !scenario.includeKitchen; saveScenario(); rerender(); });
  $('kitchen-toggle').addEventListener('change', e => { scenario.includeKitchen = e.target.checked; saveScenario(); rerender(); });
  $('tog-ceiling').addEventListener('click', () => { scenario.includeCeilingPanels = !scenario.includeCeilingPanels; saveScenario(); rerender(); });
  $('ceiling-toggle').addEventListener('change', e => { scenario.includeCeilingPanels = e.target.checked; saveScenario(); rerender(); });
  $('tog-reserve').addEventListener('click', () => { scenario.includeReserve = !scenario.includeReserve; saveScenario(); rerender(); });

  for (const btn of document.querySelectorAll('[data-bath-mode]')) {
    btn.addEventListener('click', () => {
      scenario.bathMode = btn.dataset.bathMode;
      saveScenario();
      rerender();
    });
  }
  for (const btn of document.querySelectorAll('[data-diy]')) {
    btn.addEventListener('click', () => {
      const k = btn.dataset.diy;
      scenario.diy[k] = !scenario.diy[k];
      saveScenario();
      rerender();
    });
  }
  $('cal-ceilh').addEventListener('change', e => {
    const v = Math.min(3.4, Math.max(2.0, Number(e.target.value) || 2.4));
    calibration.ceilH = Math.round(v * 100) / 100;
    saveScenario();
    rerender();
    showToast(`Takhøyde oppdatert til ${calibration.ceilH.toFixed(2)} m (synket med 3D)`);
  });
  $('reset-scenario').addEventListener('click', () => {
    scenario = defaultScenario(rawData);
    calibration = { ceilH: rawData.assumptions?.ceilingHeight ?? 2.4 };
    saveScenario();
    rerender();
    showToast('Tilbakestilt til Excel-grunnlaget');
  });

  // Tender modal
  $('tender-btn').addEventListener('click', openTenderModal);
  $('tender-close').addEventListener('click', closeTenderModal);
  $('tender-modal').addEventListener('click', e => { if (e.target === $('tender-modal')) closeTenderModal(); });
  for (const btn of document.querySelectorAll('#tender-trade-seg button')) {
    btn.addEventListener('click', () => {
      tenderTrade = btn.dataset.trade;
      for (const b of document.querySelectorAll('#tender-trade-seg button')) b.classList.toggle('on', b.dataset.trade === tenderTrade);
      $('tender-preview').textContent = buildTenderText(tenderTrade);
    });
  }
  $('tender-copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('tender-preview').textContent);
      showToast('Anbudsgrunnlag kopiert til utklippstavlen');
    } catch {
      showToast('Kunne ikke kopiere automatisk – merk teksten manuelt');
    }
  });
  $('tender-print').addEventListener('click', () => {
    document.body.classList.add('printing-tender');
    window.print();
    setTimeout(() => document.body.classList.remove('printing-tender'), 300);
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('tender-modal').hidden) closeTenderModal();
  });

  // Export / Import scenario & quotes JSON
  $('export-scenario-btn').addEventListener('click', () => {
    const payload = { app: 'msv11c-budget', v: 1, exportedAt: new Date().toISOString(), calibration, scenario, quotes };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mor-smes-veg-11c-budsjett-tilbud.json';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    showToast('Eksporterte scenario og tilbud');
  });
  $('import-scenario-btn').addEventListener('click', () => $('import-scenario-file').click());
  $('import-scenario-file').addEventListener('change', async e => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const parsed = JSON.parse(await f.text());
      if (parsed.app !== 'msv11c-budget') throw new Error('Invalid format');
      if (parsed.calibration) lsSet(STORAGE.calibration, parsed.calibration);
      if (parsed.scenario) lsSet(STORAGE.budget, parsed.scenario);
      if (parsed.quotes) lsSet(STORAGE.quotes, parsed.quotes);
      loadPrefs(rawData);
      rerender();
      showToast('Importerte lagret scenario og tilbud');
    } catch {
      showToast('Ugyldig budsjettfil');
    }
  });

  // Sync across tabs (e.g., if user changes theme or ceiling height in the 3D planner)
  addEventListener('storage', e => {
    if (e.key === STORAGE.theme) applyTheme();
    if (e.key === STORAGE.lang) { lang = e.newValue === 'en' ? 'en' : 'nb'; applyLang(); }
    if ((e.key === STORAGE.calibration || e.key === STORAGE.budget || e.key === STORAGE.quotes) && rawData) {
      loadPrefs(rawData);
      rerender();
    }
  });
}

function handleHash() {
  const h = location.hash.replace(/^#/, '');
  if (!h || !rawData) return;
  if (rawData.rooms.some(r => r.id === h)) {
    expandedRooms.add(h);
    rerender();
    const row = $(h);
    if (row) row.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

async function loadBudget() {
  if (loading) return;
  loading = true;
  $('loading').hidden = false;
  $('error').hidden = true;
  $('budget').hidden = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch('./budget/costs.json', { signal: controller.signal });
    if (!response.ok) throw new Error(`Budget request failed: ${response.status}`);
    rawData = validateBudget(await response.json());
    loadPrefs(rawData);
    renderBasis(rawData);
    rerender();
    $('budget').hidden = false;
    handleHash();
  } catch (error) {
    console.error('Kunne ikke vise oppussingsbudsjettet:', error);
    $('error').hidden = false;
  } finally {
    clearTimeout(timeout);
    loading = false;
    $('loading').hidden = true;
  }
}

applyTheme();
applyLang();
wireUI();
$('retry').addEventListener('click', loadBudget);
addEventListener('hashchange', handleHash);
loadBudget();
