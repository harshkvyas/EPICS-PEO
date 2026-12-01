// Endpoints use sheet coordinates from 0 to 1, with the nose at the top.
function mountPaperFold(container,{getLines,getCount,limit,onFold,onUndo}){
  const root=document.createElement('section');
  root.className='paper-fold';
  root.setAttribute('aria-label','Paper folding table');
  root.innerHTML=`<header><h2>Fold your plane</h2><span class="paper-fold-direction">↑ Nose</span></header>
    <div class="paper-fold-mat">
      <svg class="paper-fold-sheet" viewBox="0 0 200 240" tabindex="0" role="application"
          aria-label="Draw a wing crease" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Space Enter Escape">
        <path class="paper-fold-center" d="M100 0V240"/>
        <path class="paper-fold-creases"/>
        <path class="paper-fold-mirror"/>
        <path class="paper-fold-stroke"/>
        <g class="paper-fold-ends"><circle r="3"/><circle r="3"/></g>
        <circle class="paper-fold-cursor" r="5"/>
      </svg>
    </div>
    <div class="paper-fold-actions">
      <p class="paper-fold-status" role="status"></p>
      <button type="button" class="paper-fold-undo">Undo fold</button>
    </div>
    <p class="paper-fold-keys">Arrow keys move the point. Press Enter to start and finish a crease.</p>`;
  const sheet=root.querySelector('svg'),saved=sheet.querySelector('.paper-fold-creases');
  const preview=sheet.querySelector('.paper-fold-stroke'),mirror=sheet.querySelector('.paper-fold-mirror');
  const dots=sheet.querySelector('.paper-fold-ends'),cursor=sheet.querySelector('.paper-fold-cursor');
  const status=root.querySelector('[role=status]'),keys=root.querySelector('.paper-fold-keys'),undo=root.querySelector('.paper-fold-undo');
  keys.id='paper-fold-keys-'+(++mountPaperFold.count);
  sheet.setAttribute('aria-describedby',keys.id);
  container.append(root);
  const events=new AbortController(),options={signal:events.signal};
  const clamp=n=>Math.min(1,Math.max(0,n));
  let locked=false,owner=null,start=null,point=[.55,.10],lastPath='';

  function path([x1,y1,x2,y2]){
    return 'M'+(x1*200)+' '+(y1*240)+'L'+(x2*200)+' '+(y2*240);
  }
  function mirrored([x1,y1,x2,y2]){return [1-x1,y1,1-x2,y2];}
  function locate(node,[x,y]){
    node.setAttribute('cx',x*200);node.setAttribute('cy',y*240);
  }
  function sheetPoint(e){
    const rect=sheet.getBoundingClientRect();
    return [clamp((e.clientX-rect.left)/rect.width),clamp((e.clientY-rect.top)/rect.height)];
  }
  function updateDraft(){
    locate(cursor,point);
    root.classList.toggle('is-drawing',Boolean(start));
    if(!start){preview.removeAttribute('d');mirror.removeAttribute('d');return;}
    let [ax,ay]=start,[bx,by]=point;
    // A stroke through the center folds the longer of its two halves.
    if((ax-.5)*(bx-.5)<0){
      const crossing=ay+(by-ay)*(.5-ax)/(bx-ax);
      const left=Math.abs(ax-.5),right=Math.abs(bx-.5);
      if(left>right+1e-8||Math.abs(left-right)<=1e-8&&ax>.5){bx=.5;by=crossing;}
      else{ax=.5;ay=crossing;}
    }
    const line=[ax,ay,bx,by];
    preview.setAttribute('d',path(line));mirror.setAttribute('d',path(mirrored(line)));
    locate(dots.children[0],[ax,ay]);locate(dots.children[1],[bx,by]);
  }
  function refresh(message){
    const next=getLines().map(path).join(' ');
    if(next!==lastPath){saved.setAttribute('d',next);lastPath=next;}
    const count=getCount();
    undo.disabled=locked||count===0;
    const label=locked?'Folds locked for this throw.':count===0?'Drag to draw a fold.':
      count===limit?count+' folds. Undo one to add another.':count+(count===1?' fold.':' folds.')+' Draw another.';
    const nextStatus=message||label;
    if(status.textContent!==nextStatus)status.textContent=nextStatus;
  }
  function clearDraft(){
    const id=owner;owner=null;start=null;updateDraft();
    if(typeof id==='number'&&sheet.hasPointerCapture(id))sheet.releasePointerCapture(id);
  }
  function commit(){
    if(!start||locked)return;
    const fold=[...start,...point];clearDraft();
    const count=getCount(),applied=onFold(...fold);
    refresh(!applied&&count<limit?'Draw a longer crease.':undefined);
  }
  function setLocked(value){
    value=Boolean(value);
    if(value===locked)return;
    locked=value;clearDraft();
    sheet.tabIndex=value?-1:0;
    sheet.setAttribute('aria-disabled',String(value));
    root.classList.toggle('is-locked',value);
    refresh();
  }
  undo.addEventListener('click',()=>{
    if(onUndo()){
      if(getCount()===0)sheet.focus({preventScroll:true});
      refresh();
    }
  },options);
  sheet.addEventListener('pointerdown',e=>{
    if(locked||owner!==null&&owner!=='keyboard'||e.button!==0||!e.isPrimary)return;
    e.preventDefault();sheet.focus({preventScroll:true});root.classList.remove('is-keyboard');
    owner=e.pointerId;sheet.setPointerCapture(owner);
    start=point=sheetPoint(e);updateDraft();
  },options);
  sheet.addEventListener('pointermove',e=>{
    if(e.pointerId!==owner)return;
    point=sheetPoint(e);updateDraft();
  },options);
  sheet.addEventListener('pointerup',e=>{
    if(e.pointerId!==owner)return;
    point=sheetPoint(e);commit();
  },options);
  for(const type of ['pointercancel','lostpointercapture']){
    sheet.addEventListener(type,e=>{if(e.pointerId===owner)clearDraft();},options);
  }
  sheet.addEventListener('focus',()=>{root.classList.add('is-keyboard');updateDraft();},options);
  sheet.addEventListener('blur',()=>{
    if(owner==='keyboard')clearDraft();
    root.classList.remove('is-keyboard');
  },options);
  sheet.addEventListener('keydown',e=>{
    const deltas={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if(locked||typeof owner==='number'||!(Object.hasOwn(deltas,e.key)||[' ','Enter','Escape'].includes(e.key)))return;
    e.preventDefault();e.stopPropagation();root.classList.add('is-keyboard');
    if(e.key==='Escape'){clearDraft();return;}
    if(Object.hasOwn(deltas,e.key)){
      const [dx,dy]=deltas[e.key],unit=e.shiftKey?.10:.05;
      point=[clamp(point[0]+dx*unit),clamp(point[1]+dy*unit)];updateDraft();return;
    }
    if(e.repeat)return;
    if(start)commit();else{owner='keyboard';start=point.slice();updateDraft();}
  },options);
  refresh();updateDraft();
  return {refresh,setLocked,destroy(){clearDraft();events.abort();root.remove();}};
}
mountPaperFold.count=0;
