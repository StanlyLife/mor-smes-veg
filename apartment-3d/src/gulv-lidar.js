// The browser walk and local file picker share this allowlist and review step.
function parseLidarMeasurements(payload,validIds) {
  const ids=new Set(validIds), seen=new Set();
  ids.delete('shift');
  if(payload?.format!=='msv-palermo-v1' || !Array.isArray(payload.measurements)) {
    throw new Error('Velg en JSON-fil fra målerunden.');
  }
  if(!payload.measurements.length) throw new Error('Ingen rommål i filen. Lagre minst ett mål i målerunden først.');
  if(payload.measurements.length>ids.size) throw new Error('Filen inneholder for mange mål.');
  return payload.measurements.map(item=>{
    const {id,mm,source}=item||{};
    if(!ids.has(id)) throw new Error('Filen inneholder et ukjent målefelt.');
    if(seen.has(id)) throw new Error('Det finnes flere verdier for samme mål. Kontroller målefilen.');
    if(!['roomplan','lidar','manual','photo','measure'].includes(source)) throw new Error('Ukjent målemetode i filen.');
    if(!Number.isInteger(mm) || mm<0 || mm>50000 || (!mm && !['jamb','archLeft'].includes(id))) {
      throw new Error('Kontroller at alle mål er oppgitt i hele millimeter innenfor skissen.');
    }
    seen.add(id);
    return {id,mm,source};
  });
}

function installLidarImport(inputs,groups,measureFields,redraw) {
  const ids=Object.keys(inputs);
  const dialog=$('lidar-dialog'), file=$('lidar-file'), error=$('lidar-error');
  const status=$('lidar-status'), list=$('lidar-list'), apply=$('lidar-apply');
  const sources={roomplan:'RoomPlan',lidar:'LiDAR',manual:'Manuelt',photo:'Fotoanslag',measure:'Innlimt'};
  const roomFor=id=>groups[id] && groups[id]!=='main' ? groups[id]
    : id.startsWith('living') ? 'stue'
    : groups[id] || id==='wide' ? 'spisestue' : 'kjokken';
  let token=0, rows=[], before=[],fromWalk=false;
  function reset(review=false) {
    token++;
    rows=[];
    list.replaceChildren();
    error.textContent='';
    file.value=$('lidar-text').value='';
    $('lidar-paste').open=false;
    $('lidar-intro').hidden=review;
    $('lidar-review').hidden=$('lidar-actions').hidden=!review;
    $('lidar-title').textContent=review?'Kontroller målene':'Åpne målefil';
    $('lidar-body').scrollTop=0;
  }
  function open() {
    reset();
    $('lidar-new').textContent='Annen fil';
    $('lidar-close').textContent='Avbryt';
    if(!dialog.open) dialog.showModal();
  }
  // The guide updates placeholders and field states while validating. Never
  // touch live controls or local storage until the selection has passed.
  function validate(changes) {
    const fields=Object.fromEntries(ids.map(id=>[id,inputs[id].cloneNode()]));
    for(const [id,value] of changes) fields[id].value=value;
    const {errors}=measureFields(fields);
    for(const [id] of changes) {
      const group=groups[id]||'main';
      if(errors[group]) return (floorRooms[group]||'Spisestue, kjøkken og stue')+' · '+errors[group];
    }
    return '';
  }
  function selected() {
    return rows.filter(row=>row.box.checked).map(row=>[row.id,String(row.mm)]);
  }
  function update() {
    const changes=selected();
    error.textContent=validate(changes);
    apply.disabled=!changes.length || !!error.textContent;
    apply.textContent=changes.length ? 'Bruk '+changes.length+' mål' : 'Velg mål';
    return changes;
  }
  function review(payload) {
    let data;
    try {data=parseLidarMeasurements(payload,ids);}
    catch(e) {error.textContent=e.message;return;}
    reset(true);
    const sections=new Map();
    let matches=0, protectedCount=0;
    for(const {id,mm,source} of data) {
      const el=inputs[id], room=roomFor(id), raw=el.value.trim();
      const same=!!raw && el.getAttribute('aria-invalid')!=='true' && Number(raw.replace(/\s/g,'').replace(',','.'))===mm;
      if(same) matches++;
      else if(raw) protectedCount++;
      if(!sections.has(room)) {
        const group=element('fieldset',list);
        element('legend',group,floorRooms[room]);
        sections.set(room,group);
      }
      const label=element('label',sections.get(room));
      const box=element('input',label);
      box.type='checkbox';
      box.disabled=same;
      box.checked=!raw;
      const text=element('span',label,el.getAttribute('aria-label').replace(' i millimeter',''));
      const old=raw ? 'Eget mål '+raw+' mm' : el.placeholder && el.placeholder!=='–' ? 'Skisse '+el.placeholder+' mm' : 'Mangler';
      element('small',text,same?'Uendret':old);
      const value=element('span',label,fmt(mm,0)+' mm');
      element('small',value,sources[source]);
      rows.push({id,mm,box});
    }
    $('lidar-info').textContent=matches===data.length?'Alle målene er allerede i bruk.':
      protectedCount?'Kryss av for å erstatte egne mål.':'Velg hvilke mål du vil bruke i prøvefeltet.';
    $('lidar-title').focus({preventScroll:true});
    update();
  }
  function read(text) {
    if(text.length>131072) {error.textContent='Målefilen er for stor. Velg en fil på maks 128 kB.';return;}
    try {review(JSON.parse(text));}
    catch {error.textContent='Kan ikke lese måledataene. Kontroller JSON-filen fra Palermo.';}
  }
  $('p-lidar').onclick=()=>{ $('walk').close();open(); };
  $('lidar-close').onclick=()=>{fromWalk=false;dialog.close();};
  dialog.onclose=()=>{if(!dialog.open){ reset(); if(fromWalk){fromWalk=false;$('p-maal').click();} }};
  $('lidar-new').onclick=()=>{ if(fromWalk) dialog.close(); else open(); };
  $('lidar-read').onclick=()=>read($('lidar-text').value);
  $('lidar-pick').onclick=()=>file.click();
  file.onchange=async()=>{
    const f=file.files[0];
    if(!f) return;
    const current=++token;
    file.value='';
    if(f.size>131072) {error.textContent='Velg en målefil på maks 128 kB.';return;}
    try {
      const text=await f.text();
      if(token===current && dialog.open) read(text);
    } catch {if(token===current) error.textContent='Kan ikke åpne filen. Velg en lokal kopi.';}
  };

  list.onchange=update;
  apply.onclick=()=>{
    const changes=update();
    if(apply.disabled) return;
    before=changes.map(([id])=>[id,inputs[id].value]);
    for(const [id,value] of changes) inputs[id].value=value;
    fromWalk=false;
    dialog.close();
    redraw();
    status.querySelector('span').textContent=changes.length+' mål lagt inn. Kontrollmål før kapp.';
    status.hidden=false;
  };
  // One-step undo is only offered until the next manual measurement edit.
  for(const id of ids) inputs[id].addEventListener('input',()=>{status.hidden=true;before=[];});
  $('lidar-undo').onclick=()=>{
    if(!before.length) return;
    for(const [id,value] of before) inputs[id].value=value;
    status.hidden=true;
    before=[];
    redraw();
    $('p-maal').focus({preventScroll:true});
  };
  return payload=>{
    fromWalk=true;
    open();
    review(payload);
    $('lidar-new').textContent='Tilbake';
    $('lidar-close').textContent='Lukk';
  };
}
