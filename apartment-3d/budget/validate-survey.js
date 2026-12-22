// Run before publishing any page, even on hosts without Python or Excel.
module.exports = function validateSurvey(data, survey) {
  const b = survey.budget;
  const requireMatch = (ok, label) => {
    if (!ok) throw new Error('Måleavvik i ' + label + '. Kjør python3 apartment-3d/budget/sync-workbook.py --apply-survey');
  };
  const roomIds = new Set(data.rooms.map(r => r.id));
  requireMatch(roomIds.size === data.rooms.length && data.bathroom.id === 'r_bath' &&
    Object.keys(survey.rooms).every(id => (id !== 'r_bath') === roomIds.has(id)), 'romlisten');
  requireMatch(data.assumptions.ceilingHeight === b.ceilingHeight, 'takhøyden');
  for (const r of data.rooms) {
    const ref = b[r.id];
    requireMatch(ref && JSON.stringify(ref.dimensions) === JSON.stringify(r.dimensions) &&
      r.floorArea === ref.area && r.wallPerimeter === ref.perimeter && r.openingArea === ref.openings &&
      Math.abs(r.wallArea - (ref.perimeter*b.ceilingHeight - ref.openings)) < 1e-6, r.id);
  }
  const bath = b.r_bath, [width,depth] = bath.dimensions[0], a = data.bathroom.assumptions;
  requireMatch(a.width === width && a.depth === depth && a.height === bath.tileHeight &&
    a.doorWidth === bath.doorWidth && a.doorHeight === bath.doorHeight && data.bathroom.floorArea === bath.area &&
    Math.abs(data.bathroom.wallArea - (bath.perimeter*bath.tileHeight - bath.openings)) < 1e-6, 'badet');
  for (const [id,[w,l]] of [['bathroom',[depth,width]],['hallway',b.r_entry.dimensions[1]]]) {
    const room = data.ceilingPanels.rooms.find(r => r.id === id);
    requireMatch(room?.width === w && room.length === l && Math.abs(room.area-w*l) < 1e-6, 'spiletak ' + id);
  }
};
