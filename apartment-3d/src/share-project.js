// One immutable snapshot per link. Only the static app URL goes to the server.
// Keep reading the old #design=z... (raw DEFLATE) and #design=p... links.
const shareSite = 'https://mor-smes-veg.vercel.app/';
const shareLimit = 2 * 1024 * 1024;
const shareLinkLimit = 100000;
const shareFormat = 'msv11c-project';

async function shareBase(href) {
  const url = new URL(href);
  if (!/^https?:$/.test(url.protocol)) return shareSite;
  if (!/^(?:localhost|.*\.localhost|127\..*|0\.0\.0\.0|\[::1\])$/i.test(url.hostname)) return url.origin + url.pathname;
  // Only the generated local build can opt into a temporary Wi-Fi address.
  try {
    const {address} = await (await fetch('./src/share-site.json',{cache:'no-store'})).json();
    if (/^http:\/\/(?:192\.168\.\d+|10\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[01])\.\d+)\.\d+:8778\/[\w-]{22}\/$/.test(address)
        && new URL(address).href === address) return address;
  } catch { /* No local share server. */ }
  return shareSite;
}

function shareCheck(valid, message = 'Lenken er ugyldig eller ufullstendig. Kopier hele lenken på nytt.') {
  if (!valid) throw new Error(message);
}

async function projectToken(project) {
  let bytes = new TextEncoder().encode(JSON.stringify(project));
  shareCheck(bytes.length <= shareLimit, 'Velg færre forslag. Prosjektet er for stort.');
  let mode = 'p.';
  if (typeof CompressionStream === 'function') {
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'));
    bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    mode = 'd.';
  }
  let binary = '';
  for (let i=0; i<bytes.length; i+=16384) binary += String.fromCharCode(...bytes.subarray(i,i+16384));
  return mode + btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}

async function decodeProject(token) {
  shareCheck(token.length < shareLinkLimit && /^[dpz]\.[a-zA-Z0-9_-]+$/.test(token));
  let raw = Uint8Array.from(atob(token.slice(2).replace(/-/g,'+').replace(/_/g,'/')), c=>c.charCodeAt(0));
  if (token[0] !== 'p') {
    shareCheck(typeof DecompressionStream === 'function', 'Åpne lenken i en oppdatert nettleser eller bruk prosjektfilen.');
    const unzip = new DecompressionStream(token[0]==='d'?'deflate':'deflate-raw');
    const reader = new Blob([raw]).stream().pipeThrough(unzip).getReader();
    const chunks = [];
    let size = 0;
    while (true) {
      const {value,done} = await reader.read();
      if (done) break;
      if ((size += value.length) > shareLimit) { await reader.cancel(); throw new Error('Prosjektet er for stort.'); }
      chunks.push(value);
    }
    raw = new Uint8Array(await new Blob(chunks).arrayBuffer());
  }
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
}

