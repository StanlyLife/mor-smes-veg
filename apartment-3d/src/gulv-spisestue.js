// Trace the V tips from the arch back to the balcony, on the same grid as
// the kitchen. The first intact V is a reference, never a new pattern origin.
const diningZones = ['Prøvefelt','Balkongvegg','Kjøkkenåpning','Spisestue','Bue mot stua','Frise'];
function diningTrial(m) {
  const layout=floorPattern.layout(m);
  const {axis,areas}=layout, [left,top,right,bottom]=areas[5];
  const parts=prepareTrialParts(roomParts(layout,'dining'));
  const center=parts.filter(p=>p.whole && p.type!=='F' && p.col===0 &&
    p.raw.every(([x,z])=>x>=left && x<=right && z>=top && z<=bottom));
  const start=[];
  for (const p of center.filter(p=>p.type==='A').sort((a,b)=>a.row-b.row)) {
    const group=Array.from({length:8},(_,i)=>center.find(q=>q.row===p.row+Math.floor(i/2) && q.type===(i%2?'B':'A')));
    if (group.every(Boolean)) {start.push(...group);break;}
  }
  const firstRow=start[0]?.row??0;
  for (const p of parts) {
    p.zone=start.includes(p)?0:p.type==='F'?5:p.areas.includes(4)?2:p.areas.includes(6)?4:
      p.polygons.some(poly=>poly.some(([,z])=>Math.abs(z-top)<.001))?1:3;
  }
  // Start with a loose strip on the sightline. Then check the pieces at
  // the wall and openings. This is not the order for engaging the locks.
  parts.sort((a,b)=>a.zone-b.zone || start.indexOf(a)-start.indexOf(b) ||
    (a.zone===1 ? Math.abs(a.col)-Math.abs(b.col) || Math.abs(firstRow-a.row)-Math.abs(firstRow-b.row) : 0) ||
    a.row-b.row || a.col-b.col || a.type.localeCompare(b.type));
  parts.forEach((p,i)=>{p.id=p.type+(i+1);});
  return {parts,start,layout,stripe:axis,dining:true};
}

function diningAdvice(trial,index,m) {
  const {parts,start,layout,mode}=trial;
  const {axis,areas}=layout, p=parts[index];
  const [x,z]=p.shape.floorMark;
  const fromLine=Math.abs(x-axis)<.001?'på midtlinjen':trialMM(Math.abs(x-axis))+' til '+(x<axis?'venstre':'høyre')+' for midtlinjen';
  const fromWall=trialMM(z+m.back)+' fra balkongveggen';
  const location='Sett det gule hjørnet '+fromLine+', '+fromWall+'.';
  const notes=[];
  let title,action;
  if (mode==='axis') {
    title='Finn midten av buen';
    action='Mål fri bredde i gulvhøyde. Ved '+trialMM(m.wide)+' er det '+trialMM(m.wide/2)+' fra hver karm. Trekk en laserlinje gjennom merket parallelt med langveggene i spisestua.';
    const offset=axis-(areas[5][0]+areas[5][2])/2;
    notes.push('La V-spissene følge linjen fra balkongveggen mot stua.'+(Math.abs(offset)>.05?' I skissen ligger linjen '+trialMM(Math.abs(offset))+' til '+(offset>0?'høyre':'venstre')+' for rommets midtlinje når du ser mot balkongen.':''));
    const depth=rect=>trialMM(rect[3]-rect[1]);
    notes.push('Fire hele A/B-par trenger '+trialMM(floorPattern.cut+4*floorPattern.pitch)+'. Mellom '+(m.border?'frisene':'spaltene')+' har du '+depth(areas[5])+' i spisestua og '+depth(areas[0])+' på kjøkkenet.');
    notes.push('Prøv gjennom kjøkkendøren før du låser feltet. Sjekk at du får inn bordene ved begge karmene uten å måtte legge baklengs.');
  } else if (index<start.length) {
    const a=p.type==='A', tip=p.raw[a?1:2];
    if (index===0) {
      title='Prøv A1 ved balkongsiden';
      action='Stå i spisestua med ansiktet mot balkongen og kjøkkenet til venstre. '+location;
      notes.push('Legg A1 løst i 45° mot høyre og mot deg. La den andre enden av samme langside treffe den grønne linjen '+trialMM(tip[1]+m.back)+' fra veggen.');
      notes.push('A1 er første hele planke i prøven. Mellom V-en og balkongveggen kommer tilpassede deler. Prøv dem i papp før du bestemmer plasseringen.');
    } else {
      title=index===1?'Prøv B2 mot A1':index===2?'Støtt V-en med A3':p.id+' · Sjekk spissen';
      action=a?'Legg '+p.id+' parallelt med '+parts[index-2].id+' på siden mot stua. Langsiden møter også kortenden av '+parts[index-1].id+'.':
        'Legg langsiden på '+p.id+' inntil kortenden av '+parts[index-1].id+' i 90°. La planken peke mot høyre og balkongen.';
      notes.push(location);
      notes.push('Kontroller at '+(a?'enden på langsiden':'V-spissen')+' ligger på linjen '+trialMM(tip[1]+m.back)+' fra balkongveggen.');
      if (index>=2) notes.push('Her prøver du én rekke løst. Ved standard montering bygges hele V-er langs startveggen før feltet utvides mot stua.');
    }
  } else {
    title=p.id+' · '+diningZones[p.zone];
    action=(!p.delicate && p.shape.segments.length===1?'På pappmalen bruker du målene fra skissen. ':'')+partMemo(p);
    notes.push(location);
    const [u,v]=p.shape.along;
    const direction=[u>.1?'høyre':u<-.1?'venstre':'',v>.1?'stua':v<-.1?'balkongen':''].filter(Boolean).join(' og ');
    notes.push('Se mot balkongen. Vend høyre ende av malen mot '+direction+'.');
    if (p.zone===1) notes.push('Prøv mot '+(m.border?'innsiden av frisen':'8 mm-klossene')+'. Kontroller terskelen og at balkongdøren går fritt.');
    if (p.zone===2) notes.push('Sjekk hva metallisten dekker. Prøv ved begge karmer og kontroller låseretningen før du passerer åpningen.');
    if (p.zone===3) notes.push('Kontroller V-spissene mot linjen gjennom buen. Hold av plass langs veggene.');
    if (p.zone===4) notes.push('La mønsteret gå gjennom buen. Mål fra begge karmene til spisslinjen og sjekk at avstandene er like.');
    if (p.zone===5) notes.push('Prøv frisen parallelt med kanten. Avklar gjæring, lås og overgangen til fiskebeinet med BerryAlloc.');
  }
  if (start.length!==8) notes.unshift('Det er ikke plass til hele prøven på denne linjen. Kontroller målene før du går videre.');
  return {title,action,notes};
}

// Compare complete connected pieces across all three rooms, including
// the far living-room wall. "Short" is the smaller of the two extents
// along the uncut plank's own axes, not a manufacturer threshold.
function smallestTrialPiece(m,shift) {
  const layout=floorPattern.layout({...m,shift});
  const pieces=prepareTrialParts(roomParts(layout,'all'));
  return Math.min(...pieces.map(p=>p.short));
}
