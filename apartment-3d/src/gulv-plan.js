// Survey lengths in mm. The model remains orthogonal. Independent check
// measurements detect a skew room rather than silently stretching planks.
const surveyFields={
  main:[
    ['diningWidth','Bredde ved balkong'],['diningLength','Balkong til bue'],
    ['farWidth','Bredde ved buen'],['farLength','Lengde på motsatt side'],
    ['diag1','Diagonal fra venstre'],['diag2','Diagonal fra høyre'],
    ['wall','Dybde i buen'],['archLeft','Venstre vegg til bue'],
    ['livingWidth','Stue, bredde'],['livingLength','Stue, lengde']
  ],
  gang:[['gangWidth','Entré, bredde'],['gangLength','Entré, dybde'],['hallWidth','Gang, bredde'],['hallLength','Gang, lengde']],
  soverom1:[['bed1Width','Bredde'],['bed1Length','Lengde']],
  soverom2:[['bed2Width','Bredde'],['bed2Length','Lengde']]
};
function createSurvey(){
  for(const [room,fields] of Object.entries(surveyFields)){
    const grid=element('div',$('m-geometry'));
    grid.dataset.room=room; grid.className='datum-grid';
    for(const [id,caption] of fields) {
      const value=survey.guide[id];
      const label=element('label',grid,caption);
      const wrap=element('span',label);
      const input=element('input',wrap);
      input.inputMode='decimal'; input.id='k-'+id;
      input.placeholder=value?fmt(value,0):'–';
      input.setAttribute('aria-label',caption+' i millimeter');
      wrap.append('mm');
    }
  }
}
function surveyStatus(m,room,inputs) {
  const group=surveyFields[room]?room:'main';
  for(const grid of $('m-geometry').children) grid.hidden=grid.dataset.room!==group;
  $('m-central').hidden=group!=='main';
  const ids=surveyFields[group].map(x=>x[0]);
  if(group==='main') ids.push('axis','wide','back','width','length','jamb','opening','reveal','w0','w1','w2','x0','x1','d0','d1','d2');
  const remaining=ids.filter(id=>!inputs[id].value.trim()).length;
  $('m-state').textContent=(ids.length-remaining)+' av '+ids.length+' mål fylt inn. Tomme felt bruker skissetall der de finnes.'+(group==='main'?' Se mot balkongen. Mål fra vegg til vegg ved gulvet. Mål begge diagonalene fra balkonghjørnene.':'');
  $('m-square').hidden=group!=='main';
  if(group!=='main') return;
  const {diningWidth:w,diningLength:d,farWidth,farLength,diag1:a,diag2:b,archLeft}=m;
  const diagonal=Math.hypot(w,d), delta=Math.max(...[[w,farWidth],[d,farLength],[diagonal,a],[diagonal,b],[a,b],
    [m.axis-m.length-m.reveal-m.wide/2,archLeft]].map(([x,y])=>x!=null && y!=null?Math.abs(x-y):0));
  m.skew=delta;
  $('m-square').textContent='Rettvinklet skisse gir diagonal '+trialMM(diagonal)+' og '+trialMM(m.axis-m.length-m.reveal-m.wide/2)+' fra venstre vegg til buen.'+
    (delta>.05?' Største avvik er '+trialMM(delta)+'. Kontroller hjørnene med mal.':'');
  $('m-square').classList.toggle('warn',delta>.05);
}
function offsetSearch(apply){
  let current='',version=0,best,run;
  const sign=n=>(n>0?'+':'')+trialMM(n);
  const compare=(m,extra)=>{
    const active=scoreFloorShift(m,m.shift,extra);
    $('d-current').textContent='Forskyvning '+sign(m.shift);
    $('d-min').textContent='Minste bit '+trialMM(active.short);
    $('d-score').textContent=(extra?floorRooms[extra]:'Stue, spisestue og kjøkken')+' · '+active.cuts+' deler med kapp, '+active.smallCount+' under 25 mm og '+active.tinyEdges+' med kant under 5 mm. Avkapp uten gjenbruk er '+fmt(active.waste)+' m².'+(extra?' Egen forskyvning i dette rommet.':' Delte bord telles én gang.');
    $('d-apply').hidden=!best || m.shift===best.shift;
    if(!best) return;
    const same=m.shift===best.shift;
    $('d-result').textContent=(same?'Valgt forslag':sign(best.shift)+(extra?'':best.shift>0?' mot stua':best.shift<0?' mot balkongen':'')+' gir minst '+trialMM(best.short))+' · Minste bit i fem prøver langs linjen (±2 mm) er '+trialMM(best.nearby)+'.';
    $('d-apply').textContent='Bruk '+sign(best.shift);
    $('d-apply').onclick=()=>apply(best.shift);
    $('d-score').textContent+=' Forslaget gir '+best.cuts+' kappdeler, '+best.smallCount+' under 25 mm, '+best.tinyEdges+' med kant under 5 mm og '+fmt(best.waste)+' m² avkapp. Kontrollmål alle vegger og karmer.';
  };
  return function update(m,extra) {
    if(!m) {clearTimeout(run); version++;return;}
    const planKey=floorKey({...m,shift:0,roomShifts:{[extra]:0}},extra);
    const next={...m};
    if(current===planKey && best) return compare(next,extra);
    const stamp=++version;
    clearTimeout(run);
    current=planKey;best=null;
    compare(next,extra);
    $('d-result').textContent='Sjekker plasseringene langs midtlinjen …';
    run=setTimeout(async()=>{
      const result=await seekFloorShift(next,(n,count)=>{
        if(stamp===version && n%15===0) $('d-result').textContent='Sammenligner '+n+' av '+count+' plasseringer …';
      },()=>stamp!==version,extra);
      if(stamp!==version || !result) return;
      best=result;
      compare(next,extra);
    },170);
  };
}
function showExercise(lesson,back) {
  const data=startExercise[lesson];
  $('k-title').textContent=data.title;
  $('k-copy').textContent=data.action;
  $('k-advice').replaceChildren();
  for (const note of data.notes) element('p',$('k-advice'),note);
  $('k-advice').classList.remove('warn');
  $('k-heading').textContent='Øv på 5G-låsen';
  $('k-sub').textContent='Standard startfelt uten frise · Øvelse '+(lesson+1)+' av '+startExercise.length;
  $('menu').textContent='Øvelse '+(lesson+1)+' av '+startExercise.length;
  $('g-step').value=lesson;
  $('g-progress').max=startExercise.length;
  $('g-progress').value=lesson+1;
  $('k-other').textContent='Tilbake til prøvefeltet →';
  $('k-other').href=back;
  const ref=$('k-reference');
  ref.replaceChildren();
  const link=element('a',ref,'BerryAlloc 5G · side 5–6 ↗');
  link.href='https://gulvlageret.dk/images/BerryAlloc/2026/installation_manual_lvt_5g_hb_01_26_lvt_berryalloc_ins_en.pdf#page=5';
  link.target='_blank';link.rel='noopener';
  $('previous').textContent=lesson?'← Forrige':'← Prøvefelt';
  $('previous').href=lesson?'#ovelse-'+lesson:back;
  const last=lesson+1===startExercise.length;
  $('next').textContent=last?'Til prøvefeltet →':'Neste steg →';
  $('next').href=last?back:'#ovelse-'+(lesson+2);
}