// Shared values feed both WebGL and the inspector. Reject unsupported shapes
// before touching the active design or writing any received data.
function checkedDesign(input) {
  const num = (n,max=200) => Number.isFinite(n) && Math.abs(n)<=max;
  const point = a => Array.isArray(a) && a.length===2 && a.every(n=>num(n));
  const list = (rows,max) => Array.isArray(rows) && rows.length <= max &&
    rows.every(r=>r && typeof r.id==='string' && /^[\w-]{1,90}$/.test(r.id)) &&
    new Set(rows.map(r=>r.id)).size===rows.length;
  const safe = (v,depth=0) => {
    if (depth>10) return false;
    if (typeof v==='string') return v.length<=512 && !/[<>"\\\x00-\x1f]/.test(v);
    if (typeof v==='number') return num(v,1e6);
    if (!v || typeof v!=='object') return true;
    return Object.entries(v).every(([k,x])=>/^[\w-]+$/.test(k) &&
      !['__proto__','constructor','prototype'].includes(k) && safe(x,depth+1));
  };
  shareCheck(input && list(input.walls,256) && list(input.rooms,150) && list(input.items,3000));
  // Room names are free text, rendered with esc() or textContent.
  for (const r of input.rooms) {
    const {name,...props} = r;
    shareCheck(typeof name==='string' && name.length<=256 && point(r.anchor) && safe(props));
  }
  shareCheck(safe({...input,rooms:[]}));
  for (const w of input.walls) {
    shareCheck(point(w.a) && point(w.b) && num(w.t,5) && w.t>0 && list(w.openings,80));
    for (const o of w.openings) shareCheck(['window','door','opening','front','balcony'].includes(o.type) &&
      num(o.pos) && num(o.w,50) && o.w>0 && num(o.h,20) && o.h>0 && num(o.sill??0,20) &&
      Number.isInteger(o.panes??1) && (o.panes??1)>0 && (o.panes??1)<=16);
  }
  for (const it of input.items) {
    shareCheck(Object.hasOwn(CAT,it.type) && num(it.x) && num(it.z) && num(it.rot,1e5) &&
      [it.w,it.h,it.d].every(n=>num(n,50) && n>0), 'Et møbel mangler eller har ugyldige mål. Oppdater planleggeren og prøv igjen.');
    for (const p of CAT[it.type].params || []) {
      if (p.type==='int' && it[p.k]!=null) shareCheck(Number.isInteger(it[p.k]) && num(it[p.k],100));
    }
  }
  const design = normalize(input);
  shareCheck(design && num(design.settings.ceilH,10) && design.settings.ceilH>0,
    'Forslaget krever en nyere versjon av planleggeren.');
  return design;
}

function checkedProject(input,legacy=false) {
  if (legacy) input = {app:shareFormat, v:1, plans:[{name:input.name || 'Delt forslag', state:input.state || input}], data:{}};
  shareCheck(input?.app===shareFormat && input.v===1 && Array.isArray(input.plans) &&
    input.plans.length>0 && input.plans.length<=100);
  const plans = input.plans.map(p=>{
    shareCheck(typeof p?.name==='string' && p.name.trim() && p.name.length<=256);
    return {name:p.name, state:checkedDesign(p.state)};
  });
  const data = validateShareData(input.data);
  return {app:shareFormat, v:1, plans, data};
}

function makeProject(designs, full, quotes) {
  const plans = designs.map(d=>{
    const json = d.id===store.active ? JSON.stringify(state) : LS.get(PFX+'d.'+d.id);
    shareCheck(json, 'Kunne ikke lese «'+d.name+'». Velg et annet forslag.');
    return {name:d.name,state:JSON.parse(json)};
  });
  const data = full ? collectShareData(localStorage,projectPrefix(activeDesign()),quotes) : {};
  return checkedProject({app:shareFormat,v:1,plans,data});
}

// Stage new records, publish their index last. Roll back if the browser
// runs out of storage or the received design cannot be rendered.
function installProject(project) {
  if (!saveNow()) throw new Error('Lagre eller eksporter det åpne forslaget først.');
  const previous = {designs:store.designs,active:store.active,state,history,future,lastSnap};
  const index = LS.get(PFX+'index');
  const used = new Set(store.designs.map(d=>d.name));
  const id = 'p'+Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(16).padStart(8,'0')).join('');
  const scope = projectPrefix({project:id});
  shareCheck(scope!==PFX && !store.designs.some(d=>d.project===id));
  const now = Date.now();
  const rows = project.plans.map(({name},n)=>{
    let label=name;
    for(let i=2;used.has(label);i++) {
      const suffix=' ('+i+')';
      label=name.slice(0,256-suffix.length)+suffix;
    }
    used.add(label);
    return {id:id+'_'+n,project:id,name:label,updatedAt:now-n};
  });
  const written=[];
  function insert(key,value) {
    shareCheck(LS.get(key)===null && LS.set(key,JSON.stringify(value)), 'Ikke nok plass i nettleseren til å lagre kopien.');
    written.push(key);
  }
  try {
    for (const [key,value] of Object.entries(project.data)) insert(scope+key,value);
    rows.forEach((d,i)=>insert(PFX+'d.'+d.id,project.plans[i].state));
    store.designs=[...previous.designs,...rows];
    store.active=rows[0].id;
    shareCheck(writeIndex(),'Kunne ikke lagre kopien i denne nettleseren.');
    shareCheck(switchDesign(rows[0].id,true));
  } catch (err) {
    const changed = state!==previous.state;
    clearTimeout(store.saveT); store.saveT=0;
    store.active=previous.active; store.designs=previous.designs;
    for (const key of written) LS.del(key);
    LS.set(PFX+'index',index); LS.set(PFX+'active',previous.active);
    if (changed) {
      state=previous.state; history=previous.history; future=previous.future; lastSnap=previous.lastSnap;
      syncDesignLabel(); afterReplace();
    }
    throw err;
  }
  return rows;
}

