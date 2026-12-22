// Exercise the planner's gesture routing and camera math without a renderer.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

module.exports = function verifyNavigation(THREE) {
  const source = fs.readFileSync(path.join(__dirname, 'src/navigation.js'), 'utf8');
  const helpers = source.split('// Input bindings')[0];
  const DEG = Math.PI / 180, view = {mode:'3d'};
  const persp = new THREE.PerspectiveCamera(42, 1.5, .01, 100);
  const target = new THREE.Vector3(4, .5, 3);
  let applied = 0;
  const controls = {
    target, minPolarAngle:5*DEG, maxPolarAngle:88*DEG,
    perPx:()=>.01, apply(){ applied++; },
    update(){ persp.lookAt(target); persp.updateMatrixWorld(); }
  };
  const {cameraWheel, panCamera, orbitCamera} = vm.runInNewContext(
    helpers + '\n({cameraWheel, panCamera, orbitCamera})', {
      THREE, DEG, view, controls, persp, camera:persp,
      canvas:{clientHeight:800,clientWidth:1200}, markDirty(){},
      clamp:(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
    });
  const close = (a,b)=>assert.ok(Math.abs(a-b)<1e-8, a+' vs '+b);
  const wheel = (overrides={}, mode='3d', device='trackpad') => cameraWheel({
    deltaMode:0, deltaX:20, deltaY:-14, ctrlKey:false, shiftKey:false, ...overrides
  },mode,device);
  const pan = wheel();
  assert.deepEqual([pan.kind,pan.x,pan.y],['pan',20,-14]);
  assert.equal(wheel({shiftKey:true}).kind,'orbit');
  assert.equal(wheel({shiftKey:true},'plan').kind,'pan');
  const walk = wheel({},'walk');
  assert.deepEqual([walk.kind,walk.x,walk.y],['walk',20,-14]);
  for (const mode of ['3d','plan']) {
    const pinch = wheel({ctrlKey:true},mode);
    assert.equal(pinch.kind,'zoom');
    assert.ok(pinch.factor>1 && Number.isFinite(pinch.factor));
    close(pinch.factor * wheel({ctrlKey:true,deltaY:14},mode).factor,1);
    const fast = wheel({ctrlKey:true,deltaY:-1e6},mode).factor;
    assert.ok(fast>1 && Number.isFinite(fast));
    assert.equal(wheel({deltaX:0},mode,'mouse').kind,'zoom');
    assert.equal(wheel({deltaMode:1,deltaX:0,deltaY:3},mode).kind,'zoom');
  }

  // From the east, screen right is -Z and down is +X on the floor.
  const offset = ()=>persp.position.clone().sub(target);
  persp.position.copy(target).add(new THREE.Vector3(8,6,0));
  controls.update();
  const start = target.clone(), arm = offset();
  panCamera(40,0);
  assert.ok(target.z<start.z);
  close(target.x,start.x);
  panCamera(0,25);
  assert.ok(target.x>start.x);
  close(target.y,start.y);
  close(offset().distanceTo(arm),0);

  const pivot = target.clone();
  const angles = ()=>new THREE.Spherical().setFromVector3(offset());
  const before = angles();
  orbitCamera(50,0);
  assert.ok(angles().theta<before.theta);
  close(angles().phi,before.phi);
  for (const [dy,limit] of [[10000,controls.minPolarAngle],[-10000,controls.maxPolarAngle]]) {
    orbitCamera(0,dy);
    const {phi,radius} = angles();
    close(phi,limit);
    close(radius,before.radius);
    close(target.distanceTo(pivot),0);
  }

  view.mode='plan';
  const oldPosition = persp.position.clone();
  panCamera(40,-25);
  close(target.x,pivot.x+.4);
  close(target.z,pivot.z-.25);
  close(persp.position.distanceTo(oldPosition),0);
  assert.ok(applied>0);
  console.log('  ok: Trackpad, pinch and mouse routing, camera-relative panning, orbit limits and plan scale');
};
