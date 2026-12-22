// Accept one measurement at a time. Reject dates, lists, missing decimals
// and mixed units rather than silently joining independent measurements.
function walkMM(value) {
  const match=String(value).trim().toLowerCase().match(/^(?:ca\.?\s*|[≈~]\s*)?(\d{1,5}|\d{1,2}[\s\u00a0\u202f]\d{3})(?:[.,](\d{1,4}))?\s*(mm|cm|m)?$/);
  if(!match) throw new Error('Bruk ett mål, f.eks. 1935 mm, 193,5 cm eller 1,935 m.');
  const mm=Math.round(Number(match[1].replace(/\s/g,'')+'.'+(match[2]||'0'))*({m:1000,cm:10,mm:1}[match[3]||'mm']));
  if(mm>50000) throw new Error('Målet er over 50 meter. Sjekk enheten.');
  return mm;
}

function installMeasurementWalk(inputs,activeRoom,review) {
  const storage=floorPrefix + 'walk.v1', key='msv-palermo-v1';
  const entries=measurementRooms.flatMap(room=>room.fields.map(field=>({...field,room})));
  const sources={manual:'Skrevet inn',measure:'Innlimt',photo:'Fotoanslag'};
  const dialog=$('walk'), field=$('walk-field'), rooms=$('walk-room'), value=$('walk-input');
  const error=$('walk-error'), next=$('walk-next'), back=$('walk-back'), camera=$('walk-camera');
  const overview=$('walk-overview'), body=$('walk-body'), photo=$('walk-photo');
  const saved=new Map();
  let index=0, source='manual', cleanup, dirty=false;
  const current=()=>entries[index];
  const pretty=n=>fmt(n,0)+' mm';
  function payload() {
    return {format:key,measurements:entries.map(f=>saved.get(f.id)).filter(Boolean)};
  }
  function remember() {
    try {localStorage.setItem(storage,JSON.stringify({...payload(),step:current().id}));}
    catch { $('walk-local').textContent='Lagring er av. Last ned målefilen før du lukker.'; }
  }
  try {
    const data=JSON.parse(localStorage.getItem(storage));
    if(data?.measurements?.length) for(const row of parseLidarMeasurements(data,Object.keys(inputs))) saved.set(row.id,row);
    index=Math.max(0,entries.findIndex(f=>f.id===data?.step));
  } catch { $('walk-local').textContent='Kunne ikke lese tidligere runde. Kontroller egne mål.'; }
  for(const room of measurementRooms) element('option',rooms,room.name).value=room.id;
  function update() {
    const item=current();
    $('walk-total').textContent=saved.size+' / '+entries.length;
    $('walk-progress').max=entries.length;
    $('walk-progress').value=saved.size;
    const hasValues=saved.size>0 || (dirty && !!value.value.trim());
    $('walk-download').disabled=!hasValues;
    $('walk-preview').hidden=!overview.hidden || !hasValues;
    $('walk-clear').hidden=!saved.has(item.id) || !overview.hidden;
    back.disabled=overview.hidden && !index;
    back.textContent=overview.hidden?'← Forrige':'← Tilbake';
    next.disabled=!overview.hidden && !saved.size;
    next.textContent=!overview.hidden?'Se i 3D →':index===entries.length-1?'Se alle mål →':value.value.trim()?'Lagre og gå videre →':'Hopp over →';
    const raw=inputs[item.id].value.trim();
    const guide=raw?'I 3D · '+raw+' mm':inputs[item.id].placeholder && inputs[item.id].placeholder!=='–'?'Skisse · '+inputs[item.id].placeholder+' mm':'';
    let note=value.value.trim()?sources[source]||'Registrert':'';
    if(dirty && value.value.trim()) {
      try { note+=' · '+pretty(walkMM(value.value)); } catch { note=''; }
    }
    $('walk-source').textContent=[note,guide].filter(Boolean).join('  /  ');
  }
  function storeValue(){
    if(!dirty) return true;
    const id=current().id;
    try {
      if(!value.value.trim() && !saved.has(id)) {dirty=false;return true;}
      const mm=walkMM(value.value);
      if(!mm && !['jamb','archLeft'].includes(id)) throw new Error('Velg en avstand over 0 mm.');
      saved.set(id,{id,mm,source});
      dirty=false;
      remember();
      return true;
    } catch(e) {
      error.textContent=e.message;
      value.setAttribute('aria-invalid','true');
      value.scrollIntoView({block:'center'});
      return false;
    }
  }
  function stopPhoto(){
    cleanup?.();
    cleanup=null;
    photo.hidden=true;
    camera.setAttribute('aria-expanded','false');
    camera.lastChild.textContent='Foto';
  }
  function draw(i,all=false){
    stopPhoto();
    index=i;
    const item=current(), entry=saved.get(item.id);
    overview.hidden=!all;
    $('walk-measure').hidden=all;
    $('walk-toggle').textContent=all?'Fortsett runden':'Alle mål';
    $('walk-title').textContent=all?'Alle mål':'Målerunde';
    $('walk-help').open=false;
    rooms.parentNode.hidden=all;
    rooms.value=item.room.id;
    field.replaceChildren();
    item.room.fields.forEach((f,n)=>{
      element('option',field,(saved.has(f.id)?'✓ ':'')+(n+1)+' · '+f.title).value=f.id;
    });
    field.value=item.id;
    $('walk-map').innerHTML=measurementMap(item.id);
    $('walk-name').textContent=item.title;
    $('walk-how').textContent=item.instruction;
    error.textContent='';
    value.removeAttribute('aria-invalid');
    value.value=entry?String(entry.mm):'';
    source=entry?.source||'manual';
    dirty=false;
    if(all){
      overview.replaceChildren();
      for(const room of measurementRooms){
        element('h3',overview,room.name);
        for(const f of room.fields){
          const record=saved.get(f.id), btn=element('button',overview);
          element('span',btn,f.title);
          element('span',btn,record?pretty(record.mm):'Mål →');
          if(record) element('small',btn.lastChild,sources[record.source]||'Registrert');
          btn.onclick=()=>draw(entries.findIndex(x=>x.id===f.id));
        }
      }
    }
    body.scrollTop=0;
    update();
    remember();
  }
  function open() {
    if(!dialog.open) dialog.showModal();
    draw(index);
  }
  $('p-maal').onclick=()=>{
    const target=activeRoom();
    if(current().room.id!==target && !saved.size) {
      const i=entries.findIndex(x=>x.room.id===target);
      if(i>=0) index=i;
    }
    open();
  };
  function close() {
    if(!storeValue() && !confirm('Forkaste det ugyldige målet? Tidligere lagrede mål beholdes.')) {
      value.select();return;
    }
    dialog.close();
  }
  $('walk-close').onclick=close;
  dialog.oncancel=e=>{e.preventDefault();close();};
  dialog.onclose=()=>{if(!dialog.open) stopPhoto();};
  dialog.addEventListener('click',e=>{
    if(e.target.closest('#p-lidar') && !storeValue()) e.stopPropagation();
  },true);
  function navigate(i,all=false){
    if(storeValue()) draw(i,all);
    else { rooms.value=current().room.id;field.value=current().id; }
  }
  rooms.onchange=()=>{
    const r=rooms.value;
    let n=entries.findIndex(f=>f.room.id===r && !saved.has(f.id));
    navigate(n<0?entries.findIndex(f=>f.room.id===r):n);
  };
  field.onchange=()=>navigate(entries.findIndex(f=>f.id===field.value));
  back.onclick=()=>navigate(overview.hidden?Math.max(0,index-1):index);
  function preview(){
    if(!storeValue() || !saved.size) return;
    dialog.close();
    review(payload());
  }
  $('walk-preview').onclick=preview;
  next.onclick=()=>{
    if(!overview.hidden) return preview();
    value.blur();
    navigate(Math.min(index+1,entries.length-1),index===entries.length-1);
  };
  value.oninput=e=>{
    source=e.inputType==='insertFromPaste'?'measure':'manual';
    dirty=true;
    error.textContent='';
    value.removeAttribute('aria-invalid');
    update();
  };
  value.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault(); next.click();}};
  $('walk-clear').onclick=()=>{saved.delete(current().id);draw(index);};
  $('walk-toggle').onclick=()=>navigate(index,overview.hidden);
  camera.onclick=()=>{
    if(cleanup){stopPhoto();return;}
    photo.hidden=false;
    camera.setAttribute('aria-expanded','true');
    camera.lastChild.textContent='Lukk foto';
    cleanup=installPhotoMeter(photo,mm=>{
      value.value=String(mm);source='photo';dirty=true;
      error.textContent='';value.removeAttribute('aria-invalid');
      stopPhoto();update();value.scrollIntoView({block:'center'});
    });
    photo.scrollIntoView({block:'nearest'});
  };
  $('walk-download').onclick=()=>{
    if(!storeValue() || !saved.size) return;
    update();
    const a=document.createElement('a');
    a.download='Palermo-maal.json';
    a.href=URL.createObjectURL(new Blob([JSON.stringify(payload(),null,2)],{type:'application/json'}));
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && dialog.open && dirty && value.value.trim() && storeValue()) update();
  });
}
