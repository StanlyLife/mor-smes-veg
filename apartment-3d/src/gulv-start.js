// BerryAlloc LVT Click 5G Herringbone, 01/2026, pp. 5–6. Two complete Vs
// across an example wall. This exercise has its own numbering and no frieze.
// It must never move the apartment grid, mark a piece done or supply cut sizes.
const startExercise = [
  {
    title:'Kjenn igjen A og B',
    action:'Se på baksiden. A er svart og B er grå. Snu dekoren opp og hold den lange noten mot deg.',
    notes:['Gult viser sporet. På A fortsetter det langs høyre kortside, på B langs venstre. Se også etter bokstaven på baksiden.',
      'Øvelsen viser BerryAllocs standardstart uten frise. Numrene gjelder bare her. Sjekk bord og låser for skader og smuss.'],
    pauses:[['Bakside',0],['Langnot',.68],['Kortnot',1]]
  },
  {
    title:'Legg A1 i 45°',
    action:'Se mot startveggen. La A1 peke skrått mot høyre og mot deg. Mål 45° fra en linje parallelt med veggen.',
    notes:['Begge gule spor vender ut mot det åpne gulvet. Legg bordet flatt med plass til å bygge feltet og flytte det senere.',
      'Her øver du på en rett vegg. I spisestua må du også sjekke linjen gjennom buen og overgangen til kjøkkenet.'],
    pauses:[['Retning',.27],['45°',.7],['Kontroller',1]]
  },
  {
    title:'Vinkle B2 inn mot A1',
    action:'Hold A1 i ro. Sett langsiden på B2 inn i noten på kortenden av A1. Rett inn hjørnet ved den gule skjøten og senk B2.',
    notes:['Langsidene skal stå 90° på hverandre. Se etter en tett, plan skjøt. Vinklingen i animasjonen er illustrerende.',
      'Hvis det butter, stopp og sjekk bordtype, hjørne og spor. Ikke slå på låsen.'],
    pauses:[['Før inn',.28],['Sjekk hjørnet',.45],['Senk',1]]
  },
  {
    title:'Stabiliser V-en med A3',
    action:'Legg A3 til venstre, parallelt med A1. Før langsiden inn langs A1 og kortenden av B2. Rett inn spissen og senk bordet.',
    notes:['Følg den gule skjøten helt ut til spissen. Kontroller med fingeren at de tre bordene ligger i flukt.',
      'Må en låst kortende åpnes, bruk 5G-pinnen som vist på side 8 i anvisningen. Ikke brekk bordene fra hverandre.'],
    pauses:[['Vinkle inn',.31],['Sjekk spissen',.45],['Senk',1]]
  },
  {
    title:'Bygg videre mot høyre',
    action:'Sett neste A mot den frie enden av B2. Legg til B og deretter en ny A som støtter V-en.',
    notes:['Start og avslutt med en hel V. Her ser du to V-er langs veggen. Antallet avhenger av bredden på startfeltet.',
      'A3 og det siste A-bordet er allerede starten på rad to.'],
    pauses:[['A4',.31],['B5',.64],['A6',1]]
  },
  {
    title:'Fullfør rad to med B',
    action:'Legg B-bordene langs de to høyre armene i V-ene. Før hver langside inn, rett inn kortenden og senk.',
    notes:['Bordene følger de samme to V-ene som i første rad. Sjekk at kortendene er helt nede før du går videre.'],
    pauses:[['Første B',.47],['Andre B',1]]
  },
  {
    title:'Legg rad tre',
    action:'Legg en serie A-bord langs venstre arm av hver V. Fortsett med en serie B-bord langs høyre arm.',
    notes:['Sjekk at hvert A-bord ligger parallelt med A-bordet i forrige rad. Gjør det samme med B. Stopp ved åpne skjøter eller høydeforskjeller.'],
    pauses:[['A-bord',.49],['B-bord',1]]
  },
  {
    title:'Bygg ferdig rad fire',
    action:'Gjenta med A-bordene først og deretter B-bordene. Bygg minst fire rader før du sentrerer feltet.',
    notes:['Legg en snor langs de fremste spissene. Begge skal treffe samme rette linje. Sjekk at feltet holder seg samlet.'],
    pauses:[['A-bord',.49],['B-bord',.94],['Rett linje',1]]
  },
  {
    title:'Sentrer hele feltet',
    action:'Finn midten av startveggen og midten mellom ytterkantene av feltet. Rett merkene inn og skyv feltet samlet mot veggen.',
    notes:['I dette eksemplet blir avstanden til sideveggene lik. Midten av feltet behøver ikke å ligge på en V-spiss.',
      'I boligen ønsker du spissene midt i buen. Prøv dette løst og få startretning og frise avklart før du kapper.'],
    pauses:[['Midtmerker',.15],['Sentrer',.56],['Skyv frem',1]]
  },
  {
    title:'Merk og teip startkappet',
    action:'Ved standard avslutning uten frise måler du fra startveggen til innerhjørnet i første V. Overfør samme avstand flere steder og trekk en parallell strek over hele feltet.',
    notes:['Kontroller streken med en rett kant. Teip sammen bordene på begge sider. Rødt markerer snittet, og avkappet ligger mot veggen.',
      'Bruk bare mål fra eget felt. Denne streken gjelder ikke for frisen i spisestua.'],
    pauses:[['Mål',.25],['Merk',.64],['Teip',1]]
  },
  {
    title:'Prøv mot 8 mm-klossene',
    action:'Uten frise støtter du begge sider av feltet på klosser med fri sagbane. Kapp på avkappssiden av merket. Fjern avkappet og skyv feltet samlet mot avstandsklossene.',
    notes:['Bruk verneutstyr og skarpt blad. Sag fra dekorsiden med håndsag eller fra baksiden med stikksag. Her vises resultatet av snittet.',
      'Kontroller 8 mm klaring til faste kanter. Vent med alle kapp mot frisen til BerryAlloc har bekreftet en løsning.'],
    pauses:[['Avkapp',.2],['Kontroller kant',.56],['8 mm',1]]
  }
];

