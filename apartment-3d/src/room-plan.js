// Draw the static, printable survey outline in the editor's coordinate
// system. The guide fills the four groups with its actual cut polygons.
module.exports = function roomPlan(template, survey) {
  const {guide:g, balcony, rooms, xBed1, xBed2, xDining, xEast, zBed2, zBath, zLiving,
    zEntry, zEnd, axis, exterior, livingWindow, bed2Door} = survey;
  const n = mm => +(mm/20).toFixed(4); // 50 SVG units per metre
  const cm = mm => String(mm/10).replace('.',',');
  const xy = (x,z) => n(x)+' '+n(z);
  const rect = (x,z,w,h) => `<rect x="${n(x)}" y="${n(z)}" width="${n(w)}" height="${n(h)}"/>`;
  const group = (id,x,z) => `<g id="pg-${id}" transform="translate(${xy(x,z)}) scale(.05)"/>`;
  const label = (x,z,text,width=82,measure=false) => {
    const h=measure?22:30;
    return `<g transform="translate(${xy(x,z)})" text-anchor="middle" font-weight="600">
      <rect x="${-width/2}" y="${-h/2}" width="${width}" height="${h}" rx="5" fill="${measure?'#3c3027':'#fffaf0'}"/>
      <text y="${measure?5:6}" font-size="${measure?14:17}" fill="${measure?'#fffdf7':'#1b211e'}">${text}</text></g>`;
  };
  const holes = [];
  for (const w of survey.walls) for (const o of w.openings) {
    if (o.type==='opening') continue; // included in the continuous floor
    const dx=Math.sign(w.b[0]-w.a[0]), dz=Math.sign(w.b[1]-w.a[1]);
    const x=(w.a[0]+o.pos*dx)*1000, z=(w.a[1]+o.pos*dz)*1000;
    const span=o.w*1000, t=w.t*1000, half=span/2;
    holes.push(`<g id="pg-${o.id==='o_b2door'?'bedroom-door':o.id==='o_lwin'?'living-window':o.id}"
      transform="translate(${xy(x,z)}) rotate(${dz?90:0})" fill="${o.type==='door'?'#c4ab8f':'#fffdf7'}">`,
      rect(-half,-t/2,span,t));
    if (o.type==='window') {
      holes.push(`<path d="M${n(-half)} 0H${n(half)}"/>`);
      for(let i=1;i<o.panes;i++) holes.push(`<path d="M${xy(-half+span*i/o.panes,-t/2)}v${n(t)}"/>`);
    }
    if (o.frameInset) holes.push(`<title>Stuevindu med ${cm(livingWindow.frame)} cm karm og ${cm(span)} cm vindusfelt</title>`,rect(-livingWindow.frame/2,-t/2,livingWindow.frame,40));
    if (o.casingWidth) {
      holes.push(`<title>Soverom 2 · ${cm(bed2Door.side)} cm fra hvert hjørne til dørlisten</title><g fill="#fffdf7">`,
        rect(-bed2Door.frame/2,-t/2-10,bed2Door.trim,t+20),rect(half,-t/2-10,bed2Door.trim,t+20),'</g>');
    }
    holes.push('</g>');
  }
  const cabinets=survey.cabinets.map(({x,z,w,d,rot})=>{
    if (rot%180) [w,d]=[d,w];
    return rect((x-w/2)*1000,(z-d/2)*1000,w*1000,d*1000);
  }).join('');
  const center=(x,w)=>x+w/2;
  const [bathW,bathL]=rooms.r_bath[0], liveX=center(xDining,g.livingWidth), liveZ=center(zLiving,g.livingLength);
  const lower=zEnd-220, centerArch=g.diningLength+g.wall/2;
  const sightline=`M${xy(axis,160)}V${n(lower)}M${xy(axis-230,lower-300)}l11.5 15l11.5-15`;
  const drawing = `<path d="M${xy(-exterior,-exterior)}H${n(xEast+exterior)}V${n(zEnd+exterior)}H${n(xBed2-exterior)}V${n(zEntry)}H${n(-exterior)}Z" fill="#eee8dd" stroke="#413e37" stroke-width="1.6"/>
    <g fill="#e1e0d7" stroke="#85877c" stroke-width="1.2">
      ${rect(0,zBath,bathW,bathL)}
      <g stroke-dasharray="5 4">${rect(balcony.x,-exterior-balcony.depth,balcony.width,balcony.depth)}</g>
    </g>
    <g fill="#5b6059" text-anchor="middle" font-weight="600" font-size="17">
      <text x="${n(center(balcony.x,balcony.width))}" y="-65">Balkong</text>
      <text x="${n(center(balcony.x,balcony.width))}" y="-44" font-weight="400" font-size="15">Utelatt</text>
      <text x="${n(bathW/2)}" y="${n(center(zBath,bathL))-6}">Bad</text>
      <text x="${n(bathW/2)}" y="${n(center(zBath,bathL))+15}" font-weight="400" font-size="15">Utelatt</text>
    </g>
    <g fill="#ddd8ca" stroke="#888171">${cabinets}</g>
    <g id="pg-passage" fill="#a5795c" stroke="#f5d9b1" stroke-dasharray="2 2" stroke-width=".6">
      <title>Åpen passasje · kontroller overgangen mellom prøvefeltene på stedet</title>
      ${rect(xDining-g.reveal,zLiving,g.reveal,g.passage)}
    </g>
    ${group('connected',g.endDepth,g.back)}
    ${group('gang',xBed2,zBath)}
    ${group('soverom1',xBed1,0)}
    ${group('soverom2',xBed2,zBed2)}
    <g stroke="#655d50" stroke-width="1.2">${holes.join('')}</g>
    <g fill="none"><path d="${sightline}" stroke="#fffaf0" stroke-width="5" opacity=".94"/>
      <path d="${sightline}" stroke="#174f3e" stroke-width="3.6" stroke-dasharray="10 5"/></g>
    <use href="#pg-mid" x="${n(liveX)}" y="${n(liveZ)}"/>
    <use href="#pg-mid" x="${n(axis)}" y="${n(centerArch)}"/>
    ${label(g.endDepth+g.length*.38,g.back+g.width/2,'Kjøkken')}
    ${label(center(xDining,g.diningWidth),g.diningLength/2,'Spisestue',98)}
    ${label(center(xBed1,g.bed1Width),g.bed1Length/2,'Soverom 1',102)}
    ${label(g.length+g.endDepth-g.hallWidth/2,zBath+g.hallLength/2,'Gang',54)}
    ${label(xBed2+g.gangWidth*.36,zEntry+g.gangLength/2,'Entré',62)}
    ${label(center(xBed2,g.bed2Width),center(zBed2,g.bed2Length),'Soverom 2',98)}
    ${label(liveX,liveZ+800,'Stue',60)}
    ${label(xDining-550,g.back+g.width+460,cm(g.opening)+' cm',72,true)}
    ${label(xBed1-60,(survey.openings.o_b1door.pos*1000-exterior/2),cm(survey.openings.o_b1door.w*1000)+' cm',56,true)}
    ${label(axis+g.wide/2+685,centerArch,cm(g.wide)+' cm',80,true)}
    ${label(xDining-g.reveal/2,zLiving+g.passage/2,cm(g.passage)+' cm',66,true)}
    ${label(center(xBed2,g.bed2Width),zBed2+370,[bed2Door.side,bed2Door.frame,bed2Door.side].map(cm).join(' · ')+' cm',112,true)}`;
  return template.replace('{{wide}}',cm(g.wide)).replace('<!-- SURVEY_GEOMETRY -->', drawing);
};
