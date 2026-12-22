// Only project data crosses the link. Key names are relative to the selected
// project, never absolute localStorage paths supplied by another browser.
const shareDataLabels = new Map([
  ['budgetState', 'budsjettet'], ['calibration', 'takhøyden'], ['quotes', 'tilbudene'],
  ['walk.v1', 'målerunden'], ['palermo.kjokken.v1', 'gulvmålene'],
  ['palermo.kjokken.v1.resume', 'siste planke'], ['palermo.60002246.v1', 'gulvsjekklisten'],
  ['guide.checks.v1', 'byggesjekklisten']
]);
const shareTrialPrefix = 'palermo.prove.v2.';
const shareResumeURL = /^#(kjokken-10|spisestue|stue|gang|soverom[12])-[1-9]\d{0,4}(?:-kapp|-naer)?(?:-test)?$/;

function collectShareData(storage, prefix, includeQuotes = false) {
  const data = {};
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key?.startsWith(prefix)) continue;
    const name = key.slice(prefix.length);
    if (name === 'quotes' && includeQuotes !== true) continue;
    if (!shareDataLabels.has(name) && !name.startsWith(shareTrialPrefix)) continue;
    const raw = storage.getItem(key);
    // Older guides saved a bare hash with no geometry, no longer used by the guide.
    if (name === 'palermo.kjokken.v1.resume' && shareResumeURL.test(raw)) continue;
    try { data[name] = JSON.parse(raw); }
    catch { throw new Error('Kunne ikke lese ' + (shareDataLabels.get(name) || 'prøveleggingen') + '.'); }
  }
  return validateShareData(data);
}

