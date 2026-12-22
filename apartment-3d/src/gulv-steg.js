// Kitchen steps have their own navigation. They do not tick any of the
// whole-home checks or replace the quantities entered for the apartment.
const kitchenSteps = [
  ['Mål mellom skapene',
    'La skapene stå. Ta av de løse sokkelfrontene. Mål fra endeskapene til åpningen mot spisestua. Mål så mellom faste skapbein ved begge ender og på midten. Kontroller begge diagonaler.',
    'Bildene viser ca. 1 000 mm mellom benkeplatene. Skissen bruker '+survey.guide.width+' mm ved gulvet. Mål mellom faste skapbein før spalter. Mål hvert innhakk på stedet før du kapper.', 'mengder'],
  ['Kontroller undergulvet',
    'La eskene ligge flatt og lukket i minst 48 timer ved 18–25 °C. Kontroller restfukt. Legg rettholten på 1 m i flere retninger, også i de tomme nisjene. Skyv målekilen inn i den største glippen og les av ved kanten.',
    'Eksemplet viser 3 mm over 1 m, grensen i norsk anvisning. Kontroller også maks. 1 mm over 20 cm. Avrett ved behov, la gulvet tørke og mål igjen. Støvsug. Unngå ekstra skum.', 'undergulv'],
  ['Hold av 8 mm',
    'La skapbeinet stå på undergulvet. Sett en 8 mm kloss mot ytterkanten av foten. Før prøvestaven inntil klossen. Gjenta ved faste sider, vegger, rør og karmer.',
    'Sjekk at sokkelen vil dekke åpningen uten å presse på gulvet. Trekk ut klossene etter legging. Ikke fyll spalten med fugemasse.', 'kontroll'],
  ['Mål åpningen til kjøkkenet',
    'Mål fri bredde mellom karmene og dybden fra vegg til vegg i åpningen. Mål så fra skaplinjen ved vinduet til nærmeste karm. Legg løse bord på begge sider av åpningen med V-spissene vendt samme vei som i spisestua.',
    'Bredden er anslått fra foto. Avstanden til første karm er foreløpig beregnet. Sjekk at bordene kan vinkles inn ved begge karmene. Avklar startvegg før du låser første rad.', 'retning'],
  ['Mål de tomme nisjene',
    'Velg nisje. Mål bredden foran og bak, så dybden på begge sider. Noter også plassering av bein, rør og slanger på en pappmal. Kontroller at maskinen kan trekkes ut over det ferdige gulvet.',
    'Modellen viser mulig dekning. Sjekk høyde med en 6 mm rest, eventuelt lekkasjebrett og hvitevareleverandørens krav. Ikke lås gulvet med fastmontert utstyr.', 'mengder'],
  ['Finn A og B',
    'Etter akklimatisering kan du blande uskadde bord fra samme parti. Les bokstaven på baksiden. A er svart, B er grå. Snu dekoren opp. Hold det lange sporet mot deg.',
    'Følg den gule streken. På A fortsetter sporet til høyre, på B til venstre. Hold sporene vendt i leggeretningen. Sjekk etiketten for Palermo 60002246.', 'utstyr'],
  ['Prøv den første V-en',
    'Prøvelegg på en åpen flate med balkongsiden foran deg. Legg A1 i 45° mot startlinjen. Før langsiden på B2 inn mot kortenden på A1 i rett vinkel og senk B2. Før langsiden på A3 inntil A1 og kortenden av B2. Rett inn hjørnet og senk A3.',
    'Dette er et løst prøvefelt på en fri flate. Trykk på et bordnummer for å stoppe. Gult viser skjøten. Sjekk at hjørnet flukter før du senker. Skjøten skal være tett og plan. Ikke slå på låsen. Vinklingen er illustrert.', 'start'],
  ['Sentrer mønsteret',
    'Mål åpningen mellom spisestua og stua. Merk midten og trekk en linje parallelt med langveggene i spisestua. Legg V-spissene på linjen fra balkongsiden mot stua.',
    'Prøv én rad kantbord langs vegger, skap og nisjer. La fiskebeinet gå ubrutt gjennom begge åpningene. Vent med frisekapp til BerryAlloc har bekreftet skjøten skriftlig.', 'ramme'],
  ['Merk og kapp starten',
    'Standardkant uten frise. Sentrer prøvefeltet mot startlinjen og marker parallelt gjennom første rad. Teip på begge sider av streken. Støtt på klosser med fri sagbane. Kapp med verneutstyr og skarpt blad.',
    'Bruk håndsag fra dekorsiden eller stikksag fra baksiden. Kappelinjen i animasjonen er et eksempel. Ved standard avslutning skyves feltet mot 8 mm klosser ved startveggen. Vent med frisen til skjøten er avklart.', 'kapp'],
  ['Planke for planke',
    'Overfør retningen fra den brede åpningen til kjøkkenet med parallelle linjer. Start med løse bord ved vindussiden og prøv mot vasken. Sjekk spissene med snor og prøv sidebitene i hver nisje.',
    'Animasjonen viser mønsteret. Kontroller at begge sidene av kjøkkenåpningen kan monteres i riktig retning før du låser første rad. Avklar tvil med BerryAlloc.', 'start'],
  ['Tilpass siste trekant',
    'Eksempel uten frise ved en avsluttende vegg. Mål X og Y fra det innerste hjørnet langs hver skråkant til 8 mm-klossene. Sett sammen en løs trekant av A og B. Overfør målene fra samme hjørne og trekk streken mellom merkene.',
    'Kapp og prøvelegg trekanten. Behold åpningen inn til spisestua fri for tverrgående avslutning. X og Y er lokale mål, så mål på nytt for hver trekant.', 'kapp'],
  ['Sjekk overgangen',
    'Prøv radene gjennom kjøkkenåpningen. Bruk en omvendt plankerest som høydemal ved vanlige trekarmer. Kontroller bevegelsesrom under karmen og minst 8 mm til faste punkter.',
    'Ved kjøkkendøren viser bildet en metallist og ulike overflater. Sjekk høydeforskjellen med rettholt og finn ut hva listen dekker. Stopp ved bevegelsesfuge, ulike varmekretser eller behov for baklengs legging. Avklar profil.', 'kontroll']
];

