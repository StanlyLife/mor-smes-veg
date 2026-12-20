// Draw only on interaction, during playback and on resize. All coordinates
// in the lesson are millimetres. Screen annotations track the orbit camera.
function kitchenViewer(THREE) {
  const canvas = $('k-canvas'), tags = $('k-tags'), marks = $('k-marks'), slider = $('k-time');
  const renderer = new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1,1,1,-1,1,60000);
  const group = new THREE.Group(), light = new THREE.DirectionalLight(0xffebce,2.5);
  const fill = new THREE.DirectionalLight(0xd4e8ff,.8);
  fill.position.set(-3,4,-5);
  scene.add(group, new THREE.HemisphereLight(0xfffbf2,0x998579,1.44),light,light.target,fill);
  light.castShadow = true;
  light.shadow.mapSize.set(1024,1024);
  light.shadow.bias = -.0003;
  light.shadow.radius = 2;
  const finishes = new Map(), animations = [], overlays = [];
  const colors = {mint:'#cef1bd', amber:'#ffcd84', ink:'#fff9e8'};
  let width=1, height=1, frameData, angle, elevation, zoom=1, plan=false, current, queued, playing, start, duration;
  let t=1, offsetX=0, offsetY=0, manual=false;
  let drawnAt,staticLighting;
  const pending = () => { if (!queued) queued=requestAnimationFrame(render); };
  const texture = new THREE.TextureLoader().load('./guides/images/eik-frise.jpg',pending);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const finish = color => {
    if (color.isMaterial) return color;
    if (!finishes.has(color)) finishes.set(color,new THREE.MeshStandardMaterial({color,roughness:.78}));
    return finishes.get(color);
  };
  function mesh(geometry, surface, parent = group) {
    const object = new THREE.Mesh(geometry, finish(surface));
    object.receiveShadow = object.castShadow = true;
    parent.add(object);
    return object;
  }
  function box(x,y,z,w,h,d,surface,parent) {
    const body = mesh(new THREE.BoxGeometry(w,h,d), surface, parent);
    body.position.set(x, y + h/2, z);
    return body;
  }
  function tube(points, radius, surface, parent) {
    const path = new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    return mesh(new THREE.TubeGeometry(path,points.length*4,radius,9,false),surface,parent);
  }
  function tag(text,color) {
    const el=element('span',tags,text);
    el.className=color;
    return el;
  }
  function label(text, point, color='mint', parent=group) {
    const record = {a:new THREE.Vector3(...point),parent,el:tag(text,color),visible:true};
    overlays.push(record);
    return record;
  }
  function segment(a,b,color,text,ends) {
    const line = document.createElementNS(marks.namespaceURI,'path');
    line.setAttribute('stroke',colors[color]);
    line.setAttribute('stroke-width','2.1');
    line.setAttribute('stroke-linejoin','round');
    line.setAttribute('stroke-linecap','round');
    line.setAttribute('fill','none');
    marks.append(line);
    const record = {a:new THREE.Vector3(...a),b:new THREE.Vector3(...b),parent:group,line,ends,el:text?tag(text,color):null,visible:true};
    overlays.push(record);
    return record;
  }
  const dimension=(a,b,text,color='mint')=>segment(a,b,color,text,2);
  const arrow=(a,b,color='mint')=>segment(a,b,color,'',1);
  function project(point,parent) {
    const p=point.clone().applyMatrix4(parent.matrixWorld).project(camera);
    return [(p.x+1)*width/2,(1-p.y)*height/2];
  }
  function annotate() {
    const used = [];
    for (const o of overlays) {
      const {el,line,parent,visible}=o;
      if (el) el.hidden = !visible;
      if (line) line.style.display = visible ? '' : 'none';
      if (!visible) continue;
      let [x,y]=project(o.a,parent);
      if (line) {
        const [u,v]=project(o.b,parent), len=Math.max(1,Math.hypot(x-u,y-v)), arrow=Math.min(9,len*.24);
        const ax=(x-u)*arrow/len, ay=(y-v)*arrow/len;
        const cap=(x,y,dx,dy)=>`M${x+dx+.56*dy} ${y+dy-.56*dx}L${x} ${y}L${x+dx-.56*dy} ${y+dy+.56*dx}`;
        const tip=o.ends ? cap(u,v,ax,ay) : `M${u-3} ${v}a3 3 0 1 0 6 0a3 3 0 1 0 -6 0`;
        line.setAttribute('d',`M${x} ${y}L${u} ${v}`+tip+(o.ends===2 ? cap(x,y,-ax,-ay):''));
        x+=(u-x)*(o.fraction??.5); y+=(v-y)*(o.fraction??.5);
        if (len < 75 && !o.offset) y+=21;
      }
      if (!el) continue;
      el.hidden=x < -5 || x > width+5 || y < 0 || y > height;
      if (el.hidden) continue;
      if (o.offset) { x+=o.offset[0]; y+=o.offset[1]; }
      const w=el.offsetWidth, h=el.offsetHeight;
      x=Math.max(6, Math.min(x-w/2,width-w-6));
      y=Math.max(52,Math.min(y-h/2,height-54-h));
      const overlaps = dy=>used.some(r=>x<r.x+r.w+3 && x+w+3>r.x && dy<r.y+r.h+4 && dy+h+4>r.y);
      for (const dy of [0,1,-1,2,-2,3,-3]) {
        const y1 = y+dy*(h+4);
        if (y1>=47 && y1+h<=height-47 && !overlaps(y1)) {y=y1;break;}
      }
      used.push({x,y,w,h});
      el.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`;
    }
  }
  function frame(center,w,h,tilt=48,yaw=-18) {
    frameData={center:new THREE.Vector3(...center),w,h,tilt,yaw};
    const D=Math.max(w,h);
    light.target.position.copy(frameData.center);
    light.position.copy(light.target.position).add(new THREE.Vector3(-1.45,2.9,-1.75).multiplyScalar(D));
    light.shadow.normalBias=D*.0005;
    Object.assign(light.shadow.camera,{left:-D*.78,right:D*.78,top:D*.78,bottom:-D*.78,near:D,far:5*D});
    light.shadow.camera.updateProjectionMatrix();
  }
  const radians=n=>n*Math.PI/180;
  // Small, finite dolly on replay. Any manual framing immediately takes priority.
  function approach(turn=0,rise=0,extra=0) {
    Object.assign(frameData,{turn,rise,extra});
  }
  function view() {
    const {w,h,center,extra=0}=frameData;
    const f=plan||manual?0:1-t*t*(3-2*t);
    const scale=Math.max(w/Math.max(1,width-18),h/Math.max(100,height-(height>400?108:92)))*(1+extra*f)/zoom;
    const a=plan?0:radians(angle+(frameData.turn||0)*f), b=plan?Math.PI/2-.00001:radians(elevation+(frameData.rise||0)*f);
    camera.position.set(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b))
      .multiplyScalar(18000).add(center);
    camera.lookAt(center);
    camera.left=(-width/2-offsetX)*scale; camera.right=(width/2-offsetX)*scale;
    camera.top=(height/2+offsetY)*scale; camera.bottom=(-height/2+offsetY)*scale;
    camera.updateProjectionMatrix();
  }
  function reset() {
    zoom=1; offsetX=offsetY=0; manual=false;
    angle=frameData.yaw; elevation=frameData.tilt;
    pending();
  }
  function topView(value) {
    plan=value;
    $('k-plan').setAttribute('aria-pressed',plan);
    $('k-3d').setAttribute('aria-pressed',!plan);
    reset();
  }
  function resize() {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    const ratio=Math.min(devicePixelRatio,2,Math.sqrt(1400000/(canvas.clientWidth*canvas.clientHeight)));
    if (width===canvas.clientWidth && height===canvas.clientHeight && renderer.getPixelRatio()===ratio) return;
    width=canvas.clientWidth; height=canvas.clientHeight;
    if (renderer.getPixelRatio()!==ratio) renderer.setPixelRatio(ratio);
    renderer.setSize(width,height,false);
    pending();
  }
  const play=$('k-play');
  function stop() {
    playing=false;
    play.lastElementChild.textContent='Spill av';
    play.querySelector('path').setAttribute('d','M4 2l13 8-13 8Z');
  }
  function seek(value) {
    stop();
    t=value;
    pending();
  }
  function run() {
    if (t>=1) t=0;
    start=performance.now()-duration*t;
    playing=true;
    play.lastElementChild.textContent='Pause';
    play.querySelector('path').setAttribute('d','M4 3h4v14H4zM12 3h4v14h-4z');
    pending();
  }
  function render(now) {
    queued=null;
    if (!frameData || !canvas.clientWidth) return;
    if (playing) {
      t=Math.min(1,Math.max(0,(now-start)/duration));
      if (t>=1) stop();
    }
    for (const fn of animations) fn(t);
    slider.value=Math.round(1000*t);
    for (const button of $('k-pauses').children) {
      const active=String(!playing && Math.abs(+button.dataset.at-t)<.0001);
      if (button.getAttribute('aria-pressed')!==active) button.setAttribute('aria-pressed',active);
    }
    view();
    // No shadow pass for camera-only changes, including the finished tour.
    renderer.shadowMap.needsUpdate=drawnAt==null || (!staticLighting && drawnAt!==t);
    drawnAt=t;
    renderer.render(scene,camera);
    annotate();
    if (playing) pending();
  }
  function show(step,m,restore) {
    stop();
    const disposed=new Set();
    group.traverse(o=>{
      o.geometry?.dispose();
      for (const mat of [].concat(o.material||[])) if (!disposed.has(mat)) {
        disposed.add(mat); mat.dispose();
      }
    });
    group.clear(); finishes.clear(); tags.replaceChildren();marks.replaceChildren();
    drawnAt=null;
    staticLighting=m.trial?.mode==='finished';
    overlays.length=animations.length=0;
    const timber=color=>new THREE.MeshStandardMaterial({color,map:texture,roughness:.68});
    const wood=timber('#ffedde'), plank=timber('#b6a198');
    buildFloorStep(step,m,{get width(){return width;},THREE,group,mesh,box,tube,label,arrow,dimension,frame,texture,wood,plank,approach,
      animate:fn=>animations.push(fn)});
    if (restore || !current) reset();
    current=step;
    resize();
    duration=m.lesson!=null?5500:m.trial ? ({bench:4700,axis:2700,finished:4200}[m.trial.mode]||1850) : step===7||step===8||step===9?5900:4200;
    t=1;
    if (restore && step!==1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) run();
    pending();
  }
  play.onclick=()=>playing?stop():run();
  slider.oninput=()=>seek(Number(slider.value)/1000);
  $('k-3d').onclick=$('k-reset').onclick=()=>topView(false);
  $('k-plan').onclick=()=>topView(true);
  const magnify=f=>{manual=true;zoom=Math.max(.65,Math.min(6,zoom*f));pending();};
  $('k-in').onclick=()=>magnify(1.2);
  $('k-out').onclick=()=>magnify(1/1.2);
  const touches=new Map();
  function move(dx,dy,pan) {
    manual=true;
    if (pan||plan) {
      offsetX=Math.max(-width*1.5,Math.min(width*1.5,offsetX+dx));
      offsetY=Math.max(-height*1.5,Math.min(height*1.5,offsetY+dy));
    } else {
      angle-=dx*.38;
      elevation=Math.min(89,Math.max(7,elevation+dy*.33));
    }
    pending();
  }
  const point=e=>[e.clientX,e.clientY];
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    touches.set(e.pointerId,point(e));
  };
  canvas.onpointermove=e=>{
    const prev=touches.get(e.pointerId);
    if (!prev || !canvas.hasPointerCapture(e.pointerId)) return;
    const dx=e.clientX-prev[0],dy=e.clientY-prev[1];
    if (touches.size===2) {
      const other=Array.from(touches.values()).find(p=>p!==prev);
      const d=Math.hypot(prev[0]-other[0],prev[1]-other[1]);
      const before=zoom;
      if (d>4) magnify(Math.hypot(e.clientX-other[0],e.clientY-other[1])/d);
      // Keep the pinched point fixed while zooming and translating.
      const rect=canvas.getBoundingClientRect();
      const x=(other[0]+prev[0]-width)/2-rect.left-offsetX;
      const y=(other[1]+prev[1]-height)/2-rect.top-offsetY;
      move(dx/2+x*(1-zoom/before),dy/2+y*(1-zoom/before),true);
    } else if (touches.size===1) move(dx,dy,e.shiftKey);
    touches.set(e.pointerId,point(e));
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>touches.delete(e.pointerId);
  canvas.onkeydown=e=>{
    const keys = {ArrowUp:[0,26],ArrowDown:[0,-26],ArrowLeft:[26,0],ArrowRight:[-26,0]};
    if (keys[e.key]) move(...keys[e.key],e.shiftKey);
    else if (['+','=','-'].includes(e.key)) magnify(e.key==='-'?1/1.2:1.2);
    else return;
    e.preventDefault();
  };
  new ResizeObserver(resize).observe(canvas);
  document.addEventListener('visibilitychange',()=>{if (document.hidden) stop();});
  return {show,stop,seek};
}