function shareError(error) {
  return error?.constructor===Error ? error.message : 'Kunne ikke lese prosjektet. Sjekk at hele lenken eller filen er med.';
}
function shareModal(title,body,wire) {
  editorCloseMenus();
  closeWelcome(false);
  openModal(title,'','<div class="sharing">'+body+'</div>',wire);
}
function shareSummary(project) {
  const {plans,data}=project, n=plans.reduce((total,p)=>total+p.state.items.length,0);
  const parts = [plans.length+' forslag',n+' objekter'];
  if (data.budgetState) parts.push('Budsjett');
  if (data.calibration) parts.push('Takhøyde');
  if (Object.keys(data).some(k=>k==='walk.v1' || k.startsWith('palermo.'))) parts.push('Gulvguide');
  if (data['guide.checks.v1']) parts.push('Byggeguide');
  if (data.quotes) parts.push('Tilbud og kontakter');
  return parts.join(' · ');
}
function showIncoming(project) {
  const names = project.plans.map(({name})=>'<li>'+esc(name)+'</li>').join('');
  shareModal('Åpne delt prosjekt',`
    <ul class="share-names">${names}</ul>
    <p>${esc(shareSummary(project))}</p>
    <p class="share-muted">Du får en egen kopi. Forslag, mål og budsjett på denne PC-en beholdes.</p>
    <p class="share-alert" role="alert" hidden></p>
    <div class="share-actions"><button class="btn" id="shareCancel">Avbryt</button>
      <button class="btn primary" id="shareAccept">Åpne som kopi</button></div>`,box=>{
    $('#shareCancel',box).onclick=closeModal;
    $('#shareAccept',box).onclick=()=>{
      try {
        const rows=installProject(project);
        closeModal();
        editorFrameOverview();
        toast('Lagret «'+rows[0].name+'»'+(rows.length>1?' og '+(rows.length-1)+' andre forslag':''));
      } catch (error) {
        const msg=$('.share-alert',box);
        msg.hidden=false; msg.textContent=shareError(error);
      }
    };
  });
}

