// Independent outlines for loose trials. The survey does not yet locate
// these thresholds relative to the continuous kitchen/dining/living grid.
function extraTrial(m,room) {
  const hall=room==='gang', large=room==='soverom1';
  const width=hall ? m.gangWidth??2280 : large ? m.bed1Width??2720 : m.bed2Width??2280;
  const arm=hall ? m.hallWidth??1390 : width, bend=hall ? m.hallLength??1940 : 0;
  const length=hall ? bend+(m.gangLength??1090) : large ? m.bed1Length??4180 : m.bed2Length??2970;
  const stripe=width-arm/2;
  const local={
    axis:stripe, anchor:floorPattern.gap+(m.shift??0),
    rectangles(s) {
      // Move the internal split with the inside corner. The matching edges
      // are merged by roomParts so there is no artificial cut at the bend.
      return width===arm ? [[s,s,width-s,length-s]] : [
        [width-arm+s,s,width-s,bend+s],
        [s,bend+s,width-s,length-s]
      ];
    },
    contour([[left,top,right,bottom],foot]) {
      return foot ? [[left,top],[right,top],[right,foot[3]],[foot[0],foot[3]],[foot[0],bottom],[left,bottom]]
        : [[left,top],[right,top],[right,bottom],[left,bottom]];
    }
  };
  const layout=floorPattern.layout({width,opening:arm,jamb:width-arm,border:m.border},local);
  const parts=prepareTrialParts(roomParts(layout,'all'));
  const prefix=hall?'G-':large?'S1-':'S2-';
  for (const p of parts) p.zone=p.type==='F'?2:p.whole?0:1;
  parts.sort((p,q)=>p.zone-q.zone || p.row-q.row || Math.abs(p.col)-Math.abs(q.col) ||
    p.col-q.col || p.type.localeCompare(q.type));
  parts.forEach((p,i)=>{p.id=prefix+p.type+(i+1);});
  return {layout,parts,stripe,start:[],extra:room,width,length,arm,bend,outline:local.contour(local.rectangles(0))};
}

function extraAdvice(trial,index,m) {
  const {parts,mode,extra,width,arm,bend,length}=trial;
  const hall=extra==='gang', large=extra==='soverom1', p=parts[index];
  const wall=hall?'kortveggen mot kjøkkenet':large?'vinduet':'dørveggen mot gangen';
  const check=hall?'Bilde 1307 viser ca. 66 cm til hjørnet mot badet. Mål omrisset på gulvet og stopp på tørr side av terskelen.':
    large?'Mål begge diagonalene og merk døråpningen mot spisestua før du prøver kantene.':
    'Bilde 1303 viser ca. 80 cm fra veggen til karmen mot badet. Kontroller plasseringen ved gulvet.';
  const separate='Eget prøvefelt. Døråpninger og overganger må måles før mønsteret kan kobles til resten av boligen.';
  if (mode==='axis' || mode==='finished') {
    const dims=hall?'Gangen er '+trialMM(arm)+' × '+trialMM(bend)+', og entreen er '+trialMM(width)+' × '+trialMM(length-bend)+'.':
      'Rommet er '+trialMM(width)+' × '+trialMM(length)+' i skissen.';
    const axis='Se mot '+wall+'. Mål '+trialMM(arm/2)+' fra høyre vegg og merk en parallell linje for V-spissene.';
    const notes=[separate,check];
    if (m.border) notes.push('Frisen viser ønsket uttrykk. Avklar skjøten med BerryAlloc før du kapper.');
    return mode==='axis'?{title:'Merk midtlinjen',action:axis,notes:[dims,...notes]}:
      {title:hall?'Entré og gang':large?'Soverom 1':'Soverom 2',action:dims,notes};
  }
  const {floorMark:[x,z],along:[u,v]}=p.shape;
  const orientation=[u>.1?'mot høyre':u<-.1?'mot venstre':'',v>.1?'mot deg':v<-.1?'fra deg':''].filter(Boolean).join(' og ');
  const mark='Se mot '+wall+'. Mål '+trialMM(z)+' fra øvre høyre hjørne langs høyre vegg. Mål så '+trialMM(width-x)+' til venstre og sett gul prikk.';
  const notes=[mark,'Vend høyre ende av '+(p.whole?'planken':'malen')+' '+orientation+' med dekorsiden opp.'];
  if (index===0) notes.push(separate);
  if (index===0 || p.areas.length>1 || !p.whole && !large &&
    p.polygons.some(poly=>poly.some(([x,z])=>hall ? z<=bend+116 && x<=width-arm+116 : z<=116))) notes.push(check);
  if (p.type==='F') notes.push('Kontroller hjørnene på papp. Vent med kapping til BerryAlloc har bekreftet friseskjøten.');
  else if (!p.whole) notes.push(m.border?'Prøv malen mot den teipede innerkanten av frisen.':'Prøv malen mot 8 mm avstandskiler.');
  return {title:p.id+' · '+(p.type==='F'?'Frise':p.whole?'Hel planke':'Kappemal'),action:partMemo(p),notes};
}

