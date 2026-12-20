// Movement is camera-relative. Dragging elsewhere on the canvas still looks
// around, including while a different finger is holding the stick.
const walkPadIdle = { forward: 0, right: 0 };
let walkPadMotion = walkPadIdle;
function readWalkPad() { return walkPadMotion; }

function walkPadVector(dx, dy, radius) {
  const length = Math.hypot(dx, dy);
  const dead = radius * .16;
  if (radius <= 0 || length <= dead) return walkPadIdle;
  const speed = Math.min(1, (length - dead) / (radius - dead));
  return { forward: dy ? -dy / length * speed : 0, right: dx / length * speed };
}

let resetWalkPad = () => {};
function initWalkPad() {
  const pad = $('#walkpad'), buttons = $$('button', pad);
  const mobile = matchMedia('(pointer:coarse), (max-width:860px)');
  const thumb = document.createElement('span');
  thumb.setAttribute('aria-hidden', 'true');
  pad.append(thumb);
  pad.setAttribute('role', 'group');
  const directions = { fwd: [0, -1], right: [1, 0], back: [0, 1], left: [-1, 0] };
  let pointer, pulse;

  function moveStick(dx, dy, radius) {
    walkPadMotion = walkPadVector(dx, dy, radius);
    const scale = Math.min(1, radius / (Math.hypot(dx, dy) || 1));
    thumb.style.transform = `translate(${dx * scale}px,${dy * scale}px)`;
  }

  resetWalkPad = () => {
    clearTimeout(pulse);
    pointer = null;
    walk.pad.clear();
    walkPadMotion = walkPadIdle;
    thumb.style.removeProperty('transform');
    pad.classList.remove('held');
  };

  function layout() {
    resetWalkPad();
    const stick = mobile.matches;
    pad.classList.toggle('walk-stick', stick);
    pad.setAttribute('aria-label', stick ? 'Dra for å gå. Dra i rommet for å se deg rundt.' : 'Gå og snu');
    for (const button of buttons) {
      const key = button.dataset.k;
      const [label, shortcut] = {
        fwd: ['Gå fremover', 'W'], back: ['Gå bakover', 'S'],
        left: stick ? ['Gå til venstre', 'A'] : ['Snu mot venstre', 'Q'],
        right: stick ? ['Gå til høyre', 'D'] : ['Snu mot høyre', 'E'],
      }[key];
      button.setAttribute('aria-label', label);
      button.setAttribute('aria-keyshortcuts', shortcut);
      button.title = `${label} (${shortcut})`;
      const turn = !stick && directions[key][0];
      const path = turn ? 'M3 11a9 9 0 0 1 17 6M3 5v6h6' : 'M5 12l7-7 7 7M12 5v15';
      const transform = turn ? (key === 'left' ? '' : 'translate(24 0) scale(-1 1)') :
        `rotate(${Object.keys(directions).indexOf(key) * 90} 12 12)`;
      button.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}" transform="${transform}"/></svg>`;
    }
  }
  layout();
  mobile.addEventListener('change', layout);

  function track(e) {
    if (!pointer || e.pointerId !== pointer.id || !pointer.radius) return;
    moveStick(e.clientX - pointer.x, e.clientY - pointer.y, pointer.radius);
  }
  pad.addEventListener('pointerdown', e => {
    if (pointer || e.button !== 0 || pad.hidden) return;
    const key = e.target.closest('button')?.dataset.k;
    if (!key && !mobile.matches) return;
    e.preventDefault();
    resetWalkPad();
    pad.setPointerCapture(e.pointerId);
    pointer = { id: e.pointerId, start: e.timeStamp };
    if (mobile.matches) {
      const { left, top, width } = pad.getBoundingClientRect();
      pointer.x = left + width / 2;
      pointer.y = top + width / 2;
      const grip = thumb.offsetWidth / 2;
      pointer.radius = width / 2 - grip - 3;
      // Grabbing off-centre within the knob shouldn't start a sideways step.
      if (Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) <= grip) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
      }
      pad.classList.add('held');
      track(e);
    } else walk.pad.add(key);
  });
  pad.addEventListener('pointermove', track);
  pad.addEventListener('pointerup', e => {
    if (pointer?.id !== e.pointerId) return;
    const remaining = 100 - (e.timeStamp - pointer.start);
    pointer = null;
    // A short directional tap should register even between rendered frames.
    if (remaining > 0 && (walk.pad.size || walkPadMotion !== walkPadIdle)) {
      pulse = setTimeout(resetWalkPad, remaining);
    } else resetWalkPad();
  });
  for (const event of ['pointercancel', 'lostpointercapture']) {
    pad.addEventListener(event, e => { if (pointer?.id === e.pointerId) resetWalkPad(); });
  }

  // Native keyboard activation and screen readers send clicks without a
  // preceding pointer hold. Give them a short, repeatable step.
  for (const button of buttons) button.addEventListener('click', e => {
    if (e.detail || pointer || pad.hidden) return;
    resetWalkPad();
    const key = button.dataset.k;
    if (mobile.matches) {
      const radius = (pad.offsetWidth - thumb.offsetWidth) / 2 - 3;
      const [x, y] = directions[key];
      moveStick(x * radius, y * radius, radius);
    } else walk.pad.add(key);
    pulse = setTimeout(resetWalkPad, 160);
  });
  pad.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('blur', resetWalkPad);
  window.addEventListener('resize', resetWalkPad);
  document.addEventListener('visibilitychange', resetWalkPad);
}
