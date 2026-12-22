// Four ordered corners (width, height, width, height) then two measurement
// points, all [x,y] pairs in the SAME image coordinate system. Return mm.
function photoDistance(points, widthMM, heightMM) {
  if (![widthMM,heightMM].every(n=>Number.isFinite(n) && n>0) ||
      !Array.isArray(points) || points.length!==6 ||
      !Array.from(points).every(p=>Array.isArray(p) && p.length===2 && Number.isFinite(p[0]) && Number.isFinite(p[1]))) {
    throw new Error('Velg en kjent størrelse og merk alle seks punktene.');
  }
  const diff=([x,y],[a,b])=>[x-a,y-b];
  const cross=([x,y],[a,b])=>x*b-y*a;
  const edges=points.slice(0,4).map((p,i)=>diff(points[(i+1)%4],p));
  const lengths=edges.map(v=>Math.hypot(...v));
  const orientation=Math.sign(cross(edges[0],edges[1]));
  if (!orientation || Math.min(...lengths)<Math.max(...lengths)*.025 ||
      !edges.every((v,i)=>orientation*cross(v,edges[(i+1)%4])>.075*lengths[i]*lengths[(i+1)%4])) {
    throw new Error('Merk hjørnene i rekkefølge rundt kanten. Hold kameraet mer rett over gulvet.');
  }
  // Express image points in the affine basis formed by the two edges at
  // corner 1. Corner 3 then determines the two remaining perspective terms.
  const origin=points[0], u=edges[0], v=diff(points[3],origin), det=cross(u,v);
  function basis(p) {
    const d=diff(p,origin);
    return [cross(d,v)/det,cross(u,d)/det];
  }
  const [a,b]=basis(points[2]), kx=(a+b-1)/a, ky=(a+b-1)/b;
  function rectify(p) {
    const [x,y]=basis(p);
    const w=1+(kx-1)*x+(ky-1)*y;
    if (!Number.isFinite(w) || w<.1 || w>10) {
      throw new Error('For skrått perspektiv. Ta nytt bilde mer rett ovenfra og flytt referansen nærmere målet.');
    }
    return [widthMM*kx*x/w,heightMM*ky*y/w];
  }
  const mapped=points.map(rectify);
  const length=Math.hypot(...diff(mapped[4],mapped[5]));
  if (!Number.isFinite(length) || length<.5) throw new Error('Merk to forskjellige endepunkter.');
  return length;
}