// Stop just before the joint closes, with the moving board still angled.
// Other stops hold the measuring tool or workpiece for hands-free inspection.
const kitchenPauses = {
  2: [['Rettholt',.44], ['Les av kilen',1]],
  3: [['Sett inn kloss',.42], ['Sjekk spalten',1]],
  7: [['A1 · 45°',.33], ['B2 · Vinkle inn',.47], ['A3 · Senk',.83], ['Ferdig V',1]],
  8: [['Rad 1',.25], ['Rad 2',.5], ['Rad 3',.75], ['Rad 4',1]],
  9: [['Merk',.25], ['Teip',.36], ['Kapp',.56], ['Skyv inn',1]],
  10: [['Merk',.32], ['Snitt',.66], ['Kontroller',1]],
  11: [['Mål X og Y',.16], ['Prøv delen',.43], ['Sjekk kanten',1]],
  12: [['Mål feltet',.55], ['Sjekk retningen',1]]
};

function initKitchenGuide() {
  const root = $('kjokken'), rail = $('k-rail'), menu = $('k-select'), stage = $('k-stage');
  const fallback = '3D er utilgjengelig. Følg teksten og figurene i sjekklisten. Åpne guiden i en nettleser med WebGL via planleggeren for å vise 3D.';
  const ns = floorPrefix + 'palermo.kjokken.v1';
  let sample = false, step = 0, viewer, loading, visible = false, values = {};
  try { values = JSON.parse(localStorage.getItem(ns)) || {}; } catch { storageUnavailable(); }
  const hash = i => '#kjokken-' + i;
  const mm = n => fmt(n, Number.isInteger(n)?0:1) + ' mm';
  const bayName = ['Komfyr','Oppvaskmaskin','Kjøl og frys'];
  const manual = document.querySelector('.manual').href;
  const refs = {mengder:'Rom og mengder',undergulv:'Krav til undergulv',kontroll:'Sluttkontroll',retning:'Leggeretning',utstyr:'Verktøy og klima',start:'Monteringsfilm og A/B',ramme:'Spør BerryAlloc om frisen',kapp:'Kapp og tilpassing'};
  const links = kitchenSteps.map(([title], i) => {
    const option = element('option', menu, (i+1) + ' · ' + title);
    option.value = i+1;
    const a = element('a',rail);
    a.href = hash(i+1);
    a.title = option.textContent;
    a.setAttribute('aria-label',a.title);
    return a;
  });
  const inputs = {};
  const checks=trialChecks();
  createSurvey();
  const roomMenu=$('room-switch');
  for(const [id,name] of Object.entries(floorRooms)) element('option',roomMenu,name).value=id;
  roomMenu.onchange=()=>{location.hash=floorURL(roomMenu.value,0,mode==='finished'?'finished':'axis',preview);};
  for(const [i,data] of startExercise.entries()) element('option',$('g-step'),(i+1)+' · '+data.title).value=i;
  $('g-step').onchange=()=>{location.hash='#ovelse-'+(Number($('g-step').value)+1);};
  $('k-compare').checked=values.border!==false;
  const datum=$('k-datum');
  $('p-measure').onclick=()=>{
    datum.open=true;
    datum.scrollIntoView({block:'start'});
    datum.querySelector('summary').focus({preventScroll:true});
  };
  $('p-return').onclick=()=>{datum.open=false;$('k-mode').scrollIntoView({block:'start'});};
  const focusMode=on=>{
    document.body.classList.toggle('focusing',on);
    $('p-focus').setAttribute('aria-pressed',on);
    $('p-focus').textContent=on?'Avslutt':'Arbeidsmodus';

  };
  $('p-focus').onclick=()=>{focusMode(!document.body.classList.contains('focusing')); window.scrollTo(0,0);};
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && !$('lidar-dialog').open) focusMode(false);});
  const inputGroups=Object.fromEntries(Object.entries(surveyFields).flatMap(([group,list])=>list.map(([id])=>[id,group])));
  function saveInputs(m){
    // Keep the last valid dimensions of a room while editing another one.
    for(const [id,el] of Object.entries(inputs)){
      if (id==='shift') {
        if (!m.shiftError) values[shiftKey(el.dataset.room)]=el.value;
      } else if(!m.errors[inputGroups[id]||'main']) values[id]=el.value;
    }
    try {localStorage.setItem(ns,JSON.stringify({...values,border:m.border}));}
    catch {storageUnavailable();}
  }
  for (const [i,name] of bayName.entries()) {
    const fields = [['w','Bredde'],['d','Dybde']];
    if (i!==2) fields.push(['x','Fra endeskap']);
    for (const [k,title] of fields) {
      const label = element('label', $('k-recess'), title);
      const wrap = element('span', label);
      const el = element('input',wrap);
      el.inputMode = 'decimal';
      el.id = 'k-' + k + i;
      el.placeholder = fmt(survey.guide.bays[i][k],0);
      el.setAttribute('aria-label',name + ', ' + title.toLowerCase() + ' i millimeter');
      wrap.append('mm');
      label.dataset.bay = i;
    }
  }
  for (const el of root.querySelectorAll('input[inputmode=decimal],#k-shift')) {
    const id = el.id.slice(2);
    inputs[id] = el;
    if (typeof values[id] === 'string') el.value = values[id];
    el.addEventListener('input', () => {
      preview=false; partIndex=0; if (!['axis','finished'].includes(mode)) mode='room';
      draw(step===10,true);
    });
  }
  // Keep a separate phase for each disconnected trial. Older saved
  // "shift" still belongs to the three rooms sharing the arch axis.
  const shiftKey=group=>group && group!=='main'?'shift_'+group:'shift';
  function useShiftFor(group='main') {
    const el=inputs.shift;
    if (el.dataset.room===group) return;
    el.dataset.room=group;
    const saved=values[shiftKey(group)];
    el.value=typeof saved==='string'?saved:'';
  }
  function measure() {
    return measureFields(inputs);
  }
  function measureFields(inputs) {
    const defaults=survey.guide;
    let error = '', changed = false;
    const read = (id, def, min, max) => {
      const input = inputs[id];
      const raw = input.value.trim().replace(/\s/g,'').replace(',','.');
      const n = raw ? Number(raw) : def;
      if (raw && id!=='shift') changed = true;
      const ok = !raw || (/^[+-]?\d+(?:\.\d{1,2})?$/.test(raw) && n >= min && n <= max);
      input.setAttribute('aria-invalid', !ok);
      if (!ok && !error) error = input.getAttribute('aria-label').replace(' i millimeter','') + ' må være ' + min + '–' + max + ' mm i denne skissen.';
      return ok ? n : def;
    };
    const length = read('length',defaults.length,2830,3550), width = read('width',defaults.width,960,1500);
    const opening = read('opening',defaults.opening,400,width), reveal=read('reveal',defaults.reveal,40,450);
    const offset=Math.max(0,width-opening-defaults.farJamb);
    const jamb = read('jamb',offset,0,width-opening);
    inputs.jamb.placeholder = fmt(offset,0);
    const wide=read('wide',defaults.wide,1000,3500);
    const diningWidth=read('diningWidth',defaults.diningWidth,1500,5000), diningLength=read('diningLength',defaults.diningLength,3550,7000);
    const wall=read('wall',defaults.wall,40,500), archLeft=read('archLeft',null,0,diningWidth);
    const livingWidth=read('livingWidth',defaults.livingWidth,2700,8500), livingLength=read('livingLength',defaults.livingLength,1800,8000);
    const farWidth=read('farWidth',null,1000,6000),farLength=read('farLength',null,1500,8000);
    const diag1=read('diag1',null,1500,10000),diag2=read('diag2',null,1500,10000);
    const mainError=error;
    error='';
    const gangWidth=read('gangWidth',defaults.gangWidth,700,4500),gangLength=read('gangLength',defaults.gangLength,500,5000);
    const hallWidth=read('hallWidth',Math.min(defaults.hallWidth,gangWidth),500,gangWidth),hallLength=read('hallLength',defaults.hallLength,400,5000);
    inputs.hallWidth.placeholder=fmt(Math.min(defaults.hallWidth,gangWidth),0);
    const gangError=error;error='';
    const bed1Width=read('bed1Width',defaults.bed1Width,1200,6000),bed1Length=read('bed1Length',defaults.bed1Length,1200,7500);
    const bed1Error=error;error='';
    const bed2Width=read('bed2Width',defaults.bed2Width,1200,6000),bed2Length=read('bed2Length',defaults.bed2Length,1200,7500);
    const bed2Error=error;error=mainError;
    const origin=length+reveal+(archLeft===null?diningWidth/2+defaults.axisOffset:archLeft+wide/2);
    const axis=read('axis',origin,3500,5500);
    inputs.axis.placeholder=fmt(origin,Number.isInteger(origin)?0:1);
    const back=read('back',defaults.back,300,1200);
    if (!error && (axis-wide/2<=length+reveal || axis+wide/2>=length+reveal+Math.min(diningWidth,livingWidth))) {
      error='Buen må ligge innenfor spisestua. Kontroller lengden, bredden på buen og målet til midtlinjen.';
      inputs.axis.setAttribute('aria-invalid','true');
    }
    const bays = [0,1,2].map(i => {
      const bay=defaults.bays[i];
      const w = read('w'+i,bay.w,i===2?800:400,i===2?1500:800);
      return { x:i===2?length-w:read('x'+i,bay.x,10,length-w-100), w, d:read('d'+i,bay.d,300,750) };
    });
    if (bays[1].x+bays[1].w+100 > bays[2].x) {
      error = 'For lite plass til skapet mellom oppvaskmaskin og kjøl/frys. Sjekk lengde og nisjebredder.';
      inputs.w2.setAttribute('aria-invalid','true');
    }
    const errors={main:error,gang:gangError,soverom1:bed1Error,soverom2:bed2Error};
    error='';
    const border=$('k-compare').checked, group=inputs.shift.dataset?.room||'main';
    const defaultShift=defaults.shifts[border?'border':'plain'][group];
    const shift=read('shift',defaultShift,-76,76),shiftError=error;
    return {length,width,opening,jamb,bays,axis,wide,back,shift,shiftError,errors,error:shiftError||errors.main||gangError||bed1Error||bed2Error,changed,wall,reveal,archZ:diningLength-back,
      diningWidth,diningLength,farWidth,farLength,diag1,diag2,archLeft,livingWidth,livingLength,
      gangWidth,gangLength,hallWidth,hallLength,bed1Width,bed1Length,bed2Width,bed2Length,bay:$('k-bay').selectedIndex,border,defaultShift,roomShifts:{[group]:shift}};
  }
  function tips(step,m) {
    const note = kitchenSteps[step-1][2];
    const lines = [note];
    if (step===1 && m.changed) lines[0] = 'Egne mål oppdaterer skissen. Tomme felt bruker modellmål. Mål hver ytterkant på stedet før du kapper.';
    if (step===4 || step===12) {
      const side=floorPattern.gap+(m.border ? floorPattern.W : 0);
      lines.unshift('Fiskebeinet i åpningen blir ca. '+mm(Math.round(m.opening-2*side))+' bredt i skissen.');
    }
    if (step===5) lines.unshift('Nisjen starter ' + mm(m.bays[m.bay].x) + ' fra endeskapene i skissen. Sjekk plasseringen.');
    if (step===8) {
      if (m.sample) lines[0] = 'Rett inn prøvefeltet før du fortsetter. Kontroller startvegg og låseretning for hele gulvet før du kapper.';
      else lines.unshift('Buen er ca. '+trialMM(m.wide)+'. Merk midten '+trialMM(m.wide/2)+' fra hver side etter kontrollmåling.');
    }
    return {text:lines.join(' '), warn:step===8};
  }
  let room='spisestue',dining=false,living=false,extra=false,lesson=null,partIndex=0,mode='room',trialKey='',trial,model;
  let preview=false, returnURL='#spisestue-1-akse';
  const showOffset=url=>url+(preview?'-test':'');
  const partHash=(n,view='room')=>floorURL(room,n,view,preview);
  const findShift=offsetSearch(shift=>{
    inputs.shift.value=String(shift);
    inputs.shift.dispatchEvent(new Event('input'));
  });
  const reviewMeasurements=installLidarImport(inputs,inputGroups,measureFields,()=>{
    preview=false;
    partIndex=0;
    if(step===10) mode='axis';
    draw(true,true);
    window.scrollTo(0,0);
  });
  installMeasurementWalk(inputs,()=>room,reviewMeasurements);
  $('m-clear-test').onclick=$('d-base').onclick=()=>{preview=false;partIndex=0;draw(true);};
  function choosePart(n) {
    if (step!==10 || !trial) return;
    partIndex = Math.min(trial.parts.length-1,Math.max(0,n));
    $('p-jumps').setAttribute('aria-expanded','false');
    $('k-jump').classList.remove('open');
    if (mode==='axis' || mode==='finished' || (mode==='bench' && trial.parts[partIndex].whole)) mode='room';
    draw(true);
    if ($('k-stage').getBoundingClientRect().top<0) $('k-mode').scrollIntoView({block:'start'});
  }
  const choose = $('k-part');
  $('p-jumps').onclick=()=>{
    $('p-jumps').setAttribute('aria-expanded',$('k-jump').classList.toggle('open'));
  };
  choose.onchange=()=>choosePart(Number(choose.value));
  for (const b of $('k-mode').children) b.onclick=()=>{mode=b.dataset.view;draw(true);};
  function paintTrial(m) {
    const geometry=floorKey(m,extra?room:null);
    const key=geometry+room;
    if (trialKey!==key) {
      if (model?.key!==geometry) {
        if(extra){
          const single=extraTrial(m,room);
          model={parts:single.parts,trials:{[room]:single},extra:room,shift:single.shift};
        } else model=mainFloorPlan(m);
        model.key=geometry;
      }
      trial=model.trials[room]; trialKey=key;
      choose.replaceChildren();
      $('k-jump').replaceChildren();
      $('k-small-list').replaceChildren();
      let group, last;
      const jump=(el,title,i)=>{
        const b=element('button',el,title);
        b.type='button';
        b.onclick=()=>{mode=title==='Første kapp'?'bench':'room';choosePart(i);};
        return b;
      };
      for (const [i,p] of trial.parts.entries()) {
        if (last!==p.zone) {
          group=element('optgroup',choose);
          group.label=(extra?['Hele bord','Kapp','Frise']:living?['Bue','Stue','Kant','Frise']:dining?diningZones:trialZones)[p.zone]; last=p.zone;
        }
        const status=p.delicate?'Kontroll':p.whole?'Hel':'Kapp';
        const option=element('option',group,p.id+' · '+group.label+' · '+status);
        option.value=i;option.dataset.part=p.id;
        if (p.delicate) jump($('k-small-list'),p.id+' · '+group.label,i);
      }
      const atZone=z=>trial.parts.findIndex(p=>p.zone===z);
      const jumps=trial.start.slice(0,3).map((p,i)=>[p.id,i]);
      if(dining && trial.start.length===8) jumps.push(['Fire par',7]);
      jumps.push(['Første kapp',trial.parts.findIndex(p=>!p.whole)]);
      if(extra) jumps.push(['Hele bord',atZone(0)],['Frise',atZone(2)]);
      else if(living) jumps.push(['Bue',atZone(0)],['Stue',atZone(1)],['Kant',atZone(2)],['Frise',atZone(3)]);
      else if(dining) jumps.push(['Dør',atZone(2)],['Bue',atZone(4)],['Frise',atZone(5)]);
      else jumps.push(['Nisjer',atZone(2)],['Dør',atZone(5)],['Frise',atZone(6)]);
      for(const [text,i] of jumps) if(i>=0) jump($('k-jump'),text,i).dataset.p=i;
      const small=$('k-small-list').childElementCount;
      $('k-small').hidden=!small;
      $('k-small-summary').textContent=small+' små detaljer å kontrollere';
    }
    const {parts,layout,stripe}=trial;
    partIndex=Math.min(partIndex,parts.length-1);
    const active=parts[partIndex], first=partIndex===0;
    if (active.whole && mode==='bench') mode='room';
    m.trial={...trial,index:partIndex,mode};
    const partURL=partHash(partIndex,mode);
    if (location.hash!==partURL) history.replaceState(null,'',partURL);
    returnURL=partURL;
    const overview=mode==='axis'||mode==='finished';
    root.classList.toggle('is-overview',overview);
    $('k-part-picker').hidden=overview;
    $('p-work').hidden=overview;
    checks(model,active,room,mode,preview);
    $('p-csv').onclick=()=>{
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([floorCsv(model,m)],{type:'text/csv;charset=utf-8'}));
      a.download='Palermo-prove-'+(extra?room:'tre-rom')+'-'+m.shift+'mm.csv';
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    };
    for(const [id,dest] of [['d-link','spisestue'],['l-link','stue'],['k-link','kjokken']]) {
      $(id).href=room===dest?partURL:floorURL(dest,0,dest==='spisestue'?'axis':'room',preview);
    }
    $('k-other').href=dining?showOffset('#kjokken-12'):showOffset('#spisestue-1-akse');
    $('k-start').href=dining?showOffset('#kjokken-10-1'):'#kjokken-1';
    $('k-reference').hidden=extra;
    if(!overview) {
      try {
        const saved=JSON.stringify({url:partURL,geometry});
        if(localStorage.getItem(ns+'.resume')!==saved) localStorage.setItem(ns+'.resume',saved);
      }catch{storageUnavailable();}
    }
    choose.value=partIndex;
    $('k-part-count').textContent=(partIndex+1)+' / '+parts.length;
    for(const b of $('k-jump').children) b.setAttribute('aria-pressed',Number(b.dataset.p)===partIndex);
    for(const b of $('k-mode').children) {
      b.hidden=b.dataset.view==='bench' && active.whole;
      b.setAttribute('aria-pressed',b.dataset.view===mode);
    }
    let info=extra?extraAdvice(m.trial,partIndex,m):living?livingAdvice(m.trial,partIndex,m):dining?diningAdvice(m.trial,partIndex,m):trialAdvice(trial,partIndex,m);
    if(mode==='finished' && !extra) info={
      title:'Fra balkongen til stua',
      action:'V-spissene følger midten av buen. '+(m.border?'Frisen følger ytterkantene uten tverrbord i åpningene.':'Mønsteret går ut til veggspalten.'),
      notes:[model.parts.length+' unike deler i tre rom, inkludert '+model.parts.filter(p=>p.refs.length>1).length+' som fortsetter gjennom en åpning. Hver del står én gang i delelisten.',
        'Gangen og soverommene er egne prøvefelt. Mål overgangen mot gangen før du planlegger kantene. Unngå tverrfrise i åpne passasjer.']
    };
    if(mode==='axis' && living) info={title:'Følg linjen gjennom buen',action:'Kontroller midten '+trialMM(m.wide/2)+' fra hver karm. Forleng laseren rett gjennom stua.',
      notes:['Se mot balkongen. Linjen ligger '+trialMM(m.axis-m.length-m.reveal)+' fra venstre vegglinje i stua.','Prøv ved begge karmene før du fortsetter. Hold av plass ved radiatorrør og mot gangen.']};
    const talk=$('k-watch');
    talk.replaceChildren();
    $('k-title').textContent=info.title;
    $('k-copy').textContent=info.action;
    const count=Math.round((layout.axis-stripe)/floorPattern.period);
    if (mode==='axis' && room==='kjokken') {
      $('k-title').textContent='Fra buen til kjøkkenet';
      $('k-copy').textContent='Merk midten '+trialMM(m.wide/2)+' fra karmen på hver side. Rett inn en laser langs linjen mot stua. Mål vinkelrett '+trialMM(layout.axis-stripe)+' mot kjøkkenet og merk en parallell linje.';
      element('p',talk,'Avstanden er '+count+' hele mønsterbredder. Kontrollmål gjentakelsen med løse V-er. I skissen er kjøkkenlinjen '+trialMM(stripe)+' fra endeskapene.');
    } else {
      for(const t of info.notes) element('p',talk,t);
      if (first && !overview && m.border) element('p',talk,'Teip innerkanten av frisen '+fmt(floorPattern.gap+floorPattern.W)+' mm fra faste kanter. Det gir '+trialMM(floorPattern.gap)+' klaring og ett bord på '+trialMM(floorPattern.W)+'.');
      if (!active.whole && !overview) {
        const [x,y]=active.shape.mark;
        const mark=[x && trialMM(x)+' mot høyre', y && trialMM(y)+' ned'].filter(Boolean).join(' og ');
        const datum=mark?'Sett prikken '+mark+' fra øvre venstre hjørne på malen.':'Merk øvre venstre hjørne på malen med gult.';
        element('p',talk,datum+' Rødt viser '+active.angle+' mot langsiden.');
      }
    }
    $('k-stop').textContent=m.border ? 'Kun prøvelegging. Få startvegg, låseretning og friseskjøt bekreftet før du kapper eller låser.' : 'Prøvelegging. Bekreft startvegg og låseretning før du kapper eller låser.';
    $('k-sub').textContent=(m.changed?'Egne mål og anslag':'Foreløpige mål')+' · Løs prøve'+(m.border?' med frise':' uten frise')+(m.shift?' · '+(m.shift>0?'+':'')+trialMM(m.shift):'')+(preview?' · Forhåndsvisning':'');
    if (overview) {
      const delicate=model.parts.filter(p=>p.delicate).length;
      if (delicate) $('k-stop').textContent=delicate+' deler har små kapp eller korte kanter i prøvefeltet. Sjekk dem før du velger forskyvning. '+$('k-stop').textContent;
    }
    if(m.skew>.05 && !extra) $('k-stop').textContent='Målene avviker med opptil '+trialMM(m.skew)+' fra rettvinklet skisse. Bruk mal. '+$('k-stop').textContent;
    $('p-template').hidden=$('p-print-tip').hidden=$('k-cut-help').hidden=active.whole;
    $('p-template').onclick=()=>printTemplate(active,m,floorRooms[room]);
    $('k-diagram').hidden=overview;
    $('k-coords').replaceChildren();
    const pos=([u,v])=>'('+trialNum(u)+' mm →, '+trialNum(v)+' mm ↓)';
    for (const [a,b] of active.shape.segments) element('li',$('k-coords'),pos(a)+' til '+pos(b));
    renderPlankCut($('k-sketch'),active);
    const sheet=element('div',$('k-print'));
    sheet.style.breakInside='avoid';
    element('h2',sheet,$('k-title').textContent+' · Prøvelegging '+(m.border?'med':'uten')+' frise');
    element('p',sheet,floorRooms[room]+' · Forskyvning '+trialMM(m.shift)+(extra?' · Eget prøvefelt':' · Bue '+trialMM(m.wide)+' · Midtpunkt '+trialMM(m.wide/2)+' · Avstand fra endeskap til midtlinje '+trialMM(m.axis)));
    element('p',sheet,$('k-copy').textContent+' '+Array.from(talk.children,p=>p.textContent).join(' '));
    const sketch=$('k-sketch').cloneNode(true);
    sketch.removeAttribute('id');
    sketch.style.width='145mm';
    if (!overview) sheet.append(sketch);
    if (!overview && !active.whole) element('p',sheet,'Mål fra øvre venstre hjørne på hele bordet. '+Array.from($('k-coords').children,li=>li.textContent).join(' · '));
    element('p',sheet,'Skissen er ikke i målestokk. '+$('k-stop').textContent);
    const prev=$('previous'), next=$('next');
    const last=partIndex===parts.length-1;
    const following={spisestue:'stue',stue:'kjokken',kjokken:'gang',gang:'soverom1',soverom1:'soverom2'}[room];
    prev.textContent=overview?'← Sjekkliste':first?'← Midtlinje':'← Forrige planke';
    prev.href=overview?'#ramme':first?partHash(0,'axis'):partHash(partIndex-1);
    next.textContent=overview?'Prøv '+parts[0].id+' →':!last?'Neste planke →':following?floorRooms[following]+' →':'Sluttkontroll →';
    next.href=overview?partHash(0):!last?partHash(partIndex+1):following?floorURL(following,0,'axis',preview):'#kontroll';
  }
  function printGuide(m) {
    const exposed=(m.length*m.width+m.bays.reduce((sum,bay)=>sum+bay.w*bay.d,0))/1e6;
    $('kitchen-net').textContent=m.errors.main ? 'Kontroller kjøkkenmålene i 3D.' :
      'Kjøkkenet har ca. '+fmt(exposed,3)+' m² fri flate i prøvefeltet med skapene på plass og hvitevarene ute, før spalter og uten døråpningen. Tabellen bruker hele rommet. Fyll inn eget nettoareal når du har kontrollmålt under soklene.';
    $('k-ask-details').textContent=m.errors.main?'Kontrollmål mangler. ':'Foreløpig spisestue er '+trialMM(m.diningWidth)+' × '+trialMM(m.diningLength)+', med '+trialMM(m.wall)+' dyp bue. ';
    $('k-ask-wide').textContent=trialNum(m.wide);
    $('k-ask-width').textContent=fmt(m.opening,Number.isInteger(m.opening)?0:2);
    const area = $('k-print');
    area.replaceChildren();
    element('h1',area,'Prøvelegging · Palermo 60002246');
    if(!m.errors.main && !extra) element('p',area,$('k-ask-details').textContent+'Stue '+trialMM(m.livingWidth)+' × '+trialMM(m.livingLength)+'. Forskyvning '+trialMM(m.shift)+'.');
    if (!m.errors.main) element('p',area,'Prøv først i spisestua. Merk midten av buen, ca. '+trialMM(m.wide/2)+' fra hver side. Før linjen parallelt med langveggene til balkongveggen. Prøvelegg fra balkongsiden mot stua og sjekk samtidig overgangen til kjøkkenet.');
    element('p',area,m.errors.main || `Skisse før spalter, inkl. eventuelle egne mål. ${mm(m.length)} × ${mm(m.width)}. Åpning ${mm(m.opening)}, dybde ${mm(m.reveal)}, første karm ${mm(m.jamb)}. ${m.bays.map((b,i)=>bayName[i]+' '+mm(b.w)+' × '+mm(b.d)).join(' · ')}. Kontrollmål på stedet.`);
    kitchenSteps.forEach(([title,copy,note],i) => {
      const row = element('p',area);
      element('b',row,(i+1)+'. '+title+' ');
      row.append(copy+' '+(m.error || i===4 ? note : tips(i+1,m).text));
    });
    element('p',area,'Frise er kun en prøve. Vent med kapping til BerryAlloc har bekreftet skjøten skriftlig. Se også sjekklisten.');
  }
  function draw(reset,save=false) {
    const m = measure();
    if(save) saveInputs(m);
    const group=extra?room:'main';
    m.changed=Object.entries(inputs).some(([id,el])=>id!=='shift' && (inputGroups[id]||'main')===group && el.value.trim());
    m.error=m.shiftError||m.errors[group];
    $('m-alert').hidden=!m.error;
    $('m-alert').textContent=m.error;
    m.sample = step===8 && sample;
    if (preview) m.shift=m.defaultShift;
    surveyStatus(m,room,inputs);
    const training=lesson!==null;
    if (training) {m.lesson=lesson;m.error='';}
    if(!m.error && !training && step!==10){
      $('k-title').textContent=sample?'Prøv fire par':kitchenSteps[step-1][0];
    }
    const compare=visible && step===10 && !m.error && ['axis','finished'].includes(mode);
    $('d-offset').hidden=!compare;
    $('d-base').hidden=!preview;
    findShift(compare?m:null,extra?room:null);
    if (step===12 && visible) {
      $('k-sub').textContent=preview?'Forhåndsvisning · '+trialMM(m.shift):'BerryAlloc Palermo · Fiskebein, 60002246';
      $('d-link').href=$('k-other').href=showOffset('#spisestue-1-akse');
      $('k-start').href=showOffset('#kjokken-10-1');
      $('k-link').href=showOffset('#kjokken-12');
      if (location.hash!==$('k-link').hash) history.replaceState(null,'',$('k-link').hash);
    }
    inputs.shift.placeholder=String(m.defaultShift);
    $('k-shift-note').textContent='−76 til +76 mm langs V-spissene. '+(extra?'Gjelder bare '+floorRooms[room].toLowerCase()+'.':'Gjelder spisestue, stue og kjøkken.');
    inputs.shift.closest('label').hidden=preview;
    $('m-clear-test').hidden=!preview;
    printGuide(m);
    if (!visible) return;
    const inTrial=step===10 && !m.error;
    for (const name of ['mode','part-picker','diagram','instruction']) $('k-'+name).hidden=!inTrial;
    $('p-work').hidden=!inTrial;
    $('k-advice').hidden=inTrial;
    if(!inTrial) root.classList.remove('is-overview');
    if(step===10 && !m.error) $('previous').removeAttribute('aria-disabled');
    if (inTrial) paintTrial(m);
    else if (step===10) {
      $('k-title').textContent='Kontroller målene';
      $('k-copy').textContent='';
      $('next').textContent=dining?'Mål åpningen →':'Til steg 11 →'; $('next').href=hash(dining?4:11);
      $('previous').textContent=dining?'← Sjekkliste':'← Steg 9'; $('previous').href=dining?'#ramme':hash(9);
    }
    const panel = $('k-advice'), advice=tips(step,m);
    panel.classList.toggle('warn',!!m.error || advice.warn);
    panel.textContent = m.error ? m.error + ' Visningen er satt på pause.' : advice.text;
    if(training) showExercise(lesson,returnURL);
    $('k-loading').hidden = !m.error && !!viewer;
    stage.classList.toggle('k-failed', !!m.error || loading === 'failed');
    $('k-pauses').hidden = (training?!startExercise[lesson].pauses?.length:!kitchenPauses[step] || step===8 && !sample || step===10 && mode!=='bench') || !!m.error || !viewer;
    if (m.error) {
      $('k-loading').textContent = m.error+(extra || m.shiftError?' Sjekk rommålene.':' Sjekk rommålene og kjøkkensteg 1, 4 og 5.');
      viewer?.stop(); return;
    }
    if (loading === 'failed') {
      $('k-loading').textContent = fallback;
      return;
    }
    if (viewer) viewer.show(step,m,reset);
    else if (!loading) {
      loading = import('./guides/vendor/three-r160.module.min.js').then(THREE => {
        viewer = kitchenViewer(THREE);
        draw(true);
      }).catch(() => {
        loading = 'failed';
        stage.classList.add('k-failed');
        $('k-loading').textContent = fallback;
      });
    }
  }
  function bays() {
    for (const label of $('k-recess').children) label.hidden = +label.dataset.bay !== $('k-bay').selectedIndex;
  }
  $('k-bay').onchange = () => { bays(); draw(true); };
  $('k-sample').onclick = () => {
    sample = !sample;
    open(true,false);
  };
  $('k-compare').onchange = () => {partIndex=0;if(!['axis','finished'].includes(mode))mode='room';draw(step===10,true);};
  for(const id of ['previous','next']) $(id).addEventListener('click',e=>{
    const match=e.currentTarget.hash.match(/^#(?:kjokken-10|spisestue|stue|gang|soverom[12])-(\d+)(?:-test)?$/);
    if (!match || !visible || step!==10 || !trial || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    choosePart(Number(match[1])-1);
  });
  menu.onchange = () => { location.hash = hash(+menu.value); };
  function open(active, focus) {
    root.hidden = !active;
    for(const id of ['k-link','l-link','d-link','learn-link']) $(id).removeAttribute('aria-current');
    document.body.classList.toggle('k-open',active);
    visible = active;
    if (!active) {
      focusMode(false); findShift(null);
      sample=false;
      $('k-link').removeAttribute('aria-current');
      $('d-link').removeAttribute('aria-current');
      viewer?.stop();
      return;
    }
    const current=location.hash||'#spisestue-1-akse';
    const exercise=current.match(/^#ovelse-(\d+)$/);
    lesson=exercise?Math.max(0,Math.min(startExercise.length-1,Number(exercise[1])-1)):null;
    const training=lesson!==null;
    room=current.match(/^#(spisestue|stue|gang|soverom[12])(?:-|$)/)?.[1]||'kjokken';
    roomMenu.value=room;
    dining=room==='spisestue'; living=room==='stue';extra=!!surveyFields[room];
    const path=training?'#kjokken-7':room==='kjokken'?current:current.replace('#'+room,'#kjokken-10');
    const route=path.match(/^#kjokken-(\d+)(?:-(\d+)(?:-(kapp|akse|naer|ferdig))?)?(-test)?$/);
    useShiftFor(extra?room:'main');
    // Older -test links preview the current plan's default, without
    // changing a manual setting or copying it to disconnected rooms.
    const activeShift=measure();
    preview=!extra && !!route?.[4] && (route[1]==='10'||route[1]==='12') && activeShift.shift!==activeShift.defaultShift;
    const requested=Number(route?.[1]);
    partIndex=Math.max(0,Number(route?.[2]||1)-1);
    mode=({kapp:'bench',akse:'axis',naer:'close',ferdig:'finished'})[route?.[3]]||'room';
    if (requested!==8 || step!==8) sample=false;
    step = requested>=1 && requested<=links.length ? requested : 1;
    const [title,copy,,ref] = kitchenSteps[step-1];
    if(step!==10 && !training) focusMode(false);
    root.classList.toggle('k-trial',step===10);
    root.classList.toggle('k-dining',dining);
    root.classList.toggle('exercise',training);
    $('k-heading').textContent=floorRooms[room]+' i 3D';
    $('k-pick').hidden=rail.hidden=room!=='kjokken'||training;
    $('k-mode').firstElementChild.textContent='Planke';
    $('k-other').textContent=dining?'Sjekk kjøkkenåpningen →':'Prøv fra spisestua →';
    $('k-other').href=dining?'#kjokken-12':'#spisestue-1-akse';
    $('g-lesson').hidden=!training;
    $('p-maal').hidden=training;
    $('p-measure').hidden=step!==10;
    $('p-focus').hidden=step!==10 && !training;
    roomMenu.hidden=training;
    $('k-start').hidden=step===10 || training;
    $('k-start').textContent='Planke for planke →';
    $('k-start').href='#kjokken-10';
    $('k-reference').hidden=false;
    $('k-sub').textContent='BerryAlloc Palermo · Fiskebein, 60002246';
    $('k-datum').hidden=!(step===8 && !sample || step===10);
    $('k-datum').open=step===8 && !sample;
    menu.value = step;
    $('menu').textContent = step===10?floorRooms[room]+' · Prøvefelt':'Kjøkken · ' + step + ' av ' + links.length;
    const linkId=training?'learn-link':dining?'d-link':living?'l-link':extra?null:'k-link';
    if (linkId) $(linkId).setAttribute('aria-current','page');
    if (!training && step!==10) $('k-link').href = hash(step);
    $('k-index').textContent = 'Steg ' + step + ' av ' + links.length;
    links.forEach((a,i) => {
      a.classList.toggle('passed',i+1<step);
      if (i+1===step) a.setAttribute('aria-current','step');
      else a.removeAttribute('aria-current');
    });
    $('k-title').textContent=sample ? 'Prøv fire rader' : title;
    $('k-copy').textContent=sample ? 'Legg ett A-bord og ett B-bord i hver rad. Følg spissene med en snor og sjekk at de danner en rett linje. Velg en rad for å stoppe animasjonen.' : copy;
    $('k-measures').hidden = step!==1;
    $('k-door').hidden = step!==4;
    $('k-border').hidden = ![1,4,5,8,10,12].includes(step);
    $('k-compare').parentElement.hidden = sample;
    $('k-sample').hidden = step!==8;
    $('k-sample').textContent = sample ? 'Tilbake til oversikten' : 'Se fire prøverader';
    $('k-bays').hidden = step!==5;
    bays();
    const pauses = $('k-pauses');
    if(step===10) $('k-diagram').before(pauses);
    else $('p-intro').after(pauses);
    pauses.hidden = !kitchenPauses[step] || step===8 && !sample;
    pauses.replaceChildren();
    for (const [name,at] of (training?startExercise[lesson].pauses:kitchenPauses[step]) || []) {
      const button=element('button',pauses,name);
      button.type='button';
      button.dataset.at=at;
      button.onclick=()=>viewer?.seek(at);
    }
    const refsBox = $('k-reference');
    refsBox.replaceChildren();
    if (step===2) {
      element('a',refsBox,'Klima og verktøy').href='#utstyr';
      refsBox.append(' · ');
    }
    if (step!==1) {
      element('a',refsBox,refs[ref]).href = '#'+ref;
      if (step===10 && room==='kjokken') {
        refsBox.append(' · ');
        element('a',refsBox,'Fortsett til steg 11').href=hash(11);
      }
      if (step>=6) {
        refsBox.append(' · ');
        const a = element('a',refsBox,'Manual s. '+(dining||step<=9?3:4)+' ↗');
        a.href = manual + '#page='+(dining||step<=9?3:4); a.target = '_blank'; a.rel='noopener';
      }
    }
    const prev=$('previous'), next=$('next');
    prev.hidden=false;
    prev.textContent='← Forrige steg';
    if (step>1) {prev.href=hash(step-1);prev.removeAttribute('aria-disabled');}
    else {prev.removeAttribute('href');prev.setAttribute('aria-disabled','true');}
    next.textContent = step===links.length ? 'Til sluttkontroll →' : 'Neste steg →';
    next.href = step===links.length ? '#kontroll' : hash(step+1);
    draw(true);
    if (focus) {
      $('k-title').tabIndex=-1;
      $('k-title').focus({preventScroll:true});
      window.scrollTo(0,0);
    }
  }
  try {
    const saved=localStorage.getItem(ns+'.resume');
    const {url:previous,geometry}=saved?.startsWith('{')?JSON.parse(saved):{};
    const match=previous?.match(/^#(kjokken-10|spisestue|stue|gang|soverom[12])-\d+(?:-kapp|-naer)?(-test)?$/);
    const savedRoom=surveyFields[match?.[1]]?match[1]:null;
    if (savedRoom) useShiftFor(savedRoom);
    const current=measure();
    if (savedRoom) useShiftFor();
    if(match?.[2] && !savedRoom) current.shift=current.defaultShift;
    if(match && geometry===floorKey(current,savedRoom)) {
      if(!location.hash) history.replaceState(null,'',previous);
      returnURL=previous;
    }
  }catch{storageUnavailable();}
  printGuide(measure());
  return {open};
}
