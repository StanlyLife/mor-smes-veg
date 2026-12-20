// Plank-local millimetres seen from above. Rotate B in the plane of
// the floor, without flipping the decor or swapping the short ends.
function plankCutData(part) {
  const {raw} = part;
  const dist = (a,b) => Math.hypot(b[0]-a[0],b[1]-a[1]);
  const shortFirst = dist(raw[0],raw[1]) < dist(raw[0],raw[3]);
  const origin = raw[shortFirst ? 3 : 0], end = raw[shortFirst ? 0 : 1];
  const along = end.map((v,i) => (v-origin[i])/dist(origin,end));
  const across = [-along[1],along[0]];
  const length = floorPattern.L, width = floorPattern.W;
  const eps = 1e-6, vertices = [];
  function local([x,z]) {
    const project = ([u,v],max) => {
      const d = (x-origin[0])*u+(z-origin[1])*v;
      return Math.abs(d)<eps ? 0 : Math.abs(max-d)<eps ? max : d;
    };
    const p = [project(along,length),project(across,width)];
    const same = vertices.find(q => dist(p,q)<eps);
    if (same) return same;
    vertices.push(p);
    return p;
  }
  const polygons = part.polygons.map(poly => poly.map(local));
  const cross = (a,b,p) => (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
  // A single plank may pass from the aisle through an opening or into
  // a recess. Split at T-junctions first, then cancel opposite edges.
  const edges = [];
  for (const poly of polygons) {
    for (let i=0;i<poly.length;i++) {
      const a=poly[i], b=poly[(i+1)%poly.length], n=dist(a,b);
      if (n<eps) continue;
      const split = vertices.filter(p => Math.abs(cross(a,b,p)) < eps*n &&
        dist(a,p)+dist(b,p) <= n+eps).sort((p,q) => dist(a,p)-dist(a,q));
      for (let k=1;k<split.length;k++) {
        const p=split[k-1], q=split[k];
        const back=edges.findIndex(([u,v])=>u===q && v===p);
        if (back<0) edges.push([p,q]);
        else edges.splice(back,1);
      }
    }
  }
  // Drop redundant points along straight cuts, keeping true inner corners.
  const boundary = [];
  while (edges.length) {
    const [a,b] = edges.pop();
    const next=edges.findIndex(([p,q])=>p===b && Math.abs(cross(a,q,b))<eps*dist(a,q));
    if (next>=0) edges[next][0]=a;
    else {
      const prev=edges.findIndex(([p,q])=>q===a && Math.abs(cross(p,b,a))<eps*dist(p,b));
      if (prev>=0) edges[prev][1]=b;
      else boundary.push([a,b]);
    }
  }
  const segments = boundary.filter(([[x,y],[u,v]]) =>
    !(x===u && (x===0 || x===length)) && !(y===v && (y===0 || y===width)));
  segments.sort((a,b)=>Math.min(a[0][0],a[1][0])-Math.min(b[0][0],b[1][0]));
  // The stock corner can end up in the waste. Locate a real corner of
  // the retained piece to transfer both coordinates back to the floor.
  const mark=boundary.flat().reduce((p,q)=>Math.hypot(...p)<=Math.hypot(...q)?p:q);
  const floorMark=origin.map((x,i)=>x+mark[0]*along[i]+mark[1]*across[i]);
  return {origin,along,across,length,width,polygons,boundary,segments,mark,floorMark};
}

// Width changes affect label spacing. Ignore the height change caused
// by updating the viewBox and retain just one observer per diagram.
const cutViews = new WeakMap();
function renderPlankCut(svg,part) {
  const available=svg.clientWidth;
  if (typeof ResizeObserver!=='undefined' && !cutViews.has(svg)) {
    const observer=new ResizeObserver(()=>{
      const current=cutViews.get(svg);
      if (svg.clientWidth && svg.clientWidth!==current.width && svg.hasChildNodes()) {
        renderPlankCut(svg,current.part);
      }
    });
    observer.observe(svg);
  }
  cutViews.set(svg,{width:available,part});
  const data = part.shape || plankCutData(part);
  const {length,width,polygons,segments} = data;
  const cuts = segments.length>0;
  const name = (part.type==='F' ? 'Frise ' : 'Bord ')+(part.id||part.type);
  const num = n => n.toLocaleString('nb-NO',{maximumFractionDigits:n===width?2:1});
  const size = num(length)+' × '+num(width)+' mm';
  const point = ([x,y]) => num(x)+' mm fra venstre og '+num(y)+' mm fra toppen';
  const instructions = segments.map(([a,b])=>'Fra '+point(a)+' til '+point(b)+'.').join(' ');
  svg.replaceChildren();
  svg.setAttribute('role','img');
  svg.setAttribute('aria-label',name+' med dekorsiden opp, '+size+'. Nullpunkt øverst til venstre. '+
    (cuts ? 'Behold grønt felt. Skravert felt er avkapp. '+instructions : 'Hel planke uten kapp.'));
  const w=Math.max(316,Math.min(available||378,620)), pad=12, scale=(w-2*pad)/length;
  const h=width*scale, top=cuts?58:34, bottom=top+h, footer=bottom+(cuts?53:24);
  const fs=w<380?12:14, ink='#1d3029', muted='#49584f', kept='#a6d4b8', rest='#f7e1d3', cut='#a63b17';
  const xs=polygons.flat().map(p=>p[0]), ys=polygons.flat().map(p=>p[1]);
  const x0=Math.min(...xs), y0=Math.min(...ys);
  const dx=Math.max(...xs)-x0, dy=Math.max(...ys)-y0;
  const detail=cuts && Math.max(dx,dy)<60;
  const height=footer+(detail?90:16);
  svg.setAttribute('viewBox','0 0 '+w+' '+height);
  function add(tag,attrs) {
    const el=document.createElementNS(svg.namespaceURI,tag);
    for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
    svg.append(el);
    return el;
  }
  function text(x,y,value,anchor='start',color=ink,weight=600,size=fs) {
    add('text',{x,y,fill:color,'text-anchor':anchor,'font-size':size,'font-weight':weight,
      'dominant-baseline':'central'}).textContent=value;
  }
  const line=(d,color,thickness=1)=>add('path',{d,fill:'none',stroke:color,'stroke-width':thickness,'stroke-linejoin':'round'});
  const datum=(cx,cy)=>add('circle',{cx,cy,r:4.1,fill:'#ffb24d',stroke:'#57310d','stroke-width':1.5});
  const xy=([u,v])=>[pad+u*scale,top+v*scale];
  function waste(x,y,b,d) {
    add('rect',{x,y,width:b,height:d,fill:rest});
    let hatch='';
    for (let k=7;k<b+d;k+=7) {
      hatch+='M'+[x+Math.max(0,k-d),y+Math.min(k,d)]+'L'+[x+Math.min(k,b),y+Math.max(0,k-b)];
    }
    line(hatch,'#b5795d',.9);
  }
  add('rect',{width:w,height,rx:9,fill:'#f4f1e9'});
  text(pad,17,name+' · Dekorside opp');
  text(w-pad,17,size,'end',muted,500);
  if (cuts) waste(pad,top,w-pad*2,h);
  add('path',{d:polygons.map(poly=>'M'+poly.map(xy).join('L')+'Z').join(''),fill:kept});
  add('rect',{x:pad,y:top,width:w-pad*2,height:h,fill:'none',stroke:ink,'stroke-width':1.25});
  if (!cuts) {
    text(w/2,top+h/2,'Hel planke · Ingen kapping','middle',ink,700);
    datum(pad,footer);
    text(pad+11,footer,'Nullpunkt øverst til venstre','start',muted,500);
  } else {
    const contour=segments.map(([a,b])=>'M'+xy(a)+'L'+xy(b)).join('');
    line(contour,'#fffdf7',4.5);
    line(contour,cut,2.5);
    // A coordinate belongs to the original, uncut plank. Marks on short
    // ends measure down from the upper edge. A notch needs both distances.
    const marks = [...new Set(segments.flat())].map(p=>{
      const [u,v]=p, [x,y]=xy(p);
      const horizontal=v===0 || v===width, vertical=u===0 || u===length;
      const value = (horizontal || !vertical ? '→'+num(u) : '') +
        (!horizontal ? (vertical?'':' ')+'↓'+num(v) : '');
      const leadX=vertical && !horizontal ? x+(u===0?-6:6) : x;
      return {x,y,leadX,value,above:v<width/2};
    });
    for (const above of [true,false]) {
      const row=marks.filter(p=>p.above===above).sort((a,b)=>a.leadX-b.leadX);
      if (!row.length) continue;
      const edge=above?top:bottom, sign=above?-1:1;
      // Spread close mitre and notch labels, keeping leaders in order.
      const widths=row.map(m=>fs*(m.value.length*.61+.95));
      const factor=Math.min(1,(w-8)/widths.reduce((a,b)=>a+b,0));
      // Centre each group of neighbours over their attachment points.
      let left=-Infinity;
      for (let i=0;i<row.length;i++) {
        const m=row[i];
        m.half=widths[i]*factor/2;
        m.center=Math.max(m.leadX,left+m.half);
        left=m.center+m.half;
      }
      let right=Infinity;
      for (let i=row.length-1;i>=0;i--) {
        const m=row[i];
        const center=Math.min(m.leadX,right-m.half);
        right=center-m.half;
        m.center=(center+m.center)/2;
      }
      left=4;
      let space=w-8;
      for (const m of row) space-=2*m.half;
      for (const m of row) {
        const move=Math.max(0,Math.min(space,m.center-left-m.half));
        m.center=left+move+m.half;
        space-=move;
        left=m.center+m.half;
        const d='M'+[m.x,m.y]+'H'+m.leadX+'V'+(edge+sign*4)+'L'+[m.center,edge+sign*12];
        line(d,'#fffdf7',2.5);
        line(d,muted,1);
        add('circle',{cx:m.x,cy:m.y,r:2.4,fill:cut});
        text(m.center,edge+sign*21,m.value,'middle',ink,650,fs*factor);
      }
    }
    datum(pad,footer);
    text(pad+10,footer,'Målepunkt');
    add('rect',{x:w*.295,y:footer-6,width:13,height:12,fill:kept,stroke:'#557c69'});
    text(w*.295+19,footer,'Behold');
    waste(w*.545,footer-6,14,12);
    text(w*.545+19,footer,'Avkapp');
    line('M'+[w*.795,footer]+'h15',cut,2.5);
    text(w*.795+20,footer,'Snitt');
  }
  if (!data.mark[0] && !data.mark[1]) datum(pad,top);

  const locate=convert=>{
    if (data.mark[0] || data.mark[1]) datum(...convert(data.mark));
  };
  locate(xy);
  if (detail) {
    // A tiny remnant can be obscured by the cut lines at full scale.
    // Keep its orientation in the enlarged view and show its bounding box.
    const zoom=Math.min(84/dx,46/dy), mid=footer+52;
    const enlarge=([x,y])=>[60+(x-x0-dx/2)*zoom,mid+(y-y0-dy/2)*zoom];
    line('M'+[pad,footer+17]+'H'+(w-pad),'#d3cec1');
    add('path',{d:polygons.map(poly=>'M'+poly.map(enlarge).join('L')+'Z').join(''),fill:kept});
    for (const edge of data.boundary) line('M'+edge.map(enlarge).join('L'),segments.includes(edge)?cut:ink,2);
    locate(enlarge);
    text(116,mid-10,'Forstørret · Liten bit','start',cut,700);
    text(116,mid+10,'Yttermål '+num(dx)+' × '+num(dy)+' mm');
  }
  return data;
}
