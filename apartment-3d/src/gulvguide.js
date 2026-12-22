// The guide uses the six base areas embedded by build.js, independent of the editor.
const $ = id => document.getElementById(id);
const chapters = Array.from(document.querySelectorAll('main section'));
const floorPrefix = selectedProjectPrefix();
const key = floorPrefix + 'palermo.60002246.v1';
const fmt = (value, decimals = 2) => value.toLocaleString('nb-NO', {
  minimumFractionDigits: decimals, maximumFractionDigits: decimals
});
const notes = {
  r_living: 'Sjekk siktlinje, radiatorrør og passasjen til gangen.',
  r_dining: 'Kontroller åpningene til stue og kjøkken, og at balkongdøren går fri.',
  r_kitchen: 'Sjekk spalten ved sokkelen. Oppvaskmaskinen skal kunne trekkes ut.',
  r_bed1: 'Se bak skapfronten. Ingen skapbein skal klemme gulvet.',
  r_bed2: 'Kontroller hjørner, dørslag og avslutningen i døråpningen.',
  r_entry: 'Kontroller L-hjørnet, garderoben, ytterdøren og tørr side av badeterskelen.'
};

function element(tag, parent, value = '') {
  const child = document.createElement(tag);
  child.textContent = value;
  parent.append(child);
  return child;
}
// Keep gross purchasing areas separate from the current appliance-free trial.
const fields = rooms.map(({id, name, floorArea}) => {
  const tr = element('tr', $('amounts').tBodies[0]);
  element('th', tr, name).scope = 'row';
  element('td', tr, fmt(floorArea));
  const input = element('input', element('td', tr));
  input.id = 'area-' + id;
  input.inputMode = 'decimal';
  input.placeholder = '–';
  input.setAttribute('aria-label', name + ', eget areal i m²');
  const label = element('label', $('room-checks'));
  label.className = 'task';
  const check = element('input', label);
  check.type = 'checkbox';
  check.id = 'done-' + id;
  const text = element('span', label);
  element('b', text, name);
  text.append(notes[id]);
  return input;
});
$('base').textContent = fmt(rooms.reduce((sum, room) => sum + room.floorArea, 0));

const controls = [...document.querySelectorAll('main section input, main section select')];
function storageUnavailable() {
  $('status').textContent = 'Nettleseren kan ikke lagre lokalt. Skriv ut før du lukker siden.';
}
try {
  const data = JSON.parse(localStorage.getItem(key) || '{}');
  for (const input of controls) {
    const value = data?.[input.id];
    if (input.type === 'checkbox') input.checked = value === true;
    else if (typeof value === 'string' && (input.tagName !== 'SELECT' ||
        [...input.options].some(option => option.value === value))) input.value = value;
  }
} catch { storageUnavailable(); }

function estimateBorder(area) {
  const field = $('run');
  const raw = field.value.trim().replace(',', '.');
  const metres = Number(raw);
  const size = metres * survey.plank.width/1000;
  const ok = !raw || (/^\d+(?:\.\d{1,4})?$/.test(raw) && metres <= 999 && size <= area);
  field.setAttribute('aria-invalid', String(!ok));
  const output = $('border');
  if (!raw) output.textContent = 'Skriv inn samlet lengde for å beregne areal til frise og fiskebein.';
  else if (!ok) output.textContent = 'Sjekk lengden. Oppgi 0–999 m, og hold frisen innenfor gulvarealet.';
  else output.textContent = fmt(size) + ' m² frise og ' + fmt(area - size) + ' m² fiskebein før svinn.';
  return ok;
}

