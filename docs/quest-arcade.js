(() => {
  'use strict';
  const root=document.querySelector('#quest');
  const menu=document.querySelector('.eq-menu');
  menu.hidden=false;
  menu.onclick=()=>menu.setAttribute('aria-expanded',String(menu.getAttribute('aria-expanded')!=='true'));
  const legacyKey='engineer-quest-3d-v1',levelPrefix='engineer-quest-level:';
  const replacedGames=new Set(['ferry','water','fireflies','factory','flight','bridge']);
  const progressToken=(id,level)=>id+(replacedGames.has(id)?':design':'')+':'+level;
  const memory=new Set();
  const levelsFor=game=>Array.from({length:game.levelCount??3},(_,i)=>i);
  const levelPoints=level=>(level+1)*100;
  const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
  const kartSetup={engine:'stock',wing:'low'};
  let filter=-1,session=null,lastGame=null,slow=motionPreference.matches;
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
  function stop(keepWorld=false){session?.stop(keepWorld);session=null;}
  const text=(el,value)=>{if(el.textContent!==String(value))el.textContent=value;};
  const artVersion={flight:'paper-fold',racecar:'checkered-finish',circuit:'wire-loop',balance:'gear-works',bridge:'bridge-types',water:'creek-storm'};
  const image=id=>'assets/arcade/'+id+'.webp?v='+(artVersion[id]??'design-tests');
  function home(focus=false){
    stop();const progress=readProgress();
    const finished=questGames.filter(g=>progress.get(g.id).size===levelsFor(g).length).length;
    const cards=questGames.filter(g=>filter===-1||g.group===filter).map(g=>`
      <a class="eq-card" href="#${g.id}">
        <img src="${image(g.id)}" alt="" width="800" height="460" loading="lazy">
        <div><h3>${g.title}</h3>${progress.get(g.id).size?'<small>'+progress.get(g.id).size+' / '+levelsFor(g).length+' levels complete</small>':''}
        </div>
      </a>`).join('');
    const filters=['All games',...gameGroups].map((label,i)=>`
      <button data-filter="${i-1}" aria-pressed="${i-1===filter}">${label}</button>`).join('');
    root.innerHTML=`<section class="eq-hub">
      <div class="eq-library"><div><h1>K–5 Engineering Games</h1><div class="eq-library-stats"><strong data-arcade-points>${arcadePoints(progress)}</strong><span>${finished} of ${questGames.length} games complete</span></div></div>
        <nav class="eq-filter" aria-label="Filter games">${filters}</nav><div class="eq-cards">${cards}</div>
      </div>
    </section>`;
    root.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=Number(b.dataset.filter);home();root.querySelector('[data-filter="'+filter+'"]').focus({preventScroll:true});});
    if(focus){const dest=root.querySelector('.eq-card[href="#'+lastGame+'"]')||root.querySelector('h1');dest.tabIndex=dest.tagName==='A'?0:-1;dest.focus();}
  }
  function play(game,level,bowHeavy=false,retryTip='',practice=true,autoStart=false){
    let wins=completed(game);
    const levels=levelsFor(game);
    level??=levels.find(n=>!wins.has(n))??0;
    const previous=session?.gameId===game.id?session.world:null;
    const previousTop=previous?.canvas.getBoundingClientRect().top;
    stop(Boolean(previous));lastGame=game.id;
    const model=game.create(level),held=new Set(),pointers=new Map(),keyboard=new Set(),taps=new Map();
    const roundControls=model.controls?{...game.controls,...model.controls}:game.controls;
    const isKart=game.id==='racecar',isFlight=game.id==='flight';
    const levelName=n=>(n+1)+' · '+questLevelNames[game.id][n]+(wins.has(n)?' ✓':'');
    if(bowHeavy){
      model.reducedMotion=true;
      for(const bay of [2,3]){model.cursor=bay;model.input('act');}
      model.step(1);
    }
    model.reducedMotion=motionPreference.matches;
    let settleRemaining=null,resultHold=.22;
    let steer=null;const steeringKeys=new Set();
    let playing=false,started=false,done=false,away=false,elapsed=0,last=0,raf=0,dirty=true,uiTime=0;
    const needsSteering=['racecar','lander','marble','solar','factory'].includes(game.id);
    const canPause=needsSteering&&!practice;
    const waitingForFocus=()=>away&&needsSteering&&!model.ended;
    let lastScore=model.score,lastNotice=model.notice,nextPaint=0,earnedThisRound=false;
    const reward=levelPoints(level);
    const levelReward=()=>wins.has(level)?reward+' points earned':'First win earns '+reward+' points';
    const tutorial=questTutorials[game.id],steps=typeof tutorial==='function'?tutorial(level):tutorial;
    const coach=questCoaches[game.id];
    let reply=retryTip,replyUntil=5,replyMood='think';
    let helpStep=0,practiceDone=false,cueWait=null,holdTime=0,practiceActivity=0;
    const labels={up:'↑',left:'←',down:'↓',right:'→',act:'Space',test:'E'};
    const buttons=Object.entries(roundControls).filter(([key])=>
      (game.id!=='ferry'||key!=='test')&&(!isFlight||!['up','down'].includes(key))).map(([k,name])=>`
      <button data-input="${k}"><kbd>${labels[k]}</kbd><b>${name}</b></button>`).join('');
    const flightControls=isFlight?`<div class="eq-flight-settings">${Object.entries(flightSliders).map(([key,{label,min,max}])=>`
      <label class="eq-flight-slider">
        <span><b>${label}</b><span data-flight-value aria-hidden="true"></span></span>
        <input type="range" aria-label="${label}" data-flight-setting="${key}" min="${min}" max="${max}">
      </label>`).join('')}</div>`:'';
    const partSets=isKart?Object.entries(kartParts).map(([kind,parts],row)=>`
      <fieldset class="eq-pit-family"><legend>${kind==='engine'?'Engine':'Rear wing'}</legend>
        <div class="eq-pit-choices">${parts.map(({id,name},i)=>`
          <button type="button" data-part="${id}" data-part-kind="${kind}" aria-pressed="false">
            <span class="eq-pit-art" aria-hidden="true" style="--part-x:${i/3*100}%;--part-y:${row*100}%"></span>
            <b>${name}</b><small></small>
          </button>`).join('')}</div><p data-pit-tip="${kind}" aria-live="polite"></p>
      </fieldset>`).join(''):'';
    const objective=coach.goal(level,model);
    const mentorMarkup=`<div class="eq-mentor${practice?' eq-practice':''}" id="game-lesson" hidden>
      <span class="eq-pete" aria-hidden="true"></span>
      <div class="eq-speech" role="status" aria-atomic="true"><strong class="eq-speaker">${practice?'Pete’s practice':'Pete'}</strong>
        <div class="eq-lesson" hidden><p data-help-step></p></div><p class="eq-note" hidden></p>
      </div>${practice?'<button data-skip>Skip practice</button><button class="eq-primary" data-practice-play hidden>Play level</button>':''}
    </div>`;
    root.innerHTML=`<section class="eq-play">
      <header class="eq-play-head"><div><a href="#" class="eq-back">← All games</a><h1 tabindex="-1">${game.title}</h1><p class="eq-objective">${objective}</p><small data-level-points>${levelReward()}</small></div>
        <div class="eq-class"><label><span class="sr-only">Choose a level</span><select data-level>${levels.map(n=>`<option value="${n}" ${n===level?'selected':''}>${levelName(n)}</option>`).join('')}</select></label></div>
      </header>
      <div class="eq-room"><div class="eq-screen">
        ${practice?mentorMarkup:''}
        <div class="eq-visuals">${game.id==='flight'?'<div class="eq-paper-desk"></div>':''}<div class="eq-viewport">
        <div class="eq-hud"><strong data-score></strong><span data-state>Ready</span></div>
        <canvas aria-label="${game.title} playing field" tabindex="0"></canvas>
        ${practice?'<span class="eq-practice-spot" aria-hidden="true" hidden></span>':''}
        ${isKart?'<div class="eq-kart-dash"><span data-kart-speed></span><strong data-kart-cue hidden></strong></div>':''}
        </div></div>
        ${practice?'':mentorMarkup}<div class="eq-overlay" hidden></div>
        ${game.id==='ferry'?'<div class="eq-dock"><div class="eq-manifest" role="group" aria-label="Cargo bays">'+Array.from({length:4},(_,i)=>'<button data-bay="'+i+'"><small></small><b></b></button>').join('')+'</div><div class="eq-launchbar"><span data-launch-hint></span><button class="eq-primary" data-input="test">Sail</button></div></div>':''}
      </div><aside class="eq-console">
        <div class="eq-readings"></div>
        ${canPause?'<button class="eq-primary" data-start>Play</button>':''}
        <button class="eq-help" data-help${practice?' hidden':''}>Practice again</button>
        <div class="eq-options"><button data-reset>Restart</button><button data-pace aria-pressed="${slow}">Slow play</button></div>
        ${isKart?`<details class="eq-pit" open><summary>Pit garage</summary>${partSets}</details>`:''}
      </aside></div>
      <div class="eq-inputs" role="group" aria-label="Game controls">${flightControls}${buttons}</div>
      ${game.id==='ferry'?'<details class="eq-idea"><summary>Try a tricky load</summary><a href="#ferry/bow-heavy">Put both crates up front</a></details>':''}
    </section>`;
    const q=s=>root.querySelector(s),start=q('[data-start]'),note=q('.eq-note'),overlay=q('.eq-overlay'),inputs=[...root.querySelectorAll('[data-input]')];
    const view={...game,...model.view};
    if(previous){q('canvas').replaceWith(previous.canvas);previous.game=view;previous.tilt(0,0);previous.resize(true);}
    const world=previous||new QuestWorld(q('canvas'),view),canvas=world.canvas;
    const sail=q('.eq-launchbar button'),dock=q('.eq-dock'),launchHint=q('[data-launch-hint]'),controls=q('.eq-inputs');
    const readings=q('.eq-readings'),score=q('[data-score]'),state=q('[data-state]');
    const pit=q('.eq-pit'),partButtons=pit?[...pit.querySelectorAll('[data-part]')]:[];
    const kartSpeed=q('[data-kart-speed]'),kartCue=q('[data-kart-cue]');
    const available=(kind,id)=>{
      const i=kartParts[kind].findIndex(part=>part.id===id);
      return i===0||i>0&&wins.has(i-1);
    };
    function refreshPit(){
      if(!pit)return;
      if(!started){
        const engine=available('engine',kartSetup.engine)?kartSetup.engine:kartParts.engine[0].id;
        const wing=available('wing',kartSetup.wing)?kartSetup.wing:kartParts.wing[0].id;
        model.fitParts(engine,wing);
        dirty=true;
      }
      for(const b of partButtons){
        const {part,partKind}=b.dataset,unlocked=available(partKind,part),equipped=model[partKind]===part;
        b.disabled=started||!unlocked;
        b.classList.toggle('is-locked',!unlocked);
        b.setAttribute('aria-pressed',String(equipped));
        text(b.lastElementChild,equipped?'Equipped':unlocked?'':'Win level '+kartParts[partKind].findIndex(item=>item.id===part));
      }
      for(const kind of Object.keys(kartParts)){
        const part=kartParts[kind].find(item=>item.id===model[kind]);
        text(q('[data-pit-tip="'+kind+'"]'),part.tip);
      }
    }
    if(pit){
      for(const b of partButtons)b.onclick=()=>{
        if(started||!available(b.dataset.partKind,b.dataset.part))return;
        kartSetup[b.dataset.partKind]=b.dataset.part;
        refreshPit();update();
      };
      refreshPit();
    }
    readings.innerHTML='<div><small></small><b></b></div><div><small></small><b></b></div>';
    const values=[...readings.querySelectorAll('small,b')];
    const bays=[...root.querySelectorAll('[data-bay]')];
    const mentor=q('.eq-mentor'),skip=q('[data-skip]'),practicePlay=q('[data-practice-play]'),spot=q('.eq-practice-spot');
    const lesson=q('.eq-lesson'),hint=q('[data-help-step]'),help=q('[data-help]'),desk=q('.eq-paper-desk');
    const sliders=[...controls.querySelectorAll('[data-flight-setting]')];
    for(const slider of sliders)slider.oninput=()=>{
      const key=slider.dataset.flightSetting;
      if((started&&!playing)||!model.setThrowSetting(key,slider.valueAsNumber))return;
      advanceGuide(key);dirty=true;update(key);
    };
    const foldDesk=desk?mountPaperFold(desk,{
      getLines:()=>model.foldLines(),
      getCount:()=>model.foldCount(),
      limit:model.foldLimit,
      onFold:(...points)=>{
        if(done||(started&&!playing)||!model.canFold()||!model.drawFold(...points))return false;
        if(!started)toggle(true,false);
        practiceActivity=.52;advanceGuide('act');dirty=true;update('act');return true;
      },
      onUndo:()=>{
        if(done||(started&&!playing)||!model.undoFold())return false;
        dirty=true;update();return true;
      }
    }):null;
    const currentCue=()=>practice&&!practiceDone&&cueWait===null?steps[helpStep]:null;
    function displayGuide(){
      const cue=currentCue(),showReply=!practice&&Boolean(reply)&&elapsed<replyUntil;
      mentor.hidden=done||!practice&&!showReply;
      lesson.hidden=!practice;note.hidden=!showReply;
      help.hidden=practice||model.ended||(canPause&&playing);
      if(skip)skip.hidden=practiceDone;
      if(practicePlay)practicePlay.hidden=!practiceDone;
      const mood=practiceDone?'glad':showReply?replyMood:'guide';
      if(mentor.dataset.mood!==mood)mentor.dataset.mood=mood;
      if(practice)text(hint,practiceDone?'Ready for the level!':cue?.text||'Watch what happens.');
      if(showReply)text(note,reply);
      const marked=cue?[...cue.keys,...(cue.tools||[])]:[];
      inputs.forEach(b=>b.classList.toggle('eq-cue-control',marked.includes(b.dataset.input)));
      for(const slider of sliders)slider.parentElement.classList.toggle('eq-cue-control',marked.includes(slider.dataset.flightSetting));
      for(const b of bays)b.classList.toggle('eq-cue-control',marked.includes('act')&&b.lastChild.textContent==='Empty');
      desk?.classList.toggle('eq-fold-cue',marked.includes('act'));
      if(spot){
        const point=cue?.spot&&model.practicePoint?.();
        spot.hidden=!point;
        if(point){
          const pos=new THREE.Vector3(...point).project(world.camera);
          spot.style.left=(pos.x+1)*50+'%';spot.style.top=(1-pos.y)*50+'%';
        }
      }
    }
    function finishPractice(){
      practiceDone=true;playing=false;started=true;cueWait=null;
      clean();inputs.forEach(b=>b.disabled=true);dirty=true;
      displayGuide();
      practicePlay.focus({preventScroll:true});
      practicePlay.scrollIntoView({block:'nearest',behavior:'instant'});
    }
    function nextCue(){
      cueWait=null;holdTime=0;helpStep++;
      if(helpStep===steps.length)finishPractice();else displayGuide();
    }
    function acceptCue(cue){
      if(cue.wait){cueWait=cue.wait;displayGuide();}else nextCue();
    }
    function advanceGuide(key,before,dt=0){
      const cue=currentCue();
      if(!cue||!cue.keys.includes(key))return;
      if(cue.ready&&!cue.ready(model))return;
      if(cue.hold&&(holdTime+=dt)<cue.hold)return;
      if(!cue.accept||cue.accept(model,key,before))acceptCue(cue);
    }
    if(skip)skip.onclick=practicePlay.onclick=()=>play(game,level,bowHeavy,'',false,true);
    help.onclick=()=>play(game,level,bowHeavy);
    const clean=()=>{steer=null;steeringKeys.clear();held.clear();keyboard.clear();pointers.clear();taps.clear();inputs.forEach(b=>b.classList.remove('is-held'));};
    function update(input){
      const read=model.read();read.forEach((v,i)=>text(values[i],v));
      if(kartSpeed){
        text(kartSpeed,Math.round(model.speed)+' m/s');
        const cue=model.roadCue();
        text(kartCue,cue);kartCue.hidden=!cue;
      }
      if(bays.length)model.manifest().forEach(({bay,cargo,lifted},i)=>{
        const b=bays[i];text(b.firstChild,bay);text(b.lastChild,lifted?'Lifted':cargo);
        b.classList.toggle('is-selected',model.cursor===i);
        b.disabled=model.ended||Boolean(model.run)||(started&&!playing);
      });
      if(sail){
        const launch=model.launchState();
        dock.hidden=done;
        sail.disabled=!launch.ready||(started&&!playing);
        text(launchHint,launch.label);
      }
      score.hidden=practice||model.goal===1&&!model.progressLabel;
      text(score,model.progressLabel?.()??(model.score+' / '+model.goal+' '+model.unit));
      const cue=currentCue();
      if(cue?.ready?.(model))acceptCue(cue);
      // Let a successful guided action reveal the next move. For a miss, show
      // the consequence while the pieces are still where the child placed them.
      const gained=model.score>lastScore,changed=model.notice!==lastNotice;
      if(!practice&&!done&&(input||gained||changed)){
        const response=model.ended?(model.won?coach.win(model,level):coach.lose(model,level)):
          (gained&&coach.react(model,'point',level))||(changed&&coach.react(model,'feedback',level))||
          (input&&coach.react(model,input,level));
        if(response){reply=response;replyUntil=elapsed+5;replyMood=model.won||gained?'glad':'think';}
      }
      displayGuide();
      foldDesk?.setLocked(!model.canFold()||(started&&!playing));
      if(desk)for(const b of inputs)b.disabled=!model.canFold()||(started&&!playing);
      if(sliders.length){
        const settings=model.throwSettings();
        for(const slider of sliders){
          const key=slider.dataset.flightSetting,value=settings[key],label=flightSliders[key].format(value);
          if(slider.valueAsNumber!==value)slider.valueAsNumber=value;
          if(slider.getAttribute('aria-valuetext')!==label)slider.setAttribute('aria-valuetext',label);
          text(slider.parentElement.querySelector('[data-flight-value]'),label);
          slider.disabled=!model.canFold()||(started&&!playing);
        }
      }
      if(model.score>lastScore&&!model.ended){
        window.arcadeSound?.('fold');
        if(!model.reducedMotion)score.animate([{transform:'scale(1.12)',background:'var(--gold)'},{transform:'scale(1)'}],{duration:350});
      } else if(model.notice!==lastNotice&&!model.ended)window.arcadeSound?.('tap');
      lastScore=model.score;lastNotice=model.notice;
      text(state,practice?'Practice':done?(model.won?'Complete':'Try again'):playing&&!waitingForFocus()?(model.phaseLabel||'Playing'):started?'Paused':'Ready');
    }
    function toggle(on,focusBoard=true){
      if(done||practiceDone)return;
      if(pit&&!started)pit.open=false;
      playing=on;started=true;clean();last=0;
      refreshPit();
      if(start)text(start,on?'Pause':'Resume');
      inputs.forEach(b=>b.disabled=!on||model.ended);update();
      if(on){if(focusBoard)canvas.focus({preventScroll:true});window.arcadeSound?.('launch');}
    }
    function refreshLevels(){
      wins=completed(game);
      text(q('[data-level-points]'),levelReward());
      for(const option of q('[data-level]').options){
        const n=Number(option.value);
        text(option,levelName(n));
      }
      refreshPit();
      const total=q('[data-arcade-points]');
      if(total)text(total,arcadePoints(readProgress()));
      const award=q('[data-award]');
      if(award){
        if(!wins.has(level)){earnedThisRound=false;text(award,'Level points cleared');}
        else text(award,earnedThisRound?'+'+reward+' points':reward+' points already earned');
      }
    }
    function advanceResult(dt){
      if(settleRemaining===null){
        // Save on the winning move, even if the player leaves during its animation.
        if(model.won){
          if(isKart)window.arcadeSound?.('cheer');
          wins=completed(game);earnedThisRound=!wins.has(level);
          if(earnedThisRound){save(game.id,level);wins.add(level);}
        }
        clean();inputs.forEach(b=>b.disabled=true);
        settleRemaining=model.settleFor||0;
      }
      if(settleRemaining>0){
        const step=model.reducedMotion?settleRemaining:Math.min(dt,settleRemaining);
        model.settle(step);settleRemaining-=step;
        dt=Math.max(0,dt-step);
        if(settleRemaining>0)return;
      }
      if(!model.reducedMotion&&(resultHold-=dt)>0)return;
      done=true;playing=false;dirty=true;
      if(start)start.hidden=true;
      window.arcadeSound?.(model.won?'win':'land');update();
      overlay.hidden=false;mentor.hidden=true;
      const unlocked=isKart&&earnedThisRound?[kartParts.engine[level+1],kartParts.wing[level+1]]:null;
      overlay.innerHTML=`<div class="eq-result ${model.won?'mission-finish':''}">
        <h1 tabindex="-1">${model.won?(wins.size===levels.length?game.title+' complete!':'Level '+(level+1)+' complete!'):'Try that round again'}</h1>
        ${model.won&&model.stars?'<div class="eq-stars" aria-label="'+model.stars+' out of 3 stars">'+ '★'.repeat(model.stars)+'☆'.repeat(3-model.stars)+'</div>':''}
        <div class="eq-round-points">${model.won?'<strong data-award></strong>':''}<small data-arcade-points></small></div>
        ${unlocked?'<p class="eq-part-award">'+unlocked[0].name+' and '+unlocked[1].name+' unlocked.</p>':''}
        <section class="eq-takeaway eq-mentor" data-mood="${model.won?'glad':'think'}">
          <span class="eq-pete" aria-hidden="true"></span><div class="eq-speech"><h2 class="eq-speaker">Pete</h2><p></p></div>
        </section>
        <div class="eq-result-actions">
          ${model.won&&wins.size<levels.length?'<button class="eq-primary" data-next>Next level →</button>':''}
          ${unlocked?'<button data-equip-new>Try new parts</button>':''}
          <button data-again>Play again</button><a href="#">All games</a>
          ${model.won?'<button data-download-results>Download result</button>':''}
        </div></div>`;
      refreshLevels();
      const resultTip=model.won?coach.win(model,level):coach.lose(model,level);
      text(overlay.querySelector('.eq-takeaway p'),resultTip);
      overlay.querySelector('[data-again]').onclick=()=>play(game,level,false,model.won?'':resultTip,false);
      const tryParts=overlay.querySelector('[data-equip-new]');
      if(tryParts)tryParts.onclick=()=>{
        kartSetup.engine=unlocked[0].id;kartSetup.wing=unlocked[1].id;
        play(game,level,false,'',false);
        root.querySelector('[data-part="'+unlocked[0].id+'"]')?.focus();
      };
      const next=overlay.querySelector('[data-next]');if(next)next.onclick=()=>play(game,levels.find(n=>!wins.has(n)));
      overlay.querySelector('h1').focus({preventScroll:true});
    }
    function action(k){
      if(!playing||model.ended||!Object.hasOwn(roundControls,k))return;
      const cue=currentCue(),before=cue?.observe?.(model);
      const changesSpeed=isFlight&&(k==='up'||k==='down');
      const oldSpeed=changesSpeed?model.throwSettings().speed:0;
      model.input(k);if(k==='act')foldDesk?.refresh();
      if(practice){
        practiceActivity=.58;
        if(changesSpeed&&oldSpeed!==model.throwSettings().speed)advanceGuide('speed');
        else advanceGuide(k,before);
      }
      dirty=true;update(k);
      if(model.ended&&!practice)advanceResult(0);
    }
    function showPlayArea(){
      const target=practice?mentor:canvas;
      const {top}=target.getBoundingClientRect(),height=window.innerHeight;
      if(top>=0&&controls.getBoundingClientRect().bottom<=height)return;
      const space=height-(controls.getBoundingClientRect().bottom-top);
      if(space>=0)window.scrollBy({top:top-Math.min(24,space/2),behavior:'instant'});
      else target.scrollIntoView({block:'nearest',behavior:'instant'});
    }
    bays.forEach((b,i)=>b.onclick=()=>{
      if(!started)toggle(true);model.cursor=i;action('act');showPlayArea();
    });
    function frame(now){
      if(!canvas.isConnected)return;
      model.reducedMotion=motionPreference.matches;
      const dt=last?Math.min(.08,(now-last)/1000):0;last=now;
      const running=playing&&!document.hidden&&!waitingForFocus();
      if(running){
        const seconds=dt*(slow?.57:1);elapsed+=seconds;
        // Substeps keep steering and collision behavior stable on slower devices.
        const n=Math.max(1,Math.ceil(seconds/.024));
        steeringKeys.clear();
        if(steer){
          if(steer.kind==='target'){
            const dx=steer.x-model.x, dz=steer.z-model.z;
            if(Math.abs(dx)>.16)steeringKeys.add(dx<0?'left':'right');
            if(Math.abs(dz)>.16)steeringKeys.add(dz<0?'up':'down');
          } else steeringKeys.add(steer.key);
        }
        const activeKeys=steer?new Set([...held,...steeringKeys]):held;
        const wasAnimating=Boolean(model.run||model.animating);
        let remaining=seconds;
        const simulate=!practice||!needsSteering||activeKeys.size||practiceActivity>0||cueWait!==null;
        if(simulate)for(let i=0;i<n&&!model.ended;i++){
          model.step(seconds/n,activeKeys);remaining-=seconds/n;
        }
        if(practice){
          practiceActivity=Math.max(0,practiceActivity-seconds);
          const cue=currentCue();
          if(cue?.hold){
            const key=cue.keys.find(k=>activeKeys.has(k));
            if(key)advanceGuide(key,undefined,seconds);else holdTime=0;
          }
          if(cueWait!==null){
            if(model.ended)model.settle?.(seconds);
            cueWait-=seconds;
            if(cueWait<=0)nextCue();
          }else if(model.ended&&!practiceDone)finishPractice();
        }
        // Count actual simulation time so a quick touch cannot fall between frames.
        for(const [key,left] of taps){
          if(left>seconds)taps.set(key,left-seconds);
          else{taps.delete(key);release(key,inputs.find(b=>b.dataset.input===key));}
        }
        if(steer){
          steer.minimum=Math.max(0,steer.minimum-seconds);
          if(steer.released&&!steer.minimum)steer=null;
        }
        if(model.ended&&!practice)advanceResult(Math.max(0,remaining));
        if(wasAnimating&&!model.run&&!model.animating)dirty=true;
        uiTime+=dt;if(uiTime>.09){update();uiTime=0;}
      }
      const idlePuzzle=(game.id==='circuit'||game.id==='train-yard'||game.id==='balance')&&!model.animating&&!model.run&&!settleRemaining;
      const drawDue=!world.ctx||now+.1>=nextPaint;
      if(dirty||(running&&!idlePuzzle&&drawDue)){
        world.draw(model,elapsed);dirty=false;
        if(practice&&spot&&!spot.hidden)displayGuide();
        // Keep the software renderer on a 24 Hz clock, even on a 60 or 90 Hz display.
        if(world.ctx&&drawDue){
          const interval=1000/24;
          nextPaint=now+interval-Math.max(0,now-nextPaint)%interval;
        }
      }
      raf=requestAnimationFrame(frame);
    }
    // Losing host-window focus releases held controls. Only the Pause button
    // and Escape require a manual resume. Visible experiments can finish on their own.
    function suspend(){away=true;clean();last=0;if(playing)update();}
    function returnToGame(){if(away){away=false;last=0;if(playing)update();}}
    const visibility=()=>{if(document.hidden)suspend();else returnToGame();};
    const press=(k,b)=>{held.add(k);b?.classList.add('is-held');action(k);};
    const release=(k,b)=>{if(!taps.has(k)&&!keyboard.has(k)&&![...pointers.values()].includes(k)){held.delete(k);b?.classList.remove('is-held');}};
    const continuous=k=>['lander','marble','solar'].includes(game.id)||(game.id==='racecar'&&k==='act');
    let pointerAction=null;
    const beginPointer=()=>{returnToGame();pointerAction=null;};
    const preventRetargetedClick=e=>{
      // A touch already applied on press can produce a click on the control now under it.
      if(e.detail>0&&pointerAction&&!pointerAction.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();}
      pointerAction=null;
    };
    for(const b of inputs){
      const k=b.dataset.input;
      b.onpointerdown=e=>{
        if(done||e.button!==0||(started&&!playing))return;
        if(game.id==='bridge'&&(k==='up'||k==='down'))b.setPointerCapture(e.pointerId);
        if(!continuous(k))return;
        pointerAction=b;e.preventDefault();if(!started)toggle(true);
        b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,k);
        if(e.pointerType==='touch')taps.set(k,.11);
        press(k,b);
      };
      b.onlostpointercapture=e=>{pointers.delete(e.pointerId);release(k,b);};
      b.onclick=e=>{
        if(done||(started&&!playing))return;
        if(!started)toggle(true);
        if(!continuous(k))action(k);
        else if(e.detail===0){taps.set(k,practice?.22:.14);press(k,b);}
        if(e.detail>0)showPlayArea();
      };
    }
    const map={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',a:'left',d:'right',w:'up',s:'down',' ':'act',e:'test'};
    const keydown=e=>{
      const target=e.target;
      if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||!(target instanceof Element))return;
      if(!root.contains(target)&&target!==document.body&&target!==document.documentElement)return;
      if(target.isContentEditable||target.closest('select,input,textarea,.eq-paper-desk'))return;
      const k=map[e.key];
      if(e.key===' '&&target.closest('button,summary'))return;
      // A game key stays on the game screen even when a click moved focus to the page.
      if(e.key===' '||(k&&e.key.startsWith('Arrow')))e.preventDefault();
      if(e.key==='Escape'&&canPause&&started&&!model.ended){
        e.preventDefault();
        if(!e.repeat)toggle(!playing);
        return;
      }
      if(model.ended||(started&&!playing))return;
      if(!Object.hasOwn(roundControls,k))return;
      if(e.key===' '&&target.closest('a'))return;
      e.preventDefault();
      returnToGame();
      if(!started)toggle(true);
      if(keyboard.has(k))return;
      keyboard.add(k);
      press(k,inputs.find(b=>b.dataset.input===k));
    };
    const keyup=e=>{const k=map[e.key];if(!k)return;keyboard.delete(k);release(k,inputs.find(b=>b.dataset.input===k));};
    window.addEventListener('keydown',keydown,true);window.addEventListener('keyup',keyup);
    window.addEventListener('blur',suspend);window.addEventListener('focus',returnToGame);
    window.addEventListener('pagehide',suspend);window.addEventListener('pageshow',returnToGame);
    root.addEventListener('pointerdown',beginPointer,true);root.addEventListener('click',preventRetargetedClick,true);root.addEventListener('keydown',returnToGame,true);
    document.addEventListener('visibilitychange',visibility);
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
      } else if(game.id==='solar'){
        const point=hit(e,vertical,0);if(point)steer.key=point.x<0?'left':'right';
      }
    }
    canvas.onpointerdown=e=>{
      if(model.ended||started&&!playing||model.run||e.button!==0)return;
      const id=game.id,point=hit(e,horizontal,game.grid?.[3]??(id==='fireflies'?.6:id==='circuit'?.28:.15));
      if(!point)return;
      const {x,z}=point;
      if(!started)toggle(true);
      pointerAction=canvas;
      canvas.focus({preventScroll:true});
      if(game.grid){
        const [cols,rows,pitch]=game.grid,c=Math.floor(x/pitch+cols/2),r=Math.floor(z/pitch+rows/2);
        if(c<0||c>=cols||r<0||r>=rows||(id==='train-yard'&&level===0&&r!==1))return;
        model.cursor=r*cols+c;action('act');return;
      }
      if(id==='ferry'){
        const deck=hit(e,horizontal,.73);if(deck&&model.selectHold(deck.x,deck.z))action('act');return;
      }
      if(id==='water'){if(model.selectGate(x,z))action('act');return;}
      if(id==='circuit'){if(model.selectTile(x,z))action('act');return;}
      if(['marble','solar','lander'].includes(id)){
        steer={pointer:e.pointerId,kind:['solar','lander'].includes(id)?'key':'target',key:'act',minimum:e.pointerType==='touch'?.11:0,released:false};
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
        const face=hit(e,vertical,.67);
        if(face&&model.selectBay(face.x))action('act');
        return;
      }
      if(id==='flight')return;
      if(id==='balance'){
        const pt=hit(e,horizontal,.67);
        const gear=pt&&model.pickGear(pt.x,pt.z);
        if(gear)action(gear);
        return;
      }
      if(id!=='racecar'&&id!=='factory')return;
      const lane=id==='racecar'?model.selectLane(x,z):clip(1+Math.round(x/2.4),0,2);
      const move=lane-model.lane;
      for(let n=0;n<Math.abs(move);n++)action(move>0?'right':'left');
    };
    canvas.onpointermove=moveOnBoard;
    canvas.onpointercancel=e=>{if(steer?.pointer===e.pointerId)steer=null;};
    canvas.onlostpointercapture=e=>{
      if(steer?.pointer!==e.pointerId)return;
      if(steer.minimum>0)steer.released=true;else steer=null;
    };
    if(game.id==='bridge'){
      for(const button of inputs.filter(b=>['up','down'].includes(b.dataset.input))){
        button.addEventListener('pointerup',e=>{
          if(started&&!playing||done||document.elementFromPoint(e.clientX,e.clientY)!==canvas)return;
          const face=hit(e,vertical,.67);
          if(face&&model.selectBay(face.x)){
            if(!started)toggle(true);action(button.dataset.input);action('act');pointerAction=canvas;
          }
        });
      }
    }
    q('[data-level]').onchange=e=>play(game,Number(e.target.value));
    if(start)start.onclick=e=>{toggle(!playing);if(playing&&e.detail>0)showPlayArea();};
    q('[data-reset]').onclick=()=>play(game,level,bowHeavy,'',practice);
    const example=q('a[href="#ferry/bow-heavy"]');
    if(example)example.onclick=e=>{if(location.hash===example.hash){e.preventDefault();play(game,0,true);}};
    q('[data-pace]').onclick=e=>{slow=!slow;e.currentTarget.setAttribute('aria-pressed',slow);};
    const resize=new ResizeObserver(()=>dirty=true);resize.observe(canvas);
    session={gameId:game.id,world,refreshLevels,stop(keepWorld){cancelAnimationFrame(raf);clean();resize.disconnect();foldDesk?.destroy();if(!keepWorld)world.dispose();
      window.removeEventListener('keydown',keydown,true);window.removeEventListener('keyup',keyup);
      window.removeEventListener('blur',suspend);window.removeEventListener('focus',returnToGame);
      window.removeEventListener('pagehide',suspend);window.removeEventListener('pageshow',returnToGame);
      root.removeEventListener('pointerdown',beginPointer,true);root.removeEventListener('click',preventRetargetedClick,true);root.removeEventListener('keydown',returnToGame,true);
      document.removeEventListener('visibilitychange',visibility);}};
    update();displayGuide();world.draw(model,0);raf=requestAnimationFrame(frame);
    if(!practice&&previousTop!==undefined&&previousTop<window.innerHeight&&previousTop+canvas.clientHeight>0)
      window.scrollBy({top:canvas.getBoundingClientRect().top-previousTop,behavior:'instant'});
    else if(matchMedia('(max-width:720px)').matches)q('.eq-play-head').scrollIntoView({block:'start',behavior:'instant'});
    else window.scrollTo({top:0,behavior:'instant'});
    if(autoStart)toggle(true);else q('h1').focus({preventScroll:true});
  }
  function route(initial=false){
    const hash=location.hash.slice(1);
    const sharedLoad=hash==='ferry/bow-heavy'||(initial===true&&hash==='ferry'&&new URLSearchParams(location.search).get('v')==='outcome-motion');
    const game=questGames.find(g=>g.id===(sharedLoad?'ferry':hash));
    if(game)play(game,sharedLoad?0:undefined,sharedLoad);else home(Boolean(lastGame));
  }
  window.addEventListener('hashchange',route);
  window.addEventListener('storage',event=>{
    if(event.key!==null&&event.key!==legacyKey&&!event.key.startsWith(levelPrefix))return;
    if(event.key===null)memory.clear();
    else if(event.newValue===null&&event.key.startsWith(levelPrefix))memory.delete(event.key.slice(levelPrefix.length));
    if(session)session.refreshLevels();else home();
  });
  window.addEventListener('quest-progress-cleared',()=>{memory.clear();if(session)session.refreshLevels();else home();});
  route(true);
})();
