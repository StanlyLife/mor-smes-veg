function buildFloorStep(step, m, api) {
  const {THREE,group,mesh,box,tube,label,arrow,dimension,frame,texture,animate}=api;
  const {L,W,pitch,span,cut,gap,board,clip}=floorPattern;
  const {endDepth,back:unitDepth,balconyDoor,diningWindow}=survey.guide;
  const {length:l,width:w,bays,opening,jamb,reveal=survey.guide.reveal}=m;
  const layout=floorPattern.layout(m);
  const {center,doorCenter,axis}=layout;
  // Recover the fixed wall faces from the outside of the movement gap.
  // This includes the arch thickness, independently of the kitchen jambs.
  const facesOf=i=>layout.outer[i].map((v,k)=>v+(k<2?-gap:gap));
  const [left,balcony,right,archZ]=facesOf(5);
  const [livingLeft,livingZ,livingRight,endZ]=facesOf(7);
  const arch=m.wide??survey.guide.wide, archMid=(archZ+livingZ)/2, wall=livingZ-archZ;
  const plan={left,balcony,right,archZ,livingLeft,livingZ,livingRight,endZ,archMid,wall};
  const mint='#b9edb3', amber='#ffc16a', edge='#473224';
  const mm=n=>fmt(n,Number.isInteger(n)?0:1)+' mm';
  const ease=(t,a=0,b=1)=>{const x=Math.min(1,Math.max(0,(t-a)/(b-a)));return x*x*(3-2*x);};
  function part(parent=group) {
    const child = new THREE.Group();
    parent.add(child);
    return child;
  }
  if (m.lesson==null && !m.trial && (step===2 || step===3)) return buildFloorDetails(step,api);
  const palette=['#cdae98','#edcfb6','#dfba9f','#ba9e8c','#d2b59f','#b59078','#e3c5a6','#c89d81'].map(color=>
    new THREE.MeshStandardMaterial({map:texture,color:new THREE.Color(color).multiplyScalar(1.59),roughness:.57}));
  // Stable strip of oak for each board. Stay within the photo edges and
  // compensate for its 3:1 aspect ratio so the grain has no tiled seam.
  function grainKey({row,col,type}) {
    const h=Math.imul(row+151,73856093)^Math.imul(col+37,19349663)^Math.imul(type.charCodeAt(0),83492791);
    return (h^(h>>>16))>>>0;
  }
  function grain(uv,seed,u,v) {
    const k=.58+(seed%9)*.02;
    const du=(seed&1)?L-u:u, dv=(seed&1)?W-v:v;
    uv.push(.01+(seed%17)*.012+k*du/L,.02+(seed%29)*.019+3*k*dv/L);
  }
  // True 6 mm prisms. UV coordinates follow each piece even when cut and
  // split across the logical boundaries used to describe the floor plan.
  function piece(points,raw,type,seed,parent=group,surface=null) {
    if (points.length<3) return;
    const geo=new THREE.BufferGeometry(), vertices=[], uv=[], idx=[];
    const [x0,z0]=raw[0], [x1,z1]=raw[1];
    const dist=Math.hypot(x1-x0,z1-z0), c=(x1-x0)/dist, s=(z1-z0)/dist;
    for (const [x,z] of points) {
      const u=(x-x0)*c+(z-z0)*s, v=(z-z0)*c-(x-x0)*s;
      vertices.push(x,6,z);
      grain(uv,seed,type==='A'?u:L-v,type==='A'?v:u);
    }
    for (let i=2;i<points.length;i++) idx.push(0,i,i-1);
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    const face=mesh(geo,surface||palette[seed%palette.length],parent);
    face.castShadow=false;
    const sides=[];
    points.forEach(([x,z],i)=>{
      const [a,b]=points[(i+1)%points.length];
      sides.push(x,6,z,x,0,z,a,0,b, x,6,z,a,0,b,a,6,b);
    });
    const strip = new THREE.BufferGeometry();
    strip.setAttribute('position',new THREE.Float32BufferAttribute(sides,3));
    strip.computeVertexNormals();
    const rim=mesh(strip,edge,parent);
    rim.material.side=THREE.DoubleSide;
    rim.castShadow=false;
    return face;
  }
  function outline(points,parent,shade='#211209',height=6.3) {
    const geom = new THREE.BufferGeometry().setFromPoints(points.map(([x,z])=>new THREE.Vector3(x,height,z)));
    parent.add(new THREE.LineLoop(geom,new THREE.LineBasicMaterial({color:shade,transparent:true,opacity:.96})));
  }
  function stroke(a,b,color,radius=4,parent=group) {
    const line=tube([a,b],radius,new THREE.MeshBasicMaterial({color}),parent);
    line.castShadow=false;
    return line;
  }
  // Batch the overview into two surfaces. Animated close-ups use one batch
  // per A/B row so all parts of a board move together across openings.
  function herringbone(indices, crop, moving=false) {
    const faces=new THREE.MeshStandardMaterial({map:texture,vertexColors:true,roughness:.6});
    const complete=m.trial?.mode==='finished';
    const joint=new THREE.LineBasicMaterial({color:'#24140a',transparent:true,opacity:complete ? .24 : .52});
    const fillet=new THREE.LineBasicMaterial({color:complete?'#351b0a':'#efc38d',transparent:true,opacity:complete ? .45 : .78});
    const trim=['#e2b893','#efc4a0','#e4bd9c','#f4d3ad'].map(c=>new THREE.Color(c).multiplyScalar(complete?1.55:2.1));
    const batches=new Map();
    function collect({row,col,raw,points,type,runPoints},border) {
      const phase=border ? 'border' : moving ? 2*row+(type==='B'?1:0) : 'pattern';
      if (!batches.has(phase)) batches.set(phase,{pos:[],colors:[],uv:[],idx:[],seams:[],rim:[]});
      const {pos,colors,uv,idx,seams,rim}=batches.get(phase);
      const seed=grainKey({row,col,type:border?'F':type});
      const tone=border ? trim[seed%trim.length] : palette[seed%palette.length].color;
      const [x0,z0]=raw[0], [x1,z1]=raw[1], start=pos.length/3;
      const len=Math.hypot(x1-x0,z1-z0), c=(x1-x0)/len, s=(z1-z0)/len;
      for (const [i,[x,z]] of points.entries()) {
        const u=(x-x0)*c+(z-z0)*s, v=(z-z0)*c-(x-x0)*s;
        pos.push(x,6,z);
        // Bake a soft daylight falloff into the overview. No extra lights,
        // textures or shadow passes, even for hundreds of small cuts.
        const light=complete ? .94+.52*Math.exp(-Math.max(0,z-balcony)/1260)+
          .52*Math.exp(-Math.max(0,endZ-z)/1420)*Math.exp(-Math.abs(x-livingRight+livingWindow.center)/2400) : 1;
        colors.push(tone.r*light,tone.g*light,tone.b*light);
        grain(uv,seed,type==='A'?u:L-v,type==='A'?v:u);
        if (i>=2) idx.push(start,start+i,start+i-1);
        const [a,b]=points[(i+1)%points.length];
        // No painted seams on the artificial divisions between rooms.
        const along=poly=>poly.some(([p,q],j)=>{
          const [r,t]=poly[(j+1)%poly.length];
          return Math.abs((r-p)*(z-q)-(t-q)*(x-p))<1e-4 &&
            Math.abs((r-p)*(b-q)-(t-q)*(a-p))<1e-4;
        });
        if (along(raw) || border && along(runPoints)) {
          seams.push(x,6.35,z,a,6.35,b);
          if (complete || moving && !border) rim.push(x,6,z,x,0,z,a,0,b,x,6,z,a,0,b,a,6,b);
        }
      }
    }
    for (const p of layout.boards(indices,crop)) collect(p,false);
    for (const p of layout.borders(indices,crop)) collect(p,true);
    const rows=[];
    for (const [phase,{pos,colors,uv,idx,seams,rim}] of batches) {
      const border=phase==='border', node=part();
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const face=mesh(geo,faces,node);
      face.userData.floor=border?'border':'pattern';
      face.castShadow=false;
      const line=new THREE.BufferGeometry();
      line.setAttribute('position',new THREE.Float32BufferAttribute(seams,3));
      node.add(new THREE.LineSegments(line,border?fillet:joint));
      if (rim.length) {
        const side=new THREE.BufferGeometry();
        side.setAttribute('position',new THREE.Float32BufferAttribute(rim,3));
        side.computeVertexNormals();
        const strip=mesh(side,edge,node);
        strip.material.side=THREE.DoubleSide;
        strip.castShadow=false;
      }
      if (moving && !border) rows.push({phase,node});
    }
    if (moving) {
      rows.sort((a,b)=>a.phase-b.phase);
      animate(t=>rows.forEach(({node},i)=>{
        const k=ease(t*(rows.length+2),i,i+3);
        node.visible=k>.001;
        node.position.y=38*(1-k);
      }));
    }
  }
  function room(overview=false) {
    buildKitchenShell({...api,...m,phase:overview?'overview':'layout',doorCenter,doorWidth:opening});
    const scale=l+endDepth+180,depth=w+Math.max(unitDepth,bays[0].d)+Math.max(unitDepth,bays[1].d,bays[2].d)+160;
    frame([(l-endDepth+20)/2,overview?445:0,center],scale*1.14,depth*.83+scale*.21+(overview?730:30),overview?47:62,overview?-18:-12);
  }
  function measure(a,b,n,start,end,color='mint',fraction=.5) {
    const d=dimension(a,b,n,color);
    d.fraction=fraction;
    animate(t=>{const u=ease(t,start,end);d.b.copy(d.a).lerp(new THREE.Vector3(...b),u); d.visible=u>.1;
      d.el.textContent=u<1 ? mm(Math.round(d.a.distanceTo(d.b))) : n;});
  }
  const kitchen=[0,1,2,3,4];
  function lineOfTips(x,z0,z1,offset=0) {
    const direction=arrow([x,55,z0],[x,55,z1]);
    animate(t=>{direction.b.z=z0+(z1-z0)*(.12+.88*ease(t,offset,1));});
  }
  const finished=m.trial?.mode==='finished';
  // Low wall sections leave the doors, jambs and cut lines visible from above.
  function windowSection(x,z,width,panes,sign,frame=width) {
    const pane=width/panes, y=finished?210:98;
    const glass=new THREE.MeshStandardMaterial({color:'#aecfd5',roughness:.28,metalness:.19});
    box(x,-104,z,width,104+y,80,'#d6c8b5');
    box(x,y,z,width,11,79,'#655f58');
    box(x,y+11,frame>width?z-sign*17:z,frame,22,frame>width?119:65,'#fbf3de');
    for (let i=0;i<=panes;i++) {
      const jamb=x-width/2+i*pane;
      box(jamb,y+33,z,43,finished?235:65,66,'#efe8dc');
      if (i<panes) {
        box(jamb+pane/2,y+33,z,pane-43,finished?211:56,25,glass);
        box(jamb+pane/2,y+33,z-sign*26,pane-43,10,8,'#625e50');
      }
    }
    box(x,y+(finished?244:89),z,width+40,13,34,'#9eafb2');
  }
  // Vertex alpha creates a soft contact shadow under the cutaway, without
  // a full-screen ambient occlusion pass or a per-frame blur.
  function shadowPad(x,z,width,depth) {
    const r=265, plane=new THREE.PlaneGeometry(width+2*r,depth+2*r,40,40);
    plane.rotateX(-Math.PI/2);
    const points=plane.attributes.position, colors=[];
    for(let i=0;i<points.count;i++) {
      const dx=Math.max(0,Math.abs(points.getX(i))-width/2);
      const dz=Math.max(0,Math.abs(points.getZ(i))-depth/2);
      colors.push(.003,.002,.001,.76*(1-ease(Math.hypot(dx,dz),0,r)));
    }
    plane.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
    const shadow=mesh(plane,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));
    shadow.position.set(x,-129,z);
    shadow.castShadow=shadow.receiveShadow=false;
  }
  function diningFloor(end=archZ) {
    const depth=end-balcony, cx=(left+right)/2, cz=(end+balcony)/2;
    const width=right-left, side=finished?392:135;
    box(cx,-104,cz,width,103,depth,'#c5bba8');
    box(right+40,-104,cz,80,side+104,depth,'#e2d8c5');
    // The door and window are separate openings, located relative to
    // the inner corner on the kitchen side. A custom narrow room may not
    // fit the window. Do not resize or move either opening to fill it.
    let from=left-80;
    for (const opening of [balconyDoor,diningWindow]) {
      const x=left+opening.center, span=opening.width;
      if (x+span/2>right) continue;
      const to=x-span/2;
      if (to>from) box((from+to)/2,-104,balcony-40,to-from,side+104,80,'#e7dfd1');
      if (opening===balconyDoor) {
        box(x,-104,balcony-40,span,104,80,'#d6c8b5');
        box(x,0,balcony-16,span,13,32,'#a8936d');
        const doorHeight=finished?430:168;
        for (const sign of [-1,1]) box(x+sign*(span-36)/2,0,balcony-40,36,doorHeight,66,'#efe8dc');
        box(x,13,balcony-40,span-72,doorHeight-13,20,'#aecfd5');
        box(x,doorHeight,balcony-40,span,12,66,'#efe8dc');
      } else windowSection(x,balcony-40,span,1,-1);
      from=x+span/2;
    }
    if (from<right+80) box((from+right+80)/2,-104,balcony-40,right+80-from,side+104,80,'#e7dfd1');
    const kitchenEnd=w+Math.max(bays[1].d,bays[2].d,unitDepth)+80;
    if (kitchenEnd<end) box(left-reveal/2,-104,(end+kitchenEnd)/2,reveal,side+104,end-kitchenEnd,'#ede3d4');
    const kitchenStart=-Math.max(bays[0].d,unitDepth)-80;
    if (kitchenStart>balcony) box(left-reveal/2,-104,(kitchenStart+balcony)/2,reveal,side+104,kitchenStart-balcony,'#ede3d4');
    if (finished) {
      shadowPad(cx,cz,width+140,depth+115);
      shadowPad((l-endDepth+20)/2,w/2,l+endDepth+140,w+1450);
      box(right-7,8,cz,14,69,depth,'#fff0d8');
      if (kitchenEnd<end) box(left+7,8,(end+kitchenEnd)/2,14,69,end-kitchenEnd,'#fff0d8');
    }
  }
  function livingFloor(end=endZ) {
    const h=finished?446:133, depth=end-livingZ, cz=(end+livingZ)/2;
    const cx=(livingLeft+livingRight)/2, width=livingRight-livingLeft;
    const start=axis-arch/2, finish=axis+arch/2;
    box(axis,-104,archMid,arch,103,wall,'#bfb4a6');
    box(cx,-104,cz,width,103,depth,'#c5bba8');
    for (const [lo,hi,x] of [[livingLeft-80,start,start-15],[finish,livingRight+80,finish+15]]) {
      box((lo+hi)/2,-104,archMid,hi-lo,h+104,wall,'#e6daca');
      box(x,0,archMid,30,h+8,wall+8,'#fff1dc');
    }
    for (const [x,sign] of [[livingLeft,-1],[livingRight,1]]) {
      const start=sign<0 ? layout.outer[8][3]+gap : livingZ;
      if (start>=end) continue;
      box(x+sign*40,-104,(start+end)/2,80,h+104,end-start,'#e2d8c5');
      if (finished) box(x-sign*7,8,(start+end)/2,14,69,end-start,'#fff0d8');
    }
    if (end===endZ) {
      // Keep the actual size in the model. In a narrower custom test room
      // move the frame inwards first and omit it if it cannot fit.
      const glass=livingWindow.width;
      const center=Math.max(livingLeft+livingWindow.frame/2,livingRight-livingWindow.center);
      if (width < livingWindow.frame) {
        box(cx,-104,end+40,width+160,h+104,80,'#ede3d4');
      } else {
        for (const [a,b] of [[livingLeft-80,center-glass/2],[center+glass/2,livingRight+80]]) {
          box((a+b)/2,-104,end+40,b-a,h+104,80,'#ede3d4');
        }
        windowSection(center,end+40,glass,3,1,livingWindow.frame);
      }
      if (finished) {
        shadowPad(cx,cz,width+150,depth+120);
        box(cx,8,end-7,width,69,14,'#fff0d8');
      }
    }
  }
  function fullFrame() {
    const x0=-endDepth-80,z0=Math.min(balcony-80,-Math.max(unitDepth,bays[0].d)-80);
    const dx=livingRight+80-x0,dz=endZ+80-z0;
    const cx=x0+dx/2, cz=z0+dz/2;
    frame([cx,100,cz],dx*1.12,dz*.99+dx*.10,finished?56:65,finished?-8:-5);
    if (finished) api.approach?.(7,13,.04);
  }
  if (m.trial || m.lesson!=null) {
    const draw={part,piece,outline,stroke,ease,room,diningFloor,livingFloor,fullFrame,plan,herringbone,grain,grainKey,palette};
    if (m.lesson!=null) return buildStartExercise(m,api,draw);
    return buildTrialScene(m,api,draw);
  }
  if (step===8 && !m.sample) {
    room();
    diningFloor();
    livingFloor();
    herringbone();
    fullFrame();
    lineOfTips(axis,balcony+240,endZ-270);
    label('Kjøkken',[l*.45,84,center],'ink');
    label('Spisestue',[axis+320,92,(balcony+archZ)/2],'ink');
    label('Stue',[(livingLeft+livingRight)/2,92,(livingZ+endZ)/2],'ink');
    // Keep both returns visible, even when the one-plank frieze is only a few pixels wide.
    label(trialMM(arch/2)+' til hver side',[axis-3950,92,archMid]);
    arrow([axis-3950,92,archMid],[axis,92,archMid],'mint').ends=0;
    return;
  }
  if (step===1) {
    room(true);
    herringbone(kitchen,[-endDepth,-800,left,w+760]);
    const crossX=(bays[1].x+bays[1].w+bays[2].x)/2;
    measure([0,85,w*.68],[l,85,w*.68],mm(l),0,.46,'mint',.25);
    measure([crossX,84,0],[crossX,84,w],mm(w),.5,1,'amber');
    return;
  }
  if (step===4 || step===12) {
    const close=step===12;
    room();
    const end=Math.min(archZ,Math.max(2150,w+820));
    diningFloor(end);
    frame(close?[left-5,20,doorCenter]:[l/2+820,0,center],close?2850:l+3530,close?2090:3450,close?64:70,-8);
    for (const z of [jamb,jamb+opening]) {
      box(l+reveal/2,0,z+(z===jamb?-21:21),reveal,close?340:152,42,'#fff2d9');
    }
    const crop=[-endDepth,-Math.max(800,m.back??unitDepth),right,end];
    herringbone(undefined,crop);
    const side=gap+(m.border?W:0);
    if (close) {
      const first=jamb+side,last=jamb+opening-side;
      measure([l+reveal/2,40,first],[l+reveal/2,40,last],mm(Math.round(last-first)),0,.55,'amber');
      label('Kjøkken',[l-750,35,doorCenter],'ink');
      label('Spisestue',[l+825,35,doorCenter],'ink');
      lineOfTips(axis-floorPattern.period,jamb-290,jamb+opening+240,.35);
    } else {
      lineOfTips(axis,-370,end-210,.25);
      label('Mot stua',[axis,54,end-250]);
      measure([l+260,35,jamb],[l+260,35,jamb+opening],mm(opening),.25,.68,'amber');
      if (jamb) measure([l-415,102,0],[l-415,102,jamb],mm(jamb),0,.3);
      else label('0 mm',[l-415,102,0]);
    }
    return;
  }
  if (step===5) {
    room();
    const i=m.bay, {x,w:bw,d}=bays[i], direction=i?1:-1;
    const z0=i?w:0, z=z0+d*.5*direction;
    herringbone(kitchen,[-endDepth,-800,left,w+760]);
    const pad=box(x+bw/2,7,z,bw-6,4,d-6,new THREE.MeshBasicMaterial({color:amber,transparent:true,opacity:.3}));
    measure([x,30,z],[x+bw,30,z],mm(bw),0,.42);
    measure([x+bw*.93,31,z0],[x+bw*.93,31,z0+d*direction],mm(d),.44,.82,'amber');
    const y=i ? center*.65 : center*1.35;
    arrow([x+bw*.35,22,z0],[x+bw*.35,22,y],'amber');
    label('Uttrekk',[x+bw*.35,28,y],'amber');
    animate(t=>{pad.scale.z=.08+.92*ease(t,0,.6);});
    frame([x+bw/2,0,(z+center)/2],Math.max(2140,bw*1.8),Math.max(1680,d+1050),61,-14);
    return;
  }
  if (step===6) {
    frame([0,0,0],845,582,57,-14);
    for (const [i,type] of ['A','B'].entries()) {
      const z=(i-.5)*266, g=part();
      g.position.z=z;
      box(0,-3,0,L,2,W,i?'#a7aca6':'#202123',g);
      box(0,-1,0,L,4,W,palette[i+2],g);
      stroke([-L/2,4,W/2],[L/2,4,W/2],amber,3.4,g);
      const x=i?-L/2:L/2;
      stroke([x,4,W/2],[x,4,-W/2],amber,3.4,g);
      const name=label(type+' · '+(i?'Venstre':'Høyre'),[x*.56,10,0],'amber',g);
      animate(t=>{
        const f=ease(t,.04+.19*i,.58+.19*i);
        g.rotation.x=Math.PI*(1-f);
        g.position.y=54*Math.sin(f*Math.PI);
        name.el.textContent=f<.5?type+' · '+(i?'Grå':'Svart'):type+' · '+(i?'Venstre':'Høyre');
      });
    }
    label('Langnot mot deg',[0,0,276],'ink');
    return;
  }
  if (step===10) {
    room();
    herringbone(kitchen,[-endDepth,-800,left,w+760],true);
    const stripe=axis-Math.round((axis-l/2)/floorPattern.period)*floorPattern.period;
    lineOfTips(stripe,68,w-68);
    label('Vindusside',[stripe,120,-295],'ink');
    label('Mot vasken',[stripe,115,w+280]);
    return;
  }
  if (step===11) {
    // Last triangle, enlarged independently from the room. X and Y belong
    // to the two diagonals. Their intersection with the spacer line is local.
    frame([0,0,192],900,654,57,-12);
    const h=313, tri=[[-h,h],[0,0],[h,h]];
    box(0,-34,164,838,33,592,'#bfb7a9');
    box(0,0,h+48,838,70,80,'#e8dfcc');
    for (let x of [-296,296]) box(x,0,h+4,30,17,8,amber);
    const fitted=part();
    const limit=[-415,-118,415,h];
    // Form a sample V of the existing field above the triangular hole.
    for (let row=-4;row<4;row++) for (let col=-1;col<=1;col++) for (const type of ['A','B']) {
      const raw=board(type,col,row);
      const points=clip(raw,limit);
      if (points.length<3) continue;
      const inside=points.every(([x,z])=>z>=Math.abs(x)-.001);
      const g=inside?fitted:group;
      piece(points,raw,type,37+row*5+col*7+(type==='A'?1:3),g);
      outline(points,g);
    }
    for (const [x,z] of [tri[0],tri[2]]) dimension([0,15,0],[x,15,z],x<0?'X':'Y','amber');
    stroke([-h,11,h],[h,11,h],amber,2);
    label('Kappelinje',[0,17,h],'amber');
    animate(t=>{fitted.position.y=(1-ease(t,.42,.95))*130;fitted.visible=t>.25;});
    return;
  }
  const detail=step===7, trimming=step===9, maxZ=cut+4*pitch, start=-W/Math.SQRT2;
  const mid=start+span/2;
  frame([mid,0,detail?280:maxZ/2],detail?1250:Math.max(1460,w+250),detail?880:1340,detail?51:59,-13);
  const slab=detail?span+248:Math.max(w+32,span+210);
  box(mid,-39,maxZ/2-60,slab,38,maxZ+326,'#bdb5a9');
  box(mid,0,-54,slab,74,88,'#e7ddcb');
  label(detail||step===8?'Mot balkongsiden':'Standardkant uten frise',[mid,80,-55],'ink');
  const order=[['A',0],['B',0],['A',1],['B',1],['A',2],['B',2],['A',3],['B',3]];
  const fixed=part(), waste=part(), first=[];
  for (const [i,[type,row]] of order.entries()) {
    if (detail && i>2) break;
    const raw=board(type,0,row);
    if (detail && type==='A') first.push(raw);
    if (trimming) {
      for (const [lo,hi,node] of [[cut,1200,fixed],[-1,cut,waste]]) {
        const points=clip(raw,[-100,lo,940,hi]);
        if (points.length<3) continue;
        piece(points,raw,type,i,node,node===waste?'#ad5d3e':null);
        outline(points,node);
      }
      continue;
    }
    // Each board hinges onto its long edge and ends flush with the previous one.
    const g=part(), origin=raw[type==='A'?0:3];
    const pivot=new THREE.Vector3(origin[0],0,origin[1]);
    const rot=new THREE.Vector3(1,0,type==='A'?1:-1).normalize();
    const body=part(g);
    body.position.copy(pivot).negate();
    piece(raw,raw,type,i,body); outline(raw,body);
    const [ax,az]=raw[0], [bx,bz]=raw[2];
    const tag=detail?label((i+1)+' · '+type,[(ax+bx)/2,12,(az+bz)/2],i===2?'amber':'mint',body):null;
    const delay=i/(detail?3:8), length=detail ? .315 : .125;
    animate(t=>{
      const k=ease(t,delay,delay+length);
      g.visible=k>.001;
      g.position.copy(pivot);
      // Approach first, then rotate around the contacting edge.
      g.position.y=32*(1-ease(k,0,.3));
      g.quaternion.setFromAxisAngle(rot,-.52*(1-ease(k,.3,1)));
      if (tag) tag.visible=g.visible;
    });
  }
  if (detail) {
    const [a,c]=first;
    const seam=(p,q)=>{
      const accent=new THREE.MeshBasicMaterial({color:amber,depthTest:false,depthWrite:false});
      const mark=tube([[p[0],9,p[1]],[q[0],9,q[1]]],3.6,accent);
      mark.castShadow=false;
      mark.renderOrder=3;
      return mark;
    };
    const joint1=seam(a[1],a[2]), joint2=seam(c[0],a[2]), joint3=seam(a[2],c[1]);
    animate(t=>{
      joint1.visible=t>=.31;
      joint2.visible=t>=.65;
      joint3.visible=t>=.90;
    });
    const arc=[];
    for (let i=0;i<=24;i++) {
      const a=i*Math.PI/96;
      arc.push([205*Math.cos(a),10,205*Math.sin(a)]);
    }
    tube(arc,3.8,amber);
    stroke([0,10,0],[260,10,0],amber,2);
    label('45°',[253,11,89],'amber');
    arrow([cut,16,653],[cut,16,810]);
  } else if (trimming) {
    const tape=part(), cursor=part();
    for (const dz of [-18,18]) box(mid,8,cut+dz,span,2,24,'#ffd984',tape);
    stroke([start,14,cut],[start+span,14,cut],amber,3,cursor);
    const pencil=part();
    box(0,17,0,16,115,11,'#334541',pencil);
    box(0,100,0,17,8,12,'#fed984',pencil);
    pencil.rotation.z=-.38;
    const tip=label('Kapp parallelt',[mid,26,cut],'amber',cursor);
    for (const x of [mid-242,mid+242]) box(x,0,-6,45,28,8,amber);
    animate(t=>{
      const k=ease(t,.63,.98);
      pencil.position.set(start+span*ease(t,.02,.33),0,cut);
      pencil.visible=t<.35;
      fixed.position.z=cursor.position.z=-k*(cut+2);
      waste.visible=t<.58; tape.visible=t>.33 && t<.58;
      waste.position.y=ease(t,.38,.58)*170;
      tip.el.textContent=k>.5?'8 mm klaring':'Kapp parallelt';
    });
  } else {
    dimension([start,22,maxZ+58],[start+span,22,maxZ+58],mm(Math.round(span)));
    for (let i=0;i<4;i++) {
      const n=label('Rad '+(i+1),[start-32,17,96+i*pitch],'ink');
      // Keep one moving row number on narrow displays.
      animate(t=>{n.visible=t>i/4 && (api.width>=480 || t<=(i+1)/4);});
    }
  }
}