function estimate() {
  let area = 0, valid = true;
  fields.forEach((input, i) => {
    const value = input.value.trim().replace(',', '.');
    const ok = !value || (/^\d+(?:\.\d{1,4})?$/.test(value) && Number(value) <= 999);
    input.setAttribute('aria-invalid', String(!ok));
    if (ok) area += value ? Number(value) : rooms[i].floorArea;
    else valid = false;
  });
  $('net').textContent = valid ? fmt(area) : '–';
  if (!valid || !area) {
    $('border').textContent = 'Sjekk gulvarealet først.';
    $('order').textContent = valid ? 'Oppgi areal for minst ett rom.' : 'Skriv et areal fra 0 til 999 m² med opptil fire desimaler.';
    return false;
  }
  const packArea = +(30 * survey.plank.length * survey.plank.width / 1e6).toFixed(5);
  const target = area * (1 + parseInt($('waste').value, 10) / 100);
  const packs = Math.ceil(target / packArea - 1e-10);
  $('order').textContent = `${fmt(target)} m² med svinn`;
  element('strong', $('order'), `${packs} ${packs === 1 ? 'eske' : 'esker'} · ${fmt(packs * packArea)} m²`);
  element('span', $('order'), `${packs * 15} A + ${packs * 15} B · ${fmt(packArea,5)} m² per eske`);
  return estimateBorder(area);
}

const links = chapters.map((section, i) => {
  section.querySelector('h1').dataset.index = String(i + 1).padStart(2, '0');
  const link = element('a', $('steps'));
  link.href = '#' + section.id;
  element('span', link, String(i + 1).padStart(2, '0'));
  link.append(section.dataset.name);
  link.addEventListener('click', () => {
    if (location.hash === link.hash) showStep(true);
  });
  return link;
});
function update() {
  const valid = estimate();
  let count = 0;
  chapters.forEach((section, i) => {
    const done = !section.querySelector('input[type=checkbox]:not(:checked)') && (section.id !== 'mengder' || valid);
    links[i].classList.toggle('done', done);
    links[i].firstChild.textContent = done ? '✓' : String(i + 1).padStart(2, '0');
    if (done) count++;
  });
  $('count').textContent = `${count} av ${chapters.length} steg`;
  document.querySelector('progress').value = count;
  const next = links.find(link => !link.classList.contains('done'));
  $('finish').replaceChildren();
  if (next) {
    $('finish').append('Neste uferdige steg er ');
    element('a', $('finish'), chapters[links.indexOf(next)].dataset.name).href = next.hash;
  } else $('finish').textContent = 'Alle sjekkpunkter er krysset av. Skriv ut sjekklisten sammen med dokumentasjonen for gulvet.';
}
for (const input of controls) input.addEventListener('input', () => {
  update();
  try {
    const data = Object.fromEntries(controls.map(el => [el.id, el.type === 'checkbox' ? el.checked : el.value]));
    localStorage.setItem(key, JSON.stringify(data));
    $('status').textContent = '';
  } catch { storageUnavailable(); }
});

function showStep(focus) {
  const measuring=location.hash==='#maal';
  if(measuring) history.replaceState(null,'','#spisestue-1-akse');
  const i = links.findIndex(link => link.hash === location.hash);
  chapters.forEach((section, index) => {
    section.hidden = index !== i;
    if (i === index) links[index].setAttribute('aria-current', 'step');
    else links[index].removeAttribute('aria-current');
  });
  $('menu').setAttribute('aria-expanded', 'false');
  kitchenGuide.open(i < 0, focus);
  if(measuring) $('p-maal').click();
  if (i < 0) return;
  $('menu').textContent = `${i+1} · ${chapters[i].dataset.name}`;
  $('previous').hidden = false;
  $('previous').removeAttribute('aria-disabled');
  $('previous').textContent = i === 0 ? '← Spisestue i 3D' : '← Forrige steg';
  $('previous').href = links[i-1]?.hash || $('d-link').hash;
  $('next').href = links[i+1]?.hash || links[0].hash;
  $('next').textContent = links[i+1] ? 'Neste steg →' : 'Til starten ↑';
  if (focus) {
    const title = chapters[i].querySelector('h1');
    title.tabIndex = -1;
    title.focus({preventScroll:true});
    window.scrollTo(0, 0);
  }
}
$('menu').onclick = () => $('menu').setAttribute('aria-expanded', String($('menu').getAttribute('aria-expanded') !== 'true'));
$('print').onclick = () => window.print();
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('request').textContent);
    $('copy').textContent = 'Kopiert ✓';
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('request'));
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    $('copy').textContent = 'Kopier den markerte teksten';
  }
};
addEventListener('hashchange', () => showStep(true));
// The printed plan shows baseline room sizes. Grouping by colour keeps
// the whole connected floor to a handful of SVG paths.
function drawConnectedPlan() {
  const {guide}=survey;
  const m={...guide,shift:guide.shifts.border.main,border:true};
  const paint=(group,pieces,colors,line)=>{
    const layers=colors.map(()=>[]);
    for (const {type,row,col,points} of pieces) {
      const shade=Math.abs(7*row+13*col+(type==='B'?1:0))%colors.length;
      layers[shade].push('M'+points.map(([x,z])=>Math.round(x)+' '+Math.round(z)).join('L')+'Z');
    }
    layers.forEach((contours,i)=>{
      const path=document.createElementNS(group.namespaceURI,'path');
      path.setAttribute('fill',colors[i]);
      path.setAttribute('stroke',line);
      path.setAttribute('stroke-width','8');
      path.setAttribute('d',contours.join(''));
      group.append(path);
    });
  };
  for(const room of ['connected','gang','soverom1','soverom2']) {
    const group=$('pg-'+room);
    const model=room==='connected' ? floorPattern.layout(m) : extraGeometry(m,room,roomShift(m,room)).layout;
    paint(group,model.boards(),['#a57a5d','#956949','#83573e','#966a50'],'#633e2a');
    paint(group,model.borders(),['#5d3524','#744530','#663c25'],'#f2cea0');
  }
}
drawConnectedPlan();
if(!location.hash && document.body.dataset.start==='maal') history.replaceState(null,'','#maal');
const kitchenGuide = initKitchenGuide();
showStep(false);
update();

