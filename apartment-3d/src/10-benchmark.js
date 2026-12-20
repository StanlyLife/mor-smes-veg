// Optional, local-only counters. Open ?perf and click the button to replay the
// same camera path on different GPUs. No analytics, network calls or design edits.
if (new URLSearchParams(location.search).has('perf')) {
  const panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;z-index:99;top:160px;left:50%;transform:translateX(-50%);background:#171e1b;color:white;padding:9px;border-radius:7px;font:12px monospace;max-width:min(440px,95vw);pointer-events:none';
  const stats = document.createElement('div'), result = document.createElement('div');
  const run = document.createElement('button');
  run.style.cssText = 'padding:6px 10px;pointer-events:auto;background:#e2e6db;color:#172b23;border:none;border-radius:4px;margin-bottom:5px';
  run.className = 'btn'; run.textContent = 'Test 3D-ytelse';
  panel.append(run, stats, result);
  document.body.append(panel);
  const ready = () => !FILM.on && !COMPARE.on && view.mode === '3d' && controls.enabled;
  renderer.info.autoReset = false;
  const measureRender = renderFrame;
  let test = null;
  run.onclick = () => {
    if (test || !ready()) return;
    run.disabled = true;
    test = { pos: persp.position.clone(), offset: persp.position.clone().sub(controls.target),
      target: controls.target.clone(), times: [], step: 0, previous: 0 };
    result.textContent = 'Måler …';
    requestAnimationFrame(orbit);
  };
  function orbit(t) {
    const s = test;
    if (ptr.down || !ready()) {
      run.disabled = !ready(); test = null; result.textContent = 'Avbrutt'; return;
    }
    if (s.step > 16) s.times.push(t - s.previous);
    s.previous = t;
    const done = s.step === 96;
    const angle = .45 * Math.sin(2 * Math.PI * s.step / 96);
    controls.target.copy(s.target);
    persp.position.copy(s.offset).applyAxisAngle(THREE.Object3D.DEFAULT_UP, angle).add(s.target);
    if (done) persp.position.copy(s.pos);
    // Let the editor's normal frame loop apply the new camera.
    markDirty();
    s.step++;
    if (!done) return requestAnimationFrame(orbit);
    const times = s.times.sort((a, b) => a - b);
    const fps = times.length * 1000 / times.reduce((a, b) => a + b, 0);
    result.textContent = 'Rotasjon · ' + fps.toFixed(1) + ' bilder/s · p95 ' + times[Math.ceil(.95 * times.length) - 1].toFixed(1) + ' ms · ' + s.sample;
    test = null; run.disabled = false;
  }
  renderFrame = function (fast) {
    renderer.info.reset();
    measureRender(fast);
    run.disabled = !!test || !ready();
    const info = renderer.info.render;
    const target = fast ? motionTarget : canvas;
    const sample = (fast ? 'Bevegelse ' : 'Stillbilde ') + target.width + '×' + target.height + ' · ' + info.calls + ' kall · ' + info.triangles + ' trekanter';
    if (!test) stats.textContent = sample + ' · ' + HERO_MODELS.size + ' GLB';
    else if (test.step === 48) test.sample = sample;
  };
}
