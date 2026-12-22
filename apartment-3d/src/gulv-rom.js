// Use one identity per physical part. The same raw plank can yield two
// disconnected pieces, so the occupied areas are part of the key as well.
function floorPartKey(p) {
  return [p.type,p.col,p.row,...p.areas].join('/');
}
function livingTrial(m) {
  const layout=floorPattern.layout(m);
  const parts=prepareTrialParts(roomParts(layout,'living'));
  for(const p of parts) p.zone=p.type==='F'?3:p.areas.includes(6)?0:p.whole?1:2;
  parts.sort((a,b)=>a.zone-b.zone || a.row-b.row || Math.abs(a.col)-Math.abs(b.col) || a.col-b.col || a.type.localeCompare(b.type));
  return {parts,layout,stripe:layout.axis,start:[],living:true};
}
function mainFloorPlan(m) {
  const trials={spisestue:diningTrial(m),kjokken:kitchenTrial(m),stue:livingTrial(m)};
  const all=new Map();
  for(const [room,trial] of Object.entries(trials)) {
    for(const [index,p] of trial.parts.entries()) {
      const key=floorPartKey(p);
      if (!all.has(key)) all.set(key,{piece:p,refs:[],id:p.type+(all.size+1)});
      const entry=all.get(key);
      entry.refs.push({room,index});
      p.id=entry.id;
      p.refs=entry.refs;
    }
  }
  return {trials,parts:Array.from(all.values(),e=>e.piece)};
}
function livingAdvice(trial,index,m) {
  const p=trial.parts[index], [x,z]=p.shape.floorMark;
  const intoArch=z-m.archZ;
  const depth=intoArch<0 ? trialMM(-intoArch)+' inn i spisestua fra buens spisestueside' :
    intoArch<m.wall ? trialMM(intoArch)+' inn i buen fra spisestuesiden' :
    trialMM(intoArch-m.wall)+' inn i stua fra buens stueside';
  const lateral=Math.abs(x-m.axis)<.001?'på midtlinjen':trialMM(Math.abs(x-m.axis))+' til '+(x<m.axis?'venstre':'høyre')+' for midtlinjen';
  const notes=['Se mot balkongen. Sett det gule hjørnet '+lateral+', '+depth+'.'];
  if (p.areas.includes(8)) notes.push('Her er det åpent mot entréen. Malen stopper ved romgrensen. Prøv overgangen fra begge sider før du kapper.');
  if(p.type==='F') notes.push('Prøv med en løs mal. Kontroller hjørnet og avklar avslutningen mot gangen før du kapper frisen.');
  else if(p.areas.includes(6)) notes.push('Samme del fortsetter gjennom buen. Legg malen én gang og sjekk begge karmene.');
  else notes.push('Følg V-spissene fra buen med laser. Kontroller radiatorrør og fri bevegelse langs faste kanter.');
  const [u,v]=p.shape.along;
  const orientation=[u>.1?'høyre':u<-.1?'venstre':'',v>.1?'vinduet i stua':v<-.1?'balkongen':''].filter(Boolean).join(' og ');
  notes.push('Vend høyre ende av '+(p.whole?'planken':'malen')+' mot '+orientation+'.');
  return {title:p.id+' · '+['Gjennom buen','Stue','Kant mot vegg','Frise'][p.zone],action:partMemo(p),notes};
}