function buildStartExercise(m,api,draw) {
  const {THREE,box,label,arrow,frame,animate,tube}=api;
  const {part,piece,outline,stroke,ease}=draw;
  const {L,W,board,clip,cut,pitch,period,gap}=floorPattern;
  const step=m.lesson, amber='#ffba47', mint='#a2fac1', red='#ff6436';
  const point=([x,z],h=10)=>[x,h,z];
  const line=(a,b,parent,color=amber,r=3.5)=>stroke(point(a),point(b),color,r,parent);
  const base='#c2baab', wall='#eee3d6';
  if (step===0) {
    frame([0,0,0],810,554,61,-6);
    box(0,-29,0,810,28,535,base);
    const raw=[[-L/2,-W/2],[L/2,-W/2],[L/2,W/2],[-L/2,W/2]];
    for (const [i,type] of ['A','B'].entries()) {
      const body=part(), end=(i? -1:1)*L/2;
      piece(raw,raw,'A',i+1,body);
      box(0,-.1,0,L,1,W,i?'#a6a7a5':'#1c1e21',body);
      const long=line(raw[3],raw[2],body), short=line([end,-W/2],[end,W/2],body);
      const name=label('',[0,0,0],'amber',body);
      animate(t=>{
        const u=ease(t,.13+i*.09,.56+i*.09);
        body.position.set(0,72*Math.sin(u*Math.PI)+(1-u)*7,(i-.5)*218);
        body.rotation.x=Math.PI*(1-u);
        long.visible=u>.88;
        short.visible=t>.72;
        name.el.textContent=type+' · '+(t>.72?(i?'Venstre':'Høyre'):u<.5?(i?'Grå':'Svart'):'Langnot');
      });
    }
    label('Mot deg',[0,10,237],'ink');
    return;
  }

  // These are full-size Palermo boards on the same lattice as the apartment.
  // The first three boards are the left V plus its supporting A. Extend that
  // sequence to the right, fill the second B row, then alternate A/B series.
  const order=[
    ['A',0,0],['B',0,0],['A',0,1],['A',1,0],['B',1,0],['A',1,1],
    ['B',0,1],['B',1,1],['A',0,2],['A',1,2],['B',0,2],['B',1,2],
    ['A',0,3],['A',1,3],['B',0,3],['B',1,3]
  ];
  const counts=[0,1,2,3,6,8,12,16,16,16,16];
  const left=-pitch/2, right=2*period, middle=(left+right)/2, front=cut+4*pitch;
  const stage=part(), kept=part(stage), removed=part(stage);
  const wide=step>=4, wallZ=-44, tableWidth=right-left+410;
  const focus=step===1?208:step===3?343:cut;
  const depth=step===10?380:step===9?440:step>=7?521:365;
  const floorX=wide?middle:focus, floorW=wide?tableWidth:1180;
  frame([floorX,0,wide?depth:step===3?336:246],
    wide?tableWidth+100:step===1?852:1140,wide?1480:step===3?874:817,
    step===2||step===3?48:step===9?76:63,step===2?-14:step===3?11:-4);
  api.approach?.(step===2?13:-6,10,.09);
  box(floorX,-46,wallZ+645,floorW,45,1460,base);
  box(floorX,-1,wallZ-41,floorW,104,82,wall);
  if (wide) {
    for (const s of [-1,1]) box(middle+s*(tableWidth-54)/2,0,wallZ+677,54,69,1354,wall);
  }
  if (step<=7) label('Startvegg',[floorX,82,wallZ-34],'ink');
  if (step===1) {
    const arc=Array.from({length:23},(_,i)=>[194*Math.cos(i*Math.PI/88),10,194*Math.sin(i*Math.PI/88)]);
    tube(arc,3.1,amber);
    line([0,0],[450,0],stage,amber,2.2);
    label('45°',[235,22,95],'amber');
    arrow([13,13,281],[13,13,484]);
    label('Leggeretning',[13,13,530]);
  }
  const prev=counts[step-1], count=counts[step];
  for (let i=0;i<count;i++) {
    const [type,col,row]=order[i], raw=board(type,col,row);
    const render=(points,parent,shade)=>{
      if (points.length<3) return;
      const face=piece(points,raw,type,i,parent,shade);
      outline(points,parent);
      return face;
    };
    if (step===10) {
      render(clip(raw,[left-1,cut,right+1,front+1]),kept);
      render(clip(raw,[left-1,-1,right+1,cut]),removed,'#c47350');
      continue;
    }
    if (i<prev) {
      render(raw,kept);
      if (step<=3) label(type+(i+1),point(raw[0].map((v,j)=>(v+raw[2][j])/2)), 'ink',kept);
      continue;
    }
    const hinge=part(kept), body=part(hinge);
    const face=render(raw,body);
    face.castShadow=true;
    // New A at the far side of B2 (A4) pivots on its opposite long edge.
    // All B planks contact along vertices 3–0. All other A planks use 0–1.
    const a=type==='A', far=i===3, contact=a?(far?3:0):3;
    const pivot=new THREE.Vector3(...point(raw[contact],3));
    const axis=new THREE.Vector3(1,0,a?1:-1).normalize();
    body.position.copy(pivot).negate();
    const groove=line(raw[a?3:1],raw[2],body);
    const end=line(raw[a?1:3],raw[2],body);
    const joint=(()=>{
      if (i===0) return null;
      const outer=far || row===0;
      const [x,z]=raw[contact], dir=a?1:-1;
      const target=[x+(outer?pitch/2:cut),z+dir*(outer?pitch/2:cut)];
      return line([x,z],target,body,amber,wide?6:4.5);
    })();
    const center=raw[0].map((v,j)=>(v+raw[2][j])/2);
    const tag=label(type+(i+1),point(center,15),'amber',body);
    animate(t=>{
      const k=Math.max(0,Math.min(1,t*(count-prev)-(i-prev)));
      const fly=1-ease(k,.03,.41), fold=1-ease(k,.46,.91);
      hinge.visible=i===prev||k>0;
      hinge.position.copy(pivot);
      if (i===0) {
        hinge.rotation.y=.55*(1-ease(k,.04,.67));
        hinge.position.y+=56*(1-ease(k,.52,.8));
      } else {
        hinge.position.x+=(a?-1:1)*(far?-1:1)*fly*49;
        hinge.position.y+=fly*23;
        hinge.position.z+=(far?-1:1)*fly*49;
        hinge.quaternion.setFromAxisAngle(axis,(far?1:-1)*.52*fold);
      }
      tag.visible=hinge.visible && (step<=3||k<1||i===count-1);
      groove.visible=end.visible=i===0||k<.42;
      if (joint) joint.visible=k>.41&&(step<=3||k<1||i===count-1);
    });
  }
  if (step===2 || step===3) {
    const [x,z]=board('A',0,0)[1], d=45;
    line([x-d,z-d],[x,z-2*d],stage,mint,2.4);
    line([x,z-2*d],[x+d,z-d],stage,mint,2.4);
    label('90°',[x,14,z-148]);
  }
  if (step===7) {
    const cord=line([left-30,front],[right+30,front],stage,mint,4);
    const check=label('Rad 4',[middle,16,front+90]);
    animate(t=>{cord.visible=check.visible=t>.94;});
  }
  if (step===8) {
    const mid=line([middle,wallZ],[middle,front+178],undefined,mint,4);
    const field=line([middle,0],[middle,front+10],stage,amber,4);
    field.position.y=6;
    label('Midt på veggen',[middle,85,wallZ-23]);
    label('Midt i feltet',[middle,20,front+76],'amber',stage);
    animate(t=>{
      stage.position.x=112*(1-ease(t,.15,.55));
      stage.position.z=128*(1-ease(t,.58,.98));
      mid.visible=t>.04;
    });
  }
  if (step===9) {
    const x=cut, reach=cut-wallZ;
    const tape=part();
    box(x,13,wallZ+reach/2,24,3,reach,'#ffd344',tape);
    for (let i=0;i<reach;i+=20) box(x-7,16,wallZ+i,i%100?8:16,1,2,'#261810',tape);
    box(x,10,cut+29,63,49,58,'#34433d',tape);
    const lineX=left-10, span=right-left+20;
    const pencil=part();
    box(0,0,0,6,17,6,'#282321',pencil);
    box(0,17,0,17,136,16,'#e6a928',pencil);
    pencil.rotation.z=-.38;
    const guide=box(middle,10,cut,span,4,10,new THREE.MeshBasicMaterial({color:red}));
    const strips=[-1,1].map(s=>box(middle,8,cut+s*34,span,2,34,'#ffda79'));
    const tag=label('Mål fra veggen',[x,29,cut/2],'amber');
    animate(t=>{
      tape.visible=t<.31;
      const k=ease(t,.31,.64);
      pencil.position.set(lineX+k*span,13,cut);
      pencil.visible=t>=.31&&t<=.65;
      guide.scale.x=Math.max(.001,k);
      guide.position.x=lineX+k*span/2;
      const f=ease(t,.67,.98);
      for (const strip of strips) {
        strip.scale.x=Math.max(.001,f);
        strip.position.x=lineX+f*span/2;
      }
      tag.el.textContent=t<.31?'Mål fra veggen':t<.66?'Parallelt med veggen':'Teip på begge sider';
    });
  }
  if (step===10) {
    for (const x of [cut,cut+period]) box(x,0,wallZ+gap/2,78,43,gap,amber);
    const tag=label('Avkapp',[middle,19,164],'amber');
    animate(t=>{
      removed.position.y=186*ease(t,.13,.52);
      removed.visible=t<.52;
      kept.position.z=(wallZ+gap-cut)*ease(t,.58,.95);
      tag.el.textContent=t<.52?'Avkapp':t<.76?'Kontroller snittet':'8 mm klaring';
      tag.a.set(t<.52?middle:cut,32,t<.52?164:cut+kept.position.z);
    });
  }
}
