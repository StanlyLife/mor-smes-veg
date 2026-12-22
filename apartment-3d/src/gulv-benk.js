// Split a rectangle around the convex fragments retained by the measured plan.
// This keeps the actual offcuts separate from the piece, even at a stepped jamb.
function plankWaste(shape) {
  const {length:L,width:W,polygons}=shape;
  let result=[[[0,0],[L,0],[L,W],[0,W]]];
  for (const mask of polygons) {
    const rest=[];
    for (let poly of result) {
      for (let i=0;i<mask.length && poly.length>=3;i++) {
        const [x,z]=mask[i], [u,v]=mask[(i+1)%mask.length];
        const distance=([a,b])=>(u-x)*(b-z)-(v-z)*(a-x);
        const keep=[], waste=[];
        let p=poly.at(-1);
        for (const q of poly) {
          const a=distance(p), b=distance(q);
          if ((a>1e-6 && b< -1e-6) || (b>1e-6 && a< -1e-6)) {
            const point=p.map((t,k)=>t+(q[k]-t)*a/(a-b));
            keep.push(point);
            waste.push(point);
          }
          if (b>=-1e-6) keep.push(q);
          if (b<=1e-6) waste.push(q);
          p=q;
        }
        if (waste.length>=3 && waste.some(q=>distance(q)<-1e-6)) rest.push(waste);
        poly=keep;
      }
    }
    result=rest;
  }
  return result;
}

