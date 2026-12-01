/* No analytics, remote submissions, or email collection. */
(() => {
  // One shared, non-interactive celebration layer for games and quiz results.
  // Particle motion uses elapsed time, so fast and slow displays behave alike.
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const confettiColors = ['#CFB991','#EBD99F','#C4BFC0','#555960','#000000'];
  let stopCelebration = () => {};
  window.celebrateCompletion = (options = {}) => {
    stopCelebration();
    if (motionPreference.matches || document.hidden) return;
    const milestone = options.kind === 'milestone';
    const canvas = document.createElement('canvas');
    canvas.className = 'completion-confetti';
    canvas.dataset.celebration = milestone ? 'milestone' : 'complete';
    canvas.setAttribute('aria-hidden', 'true');
    const context = canvas.getContext('2d');
    if (!context) return;
    const width = window.innerWidth, height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    context.scale(dpr, dpr);
    let target = options.target;
    if (typeof target === 'string') target = document.querySelector(target);
    target ||= document.querySelector('.mission-finish, .kids-result.passed, .crossing-status.success, .explorer-results, .pathway-results');
    const rect = target?.getBoundingClientRect();
    const visible = rect && rect.bottom > 0 && rect.top < height;
    const origin = {
      x: visible ? Math.max(width * .15, Math.min(width * .85, rect.left + rect.width / 2)) : width / 2,
      y: visible ? Math.max(height * .25, Math.min(height * .7, rect.top + rect.height / 3)) : height * .5
    };
    const count = width < 600 ? (milestone ? 48 : 112) : (milestone ? 76 : 180);
    const particles = Array.from({length: count}, (_, index) => {
      // Completion: two cannons, a delayed center burst, and a light canopy of paper.
      // Milestone: a smaller burst near the successful action.
      const group = milestone ? 2 : index % 4;
      const angle = group === 0 ? -.35 - Math.random() * .95 : group === 1 ? -Math.PI + .35 + Math.random() * .95 : -Math.PI * .1 - Math.random() * Math.PI * .8;
      const speed = (milestone ? 260 : 420) + Math.random() * (milestone ? 310 : 400);
      return {
        x: group === 3 ? Math.random() * width : group === 0 ? width * .06 : group === 1 ? width * .94 : origin.x,
        y: group === 3 ? -20 : group === 2 ? origin.y : height * .82,
        vx: group === 3 ? (Math.random() - .5) * 140 : Math.cos(angle) * speed,
        vy: group === 3 ? 70 + Math.random() * 100 : Math.sin(angle) * speed,
        delay: group * .09 + Math.random() * .14,
        age: 0, life: 2.1 + Math.random() * .9,
        size: 5 + Math.random() * 7, shape: index % 10,
        rotation: Math.random() * Math.PI, spin: (Math.random() - .5) * 11,
        phase: Math.random() * Math.PI * 2, color: confettiColors[index % confettiColors.length]
      };
    });
    document.body.append(canvas);
    let frameId = 0, lastTime = 0, elapsed = 0, stopped = false;
    function stop() {
      if (stopped) return;
      stopped = true; cancelAnimationFrame(frameId); canvas.remove();
      window.removeEventListener('pagehide', stop);
      window.removeEventListener('resize', stop);
      document.removeEventListener('visibilitychange', onVisibility);
      motionPreference.removeEventListener('change', onMotion);
      if (stopCelebration === stop) stopCelebration = () => {};
    }
    function onVisibility() { if (document.hidden) stop(); }
    function onMotion() { if (motionPreference.matches) stop(); }
    function draw(now) {
      if (stopped) return;
      const dt = lastTime ? Math.min((now - lastTime) / 1000, .04) : 0;
      lastTime = now; elapsed += dt;
      context.clearRect(0, 0, width, height);
      let remaining = false;
      for (const piece of particles) {
        if (piece.age >= piece.life) continue;
        remaining = true;
        if (elapsed < piece.delay) continue;
        piece.age += dt;
        piece.vx *= Math.exp(-1.05 * dt); piece.vy += 700 * dt;
        piece.x += piece.vx * dt; piece.y += piece.vy * dt;
        piece.rotation += piece.spin * dt;
        const flutter = Math.sin(piece.age * 13 + piece.phase);
        context.save();
        context.translate(piece.x + flutter * 5, piece.y);
        context.rotate(piece.rotation);
        context.globalAlpha = Math.max(0, Math.min(1, piece.age / .05, (piece.life - piece.age) / .7));
        context.fillStyle = piece.color; context.strokeStyle = piece.color;
        if (piece.shape === 0) {
          context.lineWidth = 2.5; context.beginPath();
          context.moveTo(-piece.size, -piece.size);
          context.bezierCurveTo(piece.size, -piece.size, -piece.size, piece.size, piece.size, piece.size * 1.6);
          context.stroke();
        } else if (piece.shape === 1) {
          context.beginPath(); context.ellipse(0, 0, piece.size * .4, piece.size * .4, 0, 0, Math.PI * 2); context.fill();
        } else {
          context.scale(Math.max(.18, Math.abs(flutter)), 1);
          context.fillRect(-piece.size / 2, -piece.size / 2, piece.size, piece.size * (piece.shape % 2 ? 1.5 : .7));
        }
        context.restore();
      }
      if (!remaining || elapsed > 3.5) { stop(); return; }
      frameId = requestAnimationFrame(draw);
    }
    stopCelebration = stop;
    window.addEventListener('pagehide', stop);
    window.addEventListener('resize', stop);
    document.addEventListener('visibilitychange', onVisibility);
    motionPreference.addEventListener('change', onMotion);
    frameId = requestAnimationFrame(draw);
  };
  // Purdue's web-font license covers Purdue domains. Local/external previews use
  // the documented system alternatives; do not reuse the Adobe kit elsewhere.
  if (location.hostname === 'purdue.edu' || location.hostname.endsWith('.purdue.edu')) {
    for (const href of ['https://www.purdue.edu/purdue/fonts/united-sans/united-sans.css', 'https://use.typekit.net/ghc8hdz.css']) {
      const link = document.createElement('link');
      link.rel = 'stylesheet'; link.href = href; document.head.append(link);
    }
  }
  const main = document.querySelector('main');
  let lastControl = null;
  document.addEventListener('focusin', event => { lastControl = event.target; });
  document.addEventListener('pointerdown', event => {
    lastControl = event.target.closest('button, a, select, [role="button"]') || event.target;
  }, true);
  // SVG strokes remain crisp at zoom and inherit the control's contrast color.
  function replaceArrows() {
    const rotations = {'→':0, '←':180, '↑':-90, '↓':90, '↗':-45};
    document.querySelectorAll('a, button, .card-arrow').forEach(control => {
      const walker = document.createTreeWalker(control, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) if (/[→←↑↓↗]/.test(walker.currentNode.textContent) && !walker.currentNode.parentElement.closest('svg')) nodes.push(walker.currentNode);
      nodes.forEach(node => {
        const fragment = document.createDocumentFragment();
        for (const part of node.textContent.split(/([→←↑↓↗])/)) {
          if (!(part in rotations)) { fragment.append(document.createTextNode(part)); continue; }
          const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          svg.setAttribute('viewBox', '0 0 32 32'); svg.setAttribute('class', 'ui-arrow');
          svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
          const path = document.createElementNS(svg.namespaceURI, 'path');
          path.setAttribute('d', 'M5 16h22M17 6l10 10-10 10');
          path.setAttribute('transform', 'rotate(' + rotations[part] + ' 16 16)');
          svg.append(path); fragment.append(svg);
        }
        node.replaceWith(fragment);
      });
    });
  }
  replaceArrows();
  if (main) new MutationObserver(() => {
    replaceArrows();
    if (!lastControl || lastControl.isConnected || document.activeElement !== document.body) return;
    let replacement;
    const attributes = ['data-setting','data-value','data-command','data-component','data-remove-command','data-tool','data-zone','data-flat-zone','data-game-action','data-workshop-help','data-workshop-undo','data-workshop-next'];
    const keys = attributes.filter(name => lastControl.hasAttribute?.(name));
    if (keys.length) {
      const selector = keys.map(name => '[' + name + '="' + CSS.escape(lastControl.getAttribute(name)) + '"]').join('');
      replacement = main.querySelector(lastControl.tagName.toLowerCase() + selector);
    } else if (lastControl.id === 'engineering-filter') replacement = main.querySelector('#engineering-filter');
    if (!replacement && lastControl.hasAttribute?.('data-remove-command')) replacement = main.querySelector('.rover-program button:last-child, [data-clear-program]');
    if (!replacement && lastControl.matches?.('[data-lab-test], [data-run-rover], #test-bridge')) replacement = main.querySelector('.kids-result h2, .mini-status, .crossing-status');
    replacement ||= main.querySelector('h1');
    if (replacement) {
      if (!replacement.matches('button,select,a,[tabindex]')) replacement.tabIndex = -1;
      replacement.focus();
    }
  }).observe(main, {childList:true, subtree:true});
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-clear-progress]');
    if (!button) return;
    if (button.hasAttribute('data-clear-progress')) {
      const status = document.querySelector('[data-storage-status]');
      try {
        localStorage.removeItem('engineer-quest-learning-v2');
        localStorage.removeItem('engineer-quest-learning-v3');
        localStorage.removeItem('engineer-quest-3d-v1');
        Object.keys(localStorage).filter(key=>key.startsWith('engineer-quest-level:')).forEach(key=>localStorage.removeItem(key));
        status.textContent = 'Saved game progress cleared from this browser.';
      } catch { status.textContent = 'Session progress cleared. Browser storage is unavailable.'; }
      window.dispatchEvent(new Event('quest-progress-cleared'));
      return;
    }

  });
})();

