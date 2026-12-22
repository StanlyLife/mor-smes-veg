// Apartment survey. Distances in mm, relative to the inside corner of the
// kitchen window wall. Edit here, then regenerate the budget, pages and bakes.
// Room dimensions and positions are from the plan unless marked as measured.
const survey = (() => {
  const ceiling = 2400, exterior = 200, wall = 100, bedroomWall = 120, bathExterior = 140;
  const kitchenW = 3550, kitchenL = 2220, diningW = 2340, diningL = 4180;
  const bathW = 2060, bathL = 1800, bathDrop = 200;
  const bed1W = 2720, bed2W = 2280, bed2L = 2970, entryL = 1090;
  const balcony = { x: 3620, width: 3970, depth: 2000 };
  // 325 cm outer frame, 15 cm at each end. Corner offset still from sketch.
  const livingWindow = {
    frame: 3250, inset: 150, corner: 80,
    get width() { return this.frame - 2 * this.inset; },
    get center() { return this.corner + this.frame / 2; }
  };
  // 70 cm to the outside of the trim on BOTH sides. Opening is provisional.
  const bed2Door = {
    wall: bed2W, side: 700, opening: 800,
    get frame() { return this.wall - 2 * this.side; },
    get trim() { return (this.frame - this.opening) / 2; }
  };
  // Photos 1308–11: estimates between finished jambs, not rough openings.
  const wide = 1935, opening = 895, axisOffset = 30, farJamb = 40;
  const back = 600, endDepth = 600, length = kitchenW - endDepth, width = kitchenL - 2 * back;
  const jamb = width - opening - farJamb;
  const coldWidth = 1200;
  const bays = [{x:300, w:610, d:back}, {x:900, w:600, d:back}, {x:length-coldWidth, w:coldWidth, d:back}];
  const balconyDoor = {center:525, width:890}, diningWindow = {center:1640, width:950};
  const m = mm => mm / 1000, metres = pair => pair.map(m);
  const xDining = kitchenW + wall, xBed1 = xDining + diningW + bedroomWall;
  const xEast = xBed1 + bed1W, xBed2 = kitchenW - bed2W;
  const zBath = kitchenL + wall, zEntry = zBath + bathL + bathExterior;
  const zLiving = diningL + wall, zBed2 = zEntry + entryL + wall, zEnd = zBed2 + bed2L;
  const livingW = xEast - xDining, livingL = zEnd - zLiving;
  const hallW = kitchenW - bathW - wall, hallL = zEntry - zBath;
  const axis = xDining + diningW / 2 + axisOffset;
  const passage = zEntry + entryL - zLiving;
  // Shared texture footprint in metres. Leave space beyond the outer wall.
  const mapExtent = mm => Math.ceil((mm + exterior) / 400) * 400 / 1000;
  const lightmap = {width:mapExtent(xEast), depth:mapExtent(zEnd)};
  const guide = {
    shifts: {
      border: {main:58, gang:-16, soverom1:-51, soverom2:11},
      plain: {main:-54, gang:-53, soverom1:-19, soverom2:58}
    },
    length, width, endDepth, back, bays, opening, jamb, farJamb, reveal:wall, wide, wall,
    axisOffset, axis:axis-endDepth, diningWidth:diningW, diningLength:diningL,
    livingWidth:livingW, livingLength:livingL, gangWidth:bed2W, gangLength:entryL,
    hallWidth:hallW, hallLength:hallL, bed1Width:bed1W, bed1Length:diningL,
    bed2Width:bed2W, bed2Length:bed2L, passage, passageOffset:zLiving-zEntry,
    balconyDoor, diningWindow
  };
  const rooms = {
    r_kitchen:[[kitchenW,kitchenL]], r_dining:[[diningW,diningL]],
    r_bed1:[[bed1W,diningL]], r_bed2:[[bed2W,bed2L]], r_living:[[livingW,livingL]],
    r_entry:[[bed2W,entryL],[hallW,hallL]], r_bath:[[bathW,bathL]]
  };
  // Inside corners for the main rectangle of each room, including the wide
  // end of the L-shaped entry. Furnishing presets use these same boundaries.
  const origins = {
    r_kitchen:[0,0], r_dining:[xDining,0], r_bed1:[xBed1,0], r_bed2:[xBed2,zBed2],
    r_living:[xDining,zLiving], r_entry:[xBed2,zEntry], r_bath:[0,zBath]
  };
  const bounds = {};
  const budget = {ceilingHeight:m(ceiling), rehabDrop:m(70)};
  for (const [key, parts] of Object.entries(rooms)) {
    const [x,z] = origins[key], [[width,length]] = parts;
    bounds[key] = {x:m(x),z:m(z),right:m(x+width),bottom:m(z+length),center:metres([x+width/2,z+length/2])};
    const perimeter = parts.reduce((sum,[w,l]) => sum+2*(w+l),0)
      - (key==='r_entry' ? 2*hallW : 0) - (['r_entry','r_living'].includes(key) ? passage : 0);
    budget[key] = {dimensions:parts.map(metres), area:parts.reduce((sum,[w,l])=>sum+w*l,0)/1e6,
      perimeter:m(perimeter), openings:0};
  }
  const h = wall/2, e = exterior/2, k = kitchenW+h, b = xBed1-bedroomWall/2, r = xEast+e;
  const top = -e, left = xBed2-e, end = zEnd+e, cross = diningL+h, mid = zEntry+entryL+h;
  const bathSide = bathW+h, bathTop = kitchenL+h, bathBottom = zEntry-bathExterior/2;
  // Floor-contact areas in the existing kitchen with the appliances out.
  // The alternative IKEA kitchen is a separate furnishing proposal.
  const [cooker, washer, cold] = bays;
  const run = (start, stop, z, d, type='base') => ({
    type, x:m(endDepth+(start+stop)/2), z:m(z+d/2), w:m(stop-start), d:m(d), rot:z?180:0
  });
  const cabinets = [
    {type:'base', x:m(endDepth/2), z:m(kitchenL/2), w:m(kitchenL), d:m(endDepth), rot:90},
    run(0,cooker.x,0,back), run(cooker.x+cooker.w,1500,0,back),
    run(1500,1900,0,back), run(1900,length,0,back,'counter_open'),
    run(0,washer.x,kitchenL-back,back,'sink'),
    run(washer.x+washer.w,cold.x,kitchenL-back,back)
  ];
  const builtIns = {
    shaft:{x:.55,z:m(zBath+240),w:1.1,d:.48,h:m(ceiling)},
    cistern:{x:m((1100+bathW)/2),z:m(zBath+85),w:m(bathW-1100),d:.17,h:m(ceiling)},
    hall:{x:m(kitchenW-240),z:m(zBath+940),w:1.88,d:.48,h:2.36,rot:270},
    bedroom:{x:m(xBed1+bed1W/2),z:m(diningL-290),w:m(bed1W),d:.58,h:2.36,rot:180}
  };
  const openings = {};
  function O(id,type,pos,w,height,faces,sill=0,props={}) {
    for (const key of faces) {
      const room = budget['r_'+key];
      room.openings = +(room.openings + w*height/1e6).toFixed(8);
    }
    return openings[id] = {id,type,pos:m(pos),w:m(w),h:m(height),sill:m(sill),...props};
  }
  const W = (id,a,b,t,openings=[],finish={}) => ({id,a:metres(a),b:metres(b),t:m(t),openings,finish});
  const yellow = {B:'clad_yellow'};
  const walls = [
    W('e1a',[top,top],[k,top],exterior,[O('o_kwin','window',2700,1500,1150,['kitchen'],950,{panes:1})]),
    W('e1b',[k,top],[b,top],exterior,[
      O('o_bdoor','balcony',h+balconyDoor.center,balconyDoor.width,2050,['dining'],0,{hinge:'start',swing:-1,open:30}),
      O('o_dwin','window',h+diningWindow.center,diningWindow.width,1450,['dining'],600,{panes:1})],yellow),
    W('e1c',[b,top],[r,top],exterior,[O('o_b1win','window',1115,1000,1200,['bed1'],850,{panes:2})],{...yellow}),
    W('e2',[r,top],[r,end],exterior,[],{B:'clad_gable'}),
    W('e3',[r,end],[left,end],exterior,[
      O('o_lwin','window',e+livingWindow.center,livingWindow.width,1300,['living'],780,{panes:3,frameInset:m(livingWindow.inset)}),
      O('o_b2win','window',r-xBed2-1700,1000,1200,['bed2'],850,{panes:2})]),
    W('e4',[left,end],[left,bathBottom],exterior,[O('o_front','front',end-zEntry-640,900,2050,['entry'],0,{hinge:'end',swing:1,open:0})]),
    W('e5',[bathSide,bathBottom],[top,bathBottom],bathExterior),
    W('e6',[top,bathBottom],[top,top],exterior),
    W('i1',[k,top],[k,cross],wall,[O('o_kdoor','opening',e+back+jamb+opening/2,opening,2020,['kitchen','dining'])]),
    W('i2',[top,bathTop],[k,bathTop],wall),
    W('i3',[bathSide,bathTop],[bathSide,bathBottom],wall,[O('o_bath','door',990,700,2000,['bath','entry'],0,{hinge:'start',swing:1,open:40})]),
    W('i4',[left,mid],[k,mid],wall,[O('o_b2door','door',e+bed2W/2,bed2Door.opening,2020,['entry','bed2'],0,
      {hinge:'start',swing:1,open:80,casingWidth:m(bed2Door.trim)})]),
    W('i5',[k,mid],[k,end],wall),
    {...W('i6',[k,cross],[k,mid],wall),open:true}, // virtual room boundary, no wall
    W('i7',[k,cross],[b,cross],wall,[O('o_dopen','opening',axis-k,wide,2100,['living','dining'])]),
    W('i8',[b,cross],[r,cross],wall),
    W('i9',[b,top],[b,cross],bedroomWall,[O('o_b1door','door',2930,800,2020,['dining','bed1'],0,{hinge:'start',swing:-1,open:50})])
  ];
  Object.assign(budget.r_bath,{doorWidth:openings.o_bath.w,doorHeight:openings.o_bath.h,tileHeight:m(ceiling-bathDrop)});
  if (bed2Door.trim<0 || jamb<0 || passage<=0 || wide/2+Math.abs(axisOffset)>=diningW/2 ||
      livingWindow.frame+livingWindow.corner>livingW || bays[1].x+bays[1].w>=bays[2].x)
    throw new Error('Kontroller målene for åpninger og kjøkkennisjer i survey.js');
  return {walls,openings,rooms,bounds,budget,cabinets,builtIns,guide,livingWindow,bed2Door,balcony,axis,wall,exterior,lightmap,
    xEast,xDining,xBed1,xBed2,zBath,zLiving,zEnd,zEntry,zBed2,ceiling,bathDrop,
    plank:{length:609.6,width:107.95,gap:8}};
})();
const { livingWindow, bed2Door } = survey;
if (typeof module !== 'undefined' && module.exports) module.exports = survey;
