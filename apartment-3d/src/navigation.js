// Wheel events do not carry a reliable input device ID. Precision scrolling
// pans by default. A physical mouse can opt into zoom even for pixel deltas.
function cameraWheel(e, mode, device) {
  const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
  const x = clamp(e.deltaX * unit, -220, 220), y = clamp(e.deltaY * unit, -220, 220);
  if (mode === 'walk') return {kind:'walk', x, y};
  if (e.ctrlKey || e.metaKey || device === 'mouse' || e.deltaMode) {
    const speed = e.ctrlKey ? .01 : .002;
    return {kind:'zoom', x, y, factor:Math.exp(clamp(-y * speed, -.55, .55))};
  }
  return {kind:mode === '3d' && e.shiftKey ? 'orbit' : 'pan', x, y};
}

function panCamera(dx, dy) {
  const target = controls.target;
  if (view.mode === 'plan') {
    const scale = controls.perPx();
    target.x += dx * scale;
    target.z += dy * scale;
    controls.apply();
  } else {
    // Keep both points at the same height. At shallow angles screen-space
    // translations would otherwise push the camera through the floor.
    const scale = 2 * persp.position.distanceTo(target) * Math.tan(persp.fov * DEG / 2) / Math.max(1,canvas.clientHeight);
    const right = new THREE.Vector3(1,0,0).applyQuaternion(persp.quaternion);
    const delta = new THREE.Vector3(dx*right.x - dy*right.z, 0, dx*right.z + dy*right.x).multiplyScalar(scale);
    target.add(delta);
    persp.position.add(delta);
  }
  markDirty();
}

function orbitCamera(dx,dy) {
  const offset = new THREE.Vector3().subVectors(persp.position,controls.target);
  const arm = new THREE.Spherical().setFromVector3(offset);
  const k = 3.6 / Math.max(360,canvas.clientHeight);
  arm.theta -= dx*k;
  arm.phi = clamp(arm.phi-dy*k, controls.minPolarAngle, controls.maxPolarAngle);
  persp.position.copy(controls.target).add(offset.setFromSpherical(arm));
  controls.update();
  markDirty();
}

// Input bindings
const cameraKeys = new Set();
let wheelDevice = LS.get('msv11c.wheel') === 'mouse' ? 'mouse' : 'trackpad';
let pinchScale = 0, orbitUntil = 0;

function useCameraKey(e) {
  if (e.altKey || e.metaKey || e.ctrlKey || e.isComposing || view.mode === 'walk') return false;
  const turn = view.mode === '3d' && (['Comma','Period'].includes(e.code) ||
    (['KeyQ','KeyE'].includes(e.code) && view.sel?.kind !== 'item' && !placing));
  if (!turn && !['KeyW','KeyA','KeyS','KeyD'].includes(e.code)) return false;
  e.preventDefault();
  if (e.repeat || cameraKeys.has(e.code)) return true;
  cameraKeys.add(e.code);
  if (e.shiftKey) cameraKeys.add('Shift');
  // Even a tap shorter than a rendered frame gives a small, precise step.
  stepCameraKeys(1/60);
  return true;
}
function stepCameraKeys(dt) {
  if (!cameraKeys.size) return;
  if (ptr.down || contacts.size || typing() || FILM.on || COMPARE.on || view.mode === 'walk' || !controls.enabled) {
    cameraKeys.clear();
    return;
  }
  const has = key => cameraKeys.has(key);
  const x = has('KeyD') - has('KeyA'), y = has('KeyS') - has('KeyW');
  const turn = (has('Period') || has('KeyE')) - (has('Comma') || has('KeyQ'));
  const travel = Math.max(360,canvas.clientHeight) * dt * (has('Shift') ? 1 : .48);
  if (turn && view.mode === '3d') orbitCamera(turn * travel * .82,0);
  if (x || y) {
    const step = travel / Math.hypot(x,y);
    panCamera(x * step,y * step);
  }
}

function cameraSurface(e) {
  return e.target === canvas || labelsEl.contains(e.target);
}
function wheelCamera(e) {
  if (!cameraSurface(e) || FILM.on) return;
  e.preventDefault();
  e.stopImmediatePropagation(); // OrbitControls also listens for wheel on the canvas.
  if (ptr.down || contacts.size || pinchScale || (view.mode !== 'walk' && !controls.enabled)) return;
  const action = cameraWheel(e,view.mode,wheelDevice);
  const {x,y} = action;
  if (action.kind === 'walk') {
    if (e.ctrlKey || e.metaKey) return;
    walk.goal = null;
    GOAL_MARK.visible = false;
    walk.yaw -= x * .004;
    walk.glide = clamp(walk.glide - y * .0028,-2.5,2.5);
    markDirty();
  } else if (action.kind === 'zoom') editorZoom(action.factor,e.clientX,e.clientY);
  else {
    // A lifted Shift key can precede the final inertial scroll events.
    // Keep the gesture rotating until its momentum has stopped.
    const now = performance.now();
    if (view.mode === '3d' && (action.kind === 'orbit' || now < orbitUntil)) {
      orbitUntil = now + 120;
      orbitCamera(-x,-y);
    } else panCamera(x,y);
  }
}
const gestureOptions = {capture:true, passive:false};
stage.addEventListener('wheel',wheelCamera,gestureOptions);
// Safari on macOS supplies a cumulative scale instead of Ctrl+wheel.
// Leave direct touchscreen pinch to the existing two-pointer controls.
stage.addEventListener('gesturestart',e=>{
  if (!cameraSurface(e) || FILM.on || contacts.size) return;
  e.preventDefault();
  pinchScale = e.scale || 1;
},gestureOptions);
stage.addEventListener('gesturechange',e=>{
  if (!pinchScale) return;
  e.preventDefault();
  if (!(e.scale > 0)) return;
  if (!FILM.on && !contacts.size && !ptr.down && view.mode !== 'walk') {
    const hasPoint = Number.isFinite(e.clientX) && Number.isFinite(e.clientY) && (e.clientX || e.clientY);
    editorZoom(e.scale/pinchScale,hasPoint ? e.clientX : undefined,hasPoint ? e.clientY : undefined);
  }
  pinchScale = e.scale;
},gestureOptions);
addEventListener('gestureend',()=>{pinchScale=0;});
addEventListener('focusin',()=>{
  if (typing() || document.activeElement?.isContentEditable) {
    cameraKeys.clear();
    walk.keys.clear();
  }
});