function buildTrialScene(m,api,draw) {
  const {THREE,group,mesh,box,label,dimension,frame,arrow,animate,texture}=api;
  const {part,piece,stroke,ease,room,diningFloor,livingFloor,plan,grainKey,grain,palette}=draw;
  const {parts,index,layout,stripe,mode,dining,living}=m.trial;
  if (m.trial.extra && mode!=='bench') return buildExtraRoom(m,api,draw);
  if (mode==='finished') {
    room(true);
    diningFloor();
    livingFloor();
    draw.herringbone();
    draw.fullFrame();
    return;
  }
  const active=parts[index], data=active.shape;
  const {left,right,archZ,archMid,livingZ,livingLeft,livingRight,endZ,balcony}=plan;
  const diningWidth=right-left;
  const key=grainKey(active);
  const {origin,along,across,segments,boundary,length:L,width:W}=data;
  const ink='#2b2019', mint='#a9f5b5', amber='#ffad39';
  const world=([u,v])=>origin.map((x,i)=>x+u*along[i]+v*across[i]);
  const mat=(color,k)=>new THREE.MeshStandardMaterial({map:texture,roughness:.67,color:new THREE.Color(color).multiplyScalar(k)});
  function dot([x,z],y,r,parent=group) {
    for (const [size,color,dy] of [[r*1.42,ink,0],[r,amber,1]]) {
      const mark=mesh(new THREE.CylinderGeometry(size,size,1,28),new THREE.MeshBasicMaterial({color}),parent);
      mark.position.set(x,y+dy,z); mark.castShadow=false;
    }
  }
  function trace(a,b,h,color,r,node) {
    return stroke([a[0],h,a[1]],[b[0],h,b[1]],color,r,node);
  }
  function ticks(x,y,z,length,spacing,width,parent) {
    const lines=[];
    for(let i=0;i*spacing<=length;i++) {
      const u=x+i*spacing;
      lines.push(u,y,z,u,y,z-width*(i%10===0 ? 1 : i%5===0 ? .72 : .35));
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));
    parent.add(new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:ink})));
  }
  function tapeMeasure(a,b,at) {
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (length<1) return;
    const tape=part(), blade=part(tape), reel=part(tape);
    tape.position.set(a[0],13,a[1]);
    tape.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);
    box(length/2,0,0,length,2,24,'#ffcb57',blade);
    ticks(0,2.8,11,length,10,21,blade);
    box(0,-8,0,4,13,26,'#3c3f3e',tape);
    box(37,-3,0,76,62,44,'#303337',reel);
    box(38,3,0,77,51,46,'#d8882b',reel);
    box(45,54,0,27,6,40,'#181c1c',reel);
    animate(t=>{
      const k=ease(t,at,at+.22);
      tape.visible=t>=at && t<at+.32;
      blade.scale.x=Math.max(k,.001);
      reel.position.x=k*length;
      tape.position.y=13+ease(t,at+.26,at+.32)*45;
    });
  }
  if (mode==='bench') {
    // Local u to the right, v toward the viewer, decor up for A and B alike.
    const base=[[0,0],[L,0],[L,W],[0,W]], keep=part(), off=part(), marks=part();
    frame([L/2,0,W/2],805,414,64,-5);
    api.approach?.(-9,-6,.06);
    box(L/2,-48,W/2,822,46,358,'#6b655b');
    box(L/2,-3,W/2,820,3,356,'#68716a');
    const rule=part();
    box(L/2,0,-15,L,5,27,'#efe1bf',rule);
    box(-13,0,W/2-14,24,6,W+29,'#bfcac5',rule);
    ticks(0,5.4,-2,L,5,25,rule);
    const cross=part(rule);
    cross.rotation.y=-Math.PI/2;
    ticks(0,6.5,2,W,5,23,cross);
    cross.position.x=-25;
    const stock=mat('#85dcb6',1.45), scrap=mat('#ff9674',1.56);
    stock.emissive.set('#498865');
    scrap.emissive.set('#bc5e40');
    for (const poly of data.polygons) piece(poly,base,'A',key,keep,stock);
    for (const poly of plankWaste(data)) {
      piece(poly,base,'A',key,off,scrap);
      const x=poly.reduce((u,p)=>u+p[0],0)/poly.length;
      const y=poly.reduce((u,p)=>u+p[1],0)/poly.length;
      const inset=Math.min(...poly.map(([u,v],i)=>{
        const [a,b]=poly[(i+1)%poly.length];
        return Math.abs((x-u)*(b-v)-(y-v)*(a-u))/Math.max(.001,Math.hypot(a-u,b-v));
      }));
      if (inset>15) for(const sign of [1,-1]) {
        const r=Math.min(16,inset*.58);
        trace([x-r,y-r*sign],[x+r,y+r*sign],7.3,'#7b321d',1.6,off);
      }
    }
    const guides=part(off);
    for (let i=0;i<4;i++) trace(base[i],base[(i+1)%4],6.8,ink,.83,guides);
    dot(data.mark,14,7,keep);
    const pen=part(), cursor=part();
    dot([0,0],0,4.7,cursor);
    box(0,6,0,8,93,8,'#fac464',pen);
    box(0,0,0,3,8,3,'#342a1c',pen);
    pen.rotation.z=-.36;
    const lines=segments.map(([p,q])=>{
      const a=new THREE.Vector3(p[0],10,p[1]),b=new THREE.Vector3(q[0],10,q[1]);
      const line=mesh(new THREE.CylinderGeometry(1.6,1.6,1,10),new THREE.MeshBasicMaterial({color:'#ff6333'}),marks);
      line.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());
      const seam=mesh(new THREE.CylinderGeometry(3.1,3.1,1,10),new THREE.MeshBasicMaterial({color:ink}),off);
      seam.quaternion.copy(line.quaternion);
      return {a,b,line,seam};
    });
    const caption=label('Dekorside opp',[L/2,11,-65],'ink');
    label(active.whole?'Hel planke':active.angle+' · Behold grønt',[L/2,10,W+114]);
    animate(t=>{
      const lift=ease(t,.76,1);
      pen.visible=lines.length>0 && t<=.34;
      cursor.visible=lines.length>0 && t>=.36 && t<=.75;
      rule.position.z=-35*ease(t,.34,.41);
      rule.position.x=-35*ease(t,.34,.41);
      keep.position.y=marks.position.y=lift*58;
      off.position.y=0;
      guides.visible=lift<.05;
      off.position.z=lift*84;
      caption.el.textContent=active.whole?'Dekorside opp':lift>0?'Kontroller formen':t>.36?'Snitt langs streken':'Merk på malen · dekorside opp';
      const phase=t/.34*lines.length;
      for (const [i,{line,seam,a,b}] of lines.entries()) {
        const k=Math.max(0,Math.min(1,phase-i));
        const p=a.clone().lerp(b,k);
        line.visible=k>0;line.scale.y=k*a.distanceTo(b);
        line.position.copy(a).lerp(p,.5);
        if (phase>=i && phase<=i+1) pen.position.copy(p);
        const cut=Math.max(0,Math.min(1,(t-.36)/.39*lines.length-i));
        if (i===Math.min(lines.length-1,Math.floor((t-.36)/.39*lines.length))) cursor.position.copy(a).lerp(b,cut);
        seam.visible=cut>0;seam.scale.y=cut*a.distanceTo(b);
        seam.position.copy(a).lerp(b,cut/2);
        seam.position.y=8;
      }
    });
    return;
  }

  const overview=mode==='axis', close=mode==='close';
  room(overview);
  if (overview || dining || living || active.areas.includes(4) || active.areas.includes(5)) diningFloor();
  const extent=living?endZ:Math.min(endZ,livingZ+900);
  if (overview || dining || living) livingFloor(extent);
  if (overview) {
    draw.herringbone(undefined,[-survey.guide.endDepth,Math.min(-800,balcony),livingRight,extent]);
    if (living) draw.fullFrame();
    else {
      const top=Math.min(-800,balcony);
      frame([(livingRight-670)/2,90,(top+extent)/2-150],livingRight+1230,extent-top+1140,72,-4);
      api.approach?.(-4,-8,.05);
    }
    const z=m.jamb+m.opening*.5;
    const laser=part();
    laser.position.set(m.axis,7,balcony+105);
    box(0,0,0,126,90,104,'#172321',laser);
    box(0,47,0,111,73,93,'#44705a',laser);
    box(0,84,48,62,27,13,'#afffb1',laser);
    const beam=arrow([m.axis,25,balcony+155],[m.axis,25,extent-120]);
    const line=box(m.axis,11,0,32,2,1,new THREE.MeshBasicMaterial({color:'#7bff97',transparent:true,opacity:.46}));
    line.castShadow=false;
    animate(t=>{
      const length=(extent-275-balcony)*(.01+.99*ease(t,.13,.88));
      beam.b.z=balcony+155+length;
      line.scale.z=length;
      line.position.z=balcony+155+length/2;
    });
    if (dining || living) {
      // Centre of the arch and centre of the balcony door are distinct.
      const mid=[m.axis,55,archMid];
      for (const sign of [-1,1]) {
        const jamb=[m.axis+sign*m.wide/2,55,archMid];
        dimension(jamb,mid,trialMM(m.wide/2),'amber').offset=[sign*46,-19];
        dot([jamb[0],archMid],65,32);
      }
      label('Balkong',[m.axis+710,220,balcony],'ink');
      label('Kjøkken',[m.length/2,60,m.width/2],'ink');
      label('Spisestue',[m.axis+890,80,(balcony+archZ)/2],'ink');
      label('Stue',[m.axis+1180,70,(livingZ+extent)/2],'ink');
      dot([m.axis,archMid],65,66);
    } else {
      const run=dimension([stripe,75,z],[m.axis,75,z],trialMM(m.axis-stripe),'amber');
      run.fraction=.6;
      arrow([stripe,24,0],[stripe,24,m.width]);
      label('Kjøkken',[stripe-600,65,-300],'ink');
      label('Stue',[m.axis+1160,70,livingZ+440],'ink');
      label('½ bue · '+trialMM(m.wide*.5),[m.axis-2580,70,archMid]);
      arrow([m.axis-2580,70,archMid],[m.axis,70,archMid]).ends=0;
      const stripeLine=trace([stripe,z],[m.axis,z],14,amber,7);
      animate(t=>{stripeLine.visible=t>.34;});
    }
  } else {
    const [xmin,zmin,xmax,zmax]=[0,1,0,1].map((v,i)=>(i<2?Math.min:Math.max)(...active.polygons.flat().map(a=>a[v])));
    const cx=(xmin+xmax)/2,cz=(zmin+zmax)/2;
    const reach=active.areas.includes(4)?820:180;
    if (close) {
      const size=Math.max(250,Math.max(xmax-xmin,zmax-zmin)*1.99);
      frame([cx,6,cz],size,size*.76,62,-12);
      api.approach?.(-6,12,.45);
    } else if (living) {
      const x=Math.max(livingLeft+810,Math.min(cx,livingRight-810));
      const z=Math.max(livingZ+90,Math.min(cz,endZ-710));
      frame([x,0,z],3060,2230,65,-6);
    } else if (dining) {
      const startZone=active.zone<2, door=active.areas.includes(4);
      if (startZone) frame([active.zone===0?stripe-50:cx,0,735+balcony],active.zone===0?2520:2610,1930,65,-6);
      else if (door) frame([left,0,layout.doorCenter],3020,2100,63,-9);
      else if (active.areas.includes(6)) frame([stripe,0,archMid],Math.max(m.wide+920,3100),2100,68,-5);
      else frame([(left+right)/2,0,Math.max(690+balcony,Math.min(cz,archZ-70))],diningWidth+660,2200,63,-7);
    } else {
      frame([(m.length+reach-715)/2,0,m.width/2],m.length+reach+1000,m.width+1890,63,-7);
    }
    if (!close) api.approach?.(-3,5,.09);
    // A single indexed mesh for laid pieces. The pale border is only a template.
    const pos=[],uv=[],colors=[],faces=[],edges=[],sides=[];
    for (const [i,p] of parts.entries()) {
      if (i===index || (i>index && p.type!=='F')) continue;
      const ghost=i>index;
      const seed=grainKey(p);
      const col=ghost?new THREE.Color('#f9db92').multiplyScalar(3):palette[seed%palette.length].color;
      for (const poly of p.polygons) {
        const start=pos.length/3;
        for(const [j,[x,z]] of poly.entries()) {
          const {along,across,origin}=p.shape, dx=x-origin[0],dz=z-origin[1];
          pos.push(x,ghost?2:6,z); colors.push(col.r,col.g,col.b);
          grain(uv,seed,along[0]*dx+along[1]*dz,across[0]*dx+across[1]*dz);
          if(j>=2)faces.push(start,start+j,start+j-1);
        }
      }
      for (const e of p.shape.boundary) {
        const [[x,z],[a,b]]=e.map(([u,v])=>p.shape.origin.map((n,k)=>n+u*p.shape.along[k]+v*p.shape.across[k]));
        edges.push(x,ghost?2.6:6.6,z,a,ghost?2.6:6.6,b);
        if (!ghost) sides.push(x,6,z,x,0,z,a,0,b,x,6,z,a,0,b,a,6,b);
      }
    }
    const geo=new THREE.BufferGeometry();
    for (const [name,values,size] of [['position',pos,3],['uv',uv,2],['color',colors,3]]) geo.setAttribute(name,new THREE.Float32BufferAttribute(values,size));
    geo.setIndex(faces);geo.computeVertexNormals();
    if (faces.length) mesh(geo,new THREE.MeshStandardMaterial({map:texture,vertexColors:true,roughness:.73})).castShadow=false;
    if (edges.length) {
      const lines=new THREE.BufferGeometry();
      lines.setAttribute('position',new THREE.Float32BufferAttribute(edges,3));
      group.add(new THREE.LineSegments(lines,new THREE.LineBasicMaterial({color:ink,transparent:true,opacity:.57})));
    }
    if (sides.length) {
      const rim=new THREE.BufferGeometry();
      rim.setAttribute('position',new THREE.Float32BufferAttribute(sides,3));
      rim.computeVertexNormals();
      mesh(rim,new THREE.MeshStandardMaterial({color:'#452e21',side:THREE.DoubleSide})).castShadow=false;
    }
    if (living && !close) {
      const z=Math.max(livingZ+90,Math.min(cz,endZ-710));
      if (Math.abs(cx-stripe)<1140) arrow([stripe,26,z-780],[stripe,26,Math.min(endZ-35,z+780)]);
      if (active.areas.includes(8)) label('Åpent mot entré',[livingLeft,65,livingZ+450],'ink');
      label('Mot buen',[cx+360,74,z-765],'ink');
      label('Mot vinduet',[cx-355,74,z+750],'ink');
    } else if (dining && !close) {
      if (active.zone<2) {
        label('Balkongvegg',[stripe+760,150,balcony],'ink');
        label('Mot stua',[stripe+590,24,1400+balcony],'ink');
        if (index===0 && m.trial.start.length) {
          const [x,z]=data.floorMark;
          dimension([x,25,z],[stripe,25,z],trialMM(stripe-x),'amber').offset=[8,-19];
          dimension([x,25,balcony],[x,25,z],trialMM(z-balcony),'amber').offset=[-49,0];
          tapeMeasure([stripe,z],[x,z],0);
          tapeMeasure([x,balcony],[x,z],.32);
          for (const dx of [-320,320]) box(stripe+dx,0,balcony+4,71,38,8,amber);
        }
      } else if (active.areas.includes(4)) {
        label('Spisestue',[m.length+740,65,layout.doorCenter+450],'ink');
        label('Kjøkken',[m.length-720,65,layout.doorCenter],'ink');
      } else if (active.areas.includes(6)) {
        label('Spisestue',[stripe+(cx<stripe?650:-650),60,archZ-610],'ink');
        label('Stue',[stripe+(cx<stripe?660:-660),60,livingZ+550],'ink');
      }
      if (!active.areas.includes(4)) {
        const z=active.zone<2?730+balcony:Math.max(690+balcony,Math.min(cz,archZ-70));
        arrow([stripe,25,Math.max(balcony+20,z-860)],[stripe,25,z+815]);
      }
    } else if (!close) {
      label('Vindu',[m.length*.64,110,-335],'ink');
      label('Vask',[430,104,m.width+300],'ink');
      label('Spisestue',[m.length+165,100,active.areas.includes(4)?-300:layout.doorCenter],'ink');
      if (index===0 && m.trial.start.length) {
        const [x,z]=origin;
        dimension([0,18,0],[x,18,0],trialMM(x),'amber').offset=[0,-17];
        dimension([x,18,0],[x,18,z],trialMM(z),'amber').offset=[-47,16];
        label('0',[0,18,0],'ink').offset=[-12,12];
        tapeMeasure([0,0],[x,0],0);
        tapeMeasure([x,0],[x,z],.32);
      }
      if (index<4) arrow([stripe,15,-12],[stripe,15,m.width]);
    }
    if (close && index<m.trial.start?.length) {
      trace([stripe,dining?balcony:living?archZ:0],[stripe,dining?archZ:living?endZ:m.width],8,mint,2);
    }
    if (!close && index>0 && !dining) {
      const point=label(active.id,[cx,82,cz-412],'mint');
      const pin=arrow([cx,82,cz-412],[cx,14,cz]);
      animate(t=>{pin.visible=point.visible=t>.45;});
    }
  }
  // Lower each loose template independently; no synthetic click or reverse joint.
  const carrier=part(),body=part(carrier);
  const [mx,mz]=data.floorMark;
  body.position.set(-mx,0,-mz);
  const oak=mat('#ffebba',2.78);
  for (const poly of active.polygons) piece(poly,active.raw,active.type==='F'?'A':active.type,key,body,oak).castShadow=true;
  const r=Math.min(close?2.4:5.6,Math.max(.65,active.short*.09));
  for (const seg of boundary) {
    const isCut=segments.includes(seg);
    if (!overview) trace(world(seg[0]),world(seg[1]),7,ink,r*1.56,body);
    trace(world(seg[0]),world(seg[1]),7+r,isCut?'#ff7243':mint,r,body);
  }
  if (!overview) dot(data.floorMark,close?17:29,close?Math.min(7,r*4):Math.min(26,r*5),body);
  animate(t=>{
    const measured=index===0 && !close && !overview && !living && m.trial.start?.length;
    const k=1-ease(t,measured ? .57 : .03,.92);
    carrier.visible=!measured || t>.60;
    carrier.rotation.y=overview?0:k*.085;
    carrier.position.set(mx,k*(close?94:160)+(overview?5:0),mz);
  });
}