function validateShareData(data) {
  const result = {};
  const dry = Object.keys(survey.rooms).filter(id => id !== 'r_bath');
  const fields = 'wide wall archLeft farWidth diningWidth diningLength farLength diag1 diag2 opening reveal jamb length width back axis w0 d0 x0 w1 d1 x1 w2 d2 livingWidth livingLength gangWidth gangLength hallWidth hallLength bed1Width bed1Length bed2Width bed2Length'.split(' ');
  const bool = x => typeof x === 'boolean';
  const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const number = (x, min, max) => Number.isFinite(x) && x >= min && x <= max;
  const price = x => number(x, 0, Number.MAX_SAFE_INTEGER);
  let label = 'prosjektet';
  function check(ok) {
    if (!ok) throw new Error('Ugyldige data i ' + label + '.');
  }
  // Select specific fields even on export. Imported budget files and older
  // guides may contain arbitrary metadata or private notes alongside them.
  function pick(obj, keys, valid) {
    check(record(obj));
    const out = {};
    for (const k of keys) if (Object.prototype.hasOwnProperty.call(obj, k)) {
      check(valid(obj[k]));
      out[k] = obj[k];
    }
    return out;
  }
  function rows(items, ids, clean) {
    check(Array.isArray(items) && items.length <= ids.length);
    const remaining = new Set(ids);
    return items.map(row => {
      check(record(row) && remaining.delete(row.id));
      return {id:row.id, ...clean(row)};
    });
  }
  function budget(value) {
    const model = {rooms:dry.map(id => ({id}))}, defaults = defaultScenario(model);
    const saved = pick(value, ['includeReserve','includeKitchen','includeCeilingPanels'], bool);
    if (value.rooms !== undefined) saved.rooms = pick(value.rooms, dry, bool);
    if (value.diy !== undefined) saved.diy = pick(value.diy, Object.keys(defaults.diy), bool);
    if (value.bathMode !== undefined) {
      check(['none','tileOnTile','fullRehab'].includes(value.bathMode));
      saved.bathMode = value.bathMode;
    }
    for (const key of ['bathDocExtra','bathFullRehab']) {
      if (value[key] !== undefined) saved[key] = pick(value[key], ['min','max'], price);
    }
    if (value.extras !== undefined) saved.extras = rows(value.extras, defaults.extras.map(x => x.id), x => ({
      ...pick(x, ['on'], bool), ...pick(x, ['materials','labourMin','labourMax'], price)
    }));
    const sc = readBudgetScenario(model, saved);
    sc.extras = sc.extras.map(({id,on,materials,labourMin,labourMax}) => ({id,on,materials,labourMin,labourMax}));
    return sc;
  }
  // The trial key itself contains measurements. Accept only the serialized
  // floorKey shapes, including the previous versions without the entry passage.
  function geometry(text) {
    check(typeof text === 'string' && text.length <= 768);
    let parts;
    try { parts = JSON.parse(text); } catch { check(false); }
    check(Array.isArray(parts) && JSON.stringify(parts) === text);
    const room = typeof parts[0] === 'string' ? parts.shift() : null;
    const [shift, border, ...dims] = parts;
    check(number(shift,-76,76) && bool(border));
    const mm = x => number(x,0,50000);
    if (room === null) {
      check(dims.length === 14 || dims.length === 16);
      // Main fields have nine dimensions after the appliance recesses.
      const [bays] = dims.splice(dims.length-10,1);
      check(Array.isArray(bays) && bays.length === 3 && bays.every(b =>
        record(b) && Object.keys(b).length === 3 && mm(b.x) && mm(b.w) && mm(b.d)));
    } else if (room === 'gang') check(dims.length === 4 || dims.length === 5);
    else check((room === 'soverom1' || room === 'soverom2') && dims.length === 2);
    check(dims.every(mm));
    return room || 'main';
  }
  check(record(data) && Object.keys(data).length <= 256);
  for (const [key,v] of Object.entries(data)) {
    label = shareDataLabels.get(key) || 'prøveleggingen';
    switch (key) {
      case 'budgetState':
        result[key] = budget(v);
        break;
      case 'calibration':
        check(number(v?.ceilH, 2, 3.4));
        result[key] = {ceilH:v.ceilH};
        break;
      case 'quotes':
        result[key] = rows(v, ['surfaces','bathroom','kitchen','ceilingPanels','technical'], q => ({
          ...pick(q,['amount'], x => x === '' || price(x)),
          ...pick(q,['vendor'], x => typeof x === 'string' && x.length <= 512 && !/[\u0000-\u001f]/.test(x)),
          ...pick(q,['status'], x => ['none','requested','received','selected'].includes(x))
        }));
        break;
      case 'walk.v1': {
        check(v?.format === 'msv-palermo-v1');
        const measurements = rows(v.measurements, fields, ({id,mm,source}) => {
          check(Number.isInteger(mm) && number(mm, ['jamb','archLeft'].includes(id) ? 0 : 1, 50000));
          check(['manual','measure','photo','roomplan','lidar'].includes(source));
          return {mm,source};
        });
        result[key] = {format:v.format, measurements, ...pick(v,['step'], x => fields.includes(x))};
        break;
      }
      case 'palermo.kjokken.v1': {
        const decimal = (x,min,max) => {
          if (typeof x !== 'string' || x.length > 32) return false;
          const raw = x.replace(/\s/g,'').replace(',','.');
          return !raw || (/^[+-]?\d+(?:\.\d{1,2})?$/.test(raw) && number(Number(raw),min,max));
        };
        result[key] = {
          ...pick(v, fields, x => decimal(x,0,50000)),
          ...pick(v, ['shift','shift_gang','shift_soverom1','shift_soverom2'], x => decimal(x,-76,76)),
          ...pick(v, ['border'], bool)
        };
        break;
      }
      case 'palermo.kjokken.v1.resume': {
        const match = typeof v?.url === 'string' && v.url.match(shareResumeURL);
        check(match && geometry(v.geometry) === (['gang','soverom1','soverom2'].includes(match[1]) ? match[1] : 'main'));
        result[key] = {url:v.url, geometry:v.geometry};
        break;
      }
      case 'palermo.60002246.v1': {
        const checks = 'product mock joint measures border-length waste-check measure-tools cut-tools protection climate strip flat dry heat axis fields profiles sort v four center saw rows last jamb gaps trim clean'.split(' ');
        result[key] = {
          ...pick(v, checks.concat(dry.map(id=>'done-'+id)), bool),
          ...pick(v, ['waste'], x => ['0 %','10 %','15 %','20 %','25 %'].includes(x)),
          ...pick(v, ['run', ...dry.map(id=>'area-'+id)], x => typeof x === 'string' && x.length <= 32 &&
            (!x.trim() || (/^\d+(?:[.,]\d{1,4})?$/.test(x.trim()) && Number(x.replace(',','.')) <= 999)))
        };
        break;
      }
      case 'guide.checks.v1':
        result[key] = pick(v, ['r1','r2','r3','r4','r5','r6','r7'], bool);
        break;
      default: {
        if (!key.startsWith(shareTrialPrefix)) throw new Error('Ukjent datatype i det delte prosjektet.');
        const room = geometry(key.slice(shareTrialPrefix.length));
        const prefix = {main:'',gang:'G-',soverom1:'S1-',soverom2:'S2-'}[room];
        check(Array.isArray(v) && v.length <= 5000 && v.every(id =>
          typeof id === 'string' && id.startsWith(prefix) && /^[ABF][1-9]\d{0,4}$/.test(id.slice(prefix.length))));
        result[key] = [...new Set(v)];
      }
    }
  }
  return result;
}
