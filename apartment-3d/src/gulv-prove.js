// Physical parts, not click order. A single pattern lattice spans the passage.
function prepareTrialParts(parts) {
  for (const p of parts) {
    const shape = plankCutData(p);
    p.whole = shape.segments.length === 0;
    const angles=shape.segments.map(([[x,y],[u,v]])=>Math.round(Math.atan2(Math.abs(y-v),Math.abs(x-u))*180/Math.PI));
    p.angle=[...new Set(angles)].map(n=>n+'°').join(' og ');
    p.shape = shape;
    const coords = shape.polygons.flat();
    const extent = i => Math.max(...coords.map(a=>a[i])) - Math.min(...coords.map(a=>a[i]));
    p.short = Math.min(extent(0),extent(1));
    const edges = shape.boundary.map(([[x,z],[u,v]])=>Math.hypot(u-x,v-z));
    // Inspection flag only, not a product minimum.
    p.delicate = !p.whole && (p.short < 25 || Math.min(...edges) < 5);
  }
  return parts;
}

function kitchenTrial(m) {
  const layout = floorPattern.layout(m);
  const {cut, pitch, period} = floorPattern;
  const [left,top,right,bottom] = layout.areas[0];
  const parts = prepareTrialParts(kitchenParts(layout));
  const candidates = [];
  for (const a of parts) {
    if (a.type!=='A' || !a.whole || !a.areas.includes(0)) continue;
    const [x,z] = a.raw[1];
    if (x-cut-pitch/2 < left || x+cut > right || z-cut < top || z+pitch > bottom) continue;
    const find = (type,dr) => parts.find(p => p.type===type && p.col===a.col && p.row===a.row+dr && p.areas.includes(0));
    const b=find('B',0), c=find('A',1), d=find('B',1);
    if (!b?.whole) continue;
    const start=[a,b];
    if (c?.whole && z+1.5*pitch<=bottom) start.push(c);
    const score = Math.hypot(x-pitch/4-m.length/2,z+(.75*pitch-cut/2)-m.width/2);
    candidates.push({start,score,d});
  }
  candidates.sort((a,b)=>b.start.length-a.start.length || a.score-b.score);
  const {start=[],d} = candidates[0] || {};
  const first = start.length===3 && d ? [...start,d] : start;
  const stripe = start[0]?.raw[1][0] ?? layout.axis - Math.round((layout.axis-m.length/2)/period)*period;
  function zone(p) {
    if (first.includes(p)) return 0;
    if (p.type==='F') return 6;
    if (p.areas.includes(4)) return 5;
    for (let i=1;i<=3;i++) if (p.areas.includes(i)) return i+1;
    return 1;
  }
  parts.forEach(p=>{p.zone=zone(p);});
  parts.sort((a,b)=>a.zone-b.zone || first.indexOf(a)-first.indexOf(b) ||
    a.row-b.row || a.type.localeCompare(b.type) || a.col-b.col);
  parts.forEach((p,i)=>{p.id=p.type+(i+1);});
  return {parts,start,layout,stripe};
}

