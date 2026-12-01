// Each round owns its rules and geometry. Input is shared by touch and keyboard.
const clip = (n,min,max)=>Math.max(min,Math.min(max,n));
const near = (a,b,tolerance)=>Math.abs(a-b)<=tolerance;
const axis = (keys,negative,positive)=>Number(keys.has(positive))-Number(keys.has(negative));
const palette = {ink:'#304757',cream:'#fff2d5',gold:'#ffc45c',mint:'#71bea6',red:'#ea725a',water:'#65b7c2',stone:'#a2a9a5'};
function round(goal,unit) {
  return {goal,unit,score:0,ended:false,won:false,notice:'',input(){},step(){},
    end(won,notice){this.won=won;this.ended=true;this.notice=notice;},
    point(message){this.score++;this.notice=message;if(this.score>=this.goal)this.end(true,message);}
  };
}
function waves(p,t) {
  for(let i=0;i<15;i++){
    const x=(i*2.21+t*.23)%9-4.5,z=(i*1.67)%6-3;
    p.box(x,.035,z,.22+(i%3)*.12,.018,.045,'#b0e2d8');
  }
}
function pitLane(level){
  const lanes=[
    [0,0,-1,0,1,1,0,-1],
    [0,-1,0,1,-1,-1,0,1,0,-1],
    [1,0,-1,1,0,-1,1,-1,0,1,0,-1]
  ][level];
  // At the grip limit, centripetal acceleration v²/r equals the tire friction limit μg.
  const radii=[
    [30,30,12,30,12,30,12,30],
    [30,12,20,12,20,30,12,30,20,12],
    [20,12,8,20,12,8,20,12,8,30,12,8]
  ][level];
  const m=round(lanes.length,'gates');
  const deadline=[Infinity,25,30][level];
  Object.assign(m,{lane:0,x:0,dist:0,passed:0,bumps:0,speed:8,elapsed:0,minLimit:Infinity});
  m.objective=['Steer through eight gates. Brake for bends marked with a speed limit.','Finish ten gates in 25 s. Wet bends have less grip.','Clear twelve gates in 30 s. Release the brake between tight bends.'][level];
  const lane=i=>lanes[i%lanes.length];
  function turn(i){
    const wet=level>0&&(i%lanes.length)%4===2, radius=radii[i%radii.length];
    const limit=Math.sqrt((wet?.48:.82)*9.81*radius);
    return {wet,limit};
  }
  m.input=k=>{if(k==='left'||k==='right')m.lane=clip(m.lane+(k==='left'?-1:1),-1,1);};
  m.step=(dt,keys)=>{
    const braking=keys.has('act');
    m.speed=clip(m.speed+dt*(braking?-6:2.8),4,12);
    m.elapsed+=dt;
    if(m.elapsed>deadline){m.end(false,'Time ran out. Release the brake on straights to build speed.');return;}
    m.x+=(m.lane*1.8-m.x)*(1-Math.exp(-8*dt));m.dist+=dt*m.speed*4/16;
    if(m.dist<4)return;
    m.dist-=4;
    const {wet,limit}=turn(m.passed),onLine=near(m.x,lane(m.passed)*1.8,.72);
    m.passed++;
    if(onLine&&m.speed<=limit+.015){
      m.minLimit=Math.min(m.minLimit,limit);
      m.point('Clean gate at '+m.speed.toFixed(1)+' m/s.');
      if(m.won)m.takeaway='Your most demanding bend limited the kart to '+m.minLimit.toFixed(1)+' m/s because available grip and bend radius set the maximum corner speed.';
    }else{
      m.bumps++;
      const why=!onLine?'Missed the open lane. Steer before the cones.':(wet?'Slid on the wet bend. ':'Ran wide. ')+m.speed.toFixed(1)+' m/s exceeded its '+limit.toFixed(1)+' m/s grip limit.';
      m.notice=why+' '+m.bumps+' / 3 strikes.';
      if(m.bumps===3)m.end(false,m.notice);
    }
  };
  m.read=()=>{
    const {wet,limit}=turn(m.passed);
    const line=['Left','Middle','Right'][lane(m.passed)+1];
    return ['Kart · '+m.bumps+'/3 strikes',m.speed.toFixed(1)+' m/s'+(level?' · '+Math.max(0,Math.ceil(deadline-m.elapsed))+' s left':''),line+' gate · '+(wet?'wet':'dry'),limit>=12?'Full speed':'≤ '+(Math.floor(limit*10)/10).toFixed(1)+' m/s'];
  };
  m.draw=(p,t)=>{
    p.base(9,9,'#97c79d','#8f9c79');p.box(0,.055,0,5.6,.11,9.05,'#505d64');
    for(const side of [-1,1]){
      for(let i=0;i<10;i++)p.box(side*2.92,.1,i*.9-4.05,.22,.16,.86,i%2?'#f5e9cb':'#e97f66');
      for(let i=0;i<3;i++)p.tree(side*3.8,-3.3+i*2.8,.64+i*.09);
    }
    for(const x of [-.9,.9])for(let i=0;i<7;i++)p.box(x,.122,((i*1.4+m.dist)%9)-4.5,.065,.014,.62,'#eee5c9');
    for(let row=0;row<2;row++){
      const z=2.7-4*(row+1)+m.dist;
      if(z< -4.4)continue;
      const bend=turn(m.passed+row);
      if(bend.wet)p.box(0,.122,z,5.41,.018,.96,'#64828b');
      if(bend.limit<12){
        p.box(-3.04,.57,z,.07,1.02,.07,'#596464');
        p.box(-3.04,1.04,z,.58,.48,.08,bend.wet?'#608ba1':'#e3bc67');
        p.box(-3.04,1.04,z+.051,.37,.077,.02,'#463e34',0,0,-.48);
      }
      for(let l=-1;l<=1;l++){
        const x=l*1.8;
        if(l===lane(m.passed+row)){p.box(x,.13,z,1.28,.03,.18,'#84d9bb');continue;}
        p.box(x,.18,z,.57,.12,.57,'#fff1ce');p.cone(x,.54,z,.52,.69,.52,'#ed8050');p.cone(x,.63,z,.24,.26,.24,'#fff2d4');
      }
    }
    for(const side of [-1,1]){
      p.box(side*3.19,.73,-3.82,.13,1.45,.15,'#78868a');
      p.box(side*3.55,.35,2.8,.98,.6,1.2,'#d1b792');
      p.box(side*3.55,.76,2.72,1.13,.24,.8,'#e6cb9f');
      p.ball(side*3.55,1,2.7,.26,.3,.24,'#e59666');
    }
    p.box(0,1.5,-3.82,6.5,.29,.18,'#40545a');
    for(let i=0;i<8;i++)p.box((i-3.5)*.21,1.5,-3.71,.2,.17,.04,i%2?'#45535a':'#fff1d1');
    p.kart(m.x,.12,2.7);
  };
  return m;
}
function paperFlight(level){
  const m=round(6+level,'hoops'), wide=.64,tucked=.37;
  Object.assign(m,{x:0,y:1.65,dist:0,passed:0,miss:0,halfSpan:wide,narrow:false,charge:[6,4.9,4.55][level],sinkSaved:0});
  m.objective=['Fly through six hoops with a limited climb battery. Wide wings sink slowly.','Narrow gold hoops need tucked wings. Extend them between hoops to save climb power.','Clear eight changing apertures on one charge. Use a short climb before each high hoop.'][level];
  m.input=k=>{
    if(k!=='act')return;
    m.narrow=!m.narrow;
    m.notice=m.narrow?'Tucked · quicker steering, faster sink.':'Wide · slower steering, shallower glide.';
  };
  const gates=[[0,1.65],[-1.65,2.35],[1.4,1.25],[1.9,2.45],[-.8,1.25],[-1.7,2.05],[.6,2.4],[0,1.4]];
  const aperture=i=>level===0?1.02:((i%3===1||level===2&&i%3===2)?(level===1?.61:.57):.93);
  const target=n=>{
    const [x,y]=gates[(n+level)%gates.length];
    return [x,level===0?1.65+(y-1.65)*.35:y];
  };
  m.step=(dt,k)=>{
    m.halfSpan+=((m.narrow?tucked:wide)-m.halfSpan)*(1-Math.exp(-9*dt));
    const extension=clip((m.halfSpan-tucked)/(wide-tucked),0,1);
    const turnSpeed=4.15-1.45*extension, sinkRate=.67-.51*extension;
    const bank=-axis(k,'left','right')*(.36-.13*extension);
    m.bank=bank+((m.bank||0)-bank)*Math.exp(-15*dt);
    m.x=clip(m.x+axis(k,'left','right')*turnSpeed*dt,-3,3);
    const climb=k.has('up')&&!k.has('down')?Math.min(m.charge,dt):0;
    m.charge-=climb;
    m.y=Math.min(3.05,m.y+2.1*climb-(k.has('down')?1.8:0)*dt-sinkRate*dt);
    m.sinkSaved+=(.67-sinkRate)*dt;
    if(m.y<.24){m.end(false,'The glider touched down early. Extend its wings between hoops to lose altitude more slowly.');return;}
    m.dist+=dt*(2.25+level*.22);
    if(m.dist>=5){
      m.dist-=5;const radius=aperture(m.passed),[x,y]=target(m.passed++);
      const dx=Math.abs(x-m.x),dy=y-m.y;
      if(Math.hypot(dx+m.halfSpan,dy)<radius){
        m.point('Both wingtips cleared the hoop!');
        if(m.won)m.takeaway='Opening your wings reduced sink by '+m.sinkSaved.toFixed(1)+' m over the course compared with flying tucked the whole way.';
      }else{
        m.miss++;
        const tip=Math.hypot(dx,dy)<radius?'A wingtip clipped. Center the glider or tuck the wings.':'Aim for the middle of the next hoop.';
        m.notice=tip+' '+m.miss+' / 3 misses.';
        if(m.miss===3)m.end(false,tip+' Three missed hoops ended the test.');
      }
    }
  };
  m.read=()=>{
    const [x,y]=target(m.passed),radius=aperture(m.passed),aim=[];
    if(Math.abs(x-m.x)>Math.max(.07,(radius-m.halfSpan)*.75))aim.push(x<m.x?'Left':'Right');
    if(Math.abs(y-m.y)>radius*.45)aim.push(y<m.y?'Lower':'Higher');
    return ['Wings · '+(m.narrow?'tucked':'wide'),m.charge.toFixed(1)+' s climb left',(radius<wide?'Narrow':'Wide')+' hoop',aim.join(' · ')||'Lined up'];
  };
  m.draw=(p,t)=>{
    p.base(9,8.6,'#9ac9aa','#7ba18c');
    for(let i=0;i<6;i++){
      const z=((i*1.46+m.dist)%8.6)-4.3;
      p.tree((i%2?1:-1)*3.87,z,.55+.07*(i%3));
    }
    for(let i=0;i<2;i++){const [x,y]=target(m.passed+i),z=2.6-5*(i+1)+m.dist;if(z< -4.5)continue;
      // In the shared ring mesh, the inner radius is .38 times the supplied scale.
      const radius=aperture(m.passed+i),size=radius/.38, post=Math.max(.06,y-size*.5);
      p.drum(x,post/2,z,.09,post,.09,'#718e81');p.ring(x,y,z,size,size,1,radius<wide?'#e3a638':'#72aa9f');}
    const {x,y}=m,z=2.6,bank=m.bank||0;
    p.piece('paper',x,y,z,m.halfSpan/.98,1,.95,'#fff2cf',0,0,bank);
    const fold=(dx,dy,dz)=>[x+dx*Math.cos(bank)-dy*Math.sin(bank),y+dx*Math.sin(bank)+dy*Math.cos(bank),z+dz];
    for(const side of [-1,1]){
      p.beam(fold(0,.014,-.90),fold(side*m.halfSpan*.12,.16,.42),.031,'#736754');
      p.beam(fold(side*m.halfSpan*.76,.069,.28),fold(side*m.halfSpan,.069,.59),.052,'#bc8630');
    }
  };
  return m;
}
function ferry(level){
  const manifests=[[1,2],[4,1,2],[1,3,4,2]],mass=manifests[level];
  const arms=[-2,-1,1,2],positions=arms.map(arm=>arm*1.3),holds=Array(4).fill(null);
  const twoPorts=level===2,limit=twoPorts?1:0;
  const m=round(twoPorts?2:1,twoPorts?'trim checks':'trim check');
  Object.assign(m,{cursor:0,next:0,lifted:null,run:null,unloaded:false,angle:0});
  m.objective=[
    'Load the 1 t and 2 t crates so neither end tips.',
    'Balance three crates on four bays. End bays have twice the leverage.',
    'Stay within 1 t·m at departure and after the gold 1 t crate comes off.'
  ][level];
  const bay=i=>(arms[i]<0?'Stern ':'Bow ')+Math.abs(arms[i])+' m';
  const moment=()=>holds.reduce((sum,id,i)=>sum+(id===null||m.unloaded&&id===0?0:mass[id]*arms[i]),0);
  const describe=v=>v===0?'Level':Math.abs(v)+' t·m '+(v<0?'stern':'bow');
  const color=id=>twoPorts&&id===0?'#F3C352':['#846844','#4e818c','#b66744','#668179'][id];
  m.manifest=()=>holds.map((id,i)=>({
    bay:bay(i),
    cargo:id===null||m.unloaded&&id===0?'Empty':mass[id]+' t'+(twoPorts&&id===0?' · gold':''),
    lifted:m.lifted===i
  }));
  m.selectHold=(x,z)=>{
    if(Math.abs(z)>1.5||Math.abs(x)>3.42||Math.abs(x)<.25)return false;
    m.cursor=positions.reduce((best,pos,i)=>Math.abs(x-pos)<Math.abs(x-positions[best])?i:best,0);
    return true;
  };
  m.input=k=>{
    if(m.run||m.ended)return;
    if(k==='left'||k==='right'){m.cursor=clip(m.cursor+(k==='left'?-1:1),0,3);return;}
    if(k==='test'){
      if(m.next<mass.length){m.notice='Load the remaining '+(mass.length-m.next)+' crate'+(mass.length-m.next===1?'':'s')+' first.';return;}
      if(m.lifted!==null){m.notice='Choose a bay for the lifted crate first.';return;}
      m.score=0;m.run={time:0};m.notice='Checking the departure waterline.';return;
    }
    if(k!=='act')return;
    const bayIndex=m.cursor,id=holds[bayIndex];
    if(m.lifted!==null){
      const from=m.lifted;[holds[from],holds[bayIndex]]=[holds[bayIndex],holds[from]];
      m.lifted=null;m.notice=from===bayIndex?'Crate set back down.':'Cargo shifted. '+describe(moment())+'.';
    }else if(id!==null){
      m.lifted=bayIndex;m.notice=mass[id]+' t crate lifted. Choose a bay to move or swap.';
    }else if(m.next<mass.length){
      holds[bayIndex]=m.next++;m.notice=m.next===mass.length?'All cargo aboard. Test the waterline.':'Crate aboard. '+describe(moment())+'.';
    }else m.notice='Choose a loaded bay first to lift its crate.';
  };
  m.step=dt=>{
    const v=moment(),angle=-clip(v*.031,-.23,.23);
    m.angle+=(angle-m.angle)*(1-Math.exp(-5*dt));
    if(!m.run)return;
    m.run.time+=dt;if(m.run.time<1)return;
    const after=m.unloaded;
    if(Math.abs(v)>limit){
      m.run=null;m.unloaded=false;m.score=0;
      m.notice=(after?'After unloading':'At departure')+', '+describe(v)+'. Move weight toward the '+(v<0?'bow':'stern')+' and test again.';
      return;
    }
    if(twoPorts&&!after){
      m.departure=v;m.point('Departure trim passed. Unloading the gold crate.');m.unloaded=true;m.run.time=0;return;
    }
    m.run=null;
    if(twoPorts)m.takeaway='Your gold crate sat '+Math.abs(arms[holds.indexOf(0)])+' m from the middle. Lifting its 1 t load changed the turning moment from '+Math.abs(m.departure)+' t·m toward the '+(m.departure<0?'stern':'bow')+' to '+Math.abs(v)+' t·m.';
    else if(level===0)m.takeaway='Your 1 t crate at 2 m balanced 2 t at 1 m. The lighter crate needed twice the distance from the middle.';
    else m.takeaway='Your 4 t crate balanced 3 t of cargo on the other end because both loads produced the same 4 t·m turning moment.';
    m.point(twoPorts?'Both waterlines passed.':'The waterline stayed level.');
  };
  m.read=()=>{
    const at=holds[m.cursor],cargo=m.next<mass.length?mass.slice(m.next).map(w=>w+' t').join(' → '):at===null||m.unloaded&&at===0?'Empty':mass[at]+' t'+(twoPorts&&at===0?' · gold':'');
    return [m.next<mass.length?'Crane queue':bay(m.cursor)+' bay',cargo,m.next<mass.length?bay(m.cursor)+' · trim':m.unloaded?'After unloading':'Departure trim',describe(moment())];
  };
  m.draw=(p,t)=>{
    p.base(9.7,5.7,'#70ACB2','#557D8A');waves(p,t);
    p.box(0,.16,-2.05,9.68,.34,1.52,'#8d7761');
    for(let x=-4;x<=4;x++)p.box(x,.345,-2.05,.035,.025,1.5,'#695d4e');
    for(const x of [-3.95,3.95]){
      p.drum(x,.53,-1.55,.23,.42,.23,'#34464b');
      p.box(x,1.76,-2.37,.21,2.85,.21,'#bb9557');
    }
    p.box(0,3.04,-2.37,8.1,.27,.29,'#c8aa70');
    const craneX=positions[m.unloaded?holds.indexOf(0):m.cursor];
    const lift=m.unloaded?Math.min(1,m.run?.time??1):0;
    const hookZ=m.unloaded?-.03-2.02*clip((lift-.3)/.4,0,1):-.22;
    const cargoY=.84+.97*clip(lift/.3,0,1)-1.45*clip((lift-.7)/.3,0,1);
    const hookY=m.unloaded?cargoY+.49:2.37;
    p.box(craneX,3.16,-2.37,.65,.24,.5,'#45595b');
    p.box(craneX,3.12,-1.24,.16,.16,2.35,'#7d745f');
    p.beam([craneX,3.06,hookZ],[craneX,hookY,hookZ],.03,'#424c4d');
    if(m.unloaded)p.crate(craneX,cargoY,hookZ,.48,color(0));
    const sin=Math.sin(m.angle),cos=Math.cos(m.angle);
    const part=(x,y,z,w,h,d,c)=>p.box(x*cos-y*sin,.72+x*sin+y*cos,z,w,h,d,c,0,0,m.angle);
    part(-.14,-.37,0,7.08,.68,2.17,'#714f42');part(-.14,-.08,0,7.18,.2,2.25,'#e5d1a8');
    part(3.58,-.33,0,.46,.5,1.76,'#714f42');part(3.91,-.3,0,.21,.39,1.27,'#714f42');
    part(3.57,-.06,0,.44,.1,1.8,'#e5d1a8');part(3.91,-.07,0,.22,.11,1.3,'#e5d1a8');
    part(-.14,-.41,1.094,7.04,.075,.025,'#eed9ab');
    // The two tide gauges stay fixed while the painted stripe on the hull tilts.
    for(const x of [-3.8,4.27]){
      p.box(x,.47,1.17,.095,.94,.095,'#454e50');
      for(let i=0;i<5;i++)p.box(x,.11+i*.16,1.23,i===2?.25:.16,.035,.055,i===2?'#ffd166':'#e3e0d4');
    }
    part(0,-.22,1.10,.09,.40,.035,'#f6cd70');
    for(const z of [-1.04,1.04])part(-.14,.02,z,7.1,.075,.09,'#5c665f');
    for(let i=0;i<4;i++){
      const x=positions[i],id=holds[i],selected=i===m.cursor;
      part(x,.035,0,1.26,.055,1.51,selected?'#f4c65b':'#9f9a82');
      part(x,.075,0,1.09,.035,1.33,'#5b6a65');
      for(let j=0;j<Math.abs(arms[i]);j++)part(x+(j-(Math.abs(arms[i])-1)/2)*.29,.09,.84,.17,.03,.16,'#453f36');
      if(id===null||m.unloaded&&id===0)continue;
      const lift=m.lifted===i?.68:0,h=.39+mass[id]*.115;
      part(x,.11+lift+h/2,0,.99,h,1.12,color(id));
      for(const s of [-1,1])part(x+s*.35,.11+lift+h/2,0,.055,h+.014,1.14,'#e2d0ab');
      for(let j=0;j<mass[id];j++)part(x+(j-(mass[id]-1)/2)*.15,.12+lift+h,0,.085,.021,.22,'#fff0ce');
    }
    if(m.next<mass.length&&m.lifted===null)p.crate(positions[m.cursor],2.02,-.22,.43,color(m.next));
  };
  return m;
}
function moonLander(level){
  const m=round(1,'landing');
  Object.assign(m,{x:[1.05,-1.5,-2.9][level],y:3.45,vx:[0,.45,-.55][level],vy:0,fuel:[3.6,2.65,2.4][level]});
  const pad=1.65+level*.28,tolerance=.85-level*.08,sideLimit=[.85,.65,.45][level];
  m.objective=['Touch down inside the pad below 1 m/s descent and 0.85 m/s drift.','Brake your sideways drift below 0.65 m/s before landing. Both jets draw fuel.','Counter the initial drift and land below 0.45 m/s sideways on a smaller fuel reserve.'][level];
  const aligned=()=>near(m.x,pad,tolerance);
  m.step=(dt,k)=>{
    const requestMain=k.has('act'),steer=axis(k,'left','right');
    const burn=(Number(requestMain)+Math.abs(steer)*.25)*dt;
    const power=burn>0?Math.min(1,m.fuel/burn):0;
    m.firing=requestMain&&power>0;m.side=steer*power;
    m.fuel=Math.max(0,m.fuel-burn*power);
    // Lateral velocity persists in a vacuum until an opposing jet fires.
    m.vx+=m.side*dt*2.5;m.x+=m.vx*dt;
    m.vy+=dt*((requestMain?3.64*power:0)-.89);m.y+=m.vy*dt;
    if(Math.abs(m.x)>4.75||m.y>5.35){m.end(false,'Left the landing area. Pulse the jets and brake before reaching the pad.');return;}
    if(m.y<=0){
      m.y=0;m.firing=false;m.side=0;
      if(!aligned())m.end(false,'Missed the pad. Fire the opposite side jet before your shadow reaches its center.');
      else if(Math.abs(m.vy)>=1)m.end(false,'Hard landing at '+Math.abs(m.vy).toFixed(2)+' m/s. Start braking higher to fall below 1 m/s.');
      else if(Math.abs(m.vx)>=sideLimit)m.end(false,'Sideways skid at '+Math.abs(m.vx).toFixed(2)+' m/s. Counter-steer to brake before touchdown.');
      else{
        m.takeaway='Touchdown at '+Math.abs(m.vy).toFixed(2)+' m/s down and '+Math.abs(m.vx).toFixed(2)+' m/s sideways shows why pilots track both components of velocity.';
        m.point('Soft touchdown on the landing pad!');
      }
    }
  };
  m.read=()=>['Fuel · '+m.fuel.toFixed(1)+' s',m.vy>0?'Rising '+m.vy.toFixed(2)+' m/s':'Falling '+Math.abs(m.vy).toFixed(2)+' m/s','Sideways drift',Math.abs(m.vx).toFixed(2)+' m/s '+(Math.abs(m.vx)<.02?'':m.vx<0?'←':'→')];
  m.draw=(p,t)=>{
    p.base(10,5,'#aba9bc','#7d7b92');
    for(let i=0;i<7;i++){const x=i*1.41-4.2,z=i%2?-1.75:1.65;p.drum(x,.04,z,.85,.08,.69,'#9291a6');p.ball(x+.38,.13,z-.22,.31,.27,.34,'#c1bdca');}
    p.drum(pad,.06,0,2.35-level*.14,.12,1.85,'#56667b');p.ring(pad,.135,0,tolerance*2.3,tolerance*2.3,.55,palette.gold,-Math.PI/2);
    p.drum(m.x,.15,0,.56,.025,.39,aligned()?'#48645a':'#767486');
    p.flag(3.65,0,-1.6,'#e7bc71');
    for(let i=0;i<3;i++)p.ball(-3.85+i*.49,.15,-1.65,.85-i*.1,.65-i*.12,.64,'#aba8ba');
    const {x,y}=m;p.ball(x,y+.67,0,.98,.85,.87,'#ebe3cd');p.box(x,y+.74,.36,.44,.27,.09,'#48849b');
    for(const s of [-1,1]){p.beam([x+s*.28,y+.54,0],[x+s*.57,y+.13,.12],.092,'#716a72');p.box(x+s*.56,y+.12,.12,.32,.08,.38,palette.gold);}
    p.drum(x,y+.34,0,.35,.22,.35,'#475266');
    if(m.firing)p.cone(x,y+.04,0,.34,.48,.34,'#ffb64d',0,0,Math.PI);
    if(m.side)p.cone(x-Math.sign(m.side)*.61,y+.57,0,.23,.39,.23,'#f7bc59',0,0,Math.sign(m.side)*Math.PI/2);
  };return m;
}
function tower(level){
  // Each arrow represents one lateral load unit. Tension-only cables resist
  // pulls in one direction; a rigid floor shares story shear between its bays.
  const tests=[[[1]],[[1,1]],[[1,1],[0,-1]],[[0,0,1],[0,0,-1]]][level];
  const deliverySite=level===3,floors=tests[0].length,limit=[1,3,5,6][level],cost=[0,1,1,2];
  const cables=Array(floors*2).fill(0);
  const m=round(tests.length,'load tests');
  Object.assign(m,{floors,cursor:0,testsRun:0,run:null,slip:null});
  if(deliverySite){
    m.objective='Keep the striped loading bay open and brace the frame for a push from either side.';
    m.view={camera:[1.7,4.65,13],aim:3.25,frame:4.75,width:5.25};
    m.cursor=1;m.notice='Six cables. One X-brace kit. Where will the kit do the most work?';
  }
  const used=()=>cables.reduce((sum,c)=>sum+cost[c],0);
  const supports=(brace,load)=>brace===3||brace===(load>0?1:2);
  m.takeaway=()=>[
    'Your diagonal tightened when the roof moved right. A cable can hold a pull only while it is in tension.',
    'Both floors were pushed right. Your ground-floor cables shared two units of load because the upper floor passed its push down.',
    'The ground floor needed two right-rising cables for the first test. When the roof pull reversed, the left-rising cables took over.',
    'Your X-brace held the ground floor in both directions from a single bay, so the other bay could stay open for deliveries.'
  ][level];
  function weakness(loads){
    let load=0;
    for(let floor=floors-1;floor>=0;floor--){
      load+=loads[floor];
      const available=cables.slice(floor*2,floor*2+2).filter(brace=>supports(brace,load)).length;
      if(available<Math.abs(load))return {floor,load,available};
    }
    return null;
  }
  m.input=k=>{
    if(m.run||m.ended)return;
    const floor=Math.floor(m.cursor/2),bay=m.cursor%2;
    if(k==='up'||k==='down'){m.cursor=2*clip(floor+(k==='up'?1:-1),0,floors-1)+bay;return;}
    if(k==='right'||k==='left'){m.cursor=2*floor+clip(bay+(k==='right'?1:-1),0,1);return;}
    if(k==='act'){
      if(deliverySite&&m.cursor===0){
        m.notice='The striped bay is for deliveries. Choose another bay.';return;
      }
      const current=cables[m.cursor],remaining=limit-used()+cost[current];
      if(!remaining){m.notice='All cables are fitted. Tap a fitted bay to change or remove its brace.';return;}
      let next=(current+1)%4;
      const kitInUse=deliverySite&&current!==3&&cables.includes(3);
      while(cost[next]>remaining||(next===3&&kitInUse))next=(next+1)%4;
      cables[m.cursor]=next;m.slip=null;m.score=0;
      m.notice=kitInUse&&current===2?'Brace removed. The X-brace kit is fitted in another bay.':
        ['Brace removed.','Cable rises right.','Cable rises left.','Cross-braced for both directions.'][next];
    }
    if(k==='test'){
      m.score=0;m.slip=null;m.testsRun++;m.run={stage:0,time:0,weak:weakness(tests[0])};
      m.notice='Testing the rightward pull.';
    }
  };
  m.step=dt=>{
    if(!m.run)return;
    const run=m.run;
    run.time+=dt;
    if(run.time<1.15)return;
    if(run.weak){
      m.slip=run.weak;m.run=null;m.cursor=m.slip.floor*2+(deliverySite&&m.slip.floor===0?1:0);
      const {floor,load,available}=m.slip,n=Math.abs(load),side=load>0?'right':'left';
      m.notice='Floor '+(floor+1)+' swayed. It needs '+n+' cable'+(n===1?'':'s')+' rising '+side+'. You have '+available+'.';
      return;
    }
    m.score++;
    if(m.score===tests.length){m.run=null;m.end(true,deliverySite?'The frame held both pushes, and the delivery bay stayed open!':'The frame held through every load test!');return;}
    m.run={stage:m.score,time:0,weak:weakness(tests[m.score])};m.notice='Now testing the leftward roof pull.';
  };
  m.read=()=>deliverySite?['Cables used',used()+' / '+limit,'X-brace kit',cables.includes(3)?'Fitted':'Available']:
    ['Cables used',used()+' / '+limit,'Test pulls',['Roof right','Each floor right','Each floor right, then roof left'][level]];
  const foot=.30,height=1.70,zFront=.45,zRear=-.92;
  const pressure=()=>m.run?Math.min(1,m.run.time/.65):1;
  function drift(floor){
    const weak=m.run?.weak||m.slip;
    return weak?Math.sign(weak.load)*Math.max(0,floor-weak.floor)*.50*pressure():0;
  }
  m.selectBay=(x,y)=>{
    const rise=(y-foot)/height,floor=Math.floor(rise);
    if(floor<0||floor>=floors)return false;
    const skew=drift(floor)+(rise-floor)*(drift(floor+1)-drift(floor));
    if(Math.abs(x-skew)>3)return false;
    m.cursor=2*floor+Number(x>=skew);return true;
  };
  m.draw=p=>{
    const weak=m.run?.weak||m.slip;
    const node=(col,floor,z)=>[(col-1)*3+drift(floor),foot+floor*height,z];
    p.base(9.9,4.8,'#d4c09e','#a19380');
    p.box(0,.12,-.23,6.72,.24,2.06,'#9caaa5');
    if(deliverySite){
      // Striped loading lane crosses the sill and runs underneath the frame.
      p.box(-1.5,.26,.38,1.55,.07,3.5,'#818b8d');
      for(const x of [-2.28,-.72])for(let n=0;n<7;n++)
        p.box(x,.306,n*.48-1.23,.14,.03,.39,n%2?'#202931':'#f1c36b');
      for(const x of [-1.78,-1.22])
        p.beam([x,.31,1.51],[-1.5,.31,1.17],.085,'#fff0bd');
    }
    for(let f=0;f<floors;f++){
      const yTop=foot+(f+1)*height;
      for(let col=0;col<=2;col++)for(const z of [zFront,zRear]){
        p.beam(node(col,f,z),node(col,f+1,z),.16,'#596a72');
        if(f===0)p.box((col-1)*3,foot-.06,z,.52,.16,.47,'#969d95');
      }
      p.box(drift(f+1),yTop,-.24,6.28,.19,1.66,'#9aa9a4');
      for(let bay=0;bay<2;bay++){
        const id=f*2+bay,left=node(bay,f,zFront),right=node(bay+1,f,zFront);
        const topLeft=node(bay,f+1,zFront),topRight=node(bay+1,f+1,zFront);
        if(m.cursor===id&&!m.run){
          const border=weak&&weak.floor===f?'#c45642':'#edaf46';
          for(const [a,b] of [[left,right],[right,topRight],[topRight,topLeft],[topLeft,left]])
            p.beam([a[0],a[1],.60],[b[0],b[1],.60],.065,border);
        }
        const brace=cables[id],load=m.run?tests[m.run.stage].slice(f).reduce((sum,n)=>sum+n,0):0;
        function cable(a,b,orientation){
          if(!load||supports(orientation,load)){p.beam(a,b,.11,load?'#067963':'#296c74');return;}
          const sag=[(a[0]+b[0])/2,(a[1]+b[1])/2-.15,zFront];
          p.beam(a,sag,.065,'#798283');p.beam(sag,b,.065,'#798283');
        }
        if(brace===1||brace===3)cable(left,topRight,1);
        if(brace===2||brace===3)cable(right,topLeft,2);
        for(const point of [topLeft,topRight])p.box(point[0],point[1],zFront,.22,.22,.20,'#465a64');
      }
      // Arrows at the floors show the applied forces and their directions.
      for(const loads of (m.run?[tests[m.run.stage]]:tests)){
        const pull=loads[f];if(!pull)continue;
        const sign=Math.sign(pull),tip=-sign*3.24+drift(f+1),tail=tip-sign*(.76+pressure()*.18);
        const c=sign>0?'#b55035':'#356c9b';
        p.beam([tail,yTop,.11],[tip,yTop,.11],.095,c);
        for(const dy of [-.19,.19])p.beam([tip-sign*.24,yTop+dy,.11],[tip,yTop,.11],.10,c);
      }
    }
    // A hoist and stacked beams distinguish the temporary works from a finished building.
    const craneX=-4.33,z=-1.54,high=foot+height*floors+1;
    p.box(craneX,.16,z,.7,.27,.65,'#868e88');p.box(craneX,high/2,z,.22,high,.2,'#d5a047');
    p.box(craneX+1.22,high,z,2.75,.15,.23,'#d5a047');p.box(craneX+2.12,high-.34,z,.055,.62,.05,'#4f5c60');
    p.box(craneX+2.12,high-.69,z,.19,.13,.13,'#52616b');
    for(let i=0;i<3;i++)p.box(3.44,.14+i*.12,1.44,1.55,.11,.22,'#74848b');
  };
  return m;
}
function bridgeSpan(level){
  const m=round(3,'spans'),gaps=[[1.08,1.88,1.4],[.92,2.04,1.24],[.76,2.36,1.08]][level];
  const start=[-3.6,-.95,1.88],limit=.26-level*.045;
  const weights=[[1,1,1],[1,1,2],[1,1,1]][level];
  const boatLane=i=>level===2&&i!==1;
  // Simply supported center-loaded beam: deflection scales with P*L^3/I.
  // Rotating a 2:1 rectangular girder increases its second moment fourfold.
  const bend=(i,edge)=>Math.round(22*gaps[i]**3*weights[i]/(edge?4:1))/10;
  const brief=i=>(boatLane(i)?'Boat passage. Leave room beneath the deck.':weights[i]===2?'Double load on this crossing.':'Cart load test.')+' Bend limit 8 mm.';
  Object.assign(m,{length:.6,edge:false,placed:[],motion:0,trial:null,car:-4.15,notice:brief(0)});
  m.objective='Fit the deck to each gap and turn its girders to carry the cart.';
  m.takeaway=()=>{
    const i=1;
    if(level===2)return 'Your shallow girders left room for boats. On the '+gaps[i].toFixed(2)+' m crossing, turning the same girders on edge kept the deck stiff enough.';
    return 'On the '+gaps[i].toFixed(2)+' m span, turning the same girders on edge cut predicted bending from '+bend(i,false)+' to '+bend(i,true)+' mm.';
  };
  m.input=k=>{
    if(m.motion||m.ended)return;
    if(k==='left'||k==='right')m.length=clip(m.length+(k==='right'?.16:-.16),.44,2.68);
    if(k==='up'){m.edge=!m.edge;m.notice=(m.edge?'Girders on edge. ':'Girders laid flat. ')+brief(m.score);}
    if(k!=='act')return;
    const i=m.score,delta=m.length-gaps[i];
    if(Math.abs(delta)>limit){m.notice=delta<0?'The tip missed the far support. Extend the deck.':'The tip passed the bearing pad. Shorten the deck.';return;}
    if(boatLane(i)&&m.edge){m.notice='The deep girders block the boat. Lay them flat and check the bend.';return;}
    m.trial={i,from:m.car,sag:bend(i,m.edge),edge:m.edge,length:m.length};m.motion=1;
    m.notice='Load test in progress.';
  };
  m.step=dt=>{
    if(!m.motion)return;
    const {i,from,sag,edge,length}=m.trial;
    m.motion=Math.max(0,m.motion-dt*.72);
    const t=1-m.motion,mid=start[i]+gaps[i]/2,to=i===2?4.48:start[i]+gaps[i]+.17;
    m.car=sag>8?from+(mid-from)*Math.sin(t*Math.PI):from+(to-from)*t;
    if(m.motion)return;
    m.trial=null;
    if(sag>8){m.car=from;m.notice='The deck bent '+sag+' mm. Turn the girders on edge and retest.';return;}
    m.placed.push({length,edge});m.score++;m.length=.6;m.edge=false;
    if(m.score===3)m.end(true,'The cart crossed all three spans.');
    else m.notice=brief(m.score);
  };
  m.read=()=>{
    const i=Math.min(m.score,2),piece=m.ended?m.placed[i]:m;
    return ['Deck / gap',piece.length.toFixed(2)+' / '+gaps[i].toFixed(2)+' m',piece.edge?'Bend · on edge':'Bend · flat',bend(i,piece.edge)+' / 8 mm'];
  };
  m.draw=(p,t)=>{
    p.base(10.1,5.5,palette.water,'#608a94');waves(p,t);
    let left=-5;for(let i=0;i<=3;i++){
      const end=i<3?start[i]:5;
      p.box((left+end)/2,.46,0,end-left,.92,1.85,'#9b9988');p.box((left+end)/2,.96,0,end-left,.12,1.92,'#c3ce9f');left=end+(gaps[i]||0);
    }
    for(let i=0;i<3;i++){
      const bank=start[i]+gaps[i];
      p.box(bank,.93,0,limit*2+.08,.12,1.48,'#82929a');
      if(i===m.score&&!m.motion)p.box(bank,1.037,0,.06,.035,1.74,palette.gold);
      if(boatLane(i)){
        const bx=start[i]+gaps[i]/2,bz=-1.4;
        p.box(bx,.18,bz,.37,.2,.76,'#a65540');p.box(bx,.38,bz,.23,.23,.34,'#f6deb8');
        p.box(bx,.62,bz,.04,.40,.04,'#344d58');
      }
      if(i>m.score)continue;
      const on=i===m.score,{length:len,edge}=m.placed[i]||m;
      const center=start[i]+len/2;
      const flex=m.trial?.i===i?Math.max(0,1-Math.abs(m.car-center)/(len*.5))*Math.min(.30,m.trial.sag*.012):0;
      const depth=edge?.36:.18,width=edge?.18:.36;
      for(const side of [-1,1]){
        const x=center+side*len/4,tilt=side*Math.atan2(flex,len/2);
        p.box(x,1.04-flex/2,0,len/2+.01,.08,1.35,on?'#e3a339':'#bd8a60',0,0,tilt);
        for(const z of [-.49,.49])p.box(x,.99-depth/2-flex/2,z,len/2+.01,depth,width,edge?'#3e7180':'#776052',0,0,tilt);
      }
    }
    const active=m.trial;
    const cartDrop=active?Math.max(0,1-Math.abs(m.car-(start[active.i]+active.length/2))/(active.length*.5))*Math.min(.30,active.sag*.012):0;
    p.box(m.car,1.34-cartDrop,0,1.12,.29,.71,'#f3c059');
    p.box(m.car-.11,1.63-cartDrop,0,.49,.32,.58,'#567884');
    for(const dx of [-.36,.36])for(const dz of [-.36,.36])
      p.drum(m.car+dx,1.22-cartDrop,dz,.34,.14,.34,palette.ink,Math.PI/2);
    if(weights[Math.min(m.score,2)]===2)p.crate(m.car+.24,1.49-cartDrop,0,.36,'#ab7641');
    p.flag(4.7,1,-.75);
  };return m;
}
const directions=[[0,-1],[1,0],[0,1],[-1,0]];
const dirIndex=k=>['up','right','down','left'].indexOf(k);
function railYard(level){
  const m=round(1,'delivery'),cols=4,rows=3;
  const routes=[[4,5,6,7],[4,8,9,5,6,2,3,7],[4,0,1,5,9,10,6,7]];
  const path=routes[level],dir=(a,b)=>directions.findIndex(([dx,dz])=>b%cols-a%cols===dx&&Math.floor(b/cols)-Math.floor(a/cols)===dz);
  const ports=Array.from({length:12},()=>[1,3]);
  path.forEach((id,i)=>ports[id]=[i?dir(id,path[i-1]):3,i===path.length-1?1:dir(id,path[i+1])]);
  const rot=ports.map((_,i)=>level===0?Number(i===5):(i*3+level+1)%4);
  const sidings=level===0?[]:level===1?[8]:[0,10];
  const switches=new Set(level?path.filter(id=>id>=4&&id<=7&&!(ports[id].includes(1)&&ports[id].includes(3))):[]);
  for(const id of switches)rot[id]=0;
  const connections=id=>switches.has(id)?(rot[id]%2?ports[id]:[1,3]):ports[id].map(d=>(d+rot[id])%4);
  Object.assign(m,{cursor:level===0?5:4,run:null,travel:0,parked:{x:-3.96,z:0,angle:0}});
  m.served=0;m.routeLength=0;
  m.objective=['Close the gap in the line and dispatch the train.','Pick up the crate at the south depot before delivering it east.','Visit both crate depots on one trip to the east station.'][level];
  m.notice=level?'Gold levers switch between the main line and a siding.':'The gold rail needs a quarter turn.';
  m.takeaway=()=>level?'The train visited '+sidings.length+' '+(level===1?'depot':'depots')+' in '+m.routeLength+' track tiles. A connected shortcut can still skip a pickup.':'You lined up both ends of the rail, giving the train a continuous path across all four tiles.';
  const pos=id=>[(id%4-1.5)*1.75,(Math.floor(id/4)-1)*1.75];
  function trainPose(run,travel){
    if(travel<.5)return {x:-3.96+travel*.92,z:0,angle:0};
    const t=travel-.5,index=Math.floor(t);
    if(index>=run.steps.length){
      if(run.success)return {x:3.5+Math.min(.5,t-run.steps.length)*.92,z:0,angle:0};
      if(!run.steps.length)return {x:-3.5,z:0,angle:0};
    }
    const i=Math.min(index,run.steps.length-1),id=run.steps[i];
    const entry=i?dir(id,run.steps[i-1]):3,exit=connections(id).find(d=>d!==entry);
    const a=directions[entry],b=directions[exit],center=pos(id),f=Math.min(1,t-i),v=1-f;
    return {x:center[0]+.875*(v*v*a[0]+f*f*b[0]),z:center[1]+.875*(v*v*a[1]+f*f*b[1]),
      angle:Math.atan2(v*a[1]-f*b[1],-v*a[0]+f*b[0])};
  }
  m.input=k=>{
    if(m.run)return;
    const d=dirIndex(k),x=m.cursor%cols,z=Math.floor(m.cursor/cols);
    if(d>=0){m.cursor=clip(x+directions[d][0],0,3)+cols*clip(z+directions[d][1],0,2);return;}
    if(k==='act'){
      rot[m.cursor]=(rot[m.cursor]+1)%4;
      m.notice=switches.has(m.cursor)?(rot[m.cursor]%2?'Switch set for the siding.':'Switch set for the main line.'):'Track turned.';
    }
    if(k==='test'){
      let id=4,entry=3;const steps=[],seen=new Set();let success=false;
      while(!seen.has(id)){
        const exits=connections(id);
        if(!exits.includes(entry))break;
        steps.push(id);seen.add(id);
        const out=exits.find(n=>n!==entry),[dx,dz]=directions[out],nx=id%4+dx,nz=Math.floor(id/4)+dz;
        if(id===7&&out===1){success=true;break;}
        if(nx<0||nx>=4||nz<0||nz>=3)break;
        id=nz*cols+nx;entry=(out+2)%4;
      }
      m.run={steps,success,breakTile:id};m.travel=0;m.served=0;m.notice='Train dispatched.';
    }
  };
  m.step=dt=>{
    if(!m.run)return;
    const run=m.run,duration=.5+run.steps.length+(run.success?.5:0);
    m.travel=Math.min(duration,m.travel+dt*2.2);
    const count=sidings.filter(id=>{const index=run.steps.indexOf(id);return index>=0&&m.travel>=index+1;}).length;
    if(count>m.served){m.served=count;m.notice='Cargo collected at depot '+count+'.';}
    if(m.travel<duration)return;
    m.parked=trainPose(run,duration);m.run=null;
    if(run.success&&m.served===sidings.length){m.routeLength=run.steps.length;m.point(level?'Every shipment reached the east station.':'The train reached the east station.');}
    else if(run.success){m.notice='The train reached the station with '+m.served+' of '+sidings.length+' pickups. Switch onto the crate siding.';}
    else{m.cursor=run.breakTile;m.notice='Track stops here. Try turning the gold tile.';}
  };
  m.read=()=>['Selected tile',switches.has(m.cursor)?(rot[m.cursor]%2?'Siding':'Main line'):(m.cursor%4+1)+', '+(Math.floor(m.cursor/4)+1),level?'Pickups':'Station',level?m.served+' / '+sidings.length:'East edge'];
  m.draw=p=>{
    p.base(9,6.2,'#a8c899','#8fa087');
    for(let i=0;i<12;i++){const [x,z]=pos(i);
      p.box(x,.09,z,1.68,.16,1.68,i===m.cursor?palette.gold:'#d6c7a5');
      if(switches.has(i)){
        p.box(x-.56,.20,z+.56,.37,.08,.25,'#526674');
        const tip=x-.56+(rot[i]%2?.13:-.13);
        p.beam([x-.56,.23,z+.56],[tip,.47,z+.56],.06,'#526674');
        p.ball(tip,.47,z+.56,.15,.15,.15,'#f5b437');
      }
      if(sidings.includes(i)){
        p.box(x+.50,.22,z-.5,.63,.15,.63,'#547c80');
        const index=m.run?.steps.indexOf(i)??-1;
        if(index<0||m.travel<index+1)p.crate(x+.50,.30,z-.50,.46,'#b7673e');
      }
      const [first,second]=connections(i),a=directions[first],b=directions[second];
      // Rails and sleepers follow the same bend as the train.
      const track=(f,side=0)=>{
        const v=1-f,dx=-v*a[0]+f*b[0],dz=-v*a[1]+f*b[1],len=Math.hypot(dx,dz)||1;
        return [x+.875*(v*v*a[0]+f*f*b[0])+dz/len*side,.235,z+.875*(v*v*a[1]+f*f*b[1])-dx/len*side];
      };
      for(let j=0;j<5;j++){
        const f=(j+.5)/5,tieA=track(f,-.30),tieB=track(f,.30);tieA[1]=tieB[1]=.19;
        p.beam(tieA,tieB,.095,'#947151');
        for(const side of [-.17,.17])p.beam(track(j/5,side),track((j+1)/5,side),.065,'#44505a');
      }
    }
    for(const side of [-1,1]){
      for(const z of [-.17,.17])p.beam([side*3.5,.235,z],[side*4.38,.235,z],.065,'#44505a');
      for(const x of [3.65,3.98,4.31])p.box(side*x,.19,0,.095,.095,.62,'#947151');
    }
    p.flag(4.22,0,-.62);p.tree(-3.92,-1.95,.86);
    p.box(3.91,.18,-1.78,1.03,.36,1.55,'#c2ad85');
    p.box(3.91,.62,-1.78,.79,.72,1.18,'#eac681');
    for(const side of [-1,1])p.box(3.91+side*.25,1.05,-1.78,.6,.09,1.43,'#a35541',0,0,-side*.33);
    p.box(3.91,.65,-1.18,.31,.48,.035,'#627e7c');p.box(3.5,.72,-1.78,.035,.29,.49,'#698b94');
    const pose=m.run?trainPose(m.run,m.travel):m.parked;
    const {x,z,angle:ang}=pose,cs=Math.cos(ang),sn=Math.sin(ang);
    const part=(kind,dx,y,dz,w,h,d,c,rx=0,rz=0)=>p[kind](x+dx*cs+dz*sn,y,z-dx*sn+dz*cs,w,h,d,c,rx,ang,rz);
    part('box',0,.46,0,1.18,.21,.62,'#873f36');part('box',-.34,.77,0,.49,.56,.58,'#c45e44');
    part('box',-.34,.89,.303,.23,.2,.025,'#b6d6d0');part('box',-.34,.89,-.303,.23,.2,.025,'#b6d6d0');
    part('box',-.34,1.09,0,.65,.11,.76,'#405964');part('drum',.17,.74,0,.48,.67,.48,'#466774',0,Math.PI/2);
    part('drum',.32,1.02,0,.18,.29,.18,'#384951');part('drum',.32,1.19,0,.29,.1,.29,'#354852');
    part('ball',.53,.76,0,.13,.22,.22,'#ffdc83');
    for(const dx of [-.42,-.06,.33])for(const dz of [-.32,.32])part('ball',dx,.365,dz,.29,.29,.14,'#283c48');

  };return m;
}
function marble(level){
  const stops=[[],[[-2.6,-1.65]],[[.75,1.52],[.35,-1.7]]][level].concat([[3.1,-1.82]]);
  const m=round(stops.length,'stops'),holes=[[-.6,.75],[1.65,-.45],[-1.2,-1.4],[2.85,1.35]].slice(0,2+level);
  const resistance=[1.9,1.38,.98][level],limit=[1.65,1.2,.9][level],surface=['felt','hardwood','polished wood'][level];
  Object.assign(m,{x:-3.15,z:1.8,vx:0,vz:0,peak:0});
  m.objective=(level?'Reach each gold ring':'Reach the gold cup')+' at '+limit+' m/s or slower.';
  m.step=(dt,k)=>{
    if(m.ended)return;
    m.tiltX=axis(k,'up','down');m.tiltZ=-axis(k,'left','right');
    const drag=Math.exp(-resistance*dt);m.vx=(m.vx+axis(k,'left','right')*6.4*dt)*drag;m.vz=(m.vz+axis(k,'up','down')*6.4*dt)*drag;
    const nextX=m.x+m.vx*dt,nextZ=m.z+m.vz*dt;
    m.x=clip(nextX,-3.65,3.65);m.z=clip(nextZ,-2.35,2.35);
    if(m.x!==nextX)m.vx=0;
    if(m.z!==nextZ)m.vz=0;
    const speed=Math.hypot(m.vx,m.vz);m.peak=Math.max(speed,m.peak);
    if(holes.some(([x,z])=>Math.hypot(x-m.x,z-m.z)<.4)){m.end(false,'The marble fell through. Tilt against its motion to brake before the hole.');return;}
    const [x,z]=stops[m.score];
    if(Math.hypot(m.x-x,m.z-z)<.53){
      if(speed<=limit){
        m.point('Stop captured. Roll to the next gold ring.');
        if(m.won){
          m.notice='The cup caught the marble.';
          m.takeaway='On '+surface+', your marble slowed from a peak of '+m.peak.toFixed(1)+' m/s to '+speed.toFixed(1)+' m/s, slow enough for the cup to catch it.';
        }
      }else m.notice='Too fast to capture. Tilt back to brake.';
    }
  };
  m.read=()=>['Speed · '+surface,Math.hypot(m.vx,m.vz).toFixed(1)+' m/s','Capture speed','≤ '+limit+' m/s'];
  m.draw=p=>{p.tilt((m.tiltX||0)*.09,(m.tiltZ||0)*.09);p.base(8.15,5.45,'#dfbb80','#936c52');
    for(const x of [-4,4])p.box(x,.18,0,.14,.36,5.44,'#a87f57');
    for(const z of [-2.64,2.64])p.box(0,.18,z,7.94,.36,.14,'#b48b62');
    for(const [x,z] of holes){p.drum(x,.015,z,.96,.03,.96,'#825f4f');p.drum(x,.034,z,.78,.018,.78,'#38454b');}
    stops.forEach(([x,z],i)=>{
      const color=i===m.score?palette.gold:i<m.score?palette.mint:'#ad966f';
      p.drum(x,.022,z,1.13,.04,1.13,color);p.drum(x,.047,z,.78,.025,.78,'#957441');
      if(i===m.score)p.ring(x,.072,z,1.33,1.33,.32,color,-Math.PI/2);
    });
    const coastX=clip(m.x+m.vx/resistance,-3.65,3.65),coastZ=clip(m.z+m.vz/resistance,-2.35,2.35);
    if(Math.hypot(coastX-m.x,coastZ-m.z)>.35)p.ring(coastX,.09,coastZ,.37,.37,.35,'#245c70',-Math.PI/2);
    p.ball(m.x,.31,m.z,.58,.58,.58,'#609fb6');
  };return m;
}
function garden(level){
  const m=round(1,'garden'),caps=[[3,5],[3,5],[4,7]][level],target=[2,4,5][level];
  const supply=[Infinity,11,13][level];
  Object.assign(m,{jugs:[0,0],display:[0,0],cursor:1,drawn:0,
    objective:'Measure '+target+' L in either jug'+(level?' from a '+supply+' L rain tank.':'.')});
  m.input=k=>{
    if(k==='left'||k==='right'){m.cursor=k==='left'?0:1;return;}
    const i=m.cursor,j=1-i;
    const before=m.jugs.slice();
    if(k==='act'){
      if(m.jugs[i]===caps[i]){m.notice='Already full.';return;}
      const added=caps[i]-m.jugs[i];
      if(m.drawn+added>supply){
        m.end(false,'That fill needs '+added+' L. Only '+(supply-m.drawn)+' L remains in the rain tank.');return;
      }
      m.drawn+=added;
      m.jugs[i]=caps[i];m.notice='Jug filled.';
    }else if(k==='test'){
      if(!m.jugs[i]){m.notice='This jug is empty.';return;}
      const n=Math.min(m.jugs[i],caps[j]-m.jugs[j]);
      if(!n){m.notice='The other jug is full.';return;}
      m.jugs[i]-=n;m.jugs[j]+=n;m.notice='Poured '+n+(n===1?' litre.':' litres.');
    }else if(k==='down'){
      if(!m.jugs[i]){m.notice='Already empty.';return;}
      m.jugs[i]=0;m.notice='Jug emptied.';
    }else return;
    if(level)m.notice+=' Tank has '+(supply-m.drawn)+' L left.';
    if(m.jugs.includes(target)){
      const transferred=before[i]-m.jugs[i];
      m.takeaway=m.jugs[i]===target
        ?'The other jug had room for '+transferred+' L. Pouring that much from '+before[i]+' L left exactly '+target+' L.'
        :'You added '+transferred+' L to '+before[j]+' L to measure '+target+' L for the seedlings.';
      m.display=m.jugs.slice();m.point('Garden watered with exactly '+target+' L.');
    }
  };
  m.step=dt=>{m.display=m.display.map((v,i)=>v+(m.jugs[i]-v)*(1-Math.exp(-10*dt)));};
  m.read=()=>[m.cursor===0?'Left jug · selected':'Left jug',m.jugs[0]+' / '+caps[0]+' L',m.cursor===1?'Right jug · selected':'Right jug',m.jugs[1]+' / '+caps[1]+' L'];
  m.draw=p=>{
    p.base(8.5,5.6,'#aacb94','#9b9b77');
    if(level){
      const remaining=(supply-m.drawn)/supply,x=-3.06,z=-1.55,h=1.6;
      p.drum(x,.16,z,1.08,.25,1.08,'#666f69');
      if(remaining>.001)p.drum(x,.29+h*remaining/2,z,.91,h*remaining,.91,'#68b6c8');
      for(const dx of [-.49,.49])p.box(x+dx,1.05,z,.08,h,.11,'#8d9486');
      p.drum(x,1.9,z,1.13,.13,1.13,'#788a7d');
      p.beam([x,.24,z],[x,.24,-.41],.11,'#72847c');p.beam([x,.24,-.41],[-1.57,.24,-.41],.11,'#72847c');
    }
    for(let i=0;i<2;i++){
      const x=i?1.5:-1.5,h=caps[i]*.34+.35,f=m.display[i]*.34;
      p.drum(x,.12,0,2.12,.21,2.12,i===m.cursor?palette.gold:'#b7a180');
      p.drum(x,.27,0,1.66,.21,1.66,'#b87955');
      // Open measurement cages make the water and the one-litre marks visible.
      for(const dx of [-.76,.76])p.box(x+dx,h/2+.29,0,.1,h,.14,'#966d55');
      for(let n=1;n<=caps[i];n++)p.box(x+.63,.32+n*.34,.09,.32,.045,.06,'#534e43');
      p.ring(x,h+.25,0,1.7,1.7,.75,'#d6a36e',-Math.PI/2);
      if(f>.012)p.drum(x,.35+f/2,0,1.45,f,1.45,'#62b9cd');
    }
    for(let i=0;i<5;i++){
      const x=i*.86-1.7,z=-1.9;p.drum(x,.16,z,.57,.32,.57,'#b66f52');
      p.beam([x,.32,z],[x,.75,z],.085,'#599265');p.ball(x-.1,.57,z,.36,.17,.19,'#85b86e');
      if(m.won)p.ball(x,.8,z,.35,.33,.32,palette.gold);
    }
  };return m;
}
function creek(level){
  const setup=[
    {inlets:[1,1,0],stations:[[1,0,1]],nets:[[0,3]]},
    {inlets:[1,2,3],stations:[[1,-.9,-1],[3,.8,1]],nets:[[2,3]]},
    {inlets:[1,1,2,3],stations:[[2,-1,-1],[1,.8,1],[3,.8,-1]],nets:[[0,2],[4,2]]}
  ][level];
  const m=round(setup.inlets.length,'caught'),pitch=1.43,bank=2.48;
  const laneX=lane=>(lane-2)*pitch;
  const booms=setup.stations.map(([lane,z,dir])=>({lane,z,dir}));
  const nets=setup.nets.map(([lane,capacity])=>({lane,capacity,count:0}));
  const waterway=Array.from(new Set(booms.map(b=>b.z))).sort((a,b)=>a-b);
  let bottles=[],testing=false,runTime=0,misses=0,overflows=0;
  Object.assign(m,{cursor:0,objective:level===2?'Split four bottles between two baskets. Each holds two.':'Angle the floating booms to guide every bottle into the basket.',
    notice:'The current flows toward the baskets. Turn a boom, then release the bottles.'});
  function resetTrial(){
    testing=false;runTime=0;m.score=0;misses=0;overflows=0;nets.forEach(n=>n.count=0);
    bottles=setup.inlets.map((lane,i)=>{
      const offset=setup.inlets[i-1]===lane?.24:setup.inlets[i+1]===lane?-.24:0;
      return {lane,x:laneX(lane)+offset,z:-bank-i*.16,route:null,done:false};
    });
  }
  function route(b){
    let lane=b.lane;
    const points=[[b.z,b.x]];
    for(const z of waterway){
      points.push([z-.44,laneX(lane)]);
      const boom=booms.find(s=>s.z===z&&s.lane===lane);
      if(boom)lane+=boom.dir;
      points.push([z+.55,laneX(lane)]);
    }
    points.push([bank,laneX(lane)]);
    return {points,outlet:lane};
  }
  m.selectBoom=(x,z)=>{
    if(testing)return false;
    let nearest=-1,distance=.62;
    booms.forEach((b,i)=>{
      const dx=b.dir*pitch,dz=.93,ox=x-laneX(b.lane),oz=z-b.z+.39;
      const u=clip((ox*dx+oz*dz)/(dx*dx+dz*dz),0,1);
      const d=Math.hypot(ox-dx*u,oz-dz*u);
      if(d<distance){nearest=i;distance=d;}
    });
    if(nearest<0)return false;
    m.cursor=nearest;return true;
  };
  m.input=k=>{
    if(testing)return;
    if(k==='left'||k==='right'){m.cursor=(m.cursor+booms.length+(k==='right'?1:-1))%booms.length;return;}
    if(k==='act'){
      resetTrial();const b=booms[m.cursor];b.dir*=-1;
      m.notice='Boom '+(m.cursor+1)+' will guide floating litter '+(b.dir<0?'left.':'right.');return;
    }
    if(k!=='test')return;
    resetTrial();testing=true;bottles.forEach(b=>b.route=route(b));
    m.notice='Watch where the current takes each bottle.';
  };
  m.step=dt=>{
    if(!testing)return;
    runTime+=dt;
    for(const b of bottles){
      if(b.done)continue;
      const points=b.route.points;
      b.z=Math.min(bank,points[0][0]+runTime*1.68);
      const i=points.findIndex(([z],idx)=>idx>0&&z>=b.z);
      const [z0,x0]=points[i-1],[z1,x1]=points[i];
      b.x=x0+(x1-x0)*(b.z-z0)/(z1-z0);
      if(b.z<bank)continue;
      b.done=true;const net=nets.find(n=>n.lane===b.route.outlet);
      if(net&&net.count<net.capacity){b.caught=true;net.count++;m.score++;}
      else{b.z+=.65;if(net)overflows++;else misses++;}
    }
    if(!bottles.every(b=>b.done))return;
    testing=false;
    if(m.score===m.goal){
      const diverted=bottles.filter(b=>b.lane!==b.route.outlet).length;
      m.takeaway=level===2?'Your upstream split sent two bottles to each bank, keeping both baskets within capacity.':
        'Your '+(booms.length===1?'boom diverted':'booms diverted')+' '+diverted+' bottles sideways. The current carried the third straight into the same basket.';
      m.end(true,'Every test bottle reached a collection basket.');
    }else{
      m.notice=m.score+' of '+m.goal+' caught. '+(overflows?overflows+' reached a full basket. ':'')+(misses?misses+' missed the basket. ':'')+'Adjust a boom and test again.';
    }
  };
  m.read=()=>['Boom '+(m.cursor+1)+' of '+booms.length,booms[m.cursor].dir<0?'Points left':'Points right',
    'Basket loads',nets.map(n=>(n.lane===0?'Left':n.lane===4?'Right':'Center')+' '+n.count+'/'+n.capacity).join(' · ')];
  m.draw=(p,t)=>{
    p.base(8.8,7,palette.water,'#749397');
    for(const x of [-4,4]){p.box(x,.13,0,.78,.31,6.95,'#789871');p.box(x,.29,.05,.42,.08,6.7,'#acc48c');}
    for(let lane=0;lane<5;lane++)for(let i=0;i<3;i++){
      const x=laneX(lane),z=(i*1.8+t*.48+lane*.29)%5.45-2.7;
      p.beam([x-.13,.05,z-.13],[x,.05,z],.034,'#b1dfdb');p.beam([x+.13,.05,z-.13],[x,.05,z],.034,'#b1dfdb');
    }
    nets.forEach(n=>{
      const x=laneX(n.lane);p.box(x,.12,bank+.24,1.08,.18,.7,'#727c69');
      for(const dx of [-.55,.55])p.box(x+dx,.31,bank+.13,.09,.5,.93,'#b28e4f');
      p.box(x,.31,bank+.57,1.18,.5,.09,'#c99c4c');
      for(let i=0;i<n.count;i++)p.ball(x+(i%2-.5)*.37,.38,bank+Math.floor(i/2)*.32,.31,.43,.3,palette.cream);
    });
    booms.forEach((b,i)=>{
      const x=laneX(b.lane),z=b.z;
      if(i===m.cursor)p.ring(x,.11,z-.33,.79,.79,.8,palette.gold,-Math.PI/2);
      p.drum(x,.24,z-.39,.26,.45,.26,'#48575b');
      for(let j=0;j<4;j++){
        const a=j/4,u=(j+1)/4;
        p.beam([x+b.dir*pitch*a,.22,z-.39+a*.93],[x+b.dir*pitch*u,.22,z-.39+u*.93],.17,j%2?'#f3ead6':'#d17648');
      }
    });
    bottles.forEach(b=>{if(b.caught)return;
      p.drum(b.x,.25,b.z,.33,.42,.33,palette.cream);p.drum(b.x,.27,b.z,.34,.14,.34,'#d87549');p.drum(b.x,.49,b.z,.16,.09,.16,palette.gold);
    });
  };
  resetTrial();return m;
}
function solarArray(level){
  const m=round([24,30,27][level],'J');
  const daylight=[18,16,16][level],start=-1.05,end=1.05,turnCost=[0,.45,.85][level];
  const clouds=[[],[[6,9]],[[3,6.2],[9,11.4]]][level];
  Object.assign(m,{angle:start,orbit:start,clock:0,charge:0,power:2.4,shade:false});
  m.objective='Store '+m.goal+' joules before sunset.'+(level?' Turning the tracker uses battery energy.':'');
  let baseline=0,motorEnergy=0;
  m.step=(dt,k)=>{
    dt=Math.min(dt,daylight-m.clock);m.clock+=dt;
    m.orbit=start+(end-start)*m.clock/daylight;
    const old=m.angle;
    m.angle=clip(old+axis(k,'left','right')*1.05*dt,-1.13,1.13);
    m.shade=clouds.some(([a,b])=>m.clock>=a&&m.clock<b);
    const available=m.shade?.84:2.4;
    m.power=available*Math.max(0,Math.cos(m.orbit-m.angle));
    baseline+=available*Math.max(0,Math.cos(m.orbit-start))*dt;
    const used=Math.abs(m.angle-old)*turnCost;motorEnergy+=used;
    m.charge=Math.max(0,m.charge+m.power*dt-used);
    m.score=Math.min(m.goal,Math.floor(m.charge));
    if(m.charge>=m.goal){
      m.takeaway='Your tracker stored '+m.goal+' J'+(level?' after '+motorEnergy.toFixed(1)+' J of motor work':'')+'. Left at its sunrise angle, it would have stored '+baseline.toFixed(1)+' J in the same light.';
      m.end(true,'The battery reached its energy target.');
    }else if(m.clock>=daylight)m.end(false,'Sunset with '+m.charge.toFixed(1)+' of '+m.goal+' J. '+(level?'Aim the panel at the sun and move only when needed.':'Tilt right with the sun to raise panel output.'));
  };
  m.read=()=>[m.shade?'Panel · shade':'Panel · sun',m.power.toFixed(1)+' W','Daylight',Math.ceil(daylight-m.clock)+' s'];
  m.draw=p=>{
    p.base(8.9,5,'#adc594','#8b9d80');
    const x=Math.sin(m.orbit)*3.25,y=1.34+Math.cos(m.orbit)*3.25;
    p.ball(x,y,-.8,.85,.85,.85,'#ffc04f');
    for(let i=0;i<8;i++){const a=i*Math.PI/4,dx=Math.sin(a),dy=Math.cos(a);
      p.beam([x+dx*.53,y+dy*.53,-.8],[x+dx*.72,y+dy*.72,-.8],.075,'#ffc65c');}
    p.drum(0,.16,0,2.05,.3,1.6,'#879a90');p.drum(0,.75,0,.3,1.08,.3,'#626f78');
    const a=-m.angle,cy=1.34;
    p.box(0,cy,0,2.73,.14,1.66,m.power>1.9?'#68c4b2':'#416b86',0,0,a);
    p.beam([0,cy,0],[Math.sin(m.angle)*.79,cy+Math.cos(m.angle)*.79,0],.06,'#dfb658');
    if(m.shade)for(let i=-1;i<=1;i++)p.ball(x+i*.36,y-.09+(.14*(1-Math.abs(i))),-.18,.79,.51,.39,'#b6c5c8');
    for(let i=-2;i<=2;i++){const dx=i*.5;p.box(dx*Math.cos(a)-.09*Math.sin(a),cy+dx*Math.sin(a)+.09*Math.cos(a),0,.035,.023,1.62,'#c5dbd9',0,0,a);}
    for(const z of [-.48,0,.48])p.box(-.09*Math.sin(a),cy+.09*Math.cos(a),z,2.67,.026,.026,'#bbd5d9',0,0,a);
    p.box(3,.48,1.1,1.24,.95,.7,'#465961');for(let i=0;i<8;i++)p.box(2.48+i*.145,.5,1.47,.105,.51,.045,(i+1)*m.goal/8<=m.charge?'#91d6a0':'#647980');
    p.tree(-3.4,-1.35,.82);
  };return m;
}
function fireflies(level){
  const keys=['left','up','right','down'],labels=['Left','Upper','Right','Lower'];
  const loc=[[-2.25,0],[0,-1.53],[2.25,0],[0,1.55]];
  const wiring=[[2,1,0,3],[1,2,0,3],[3,2,0,1]][level].slice();
  const budget=[Infinity,3,4][level],m=round(4,'verified');
  let selected=-1,swaps=0,probe=0,timer=0,firstFault=null,failedProbe=null;
  Object.assign(m,{phase:'bench',cursor:0,objective:'Reconnect the sensor leads so every flash reaches its own channel.'+
    (level?' You have '+budget+' swaps.':''),notice:'Flash a sensor to trace its wire. Select two plugs to exchange their connections.'});
  function record(){
    if(!firstFault&&wiring[m.cursor]!==m.cursor)firstFault=[m.cursor,wiring[m.cursor]];
  }
  record();
  m.input=k=>{
    if(m.phase!=='bench')return;
    const id=keys.indexOf(k);
    if(id>=0){
      m.cursor=id;record();
      m.notice=selected<0?'Probe active. '+(wiring[id]===id?'This lead reaches its own channel.':'This lead reaches the wrong channel.'):
        labels[selected]+' plug held. Choose the second plug to exchange.';
      return;
    }
    if(k==='act'){
      if(swaps>=budget){m.notice='All swaps used. Run the sweep to check your patch.';return;}
      if(selected<0){selected=m.cursor;m.notice=labels[selected]+' plug held. Probe another sensor, then press Swap plug again.';return;}
      if(selected===m.cursor){selected=-1;m.notice='Plug released.';return;}
      [wiring[selected],wiring[m.cursor]]=[wiring[m.cursor],wiring[selected]];
      swaps++;selected=-1;m.score=0;record();
      m.notice='Plugs exchanged. '+(level?(budget-swaps)+' swaps left. ':'')+'Run a sweep to verify the wiring.';
      if(swaps===budget&&wiring.some((v,i)=>v!==i)){m.end(false,'The patch budget is spent and some leads are still crossed. Probe both ends before a swap.');}
      return;
    }
    if(k==='test'){
      selected=-1;m.phase='sweep';m.cursor=0;probe=0;timer=0;m.score=0;failedProbe=null;m.notice='Checking all four signal paths…';
    }
  };
  m.step=dt=>{
    if(m.phase!=='sweep')return;
    timer+=dt;if(timer<.48)return;
    timer-=.48;
    if(wiring[probe]===probe)m.score++;else if(failedProbe===null)failedProbe=probe;
    if(++probe<4){m.cursor=probe;return;}
    m.phase='bench';
    if(m.score===4){
      const [id,channel]=firstFault;
      m.takeaway='The '+labels[id].toLowerCase()+' flash originally reached the '+labels[channel].toLowerCase()+' channel. After '+swaps+(swaps===1?' plug swap':' plug swaps')+', all four inputs passed the sweep.';
      m.end(true,'All four sensors now reach their own recorder channels.');
    }else{
      m.cursor=failedProbe;record();
      m.notice=m.score+' of 4 passed. The '+labels[m.cursor].toLowerCase()+' flash reached the '+labels[wiring[m.cursor]].toLowerCase()+' channel.';
    }
  };
  m.read=()=>['Flashed sensor',labels[m.cursor], 'Recorder channel',labels[wiring[m.cursor]]];
  m.draw=p=>{
    p.base(8,6.2,'#668f7a','#5d746d');
    const terminals=[[-.48,0],[0,-.39],[.48,0],[0,.39]];
    p.box(0,.21,0,1.42,.39,1.21,'#394b50');
    loc.forEach(([x,z],i)=>{
      const [tx,tz]=terminals[wiring[i]],bend=[x*.62,.19,z*.62],active=i===m.cursor;
      const wire=active?'#f3cf6b':'#364d4f';
      p.beam([x,.22,z],bend,.07,wire);p.beam(bend,[tx,.46,tz],.07,wire);
    });
    terminals.forEach(([x,z],i)=>p.drum(x,.48,z,.24,.13,.24,i===wiring[m.cursor]?'#a0dcdf':'#829593'));
    loc.forEach(([x,z],i)=>{const lit=i===m.cursor,c=lit?'#ffdc6a':'#8fb590';
      p.drum(x,.16,z,1.27,.29,1.27,'#947b60');p.drum(x,.34,z,1.12,.11,1.12,'#c4a777');
      p.ball(x,.78,z,.53,.62,.53,c);p.ball(x-.24,.9,z-.035,.41,.13,.29,'#d6e6cf');p.ball(x+.24,.9,z-.035,.41,.13,.29,'#d6e6cf');
      if(lit)p.ring(x,.46,z,1.44,1.44,.6,palette.gold,-Math.PI/2);
      if(selected===i)p.ring(x,.24,z,1.73,1.73,.6,'#9ae2e3',-Math.PI/2);
    });
    p.tree(-3,-1.85,1);p.tree(3.1,-1.6,.88);p.tree(-3.35,1.64,.54);
  };return m;
}
function warehouse(level){
  const maps=[
    ['.....','.X.o.','..C..','.R...','.....'],
    ['.....','.o.o.','.C...','..RC.','.X...'],
    ['....o','.X.C.','.C.X.','.o.R.','.....']
  ];
  const cells=maps[level].join(''),pads=[],walls=new Set(),crates=new Set();
  [...cells].forEach((v,i)=>{if(v==='o')pads.push(i);if(v==='X')walls.add(i);if(v==='C')crates.add(i);});
  const m=round(pads.length,'pads');
  const range=[null,14,30][level];
  Object.assign(m,{rover:cells.indexOf('R'),moves:0,pushes:0,history:[]});
  m.objective=range?'Deliver both crates in '+range+' moves or fewer.':'Push the crate onto the gold pad.';
  const open=(id,d)=>{const [dx,dz]=directions[d],x=id%5+dx,z=Math.floor(id/5)+dz;
    return x>=0&&x<5&&z>=0&&z<5&&!walls.has(z*5+x)?z*5+x:-1;};
  m.input=k=>{
    if(k==='act'){const old=m.history.pop();if(!old){m.notice='No moves to undo.';return;}
      m.rover=old.pos;m.pushes=old.pushes;crates.clear();old.boxes.forEach(v=>crates.add(v));m.moves--;m.notice='Move undone.';}
    else{
      const d=dirIndex(k);if(d<0)return;const next=open(m.rover,d);
      if(next<0){m.notice='No path that way.';return;}
      const push=crates.has(next),beyond=push?open(next,d):-1;
      if(push&&(beyond<0||crates.has(beyond))){m.notice='That crate is blocked. Try another side or undo.';return;}
      if(range&&m.moves>=range){m.notice='Drive range spent. Undo a detour to recover moves.';return;}
      m.history.push({pos:m.rover,boxes:[...crates],pushes:m.pushes});
      if(push){crates.delete(next);crates.add(beyond);m.pushes++;}
      m.rover=next;m.moves++;m.notice=push?'Crate pushed.':'';
      if(push&&!pads.includes(beyond)){
        const blockedAcross=open(beyond,1)<0||open(beyond,3)<0;
        const blockedAlong=open(beyond,0)<0||open(beyond,2)<0;
        if(blockedAcross&&blockedAlong)m.notice='That crate is stuck in a corner. Undo the push.';
      }
    }
    m.score=pads.filter(id=>crates.has(id)).length;if(m.score===m.goal){
      m.visualX=(m.rover%5-2)*1.43;m.visualZ=(Math.floor(m.rover/5)-2)*1.43;
      m.takeaway='Your route used '+m.pushes+' moves to push cargo and '+(m.moves-m.pushes)+' just to position the rover behind it.';
      m.end(true,'Every crate is on a delivery pad!');
    }
  };
  m.visualX=(m.rover%5-2)*1.43;m.visualZ=(Math.floor(m.rover/5)-2)*1.43;
  m.step=dt=>{const f=1-Math.exp(-19*dt);m.visualX+=((m.rover%5-2)*1.43-m.visualX)*f;m.visualZ+=((Math.floor(m.rover/5)-2)*1.43-m.visualZ)*f;};
  m.read=()=>['Drive moves',m.moves+(range?' / '+range:''),'Cargo pushes',String(m.pushes)];
  m.draw=p=>{
    p.base(7.6,7.6,'#a3b7ac','#758c87');
    for(let i=0;i<25;i++){const x=(i%5-2)*1.43,z=(Math.floor(i/5)-2)*1.43;
      p.box(x,.065,z,1.37,.13,1.37,(i%2)?'#cad6c4':'#d6dfce');
      if(walls.has(i)){p.box(x,.56,z,1.22,1,1.18,'#799297');p.box(x,1.08,z,1.28,.13,1.25,'#526f7e');}
      if(pads.includes(i)){p.drum(x,.157,z,1.13,.06,1.13,palette.gold);p.ring(x,.197,z,.83,.83,.35,'#916d39',-Math.PI/2);}
      if(crates.has(i))p.crate(x,.2,z,.88,pads.includes(i)?'#86b797':'#d79760');
      if(m.rover===i){const x=m.visualX,z=m.visualZ;p.kart(x,.14,z,'#66acb7');p.beam([x+.26,.68,z+.24],[x+.26,1.02,z+.24],.045,palette.ink);p.ball(x+.26,1.06,z+.24,.14,.14,.14,palette.gold);}
    }
  };return m;
}
function circuit(level){
  const m=round(9,'lamps'),lights=Array(9).fill(true),hits=Array(9).fill(0),limit=[null,5,6][level];
  const linked=id=>[id,...directions.map(([dx,dz])=>[id%3+dx,Math.floor(id/3)+dz])
    .filter(([x,z])=>x>=0&&x<3&&z>=0&&z<3).map(([x,z])=>z*3+x)];
  const flip=id=>linked(id).forEach(i=>lights[i]=!lights[i]);
  [[4,0],[2,7,3],[0,2,4,6,7]][level].forEach(flip);
  Object.assign(m,{cursor:4,moves:0,score:lights.filter(Boolean).length});
  m.objective=limit?'Light all nine lamps in '+limit+' switch presses or fewer.':'Flip the linked lamps until all nine are lit.';
  m.input=k=>{
    const d=dirIndex(k);if(d>=0){m.cursor=clip(m.cursor%3+directions[d][0],0,2)+3*clip(Math.floor(m.cursor/3)+directions[d][1],0,2);return;}
    if(k!=='act')return;
    linked(m.cursor).forEach(i=>hits[i]++);flip(m.cursor);m.moves++;m.score=lights.filter(Boolean).length;m.notice=m.score+' lamps lit.';
    if(m.score===9){
      m.takeaway='Your '+m.moves+' switch presses flipped '+hits.reduce((a,b)=>a+b,0)+' lamp states because each switch controls several outputs.';
      m.end(true,'All nine lamps are shining!');
    }else if(limit&&m.moves>=limit)m.end(false,'Switch budget spent. The gold outlines show every lamp a switch flips.');
  };
  m.read=()=>['Switches used',m.moves+(limit?' / '+limit:''),'Selected switch',linked(m.cursor).length+' outputs'];
  m.draw=p=>{
    p.base(6.8,6.8,'#537c79','#476961');
    for(let i=0;i<9;i++){
      const x=(i%3-1)*1.95,z=(Math.floor(i/3)-1)*1.95;
      if(i%3!==2)p.box(x+.98,.055,z,1.95,.06,.09,'#d8b981');
      if(i<6)p.box(x,.055,z+.98,.09,.06,1.95,'#d8b981');
      p.box(x,.14,z,1.38,.24,1.38,i===m.cursor?'#ffc563':'#839c91');p.drum(x,.38,z,.69,.27,.69,'#53636d');
      p.ball(x,.81,z,.77,.86,.77,lights[i]?'#ffda72':'#879ba0');
      if(lights[i])p.ring(x,.28,z,1.08,1.08,.5,'#f3d793',-Math.PI/2);
      if(linked(m.cursor).includes(i))p.ring(x,.275,z,1.58,1.58,.24,palette.gold,-Math.PI/2);
    }
  };return m;
}
function parcelLine(level){
  const order=[[0,1,0,2,0],[1,2,1,0,1,2],[0,2,1,2,2,0,2,1]][level],limit=[7,6,8][level];
  const m=round(order.length,'parcels'),names=['Block','Ball','Cone'],icons=['■','●','▲'],colors=['#e49467','#6fb8c2','#a1bd6e'];
  Object.assign(m,{lane:1,layout:level===1?1:0,belt:0,index:0,travel:0,running:false,last:1});
  m.objective='Sort '+order.length+' parcels in '+limit+' chute moves or fewer.';
  m.notice='Choose a bin layout, then start the belt.';
  const bin=lane=>(lane-m.layout+3)%3;
  m.input=k=>{
    if(k==='left'||k==='right'){
      const lane=clip(m.lane+(k==='left'?-1:1),0,2);
      if(m.running)m.travel+=Math.abs(lane-m.lane);
      m.lane=lane;
    }
    if(k==='act'){
      if(m.running){m.notice='Bins stay fixed during a batch.';return;}
      m.layout=(m.layout+1)%3;m.notice=names[bin(1)]+' now has the middle bin.';
    }
    if(k==='test'&&!m.running){m.running=true;m.travel=Math.abs(m.lane-1);m.notice='Belt running. Aim at the matching bin.';}
  };
  m.step=dt=>{
    if(!m.running||m.ended)return;
    m.belt=Math.min(1,m.belt+dt*(.79+level*.16));
    if(m.belt<1)return;
    const item=order[m.index];
    if(m.travel>limit){m.end(false,'The chute used '+m.travel+' of '+limit+' allowed moves. Put a frequently visited bin in the middle.');return;}
    if(bin(m.lane)!==item){m.notice=names[item]+' waiting. Aim at its bin.';return;}
    m.last=m.lane;m.belt=0;m.index++;m.point(names[item]+' sorted.');
    if(m.won){
      m.notice='Batch delivered within the travel limit.';
      const adjacent=order.slice(1).filter((item,i)=>item!==order[i]&&(item===bin(1)||order[i]===bin(1))).length;
      m.takeaway='Centering '+names[bin(1)].toLowerCase()+'s put '+adjacent+' of '+(order.length-1)+' successive deliveries one bay apart, and your chute traveled '+m.travel+' bays in total.';
    }
  };
  m.read=()=>m.running?['At the chute',m.won?'Batch complete':names[order[m.index]],'Chute travel',m.travel+' / '+limit+' moves']:
    ['Batch order',order.map(i=>icons[i]).join(' '),'Travel allowance',limit+' moves'];
  const shape=(p,n,x,y,z,s)=>{const fn=['box','ball','cone'][n];p[fn](x,y,z,s,s,s,colors[n]);};
  m.draw=(p,t)=>{
    p.base(8.3,7,'#c1c9b4','#889a8b');
    p.box(0,.54,-1.2,1.47,.55,4.1,'#4b6670');
    for(let i=0;i<10;i++)p.box(0,.84,-3.2+(i*.42+m.belt*.9)%4.1,1.37,.045,.08,'#849ba0');
    const x=(m.lane-1)*2.4;p.beam([0,.68,.85],[x,.4,2.05],.48,'#d6ab6a');
    for(let i=0;i<3;i++){const bx=(i-1)*2.4;
      p.box(bx,.25,2.55,1.72,.38,1.45,i===m.lane?'#ffc75d':'#959d8c');
      p.box(bx,.46,2.55,1.46,.05,1.18,'#677777');shape(p,bin(i),bx,.78,2.83,.57);}
    if(m.index<order.length)shape(p,order[m.index],0,1.19,-1.25+m.belt*2.08,.67);
    if(m.index+1<order.length)shape(p,order[m.index+1],0,1.19,-3.33+m.belt*2.08,.67);
    if(m.index&&m.belt<.42){const f=m.ended?1:m.belt/.42;shape(p,order[m.index-1],(m.last-1)*2.4*f,.9-.35*f,.83+1.42*f,.55);}
  };return m;
}
function balance(level){
  const m=round(3,'loads');
  const tasks=[
    [[[2,1]],[[2,2]],[[3,1]]],
    [[[3,2]],[[4,1]],[[2,2],[1,4]]],
    [[[3,1],[1,3]],[[2,1],[2,3]],[[3,2],[2,3]]]
  ][level];
  Object.assign(m,{slot:1,weight:1,tilt:0});
  m.objective=level===2?'Counterbalance both loads with a single stack.':'Find a counterweight for each of the three loads.';
  const loads=()=>tasks[Math.min(m.score,2)];
  const target=()=>loads().reduce((sum,[force,arm])=>sum+force*arm,0);
  const leftLabel=()=>loads().map(([force,arm])=>force+' × '+arm).join(' + ');
  m.input=k=>{
    if(k==='left'||k==='right')m.slot=clip(m.slot+(k==='left'?-1:1),1,4);
    if(k==='up'||k==='down')m.weight=clip(m.weight+(k==='up'?1:-1),1,3);
    if(k==='act'){
      const torque=m.slot*m.weight;
      if(torque===target()){
        const left=leftLabel();m.tilt=0;m.point('The beam balances.');
        if(m.won)m.takeaway='Your '+m.weight+' N load at '+m.slot+' m matched the left side ('+left+'), giving '+torque+' N·m of torque on each side.';
        else{m.slot=1;m.weight=1;}
      }
      else m.notice=torque<target()?'Left side dips. Add a weight or move it farther out.':'Right side dips. Remove a weight or slide it inward.';
    }
  };
  m.step=dt=>{const a=m.ended?0:clip((target()-m.slot*m.weight)*.043,-.24,.24);m.tilt+=(a-m.tilt)*(1-Math.exp(-6*dt));};
  m.read=()=>['Left · N × m',leftLabel(),'Right · N × m',m.weight+' × '+m.slot];
  m.draw=p=>{
    p.base(9,4.6,'#c6d2b8','#8fa28c');p.cone(0,.75,0,1.65,1.5,1.48,'#68909a');const a=m.tilt;
    const at=(x,h)=>[x*Math.cos(a)-h*Math.sin(a),1.5+x*Math.sin(a)+h*Math.cos(a)];
    p.box(0,1.5,0,8.2,.24,.8,'#b0835e',0,0,a);
    for(let n=-4;n<=4;n++){const [x,y]=at(n*.88,.14);p.box(x,y,0,.052,.025,.77,'#fbe3a6',0,0,a);}
    const stacks=loads().map(([mass,slot])=>[-slot,mass,'#668ca5']);
    for(const [mark,num,color] of [...stacks,[m.slot,m.weight,'#d58b66']])for(let i=0;i<num;i++){const [x,y]=at(mark*.88,.3+i*.35);p.drum(x,y,0,.66,.35,.66,color,0,0,a);}
    p.drum(0,1.49,.46,.32,.12,.32,'#e4c374',Math.PI/2);
    for(const side of [-1,1])p.box(side*3.68,.13,-1.55,.64,.26,.65,'#b3b596');
  };return m;
}
const gameGroups=['Vehicles','Build & balance','Field work','Machines & logic'];
const dpad={up:'Up',left:'Left',down:'Down',right:'Right'};
function challenge(id,title,group,major,blurb,guide,concept,controls,create,view={}){
  return {id,title,group,major,blurb,guide,concept,controls,create,...view};
}
const questGames=[
  challenge('racecar','Boiler Kart',0,'Motorsports Engineering','Find the fastest safe speed for each bend.','Pick a lane before the cones. Hold Brake to reach the posted speed and release to accelerate. Three strikes end the run.','A kart needs grip to change direction. Tighter corners and wet pavement lower the speed the tires can sustain.',{left:'Lane left',right:'Lane right',act:'Brake'},pitLane,{camera:[1.6,8,12],frame:4.7}),
  challenge('flight','Paper Pilot',0,'Aeronautical and Astronautical Engineering','Test folding wings on a battery-assisted glider.','Steer through the hoops with both wingtips inside. Climbing uses battery power. Gold hoops are narrow.','In this model, extending the wings reduces sink. Tucking them increases roll response and reduces the clearance needed.',{...dpad,act:'Change span'},paperFlight,{camera:[.65,5.7,13],aim:1}),
  challenge('ferry','Cargo Trim',0,'Mechanical Engineering','Balance a cargo vessel through loading and unloading.','Load crates in queue order. Tap a loaded bay, then another bay to move or swap. Select Sail to test the waterline.','A crate’s turning moment is its mass times its distance from midship. Opposing bow and stern moments hold the deck level.',{left:'Previous bay',right:'Next bay',act:'Load / move',test:'Sail'},ferry,{camera:[1.3,7.9,13],aim:1,frame:3.6,width:5.1}),
  challenge('lander','Moon Landing',0,'Aeronautical and Astronautical Engineering','Cancel drift and soften touchdown on limited fuel.','Steer over the pad and fire the opposite side jet to brake. Hold thrust to slow your descent below 1 m/s.','Thrusters change velocity. In a vacuum, coasting preserves sideways speed and gravity keeps accelerating the lander downward.',{left:'Steer left',right:'Steer right',act:'Thrust'},moonLander,{camera:[1,4.5,13],aim:1.65}),
  challenge('construction','Steel Frame Challenge',1,'Construction Engineering','Brace the frame so it can take a sideways push.','Tap a bay to cycle its cables. A cable rising right holds a rightward pull. A cable rising left holds a leftward pull. Test your frame.','Temporary bracing keeps an unfinished frame stable. In this model each cable carries one unit of sideways load in tension. Lower floors also carry the loads from above.',{...dpad,act:'Change brace',test:'Load test'},tower,{camera:[1.8,3.7,13],aim:1.65,frame:3.55,width:5.25,levelCount:4}),
  challenge('bridge','Span Works',1,'Civil Engineering','Fit three spans and load-test their girders.','Line up the deck with the far bearing. Turn the girders to change their depth, then send the cart. A boat needs clearance beneath its crossing.','The same rectangular girder bends less on edge. Longer spans and heavier loads bend it more.',{left:'Shorten',right:'Extend',up:'Turn girders',act:'Test crossing'},bridgeSpan,{camera:[2.5,7,13]}),
  challenge('train-yard','Boiler Rail Yard',1,'Mechanical Engineering','Route a freight train through its pickup depots.','Turn rails to join both ends. Tiles with levers switch between two routes. Dispatch to see which depots the train visits.','A railway switch chooses a route. A freight route has to reach its pickups as well as its final station.',{...dpad,act:'Change track',test:'Dispatch'},railYard,{camera:[1,11,11],grid:[4,3,1.75,.18]}),
  challenge('marble','Marble Brake Lab',1,'Mechanical Engineering','Brake a rolling marble inside each gold ring.','Tilt toward the gold ring, then tilt back to slow down. The blue marker estimates where the marble will coast.','Smoother surfaces resist motion less. Earlier braking helps a moving part reach a stop at a controlled speed.',dpad,marble,{camera:[1,10,10]}),
  challenge('garden','Garden Measures',2,'Agricultural Engineering','Meter water for a garden from a rain tank.','Fill a jug to its rim or pour until a jug is full or empty. Later gardens draw from a limited tank.','Each transfer conserves volume. A jug with a known capacity can measure a dose that neither jug holds when full.',{left:'Left jug',right:'Right jug',act:'Fill',test:'Pour across',down:'Empty'},garden),
  challenge('water','Creek Cleanup',2,'Environmental and Ecological Engineering','Angle floating booms to catch litter downstream.','Choose a boom and turn it. Release the bottles to see which basket they reach.','Floating barriers guide surface litter into collection baskets. A basket at capacity lets the next bottle escape.',{left:'Previous boom',right:'Next boom',act:'Turn boom',test:'Release bottles'},creek,{camera:[.3,10.5,11],frame:3.8,width:4.9}),
  challenge('solar','Sun Chaser',2,'Electrical Engineering','Harvest enough energy before the sun goes down.','Tilt the gold pointer toward the sun and watch the watts. Clouds cut output. Later tracker motors draw power when they turn.','A tilted panel intercepts less light as its angle to the sun grows. Stored energy depends on power collected over time and energy spent moving the panel.',{left:'Tilt left',right:'Tilt right'},solarArray,{camera:[.6,4.5,13],aim:1.45}),
  challenge('fireflies','Firefly Signal Lab',2,'Computer Engineering','Trace crossed signals and patch the recorder.','Flash a sensor and check which channel responds. Use Swap plug on each of two leads to exchange them. Run a sweep to check all four.','A known input makes crossed wires visible. Exchanging two connections changes both signal paths.',{left:'Flash left',up:'Flash upper',right:'Flash right',down:'Flash lower',act:'Swap plug',test:'Run sweep'},fireflies,{camera:[0,9,12]}),
  challenge('rover','Warehouse Rover',3,'Computer Engineering','Plan a delivery route that fits the rover’s range.','Push each crate onto a gold pad. Undo a move to recover range or free a cornered crate.','Getting behind a load also uses drive range. A delivery plan must include empty travel between pushes.',{...dpad,act:'Undo'},warehouse,{camera:[.7,12,10]}),
  challenge('circuit','Switch Matrix',3,'Electrical Engineering','Light nine linked outputs on a switch budget.','Flip a switch to toggle every outlined lamp. Light the full board before using up your switches.','Each switch toggles several outputs, like an XOR control signal. Two flips of the same output cancel.',{...dpad,act:'Flip switch'},circuit,{camera:[1.5,10,11],grid:[3,3,1.95,.3]}),
  challenge('factory','Parcel Junction',3,'Industrial Engineering','Lay out the bins to cut the chute’s travel.','Rotate the bins, start the belt, then aim at each matching shape. Every bay the chute crosses costs one move.','A sorting line visits some pairs of bins more often. Placing those bins next to each other cuts travel per batch.',{left:'Chute left',right:'Chute right',act:'Rotate bins',test:'Start belt'},parcelLine,{camera:[1.6,9,12]}),
  challenge('balance','Balance Bench',3,'Mechanical Engineering','Counterbalance a beam carrying several loads.','Slide the right load or change its weight, then test the beam. Each mark is one metre from the last.','Each load contributes force times distance from the pivot. Add the turning effects of loads on the same side.',{left:'Slide in',right:'Slide out',up:'Add weight',down:'Remove weight',act:'Test balance'},balance,{camera:[1,5.5,13]})
];
