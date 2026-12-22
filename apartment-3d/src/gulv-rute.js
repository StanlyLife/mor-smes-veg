// Endpoints are diagram coordinates only. Short returns and wall thicknesses
// get their own enlarged views. The diagrams never supply measured values.
const measurementRooms = (() => {
  const field = (id, title, instruction, view, line) => ({id, title, instruction, view, line});
  const dining = (id,title,instruction,line) => field(id,title,instruction,'dining',line);
  const kitchen = (id,title,instruction,line) => field(id,title,instruction,'kitchen',line);
  const bedroom = n => {
    const big = n===1, wall = big ? 'vinduet' : 'dørveggen mot gangen';
    const left = big ? 124 : 116, right = 350-left;
    return {id:'soverom'+n, name:'Soverom '+n, fields:[
      field('bed'+n+'Width','Bredde','Se mot '+wall+'. Mål fra venstre til høyre hjørne langs hele veggen.'+
        (big?'':' Det er '+bed2Door.side/10+' cm på hver side av døra. Ta med begge listene når du måler døra.'), 'bed'+n,[left,34,right,34]),
      field('bed'+n+'Length','Lengde','Se mot '+wall+'. Følg venstre langvegg fra hjørnet ved denne veggen til motsatt hjørne.','bed'+n,[left,34,left,162])
    ]};
  };
  const bays = ['Komfyr','Oppvaskmaskin','Kjøl og frys'].flatMap((name,i)=>{
    const left = [61,104,170][i], right = [107,149,260][i];
    const front = i ? 126 : 60, back = i ? 162 : 24;
    const fields = [
      kitchen('w'+i,name+' · bredde','Mål den tomme nisjen fra side til side ved gulvet. Sjekk også bredden bakerst.',[left,front,right,front]),
      kitchen('d'+i,name+' · dybde','Mål fra linjen mellom de faste skapbeina til bakveggen i nisjen. Sjekk begge sider.',[left,front,left,back])
    ];
    if(i!==2) fields.push(kitchen('x'+i,name+' · plassering','Mål langs skaprekken fra endeskapene til den første siden av nisjen. Start på samme linje som for lengden på kjøkkenet.',[36,front,left,front]));
    return fields;
  });
  return [
    {id:'spisestue',name:'Spisestue',fields:[
      field('wide','Fri bredde i buen','Mål mellom innsiden av karmene mot stua ved gulvet. Merk midtpunktet med teip.','arch',[96,74,258,74]),
      field('wall','Dybde i buen','Følg venstre karm fra veggflaten i spisestua til veggflaten i stua. Kontroller også den andre siden.','arch',[96,74,96,116]),
      field('archLeft','Venstre vegg til buen','Se mot balkongen. Mål langs veggen fra venstre hjørne i spisestua til innsiden av venstre karm.','arch',[48,74,96,74]),
      dining('farWidth','Bredde ved buen','Mål fra langvegg til langvegg på spisestuesiden av buen. Ta med veggstykkene på begge sider av åpningen.',[119,150,231,150]),
      dining('diningWidth','Bredde ved balkongen','Mål fra hjørne til hjørne langs balkongveggen ved gulvet.',[119,34,231,34]),
      dining('diningLength','Balkong til bue','Se mot balkongen. Følg venstre langvegg rett forbi kjøkkenåpningen til hjørnet på spisestuesiden av buen.',[119,34,119,150]),
      dining('farLength','Lengde på høyre side','Se mot balkongen. Mål langs høyre vegg fra balkonghjørnet til hjørnet på spisestuesiden av buen.',[231,34,231,150]),
      dining('diag1','Diagonal fra venstre','Se mot balkongen. Mål fra venstre balkonghjørne til høyre hjørne ved buen. Bruk hjørnene i rommet, ikke karmene.',[119,34,231,150]),
      dining('diag2','Diagonal fra høyre','Se mot balkongen. Mål fra høyre balkonghjørne til venstre hjørne på spisestuesiden av buen.',[231,34,119,150])
    ]},
    {id:'kjokken',name:'Kjøkken',fields:[
      field('opening','Fri dørbredde','Stå på kjøkkenet. Mål mellom innsiden av karmene mot spisestua helt nede ved gulvet.','door',[175,68,175,141]),
      field('reveal','Dybde i døråpningen','Følg karmen fra veggflaten på kjøkkenet til veggflaten i spisestua. Sjekk også motsatt karm.','door',[175,68,219,68]),
      field('jamb','Til første karm','Mål langs veggen fra skaplinjen ved vinduet til innsiden av den nærmeste karmen.','door',[175,36,175,68]),
      kitchen('length','Lengde mellom skaprekkene','Mål langs gangen mellom skapene fra endeskapenes sokkellinje til kjøkkensiden av døråpningen.',[36,93,260,93]),
      kitchen('width','Mellom skapbeina','Ta av løse sokkelfronter. Mål mellom faste skapbein i begge ender og på midten. Kontroller eventuelle forskjeller.',[156,60,156,126]),
      field('back','Skaplinje til balkongvegg','Forleng skaplinjen ved vinduet inn i spisestua. Mål vinkelrett fra linjen til innsiden av balkongveggen.','joint',[214,67,214,32]),
      field('axis','Endeskap til midtlinje','Merk linjen gjennom midten av buen parallelt med langveggene i spisestua. Mål vinkelrett fra endeskapene til denne linjen.','joint',[32,89,247,89]),
      ...bays
    ]},
    {id:'stue',name:'Stue',fields:[
      field('livingWidth','Bredde i stua','Mål fra vegg til vegg parallelt med buen. Ta med hele bredden på stua.','living',[81,96,269,96]),
      field('livingLength','Lengde i stua','Mål langs linjen gjennom midten av buen, fra stuesiden av buen til motsatt vegg i gulvhøyde.','living',[125,36,125,156])
    ]},
    {id:'gang',name:'Entré og gang',fields:[
      field('gangWidth','Bredde i entréen','Mål hele den brede enden av L-en fra vegg til vegg.','hall',[106,161,244,161]),
      field('gangLength','Dybde i entréen','Mål fra endeveggen til det innvendige hjørnet der gangen smalner.','hall',[160,161,160,111]),
      field('hallWidth','Bredde i gangen','Mål på tvers av den smale delen mellom veggene. Sjekk også ved dørene.','hall',[160,68,244,68]),
      field('hallLength','Lengde i gangen','Mål fra det innvendige hjørnet til kortveggen mot kjøkkenet. Stopp ved veggen selv om en dør er åpen.','hall',[160,111,160,33])
    ]},
    bedroom(1), bedroom(2)
  ];
})();