const trialZones = ['Prøve på kjøkkenet','Mellom skapene','Komfyr','Oppvaskmaskin','Kjøl og frys','Mot spisestua','Frise'];
const trialNum = x => x.toLocaleString('nb-NO',{maximumFractionDigits:Math.abs(x-floorPattern.W)<.00001?2:1});
const trialMM = x => trialNum(x)+' mm';
function partMemo(p) {
  const {segments,length,width}=p.shape;
  if (p.whole) return 'Bruk hele planken. Kontroller at begge ender har støtte og at låsene er rene.';
  if (p.delicate) return (p.short<25?'Biten måler bare '+trialMM(p.short)+' på tvers i skissen.':'Snittet gir en svært kort kant.')+' Prøv i papp og sjekk en annen forskyvning langs linjen. Kontroller at skjøten kan låses.';
  if (segments.length>1) {
    const joined=segments.some((edge,i)=>segments.slice(i+1).some(other=>other.some(point=>edge.includes(point))));
    return 'Merk de '+segments.length+' snittene på en pappmal. '+(joined?'Før strekene frem til felles hjørne. Stopp ved merket.':'Trekk hver strek mellom de to merkene. Prøv begge ender mot kanten.');
  }
  const [[a,b]]=segments, [x,y]=a,[u,v]=b;
  if (Math.abs(x-u)<1e-5) return 'Mål '+trialMM(x)+' fra venstre ende langs begge langsider. Trekk en rett strek mellom merkene med vinkelhake.';
  if ((y===0 && v===width) || (v===0 && y===width)) {
    return 'Mål fra venstre ende. Merk '+trialMM(y===0?x:u)+' på øvre langside og '+trialMM(y===0?u:x)+' på nedre. Trekk streken mellom merkene.';
  }
  const side=[x,u].find(t=>t===0 || t===length), edge=[y,v].find(t=>t===0 || t===width);
  if (side!=null && edge!=null) {
    return 'Fra '+(edge?'nedre':'øvre')+' '+(side?'høyre':'venstre')+' hjørne måler du '+trialMM(Math.abs(x-u))+' langs langsiden og '+trialMM(Math.abs(y-v))+' langs kortsiden. Forbind merkene. Behold det grønne feltet.';
  }
  return 'Overfør begge målepunktene til en pappmal og trekk en rett linje mellom dem.';
}
function trialAdvice(trial,index,m) {
  const {parts,layout,start,stripe}=trial, p=parts[index];
  const {origin,along,length}=p.shape;
  const point=([x,z])=>trialNum(x)+' mm fra endeskapene og '+trialNum(z)+' mm fra skaplinjen ved vinduet';
  const [x,z]=origin;
  const tip = [x+along[0]*length,z+along[1]*length];
  const notes=[];
  let title, action;
  if (index===0 && start.length) {
    title='Prøv '+p.id+' på kjøkkenet';
    action='Stå ved vasken og se mot vinduet. Merk det gule hjørnet '+point(origin)+'. Legg planken løst i 45° mot høyre og mot deg.';
    notes.push('Nullpunktet er der endeskapene møter skaprekken ved vinduet i gulvhøyde. Den andre enden av langsiden skal treffe den grønne linjen, '+point(tip)+'.');
  } else if (index===1 && start.length) {
    title='Legg '+p.id+' inntil '+parts[0].id;
    action='Vend den lange kanten på B mot den korte enden av A. Legg den løst i 90° på A med den gule prikken ved nedre hjørne av A. La B peke mot høyre og vinduet.';
    notes.push('Ytterspissen på B treffer snora '+point(p.raw[2])+'. Sjekk med vinkelhake.');
  } else if (index===2 && start.length===3) {
    title='Støtt V-en med '+p.id;
    action='Legg planken parallelt med '+parts[0].id+' på siden mot vasken. Langsiden møter også kortenden på '+parts[1].id+'.';
    notes.push('Legg det gule hjørnet '+point(origin)+'. Enden skal flukte med spissen på B.');
  } else {
    title=p.id+' · '+(p.type==='F'?'Kantbord':p.whole?'Hel planke':p.shape.segments.length>1?'Flere snitt':'Merk snittet');
    action=(!p.delicate && p.shape.segments.length===1?'Bruk en pappmal. ':'')+partMemo(p);
    if (index===3 && start.length===3 && p.whole) notes.push('Sjekk noten og klaringen mot vasken. Hold bordene løse til startveggen er avklart.');
    if (index===3 && start.length===3 && !p.whole) notes.push(p.id+' viser treffet mot vaskesiden på en løs mal. Se 5G-øvelsen for standard montering.');
    if (p.type==='F') notes.push('F betyr frise. Prøv langsiden parallelt med kanten. Avklar hvilken A/B-lås og hvilken hjørneskjøt som kan brukes.');
    if (p.areas.includes(4)) notes.push('Prøv ved begge karmene. Før mønsteret gjennom åpningen uten tverrbord. Stopp hvis du må legge baklengs.');
    if (p.areas.includes(1)) notes.push('Mål nisjen foran og bak. Kontroller at komfyren kan skyves inn og trekkes ut.');
    if (p.areas.includes(2)) notes.push('Kontroller slangene, høyden under benken og at oppvaskmaskinen kan trekkes ut over det nye gulvet.');
    if (p.areas.includes(3)) notes.push('Kontroller dybden til bakveggen og fri plass til kjøl og frys. Ingen faste sider skal klemme gulvet.');
    if (p.zone===1) notes.push('Sjekk 8 mm rundt hvert fast skapbein. Mål fra fast kant i gulvhøyde og prøv sokkelen over spalten.');
  }
  if (index<start.length) notes.push('Fire hele par bak hverandre krever ca. '+trialMM(floorPattern.cut+4*floorPattern.pitch)+' i dybden. Her er det '+trialMM(layout.areas[0][3]-layout.areas[0][1])+' mellom '+(m.border?'frisene':'spaltene')+'.');
  if (start.length<3) notes.unshift('Tre hele startbord får ikke plass her med disse målene. Flytt prøvefeltet til en fri flate og sjekk forskyvningen.');
  if (index>=start.length) {
    const [mx,mz]=p.shape.floorMark;
    const depth=mz<0 ? trialMM(-mz)+' inn i nisjen på vindussiden' : trialMM(mz)+' fra skaplinjen ved vinduet mot vasken';
    const [u,v]=along;
    const direction=[u>.1?'spisestua':u<-.1?'endeskapene':'',v>.1?'vasken':v<-.1?'vinduet':''].filter(Boolean).join(' og ');
    notes.push('Fra endeskapene måler du '+trialMM(mx)+' mot spisestua. Sett den gule prikken '+depth+'. Vend høyre ende av malen mot '+direction+'.');
  }
  return {title,action,notes};
}
