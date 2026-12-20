// Only the longitudinal phase changes. Keep the V tips on the measured axis.
// For balance compare cuts at opposite ends of each room, excluding openings.
function floorEndRuns(areas) {
  const ends = [];
  for (const i of [0,5,7]) {
    const [left,top,right,bottom] = areas[i];
    for (const z of [top,bottom]) {
      let spans = [[left,right]];
      for (const [x,a,u,b] of areas) {
        if ((z===top ? b : a)!==z) continue;
        spans = spans.flatMap(([l,r])=>[[l,Math.min(x,r)],[Math.max(u,l),r]])
          .filter(([l,r])=>r>l);
      }
      ends.push({z,spans,sum:0,count:0});
    }
  }
  return ends;
}

function scoreFloorShift(m,shift) {
  const layout = floorPattern.layout({...m,shift});
  // Merge before scoring. A board crossing a threshold needs only one blank.
  const parts = roomParts(layout,'all'), ends = floorEndRuns(layout.areas);
  const {L,W} = floorPattern;
  let short=W, smallCount=0, cuts=0, kept=0;
  for (const p of parts) {
    kept+=p.areaMM2;
    if (p.whole) continue;
    cuts++;
    // Same two extents as prepareTrialParts without building 153 sets of
    // cut diagrams. The shorter extent is not a guaranteed lock length.
    const [[x0,z0],[x1,z1]]=p.raw;
    const n=Math.hypot(x1-x0,z1-z0), u=(x1-x0)/n, v=(z1-z0)/n;
    let lo=Infinity, hi=-Infinity, top=Infinity, bottom=-Infinity;
    for (const poly of p.polygons) {
      let [prevX,prevZ]=poly.at(-1);
      for (const [x,z] of poly) {
        const a=x*u+z*v, b=z*u-x*v;
        lo=Math.min(lo,a); hi=Math.max(hi,a);
        top=Math.min(top,b); bottom=Math.max(bottom,b);
        if (p.type!=='F' && Math.abs(z-prevZ)<1e-6) {
          for (const end of ends) {
            if (end.last===p || Math.abs(end.z-z)>1e-6) continue;
            if (end.spans.some(([l,r])=>Math.min(r,Math.max(x,prevX))-Math.max(l,Math.min(x,prevX))>1e-6)) {
              end.last=p;
              end.count++;
              end.sum+=p.areaMM2/W;
            }
          }
        }
        prevX=x; prevZ=z;
      }
    }
    const extent=Math.min(hi-lo,bottom-top);
    if (extent<25) smallCount++; // inspection flag, not a product limit
    short=Math.min(short,extent);
  }
  // Equivalent full-width length (mm) of a cut = retained area / plank width.
  // Average the absolute end-to-end differences of the comparable rooms.
  let difference=0, rooms=0;
  for (let i=0;i<ends.length;i+=2) {
    const a=ends[i], b=ends[i+1];
    if (!a.count || !b.count) continue;
    difference+=Math.abs(a.sum/a.count-b.sum/b.count);
    rooms++;
  }
  const balance=rooms ? difference/rooms : 0;
  const count=parts.length, area=kept/1e6;
  // m² of offcuts if every retained piece starts with a fresh plank.
  const waste=Math.max(0,(count*L*W-kept)/1e6);
  return {shift,short,smallCount,cuts,balance,count,area,waste};
}

async function seekFloorShift(m,progress=()=>{},cancelled=()=>false) {
  const limit=76, margin=2, total=2*limit+1;
  const scores=[], candidates=[];
  progress(0,total);
  // Sample beyond the search limits as well, so both extremes are assessed
  // over the same five offsets. These guard samples are never offered.
  let until=0;
  for (let s=-limit-margin;s<=limit+margin;s++) {
    if (cancelled()) return null;
    if (Date.now()>=until) {
      await new Promise(resolve=>setTimeout(resolve,0));
      if (cancelled()) return null;
      until=Date.now()+7;
    }
    scores.push(scoreFloorShift(m,s));
    if (scores.length<2*margin+1) continue;
    const candidate=scores[margin];
    // ±2 mm in longitudinal placement only, not errors in room dimensions.
    candidate.nearby=Math.min(...scores.map(x=>x.short));
    candidates.push(candidate);
    scores.shift();
    progress(candidates.length,total);
  }
  if (cancelled()) return null;
  // Prioritize the worst nearby cut, comparing whole mm at search resolution.
  // Within that band avoid tiny pieces, waste and uneven ends. Ignore numeric
  // noise from polygon clipping before breaking ties.
  candidates.sort((a,b)=>
    Math.floor(b.nearby)-Math.floor(a.nearby) ||
    a.smallCount-b.smallCount ||
    Math.round((a.waste-b.waste)*1e6) ||
    Math.round(a.balance)-Math.round(b.balance) ||
    a.cuts-b.cuts || b.nearby-a.nearby || b.short-a.short ||
    Math.abs(a.shift)-Math.abs(b.shift));
  return candidates[0];
}