function measurementMap(fieldId) {
  const field = measurementRooms.flatMap(room=>room.fields).find(f=>f.id===fieldId);
  if(!field) return '';
  const paper='var(--paper)', ink='var(--ink)', muted='var(--muted)', tint='var(--active)', accent='var(--accent)';
  const path=(d,color=muted,w=3,fill='none',dash='')=>
    `<path d="${d}" fill="${fill}" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${dash||'none'}"/>`;
  const label=(x,y,text,color=ink,size=13)=>
    `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" fill="${color}" font-size="${size}" font-weight="600">${text}</text>`;
  const floor=d=>path(d,'none',0,paper);
  const block=d=>path(d,muted,1.4,tint);
  const guide=d=>path(d,accent,1.3,'none','4 4');
  const glass=(x,y,w)=>path(`M${x} ${y}h${w}`,paper,4)+path(`M${x} ${y-2}h${w}m-${w} 4h${w}`,muted,1);
  let sketch;
  switch(field.view) {
    case 'arch':
      sketch=floor('M48 25H296V161H48Z')+path('M48 25V74M296 25V74')+
        block('M26 74H96V116H26ZM258 74H324V116H258Z')+
        guide('M177 58V133')+label(175,19,'Balkong ↑',muted)+label(175,43,'Spisestue')+label(175,151,'Stue');
      break;
    case 'dining':
      sketch=floor('M119 34H231V150H119ZM90 57H119V86H90ZM130 150H223V165H130Z')+
        path('M90 57H119V34H231V150H223V165M90 86H119V150H130V165')+
        glass(144,34,62)+label(175,12,'Balkong')+label(54,71,'Kjøkken',muted)+label(176,176,'Stue')+
        label(283,92,'Spisestue',muted);
      break;
    case 'door':
      sketch=floor('M29 36H175V68H219V25H331V166H219V141H175V157H29Z')+
        block('M175 22H219V68H175ZM175 141H219V174H175Z')+
        path('M29 36H175M29 157H175')+label(82,17,'Skap ved vindu',muted)+label(96,104,'Kjøkken')+label(280,104,'Spisestue');
      break;
    case 'kitchen':
      sketch=floor('M36 24H260V162H36Z')+block('M36 24H61V60H36ZM107 24H260V60H107ZM36 126H104V162H36ZM149 126H170V162H149Z')+
        path('M36 24V162M61 24H107M104 162H149M170 162H260V118H274M260 60V70H274')+
        guide('M61 60H107M104 126H149M170 126H260')+
        label(84,11,'Komfyr')+label(185,43,'Skap ved vindu',muted)+label(126,178,'Oppvask')+
        label(215,178,'Kjøl og frys')+label(306,93,'Spisestue',muted,12)+
        `<g transform="translate(13 93) rotate(-90)">${label(0,0,'Endeskap',muted,12)}</g>`;
      break;
    case 'joint':
      sketch=floor('M32 67H176V71H186V32H306V151H186V107H176V111H32Z')+
        path('M32 67H176V71H186V32H306V151H297V161M197 161V151H186V107H176V111H32V67')+
        block('M32 41H176V67H32ZM32 111H176V137H32Z')+
        guide('M247 32V167M176 67H247')+label(104,54,'Skap ved vindu',muted)+label(104,124,'Skap',muted)+
        label(246,12,'Balkong')+label(247,177,'Stue')+label(104,156,'Kjøkken',muted)+
        `<g transform="translate(13 89) rotate(-90)">${label(0,0,'Endeskap',muted,12)}</g>`;
      break;
    case 'living': {
      const scale=188/survey.guide.livingWidth, center=269-livingWindow.center*scale;
      sketch=floor('M81 36H269V156H81Z')+path('M90 26V36H81M81 67V156H269V36H160V26')+label(44,51,'Entré',muted,12)+
        path(`M${center-livingWindow.frame*scale/2} 151h${livingWindow.frame*scale}`,muted,2)+
        glass(center-livingWindow.width*scale/2,156,livingWindow.width*scale)+guide('M125 36V156')+label(125,12,'Spisestue')+
        label(center,178,'Vindu '+livingWindow.width/10+' cm')+label(212,66,'Stue',muted);
      break;
    }
    case 'hall':
      sketch=floor('M106 111H160V33H244V161H106Z')+path('M244 161H106V111H160V33H244V112',muted,3)+label(271,136,'Stue',muted,12)+guide('M160 111H244')+
        label(202,12,'Mot kjøkkenet')+label(200,90,'Gang',muted)+label(203,136,'Entré',muted);
      break;
    default:{
      const big=field.view==='bed1', left=big?124:116, right=350-left;
      sketch=path(`M${left} 34H${right}V162H${left}Z`,muted,3,paper)+(big?glass(143,34,64):'')+
        label(175,12,big?'Vindu':'Dørvegg mot gangen')+label(175,98,big?'Soverom 1':'Soverom 2',muted);
      if (!big) {
        const side=(right-left)*bed2Door.side/bed2Door.wall, a=left+side,b=right-side;
        sketch+=path(`M${a} 35v13M${b} 35v13`,muted,2)+
          path(`M${a} 47H${b}`,muted,1.5,tint)+
          label(a-side/2,60,bed2Door.side/10+' cm',ink,11)+label(175,60,'Dør',muted,11)+label(b+side/2,60,bed2Door.side/10+' cm',ink,11);
      }
    }
  }
  const [x,y,u,v]=field.line;
  const pin=(cx,cy,letter)=>`<circle cx="${cx}" cy="${cy}" r="11" fill="${accent}" stroke="${paper}" stroke-width="2"/>`+
    label(cx,cy,letter,'var(--on)',12);
  const segment=`M${x} ${y}L${u} ${v}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 350 190" role="img" aria-label="${field.title}. ${field.instruction}" style="display:block;width:100%;height:auto;font-family:inherit">
    <rect width="350" height="190" rx="12" fill="var(--rail)"/>
    ${sketch}${path(segment,paper,7)}${path(segment,accent,3.5)}${pin(x,y,'A')}${pin(u,v,'B')}
  </svg>`;
}
