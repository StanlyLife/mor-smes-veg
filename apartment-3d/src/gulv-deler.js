// Include the adjoining areas before grouping. A plank crossing a reveal
// keeps the same ends in either room's trial, even across three areas.
function roomParts(layout, room) {
  const regions = room==='kitchen' ? [0,1,2,3,4,5] : undefined;
  const inRoom = room==='kitchen' ? p=>p.area<5 : room==='dining' ? p=>p.area===5 || p.area===6 : room==='living' ? p=>p.area===7 : ()=>true;
  const groups = new Map(), parts = [];
  const epsilon = 1e-5; // mm
  function collect(fragments, border) {
    for (const p of fragments) {
      const type = border ? 'F' : p.type;
      const key = [type, p.row, p.col].join('/');
      if (!groups.has(key)) groups.set(key, {type, fragments:[]});
      groups.get(key).fragments.push(p);
    }
  }
  collect(layout.boards(regions), false);
  collect(layout.borders(regions), true);

  // The clipping regions share straight horizontal or vertical boundaries.
  // Only a shared edge of positive length joins two fragments. A touch at a
  // corner, or two pieces of the same plank separated by a jamb, does not.
  function joined(a, b) {
    return a.some((p, i) => {
      const q = a[(i + 1) % a.length];
      const axis = Math.abs(p[0] - q[0]) < epsilon ? 0 : 1;
      if (Math.abs(p[axis] - q[axis]) >= epsilon) return false;
      const other = 1 - axis;
      const lo = Math.min(p[other], q[other]), hi = Math.max(p[other], q[other]);
      return b.some((u, j) => {
        const v = b[(j + 1) % b.length];
        if (Math.abs(p[axis] - u[axis]) >= epsilon || Math.abs(p[axis] - v[axis]) >= epsilon) return false;
        return Math.min(hi, Math.max(u[other], v[other])) - Math.max(lo, Math.min(u[other], v[other])) > epsilon;
      });
    });
  }
  function area(points) {
    return Math.abs(points.reduce((sum, [x,z], i) => {
      const [u,v] = points[(i + 1) % points.length];
      return sum + x*v - u*z;
    }, 0)) / 2;
  }
  for (const {type, fragments} of groups.values()) {
    while (fragments.length) {
      const start = fragments.findIndex(inRoom);
      if (start < 0) break;
      const [first] = fragments.splice(start, 1), connected = [first];
      for (const p of connected) {
        for (let i = fragments.length - 1; i >= 0; i--) {
          if (joined(p.points, fragments[i].points)) connected.push(fragments.splice(i,1)[0]);
        }
      }
      const {raw, row, col} = first;
      const polygons = connected.map(p => p.points);
      const areas = [...new Set(connected.map(p => p.area))].sort((a,b) => a-b);
      const areaMM2 = polygons.reduce((sum, polygon) => sum + area(polygon), 0);
      parts.push({type, raw, polygons, areas, row, col, areaMM2,
        whole:Math.abs(areaMM2 - floorPattern.L * floorPattern.W) < 1e-4});
    }
  }
  return parts;
}

function kitchenParts(layout) { return roomParts(layout,'kitchen'); }