(() => {
  const nav=document.querySelector('.game-page .ofe-nav');
  if(!nav)return;
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  let audio,cheer;
  let enabled=false;
  try { enabled=localStorage.getItem('engineer-quest-sound')==='on'; } catch {}
  const toggle=document.createElement('button');
  toggle.type='button';toggle.className='arcade-sound';toggle.setAttribute('aria-label','Game sound');
  nav.append(toggle);
  function update(){
    toggle.textContent=enabled?'Sound on':'Sound off';
    toggle.setAttribute('aria-pressed',String(enabled));
  }
  const notes={tap:[440],fold:[520,660],launch:[400,580,760],land:[350,240],win:[523,659,784]};
  window.arcadeSound=(name)=>{
    if(!enabled||!audio||audio.state!=='running'||document.hidden)return;
    const start=audio.currentTime;
    if(name==='cheer'){
      const duration=1.48;
      if(!cheer){
        cheer=audio.createBuffer(1,Math.ceil(audio.sampleRate*duration),audio.sampleRate);
        const samples=cheer.getChannelData(0);
        for(let i=0;i<samples.length;i++){
          const t=i/audio.sampleRate;
          samples[i]=(Math.random()*2-1)*(.72+.16*Math.sin(2*Math.PI*3.4*t)+.12*Math.sin(2*Math.PI*5.1*t));
        }
      }
      const crowd=audio.createBufferSource(),tone=audio.createBiquadFilter(),volume=audio.createGain();
      crowd.buffer=cheer;tone.type='bandpass';tone.frequency.value=820;tone.Q.value=.63;
      volume.gain.setValueAtTime(.0001,start);
      volume.gain.exponentialRampToValueAtTime(.21,start+.18);
      volume.gain.exponentialRampToValueAtTime(.12,start+.75);
      volume.gain.exponentialRampToValueAtTime(.0001,start+duration);
      crowd.connect(tone);tone.connect(volume);volume.connect(audio.destination);crowd.start(start);
      return;
    }
    notes[name]?.forEach((frequency,i)=>{
      const voice=audio.createOscillator(),gain=audio.createGain(),at=start+i*.07;
      voice.type='sine';voice.frequency.value=frequency;
      gain.gain.setValueAtTime(.0001,at);
      gain.gain.exponentialRampToValueAtTime(.055,at+.014);
      gain.gain.exponentialRampToValueAtTime(.0001,at+.14);
      voice.connect(gain);gain.connect(audio.destination);voice.start(at);voice.stop(at+.15);
    });
  };
  function wake(){
    if(!enabled)return;
    try { audio??=new Audio();if(audio.state==='suspended')audio.resume().catch(()=>{}); } catch {}
  }
  update();
  toggle.addEventListener('click',()=>{
    enabled=!enabled;
    try { localStorage.setItem('engineer-quest-sound',enabled?'on':'off'); } catch {}
    update();wake();
    if(!enabled&&audio?.state==='running')audio.suspend().catch(()=>{});
  });
  document.addEventListener('keydown',wake,{capture:true});
  document.addEventListener('click',event=>{
    if(event.target===toggle)return;
    wake();
    const control=event.target.closest('.arcade-card,[data-tool],[data-workshop-run],[data-run-rover],#test-bridge');
    if(control)window.arcadeSound(control.matches('[data-workshop-run],[data-run-rover],#test-bridge')?'launch':'tap');
  },{capture:true});
})();