const floorRooms={spisestue:'Spisestue',kjokken:'Kjøkken',stue:'Stue',gang:'Entré og gang',soverom1:'Soverom 1',soverom2:'Soverom 2'};
const floorRoute={room:'',axis:'-akse',close:'-naer',bench:'-kapp',finished:'-ferdig'};
function floorURL(room,index,mode,preview) {
  return '#'+(room==='kjokken'?'kjokken-10':room)+'-'+(index+1)+floorRoute[mode]+(preview?'-test':'');
}
// Room geometry, frieze choice and placement determine which saved marks
// can be shown together. Changing a control never destroys prior marks.
function roomShift(m,extra) {
  const defaults=survey.guide.shifts[m.border?'border':'plain'];
  return extra ? m.roomShifts?.[extra] ?? defaults[extra] : m.shift ?? defaults.main;
}
function floorKey(m,extra) {
  const data=[roomShift(m,extra),m.border];
  // Include the passage in the key only where it changes the cuts. Earlier
  // marks stay in local storage and cannot apply to a different piece.
  if (!extra || extra==='gang') data.push(m.gangLength,survey.guide.passageOffset);
  if(extra) {
    const fields=extra==='gang'?['gangWidth','hallWidth','hallLength']:extra==='soverom1'?['bed1Width','bed1Length']:['bed2Width','bed2Length'];
    return JSON.stringify([extra,...data,...fields.map(key=>m[key])]);
  }
  return JSON.stringify([...data,m.length,m.width,m.jamb,m.opening,m.bays,m.back,m.axis,m.wide,m.diningWidth,m.diningLength,m.livingWidth,m.livingLength,m.wall,m.reveal]);
}
function trialChecks() {
  const cache=new Map(), prefix=floorPrefix + 'palermo.prove.v2.';
  let active, plan, selected, target;
  function refresh(){
    const count=plan.parts.reduce((n,p)=>n+Number(selected.has(p.id)),0);
    $('p-tick').checked=selected.has(active.id);
    $('p-mark').textContent=active.id+' prøvd';
    $('p-total').textContent=count+' av '+plan.parts.length+' kontrollert';
    $('p-more').disabled=plan.parts.length-count<=(selected.has(active.id)?0:1);
    for(const option of $('k-part').options) {
      const done=selected.has(option.dataset.part);
      if (done!==option.text.startsWith('✓ ')) option.text=(done?'✓ ':'')+option.text.replace(/^✓ /,'');
    }
  }
  $('p-tick').onchange=()=>{
    if($('p-tick').checked) selected.add(active.id); else selected.delete(active.id);
    try {localStorage.setItem(prefix+target,JSON.stringify([...selected]));} catch {storageUnavailable();}
    refresh();
  };
  return function(model,part,room,mode,preview) {
    plan=model; active=part; target=model.key;
    if(!cache.has(target)){
      let marks=[];
      try {
        const raw=JSON.parse(localStorage.getItem(prefix+target));
        if(Array.isArray(raw)) marks=raw;
      } catch {storageUnavailable();}
      cache.set(target,new Set(marks));
    }
    selected=cache.get(target);
    plan.marked=selected;
    const checking=mode!=='axis' && mode!=='finished';
    $('p-label').hidden=!checking;
    $('p-shared').replaceChildren();
    for(const ref of part.refs||[]) if(ref.room!==room && checking) {
      element('a',$('p-shared'),'Samme del · '+floorRooms[ref.room]+' ↗').href=floorURL(ref.room,ref.index,'room',preview);
    }
    $('p-more').onclick=()=>{
      const list=plan.trials[room].parts, i=list.indexOf(part);
      const next=[...list.slice(i+1),...list.slice(0,i),...plan.parts].find(p=>p.id!==active.id && !selected.has(p.id));
      if(!next) return;
      const ref=next.refs?.find(r=>r.room===room) || next.refs?.[0] || {room,index:list.indexOf(next)};
      location.hash=floorURL(ref.room,ref.index,'room',preview);
    };
    refresh();
  };
}
function floorCsv(plan,m) {
  const decimal=n=>n.toFixed(2).replace('.',',');
  const point=xy=>xy.map(decimal).join(' / ');
  const rows=[['Prøvelegging · kontrollmål før kapp','Rom','Type','Prøvd','Forskyvning mm','Frise','Gult merke på planke X / Y mm','Snitt X / Y fra øvre venstre hjørne i mm','Kontroll']];
  for(const p of plan.parts) {
    const refs=p.refs?.map(r=>floorRooms[r.room]) || [floorRooms[plan.extra]];
    const cuts=p.shape.segments.map(([a,b])=>point(a)+' til '+point(b)).join(' | ');
    rows.push([p.id,refs.join(' + '),p.type==='F'?'Frise':p.type,plan.marked.has(p.id)?'Ja':'Nei',decimal(roomShift(m,plan.extra)),m.border?'Ja':'Nei',point(p.shape.mark),cuts||'Hel',p.delicate?'Sjekk liten bit':'']);
  }
  return '\uFEFF'+rows.map(row=>row.map(text=>'"'+text.replaceAll('"','""')+'"').join(';')).join('\r\n');
}