// Draw full-length boards at the physical aspect ratio. The finish is illustrative.
// A pair repeats one diagonal plank length along x and one diagonal width down y.
function drawCorner() {
  const ctx = $('oak').getContext('2d');
  if (!ctx) return;
  const grain = new Image();
  const width = 62, length = width * survey.plank.length / survey.plank.width;
  function draw() {
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.fillStyle = '#c4b69e';
    ctx.fillRect(0, 0, 600, 540);
    ctx.fillStyle = '#281b14';
    ctx.fillRect(22,22,580,520);
    function board(x,y,angle,n) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(angle);
      ctx.fillStyle = ['#825331','#845739','#71472c','#925e3d'][n % 4];
      ctx.fillRect(0,0,length,width);
      if (grain.naturalWidth) {
        const sw = grain.naturalWidth * .72, sh = sw * width / length;
        ctx.globalAlpha = .68;
        ctx.drawImage(grain, (n * 157) % (grain.naturalWidth-sw), (n*79) % (grain.naturalHeight-sh), sw, sh, 0,0,length,width);
        ctx.globalAlpha = 1;
      }
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#341e10';
      ctx.strokeRect(0,0,length,width);
      ctx.strokeStyle = 'rgba(255,224,187,.34)';
      ctx.lineWidth = .6;
      ctx.strokeRect(1,1,length-2,width-2);
      ctx.restore();
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(89,89,511,451);
    ctx.clip();
    for (let j = -5; j < 8; j++) {
      for (let i = -1; i <= 1; i++) {
        ctx.save();
        ctx.translate(127 + i * Math.SQRT2 * length, 114 + j * Math.SQRT2 * width);
        ctx.rotate(Math.PI/4);
        const n = (j+5)*6 + (i+1)*2;
        board(0,0,0,n);
        board(length+width,width-length,Math.PI/2,n+1);
        ctx.restore();
      }
    }
    ctx.restore();
    // Show the proposed mitre used by the floor model. It is not a cut template.
    for (const vertical of [true,false]) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(27,27);
      ctx.lineTo(89,89);
      if (vertical) { ctx.lineTo(89,540); ctx.lineTo(27,540); }
      else { ctx.lineTo(600,89); ctx.lineTo(600,27); }
      ctx.closePath();
      ctx.clip();
      for (let i = 0; i < 2; i++) {
        if (vertical) board(89,27+i*length,Math.PI/2,i+4);
        else board(27+i*length,27,0,i+1);
      }
      ctx.restore();
    }
    ctx.strokeStyle='rgba(52,30,16,.85)';
    ctx.lineWidth=1.15;
    ctx.beginPath();
    ctx.moveTo(27,27);
    ctx.lineTo(89,89);
    ctx.stroke();
  }
  draw();
  grain.onload = draw;
  grain.src = './guides/images/eik-frise.jpg';
}
drawCorner();