function buildExtraRoom(m,api,draw) {
  const {THREE,group,mesh,box,label,dimension,frame,arrow,animate,texture}=api;
  const {part,piece,stroke,ease,grain,grainKey,palette}=draw;
  const {parts,index,mode,stripe,outline,width:w,length:h,arm,bend,extra}=m.trial;
  const finished=mode==='finished', axis=mode==='axis', close=mode==='close';
  const preview=finished || axis, active=parts[index];
  const view=active.polygons.flat(), extent=i=>view.map(v=>v[i]);
  const x0=Math.min(...extent(0)), x1=Math.max(...extent(0)), z0=Math.min(...extent(1)), z1=Math.max(...extent(1));
  const size=Math.max(315,Math.max(x1-x0,z1-z0)*1.85);
  if (close) frame([(x0+x1)/2,6,(z0+z1)/2],size,size*.82,65,-10);
  else frame([w/2,0,h/2],w+430+h*.17,h+350,finished?58:71,finished?-10:-5);
  api.approach?.(finished?-13:-5,finished?12:-9,close?.17:.08);
  if (bend) box(w-arm/2,-91,bend/2,arm,90,bend,'#beb5a3');
  box(w/2,-91,(bend+h)/2,w,90,h-bend,'#beb5a3');
  // Low cutaway. Do not imply exact door locations in the unsurveyed outline.
  for (const [i,[x,z]] of outline.entries()) {
    const [u,v]=outline[(i+1)%outline.length], dx=Math.sign(u-x), dz=Math.sign(v-z);
    const height=close?13:finished?155:65;
    // Extend outside corners once and trim the inside elbow.
    const a=outline[(i+2)%outline.length];
    const pad=dx*(a[1]-v)-dz*(a[0]-u)>0?68:-Math.min(68,Math.hypot(u-x,v-z));
    if (Math.hypot(u-x,v-z)+pad<=0) continue;
    box((x+u+dx*pad)/2+dz*34,-90,(z+v+dz*pad)/2-dx*34,
      Math.abs(u-x)+Math.abs(dx)*pad+Math.abs(dz)*68,90+height,
      Math.abs(v-z)+Math.abs(dz)*pad+Math.abs(dx)*68,'#ede3d4');
  }
  // Batch the textured pieces and seams. Draw only the merged boundary,
  // never the artificial split between the two rectangles of the hallway.
  const pos=[],uv=[],colors=[],faces=[],edges=[];
  const point=(shape,[u,v])=>shape.origin.map((n,i)=>n+u*shape.along[i]+v*shape.across[i]);
  for (const [i,p] of parts.entries()) {
    if (!preview && (i===index || i>index && p.type!=='F')) continue;
    const ghost=!preview && i>index, height=ghost?2:6;
    const seed=grainKey(p), tone=p.type==='F'?new THREE.Color('#e7be99').multiplyScalar(ghost?2.85:1.65):
      palette[seed%palette.length].color;
    const {shape}=p;
    for (const [j,poly] of p.polygons.entries()) {
      const start=pos.length/3;
      for (const [k,[x,z]] of poly.entries()) {
        pos.push(x,height,z);
        grain(uv,seed,...shape.polygons[j][k]);
        const light=finished ? 1+.4*Math.exp(-Math.abs(extra==='soverom2'?h-z:z)/1250) : 1;
        colors.push(tone.r*light,tone.g*light,tone.b*light);
        if (k>=2) faces.push(start,start+k,start+k-1);
      }
    }
    for (const edge of shape.boundary) for (const p of edge) {
      const [x,z]=point(shape,p);
      edges.push(x,height+.4,z);
    }
  }
  if (faces.length) {
    const geo=new THREE.BufferGeometry();
    for (const [name,data,n] of [['position',pos,3],['uv',uv,2],['color',colors,3]]) geo.setAttribute(name,new THREE.Float32BufferAttribute(data,n));
    geo.setIndex(faces); geo.computeVertexNormals();
    mesh(geo,new THREE.MeshStandardMaterial({map:texture,vertexColors:true,roughness:.63})).castShadow=false;
    const lines=new THREE.BufferGeometry();
    lines.setAttribute('position',new THREE.Float32BufferAttribute(edges,3));
    group.add(new THREE.LineSegments(lines,new THREE.LineBasicMaterial({color:'#251607',transparent:true,opacity:finished?.32:.65})));
  }
  if (finished) return;
  if (axis) {
    dimension([w-arm,65,0],[w,65,0],trialMM(arm),'amber');
    dimension([w,65,0],[w,65,bend||h],trialMM(bend||h),'amber').offset=[-34,0];
    if (bend) {
      dimension([0,65,h],[w,65,h],trialMM(w),'amber');
      dimension([0,65,bend],[0,65,h],trialMM(h-bend),'amber').offset=[37,0];
      if (w-arm>300) label('Bad',[.5*(w-arm),18,bend*.52],'ink');
    }
    const laser=arrow([stripe,28,100],[stripe,28,h-100]);
    animate(t=>{laser.b.z=100+(h-200)*ease(t,.02,.85);});
    return;
  }
  const body=part(), data=active.shape;
  const surface=new THREE.MeshStandardMaterial({map:texture,color:new THREE.Color('#ffe7b1').multiplyScalar(2.6),roughness:.62});
  for (const poly of active.polygons) piece(poly,active.raw,active.type==='B'?'B':'A',grainKey(active),body,surface);
  for (const seg of data.boundary) {
    const [x,z]=point(data,seg[0]),[u,v]=point(data,seg[1]);
    stroke([x,9,z],[u,9,v],data.segments.includes(seg)?'#ff6f38':'#b3ffb1',close?2.2:7,body);
  }
  const [x,z]=data.floorMark;
  for (const [k,color] of [[1.4,'#42290d'],[1,'#ffb32d']]) {
    const r=(close?6:24)*k;
    const mark=mesh(new THREE.CylinderGeometry(r,r,1,24),new THREE.MeshBasicMaterial({color}),body);
    mark.position.set(x,close?15-k:23-k,z); mark.castShadow=false;
  }
  if (!close) {
    label('0',[w,82,0],'ink');
    if (z>70) dimension([w,80,0],[w,25,z],trialMM(z),'amber').offset=[-34,0];
    if (w-x>70) dimension([w,25,z],[x,25,z],trialMM(w-x),'amber').offset=[0,z<h/2?22:-22];
    stroke([stripe,8,8],[stripe,8,h-8],'#9ef0a7',4);
  }
  animate(t=>{body.position.y=(1-ease(t,.05,.82))*(close?100:190);});
}
