// Run separately with node check-floor-survey.js or as part of check.js.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

async function checkFloorSurvey(THREE) {
  if (!THREE) {
    const three = fs.readFileSync(path.join(__dirname, 'guides/vendor/three-r160.module.min.js'));
    THREE = await import('data:text/javascript;base64,' + three.toString('base64'));
  }
  const files = ['survey','gulv-felt','gulv-deler','gulv-kapp','gulv-prove','gulv-spisestue',
    'gulv-sok','gulv-rom','gulv-ekstra','gulv-scener','gulv-benk','gulv-kitchen'];
  const source = files.map(name => fs.readFileSync(path.join(__dirname,'src',name+'.js'),'utf8')).join('\n');
  const {survey,mainFloorPlan,extraTrial,livingAdvice,seekFloorShift,floorKey,buildFloorStep,trialMM} =
    vm.runInNewContext(source+'\n({survey,mainFloorPlan,extraTrial,livingAdvice,seekFloorShift,floorKey,buildFloorStep,trialMM})',
      {setTimeout, fmt:String});
  const g = survey.guide;
  const m = {...g, border:true, shift:g.shifts.border.main, archZ:g.diningLength-g.back};
  const near = (a,b) => assert.ok(Math.abs(a-b)<1e-5, a+' vs '+b);
  const free = g.length*g.width+g.bays.reduce((sum,b)=>sum+b.w*b.d,0);
  near(free/1e6, survey.budget.r_kitchen.area-survey.cabinets.reduce((area,it)=>area+it.w*it.d,0));
  const main = mainFloorPlan(m), living = main.trials.stue;
  for (const border of [true,false]) {
    for (const room of [null,'gang','soverom1','soverom2']) {
      const defaults = g.shifts[border?'border':'plain'];
      const best = await seekFloorShift({...m,border},undefined,undefined,room);
      assert.equal(defaults[room||'main'],best.shift,
        'Update the survey trial shift for '+(room||'main')+' (border='+border+') to '+best.shift+' mm');
      if (border) {
        const trial = room ? extraTrial(m,room) : main;
        near(Math.min(...trial.parts.map(p=>p.short)),best.short);
        assert.ok(best.nearby>=25 && !best.edgeRisk && !trial.parts.some(p=>p.delicate));
      }
    }
  }
  // A manual change in one field must not remap checked pieces in others.
  const moved = {...m,shift:0,roomShifts:{gang:0}};
  assert.notEqual(floorKey(m),floorKey(moved));
  assert.notEqual(floorKey(m,'gang'),floorKey(moved,'gang'));
  assert.equal(floorKey(m,'soverom2'),floorKey(moved,'soverom2'));
  assert.equal(extraTrial(moved,'soverom2').shift,g.shifts.border.soverom2);
  for (const shift of [0,m.shift]) {
    const model = {...m,shift}, trial = mainFloorPlan(model).trials.stue;
    let crossed = 0;
    for (const [i,p] of trial.parts.entries()) {
      const z = p.shape.floorMark[1]-m.archZ;
      const note = livingAdvice(trial,i,model).notes[0];
      if (z<0) {
        assert.ok(note.includes(trialMM(-z)+' inn i spisestua'));
        crossed++;
      } else if (z<m.wall) assert.ok(note.includes(trialMM(z)+' inn i buen'));
      else assert.ok(note.includes(trialMM(z-m.wall)+' inn i stua'));
    }
    assert.ok(crossed);
  }
  const hall = extraTrial(m,'gang');
  const liveX = g.length+g.reveal, liveZ = m.archZ+g.wall;
  const inside = (polygon,x,z) => polygon.every(([a,b],i) => {
    const [u,v] = polygon[(i+1)%polygon.length];
    return (u-a)*(z-b)-(v-b)*(x-a)>=-1e-6;
  });
  // Check both trial fields up to the unsurveyed threshold. The texture
  // must continue to the edge, without a cross-border, wall or skirting.
  for (const [trial,x,z] of [[hall,hall.width-2,hall.passageStart],[living,liveX+2,liveZ]]) {
    const {boards,borders} = trial.layout;
    const center = z+g.passage/2;
    assert.ok(boards().some(p=>inside(p.points,x,center)));
    assert.ok(!borders().some(p=>inside(p.points,x,center)));
    const boxes = [], group = new THREE.Group();
    buildFloorStep(10,{...m,trial:{...trial,index:0,mode:'finished'}},{
      THREE,group,texture:new THREE.Texture(),wood:new THREE.MeshStandardMaterial(),
      mesh(geo,mat,parent=group) {
        const obj = new THREE.Mesh(geo,mat);
        parent.add(obj);
        return obj;
      },
      box(x,y,z,w,h,d) { if (y+h>0) boxes.push({x,z,w,d}); },
      frame(){},tube(){},label(){},animate(){}
    });
    const at = (x,z) => boxes.some(b=>Math.abs(x-b.x)<b.w/2 && Math.abs(z-b.z)<b.d/2);
    if (trial===hall) assert.ok(!at(hall.width+15,center) && at(hall.width+15,z-100));
    else {
      assert.ok(!at(liveX-15,center) && !at(liveX+5,center) && at(liveX-15,z+g.passage+100));
      const door = boxes.find(b=>b.w===g.balconyDoor.width && b.d===32);
      near(door.x+g.endDepth,survey.xDining+g.balconyDoor.center);
    }
  }
}
module.exports = checkFloorSurvey;
if (require.main===module) checkFloorSurvey().then(()=>console.log('Floor survey checks passed.'));
