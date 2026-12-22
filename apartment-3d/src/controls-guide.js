// The guide uses the same device preference as the canvas. Browsing a tab
// never changes the current camera, selection or placement preview.
function openControlsGuide() {
  if (FILM.on || ptr.down) return;
  editorCloseMenus();
  closeWelcome(false);
  let page = view.mode === 'walk' ? 'walk' : placing || view.sel?.kind === 'item' ? 'items' : view.mode;
  const touch = matchMedia('(pointer:coarse)').matches;
  const pages = {'3d':'3D', plan:'Plan', walk:'Gå inn', items:'Møbler'};
  const key = text => '<kbd>'+text+'</kbd>';
  const keys = (...labels) => labels.map(key).join('');
  const row = (label,shortcut) => '<div class="control-row"><span>'+label+'</span><span>'+shortcut+'</span></div>';
  function illustration(action,mouse) {
    const shell = mouse
      ? '<rect x="28" y="4" width="34" height="49" rx="16"/><path d="M28 23h34M45 4v9"/>'
      : '<rect x="10" y="6" width="70" height="45" rx="7"/><path d="M18 44h54"/>';
    const dot = (x,y,cls='') => '<circle class="'+cls+'" cx="'+x+'" cy="'+y+'" r="4" fill="currentColor" stroke="none"/>';
    const two = dot(40,28)+dot(50,28);
    const icons = {
      swipe:'<path d="M21 27h8m-4-4-4 4 4 4m44-4h-8m4-4 4 4-4 4"/><g class="gesture-slide">'+two+'</g>',
      glide:'<path d="M34 19l4-4 4 4m6 18 4 4 4-4"/><g class="gesture-glide">'+two+'</g>',
      pinch:'<path d="M21 36l9-9m-9 2v7h7m41-20-9 9m9-2v-7h-7"/>'+dot(39,30,'gesture-out')+dot(51,22,'gesture-in'),
      drag:'<path d="M33 35q2-14 20-14l-5-5m5 5-5 5"/>'+dot(33,35,'gesture-drag'),
      wheel:'<rect class="gesture-wheel" x="42" y="12" width="6" height="9" rx="3" fill="currentColor"/><path d="M70 36V20m-4 4 4-4 4 4m0 8-4 4-4-4"/>',
      tap:'<circle class="gesture-tap" cx="45" cy="28" r="9"/>'+dot(45,28),
      right:'<path d="M47 7q12 1 12 13H47Z" fill="currentColor" stroke="none"/><path d="M34 33h22m-5-5 5 5-5 5"/>',
    };
    return '<svg class="gesture-art" viewBox="0 0 90 58" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="device-shell">'+shell+'</g>'+icons[action]+'</svg>';
  }
  function render() {
    const mouse = !touch && wheelDevice === 'mouse';
    const drag = touch ? 'Dra med én finger' : 'Klikk og dra';
    const zoom = [mouse ? 'wheel' : 'pinch','Zoom',mouse ? 'Rull med hjulet' : 'Klyp eller spre fingrene'];
    const pan = mouse ? ['right','Flytt kameraet','Dra med høyre knapp'] : ['swipe','Flytt kameraet','Sveip med to fingre'];
    const click = touch ? 'Trykk' : 'Klikk';
    let demos, shortcuts, note = '';
    if (page === 'walk') {
      demos = [['tap','Gå til et sted',click+' på gulvet'],['drag','Se deg rundt',drag],
        touch ? ['drag','Gå fritt','Bruk styrespaken'] : [mouse?'wheel':'glide','Gå frem og tilbake',mouse?'Rull med hjulet':'Sveip opp eller ned']];
      shortcuts = row('Gå i rommet',keys('W','A','S','D')) + row('Snu deg',keys('Q','E')) +
        row('Gå raskere','Hold '+key('Shift')) +
        (EDITOR_UI.mode === 'experience' ? row('Tilbake til Planlegg',key('Esc')) : row('Tilbake til 3D',key('1')));
      if (!mouse && !touch) note = 'Sveip sidelengs med to fingre for å snu deg.';
    } else if (page === 'items') {
      demos = [['tap','Velg et møbel',click+' én gang'],['drag','Flytt møbelet','Dra det valgte møbelet'],['tap','Plasser nytt',click+' på gulvet og velg Plasser']];
      shortcuts = row('Flytt 1 cm',keys('←','↑','↓','→')) + row('Flytt 10 cm',key('Shift')+' + piltast') +
        row('Roter 15°',keys('Q','E')) + row('Roter 90°',key('R')) + row('Bekreft eller avbryt',keys('Enter','Esc'));
      note = 'WASD flytter kameraet mens møbelet står i ro.';
    } else {
      const plan = page === 'plan';
      demos = plan ? [['drag','Flytt planen',drag],zoom,['tap','Velg rom',click+' på romnavnet']] :
        [pan,zoom,['drag','Roter og vipp',drag+' på tom plass']];
      shortcuts = row('Flytt kameraet',keys('W','A','S','D')) +
        (plan ? row('Tegn vegg eller mål',keys('T','M')) : row('Roter kameraet',keys(',','.'))) +
        row('Zoom inn og ut',keys('+','−')) + row('Tilpass visningen',key('0')) +
        row('3D, plan eller gå inn',keys('1','2','3'));
      if (!plan && !touch) note = mouse ? 'Hold mellomrom og dra for å panorere over et valgt møbel.' :
        'Hold Shift og sveip med to fingre for å rotere og vippe kameraet.';
      if (plan && !touch && !mouse) note = 'Du kan også sveipe med to fingre for å flytte planen.';
    }
    return '<div class="gesture-strip">'+demos.map(([action,title,body])=>
      '<div>'+illustration(action,mouse)+'<strong>'+title+'</strong><span>'+body+'</span></div>').join('')+'</div>'+
      (note?'<p class="control-note">'+note+'</p>':'')+'<div class="control-keys">'+shortcuts+'</div>';
  }
  const tabs = Object.entries(pages).map(([id,label])=>'<button data-help-mode="'+id+'">'+label+'</button>').join('');
  const devices = touch ? '' : '<div class="seg control-device" role="group" aria-label="Innstilling for rulling"><button data-device="trackpad">Styreflate</button><button data-device="mouse">Mus</button></div>';
  openModal('Kontroller','',`
    <div class="control-guide">
      <div class="control-tabs" role="group" aria-label="Kontroller for visning">${tabs}</div>
      <div id="controlContent" aria-live="polite"></div>
      <div class="control-foot">${devices}<button id="controlIntro">Introduksjon</button><button class="btn primary" id="controlDone">Ferdig</button></div>
    </div>`,box=>{
      const modes = $$('[data-help-mode]',box), devices = $$('[data-device]',box);
      function update() {
        for (const b of modes) b.setAttribute('aria-pressed',String(b.dataset.helpMode===page));
        for (const b of devices) {
          const active = b.dataset.device === wheelDevice;
          b.classList.toggle('on',active);
          b.setAttribute('aria-pressed',String(active));
        }
        $('#controlContent',box).innerHTML = render();
      }
      for (const b of modes) b.onclick = () => { page = b.dataset.helpMode; update(); };
      for (const b of devices) b.onclick = () => {
        wheelDevice = b.dataset.device;
        LS.set('msv11c.wheel',wheelDevice);
        update();
      };
      $('#controlIntro',box).onclick = () => { closeModal(); openWelcome(); };
      $('#controlDone',box).onclick = () => { closeModal(); canvas.focus({preventScroll:true}); };
      update();
    });
}
$('#controlsBtn').onclick = openControlsGuide;