// Real millimetre page coordinates, portrait A4. Each retained segment is
// printed with the same origin. Adjacent sheets share a 10 mm overlap.
function templatePages(part,m,room) {
  const {length,width,mark,boundary,segments,polygons}=part.shape;
  const pages=[], path=pts=>'M'+pts.map(p=>p.join(' ')).join(' L');
  const xs=polygons.flat().map(p=>p[0]);
  const first=Math.min(2,Math.floor(Math.min(...xs)/205));
  const last=Math.max(first,Math.min(2,Math.ceil(Math.max(...xs)/205)-1));
  for(let i=first;i<=last;i++) {
    const start=i*205, end=Math.min(start+215,length);
    // Rotate clockwise. The original top left corner lies at the top right.
    const pos=([u,v])=>[141-v,28+u-start];
    const clip='keep-'+i;
    let svg='<text x="2" y="6" font-weight="bold" font-size="5">'+room+' · '+part.id+' · Pappmal '+(i-first+1)+' av '+(last-first+1)+'</text>'+
      '<text x="2" y="13">Foreløpig skisse · '+(m.border?'med frise':'uten frise')+' · forskyvning '+trialMM(m.shift)+' · kun prøvelegging</text>'+
      '<text x="2" y="20">Dekorside opp · '+trialMM(start)+' til '+trialMM(end)+' fra venstre ende av planken</text>'+
      '<defs><clipPath id="'+clip+'"><rect x="25" y="27.5" width="124" height="'+(1+end-start)+'"/></clipPath></defs>'+
      '<g clip-path="url(#'+clip+')" stroke-width=".35" fill="none">'+
      '<path d="'+path([[0,0],[length,0],[length,width],[0,width]].map(pos))+'Z" stroke="#999" stroke-dasharray="2 1"/>'+
      '<path d="'+polygons.map(poly=>path(poly.map(pos))+'Z').join('')+'" fill="#e1f0e3"/>'+
      '<path d="'+boundary.map(line=>path(line.map(pos))).join('')+'" stroke="#153b2c"/>'+
      '<path d="'+segments.map(line=>path(line.map(pos))).join('')+'" stroke="#a4371a" stroke-width=".55"/>'+
      '<circle cx="'+pos(mark)[0]+'" cy="'+pos(mark)[1]+'" r="1.45" stroke="#442c10" fill="#ffbc52"/></g>';
    for(const x of [start,Math.min(length,start+205)]) {
      const y=pos([x,0])[1];
      svg+='<path d="M25 '+y+'h124" stroke="#656565" stroke-width=".2" stroke-dasharray="1 1"/>'+
        '<text x="24" y="'+(y+1)+'" text-anchor="end">'+trialMM(x)+'</text>';
    }
    svg+='<path d="M35 247v4m0 -2h100m0 -2v4" stroke="black" stroke-width=".35"/>'+
      '<text x="85" y="255" text-anchor="middle">Kontroller 100 mm på papiret · A4, 100 %, uten tilpasning</text>'+
      '<text x="85" y="261" text-anchor="middle">Sammenfallende målstreker skal ligge oppå hverandre. Kontrollmål på gulvet.</text>';
    pages.push(svg);
  }
  return pages;
}
function printTemplate(part,m,room) {
  const target=$('p-pages');
  target.replaceChildren();
  for (const markup of templatePages(part,m,room)) {
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 170 264');
    svg.setAttribute('font-size','3.4');
    svg.innerHTML=markup;
    target.append(svg);
  }
  document.body.classList.add('print-template');
  const cleanup=()=>{document.body.classList.remove('print-template');target.replaceChildren();};
  window.addEventListener('afterprint',cleanup,{once:true});
  try {window.print();} catch(error) {cleanup();throw error;}
}
