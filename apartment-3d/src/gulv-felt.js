// Millimetres, origin at the clear kitchen aisle (600,600 in the plan).
// +x points into the dining room. The V tips point along +z toward the living room.
const floorPattern = (() => {
  const L = 609.6, W = 107.95, gap = 8, q = Math.SQRT1_2;
  const period = 2 * L * q, pitch = 2 * W * q, span = period + W * q;
  const cut = L * q;
  function board(type, col, row) {
    const a = type === 'A';
    const u = a ? 0 : L, v = a ? 0 : W - L;
    const du = a ? L : W, dv = a ? W : L;
    return [[u,v],[u+du,v],[u+du,v+dv],[u,v+dv]].map(([p,r]) =>
      [(p-r)*q + col*period, (p+r)*q + row*pitch]);
  }
  // Clip individual boards. Texture coordinates remain in the original
  // board's axes across the aisle, each recess and both sides of the doorway.
  function clip(points, [x0,z0,x1,z1]) {
    for (const [axis, sign, limit] of [[0,1,x0],[0,-1,x1],[1,1,z0],[1,-1,z1]]) {
      if (!points.length) return [];
      const result = [];
      let a = points[points.length - 1];
      for (const b of points) {
        const da = sign * (a[axis] - limit), db = sign * (b[axis] - limit);
        if ((da < 0) !== (db < 0)) {
          const f = da / (da - db);
          result.push([a[0]+f*(b[0]-a[0]), a[1]+f*(b[1]-a[1])]);
        }
        if (db >= 0) result.push(b);
        a = b;
      }
      points = result;
    }
    return points.filter((v,i) => {
      const prev = points[(i+points.length-1)%points.length];
      return Math.hypot(v[0]-prev[0],v[1]-prev[1]) > .00001;
    });
  }
  // Aisle, three appliance bays, kitchen reveal, dining room, wide reveal
  // and living room. Each opening joins its two fields through the wall.
  function rectangles({length:l, width:w, jamb, opening, bays, axis=l+1300, wide=1800, back=600,
    diningWidth=2340, diningLength=3580+back, livingWidth=5180, livingLength=4140, wall=100, reveal=100}, s) {
    const z=diningLength-back, x=l+reveal;
    return [
      [s,s,l-s,w-s],
      ...bays.map(({x,w:b,d},i) => i ? [x+s,w-s,x+b-s,w+d-s] : [x+s,-d+s,x+b-s,s]),
      [l-s,jamb+s,x+s,jamb+opening-s],
      [x+s,-back+s,x+diningWidth-s,z-s],
      [axis-wide/2+s,z-s,axis+wide/2-s,z+wall+s],
      [x+s,z+wall+s,x+livingWidth-s,z+wall+livingLength-s]
    ];
  }
  // Clockwise outside contour. Pair corresponding corners at two offsets
  // to illustrate a continuous frieze without crossing either opening.
  function contour([aisle,cooker,washer,cold,door,dining,passage,living]) {
    const [x0,z0,x1,z1]=aisle;
    const corners = [
      [x0,z0], [cooker[0],z0], [cooker[0],cooker[1]], [cooker[2],cooker[1]], [cooker[2],z0],
      [x1,z0], [x1,door[1]], [dining[0],door[1]],
      [dining[0],dining[1]], [dining[2],dining[1]], [dining[2],dining[3]],
      [passage[2],dining[3]], [passage[2],living[1]],
      [living[2],living[1]], [living[2],living[3]], [living[0],living[3]], [living[0],living[1]],
      [passage[0],living[1]], [passage[0],dining[3]], [dining[0],dining[3]],
      [dining[0],door[3]], [x1,door[3]],
      [x1,cold[3]], [cold[0],cold[3]], [cold[0],z1],
      [washer[2],z1], [washer[2],washer[3]], [washer[0],washer[3]], [washer[0],z1], [x0,z1]
    ];
    // Zero return at the window-side jamb makes this edge straight.
    if (door[1]===z0) corners.splice(5,2);
    return corners;
  }
  function intersection([a,b,c,d], [x,y,u,v]) {
    return [Math.max(a,x),Math.max(b,y),Math.min(c,u),Math.min(d,v)];
  }
  function layout(m, localRoom) {
    const center=m.width/2, doorCenter=m.jamb + m.opening/2;
    const regions=s=>localRoom ? localRoom.rectangles(s) : rectangles(m,s);
    const outer=regions(gap), areas=m.border ? regions(gap+W) : outer;
    const all=outer.map((_,i)=>i);
    const axis=localRoom?.axis ?? m.axis ?? m.length+1300, anchor=localRoom?.anchor ?? (-(m.back ?? 600)+gap+(m.shift ?? 0));
    // Anchor to the centre of the dining-to-living opening. All rooms use the same
    // grid even when toggling the frieze. A board's raw vertices and UVs
    // are identical on both sides of each logical room boundary.
    function boards(indices=all, crop) {
      const pieces = [];
      for (const area of indices) {
        const rect = crop ? intersection(areas[area],crop) : areas[area];
        const [x0,z0,x1,z1]=rect;
        if (x1<=x0 || z1<=z0) continue;
        const minCol=Math.floor((x0-axis-cut)/period);
        const maxCol=Math.ceil((x1-axis+cut+W*q)/period);
        for (let col = minCol; col <= maxCol; col++) {
          for (let row=Math.floor((z0-anchor)/pitch)-1; row<=Math.ceil((z1-anchor+cut)/pitch); row++) {
            for (const type of ['A','B']) {
              const raw = board(type,col,row).map(([x,z]) => [axis+x-cut,anchor+z-cut]);
              const points = clip(raw, rect);
              if (points.length >= 3) pieces.push({points,raw,row,col,type,area});
            }
          }
        }
      }
      return pieces;
    }
    // One plank wide. The mitres and end joints are a design study only.
    // Centre the full boards in each run, balancing the two end pieces.
    function borders(indices=all, crop) {
      if (!m.border) return [];
      const corners=localRoom?.contour || contour;
      const edge=corners(outer), inner=corners(areas), pieces=[];
      for (let row=0;row<edge.length;row++) {
        const next=(row+1)%edge.length;
        const runPoints=[edge[row],edge[next],inner[next],inner[row]];
        const [x,z]=edge[row], dx=Math.sign(edge[next][0]-x), dz=Math.sign(edge[next][1]-z);
        const along=runPoints.map(([u,v])=>(u-x)*dx+(v-z)*dz);
        const lo=Math.min(...along), hi=Math.max(...along);
        const count=Math.ceil((hi-lo)/L), offset=(hi-lo-count*L)/2;
        const point=(u,v)=>[x+dx*u-dz*v,z+dz*u+dx*v];
        for (let col=0;col<count;col++) {
          const a=lo+offset+col*L, b=a+L;
          const raw=[point(a,0),point(b,0),point(b,W),point(a,W)];
          const [x0,z0]=raw[0], [x1,z1]=raw[2];
          const bounds=[Math.min(x0,x1),Math.min(z0,z1),Math.max(x0,x1),Math.max(z0,z1)];
          const visible=crop ? intersection(bounds,crop) : bounds;
          for (const area of indices) {
            const rect=intersection(visible,outer[area]);
            if (rect[2]<=rect[0] || rect[3]<=rect[1]) continue;
            const points=clip(runPoints,rect);
            if (points.length>=3) pieces.push({points,raw,runPoints,row,col,type:'A',area});
          }
        }
      }
      return pieces;
    }
    return {areas, outer, center, doorCenter, axis, anchor, boards, borders};
  }
  return { L,W,gap,period,pitch,span,cut, board,clip,layout };
})();