async function readProjectLink(text) {
  const found=text.trim().match(/^(?:(?:https?:\/\/|file:\/\/)[^#\s]*)?#(prosjekt|design)=([a-zA-Z0-9_.-]+)$/);
  shareCheck(found);
  return checkedProject(await decodeProject(found[2]),found[1]==='design');
}

let shareNavigation=0;
async function tryLoadSharedHash() {
  const hash=location.hash, sequence=++shareNavigation;
  if (!/^#(prosjekt|design)=/.test(hash)) return;
  // Remove private data and prevent re-import on reload, also on cancel.
  window.history.replaceState(window.history.state,'',location.pathname+location.search);
  try {
    const project=await readProjectLink(hash);
    if (sequence===shareNavigation) showIncoming(project);
  } catch (error) {
    if (sequence!==shareNavigation) return;
    shareModal('Kan ikke åpne prosjektet',`<p role="alert">${esc(shareError(error))}</p>
      <button class="btn" id="shareRetry">Lim inn en annen lenke</button>`,box=>{
      $('#shareRetry',box).onclick=()=>openSharing(true);
    });
  }
}

// Prepare the URL before the click, so Safari's clipboard operation still
// belongs to the user's gesture. A selectable address also works over HTTP.
async function copyShareLink(field) {
  if (!field) return openSharing();
  try {
    await navigator.clipboard.writeText(field.value);
    return true;
  } catch {
    field.focus(); field.select();
    try { return document.execCommand('copy'); } catch { return false; }
  }
}

function openSharing(paste=false) {
  ++shareNavigation;
  const current=activeDesign(), prefix=projectPrefix(current);
  const others=store.designs.filter(d=>d!==current && projectPrefix(d)===prefix);
  const hasQuotes=!!LS.get(prefix+'quotes');
  const multiple=others.length?`
    <label class="share-choice"><input id="shareAll" type="checkbox">
      <span>Alle ${others.length+1} forslag<small>Ta med de andre forslagene i samme prosjekt.</small></span></label>`:'';
  const quotes=hasQuotes?`
    <label class="share-choice"><input id="shareQuotes" type="checkbox">
      <span>Tilbud og kontaktopplysninger<small>Firmanavn, kontaktpersoner og beløp</small></span></label>`:'';
  shareModal('Del prosjekt',`
    <div class="share-card"><strong>${esc(current.name)}</strong>
      <span>${state.rooms.length} rom · ${state.items.length} objekter</span></div>
    <div class="share-options">${multiple}
      <label class="share-choice"><input id="shareFull" type="checkbox" checked>
        <span>Mål, guider og budsjett<small>Ta med lagrede målinger, fremdrift og budsjettvalg.</small></span></label>
      ${quotes}
    </div>
    <div class="share-output">
      <span id="shareWifi" class="share-muted" hidden>Begge PC-ene må være på samme Wi-Fi. Hold denne maskinen våken mens du deler.</span>
      <label for="shareUrl" class="share-muted">Alle med lenken kan åpne denne kopien. Nye endringer krever ny lenke.</label>
      <div class="share-row"><input id="shareUrl" readonly spellcheck="false" aria-label="Delingslenke" placeholder="Lager lenke…">
        <button class="btn primary" id="shareCopy" disabled>Kopier lenke</button></div>
      <span id="shareResult" role="status" aria-live="polite"></span>
    </div>
    <div class="share-bottom"><button class="share-text" id="shareFile" disabled>Last ned prosjektfil</button>
      <button class="share-text" id="sharePaste" aria-expanded="false" aria-controls="shareRead">Åpne lenke eller fil</button></div>
    <div id="shareRead" hidden>
      <div class="share-row"><input id="shareInput" type="text" autocomplete="off" spellcheck="false" aria-label="Lim inn delingslenke" placeholder="Lim inn delingslenke">
        <button class="btn" id="shareOpen">Åpne</button></div>
      <button class="share-text" id="sharePick">Velg prosjektfil</button>
      <input id="shareImport" type="file" accept=".json,application/json" hidden>
      <p class="share-alert" hidden role="alert"></p>
    </div>`,box=>{
    const field=$('#shareUrl',box), full=$('#shareFull',box), all=$('#shareAll',box), offers=$('#shareQuotes',box);
    const copy=$('#shareCopy',box), file=$('#shareFile',box), result=$('#shareResult',box);
    const button=$('#sharePaste',box), read=$('#shareRead',box), input=$('#shareInput',box), pick=$('#shareImport',box);
    const destination=shareBase(location.href);
    let version=0, payload;
    const message=(msg,warn=false)=>{
      result.textContent=msg; result.classList.toggle('share-alert',warn);
    };
    async function refresh() {
      const request=++version;
      copy.disabled=file.disabled=true; field.value=''; field.placeholder='Lager lenke…'; message('');
      copy.textContent='Kopier lenke';
      if (offers) {
        offers.disabled=!full.checked;
        if (!full.checked) offers.checked=false;
      }
      try {
        payload=makeProject([current,...(all?.checked?others:[])],full.checked,offers?.checked===true);
        const [base,token]=await Promise.all([destination,projectToken(payload)]);
        if (request!==version || !box.isConnected) return;
        file.disabled=false;
        $('#shareWifi',box).hidden=!base.startsWith('http://');
        const url=base+'#prosjekt='+token;
        shareCheck(url.length<=shareLinkLimit,'Lenken er for lang. Last ned prosjektfilen eller velg færre forslag.');
        field.value=url; copy.disabled=false;
        if (url.length>16000) message('Hvis meldingsappen kutter lenken, send prosjektfilen i stedet.');
      } catch (error) {
        if (request!==version) return;
        field.placeholder='Ingen lenke'; message(shareError(error),true);
      }
    }
    $('.share-options',box).onchange=refresh;
    field.onclick=()=>field.select();
    copy.onclick=async()=>{
      const currentVersion=version;
      const copied=await copyShareLink(field);
      if (version!==currentVersion || !box.isConnected) return;
      copy.textContent=copied?'Kopiert ✓':'Kopier lenke';
      if (!copied) message('Marker hele lenken og kopier den manuelt.',true);
    };
    file.onclick=()=>offerFile('mor-smes-veg-prosjekt.json',JSON.stringify(payload));
    button.onclick=()=>{
      read.hidden=!read.hidden; button.setAttribute('aria-expanded',String(!read.hidden));
      if (!read.hidden) input.focus();
    };
    const review=async source=>{
      const error=$('.share-alert[role=alert]',read);
      error.hidden=true;
      try {
        const project=await source();
        if (box.isConnected) showIncoming(project);
      } catch(e) { error.textContent=shareError(e); error.hidden=false; }
    };
    $('#shareOpen',box).onclick=()=>review(()=>readProjectLink(input.value));
    $('#sharePick',box).onclick=()=>pick.click();
    pick.onchange=()=>{
      const f=pick.files[0]; pick.value='';
      if (f) review(async()=>{
        shareCheck(f.size<=shareLimit,'Prosjektfilen er for stor.');
        return checkedProject(JSON.parse(await f.text()));
      });
    };
    refresh();
    if (paste===true) button.click();
  });
}
