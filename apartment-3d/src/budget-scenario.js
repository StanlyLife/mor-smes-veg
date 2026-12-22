// Loaded by kostnader.html and embedded by build.js in both planners.
// Pure functions only. All room geometry and product rates come from costs.json.

function defaultExtras() {
  return [
    {
      id: 'paint',
      on: false,
      label: 'Maling og grunning (vegger + tak)',
      desc: 'Beløpene gjelder grunning og to strøk i alle tørre rom. Materiell og arbeid beregnes etter valgt vegg- og takareal uten spiletak.',
      materials: 10000,
      labourMin: 22000,
      labourMax: 38000,
      supportsDiy: true,
    },
    {
      id: 'trim',
      on: false,
      label: 'Listverk, gerikter og karmer',
      desc: 'Fotlister, gerikter og overgangslister med montering. Juster fastbeløpet for valgte rom.',
      materials: 9500,
      labourMin: 12000,
      labourMax: 22000,
    },
    {
      id: 'floorPrep',
      on: false,
      label: 'Riving av gammelt gulv og avretting',
      desc: 'Fjerning av laminat, bortkjøring og avretting før klikkvinyl. Juster fastbeløpet for valgte rom.',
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

function readBudgetScenario(data, saved) {
  const def = defaultScenario(data);

  if (!saved || typeof saved !== 'object') return def;
  const rooms = { ...def.rooms };
  if (saved.rooms && typeof saved.rooms === 'object') {
    for (const k of Object.keys(rooms)) if (typeof saved.rooms[k] === 'boolean') rooms[k] = saved.rooms[k];
  }
  const extras = def.extras.map(d => {
    const s = Array.isArray(saved.extras) ? saved.extras.find(x => x?.id === d.id) : null;
    if (!s) return d;
    return {
      ...d,
      on: Boolean(s.on),
      materials: Number.isFinite(Number(s.materials)) && Number(s.materials) >= 0 ? Number(s.materials) : d.materials,
      labourMin: Number.isFinite(Number(s.labourMin)) && Number(s.labourMin) >= 0 ? Number(s.labourMin) : d.labourMin,
      labourMax: Number.isFinite(Number(s.labourMax)) && Number(s.labourMax) >= 0 ? Number(s.labourMax) : d.labourMax,
    };
  });
  const scenario = {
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
  return scenario;
}

const surfaceExtras = ['paint', 'trim', 'floorPrep'];
const technicalExtras = ['electrical', 'kitchenPipes'];

function computeScenario(data, sc, cal) {
  const a = data.assumptions;
  const deltaH = cal.ceilH - a.ceilingHeight;
  const activeRooms = data.rooms.filter(r => sc.rooms[r.id] !== false);
  const activeFloorArea = activeRooms.reduce((s, r) => s + r.floorArea, 0);
  const floorRequiredArea = activeFloorArea * (1 + a.floorWaste);
  const packSize = a.floorPackSize;
  const packs = area => area > 0 ? Math.ceil((area * (1 + a.floorWaste) - 1e-9) / packSize) : 0;
  const floorPackCount = packs(activeFloorArea);
  const floorPurchasedArea = floorPackCount * packSize;

  let diySavingsMin = 0;
  let diySavingsMax = 0;

  const computedRooms = data.rooms.map(r => {
    const included = sc.rooms[r.id] !== false;
    const wallArea = Math.max(0, r.wallArea + r.wallPerimeter * deltaH);
    const floorArea = r.floorArea;
    // Disabled rows show the price of buying for that room on its own.
    const purchasedArea = included ? floorPurchasedArea * (floorArea / activeFloorArea) : packs(floorArea) * packSize;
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
      materials: floorMat,
      labourMin: floorLabMin,
      labourMax: floorLabMax,
      min: floorMat + floorLabMin,
      max: floorMat + floorLabMax,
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
  const panelsReplaceFilling = entryIncluded && sc.includeCeilingPanels;
  if (panelsReplaceFilling && sc.diy.ceiling) {
    // The contractor would already have skipped the panelling area.
    diySavingsMin -= cp.replacementCredit.min;
    diySavingsMax -= cp.replacementCredit.max;
  }
  const creditMin = (entryIncluded && !sc.diy.ceiling) ? cp.replacementCredit.min : 0;
  const creditMax = (entryIncluded && !sc.diy.ceiling) ? cp.replacementCredit.max : 0;
  const ceilingNet = sc.includeCeilingPanels
    ? { min: cp.total.min - creditMin, max: cp.total.max - creditMax, creditMin, creditMax, gross: cp.total }
    : { min: 0, max: 0, creditMin: 0, creditMax: 0, gross: cp.total };

  // Paint inputs are for the full baseline. Scale only the effective cost,
  // never the user inputs themselves, when switching rooms or ceiling height.
  const baselinePaint = data.rooms.reduce((sum, room) => sum + room.wallArea + room.floorArea, 0);
  const paintArea = surfaces.activeWallArea + activeFloorArea - (panelsReplaceFilling ? cp.replacementCredit.area : 0);
  const extrasComputed = sc.extras.map(ex => {
    const paintDiy = ex.id === 'paint' && sc.diy.paint;
    const noRooms = surfaceExtras.includes(ex.id) && !activeRooms.length;
    const factor = noRooms ? 0 : ex.id === 'paint' ? paintArea / baselinePaint : 1;
    const materials = ex.materials * factor;
    const lMin = paintDiy ? 0 : ex.labourMin * factor;
    const lMax = paintDiy ? 0 : ex.labourMax * factor;
    if (ex.on && paintDiy) {
      diySavingsMin += ex.labourMin * factor;
      diySavingsMax += ex.labourMax * factor;
    }
    return { ...ex, paintDiy, noRooms, effLabourMin: lMin, effLabourMax: lMax, min: materials + lMin, max: materials + lMax };
  });
  const extrasTotal = {
    min: extrasComputed.filter(x => x.on).reduce((s, x) => s + x.min, 0),
    max: extrasComputed.filter(x => x.on).reduce((s, x) => s + x.max, 0),
  };

  // Subtotal before reserve
  const subtotalMin = surfaces.total.min + kitchenCost.min + bathCost.min + ceilingNet.min + extrasTotal.min;
  const subtotalMax = surfaces.total.max + kitchenCost.max + bathCost.max + ceilingNet.max + extrasTotal.max;
  const reserveRate = a.reserve;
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
    paintArea,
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