function installPhotoMeter(container, onValue) {
  const box=document.createElement('div');
  box.className='gf-meter';
  box.innerHTML=`
    <p class="gf-help"><strong>Fotoanslag</strong> · Nettleseren bruker et vanlig bilde uten LiDAR. Bildet behandles kun her. Kontrollmål med målebånd før kapp.</p>
    <select class="gf-ref" aria-label="Referanse på gulvet">
      <option value="a4">A4-ark · 297 × 210 mm</option>
      <option value="plank">Hel Palermo · ${survey.plank.length.toLocaleString('nb-NO')} × ${survey.plank.width.toLocaleString('nb-NO')} mm</option>
    </select>
    <p class="gf-setup"></p>
    <div class="gf-row">
      <label class="gf-file">Ta bilde<input aria-label="Ta bilde" type="file" accept="image/*" capture="environment"></label>
      <label class="gf-file">Velg bilde<input aria-label="Velg bilde" type="file" accept="image/*"></label>
    </div>
    <button class="gf-demo" type="button">Øv med et A4-ark på et eksempelbilde</button>
    <p class="gf-busy" role="status" hidden>Åpner bildet …</p>
    <p class="gf-error" role="alert" hidden></p>
    <div class="gf-editor" hidden>
      <div class="gf-directions">
        <svg width="76" height="56" viewBox="0 0 76 56" aria-hidden="true">
          <rect x="12" y="10" width="52" height="36" rx="2" fill="none" stroke="currentColor"/>
          <path d="M26 10h23l-5-4m5 4-5 4" stroke="currentColor" stroke-width="2" fill="none"/>
          <g font-size="12" font-weight="bold" text-anchor="middle" fill="currentColor">
            <text x="5" y="10">1</text><text x="71" y="10">2</text>
            <text x="71" y="54">3</text><text x="5" y="54">4</text>
          </g>
        </svg>
        <strong class="gf-step" role="status"></strong>
      </div>
      <div class="gf-frame">
        <canvas class="gf-photo" aria-label="Trykk for å merke hjørner og endepunkter. Dra for å justere."></canvas>
        <canvas width="224" height="224" class="gf-zoom" aria-hidden="true" hidden></canvas>
      </div>
      <div class="gf-row">
        <button type="button" class="gf-undo">Angre</button>
        <button type="button" class="gf-reset">Ny måling</button>
        <button type="button" class="gf-delete">Fjern bilde</button>
      </div>
      <p class="gf-help">Hold og dra for å finjustere. 1–4 følger kanten. A og B viser avstanden du måler. Små feil i hjørnene gir større utslag på lange mål.</p>
      <button type="button" class="gf-use" hidden></button>
    </div>`;
  container.append(box);
  const el=name=>box.querySelector('.gf-'+name);
  const select=el('ref'), editor=el('editor'), use=el('use'), photo=el('photo'), zoom=el('zoom');
  const raw=document.createElement('canvas'), ctx=photo.getContext('2d'), lens=zoom.getContext('2d');
  const labels=['1','2','3','4','A','B'];
  let points=[], history=[], drag=null, value=null, url=null, version=0, loaded=false, practice=false;
  const error=text=>{el('error').textContent=text; el('error').hidden=!text;};
  const setReference=()=>{
    const isA4=select.value==='a4';
    el('setup').textContent=(isA4?'Legg et flatt A4-ark':'Legg en hel planke med synlig dekorside')+
      ' midt mellom målepunktene. Ta bildet rett ovenfra med 1×. Få med begge endene og alle hjørnene. Alt må ligge på samme plan.'+
      (isA4?'':' Bruk dekorens hjørner uten klikklås. Tykkelsen gir ekstra usikkerhet.');
  };
  function paint(){
    if(!loaded || !photo.clientWidth) return;
    const w=photo.clientWidth,h=photo.clientHeight,scale=Math.min(2,window.devicePixelRatio||1);
    const map=([x,y])=>[x/raw.width*w,y/raw.height*h];
    if(photo.width!==Math.round(w*scale)) photo.width=Math.round(w*scale);
    if(photo.height!==Math.round(h*scale)) photo.height=Math.round(h*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.drawImage(raw,0,0,w,h);
    points.forEach((p,i)=>{
      if(i===0 || i===4) return;
      ctx.beginPath(); ctx.moveTo(...map(points[i-1])); ctx.lineTo(...map(p));
      if(i===3) ctx.lineTo(...map(points[0]));
      ctx.lineWidth=4;ctx.strokeStyle='#142c28';ctx.stroke();
      ctx.lineWidth=2;ctx.strokeStyle=i<4?'#9bffd0':'#ffbb56';ctx.stroke();
    });
    points.forEach((p,i)=>{
      const [x,y]=map(p);
      ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();
      ctx.strokeStyle='#13241d';ctx.lineWidth=2;ctx.stroke();
      const tx=Math.max(10,Math.min(w-10,x+12)),ty=y<26?y+18:y-16;
      ctx.beginPath();ctx.arc(tx,ty,10,0,Math.PI*2);ctx.fillStyle=i<4?'#9bffd0':'#ffbb56';ctx.fill();
      ctx.fillStyle='#10221b';ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(labels[i],tx,ty);
    });
    if(!drag) {zoom.hidden=true;return;}
    const [x,y]=points[drag.index],half=Math.max(8,14*raw.width/w);
    zoom.hidden=false;
    zoom.style.left=x<raw.width/2?'auto':'6px';
    zoom.style.right=x<raw.width/2?'6px':'auto';
    lens.fillStyle='#15231e';lens.fillRect(0,0,224,224);
    lens.drawImage(raw,x-half,y-half,2*half,2*half,0,0,224,224);
    lens.beginPath();lens.moveTo(112,0);lens.lineTo(112,106);lens.moveTo(112,118);lens.lineTo(112,224);
    lens.moveTo(0,112);lens.lineTo(106,112);lens.moveTo(118,112);lens.lineTo(224,112);
    lens.lineWidth=4;lens.strokeStyle='#142c28';lens.stroke();
    lens.lineWidth=2;lens.strokeStyle='#fff';lens.stroke();
  }
  function update(){
    error('');
    value=null;
    use.hidden=true;
    el('undo').disabled=!history.length;
    el('reset').disabled=!points.length;
    let message=[
      '1 av 6 · Merk starten av en langside.',
      '2 av 6 · Følg langsiden til neste hjørne.',
      '3 av 6 · Følg kortsiden til tredje hjørne.',
      '4 av 6 · Merk siste hjørne.',
      '5 av 6 · Merk A der målet starter.',
      '6 av 6 · Merk B der målet slutter.'
    ][points.length];
    const dims=select.value==='a4'?[297,210]:[survey.plank.length,survey.plank.width];
    if(points.length>=4) {
      try {
        const corners=points.slice(0,4);
        if(corners.some(([x,y],i)=>Math.hypot(x-corners[(i+1)%4][0],y-corners[(i+1)%4][1])<25)) {
          throw new Error('Referansen er for liten. Ta bildet nærmere.');
        }
        photoDistance([...corners,corners[0],corners[2]],...dims);
        if(points.length===6) {
          value=Math.round(photoDistance(points,...dims));
          message='Fotoanslag · ca. '+value.toLocaleString('nb-NO')+' mm';
          if(practice) message='Du målte '+value+' mm. Fasiten er 750 mm.';
          use.textContent=practice?'Avslutt øvelsen':'Bruk anslag på '+value.toLocaleString('nb-NO')+' mm';
          use.hidden=false;
        }
      } catch(err) { message=err.message; }
    }
    el('step').textContent=(practice?'Øvelse · ':'')+message;
    paint();
  }
  function reset() {
    drag=null;points=[];history=[];zoom.hidden=true;
    update();
  }
  function clear(){
    version++;
    if(url) URL.revokeObjectURL(url);
    url=null;loaded=false;editor.hidden=true;
    practice=false;
    select.disabled=el('demo').hidden=false;
    el('busy').hidden=true;
    raw.width=raw.height=1;
    photo.width=photo.height=1;
    lens.clearRect(0,0,224,224);
    reset();
  }
  async function load(file,demo=false){
    if(!file) return;
    clear();
    const stamp=version;
    const image=new Image();
    const src=url=URL.createObjectURL(file);
    el('busy').hidden=false;
    try {
      image.src=src;
      await image.decode();
      if(version!==stamp) return;
      const scale=Math.min(1,3200/Math.max(image.naturalWidth,image.naturalHeight));
      raw.width=Math.round(image.naturalWidth*scale);raw.height=Math.round(image.naturalHeight*scale);
      if(Math.min(raw.width,raw.height)<80) throw new Error();
      raw.getContext('2d').drawImage(image,0,0,raw.width,raw.height);
      photo.style.aspectRatio=raw.width+' / '+raw.height;
      photo.style.width='min(100%, '+(54*raw.width/raw.height)+'svh)';
      if(demo) {
        practice=select.disabled=true;
        select.value='a4';
        setReference();
      }
      el('demo').hidden=true;
      loaded=true;
      editor.hidden=false;
      update();
      el('directions').scrollIntoView({block:'start'});
    } catch {
      if(version===stamp) error('Bildet kunne ikke åpnes her. Ta et nytt bilde eller velg JPEG eller PNG.');
    } finally {
      URL.revokeObjectURL(src);
      if(version===stamp) {url=null; el('busy').hidden=true;}
    }
  }
  // A private local exercise goes through the same decode and pointer workflow
  // as a photo. Its result is never passed to the measurement form.
  el('demo').onclick=()=>{
    const sample=document.createElement('canvas');
    sample.width=1800;sample.height=1080;
    const g=sample.getContext('2d');
    g.scale(2,2);
    for(let i=0;i<6;i++) {
      g.fillStyle=['#bc9167','#c8a079','#c29a71'][i%3];
      g.fillRect(0,i*90,900,90);
      g.fillStyle='#916945';
      g.fillRect(0,i*90,900,2);
      g.fillRect(100+i*120,i*90,2,90);
    }
    g.shadowColor='#40281070';g.shadowBlur=12;g.shadowOffsetY=5;
    g.fillStyle='#fffefa';g.fillRect(301.5,165,297,210);
    g.shadowColor='transparent';
    g.textAlign='center';g.font='bold 44px system-ui';g.fillStyle='#526e63';
    g.fillText('A4',450,286);
    for(const [x,name] of [[75,'A'],[825,'B']]) {
      g.fillStyle='#193e33';g.fillText(name,x,218);
      g.beginPath();g.arc(x,270,21,0,Math.PI*2);g.fill();
      g.fillStyle='white';g.fillRect(x-13,268,26,4);g.fillRect(x-2,257,4,26);
    }
    const stamp=version;
    sample.toBlob(blob=>{if(stamp===version) load(blob,true);});
  };
  for(const input of box.querySelectorAll('input')) input.onchange=()=>{
    const file=input.files[0];
    input.value='';
    load(file);
  };
  const cursor=e=>{
    const r=photo.getBoundingClientRect();
    return [(e.clientX-r.left)*raw.width/r.width,(e.clientY-r.top)*raw.height/r.height];
  };
  function move(e){
    if(drag?.id!==e.pointerId) return;
    const p=cursor(e);
    const speed=drag.existing ? .4 : 1;
    points[drag.index]=p.map((n,i)=>Math.max(0,Math.min(i?raw.height:raw.width,
      drag.origin[i]+(n-drag.down[i])*speed)));
    paint();
  }
  photo.onpointerdown=e=>{
    if(!loaded || drag || e.button!==0) return;
    const p=cursor(e);
    let index=-1,near=(points.length===6?23:9)*raw.width/photo.clientWidth;
    points.forEach(([x,y],i)=>{
      const d=Math.hypot(x-p[0],y-p[1]);
      if(d<near) {index=i;near=d;}
    });
    if(index===-1 && points.length===6) return;
    photo.setPointerCapture(e.pointerId);
    const existing=index>=0, before=points.slice();
    if(!existing) {index=points.length;points.push(p);}
    drag={index,existing,before,origin:points[index],down:p,id:e.pointerId};
    use.hidden=true;
    paint();
  };
  photo.onpointermove=move;
  photo.onpointerup=e=>{
    if(drag?.id!==e.pointerId) return;
    move(e);
    history.push(drag.before);
    if(history.length>50) history.shift();
    drag=null;update();
  };
  photo.onpointercancel=photo.onlostpointercapture=e=>{
    if(drag?.id!==e.pointerId) return;
    points=drag.before;drag=null;update();
  };
  el('undo').onclick=()=>{if(history.length){drag=null;points=history.pop();update();}};
  el('delete').onclick=clear;
  el('reset').onclick=reset;
  select.onchange=()=>{setReference();reset();};
  use.onclick=()=>{
    if(practice) {clear();return;}
    if(value!==null && !drag) onValue(value);
  };
  const observer=new ResizeObserver(paint);
  observer.observe(photo);
  setReference();
  return ()=>{observer.disconnect();clear();box.remove();};
}
