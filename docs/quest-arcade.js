(() => {
  'use strict';
  const root=document.querySelector('#quest');
  const legacyKey='engineer-quest-3d-v1',levelPrefix='engineer-quest-level:';
  const replacedGames=new Set(['ferry','water','fireflies','factory']);
  const progressToken=(id,level)=>id+(replacedGames.has(id)?':design':'')+':'+level;
  const memory=new Set();
  const levelsFor=game=>Array.from({length:game.levelCount??3},(_,i)=>i);
  const levelPoints=level=>(level+1)*100;
  let filter=-1,session=null,lastGame=null,slow=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function completed(game){
    const id=game.id,levels=levelsFor(game);
    const wins=new Set(levels.filter(level=>memory.has(progressToken(id,level))));
    try{
      for(const level of levels)if(localStorage.getItem(levelPrefix+progressToken(id,level))==='1')wins.add(level);
      // The old sequential arcade only recorded whether a game had any win.
      const old=JSON.parse(localStorage.getItem(legacyKey)||'[]');
      if(Array.isArray(old)&&old.includes(id)&&id!=='construction'&&!replacedGames.has(id))wins.add(0);
    }catch{}
    return wins;
  }
  function save(id,level){
    const token=progressToken(id,level);
    try{localStorage.setItem(levelPrefix+token,'1');}catch{memory.add(token);}
  }
  const readProgress=()=>new Map(questGames.map(game=>[game.id,completed(game)]));
  function arcadePoints(progress){
    let total=0;
    for(const wins of progress.values())for(const level of wins)total+=levelPoints(level);
    return total.toLocaleString('en-US')+' arcade points';
  }
  function stop(){session?.stop();session=null;}
  const text=(el,value)=>{if(el.textContent!==String(value))el.textContent=value;};
  const image=id=>'assets/arcade/'+id+'.webp?v=design-tests';
  function home(focus=false){
    stop();const progress=readProgress();
    const finished=questGames.filter(g=>progress.get(g.id).size===levelsFor(g).length).length;
    const cards=questGames.filter(g=>filter===-1||g.group===filter).map(g=>`
      <a class="eq-card" href="#${g.id}">
        <img src="${image(g.id)}" alt="" width="800" height="460" loading="lazy">
        <div><span class="eq-field">${gameGroups[g.group]}</span><h3>${g.title}</h3>
          <p>${g.blurb}</p>${progress.get(g.id).size?'<small>'+progress.get(g.id).size+' / '+levelsFor(g).length+' levels complete</small>':''}
        </div>
      </a>`).join('');
    const filters=['All games',...gameGroups].map((label,i)=>`
      <button data-filter="${i-1}" aria-pressed="${i-1===filter}">${label}</button>`).join('');
    root.innerHTML=`<section class="eq-hub">
      <header class="eq-feature">
        <div class="eq-feature-copy">
          <span class="eq-field">Engineer Quest / Grades K–5</span><h1>Engineering <br>arcade</h1>
          <p>Test a building frame, route a train, or land on the moon. Pick one of 16 miniature engineering challenges.</p>
          <a class="eq-primary" href="#construction">Play Steel Frame Challenge <span aria-hidden="true">→</span></a>
        </div>
        <a class="eq-feature-art" href="#construction" aria-label="Play Steel Frame Challenge">
          <img src="${image('construction')}" alt="" width="800" height="460">
        </a>
      </header>
      <div class="eq-library"><div><h2>Choose a game</h2><div class="eq-library-stats"><strong data-arcade-points>${arcadePoints(progress)}</strong><span>${finished} of ${questGames.length} games complete</span></div></div>
        <nav class="eq-filter" aria-label="Filter games">${filters}</nav><div class="eq-cards">${cards}</div>
      </div>
    </section>`;
    root.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=Number(b.dataset.filter);home();root.querySelector('[data-filter="'+filter+'"]').focus({preventScroll:true});});
    if(focus){const dest=root.querySelector('.eq-card[href="#'+lastGame+'"]')||root.querySelector('h1');dest.tabIndex=dest.tagName==='A'?0:-1;dest.focus();}
  }
  function play(game,level){
    let wins=completed(game);
    const levels=levelsFor(game);
    level??=levels.find(n=>!wins.has(n))??0;
    stop();lastGame=game.id;
    const model=game.create(level),held=new Set(),pointers=new Map(),keyboard=new Set(),taps=new Map();
    let steer=null;const steeringKeys=new Set();
    let playing=false,started=false,done=false,elapsed=0,last=0,raf=0,dirty=true,uiTime=0;
    let lastScore=model.score,lastNotice=model.notice,lastPaint=0,earnedThisRound=false;
    const reward=levelPoints(level);
    const levelReward=()=>wins.has(level)?reward+' points earned':'First win earns '+reward+' points';
    const gestures={
      racecar:'Tap a lane', flight:'Drag to fly', ferry:'Tap a cargo bay', lander:'Hold to thrust',
      construction:'Tap a bay to change its brace', bridge:'Tap near the far ledge to size the beam', 'train-yard':'Tap a rail to turn it',
      marble:'Hold a point to tilt',garden:'Tap a jug to select it', water:'Tap a boom to turn it',
      solar:'Hold left or right to tilt',fireflies:'Tap a sensor to probe it',rover:'Tap a neighboring tile',
      circuit:'Tap a lamp',factory:'Tap a bin to aim',balance:'Tap a mark on the right'
    };
    const labels={up:'↑',left:'←',down:'↓',right:'→',act:'Space',test:'E'};
    const buttons=Object.entries(game.controls).map(([k,name])=>`
      <button data-input="${k}"><kbd>${labels[k]}</kbd><b>${name}</b></button>`).join('');
    const objective=model.objective??(game.id==='garden'?`Measure exactly ${[2,4,5][level]} litres in either jug.`:game.blurb);
    root.innerHTML=`<section class="eq-play">
      <header class="eq-play-head"><div><a href="#" class="eq-back">← All games</a><h1 tabindex="-1">${game.title}</h1><p class="eq-objective">${objective}</p><small data-level-points>${levelReward()}</small></div>
        <div class="eq-class"><span>${gameGroups[game.group]}</span><label><span class="sr-only">Choose a level</span><select data-level>${levels.map(n=>`<option value="${n}" ${n===level?'selected':''}>Level ${n+1} of ${levels.length}${wins.has(n)?' ✓':''}</option>`).join('')}</select></label></div>
      </header>
      <div class="eq-room"><div class="eq-screen">
        <div class="eq-hud"><strong data-score></strong><span data-state>Ready</span></div>
        <canvas aria-label="${game.title} playing field" tabindex="0"></canvas>
        <span class="eq-gesture">${gestures[game.id]}</span><div class="eq-overlay" hidden></div>
      </div><aside class="eq-console">
        <span class="eq-field">${game.major}</span>
        <div class="eq-readings"></div>
        ${game.id==='ferry'?'<div class="eq-manifest" role="group" aria-label="Cargo bays">'+Array.from({length:4},(_,i)=>'<button data-bay="'+i+'"><small></small><b></b></button>').join('')+'</div>':''}
        <p class="eq-note" role="status"></p>
        <button class="eq-primary" data-start>Start round</button>
        <div class="eq-options"><button data-reset>Restart</button><button data-pace aria-pressed="${slow}">Slow play</button></div>
      </aside></div>
      <div class="eq-inputs" role="group" aria-label="Game controls">${buttons}</div>
      <details class="eq-idea"><summary>Help &amp; controls</summary><p>${game.guide}</p>
        <p>${game.concept}</p><a href="${ofeMajorUrl(game.major)}">Explore ${game.major} at Purdue</a></details>
    </section>`;
    const q=s=>root.querySelector(s),start=q('[data-start]'),note=q('.eq-note'),overlay=q('.eq-overlay'),inputs=[...root.querySelectorAll('[data-input]')];
    const world=new QuestWorld(q('canvas'),{...game,...model.view}),canvas=world.canvas;
    const readings=q('.eq-readings'),score=q('[data-score]'),state=q('[data-state]');
    readings.innerHTML='<div><small></small><b></b></div><div><small></small><b></b></div>';
    const values=[...readings.querySelectorAll('small,b')];
    const bays=[...root.querySelectorAll('[data-bay]')];
    const clean=()=>{steer=null;steeringKeys.clear();held.clear();keyboard.clear();pointers.clear();taps.clear();inputs.forEach(b=>b.classList.remove('is-held'));};
    function update(){
      const read=model.read();read.forEach((v,i)=>text(values[i],v));
      if(bays.length)model.manifest().forEach(({bay,cargo,lifted},i)=>{
        const b=bays[i];text(b.firstChild,bay);text(b.lastChild,lifted?'Lifted':cargo);
        b.classList.toggle('is-selected',model.cursor===i);
        b.disabled=done||Boolean(model.run)||(started&&!playing);
      });
      text(score,model.score+' / '+model.goal+' '+model.unit);
      text(note,model.notice);
      if(model.score>lastScore&&!model.ended){
        window.arcadeSound?.('fold');
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)score.animate([{transform:'scale(1.12)',background:'var(--gold)'},{transform:'scale(1)'}],{duration:350});
      } else if(model.notice!==lastNotice&&!model.ended)window.arcadeSound?.('tap');
      lastScore=model.score;lastNotice=model.notice;
      text(state,done?(model.won?'Complete':'Try again'):playing?'Playing':started?'Paused':'Ready');
    }
    function toggle(on){
      if(done)return;
      playing=on;started=true;clean();last=0;q('.eq-gesture').hidden=true;
      text(start,on?'Pause':'Resume');update();inputs.forEach(b=>b.disabled=!on);
      if(on){canvas.focus({preventScroll:true});window.arcadeSound?.('launch');}
    }
    function refreshLevels(){
      wins=completed(game);
      text(q('[data-level-points]'),levelReward());
      for(const option of q('[data-level]').options){
        const n=Number(option.value);
        text(option,'Level '+(n+1)+' of '+levels.length+(wins.has(n)?' ✓':''));
      }
      const total=q('[data-arcade-points]');
      if(total)text(total,arcadePoints(readProgress()));
      const award=q('[data-award]');
      if(award){
        if(!wins.has(level)){earnedThisRound=false;text(award,'Level points cleared');}
        else text(award,earnedThisRound?'+'+reward+' points':reward+' points already earned');
      }
    }
    function finish(){
      if(done)return;
      done=true;playing=false;dirty=true;clean();
      if(model.won){
        wins=completed(game);earnedThisRound=!wins.has(level);
        if(earnedThisRound){save(game.id,level);wins.add(level);}
      }
      start.hidden=true;inputs.forEach(b=>b.disabled=true);
      window.arcadeSound?.(model.won?'win':'land');update();
      overlay.hidden=false;
      overlay.innerHTML=`<div class="eq-result ${model.won?'mission-finish':''}">
        <h1 tabindex="-1">${model.won?(wins.size===levels.length?game.title+' complete!':'Level '+(level+1)+' complete!'):'Try that round again'}</h1>
        <div class="eq-round-points">${model.won?'<strong data-award></strong>':''}<small data-arcade-points></small></div>
        ${model.won?'<section class="eq-takeaway"><h2>Why it worked</h2><p></p></section>':'<p>'+model.notice+'</p>'}
        <small>${game.title} · Level ${level+1} · ${model.score} / ${model.goal} ${model.unit}</small>
        <div class="eq-result-actions">
          ${model.won&&wins.size<levels.length?'<button class="eq-primary" data-next>Next level →</button>':''}
          <button data-again>Play again</button><a href="#">All games</a>
          ${model.won?'<button data-download-results>Download result</button>':''}
        </div></div>`;
      refreshLevels();
      if(model.won)text(overlay.querySelector('.eq-takeaway p'),(typeof model.takeaway==='function'?model.takeaway():model.takeaway)||game.concept);
      overlay.querySelector('[data-again]').onclick=()=>play(game,level);
      const next=overlay.querySelector('[data-next]');if(next)next.onclick=()=>play(game,levels.find(n=>!wins.has(n)));
      overlay.querySelector('h1').focus({preventScroll:true});
    }
    function action(k){if(!playing||!Object.hasOwn(game.controls,k))return;model.input(k);dirty=true;update();if(model.ended)finish();}
    bays.forEach((b,i)=>b.onclick=()=>{
      if(!started)toggle(true);model.cursor=i;action('act');
    });
    function frame(now){
      if(!canvas.isConnected)return;
      const dt=last?Math.min(.08,(now-last)/1000):0;last=now;
      if(playing){
        const seconds=dt*(slow?.57:1);elapsed+=seconds;
        for(const [k,t] of taps){if(t<=now){taps.delete(k);if(!keyboard.has(k)&&![...pointers.values()].includes(k))held.delete(k);}}
        // Substeps keep steering and collision behavior stable on slower devices.
        const n=Math.max(1,Math.ceil(seconds/.024));
        steeringKeys.clear();
        if(steer){
          if(steer.kind==='target'){
            const dx=steer.x-model.x, dz=steer.z-model.z;
            if(Math.abs(dx)>.16)steeringKeys.add(dx<0?'left':'right');
            if(Math.abs(dz)>.16)steeringKeys.add(dz<0?'up':'down');
          } else if(steer.kind==='flight'){
            if(Math.abs(steer.x-model.x)>.07)steeringKeys.add(steer.x<model.x?'left':'right');
            if(Math.abs(steer.y-model.y)>.07)steeringKeys.add(steer.y<model.y?'down':'up');
          } else steeringKeys.add(steer.key);
        }
        const activeKeys=steer?new Set([...held,...steeringKeys]):held;
        const trainWasMoving=Boolean(model.run);
        for(let i=0;i<n&&!model.ended;i++)model.step(seconds/n,activeKeys);
        if(trainWasMoving&&!model.run)dirty=true;
        if(model.ended)finish();uiTime+=dt;if(uiTime>.09){update();uiTime=0;}
      }
      const idlePuzzle=game.id==='circuit'||(game.id==='train-yard'&&!model.run);
      const drawDue=now-lastPaint>=(world.ctx?1000/24:1000/61);
      if(dirty||(playing&&!idlePuzzle&&drawDue)){
        world.draw(model,elapsed);dirty=false;lastPaint=now;
      }
      raf=requestAnimationFrame(frame);
    }
    function pause(){if(playing)toggle(false);}
    const hide=()=>{if(document.hidden)pause();};
    const press=(k,b)=>{held.add(k);b?.classList.add('is-held');action(k);};
    const release=(k,b)=>{if(!keyboard.has(k)&&![...pointers.values()].includes(k)){held.delete(k);b?.classList.remove('is-held');}};
    for(const b of inputs){
      const k=b.dataset.input;
      b.onpointerdown=e=>{if(done||e.button!==0||started&&!playing)return;if(!started)toggle(true);e.preventDefault();b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,k);press(k,b);};
      b.onlostpointercapture=e=>{pointers.delete(e.pointerId);release(k,b);};
      b.onclick=e=>{if(e.detail===0&&!done&&(!started||playing)){if(!started)toggle(true);held.add(k);taps.set(k,performance.now()+180);action(k);}};
    }
    const map={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',a:'left',d:'right',w:'up',s:'down',' ':'act',e:'test'};
    const keydown=e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||!root.contains(e.target)||e.target.closest('select,input,textarea'))return;
      if(e.key==='Escape'&&started&&!done){toggle(!playing);return;}
      const k=map[e.key];if(done||started&&!playing||!Object.hasOwn(game.controls,k))return;
      if(e.key===' '&&e.target.closest('button,a,summary'))return;
      if(!started)toggle(true);e.preventDefault();if(keyboard.has(k))return;keyboard.add(k);press(k,inputs.find(b=>b.dataset.input===k));
    };
    const keyup=e=>{const k=map[e.key];if(!k)return;keyboard.delete(k);release(k,inputs.find(b=>b.dataset.input===k));};
    window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);
    window.addEventListener('blur',pause);window.addEventListener('pagehide',pause);document.addEventListener('visibilitychange',hide);
    // Read positions from the play camera so taps hit the same pieces at every size.
    const ray=new THREE.Raycaster();
    function hit(e,normal,height){
      const r=canvas.getBoundingClientRect(),point=new THREE.Vector3();
      ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},world.camera);
      return ray.ray.intersectPlane(new THREE.Plane(normal,-height),point);
    }
    const horizontal=new THREE.Vector3(0,1,0),vertical=new THREE.Vector3(0,0,1);
    function moveOnBoard(e){
      if(!steer||steer.pointer!==e.pointerId)return;
      if(steer.kind==='target'){
        const point=hit(e,horizontal,0);if(point){steer.x=point.x;steer.z=point.z;}
      } else if(steer.kind==='flight'){
        const point=hit(e,vertical,2.6);if(point){steer.x=clip(point.x,-3,3);steer.y=clip(point.y,.72,3.05);}
      } else if(game.id==='solar'){
        const point=hit(e,vertical,0);if(point)steer.key=point.x<0?'left':'right';
      }
    }
    canvas.onpointerdown=e=>{
      if(done||started&&!playing||model.run||e.button!==0)return;
      const id=game.id,point=hit(e,horizontal,game.grid?.[3]??(game.id==='fireflies'?.6:.15));
      if(!point)return;
      const {x,z}=point;
      if(!started)toggle(true);
      canvas.focus({preventScroll:true});
      if(game.grid){
        const [cols,rows,pitch]=game.grid,c=Math.floor(x/pitch+cols/2),r=Math.floor(z/pitch+rows/2);
        if(c<0||c>=cols||r<0||r>=rows)return;
        model.cursor=r*cols+c;action('act');return;
      }
      if(id==='ferry'){
        const deck=hit(e,horizontal,.73);if(deck&&model.selectHold(deck.x,deck.z))action('act');return;
      }
      if(id==='water'){if(model.selectBoom(x,z))action('act');return;}
      if(['marble','flight','solar','lander'].includes(id)){
        steer={pointer:e.pointerId,kind:id==='flight'?'flight':['solar','lander'].includes(id)?'key':'target',key:'act'};
        canvas.setPointerCapture(e.pointerId);moveOnBoard(e);return;
      }
      if(id==='construction'){
        const face=hit(e,vertical,.45);
        if(face&&model.selectBay(face.x,face.y))action('act');
        return;
      }
      if(id==='garden'){action(x<0?'left':'right');return;}
      if(id==='rover'){
        const c=Math.round(x/1.43)+2,r=Math.round(z/1.43)+2;
        const d=directions.findIndex(([dx,dz])=>c-model.rover%5===dx&&r-Math.floor(model.rover/5)===dz);
        if(d>=0)action(['up','right','down','left'][d]);return;
      }
      if(id==='fireflies'){
        const pads=[[-2.25,0,'left'],[0,-1.53,'up'],[2.25,0,'right'],[0,1.55,'down']];
        const pad=pads.find(([cx,cz])=>Math.hypot(cx-x,cz-z)<1.05);if(pad)action(pad[2]);return;
      }
      if(id==='bridge'){
        if(model.motion||model.score>=3)return;
        const tip=hit(e,horizontal,1.03);if(!tip)return;
        const length=clip(tip.x-[-3.6,-.95,1.88][model.score],.44,2.68);
        for(let n=0;n<16&&Math.abs(length-model.length)>.081;n++)action(length>model.length?'right':'left');
        return;
      }
      if(id==='balance'){
        const pt=hit(e,horizontal,1.5);if(!pt||pt.x<.35)return;
        const slot=clip(Math.round(pt.x/.88),1,4);
        const move=slot-model.slot;
        for(let n=0;n<Math.abs(move);n++)action(move>0?'right':'left');
        return;
      }
      if(id!=='racecar'&&id!=='factory')return;
      const lane=id==='racecar'?clip(Math.round(x/1.8),-1,1):clip(1+Math.round(x/2.4),0,2);
      const move=lane-model.lane;
      for(let n=0;n<Math.abs(move);n++)action(move>0?'right':'left');
    };
    canvas.onpointermove=moveOnBoard;
    canvas.onlostpointercapture=e=>{if(steer?.pointer===e.pointerId)steer=null;};
    q('[data-level]').onchange=e=>play(game,Number(e.target.value));
    start.onclick=()=>toggle(!playing);q('[data-reset]').onclick=()=>play(game,level);
    q('[data-pace]').onclick=e=>{slow=!slow;e.currentTarget.setAttribute('aria-pressed',slow);};
    const resize=new ResizeObserver(()=>dirty=true);resize.observe(canvas);
    session={refreshLevels,stop(){cancelAnimationFrame(raf);clean();resize.disconnect();world.dispose();
      window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',pause);window.removeEventListener('pagehide',pause);document.removeEventListener('visibilitychange',hide);}};
    update();world.draw(model,0);raf=requestAnimationFrame(frame);
    if(matchMedia('(max-width:720px)').matches)q('.eq-play-head').scrollIntoView({block:'start',behavior:'instant'});
    else window.scrollTo({top:0,behavior:'instant'});
    q('h1').focus({preventScroll:true});
  }
  function route(){const game=questGames.find(g=>g.id===location.hash.slice(1));if(game)play(game);else home(Boolean(lastGame));}
  window.addEventListener('hashchange',route);
  window.addEventListener('storage',event=>{
    if(event.key!==null&&event.key!==legacyKey&&!event.key.startsWith(levelPrefix))return;
    if(event.key===null)memory.clear();
    else if(event.newValue===null&&event.key.startsWith(levelPrefix))memory.delete(event.key.slice(levelPrefix.length));
    if(session)session.refreshLevels();else home();
  });
  window.addEventListener('quest-progress-cleared',()=>{memory.clear();if(session)session.refreshLevels();else home();});
  route();
})();
