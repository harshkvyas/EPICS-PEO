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
const boilerKartCourses=[
  {name:'Campus Loop',lanes:[0,0,-1,0,1,1,0,-1],radii:[20,30,12,30,12,30,12,30],wet:[],hazards:{},
    grass:'#a2bb8b',road:'#414b50',shoulder:'#c9b291',curb:'#d67e52',building:'#c7a577'},
  {name:'Rain Run',lanes:[0,-1,0,1,-1,-1,0,1,0,-1],radii:[20,12,20,12,20,30,12,30,20,12],
    seconds:27,wet:[1,2,4,6,8],hazards:{1:['puddle',0],3:['tires',0],5:['puddle',1],7:['tires',-1],8:['puddle',0]},
    grass:'#76998b',road:'#414d55',shoulder:'#90ac9e',curb:'#d7a054',building:'#829caa'},
  {name:'Foundry Final',lanes:[1,0,-1,1,0,-1,1,-1,0,1,0,-1],radii:[20,12,8,20,12,8,20,12,8,30,12,8],
    seconds:28,wet:[2,5,8,11],hazards:{1:['tires',1],2:['sweeper',0],4:['puddle',0],6:['sweeper',1],7:['tires',0],8:['puddle',0],10:['sweeper',-1]},
    grass:'#b9ad8b',road:'#424749',shoulder:'#a68166',curb:'#c07046',building:'#9e8577'}
];
const kartParts={
  engine:[
    {id:'stock',name:'Stock engine',tip:'Smooth power',speed:12,accel:2.8,boost:0,spool:1,color:'#65696c',turbos:0},
    {id:'turbo',name:'Turbo',tip:'More speed on straights',speed:13.1,accel:3.05,boost:1.15,spool:.85,color:'#bf7547',turbos:1},
    {id:'twin',name:'Twin turbo',tip:'Quicker boost',speed:14.0,accel:3.6,boost:1.42,spool:.65,color:'#658e9a',turbos:2},
    {id:'race-turbo',name:'Race turbo',tip:'Fastest on straights',speed:15.1,accel:4.05,boost:1.75,spool:.50,color:'#ab5947',turbos:2}
  ],
  wing:[
    {id:'low',name:'Low wing',tip:'Least drag',drag:0,downforce:0,width:1,height:.45,angle:.06,foils:1,color:'#47535c'},
    {id:'raised',name:'Raised wing',tip:'More grip, a little slower',drag:.48,downforce:.16,width:1.13,height:.68,angle:.11,foils:1,color:'#bd9560'},
    {id:'wide',name:'Wide wing',tip:'Extra grip, extra drag',drag:.9,downforce:.27,width:1.31,height:.69,angle:.16,foils:1,color:'#749eab'},
    {id:'race-wing',name:'Race wing',tip:'Most grip, most drag',drag:1.4,downforce:.38,width:1.35,height:.78,angle:.21,foils:2,color:'#b17055'}
  ]
};
function drawKartEngine(p,point,yaw,part,boost=0){
  p.box(...point(0,.34,.47),.39,.30,.37,part.color,0,yaw);
  p.box(...point(0,.50,.46),.35,.065,.29,'#3d4750',0,yaw);
  for(const x of [-.105,0,.105])p.box(...point(x,.54,.46),.052,.028,.24,'#a4aaa6',0,yaw);
  for(const x of (part.turbos===2?[-.242,.242]:part.turbos?[.238]:[])){
    const z=part.id==='race-turbo'?.55:.49;
    p.drum(...point(x,.465,z),.20,.15,.20,'#b2c0c0',Math.PI/2,yaw,0,'YXZ');
    p.drum(...point(x,.465,z+.079),.125,.025,.125,boost>.6?'#ffd985':'#425961',Math.PI/2,yaw,0,'YXZ');
    p.beam(point(x,.47,z-.07),point(x*.5,.57,.38),.075,'#a7bbbf');
    p.beam(point(x,.43,z+.075),point(x,.34,.70),.058,'#7c9296');
  }
  if(part.id==='race-turbo')
    p.box(...point(0,.58,.50),.39,.058,.19,'#ddb477',0,yaw);
}
function drawKartWing(p,point,yaw,part){
  for(const side of [-1,1]){
    const x=side*part.width*.30;
    p.box(...point(x,(part.height+.28)/2,.70),.082,part.height-.28,.108,'#424a50',0,yaw);
    p.box(...point(side*part.width*.5,part.height-(part.foils===2?.05:0),.70),.067,part.foils===2?.29:.19,.32,part.color,0,yaw);
  }
  p.box(...point(0,part.height,.70),part.width,.068,.29,part.color,part.angle,yaw,0,'YXZ');
  if(part.foils===2)p.box(...point(0,part.height-.14,.73),part.width,.055,.22,'#ded0ad',part.angle,yaw,0,'YXZ');
}
function pitLane(level){
  const course=boilerKartCourses[level],{lanes,radii}=course;
  // At the grip limit, centripetal acceleration v²/r equals the tire friction limit μg.
  const m=round(lanes.length,'gates');
  const deadline=course.seconds??Infinity;
  const maxLives=3;
  Object.assign(m,{lane:0,x:0,dist:0,passed:0,bumps:0,lives:maxLives,speed:8,elapsed:0,engine:'stock',wing:'low',boost:0,finish:null,splash:0});
  let engine=kartParts.engine[0],wing=kartParts.wing[0];
  m.fitParts=(engineId,wingId)=>{
    if(m.elapsed||m.ended)return;
    engine=kartParts.engine.find(part=>part.id===engineId)??kartParts.engine[0];
    wing=kartParts.wing.find(part=>part.id===wingId)??kartParts.wing[0];
    m.engine=engine.id;m.wing=wing.id;
  };
  const maxSpeed=()=>engine.speed-wing.drag;
  // Downforce grows with speed squared, raising the speed the same turn can hold.
  const gripLimit=bend=>!wing.downforce||!Number.isFinite(bend.limit)?bend.limit:
    bend.limit/Math.sqrt(Math.max(.64,1-wing.downforce*(bend.limit/10)**2));
  const limitTenths=limit=>Math.floor(limit*10);
  const speedTenths=()=>Math.round(m.speed*10);
  const formatSpeed=tenths=>(tenths/10).toFixed(1)+' m/s';
  const postedLimit=limit=>formatSpeed(limitTenths(limit));
  m.speedLabel=()=>formatSpeed(speedTenths());
  m.progressLabel=()=>m.score+' / '+m.goal+' gates · '+m.lives+(m.lives===1?' life':' lives');
  m.objective=['Clear eight gates and cross the finish line.','Beat the rain, ten gates, and the '+deadline+'-second clock.','Clear twelve gates and reach the finish in '+deadline+' seconds.'][level];
  const gateSpacing=16,worldScale=.38,laneWidth=1.43,roadHalf=2.22;
  const runout=5,finishLine=lanes.length*gateSpacing+runout,celebrateFor=1.70;
  const stands=[[8,1],[Math.round(lanes.length*.42)*gateSpacing-3,-1],[finishLine-5,-1],[finishLine+1,1]];
  const hazardAt=7.2,hazardNames={puddle:'Puddle',tires:'Tire stack',sweeper:'Sweeping barrier'};
  const puddleHalfWidth=.60,puddleHalfLength=1.60,splashTime=.26;
  const lane=i=>lanes[i%lanes.length];
  function advance({x,z,heading},length,curve=0){
    if(!curve)return {x:x+Math.sin(heading)*length,z:z-Math.cos(heading)*length,heading};
    const next=heading+length*curve;
    return {x:x+(Math.cos(heading)-Math.cos(next))/curve,z:z+(Math.sin(heading)-Math.sin(next))/curve,heading:next};
  }
  let end={x:0,z:0,heading:0},direction=-1;
  const track=radii.map((radius,index)=>{
    const wet=course.wet.includes(index),curve=radius<30?direction/radius:0,hazard=course.hazards[index];
    const severity=radius<=8?3:radius<=12?2:curve?1:0;
    // A gentle sweep uses less of its sector. A sharp turn starts early and
    // wraps past a right angle, using the same radius as the grip calculation.
    const entry=[4.5,7.3,3.3,2][severity];
    if(curve)direction=-direction;
    const start=end;
    const bend=advance(start,entry);
    end=advance(bend,gateSpacing-entry,curve);
    const friction=wet?(level===2?.43:.58):.82;
    return {start,bend,curve,entry,severity,wet,hazard,limit:curve?Math.sqrt(friction*9.81*radius):Infinity};
  });
  const turn=i=>track[Math.min(i,track.length-1)];
  const hazardLane=([type,lane],time,index)=>type==='sweeper'?Math.sin(time*2.75+index*1.32)*.98:lane;
  m.nextHazard=()=>{
    if(m.passed>=track.length)return null;
    const hazard=turn(m.passed).hazard;
    if(!hazard||m.dist*4>=hazardAt)return null;
    return {type:hazard[0],lane:hazardLane(hazard,m.elapsed,m.passed),meters:hazardAt-m.dist*4};
  };
  m.roadCue=()=>{
    if(m.skid||m.ended)return '';
    if(m.score===m.goal)return 'Finish line ahead';
    if(m.splash>0)return 'Splash! Slowing down';
    const hazard=m.nextHazard();
    if(hazard&&hazard.meters<3.5&&hazard.type!=='puddle')return hazardNames[hazard.type]+' ahead';
    const current=turn(m.passed),next=track[m.passed+1];
    const preview=next?.severity>=2&&m.dist*4>=10&&m.speed<=gripLimit(current);
    const bend=preview?next:current;
    const limit=gripLimit(bend);
    if(bend.curve&&limit<maxSpeed()){
      const name=bend.severity===3?'Sharp':bend.wet?'Wet':bend.severity===2?'Tight':'Wide';
      const direction=bend.curve<0?' left':' right';
      const speeding=speedTenths()>limitTenths(limit);
      const advice=speeding?'Brake to '+postedLimit(limit):brake&&m.speed<limit-.65?'Release Brake':'Good speed';
      return name+direction+(preview?' ahead':'')+' · '+advice;
    }
    if(hazard)return hazardNames[hazard.type]+' ahead';
    if(brake)return 'Clear road · Release Brake';
    return '';
  };
  const progress=()=>m.passed*gateSpacing+4*m.dist;
  function coursePose(distance){
    if(distance<0)return advance(track[0].start,distance);
    const i=Math.floor(distance/gateSpacing);
    if(i>=track.length)return advance(end,distance-track.length*gateSpacing);
    const section=track[i],along=distance-i*gateSpacing;
    return along<=section.entry?advance(section.start,along):advance(section.bend,along-section.entry,section.curve);
  }
  function trackView(at){
    const origin=coursePose(at);
    const heading=(coursePose(at-1).heading+2*coursePose(at+3).heading+coursePose(at+7).heading)/4;
    const c=Math.cos(heading),s=Math.sin(heading);
    return distance=>{
      const pose=coursePose(distance),dx=(pose.x-origin.x)*worldScale,dz=(pose.z-origin.z)*worldScale;
      const angle=pose.heading-heading;
      return {x:dx*c+dz*s,z:2.65+dz*c-dx*s,angle};
    };
  }
  function offset({x,z,angle},side,y){
    return [x+Math.cos(angle)*side,y,z+Math.sin(angle)*side];
  }
  let seenDistance=0;
  m.selectLane=(x,z)=>{
    const road=trackView(seenDistance);
    let closest=Infinity,selected=m.lane;
    for(let s=seenDistance-9;s<=seenDistance+22;s+=.75){
      const pose=road(s),dx=x-pose.x,dz=z-pose.z,length=dx*dx+dz*dz;
      if(length>=closest)continue;
      closest=length;
      selected=clip(Math.round((dx*Math.cos(pose.angle)+dz*Math.sin(pose.angle))/laneWidth),-1,1);
    }
    return selected;
  };
  m.input=k=>{
    if(!m.skid&&(k==='left'||k==='right'))m.lane=clip(m.lane+(k==='left'?-1:1),-1,1);
  };
  const skidDuration=1.12,skidTravel=4.8;
  const smooth=t=>t*t*(3-2*t);
  const skidProgress=()=>clip(m.skid.time/skidDuration,0,1);
  let brake=false,wheelAngle=0,flagTime=.64,tipped=null,impact=null,cornerRisk=0;
  m.settle=dt=>{
    if(m.skid)m.skid.time=Math.min(skidDuration,m.skid.time+dt);
    if(m.finish){
      m.finish.time=Math.min(celebrateFor,m.finish.time+dt);
      wheelAngle=(wheelAngle+m.speed*dt*2.5*(1-m.finish.time/celebrateFor))%(2*Math.PI);
    }
    flagTime=Math.min(.64,flagTime+dt);
  };
  function crash(why,side,cone,gate,obstacle,atGate=false){
    m.bumps++;m.lives--;cornerRisk=0;m.splash=0;
    const at=progress(),edge=(m.passed+1)*gateSpacing;
    const resetAt=atGate?edge-4.1:Math.min(at+skidTravel,edge-.7);
    m.skid={time:0,cone,side,at,resetAt,gate,rollout:atGate?at+3.1:resetAt};
    m.phaseLabel='Skidding!';
    if(cone!==undefined)tipped={gate,cone,side};
    if(obstacle)impact={gate,side};
    m.notice=why+(m.lives===1?' 1 life left.':' '+m.lives+' lives left.');
    if(!m.lives){m.settleFor=skidDuration;m.end(false,m.notice);}
  }
  const skidDistance=part=>{
    const {at,rollout,resetAt}=m.skid;
    if(rollout===resetAt)return at+(resetAt-at)*(1-(1-part)**2);
    if(!m.lives||part<.69)return at+(rollout-at)*(1-(1-Math.min(part/.69,1))**2);
    return rollout+(resetAt-rollout)*smooth((part-.69)/.31);
  };
  m.step=(dt,keys)=>{
    if(m.ended)return;
    m.settle(dt);
    if(m.skid){
      if(m.skid.time<(m.reducedMotion?.22:skidDuration))return;
      m.dist=(m.skid.resetAt-m.passed*gateSpacing)/4;
      m.x=0;m.lane=0;m.speed=Math.min(6,gripLimit(turn(m.passed))-.2);m.skid=null;m.phaseLabel='';
      m.notice='Back on the road.';
      return;
    }
    const braking=keys.has('act');
    m.splash=Math.max(0,m.splash-dt);
    m.boost=engine.boost?clip(m.boost+dt*(braking?-2.9:1/engine.spool),0,1):0;
    const acceleration=engine.accel+engine.boost*m.boost-.28*wing.drag*(m.speed/12)**2;
    m.speed=clip(m.speed+dt*(braking?-6.8:acceleration),4,maxSpeed());
    brake=braking;
    if(!m.reducedMotion)wheelAngle=(wheelAngle+m.speed*dt*2.5)%(2*Math.PI);
    m.elapsed+=dt;
    if(m.elapsed>deadline){m.end(false,'Time ran out. Release the brake on straights to build speed.');return;}
    m.x+=(m.lane*1.8-m.x)*(1-Math.exp(-8*dt));
    const previous=m.dist*4;
    if(m.passed===track.length){
      m.dist=Math.min(runout/4,m.dist+dt*m.speed/4);
      if(m.dist<runout/4)return;
      m.finish={time:0};
      m.settleFor=celebrateFor;
      m.phaseLabel='Finished!';
      m.takeaway=wing.downforce?'Your wing helped the tires grip in turns. It also added drag on straights.':
        engine.boost?'Your turbo helped on straights. The tires still needed you to brake in tight turns.':
        'Wide turns let you go faster. Braking helps the tires hold tight turns.';
      m.end(true,'You crossed the finish line!');
      return;
    }
    const bend=turn(m.passed),limit=gripLimit(bend),gate=m.passed;
    const type=bend.hazard?.[0];
    if(type==='puddle'){
      const across=(m.x-bend.hazard[1]*1.8)*laneWidth/(1.8*puddleHalfWidth);
      const down=(previous+dt*m.speed/2-hazardAt)/puddleHalfLength;
      // The visible ellipse is also the contact patch. Water costs speed,
      // while steering and lives stay under the normal road rules.
      if(across*across+down*down<=1){
        if(!m.splash)m.notice='Splash! The puddle slowed you down.';
        m.splash=splashTime;
        m.speed=Math.max(4,m.speed-dt*(2+.86*m.speed));
      }
    }
    m.dist+=dt*m.speed/4;
    const along=m.dist*4;
    if(type&&type!=='puddle'&&previous<hazardAt&&along>=hazardAt){
      const blocked=hazardLane(bend.hazard,m.elapsed,gate)*1.8;
      if(near(m.x,blocked,.98)){
        const why=type==='tires'?'Hit a tire stack.':'Hit the sweeping barrier.';
        crash(why,Math.sign(m.x-blocked)||-Math.sign(bend.curve)||1,undefined,gate,true);
        return;
      }
    }
    // Keep the braking window long enough to react to the approach signs.
    const grace=bend.wet&&level===1?.52:.29;
    const tooFast=!m.splash&&bend.curve&&along>=Math.max(bend.entry,6.5)&&m.speed>limit+(bend.wet?.42:.20);
    cornerRisk=clip(cornerRisk+dt*(tooFast?1:-2),0,grace);
    m.phaseLabel=m.splash?'Splash!':'';
    if(cornerRisk>=grace&&along<gateSpacing){
      crash(bend.wet?'Slid on the wet bend.':'Ran wide on the bend.',-Math.sign(bend.curve),undefined,gate);
      return;
    }
    if(m.dist<4)return;
    const openLane=lane(m.passed),onLine=near(m.x,openLane*1.8,.72);
    cornerRisk=0;
    // The cones check your lane. The same sustained grip rule handles every bend.
    if(onLine){
      m.dist-=4;m.passed++;
      flagTime=0;
      if(m.passed===track.length){
        m.score++;m.phaseLabel='Finish line ahead';
        m.notice='One straight left. Cross the checkered line!';
      }else m.point('Clean gate at '+m.speed.toFixed(1)+' m/s.');
    }else{
      const cone=[-1,0,1].find(l=>l!==openLane&&near(m.x,l*1.8,.72));
      const side=Math.sign(m.x-openLane*1.8)||1;
      crash('Missed the open lane.',side,cone,gate,false,true);
    }
  };
  m.read=()=>{
    if(m.finish)return ['Race time',m.elapsed.toFixed(1)+' seconds','Finish','Crossed'];
    if(m.passed===track.length)return ['Speed',m.speedLabel(),'Next','Finish line'];
    const bend=turn(m.passed),limit=gripLimit(bend),hazard=m.nextHazard();
    const line=['Left','Middle','Right'][lane(m.passed)+1];
    const pace=limit>=maxSpeed()?'Full speed':postedLimit(limit)+' or less';
    return ['Speed',m.speedLabel()+(level?', '+Math.max(0,Math.ceil(deadline-m.elapsed))+' seconds left':''),line+' gate, '+(bend.wet?'wet':'dry'),pace+(hazard?' · '+hazardNames[hazard.type]+' ahead':'')];
  };
  m.draw=(p,time=0)=>{
    const skid=m.skid,u=skid?skidProgress():0;
    const party=m.finish&&!m.reducedMotion?m.finish.time:0;
    const coast=m.finish&&!m.reducedMotion?4.2*(1-(1-party/celebrateFor)**2):0;
    const at=seenDistance=skid&&!m.reducedMotion?skidDistance(u):progress()+coast,road=trackView(at);
    p.base(27,25,course.grass,'#778674');
    function strip(a,b,left,right,height,color){
      const al=offset(a,left,height),ar=offset(a,right,height),bl=offset(b,left,height),br=offset(b,right,height);
      p.triangle(al,ar,bl,color);p.triangle(ar,br,bl,color);
    }
    // The asphalt, lane markings and curbs share the same curved centerline.
    const first=Math.floor(at)-15,last=Math.floor(at)+30;
    let from=road(first);
    for(let s=first;s<last;s++){
      const to=road(s+1),i=Math.floor(s/gateSpacing),along=s-i*gateSpacing;
      const bend=track[i],turning=bend&&along>=bend.entry;
      const wet=turning&&bend.wet;
      const severity=turning?bend.severity:0;
      strip(from,to,-roadHalf-.38,roadHalf+.38,.019,course.shoulder);
      strip(from,to,-roadHalf,roadHalf,.035,wet?'#496b7a':course.road);
      const paint=severity===3?'#b94f3c':severity===2?'#d5aa51':course.curb;
      const curb=Math.floor(s/(severity===3?1:2))%2?'#f2e6cc':paint;
      const curbWidth=severity>=2?.25:.13;
      strip(from,to,-roadHalf-curbWidth,-roadHalf+.045,.061,curb);
      strip(from,to,roadHalf-.045,roadHalf+curbWidth,.061,curb);
      if(((s%4)+4)%4<2){
        for(const side of [-1,1]){
          const line=side*laneWidth/2;
          strip(from,to,line-.024,line+.024,.052,'#eee5c9');
        }
      }
      if(s%9===0){
        const side=Math.floor(s/9)%2?-1:1;
        const [x,,z]=offset(from,side*4.5,0);
        const byStand=stands.some(([position,standSide])=>side===standSide&&Math.abs(s-position)<8);
        if(!byStand&&bend?.severity!==3&&Math.abs(x)<7.2&&Math.abs(z)<7.2){
          if(level===2){
            p.box(x,.67,z,1.47,1.30,1.22,course.building,0,-from.angle);
            p.box(x,1.35,z,1.6,.15,1.34,'#576364',0,-from.angle);
            p.box(...offset(from,side*3.86,.51),.11,.6,.64,'#6d5340',0,-from.angle);
            for(const y of [.78,.92,1.06]){
              p.box(...offset(from,side*3.75,y),.055,.057,.78,'#657071',0,-from.angle);
            }
            if(s%18===0){
              p.drum(x+.49,1.68,z,.27,1.12,.27,'#734d3b');
              p.drum(x+.49,2.17,z,.31,.12,.31,'#805844');
            }
          }else{
            p.tree(x,z,level===0?.89:.69);
            if(level===1)p.ball(x-.46,.125,z+.55,.72,.26,.43,'#52675c');
          }
        }
      }
      if(s%6===1&&level){
        for(const side of [-1,1]){
          const [x,,z]=offset(from,side*2.83,0);
          p.box(x,.24,z,.09,.46,.09,'#5c6661');
          p.box(x,.44,z,.17,.13,.10,level===2?palette.gold:'#a6dde8');
        }
      }
      from=to;
    }
    for(let i=Math.max(0,Math.floor(first/gateSpacing)-1);i<Math.min(track.length,Math.ceil(last/gateSpacing));i++){
      const gateAt=(i+1)*gateSpacing,bend=track[i],gate=road(gateAt);
      const turnAt=i*gateSpacing+bend.entry;
      if(bend.severity>=2){
        const sharp=bend.severity===3,inside=Math.sign(bend.curve),outside=-inside;
        const paint=sharp?'#a84232':'#e2b656',arrow=sharp?'#fff2d1':'#3c3224';
        for(const setback of [-2.8,1.7,5.5,...(sharp?[9.3]:[])]){
          const distance=turnAt+setback;
          if(distance<first||distance>last)continue;
          const pose=road(distance),edge=outside*3.16,y=sharp?1.22:1.07;
          p.box(...offset(pose,edge,y/2),.10,y,.10,'#505b5c',0,-pose.angle);
          p.box(...offset(pose,edge,y),sharp?1.17:1.0,.60,.12,paint,0,-pose.angle);
          const arrowPoint=(dx,dy)=>{
            const point=offset(pose,edge+inside*dx,y+dy);
            point[0]-=.075*Math.sin(pose.angle);point[2]+=.075*Math.cos(pose.angle);
            return point;
          };
          for(const x of (sharp?[-.30,0,.30]:[-.19,.17])){
            const tip=arrowPoint(x+.115,0);
            p.beam(arrowPoint(x-.105,.15),tip,.074,arrow);
            p.beam(tip,arrowPoint(x-.105,-.15),.074,arrow);
          }
        }
        for(let n=0;n<(sharp?4:3);n++){
          const distance=turnAt-1.05-n*.81;
          if(distance<first||distance>last)continue;
          const pose=road(distance);
          for(const side of [-1,1])p.box(...offset(pose,side*1.92,.08),.53,.022,.154,paint,0,-pose.angle);
        }
      }
      const obstacleAt=i*gateSpacing+hazardAt;
      if(bend.hazard&&obstacleAt>first&&obstacleAt<last){
        const [type]=bend.hazard,pose=road(obstacleAt),yaw=-pose.angle;
        const hit=impact?.gate===i;
        const bump=hit?impact.side*.46*(skid?.gate===i?smooth(clip(u/.45,0,1)):1):0;
        const center=hazardLane(bend.hazard,m.elapsed,i)*laneWidth+bump;
        if(type==='puddle'){
          p.drum(...offset(pose,center,.052),puddleHalfWidth*2,.026,puddleHalfLength*2*worldScale,'#83c4ce',0,yaw);
          p.drum(...offset(pose,center,.064),1.02,.016,1.02,'#477d9e',0,yaw);
          p.box(...offset(pose,center-.22,.075),.33,.009,.062,'#c1dae4',0,yaw,-.02);
        }else if(type==='tires'){
          for(let h=0;h<3;h++){
            p.drum(...offset(pose,center,.145+h*.205),.71,.19,.69,'#292b2b',0,yaw,-bump*h*.35);
          }
          p.drum(...offset(pose,center,.57),.28,.022,.28,'#806a53');
          p.box(...offset(pose,center,.31),.77,.095,.16,'#e2aa57',0,yaw,-bump);
        }else{
          p.beam(offset(pose,-1.45,.069),offset(pose,1.45,.069),.06,'#a29270');
          p.box(...offset(pose,center,.29),.92,.34,.34,'#b05437',0,yaw,-bump);
          p.box(...offset(pose,center,.49),.86,.09,.39,'#f1bd5d',0,yaw,-bump);
          for(const side of [-1,1])p.ball(...offset(pose,center+side*.29,.61),.17,.15,.15,'#f5dd9a');
        }
      }
      if(gateAt<first||gateAt>last)continue;
      for(let l=-1;l<=1;l++){
        const side=l*laneWidth,yaw=-gate.angle;
        if(l===lane(i)){
          const pos=offset(gate,side,.067);
          p.box(...pos,1.2,.03,.20,'#84d9bb',0,yaw);continue;
        }
        const hit=tipped?.gate===i&&tipped.cone===l;
        const u=hit?(m.reducedMotion||skid?.gate!==i?1:clip(skid.time/.48,0,1)):0;
        const tilt=hit?-tipped.side*1.42*Math.min(1,u*2):0;
        const shifted=side+(hit?tipped.side*.38*u:0),base=.113+.18*Math.abs(Math.sin(tilt));
        p.box(...offset(gate,shifted,base),.48,.11,.48,'#fff1ce',0,yaw,tilt);
        const part=(height,w,h,color)=>{
          p.cone(...offset(gate,shifted-height*Math.sin(tilt),base+height*Math.cos(tilt)),w,h,w,color,0,yaw,tilt);
        };
        part(.30,.46,.57,'#ed8050');part(.38,.22,.22,'#fff2d4');
      }
    }
    const kart=road(at),initialLane=m.x*laneWidth/1.8;
    let kartSide=initialLane,spin=0,lift=0;
    if(skid){
      const leave=smooth(clip(u/.61,0,1)),reset=m.lives?smooth(clip((u-.70)/.30,0,1)):0;
      const outside=skid.side*(roadHalf+1.01);
      if(!m.reducedMotion){
        kartSide=(initialLane+(outside-initialLane)*leave)*(1-reset);
        spin=skid.side*Math.PI*2*leave;
        lift=.72*Math.sin(Math.PI*reset);
      }
      for(const trackSide of [-.38,.38]){
        let from=offset(road(skid.at),initialLane+trackSide,.066);
        for(let n=1;n<=8;n++){
          const part=Math.min(u,.61)*n/8,t=smooth(part/.61);
          const to=offset(road(skidDistance(part)),initialLane+(outside-initialLane)*t+trackSide,.066);
          p.beam(from,to,.072,'#292e31');from=to;
        }
      }
      if(!m.reducedMotion&&u>0&&u<.72){
        for(let n=0;n<4;n++){
          const age=u-n*.07;
          if(age<=0||age>=.56)continue;
          const cloud=road(skidDistance(age));
          const side=initialLane+(outside-initialLane)*smooth(clip(age/.61,0,1));
          const size=.4*Math.sin(Math.PI*age/.56);
          p.ball(...offset(cloud,side,.30+age*.57),size,size*.66,size,'#b5c6c5');
        }
      }
    }
    const steer=m.reducedMotion||skid?0:(m.lane*1.8-m.x)*.16;
    const yaw=-kart.angle-steer-spin;
    const [x,y,z]=offset(kart,kartSide,.055+lift);
    p.kart(x,y,z,engine.turbos?'#d3a346':'#d66845',yaw,false);
    const back=Math.cos(yaw),sideways=Math.sin(yaw);
    const kartPoint=(dx,dy,dz)=>[x+dx*back+dz*sideways,y+dy,z-dx*sideways+dz*back];
    if(m.splash>0&&!m.reducedMotion)for(const side of [-1,1])for(let n=0;n<4;n++){
      const f=(m.elapsed*3.2+n*.25)%1,amount=m.splash/splashTime;
      const s=.11*amount*(1-f)+.03;
      p.ball(...kartPoint(side*(.52+.64*f),.13+amount*.96*f*(1-f),.25+.62*f),s,s,s,'#b6e4e9');
    }
    p.box(...kartPoint(0,.415,-.39),.49,.062,.34,'#f2deae',0,yaw);
    p.box(...kartPoint(0,.449,-.4),.14,.013,.21,'#303637',0,yaw);
    drawKartEngine(p,kartPoint,yaw,engine,m.boost);
    drawKartWing(p,kartPoint,yaw,wing);
    for(const side of [-1,1]){
      p.box(...kartPoint(side*.31,.32,.62),.23,.12,.06,brake?'#ff4b32':'#802f26',0,yaw);
      for(const axle of [-.38,.4]){
        p.box(...kartPoint(side*.585,.21,axle),.044,.29,.05,'#b6c0bd',wheelAngle,yaw,0,'YXZ');
      }
    }
    // The marshal waits by the gate and flags a clean pass.
    const marshalAt=Math.max(1,Math.min(track.length,m.passed+(flagTime>=.64?1:0)))*gateSpacing-1.8;
    const [cx,,cz]=offset(road(marshalAt),4.15,0);
    const wave=m.reducedMotion?0:Math.sin(Math.PI*flagTime/.64);
    const pole=.12+.96*wave,cy=.38;
    p.box(cx+.25,.31,cz,.32,.58,.34,'#cc8654');p.ball(cx+.25,.77,cz,.34,.36,.34,'#eed5a1');
    p.beam([cx+.20,.52,cz],[cx,cy,cz],.095,'#cc8654');
    p.beam([cx,cy,cz],[cx-.99*Math.sin(pole),cy+.99*Math.cos(pole),cz],.064,'#505758');
    p.box(cx-.79*Math.sin(pole)-.23*Math.cos(pole),cy+.79*Math.cos(pole)-.23*Math.sin(pole),cz,.5,.32,.06,'#398b72',0,0,pole);
    const local=(pose,side,y,along)=>{
      const point=offset(pose,side,y);
      point[0]+=Math.sin(pose.angle)*along;point[2]-=Math.cos(pose.angle)*along;
      return point;
    };
    const gold='#cfb991',black='#252827',white='#f8efda';
    for(const [position,side] of stands){
      if(position<first||position>last)continue;
      const stand=road(position),yaw=-stand.angle,finishStand=position>finishLine-10;
      const rows=finishStand?2:1,length=finishStand?3.45:2.60;
      p.box(...offset(stand,side*3.72,.13),2.02,.26,length,level===2?'#6f746e':'#737f7c',0,yaw);
      if(rows===2)p.box(...offset(stand,side*4.26,.34),.92,.39,length,level===1?'#6d8591':'#a28f71',0,yaw);
      p.box(...offset(stand,side*2.74,.36),.12,.16,length,gold,0,yaw);
      for(const along of [-length*.43,0,length*.43])
        p.box(...local(stand,side*2.74,.205,along),.11,.41,.13,black,0,yaw);
      for(let row=0;row<rows;row++)for(let n=0;n<(finishStand?5:4);n++){
        const along=(n-(finishStand?2:1.5))*.61+row*.17,x=side*(3.24+row*.99);
        const motion=m.reducedMotion?0:(m.finish?party*9:time*6)+n*1.12+row*.9;
        const lift=m.reducedMotion?0:Math.max(0,Math.sin(motion))*(m.finish?.18:.05);
        const y=(row?.54:.26)+lift;
        const shirt=[gold,'#424948',white,level===1?'#7297a9':'#a45f49'][(n+row*2+level)%4];
        const skin=['#d6a67e','#edc395','#a97050'][(n+row+level)%3];
        p.box(...local(stand,x,y+.11,along),.17,.22,.21,'#515b5b',0,yaw);
        p.box(...local(stand,x,y+.35,along),.27,.29,.30,shirt,0,yaw);
        p.ball(...local(stand,x,y+.61,along),.27,.27,.27,skin);
        p.box(...local(stand,x,y+.718,along),.24,.07,.26,n%2?black:gold,0,yaw);
        for(const arm of [-1,1]){
          const wave=m.reducedMotion?.10:.19*Math.sin(motion+arm*1.1);
          const hand=local(stand,x-side*.13,y+.65+wave,along+arm*.24);
          p.beam(local(stand,x,y+.43,along+arm*.13),hand,.068,shirt);
          p.ball(...hand,.092,.092,.092,skin);
        }
        if(finishStand&&row===1&&n%3===0){
          const hand=local(stand,x-side*.13,y+.67,along+.24);
          const top=local(stand,x-side*.19,y+1.06,along+.24);
          p.beam(hand,top,.037,black);
          p.box(...local(stand,x-side*.20,y+1.00,along+.40),.07,.23,.31,n===0?gold:white,0,yaw);
        }
      }
    }
    for(const distance of [0,finishLine]){
      if(distance<first||distance>last)continue;
      const arch=road(distance),yaw=-arch.angle,isFinish=distance===finishLine;
      for(const side of [-1,1]){
        p.box(...offset(arch,side*2.80,.11),.53,.22,.60,black,0,yaw);
        p.box(...offset(arch,side*2.80,.96),.23,1.92,.29,isFinish?gold:'#676c65',0,yaw);
      }
      if(!isFinish){
        p.box(...offset(arch,0,1.79),5.78,.30,.30,black,0,yaw);
        for(const side of [-1,0,1])p.ball(...local(arch,side*.37,1.78,-.18),.21,.16,.10,gold);
        p.box(...offset(arch,0,.081),4.25,.022,.14,white,0,yaw);
        continue;
      }
      p.box(...offset(arch,0,2.04),5.95,.66,.29,black,0,yaw);
      for(const y of [1.73,2.35])p.box(...local(arch,0,y,-.156),5.90,.052,.029,gold,0,yaw);
      for(const side of [-1,1])for(let row=0;row<2;row++)for(let col=0;col<3;col++)
        p.box(...local(arch,side*(2.24+col*.154),1.95+row*.153,-.164),
          .153,.152,.026,(row+col)%2?black:white,0,yaw);
      const letters=[
        [[0,0,0,4],[0,4,2,4],[0,2,1.7,2]],
        [[0,0,2,0],[1,0,1,4],[0,4,2,4]],
        [[0,0,0,4],[0,4,2,0],[2,0,2,4]],
        [[0,0,2,0],[1,0,1,4],[0,4,2,4]],
        [[2,4,0,4],[0,4,0,2],[0,2,2,2],[2,2,2,0],[2,0,0,0]],
        [[0,0,0,4],[0,2,2,2],[2,0,2,4]]
      ];
      for(const [i,strokes] of letters.entries())for(const [a,h,b,k] of strokes){
        const x=(i-2.5)*.53-.15;
        p.beam(local(arch,x+a*.15,1.87+h*.088,-.169),local(arch,x+b*.15,1.87+k*.088,-.169),.060,white);
      }
      const stripeTile=roadHalf*2/12;
      for(let row=0;row<3;row++)for(let col=0;col<12;col++){
        const side=-roadHalf+(col+.5)*stripeTile,center=distance+(row-1)*.91;
        p.box(...offset(road(center),side,.078),stripeTile,.016,.91*worldScale,(row+col)%2?black:white,0,yaw);
      }
      for(const side of [-1,1])
        p.drum(...local(arch,side*2.98,.18,.73),.23,.36,.23,gold,0,0,side*.25);
    }
    if(m.finish&&!m.reducedMotion){
      const confetti=[gold,white,'#eaad42','#e7784f','#79bac8'];
      const pose=road(finishLine+2.9);
      for(let i=0;i<58;i++){
        const age=party-(i%5)*.043;
        if(age<=0)continue;
        const side=i%2?1:-1,spread=Math.sin(i*4.76),drift=Math.cos(i*2.61);
        const y=.35+(3.9+(i%7)*.39)*age-3.15*age*age;
        if(y<.12)continue;
        const x=side*2.98+(-side*(1.9+(i%8)*.37)+spread*.65)*age;
        const along=.45+drift*age*2.6,spin=i*.63+age*(4+(i%4)*1.1);
        p.box(...local(pose,x,y,along),.16,.027,.106,confetti[i%confetti.length],spin,-pose.angle+spin*.5,spin*.77);
      }
    }
  };
  return m;
}
const flightSliders={
  speed:{label:'Throw speed',min:5,max:16,format:value=>value+' m/s'},
  drag:{label:'Air drag',min:1,max:5,format:value=>['Very low','Low','Medium','High','Very high'][value-1]}
};
function paperFlight(level){
  const target=[6,9,12][level],m=round(1,'goal');
  const runway=[
    {ground:'#accca4',edge:'#77957e',wind:0},
    {ground:'#c9b184',edge:'#a08059',wind:1.45},
    {ground:'#91b7bf',edge:'#637e92',wind:1.05}
  ][level];
  const windAt=distance=>level===2&&distance>=5&&distance<10?3.05:runway.wind;
  const presets=[[.54,.08,.69,.92],[.78,.08,.88,.92]];
  const panel=[[1.18,0],[-.50,1.14],[-1.06,1.00],[-.70,0]];
  const bend=1.12,foldLimit=5,epsilon=1e-8;
  const lerp=(a,b,t)=>a+(b-a)*t;
  // Flattened sheet coordinates map onto each swept wing of the base glider.
  function onWing(u,v){
    const across=(u-.5)*2;
    return [lerp(lerp(1.18,-.70,v),lerp(-.50,-1.06,v),across),across*lerp(1.14,1.00,v)];
  }
  function hinge([u0,v0,u1,v1]){
    const [x0,z0]=onWing(u0,v0),[x1,z1]=onWing(u1,v1);
    const length=Math.hypot(x1-x0,z1-z0)||1,dx=(x1-x0)/length,dz=(z1-z0)/length;
    const distance=([x,z])=>(x-x0)*dz-(z-z0)*dx;
    return {distance,dx,dz,start:[x0,z0],end:[x1,z1]};
  }
  function splitPanel(polygon,crease){
    const inner=[],outer=[];
    for(let i=0;i<polygon.length;i++){
      const a=polygon[i],b=polygon[(i+1)%polygon.length],da=crease.distance(a),db=crease.distance(b);
      if(da<=epsilon)inner.push(a);
      if(da>=-epsilon)outer.push(a);
      if((da>epsilon&&db< -epsilon)||(da< -epsilon&&db>epsilon)){
        const f=da/(da-db),point=[lerp(a[0],b[0],f),lerp(a[1],b[1],f)];
        inner.push(point);outer.push(point);
      }
    }
    return [inner,outer].filter(side=>side.length>=3);
  }
  function foldAround(previous,crease,angle){
    const origin=previous(crease.start),end=previous(crease.end);
    const dx=end[0]-origin[0],dy=end[1]-origin[1],dz=end[2]-origin[2];
    const length=Math.hypot(dx,dy,dz);
    if(length<epsilon)return previous;
    const [ax,ay,az]=[dx/length,dy/length,dz/length];
    return point=>{
      const d=crease.distance(point),before=previous(point);
      if(d<=epsilon)return before;
      // Follow the already-bent hinge locally, so crossed creases share an edge.
      const pivot=previous([point[0]-d*crease.dz,point[1]+d*crease.dx]);
      const [x,y,z]=before.map((value,i)=>value-pivot[i]);
      const turn=angle*clip(point[1]/.13,0,1),c=Math.cos(turn),s=Math.sin(turn);
      const parallel=(ax*x+ay*y+az*z)*(1-c);
      return [
        pivot[0]+x*c+(ay*z-az*y)*s+ax*parallel,
        pivot[1]+y*c+(az*x-ax*z)*s+ay*parallel,
        pivot[2]+z*c+(ax*y-ay*x)*s+az*parallel
      ];
    };
  }
  function buildWing(folds){
    let cells=[panel],place=([x,z])=>[x,0,z];
    const hinges=folds.map(({line,angle})=>{
      const crease=hinge(line);
      cells=cells.flatMap(polygon=>splitPanel(polygon,crease));
      place=foldAround(place,crease,angle);
      return crease;
    });
    const points=new Map(),edges=[];
    const raised=point=>{
      const key=point.join(',');
      if(!points.has(key))points.set(key,place(point));
      return points.get(key);
    };
    let projected=0;
    const faces=cells.map(polygon=>{
      const vertices=polygon.map(raised);
      const folded=hinges.some(crease=>polygon.some(point=>crease.distance(point)>epsilon));
      for(let i=0;i<polygon.length;i++){
        const next=(i+1)%polygon.length;
        if(hinges.some(crease=>Math.abs(crease.distance(polygon[i]))<epsilon&&
          Math.abs(crease.distance(polygon[next]))<epsilon&&polygon.every(point=>crease.distance(point)<=epsilon))){
          edges.push([vertices[i],vertices[next]]);
        }
      }
      const [x,,z]=vertices[0];
      for(let i=1;i<vertices.length-1;i++){
        const [bx,,bz]=vertices[i],[cx,,cz]=vertices[i+1];
        projected+=Math.abs((bx-x)*(cz-z)-(bz-z)*(cx-x))/2;
      }
      return {vertices,folded};
    });
    return {faces,edges,projected};
  }
  const angles=lines=>lines.map((line,index)=>({line,angle:index===0?bend:.8}));
  const presetWings=presets.map(line=>buildWing(angles([line])));
  const [dartArea,wideArea]=presetWings.map(wing=>wing.projected);
  let preset=0,custom=[],shown=angles([presets[0]]),visualWing=presetWings[0],designWing=visualWing,airDrag=.025;
  let speed=8,dragLevel=3,angle=25,x=0,y=1,vx=0,vy=0,flying=false,best=0,pitch=angle*Math.PI/180,retrieval=null;
  const returnTime=.48;
  m.objective='Fly your paper plane past the '+target+' m flag.';
  m.notice='Draw your folds, then throw.';
  m.canFold=()=>!flying&&!m.ended;
  m.foldLimit=foldLimit;
  m.foldCount=()=>custom.length;
  m.foldName=()=>custom.length?custom.length+(custom.length===1?' fold':' folds'):['Dart','Wide wings'][preset];
  const lines=()=>custom.length?custom:[presets[preset]];
  m.foldLines=()=>lines().flatMap(([x1,y1,x2,y2])=>[[x1,y1,x2,y2],[1-x1,y1,1-x2,y2]]);
  function resetThrow(){
    if(x>0&&!m.reducedMotion)retrieval={x,y,pitch,time:0};
    x=0;y=1;
  }
  m.throwSettings=()=>({speed,drag:dragLevel});
  m.setThrowSetting=(key,value)=>{
    if(!m.canFold()||!Number.isFinite(value))return false;
    const {min,max}=flightSliders[key];
    value=clip(Math.round(value),min,max);
    if(key==='speed'){
      if(value===speed)return false;
      speed=value;
    }else{
      if(value===dragLevel)return false;
      dragLevel=value;
    }
    resetThrow();
    return true;
  };
  function applyDesign(){
    const target=angles(lines());
    designWing=custom.length?buildWing(target):presetWings[preset];
    airDrag=clip(.025+.027*(designWing.projected-dartArea)/(wideArea-dartArea),.017,.067);
    if(m.reducedMotion){shown=target;visualWing=designWing;}
    else{
      // Keep the outgoing crease just long enough for the paper to unfold.
      const incoming=target.map(fold=>({line:fold.line,angle:shown.find(old=>old.line===fold.line)?.angle??0}));
      const outgoing=shown.filter(fold=>!target.some(next=>next.line===fold.line)&&fold.angle>epsilon);
      shown=[...incoming,...outgoing.slice(-2)];
    }
    resetThrow();
    m.notice=m.foldName()+' · '+angle+'° · '+speed+' m/s';
  }
  m.drawFold=(x1,y1,x2,y2)=>{
    if(!m.canFold()||![x1,y1,x2,y2].every(Number.isFinite))return false;
    x1=clip(x1,0,1);x2=clip(x2,0,1);y1=clip(y1,0,1);y2=clip(y2,0,1);
    if((x1-.5)*(x2-.5)<0){
      const crossing=lerp(y1,y2,(.5-x1)/(x2-x1));
      const leftLength=Math.abs(x1-.5),rightLength=Math.abs(x2-.5);
      if(leftLength>rightLength+1e-8||(Math.abs(leftLength-rightLength)<=1e-8&&x1>.5)){x2=.5;y2=crossing;}
      else{x1=.5;y1=crossing;}
    }
    if(Math.hypot(x2-x1,y2-y1)<.12)return false;
    x1=.5+Math.abs(x1-.5);x2=.5+Math.abs(x2-.5);
    if(y2<y1||(y2===y1&&x2<x1)){[x1,x2]=[x2,x1];[y1,y2]=[y2,y1];}
    // Leave a narrow spine and wingtip so an edge gesture still makes a usable fold.
    const line=[clip(x1,.515,.975),clip(y1,.012,.988),clip(x2,.515,.975),clip(y2,.012,.988)];
    if(custom.some(fold=>fold.every((value,i)=>Math.abs(value-line[i])<.007)))return true;
    if(custom.length>=foldLimit)return false;
    custom.push(line);applyDesign();return true;
  };
  m.undoFold=()=>{
    if(!m.canFold()||!custom.length)return false;
    custom.pop();applyDesign();return true;
  };
  m.input=k=>{
    if(!m.canFold())return;
    if(k==='act'){preset=custom.length?0:1-preset;custom=[];applyDesign();return;}
    if(k==='left'||k==='right')angle=clip(angle+(k==='right'?5:-5),10,75);
    if(k==='up'||k==='down'){m.setThrowSetting('speed',speed+(k==='up'?1:-1));return;}
    resetThrow();
    m.notice=m.foldName()+' · '+angle+'° · '+speed+' m/s';
    if(k==='test'){
      const radians=angle*Math.PI/180;
      vx=speed*Math.cos(radians);vy=speed*Math.sin(radians);flying=true;
      m.notice='Watch where it lands.';
    }
  };
  function settlePlane(dt){
    const f=m.reducedMotion?1:1-Math.exp(-14*dt);
    const target=angles(lines());
    let changed=false,settled=true;
    for(const fold of shown){
      const goal=target.find(next=>next.line===fold.line)?.angle??0;
      if(fold.angle!==goal){
        fold.angle=lerp(fold.angle,goal,f);
        if(Math.abs(fold.angle-goal)<.012)fold.angle=goal;
        changed=true;
      }
      if(fold.angle!==goal)settled=false;
    }
    if(changed){
      if(settled){shown=target;visualWing=designWing;}
      else visualWing=buildWing(shown.filter(fold=>fold.angle>epsilon));
    }
    const targetPitch=flying?Math.atan2(vy,vx):x===0?angle*Math.PI/180:0;
    pitch+=(targetPitch-pitch)*f;
  }
  m.settle=settlePlane;
  m.step=dt=>{
    if(retrieval){
      retrieval.time=m.reducedMotion?returnTime:Math.min(returnTime,retrieval.time+dt);
      if(retrieval.time<returnTime){settlePlane(dt);return;}
      retrieval=null;
    }
    settlePlane(dt);
    if(!flying)return;
    const relativeX=vx+windAt(x);
    const drag=airDrag*(.25+dragLevel*.25)*Math.hypot(relativeX,vy);
    const nextY=y+vy*dt;
    if(nextY<=0){
      x+=vx*dt*y/(y-nextY);y=0;flying=false;best=Math.max(best,x);
      const distance=x.toFixed(1)+' m';
      if(x>=target){
        m.settleFor=.38;
        m.takeaway='Your plane flew '+distance+' at '+angle+'° and '+speed+' m/s. Folding more wing area upward reduces drag in this model.';
        m.point('Past the flag!');
      }else m.notice=distance+'! Try a faster throw or less drag.';
    }else{x+=vx*dt;y=nextY;vx-=drag*relativeX*dt;vy-=(9.81+drag*vy)*dt;}
  };
  m.read=()=>[m.foldName(),angle+'° at '+speed+' m/s','Best throw',best?Number(best.toFixed(1))+' meters':'No throws yet'];
  m.draw=(p,time)=>{
    const t=retrieval&&!m.reducedMotion?retrieval.time/returnTime:1,back=t*t*(3-2*t);
    const shownX=retrieval?retrieval.x*(1-back)+x*back:x;
    const shownY=retrieval?retrieval.y*(1-back)+y*back+.72*Math.sin(t*Math.PI):y;
    const shownPitch=m.reducedMotion?(flying?Math.atan2(vy,vx):x===0?angle*Math.PI/180:0)
      :retrieval?retrieval.pitch*(1-back)+pitch*back:pitch;
    const scale=.40,origin=-3.4,planeX=origin+shownX*scale,follow=Math.max(0,planeX-3.4);
    p.base(10,4,runway.ground,runway.edge);
    p.box(0,.024,.36,9.8,.03,1.28,level===2?'#8fa3ab':'#d5c8a8');
    if(level===0){
      p.tree(-4.12,-1.39,.61);p.tree(4.18,-1.31,.77);
    }else{
      // Each sock sits where the simulated headwind changes.
      for(const meter of (level===1?[3,14,22]:[3,5,8,10,17,24])){
        const at=origin+meter*scale-follow;
        if(Math.abs(at)>4.65)continue;
        const gust=windAt(meter)>2,z=-1.46,h=.84;
        const swing=m.reducedMotion?0:.09*Math.sin(time*4+meter);
        p.box(at,h/2,z,.058,h,.058,'#4b575b');
        for(let i=0;i<4;i++)p.drum(at-.1-i*.139,h+swing*i/3,z,.24-i*.043,.15,.24-i*.043,
          i%2?'#f7e9cd':gust?'#af4d31':'#d78a45',0,0,Math.PI/2);
      }
      if(level===2){
        const a=Math.max(-4.9,origin+5*scale-follow),b=Math.min(4.9,origin+10*scale-follow);
        if(b>a){
          p.box((a+b)/2,.027,-.74,b-a,.029,.6,'#4f8ca5');
          for(let i=0;i<5;i++){
            const f=(i/5+(m.reducedMotion?0:time*.24))%1,at=b-(b-a)*f;
            p.beam([at,.31+i*.14,-.53],[Math.max(a,at-.38),.31+i*.14,-.53],.04,'#c9e3e9');
          }
        }
      }
    }
    for(let meter=0;meter<=32;meter++){
      const at=origin+meter*scale-follow;
      if(at>=-4.8&&at<=4.8)p.box(at,.04,.35,.04,.045,meter%5===0?.66:.26,'#405858');
    }
    const flagX=origin+target*scale-follow;
    if(flagX>=-4.8&&flagX<=4.8)p.flag(flagX,.03,-.54,'#d7751c');
    const wing=m.reducedMotion?designWing:visualWing;
    const cos=Math.cos(shownPitch),sin=Math.sin(shownPitch);
    const center=planeX-follow,height=Math.max(.21+shownY*scale,.04-1.18*sin);
    const world=([along,rise,z])=>[center+along*cos-rise*sin,height+along*sin+rise*cos,z];
    for(const side of [-1,1]){
      const reflect=([u,h,v])=>world([u,h,v*side]);
      for(const {vertices,folded} of wing.faces){
        const polygon=vertices.map(reflect);
        const color=folded?(side<0?'#69a6ad':'#91bfc0'):(side<0?'#cbe1df':'#e4ece0');
        for(let i=1;i<polygon.length-1;i++)p.triangle(polygon[0],polygon[i],polygon[i+1],color);
      }
      for(const [a,b] of wing.edges)p.beam(reflect(a),reflect(b),.022,'#486972');
      p.triangle(world([1.18,0,0]),world([-.70,0,side*.036]),world([-.70,-.18,0]),'#70939b');
    }
  };
  return m;
}

function ferry(level){
  const manifests=[[1,2],[4,3,1],[1,4,5,2]],mass=manifests[level];
  const arms=[-2,-1,1,2],positions=arms.map(arm=>arm*1.3),holds=Array(4).fill(null);
  const roughWater=level===1,deliveries=level===2?[0,3]:[];
  const m=round(deliveries.length+1,'checks');
  Object.assign(m,{cursor:0,next:0,lifted:null,run:null,delivered:0,angle:0});
  const unloaded=id=>deliveries.some((crate,index)=>crate===id&&index<m.delivered);
  const trimLimit=()=>m.delivered===2?2:level?1:0;
  const shelf=slot=>roughWater&&Math.abs(arms[slot])===2?.31:0;
  const deckHeight=.72,hullHalf=3.5;
  let sailing=0;
  const ease=(value,start,end)=>{
    const t=clip((value-start)/(end-start),0,1);
    return t*t*(3-2*t);
  };
  m.objective=[
    'Balance both crates so the boat stays level.',
    'Keep heavy crates low. Then sail through a wave.',
    'Deliver the gold crate, then the green one. Stay steady at both docks.'
  ][level];
  const bay=i=>(roughWater?['Back high','Back low','Front low','Front high']:['Back end','Back center','Front center','Front end'])[i];
  const weight=id=>mass[id]+(mass[id]===1?' ton':' tons');
  const cargoName=id=>deliveries.includes(id)?(id===0?'Gold':'Green'):'';
  const cargoLabel=id=>[cargoName(id),weight(id)].filter(Boolean).join(', ');
  const moment=()=>holds.reduce((sum,id,i)=>sum+(id===null||unloaded(id)?0:mass[id]*arms[i]),0);
  const testTrim=load=>-clip(Math.atan(load*.081),-.38,.38);
  // In this model, heavier cargo above deck amplifies the same wave's pitch.
  const waveSwing=()=>.07+holds.reduce((sum,id,i)=>sum+(id!==null&&shelf(i)?mass[id]*.034:0),0);
  const swellTime=1.65;
  const describe=v=>v===0?'Level':Math.abs(v)<=trimLimit()?'Steady':v<0?'Back dips':'Front dips';
  const balanceHint=v=>v===0?'Both ends are level.':Math.abs(v)<=trimLimit()?'The boat looks steady.':'The '+(v<0?'back':'front')+' dips.';
  const color=id=>({Gold:'#f3c352',Green:'#548a67'})[cargoName(id)]??['#846844','#4e818c','#b66744'][id];
  // The crane uses the empty quay pad as temporary storage when exchanging two crates.
  const quay=-1,exchange=-2,goldDock=-3,quayZ=-1.94;
  const spots=mass.map(()=>({slot:quay,raised:false})),transfers=[];
  const crateHeight=id=>.39+mass[id]*.115;
  const quayX=id=>-2.62+1.51*id;
  let hook={x:quayX(0),y:2.22,z:quayZ},testHoistSpeed=1;
  function poseAt(id,{slot,raised}){
    if(slot<0)return {x:slot===quay?quayX(id):slot===goldDock?quayX(0):3.56,y:.36,z:quayZ,roll:0};
    const x=positions[slot],a=m.angle,c=Math.cos(a),s=Math.sin(a);
    const height=.11+shelf(slot);
    return {x:x*c-height*s,y:deckHeight+x*s+height*c+(raised?.83:0),z:0,roll:raised?0:a};
  }
  const mix=(a,b,f)=>a+(b-a)*f;
  function cargoPose(){
    const job=transfers[0],a=poseAt(job.id,spots[job.id]),b=poseAt(job.id,job.to);
    const t=(job.age-job.approach)/(job.duration-job.approach),travel=ease(t,.34,.72);
    if(spots[job.id].slot===job.to.slot){
      const lift=ease(t,.18,.92);
      return {x:mix(a.x,b.x,lift),y:mix(a.y,b.y,lift),z:a.z,roll:mix(a.roll,b.roll,lift)};
    }
    const high=Math.max(1.85,a.y,b.y),up=ease(t,.15,.34),down=ease(t,.72,.98);
    return {x:mix(a.x,b.x,travel),z:mix(a.z,b.z,travel),y:mix(mix(a.y,high,up),b.y,down),roll:a.roll*(1-up)+b.roll*down};
  }
  function moveCrate(id,slot,raised=false){
    const to={slot,raised};
    if(m.reducedMotion){
      for(const pending of transfers)spots[pending.id]=pending.to;
      transfers.length=0;spots[id]=to;return;
    }
    const last=transfers.at(-1),source=transfers.findLast(job=>job.id===id)?.to||spots[id];
    const from=last?poseAt(last.id,last.to):hook,pick=poseAt(id,source);
    const distance=Math.hypot(from.x-pick.x,from.z-pick.z);
    const approach=distance>.65?.22+Math.min(.26,distance*.04):0;
    transfers.push({id,to,age:0,duration:approach+(raised?.41:.80),approach,startHook:null});
  }
  function advanceHoist(dt){
    let time=dt*(m.run?testHoistSpeed:clip(transfers.length*.85,1,2.45));
    while(transfers.length){
      const job=transfers[0];
      job.startHook??={...hook};
      const step=m.reducedMotion?job.duration-job.age:Math.min(time,job.duration-job.age);
      job.age+=step;time-=step;
      const pos=cargoPose(),h=crateHeight(job.id);
      const pickX=pos.x-h*Math.sin(pos.roll),pickY=pos.y+h*Math.cos(pos.roll);
      if(job.approach>0&&job.age<job.approach){
        const t=job.age/job.approach,across=ease(t,.21,.76),high=Math.max(2.66,job.startHook.y,pickY);
        hook={x:mix(job.startHook.x,pickX,across),y:mix(mix(job.startHook.y,high,ease(t,0,.25)),pickY,ease(t,.73,1)),z:mix(job.startHook.z,pos.z,across)};
      }else{
        const grip=job.approach?1:ease(job.age/job.duration,0,.15);
        hook={x:mix(job.startHook.x,pickX,grip),y:mix(job.startHook.y,pickY,grip),z:mix(job.startHook.z,pos.z,grip)};
      }
      if(job.age<job.duration)break;
      spots[job.id]=job.to;transfers.shift();
      if(time<=0&&!m.reducedMotion)break;
    }
    if(!transfers.length){
      const held=m.lifted===null?null:holds[m.lifted];
      const next=held!==null?poseAt(held,spots[held]):{x:m.next<mass.length?quayX(m.next):positions[m.cursor],y:2.68,z:m.next<mass.length?quayZ:0};
      const f=m.reducedMotion?1:1-Math.exp(-7*dt);
      const across=held!==null||m.reducedMotion?f:f*ease(hook.y,1.92,2.53);
      hook={x:mix(hook.x,next.x,across),y:mix(hook.y,next.y+(held!==null?crateHeight(held):0),f),z:mix(hook.z,next.z,across)};
    }
  }
  m.manifest=()=>holds.map((id,i)=>({
    bay:bay(i),
    cargo:id===null||unloaded(id)?'Empty':cargoLabel(id),
    lifted:m.lifted===i
  }));
  m.launchState=()=>{
    if(m.run||m.ended)return {ready:false,label:m.phaseLabel||'Trip complete'};
    if(m.lifted!==null)return {ready:false,label:'Choose a spot for this crate'};
    if(m.next<mass.length)return {ready:false,label:'Place the '+mass[m.next]+'-ton crate'};
    return {ready:true,label:m.phaseLabel?'Ready to try again':'Ready to sail'};
  };
  m.selectHold=(x,z)=>{
    if(m.run||m.ended||Math.abs(z)>1.5||Math.abs(x)>3.42||Math.abs(x)<.25)return false;
    m.cursor=positions.reduce((best,pos,i)=>Math.abs(x-pos)<Math.abs(x-positions[best])?i:best,0);
    return true;
  };
  m.input=k=>{
    if(m.run||m.ended)return;
    if(k==='left'||k==='right'){m.cursor=clip(m.cursor+(k==='left'?-1:1),0,3);return;}
    if(k==='test'){
      if(m.next<mass.length){m.notice='Load the other crates before you sail.';return;}
      if(m.lifted!==null){m.notice='Set the crate down before you sail.';return;}
      testHoistSpeed=clip(transfers.reduce((sum,job)=>sum+job.duration-job.age,0)/.55,1,3.5);
      m.score=0;m.run={phase:'check',time:0};m.phaseLabel='Leaving the dock';m.notice='Watch the front and back of the boat.';return;
    }
    if(k!=='act')return;
    const bayIndex=m.cursor,id=holds[bayIndex];
    m.phaseLabel='';
    if(m.lifted!==null){
      const from=m.lifted,moving=holds[from];
      if(id!==null&&from!==bayIndex){moveCrate(moving,exchange);moveCrate(id,from);}
      moveCrate(moving,bayIndex);
      [holds[from],holds[bayIndex]]=[holds[bayIndex],holds[from]];
      m.lifted=null;m.notice=from===bayIndex?'The crate is back in its spot.':balanceHint(moment());
    }else if(id!==null){
      m.lifted=bayIndex;moveCrate(id,bayIndex,true);m.notice='Tap another spot to move this crate.';
    }else if(m.next<mass.length){
      moveCrate(m.next,bayIndex);holds[bayIndex]=m.next++;m.notice=m.next===mass.length?'All crates are aboard. Tap Sail.':balanceHint(moment());
    }else m.notice='Tap a crate to pick it up.';
  };
  m.step=dt=>{
    advanceHoist(dt);
    const v=moment(),run=m.run,job=transfers[0];
    const supported=spots.reduce((sum,spot,id)=>{
      if(spot.slot<0||spot.raised||(job?.id===id&&job.age>job.approach+(job.duration-job.approach)*.18))return sum;
      return sum+mass[id]*arms[spot.slot];
    },0);
    const dockAngle=-clip(supported*.031,-.23,.23);
    const restoring=run&&(run.phase==='sinking'&&run.time>=2.08||run.phase==='listing'&&run.time>=.22);
    const swell=run?.phase==='swell'&&!m.reducedMotion?waveSwing()*Math.sin(2*Math.PI*run.time/swellTime):0;
    const angle=run&&!restoring?testTrim(supported)+swell:dockAngle;
    m.angle=m.reducedMotion?angle:m.angle+(angle-m.angle)*(1-Math.exp(-5*dt));
    if(!run)return;
    run.time+=dt;
    if(run.phase==='listing'||run.phase==='sinking'){
      if(run.phase==='sinking'&&run.time>=2.08)m.phaseLabel='Returning to dock';
      if(!m.reducedMotion&&run.time<(run.phase==='sinking'?2.80:.72))return;
      for(const id of deliveries)if(unloaded(id))moveCrate(id,holds.indexOf(id));
      m.delivered=0;m.score=0;m.run=null;m.phaseLabel='Back at the dock';
      const hint=run.heavy>0?'The front dipped. Move a crate toward the back.':'The back dipped. Move a crate toward the front.';
      m.notice=run.lastCargo?run.lastCargo+' crate off. '+hint:hint;
      return;
    }
    if(run.phase==='swell'){
      if(!m.reducedMotion&&run.time<swellTime)return;
      m.run=null;
      if(Math.abs(testTrim(v))+waveSwing()>.23){
        m.phaseLabel='Back at the dock';
        m.notice='The wave rocked the boat too much. Move a heavy crate to a low spot.';
        return;
      }
      m.takeaway='Keeping heavy crates low helped the boat stay steady when the wave hit.';
    }else if(transfers.length||run.time<(m.reducedMotion?.32:1))return;
    else if(Math.abs(v)>trimLimit()){
      // A small trim error leaves the model afloat. The breakaway joint only
      // releases when the low end of the deck reaches the test tank's water.
      const flooded=hullHalf*Math.abs(Math.sin(testTrim(v)))>=deckHeight;
      const end=v<0?'back':'front';
      run.phase=flooded?'sinking':'listing';run.time=0;run.heavy=Math.sign(v);
      if(m.delivered)run.lastCargo=cargoName(deliveries[m.delivered-1]);
      m.phaseLabel=flooded?'Sinking':'Tipping';
      m.notice=flooded?'The '+end+' dipped underwater. The boat is sinking.':'The '+end+' dipped.';
      return;
    }else if(roughWater){
      run.phase='swell';run.time=0;m.phaseLabel='Here comes a wave';
      m.notice='Watch how much the boat rocks.';return;
    }else if(m.delivered<deliveries.length){
      const id=deliveries[m.delivered++];
      const name=cargoName(id).toLowerCase();
      m.point('The boat is steady. Watch the '+name+' crate come off.');
      run.time=0;testHoistSpeed=1;
      m.phaseLabel=id===0?'Gold dock':'Green dock';
      moveCrate(id,id===0?goldDock:exchange);return;
    }
    m.run=null;m.phaseLabel='';m.settleFor=.85;
    if(deliveries.length)m.takeaway='Each time a crate came off, the weight shifted. Your plan kept the boat steady from start to finish.';
    if(!level)m.takeaway='The lighter crate balanced the heavier one from twice as far away.';
    m.point(deliveries.length?'Both crates delivered safely!':roughWater?'The boat rode out the wave!':'The boat stayed level.');
  };
  m.settle=dt=>{sailing=Math.min(.85,sailing+dt);};
  m.read=()=>{
    const at=holds[m.cursor],next=m.next<mass.length;
    const cargo=next?cargoLabel(m.next):at===null||unloaded(at)?'Empty':cargoLabel(at);
    return [next?'Next crate':bay(m.cursor),cargo,'Boat balance',m.run?.phase==='swell'?'Rocking':describe(moment())];
  };
  m.draw=(p,t)=>{
    p.base(9.7,5.7,['#70acb2','#5d9aaa','#568d9e'][level],'#557d8a');waves(p,t);
    p.box(0,.16,-2.05,9.68,.34,1.52,level?'#888780':'#8d7761');
    if(roughWater)for(const x of [-4.5,4.5]){
      p.box(x,.78,-2.62,.56,.86,.40,'#9e654c');
      for(let i=0;i<3;i++)p.box(x,.52+i*.24,-2.401,.53,.06,.045,'#d5a776');
      p.box(x,1.23,-2.62,.62,.09,.49,'#4d6367');
    }
    if(deliveries.length)for(const [i,dock] of [[0,quayX(0)],[1,3.56]]){
      const paint=i?'#6eb88f':'#f7ce68';
      p.box(dock,.37,-1.94,1.31,.027,1.35,paint);
      for(const x of [dock-.65,dock+.65]){
        p.box(x,.60,-2.51,.085,.48,.085,paint);
        p.box(x,.60,-1.37,.085,.48,.085,paint);
        p.box(x,.83,-1.94,.075,.076,1.2,paint);
      }
      const active=m.delivered===i+1&&m.run?.phase==='check';
      if(active)p.ball(dock,.92,-2.51,.23,.23,.23,'#fff0bb');
    }
    for(let x=-4;x<=4;x++)p.box(x,.345,-2.05,.035,.025,1.5,'#695d4e');
    for(const x of [-3.95,3.95]){
      p.drum(x,.53,-1.55,.23,.42,.23,'#34464b');
      p.box(x,1.76,-2.37,.21,2.85,.21,'#bb9557');
    }
    p.box(0,3.04,-2.37,8.1,.27,.29,'#c8aa70');
    const {x:hx,y:hy,z:hz}=hook;
    p.box(hx,3.16,-2.37,.65,.24,.5,'#45595b');
    p.box(hx,3.12,-1.14,.16,.16,2.62,'#7d745f');
    p.box(hx,3.06,hz,.33,.13,.29,'#52676a');
    for(const dx of [-.18,.18])p.beam([hx+dx,3.02,hz],[hx+dx,hy+.07,hz],.037,'#424c4d');
    p.box(hx,hy+.055,hz,.65,.095,.23,'#b69749');
    p.box(3.56,.35,quayZ,1.15,.035,1.30,'#c8ab74');
    if(m.next<mass.length)p.box(quayX(m.next),.355,quayZ,1.17,.035,1.31,'#efc45c');
    if(roughWater){
      for(const x of [-4.41,4.43]){
        p.drum(x,.10,1.94,.52,.14,.52,'#bb7750');
        p.cone(x,.23,1.94,.41,.24,.41,'#efd087');
      }
      if(m.run?.phase==='swell'){
        const f=m.reducedMotion?.55:clip(m.run.time/swellTime,0,1),peak=Math.sin(Math.PI*f);
        for(let band=0;band<3;band++)for(let j=0;j<12;j++){
          const x=-4.17+j*.70,z=2.61-1.49*f+band*.14;
          const y=.07+peak*(.22+.15*Math.sin(j*.44));
          p.beam([x,y,z+.08*Math.sin(j*.62)],[x+.63,y,z+.08*Math.sin((j+1)*.62)],.043+peak*.027,
            band===0?'#d3e8df':'#82bfca');
        }
      }
    }
    const sinking=!m.reducedMotion&&m.run?.phase==='sinking',time=sinking?m.run.time:0;
    const split=ease(time,.12,.99)*(1-ease(time,2.06,2.31)),voyage=m.reducedMotion?0:ease(sailing,0,.85);
    // Each half rotates about its own center, carrying its deck fittings and crates.
    const part=(x,y,z,w,h,d,c,side=x<0?-1:1)=>{
      const pivot=side*hullHalf/2,heavy=sinking&&side===m.run.heavy;
      const submerge=ease(time,heavy?.2:.55,heavy?1.82:2.12)*(1-ease(time,2.23,2.80));
      const pitch=m.angle+side*(heavy?.64:.45)*split,cos=Math.cos(pitch),sin=Math.sin(pitch);
      const px=pivot*Math.cos(m.angle)+(x-pivot)*cos-y*sin+side*.52*split+.52*voyage;
      const py=deckHeight+pivot*Math.sin(m.angle)+(x-pivot)*sin+y*cos-2.9*submerge;
      if(sinking&&py+(Math.abs(sin)*w+Math.abs(cos)*h)/2<.01)return;
      p.box(px,py,z+voyage*.64,w,h,d,c,0,0,pitch);
    };
    const plank=(x,y,z,w,h,d,c)=>{
      const lo=x-w/2,hi=x+w/2;
      part(lo/2,y,z,-lo,h,d,c);part(hi/2,y,z,hi,h,d,c);
    };
    plank(-.14,-.37,0,7.08,.68,2.17,'#714f42');plank(-.14,-.08,0,7.18,.2,2.25,'#e5d1a8');
    part(3.58,-.33,0,.46,.5,1.76,'#714f42');part(3.91,-.3,0,.21,.39,1.27,'#714f42');
    part(3.57,-.06,0,.44,.1,1.8,'#e5d1a8');part(3.91,-.07,0,.22,.11,1.3,'#e5d1a8');
    plank(-.14,-.41,1.094,7.04,.075,.025,'#eed9ab');
    // The two tide gauges stay fixed while the painted stripe on the hull tilts.
    for(const x of [-3.8,4.27]){
      p.box(x,.47,1.17,.095,.94,.095,'#454e50');
      for(let i=0;i<5;i++)p.box(x,.11+i*.16,1.23,i===2?.25:.16,.035,.055,i===2?'#ffd166':'#e3e0d4');
    }
    part(0,-.22,1.10,.09,.40,.035,'#f6cd70');
    for(const z of [-1.04,1.04])plank(-.14,.02,z,7.1,.075,.09,'#5c665f');
    for(let i=0;i<4;i++){
      const x=positions[i],selected=i===m.cursor,h=shelf(i);
      if(h)part(x,h/2,0,1.29,h,1.58,'#857761');
      part(x,.035+h,0,1.26,.055,1.51,selected?'#f4c65b':roughWater&&!h?'#8da7a0':'#9f9a82');
      part(x,.075+h,0,1.09,.035,1.33,roughWater&&!h?'#42736d':'#5b6a65');
      for(let j=0;j<Math.abs(arms[i]);j++)
        part(x+(j-(Math.abs(arms[i])-1)/2)*.29,.09+h,.84,.17,.03,.16,'#453f36');
    }
    const active=transfers[0];
    for(const [id,spot] of spots.entries()){
      const attached=spot.slot>=0&&!spot.raised&&active?.id!==id;
      const pos=active?.id===id?cargoPose():poseAt(id,spot);
      const h=crateHeight(id),s=Math.sin(pos.roll),c=Math.cos(pos.roll);
      const piece=(dx,dy,dz,w,height,d,col)=>{
        if(attached)part(positions[spot.slot]+dx,.11+shelf(spot.slot)+dy,dz,w,height,d,col,Math.sign(positions[spot.slot]));
        else p.box(pos.x+dx*c-dy*s,pos.y+dx*s+dy*c,pos.z+dz,w,height,d,col,0,0,pos.roll);
      };
      piece(0,h/2,0,.99,h,1.12,color(id));
      for(const side of [-1,1])piece(side*.35,h/2,0,.055,h+.014,1.14,'#e2d0ab');
      for(let j=0;j<mass[id];j++)piece((j-(mass[id]-1)/2)*.15,h+.01,0,.085,.021,.22,'#fff0ce');
    }
    if(sinking){
      if(split>.03){
        for(const side of [-1,1])for(let j=0;j<3;j++){
          const length=(j===1?.38:.21)*split;
          part(-side*length/2,-.17,(j-1)*.62+side*.10,length,.16,.16,'#ba9060',side);
        }
      }
      // Ripples mark each end entering the water. Air escapes at the open seam.
      for(const [x,start] of [[m.run.heavy*2.4,0],[0,.38],[-m.run.heavy*1.75,.85]]){
        const f=(time-start)/1.75;
        if(f<=0||f>=1)continue;
        const size=.32+f*2;
        p.ring(x,.045,0,size,size,.14*(1-f),'#c5e4dc',-Math.PI/2);
      }
      for(let i=0;i<10;i++){
        const f=(time-.42-i*.12)/.66;
        if(f<=0||f>=1)continue;
        const a=i*2.4,r=.18+.72*f,s=.12*(1-f)+.035;
        p.ball(Math.cos(a)*r,.055+.48*4*f*(1-f),Math.sin(a)*r,s,s,s,'#d9f0e7');
      }
    }
    if(voyage>0){
      const x=-3.68+.52*voyage,z=.64*voyage;
      for(const side of [-1,1])p.beam([x,.045,z+side*.54],[x-.86*voyage,.045,z+side*(.54+.4*voyage)],.05,'#c5e4dc');
    }
  };
  return m;
}
function moonLander(level){
  const m=round(1,'landing');
  Object.assign(m,{x:[1.05,-1.5,-2.9][level],y:3.45,vx:[0,.45,-.55][level],vy:0,fuel:[3.6,2.65,2.4][level]});
  const pad=1.65+level*.28,tolerance=.85-level*.08,sideLimit=[.85,.65,.45][level];
  const ridgeEnd=-1.04,ridgeTop=.46;
  m.objective=['Touch down inside the pad below 1 m/s descent and 0.85 m/s drift.','Brake your sideways drift below 0.65 m/s before landing. Both jets draw fuel.','Counter the initial drift and land below 0.45 m/s sideways on a smaller fuel reserve.'][level];
  const aligned=()=>near(m.x,pad,tolerance);
  let mainPlume=0,sidePlume=0,burnTime=0;
  m.settle=dt=>{
    if(!m.contact)return;
    m.contact.time=Math.min(m.settleFor,m.contact.time+dt);
    const fade=m.reducedMotion?0:Math.exp(-16*dt);
    mainPlume*=fade;sidePlume*=fade;burnTime+=dt;
  };
  m.step=(dt,k)=>{
    const requestMain=k.has('act'),steer=axis(k,'left','right');
    const burn=(Number(requestMain)+Math.abs(steer)*.25)*dt;
    const power=burn>0?Math.min(1,m.fuel/burn):0;
    m.firing=requestMain&&power>0;m.side=steer*power;
    const respond=m.reducedMotion?1:1-Math.exp(-12*dt);
    mainPlume+=((m.firing?power:0)-mainPlume)*respond;
    sidePlume+=(m.side-sidePlume)*respond;
    if(mainPlume>.035||Math.abs(sidePlume)>.035)burnTime+=dt;
    m.fuel=Math.max(0,m.fuel-burn*power);
    // Lateral velocity persists in a vacuum until an opposing jet fires.
    m.vx+=m.side*dt*2.5;m.x+=m.vx*dt;
    m.vy+=dt*((requestMain?3.64*power:0)-.89);m.y+=m.vy*dt;
    if(level===2&&m.x<ridgeEnd&&m.y<ridgeTop){
      m.y=ridgeTop;m.contact={hard:true,skidding:false,time:0};m.settleFor=.86;
      m.end(false,'Hit the rock ledge. Clear it before you come down.');return;
    }
    if(Math.abs(m.x)>4.75||m.y>5.35){m.end(false,'Left the landing area. Pulse the jets and brake before reaching the pad.');return;}
    if(m.y<=0){
      m.y=0;m.firing=false;m.side=0;
      const hard=Math.abs(m.vy)>=1,skidding=Math.abs(m.vx)>=sideLimit;
      m.contact={hard,skidding,time:0};
      m.settleFor=hard||skidding ? .86 : .42;
      if(!aligned())m.end(false,'Missed the pad. Fire the opposite side jet before your shadow reaches its center.');
      else if(Math.abs(m.vy)>=1)m.end(false,'Hard landing at '+Math.abs(m.vy).toFixed(2)+' m/s. Start braking higher to fall below 1 m/s.');
      else if(Math.abs(m.vx)>=sideLimit)m.end(false,'Sideways skid at '+Math.abs(m.vx).toFixed(2)+' m/s. Counter-steer to brake before touchdown.');
      else{
        m.takeaway='Touchdown at '+Math.abs(m.vy).toFixed(2)+' m/s down and '+Math.abs(m.vx).toFixed(2)+' m/s sideways shows why pilots track both components of velocity.';
        m.point('Soft touchdown on the landing pad!');
      }
    }
  };
  m.read=()=>{
    const drop=m.vy>.02?'Going up':m.vy<=-1?'Falling fast':m.vy<-.02?'Falling gently':'Holding steady';
    const side=Math.abs(m.vx)<.02?'Still':(Math.abs(m.vx)>=sideLimit?'Fast':'Slow')+' '+(m.vx<0?'left':'right');
    return [Number(m.fuel.toFixed(1))+' seconds of fuel',drop,'Sideways motion',side];
  };
  m.draw=(p,t)=>{
    p.base(10,5,['#aba9bc','#8f9aab','#847d91'][level],['#7d7b92','#647586','#5f586e'][level]);
    for(let i=0;i<7;i++){const x=i*1.41-4.2,z=i%2?-1.75:1.65;p.drum(x,.04,z,.85,.08,.69,'#9291a6');p.ball(x+.38,.13,z-.22,.31,.27,.34,'#c1bdca');}
    p.drum(pad,.06,0,2.35-level*.14,.12,1.85,'#56667b');p.ring(pad,.135,0,tolerance*2.3,tolerance*2.3,.55,palette.gold,-Math.PI/2);
    if(level===1){
      for(const x of [pad-1.12,pad+1.12]){
        p.box(x,.28,-.61,.14,.53,.14,'#526574');
        p.ball(x,.58,-.61,.23,.23,.23,'#ede3ba');
      }
      p.beam([pad-1.13,.38,-.61],[pad+1.13,.38,-.61],.07,'#8c9eac');
      p.box(3.87,.33,-1.95,1.04,.65,.81,'#7d969f');
      p.box(3.87,.69,-1.95,1.15,.1,.88,'#c0bca7');
    }
    if(level===2){
      p.box((ridgeEnd-4.68)/2,ridgeTop/2,.07,4.68+ridgeEnd,ridgeTop,1.84,'#655d75');
      p.box(ridgeEnd-.12,ridgeTop+.018,.07,.09,.037,1.83,'#c9af7a');
      for(let i=0;i<4;i++)p.box(-4.19+i*.75,ridgeTop+.045,-.52,.37,.093,.34,'#888095');
    }
    const hit=m.contact,u=hit?(m.reducedMotion?1:hit.time/m.settleFor):0;
    const slide=hit?.skidding?clip(m.vx*.48,-1.03,1.03)*(1-(1-u)**2):0;
    const x=m.x+slide,y=m.y;
    p.drum(x,level===2&&x<ridgeEnd?ridgeTop+.02:.15,0,.56,.025,.39,aligned()?'#48645a':'#767486');
    p.flag(3.65,0,-1.6,'#e7bc71');
    for(let i=0;i<3;i++)p.ball(-3.85+i*.49,.15,-1.65,.85-i*.1,.65-i*.12,.64,'#aba8ba');
    const compression=hit?.hard ? .24*Math.min(u*4,1) : .09*Math.sin(u*Math.PI);
    const tilt=hit?.skidding?-Math.sign(m.vx)*.33*Math.sin(u*Math.PI*.75):0;
    const bodyX=x-.45*Math.sin(tilt),bodyY=y+.67-compression;
    p.ball(bodyX,bodyY,0,.98,.85,.87,'#ebe3cd',0,0,tilt);
    p.box(bodyX-.07*Math.sin(tilt),bodyY+.07*Math.cos(tilt),.36,.44,.27,.09,'#48849b',0,0,tilt);
    for(const s of [-1,1]){
      const foot=x+s*(.57+compression*.85),shoulder=[bodyX+s*.28,bodyY-.13+s*.28*Math.sin(tilt),0];
      const knee=[x+s*(.42+compression*1.45),y+.29,.075];
      p.beam(shoulder,knee,.092,'#716a72');p.beam(knee,[foot,y+.13,.12],.092,'#716a72');
      p.box(foot,y+.12,.12,.32,.08,.38,palette.gold);
      if(Math.abs(slide)>.015)p.beam([foot-slide,.136,.12],[foot,.136,.12],.073,'#5b5962');
    }
    p.drum(bodyX+.33*Math.sin(tilt),bodyY-.33*Math.cos(tilt),0,.35,.22,.35,'#475266',0,0,tilt);
    if(mainPlume>.035){
      const len=Math.min(y+.15,.91*mainPlume);
      p.cone(x,y+.24-len/2,0,.38,len,.38,'#ed9e4c',0,0,Math.PI);
      p.cone(x,y+.24-len*.24,.03,.24,len*.48,.24,'#ffdd8c',0,0,Math.PI);
      // Near the surface the exhaust sends grains outward on ballistic arcs.
      if(y<1.05&&!m.reducedMotion){
        for(const side of [-1,1])for(let i=0;i<4;i++){
          const f=(burnTime*1.65+i/4)%1,range=(1.05-y)*mainPlume;
          const size=Math.min(1,8*f,8*(1-f))*Math.min(1,range*2);
          if(size>0)p.ball(x+side*(.25+f*1.22)*range,.15+range*.78*f*(1-f),(i-1.5)*.19,.12*size,.085*size,.12*size,'#cbc5b6');
        }
      }
    }
    if(Math.abs(sidePlume)>.035){
      const side=Math.sign(sidePlume),len=.63*Math.abs(sidePlume);
      p.cone(x-side*(.47+len/2),y+.57,0,.23,len,.23,'#f7bc59',0,0,side*Math.PI/2);
    }
  };return m;
}
function tower(level){
  // Each arrow represents one lateral load unit. Tension-only cables resist
  // pulls in one direction; a rigid floor shares story shear between its bays.
  const tests=[[[1]],[[1,1]],[[1,1],[0,-1]],[[0,0,1],[0,0,-1]]][level];
  const deliverySite=level===3,floors=tests[0].length,limit=[1,3,5,6][level],cost=[0,1,1,2];
  const cables=Array(floors*2).fill(0);
  const paidOut=cables.map(()=>[0,0]);
  const m=round(tests.length,'load tests');
  Object.assign(m,{floors,cursor:0,testsRun:0,run:null,slip:null});
  if(deliverySite){
    m.objective='Keep the striped loading bay open and brace the frame for a push from either side.';
    m.view={camera:[1.7,4.65,13],aim:3.25,frame:4.75,width:5.25};
    m.cursor=1;m.notice='You have six cables and one X.';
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
        m.notice='Leave the striped space open for deliveries. Try another.';return;
      }
      const current=cables[m.cursor],remaining=limit-used()+cost[current];
      if(!remaining){m.notice='All cables are in use. Tap one to change it.';return;}
      let next=(current+1)%4;
      const kitInUse=deliverySite&&current!==3&&cables.includes(3);
      while(cost[next]>remaining||(next===3&&kitInUse))next=(next+1)%4;
      cables[m.cursor]=next;m.slip=null;m.score=0;
      m.notice=kitInUse&&current===2?'Cable removed. Your X is in another space.':
        ['Cable removed. Try it in another space.','This cable leans right to hold a rightward push.','This cable leans left to hold a leftward push.','This X holds a push from either side.'][next];
    }
    if(k==='test'){
      m.score=0;m.slip=null;m.testsRun++;m.run={stage:0,time:0,weak:weakness(tests[0])};
      m.notice='Watch the frame as the arrows push right.';
    }
  };
  m.step=m.settle=dt=>{
    for(let i=0;i<cables.length;i++)for(let j=0;j<2;j++){
      const length=Number(cables[i]===j+1||cables[i]===3);
      const change=(m.run?5:2.7)*dt;
      paidOut[i][j]=m.reducedMotion?length:paidOut[i][j]+clip(length-paidOut[i][j],-change,change);
    }
    for(let f=1;f<=floors;f++){
      const goal=targetDrift(f),delta=deflection[f]-goal,rate=velocity[f]+13*delta,decay=Math.exp(-13*dt);
      deflection[f]=m.reducedMotion?goal:goal+(delta+rate*dt)*decay;
      velocity[f]=m.reducedMotion?0:(velocity[f]-13*rate*dt)*decay;
    }
    if(!m.run)return;
    const run=m.run;
    run.time+=dt;
    if(run.time<1.15)return;
    if(run.weak){
      m.slip={...run.weak,stage:run.stage};m.run=null;m.cursor=m.slip.floor*2+(deliverySite&&m.slip.floor===0?1:0);
      const {floor,load}=m.slip,n=Math.abs(load),side=load>0?'right':'left';
      m.notice='Floor '+(floor+1)+' leaned. It needs '+n+' cable'+(n===1?'':'s')+' leaning '+side+'.';
      return;
    }
    m.score++;
    if(m.score===tests.length){m.run=null;m.settleFor=.45;m.end(true,deliverySite?'The frame held both pushes, and the delivery bay stayed open!':'The frame held through every load test!');return;}
    m.run={stage:m.score,time:0,weak:weakness(tests[m.score])};m.notice='The push changed sides. Watch the roof.';
  };
  m.read=()=>deliverySite?['Cables used',used()+' / '+limit,'Your X',cables.includes(3)?'In place':'Ready']:
    ['Cables used',used()+' / '+limit,'Push direction',['Roof right','Both floors right','Both right, then roof left'][level]];
  const foot=.30,height=1.70,zFront=.45,zRear=-.92;
  const pressure=()=>m.run&&!m.reducedMotion?1-Math.exp(-6*m.run.time)*Math.cos(8*m.run.time):1;
  const activeLoads=()=>m.run?tests[m.run.stage]:m.slip?tests[m.slip.stage]:null;
  const deflection=Array(floors+1).fill(0),velocity=deflection.slice();
  const drift=floor=>m.reducedMotion?targetDrift(floor):deflection[floor];
  function targetDrift(floor){
    const loads=activeLoads();if(!loads||!floor)return 0;
    const weak=m.run?.weak||m.slip;
    // An under-braced story racks. The stories it carries move together above it.
    const rack=weak&&floor>weak.floor?Math.sign(weak.load)*.52:0;
    let elastic=0;
    for(let f=0;f<floor;f++)elastic+=loads.slice(f).reduce((sum,n)=>sum+n,0)*.022;
    return elastic+rack;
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
    const foundations=[['#d4c09e','#a19380'],['#c8b28d','#95836b'],['#a8b5b5','#697e85'],['#9ca9a4','#6d7d79']];
    p.base(9.9,4.8,...foundations[level]);
    p.box(0,.12,-.23,6.72,.24,2.06,'#9caaa5');
    if(level===1){
      // One landing for each floor shows which stories are in the test.
      for(let f=1;f<=floors;f++)p.box(3.54,foot+f*height,-.79,.88,.12,.66,'#73868b');
      p.beam([3.9,.26,-.79],[3.9,foot+height*floors,-.79],.105,'#b7834b');
    }
    if(level===2){
      for(const side of [-1,1]){
        p.box(side*3.82,.15,1.17,.70,.28,.58,'#6b7e83');
        p.drum(side*3.82,.48,1.17,.48,.38,.48,side===1?'#3a7196':'#ae654b');
        p.drum(side*3.82,.72,1.17,.63,.12,.63,'#687e82');
      }
    }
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
        const brace=cables[id],load=activeLoads()?.slice(f).reduce((sum,n)=>sum+n,0)||0;
        function cable(a,b,orientation){
          const length=m.reducedMotion?Number(brace===orientation||brace===3):paidOut[id][orientation-1];
          if(length<=0)return;
          if(length<1){
            const end=a.map((n,i)=>n+(b[i]-n)*length);
            p.beam(a,end,.11,'#296c74');p.ball(end[0],end[1],end[2],.21,.21,.21,'#ebc775');
            return;
          }
          if(!load||supports(orientation,load)){p.beam(a,b,.11,load?'#067963':'#296c74');return;}
          const sag=[(a[0]+b[0])/2,(a[1]+b[1])/2-.15,zFront];
          p.beam(a,sag,.065,'#798283');p.beam(sag,b,.065,'#798283');
        }
        cable(left,topRight,1);cable(right,topLeft,2);
        for(const point of [topLeft,topRight])p.box(point[0],point[1],zFront,.22,.22,.20,'#465a64');
      }
      // Arrows at the floors show the applied forces and their directions.
      for(const loads of (activeLoads()?[activeLoads()]:tests)){
        const pull=loads[f];if(!pull)continue;
        const sign=Math.sign(pull),tip=-sign*3.24+drift(f+1),tail=tip-sign*(.76+pressure()*.18);
        const c=sign>0?'#b55035':'#356c9b';
        p.beam([tail,yTop,.11],[tip,yTop,.11],.095,c);
        for(const dy of [-.19,.19])p.beam([tip-sign*.24,yTop+dy,.11],[tip,yTop,.11],.10,c);
      }
    }
    const plumbX=2.78+drift(floors);
    p.beam([plumbX,foot+height*floors,.85],[plumbX,foot+.26,.85],.033,'#394e58');
    p.cone(plumbX,foot+.2,.85,.16,.20,.16,'#4b6267',0,0,Math.PI);
    p.box(2.78,foot+.008,.85,.13,.028,.36,palette.gold);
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
  const m=round(1,'crossing'),truss=level===1,suspension=level===2;
  const xs=suspension?[-4.05,-2.4,-1.2,0,1.2,2.4,4.05]:[-2,0,2];
  const parts=xs.map(()=>0),fitted=xs.map(()=>[0,0]),last=parts.length-1;
  const marks=[1,2,1],names=['first','middle','last'];
  const deck=1.31,start=-4.14,finish=4.14,tower=3.19;
  const hangerCount=()=>parts.slice(1,last).reduce((sum,n)=>sum+n,0);
  const anchors=()=>parts[0]+parts[last];
  const isAnchor=i=>suspension&&(i===0||i===last);
  const piece=i=>isAnchor(i)?'anchor':suspension?'short cable':truss?'brace':'pier';
  let slant=1,car=start,sag=0;
  m.cursor=level?0:1;
  m.objective=[
    'Put a pier under the beam so the cart can cross.',
    'Build triangles. Match the gold marks to brace the truss.',
    'Anchor both ends. Spread three short cables to hold up the deck.'
  ][level];
  m.notice=suspension?'Tap a bank to add an anchor.':truss?'Pick a brace shape and tap a section.':'Tap a gold spot to put a pier under the beam.';
  m.controls=truss?{up:'╱ Brace',down:'╲ Brace',act:'Change brace'}:{act:suspension?'Add or remove':'Change pier'};
  m.practicePoint=()=>[xs[m.cursor],truss?1.04:suspension?1.45:.10,.68];
  m.selectBay=x=>{
    if(m.run||m.ended)return false;
    const i=xs.reduce((best,value,j)=>Math.abs(x-value)<Math.abs(x-xs[best])?j:best,0);
    if(Math.abs(xs[i]-x)>(suspension?.73:1.02))return false;
    m.cursor=i;return true;
  };
  function weakness(){
    if(truss){
      const i=marks.findIndex((need,j)=>(parts[j]&need)===0);
      if(i<0)return null;
      return {i,x:xs[i],notice:'Add the '+(marks[i]===1?'╱':'╲')+' brace in the '+names[i]+' section.'};
    }
    if(suspension&&anchors()<2){
      const i=parts[0]?last:0;
      return {i,x:i===0?-2.79:2.79,notice:'Add the '+(i===0?'left':'right')+' anchor to hold the long cable.'};
    }
    // Cart loads need a support within reach. The two banks or towers
    // support the ends, and the child's parts shorten unsupported gaps.
    const edge=suspension?tower:3.30;
    const support=[-edge,...xs.filter((x,i)=>parts[i]&&!isAnchor(i)),edge];
    const limit=suspension?2.23:3.45;
    const j=support.findIndex((x,i)=>i>0&&x-support[i-1]>limit);
    if(j<0)return null;
    const x=(support[j]+support[j-1])/2;
    const i=xs.reduce((best,value,k)=>isAnchor(k)||Math.abs(value-x)>=Math.abs(xs[best]-x)?best:k,suspension?1:0);
    return {i,x,notice:suspension?'The deck dipped here. Spread your short cables to close the gap.':
      'The beam bent over the gap. Put a pier under it.'};
  }
  m.input=k=>{
    if(m.run||m.ended)return;
    if(k==='left'||k==='right'){
      m.cursor=clip(m.cursor+(k==='right'?1:-1),0,last);return;
    }
    if(truss&&(k==='up'||k==='down')){
      slant=k==='up'?1:2;m.notice='Tap a section to use this brace.';return;
    }
    if(k==='act'){
      const i=m.cursor,bit=truss?slant:1;
      if(suspension&&!isAnchor(i)&&!parts[i]&&hangerCount()===3){
        m.notice='All three short cables are in use. Take one off to move it.';return;
      }
      parts[i]^=bit;
      const name=piece(i);
      m.notice=(parts[i]&bit?'Added ':'Removed ')+(name==='anchor'?'an ':'a ')+name+'.';
      return;
    }
    if(k!=='test')return;
    const fault=weakness();
    if(fault&&m.reducedMotion){m.cursor=fault.i;m.notice=fault.notice;return;}
    m.run={fault,wait:.54,returning:false};
    m.phaseLabel='Testing bridge';m.notice='Here comes the cart!';
  };
  m.step=dt=>{
    for(const [i,pair] of fitted.entries())for(let j=0;j<2;j++){
      const target=Number(Boolean(parts[i]&(1<<j)));
      pair[j]=m.reducedMotion?target:pair[j]+clip(target-pair[j],-dt*4,dt*4);
    }
    const run=m.run;
    if(!run)return;
    if(run.fault){
      const target=run.returning?start:run.fault.x;
      car=run.returning?Math.max(target,car-dt*6.8):Math.min(target,car+dt*3.8);
      sag=clip(sag+dt*(run.returning?-3:car===target?4:0),0,1);
      if(car!==target)return;
      if(run.returning){m.run=null;m.phaseLabel='';sag=0;return;}
      m.cursor=run.fault.i;m.notice=run.fault.notice;
      run.wait-=dt;
      if(run.wait<=0){run.returning=true;m.phaseLabel='Cart heading back';}
      return;
    }
    car=Math.min(finish,car+dt*4.5);
    if(car<finish)return;
    m.run=null;m.phaseLabel='';
    const used=parts.reduce((sum,n)=>sum+Number(Boolean(n&1))+Number(Boolean(n&2)),0);
    m.stars=Math.max(1,3-(used-(suspension?5:truss?3:1)));
    m.takeaway=[
      'The pier split one long gap into two short ones. The beam bent less.',
      'Triangles helped the truss keep its shape while the cart crossed.',
      'The anchors held the long cables. The short cables carried the deck.'
    ][level];
    m.point('The cart crossed!');
  };
  m.read=()=>suspension?['Anchors',anchors()+' of 2','Short cables',hangerCount()+' of 3']:
    truss?['Your brace',slant===1?'Leans right':'Leans left','Section',names[m.cursor]]:
    ['Piers placed',String(parts.reduce((a,b)=>a+b,0)),'Spot',names[m.cursor]];
  if(suspension)m.view={camera:[.66,4.6,13],aim:1.99,frame:2.95};
  m.draw=p=>{
    const amount=(i,j=0)=>m.reducedMotion?Number(Boolean(parts[i]&(1<<j))):fitted[i][j];
    const road=x=>sag?deck-sag*(truss?.19:.38)*Math.exp(-(((x-m.run.fault.x)/.93)**2)):deck;
    const [river,bank,edge,roadColor]=[
      ['#76b5bb','#9bb287','#816d53','#b9976f'],
      ['#80a6ad','#be9f74','#947e64','#687e86'],
      ['#507f95','#879799','#61747c','#627985']
    ][level];
    p.base(9.66,5,river,'#557d8b');
    for(const s of [-1,1]){
      p.box(s*4.08,.607,0,1.53,1.22,2.51,bank);
      p.box(s*4.03,.43,-.90,1.5,.84,1.16,edge);
      if(truss){
        for(let n=0;n<3;n++)p.box(s*(3.79+n*.12),.22+n*.37,.01,1.42,.09,2.57,'#c7ad84');
      }else if(suspension){
        p.box(s*4.06,.14,0,1.56,.29,3.53,'#53666e');
        p.box(s*4.5,.85,-.97,.32,.70,.39,'#597078');
      }else{
        for(let j=0;j<3;j++)p.ball(s*(3.46+j*.28),.18,1.49+j*.19,.53,.38,.46,'#879b82');
      }
    }
    for(let i=0;i<8;i++)p.box((i*1.22)%7.3-3.7,.022,1.10+(i%4)*.30,.37,.021,.04,'#b5d7d6');
    for(let i=0;i<16;i++){
      const x=-3.28+i*.435,y=road(x),angle=Math.atan2(road(x+.21)-road(x-.21),.42);
      p.box(x,y-.112,0,.439,.21,1.48,roadColor,0,0,angle);
      if(i%2===0)p.box(x,y-.003,0,.26,.029,.044,'#e1ceb0',0,0,angle);
    }
    if(!truss&&!suspension){
      for(const [i,x] of xs.entries()){
        const h=amount(i),ink=i===m.cursor?'#ffda79':'#ceb685';
        p.box(x,.045,0,.68,.09,1.24,i===m.cursor?'#e4b759':'#8caca9');
        p.box(x,.10,.68,.28,.048,.20,ink);
        if(h>.001){
          p.box(x,.09+h/2,0,.55,h,.86,'#848983');
          p.box(x,.09+h,0,.72,.104,1.29,'#a69980');
        }
      }
    }
    if(truss){
      for(const z of [-.69,.69]){
        p.beam([-3.28,deck+.02,z],[3.28,deck+.02,z],.104,'#465e6b');
        p.beam([-3,2.55,z],[3,2.55,z],.126,'#526f7d');
        for(const x of [-3,-1,1,3])p.beam([x,deck,z],[x,2.55,z],.112,'#64808a');
        for(const [i,x] of xs.entries())for(let j=0;j<2;j++){
          const f=amount(i,j);if(!f)continue;
          const dir=j?-1:1,side=x-dir;
          p.beam([side,deck,z],[side+dir*2*f,deck+1.24*f,z],.14,j?'#3f8298':'#b37042');
        }
      }
      for(const [i,x] of xs.entries()){
        p.box(x,1.02,.75,.67,.39,.077,i===m.cursor?'#836b48':'#3d5363');
        const dir=marks[i]===1?1:-1;
        p.beam([x-.20*dir,.90,.805],[x+.20*dir,1.14,.805],.066,'#ffda70');
      }
    }
    if(suspension){
      const cable=x=>2.11+1.38*(x/tower)**2;
      for(const s of [-1,1]){
        for(const z of [-.69,.69])p.box(s*tower,1.75,z,.23,3.5,.24,'#c19a67');
        p.box(s*tower,3.19,0,.25,.17,1.58,'#836b51');
        p.box(s*4.05,1.32,0,.47,.22,1.67,'#59666b');
        p.box(s*4.05,1.46,.75,.28,.07,.20,(s<0?m.cursor===0:m.cursor===last)?'#ffda79':'#c7a66d');
      }
      for(const z of [-.69,.69]){
        const color=anchors()===2?'#e2bb77':'#79929b';
        for(let n=0;n<20;n++){
          const a=tower*(n/10-1),b=a+tower/10;
          p.beam([a,cable(a),z],[b,cable(b),z],.107,color);
        }
        for(const i of [0,last]){
          const x=xs[i],s=Math.sign(x),f=amount(i);
          if(f>0)p.beam([s*tower,cable(tower),z],[s*tower+(x-s*tower)*f,cable(tower)-(cable(tower)-1.46)*f,z],
            .109,'#dfb671');
        }
        for(let i=1;i<last;i++){
          const x=xs[i],top=cable(x),f=amount(i);
          if(f>0)p.beam([x,top,z],[x,top-(top-road(x))*f,z],.079,'#e1c38b');
          p.box(x,road(x)+.02,z,.21,.08,.16,i===m.cursor?'#ffe18a':'#a6ad9b');
        }
      }
    }
    const y=road(car);
    p.kart(car,y,0,'#b7593f');
    if(level)p.crate(car-.35,y+.26,0,suspension?.34:.31,'#c3904c');
    p.flag(3.96,1.22,-1.15);
  };
  return m;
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
  const trackTurns=rot.slice();
  const connections=id=>switches.has(id)?(rot[id]%2?ports[id]:[1,3]):ports[id].map(d=>(d+rot[id])%4);
  Object.assign(m,{cursor:level===0?5:4,run:null,travel:0,parked:{x:-3.96,z:0,angle:0}});
  let lastRun=null,returning=null;
  m.served=0;m.routeLength=0;
  m.objective=['Join the tracks so the train reaches the flag.','Pick up the crate, then reach the flag.','Pick up both crates, then reach the flag.'][level];
  m.notice=level?'Tap a gold lever to switch tracks.':'Tap the gold track to turn it.';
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
    const entry=i?dir(id,run.steps[i-1]):3,exit=run.exits[i];
    const a=directions[entry],b=directions[exit],center=pos(id),f=Math.min(1,t-i),v=1-f;
    return {x:center[0]+.875*(v*v*a[0]+f*f*b[0]),z:center[1]+.875*(v*v*a[1]+f*f*b[1]),
      angle:Math.atan2(v*a[1]-f*b[1],-v*a[0]+f*b[0])};
  }
  m.input=k=>{
    if(m.run)return;
    const d=dirIndex(k),x=m.cursor%cols,z=Math.floor(m.cursor/cols);
    if(d>=0){m.cursor=clip(x+directions[d][0],0,3)+cols*(level?clip(z+directions[d][1],0,2):1);return;}
    if(k==='act'){
      rot[m.cursor]++;m.animating=!m.reducedMotion;
      m.notice=switches.has(m.cursor)?(rot[m.cursor]%2?'The lever points toward the crates.':'The lever points along the main track.'):'Track turned. Do both ends line up?';
    }
    if(k==='test'){
      let id=4,entry=3;const steps=[],routeExits=[],seen=new Set();let success=false;
      while(!seen.has(id)){
        const exits=connections(id);
        if(!exits.includes(entry))break;
        steps.push(id);seen.add(id);
        const out=exits.find(n=>n!==entry),[dx,dz]=directions[out],nx=id%4+dx,nz=Math.floor(id/4)+dz;
        routeExits.push(out);
        if(id===7&&out===1){success=true;break;}
        if(nx<0||nx>=4||nz<0||nz>=3)break;
        id=nz*cols+nx;entry=(out+2)%4;
      }
      if(lastRun&&!m.reducedMotion)returning={run:lastRun,travel:m.travel,duration:clip(m.travel*.15,.22,1),time:0};
      m.run={steps,exits:routeExits,success,breakTile:id};m.travel=0;m.served=0;m.notice='Watch where the train goes.';
    }
  };
  m.step=dt=>{
    m.animating=false;
    for(let i=0;i<trackTurns.length;i++){
      const to=switches.has(i)?rot[i]%2:rot[i],difference=to-trackTurns[i];
      if(m.reducedMotion||Math.abs(difference)<.005)trackTurns[i]=to;
      else{trackTurns[i]+=difference*(1-Math.exp(-10*dt));m.animating=true;}
    }
    if(!m.run)return;
    if(returning){
      const step=m.reducedMotion?0:Math.min(dt,returning.duration-returning.time);
      returning.time+=step;
      if(!m.reducedMotion&&returning.time<returning.duration)return;
      returning=null;dt-=step;
    }
    const run=m.run,duration=.5+run.steps.length+(run.success?.5:0);
    m.travel=Math.min(duration,m.travel+dt*2.2);
    const count=sidings.filter(id=>{const index=run.steps.indexOf(id);return index>=0&&m.travel>=index+1;}).length;
    if(count>m.served){m.served=count;m.notice='Picked up crate '+count+' of '+sidings.length+'.';}
    if(m.travel<duration)return;
    m.parked=trainPose(run,duration);lastRun=run;m.run=null;
    if(run.success&&m.served===sidings.length){m.routeLength=run.steps.length;m.point(level?'Every crate made it to the flag.':'The train made it to the flag.');}
    else if(run.success){m.notice='The train missed a crate. Try the track with the lever.';}
    else{m.cursor=run.breakTile;m.notice='The track ends here. Turn the gold tile, then try again.';}
  };
  m.read=()=>['Track tile',switches.has(m.cursor)?(rot[m.cursor]%2?'Crate track':'Main track'):['Top','Middle','Bottom'][Math.floor(m.cursor/4)]+' row, tile '+(m.cursor%4+1),level?'Crates picked up':'Station',level?m.served+' of '+sidings.length:'Finish flag'];
  m.draw=p=>{
    p.base(9,6.2,['#a8c899','#c3aa82','#93a6a3'][level],['#8fa087','#a88a69','#738b8d'][level]);
    const run=returning?.run||m.run||lastRun;
    const fraction=returning?returning.time/returning.duration:0;
    const travel=returning?returning.travel*(1-fraction*fraction*(3-2*fraction)):m.travel;
    const pose=m.run?trainPose(run,travel):m.parked;
    const rear=[pose.x-.82*Math.cos(pose.angle),pose.z+.82*Math.sin(pose.angle)];
    const pickupOrder=run?run.steps.filter(id=>sidings.includes(id)):[];
    for(let i=0;i<12;i++){if(!level&&(i<4||i>7))continue;const [x,z]=pos(i);
      const isSwitch=switches.has(i),turn=m.reducedMotion?(isSwitch?rot[i]%2:rot[i]):trackTurns[i];
      p.box(x,.09,z,1.68,.16,1.68,i===m.cursor?palette.gold:'#d6c7a5');
      if(isSwitch){
        p.box(x-.56,.20,z+.56,.37,.08,.25,'#526674');
        const tip=x-.56+(turn-.5)*.26;
        p.beam([x-.56,.23,z+.56],[tip,.47,z+.56],.06,'#526674');
        p.ball(tip,.47,z+.56,.15,.15,.15,'#f5b437');
      }
      if(sidings.includes(i)){
        p.box(x+.50,.22,z-.5,.63,.15,.63,'#547c80');
        const index=run?.steps.indexOf(i)??-1;
        let lift=index<0?0:clip((travel-index-.62)/.38,0,1);
        if(m.reducedMotion)lift=Math.floor(lift);
        const fromX=x+.50,fromZ=z-.50,height=.4+.36*Math.max(0,pickupOrder.indexOf(i));
        p.crate(fromX+(rear[0]-fromX)*lift,.30+(height-.30)*lift+Math.sin(lift*Math.PI)*.78,fromZ+(rear[1]-fromZ)*lift,.36,'#b7673e');
      }
      // Ordinary track cassettes rotate. A switch throws its blades between
      // routes, keeping a shared approach still whenever it has one.
      const main=ports[i][0]===3||ports[i][1]===1?[3,1]:[1,3];
      const ends=ports[i].map((port,n)=>{
        const bend=((port-main[n]+6)%4)-2;
        const angle=(isSwitch?main[n]+bend*turn:port+turn)*Math.PI/2;
        return [Math.sin(angle),-Math.cos(angle)];
      });
      const [a,b]=ends;
      // Rails and sleepers follow the same bend as the train.
      const track=(f,side=0)=>{
        const v=1-f,dx=-v*a[0]+f*b[0],dz=-v*a[1]+f*b[1],len=Math.hypot(dx,dz)||1;
        return [x+.875*(v*v*a[0]+f*f*b[0])+dz/len*side,.235,z+.875*(v*v*a[1]+f*f*b[1])-dx/len*side];
      };
      for(let j=0;j<5;j++){
        const f=(j+.5)/5,tieA=track(f,-.30),tieB=track(f,.30);tieA[1]=tieB[1]=.19;
        p.beam(tieA,tieB,.095,'#947151');
        for(const side of [-.17,.17])p.beam(track(j/5,side),track((j+1)/5,side),.10,'#243641');
      }
    }
    for(const side of [-1,1]){
      for(const z of [-.17,.17])p.beam([side*3.5,.235,z],[side*4.38,.235,z],.065,'#243641');
      for(const x of [3.65,3.98,4.31])p.box(side*x,.19,0,.095,.095,.62,'#947151');
    }
    p.flag(4.22,.45,-.62,'#e56325');p.tree(-3.92,-1.95,.86);
    if(level)for(const id of sidings){
      const [x,z]=pos(id);
      p.box(x+.50,.194,z-.50,.69,.06,.69,'#647e83');
      for(const side of [-1,1])p.box(x+.50+side*.32,.25,z-.5,.035,.15,.73,'#d9ae62');
    }
    if(level===2){
      for(const x of [-.7,.7])p.box(x,.47,-3,.10,.92,.10,'#586d75');
      p.box(0,.95,-3,1.53,.12,.16,'#ad8a60');
      for(const x of [-.50,0,.50])p.box(x,.94,-2.91,.18,.088,.033,'#ebc877');
    }
    p.box(3.91,.18,-1.78,1.03,.36,1.55,'#c2ad85');
    p.box(3.91,.62,-1.78,.79,.72,1.18,'#eac681');
    for(const side of [-1,1])p.box(3.91+side*.25,1.05,-1.78,.6,.09,1.43,'#a35541',0,0,-side*.33);
    p.box(3.91,.65,-1.18,.31,.48,.035,'#627e7c');p.box(3.5,.72,-1.78,.035,.29,.49,'#698b94');
    const {x,z,angle:ang}=pose,cs=Math.cos(ang),sn=Math.sin(ang);
    const part=(kind,dx,y,dz,w,h,d,c,rx=0,rz=0)=>p[kind](x+dx*cs+dz*sn,y,z-dx*sn+dz*cs,w,h,d,c,rx,ang,rz);
    part('box',0,.46,0,1.18,.21,.62,'#873f36');part('box',-.34,.77,0,.49,.56,.58,'#c45e44');
    part('box',-.34,.89,.303,.23,.2,.025,'#b6d6d0');part('box',-.34,.89,-.303,.23,.2,.025,'#b6d6d0');
    part('box',-.34,1.09,0,.65,.11,.76,'#405964');part('drum',.17,.74,0,.48,.67,.48,'#24687a',0,Math.PI/2);
    part('drum',.32,1.02,0,.18,.29,.18,'#384951');part('drum',.32,1.19,0,.29,.1,.29,'#354852');
    part('ball',.53,.76,0,.13,.22,.22,'#ffdc83');
    if(sidings.length)part('box',-.82,.34,0,.58,.12,.56,'#7f5c43');
    for(const dx of [-.42,-.06,.33])for(const dz of [-.32,.32])part('ball',dx,.365,dz,.29,.29,.14,'#283c48');

  };return m;
}
function marble(level){
  const stops=[[],[[-2.6,-1.65]],[[.75,1.52],[.35,-1.7]]][level].concat([[3.1,-1.82]]);
  const m=round(stops.length,level?'rings':'ring'),holes=[[-.6,.75],[1.65,-.45],[-1.2,-1.4],[2.85,1.35]].slice(0,2+level);
  const bumpers=[[],[],[[-.85,-.18],[1.51,.78]]][level];
  const resistance=[1.9,1.38,.98][level],limit=[1.65,1.2,.9][level];
  Object.assign(m,{x:-3.15,z:1.8,vx:0,vz:0,tiltX:0,tiltZ:0});
  m.objective=['Roll into the gold ring and slow down.','This board is slippery. Slow down inside both rings.',
    'Roll around the bumpers. Slow down inside all three rings.'][level];
  let pocket=null,rollX=0,rollZ=0;
  const flags=stops.map(()=>0);
  const raiseFlags=dt=>flags.forEach((v,i)=>{if(i<m.score)flags[i]=Math.min(1,v+dt*3.5);});
  function capture([x,z],fell){
    m.settleFor=fell ? .68 : .32;
    pocket={x,z,fromX:m.x,fromZ:m.z,fell,time:0};
    if(m.reducedMotion)m.settle(m.settleFor);
  }
  function tilt(x,z,dt){
    const response=1-Math.exp(-11*dt);
    m.tiltX=m.reducedMotion?0:m.tiltX+(x-m.tiltX)*response;
    m.tiltZ=m.reducedMotion?0:m.tiltZ+(z-m.tiltZ)*response;
  }
  m.settle=dt=>{
    if(!pocket)return;
    tilt(0,0,dt);
    pocket.time=Math.min(m.settleFor,pocket.time+dt);
    const t=Math.min(1,pocket.time/(pocket.fell ? .37 : .32)),roll=1-(1-t)**2;
    moveBall(pocket.fromX+(pocket.x-pocket.fromX)*roll,pocket.fromZ+(pocket.z-pocket.fromZ)*roll);
    raiseFlags(dt);
  };
  function moveBall(x,z){
    rollX+=(z-m.z)/.29;rollZ-=(x-m.x)/.29;
    m.x=x;m.z=z;
  }
  m.step=(dt,k)=>{
    if(m.ended)return;
    raiseFlags(dt);
    tilt(axis(k,'up','down'),-axis(k,'left','right'),dt);
    const drag=Math.exp(-resistance*dt);m.vx=(m.vx+axis(k,'left','right')*6.4*dt)*drag;m.vz=(m.vz+axis(k,'up','down')*6.4*dt)*drag;
    let nextX=m.x+m.vx*dt,nextZ=m.z+m.vz*dt;
    for(const [x,z] of bumpers){
      const dx=nextX-x,dz=nextZ-z,distance=Math.hypot(dx,dz);
      if(distance>=.55||distance===0)continue;
      const nx=dx/distance,nz=dz/distance;
      const incoming=m.vx*nx+m.vz*nz;
      if(incoming<0){
        m.vx-=1.35*incoming*nx;m.vz-=1.35*incoming*nz;
        m.notice='That bumper turned the marble. Tilt around it.';
      }
      nextX=x+nx*.55;nextZ=z+nz*.55;
    }
    moveBall(clip(nextX,-3.65,3.65),clip(nextZ,-2.35,2.35));
    if(m.x!==nextX)m.vx=0;
    if(m.z!==nextZ)m.vz=0;
    const speed=Math.hypot(m.vx,m.vz);
    const hole=holes.find(([x,z])=>Math.hypot(x-m.x,z-m.z)<.4);
    if(hole){capture(hole,true);m.end(false,'The marble fell through. Tilt away from the hole earlier.');return;}
    const [x,z]=stops[m.score];
    if(Math.hypot(m.x-x,m.z-z)<.53){
      if(speed<=limit){
        m.point('You caught the ring. Roll toward the next one.');
        if(m.won){
          capture([x,z],false);
          m.notice='The cup caught the marble.';
          m.takeaway='Tilting back slowed the marble enough for the cup to catch it.';
        }
      }else m.notice='Too fast! Tilt back to slow down.';
    }
  };
  m.read=()=>{
    const speed=Math.hypot(m.vx,m.vz);
    return ['Your marble',m.ended||speed<.04?'Still':speed<=limit?'Slow enough':'Too fast','Rings reached',m.score+' of '+m.goal];
  };
  m.draw=p=>{p.tilt((m.tiltX||0)*.09,(m.tiltZ||0)*.09);
    const [top,trim]=[['#dfbb80','#a87f57'],['#91b1a5','#456e6a'],['#91a9bd','#394e63']][level];
    p.base(8.15,5.45,top,trim);
    for(const x of [-4,4])p.box(x,.18,0,.14,.36,5.44,trim);
    for(const z of [-2.64,2.64])p.box(0,.18,z,7.94,.36,.14,trim);
    if(level===1)for(let i=-3;i<=3;i++)p.box(i,.013,0,.021,.014,5.1,'#b8cbc1');
    for(const [x,z] of bumpers){
      p.drum(x,.055,z,.62,.11,.62,'#4a5d68');
      p.drum(x,.23,z,.51,.35,.51,'#bd613e');
      p.drum(x,.41,z,.51,.06,.51,'#ead0a0');
    }
    for(const [x,z] of holes){p.drum(x,.015,z,.96,.03,.96,'#825f4f');p.drum(x,.034,z,.78,.018,.78,'#38454b');}
    stops.forEach(([x,z],i)=>{
      const color=i===m.score?palette.gold:i<m.score?palette.mint:'#ad966f';
      p.drum(x,.022,z,1.13,.04,1.13,color);p.drum(x,.047,z,.78,.025,.78,'#957441');
      if(i===m.score)p.ring(x,.072,z,1.33,1.33,.32,color,-Math.PI/2);
      const lift=m.reducedMotion?Number(i<m.score):flags[i];
      const poleX=x+.52;
      p.drum(poleX,.1,z,.17,.19,.17,'#6e6b62');
      if(lift>0){
        p.box(poleX,.12+.32*lift,z,.055,.64*lift,.055,'#536767');
        p.box(poleX+.13,.13+.58*lift,z,.29,.18*lift,.06,palette.mint);
      }
    });
    const coastX=clip(m.x+m.vx/resistance,-3.65,3.65),coastZ=clip(m.z+m.vz/resistance,-2.35,2.35);
    if(!pocket&&Math.hypot(coastX-m.x,coastZ-m.z)>.35)p.ring(coastX,.09,coastZ,.37,.37,.35,'#245c70',-Math.PI/2);
    const time=pocket?.time??0,drop=pocket?.fell ? 3.9*Math.max(0,time-.12)**2 : time*.25;
    if(drop<.6){
      const y=.31-drop;
      p.ball(m.x,y,m.z,.58,.58,.58,'#609fb6');
      p.ring(m.x,y,m.z,.61,.61,.5,'#f5df9a',m.reducedMotion?.62:rollX+.62,.48,m.reducedMotion?0:rollZ);
    }
  };return m;
}
function garden(level){
  const m=round(1,'garden'),caps=[[3,5],[3,5],[4,7]][level],target=[2,4,5][level];
  const supply=[Infinity,11,13][level];
  Object.assign(m,{jugs:[0,0],display:[0,0],cursor:1,drawn:0,
    objective:'Measure '+target+' L in either jug'+(level?' from a '+supply+' L rain tank.':'.')});
  let flow=null,bloom=0,drawnVolume=0,flowSpeed=1;
  const pending=[];
  const startFlow=(kind,source,from)=>{
    if(m.reducedMotion){flow=null;pending.length=0;drawnVolume=m.drawn;m.display=m.jugs.slice();return;}
    const action={kind,source,from,to:m.jugs.slice(),drawn:m.drawn,time:0};
    if(flow)pending.push(action);else flow=action;
    // Finish every accepted transfer in order, even when several buttons are tapped together.
    flowSpeed=Math.max(1,(.84*(1+pending.length)-flow.time)/.90);
  };
  m.input=k=>{
    if(k==='left'||k==='right'){m.cursor=k==='left'?0:1;return;}
    const i=m.cursor,j=1-i;
    const before=m.jugs.slice();
    if(k==='act'){
      if(m.jugs[i]===caps[i]){m.notice='Already full.';return;}
      const added=caps[i]-m.jugs[i];
      if(m.drawn+added>supply){
        startFlow('dry',i,before);m.settleFor=.92;
        m.end(false,'That fill needs '+added+' L. Only '+(supply-m.drawn)+' L remains in the rain tank.');return;
      }
      m.drawn+=added;
      m.jugs[i]=caps[i];m.notice='Jug filled.';
      startFlow('fill',i,before);
    }else if(k==='test'){
      if(!m.jugs[i]){m.notice='This jug is empty.';return;}
      const n=Math.min(m.jugs[i],caps[j]-m.jugs[j]);
      if(!n){m.notice='The other jug is full.';return;}
      m.jugs[i]-=n;m.jugs[j]+=n;m.notice='Poured '+n+(n===1?' litre.':' litres.');
      startFlow('pour',i,before);
    }else if(k==='down'){
      if(!m.jugs[i]){m.notice='Already empty.';return;}
      m.jugs[i]=0;m.notice='Jug emptied.';
      startFlow('drain',i,before);
    }else return;
    if(level)m.notice+=' Tank has '+(supply-m.drawn)+' L left.';
    if(m.jugs.includes(target)){
      const transferred=before[i]-m.jugs[i];
      m.takeaway=m.jugs[i]===target
        ?'The other jug had room for '+transferred+' L. Pouring that much from '+before[i]+' L left exactly '+target+' L.'
        :'You added '+transferred+' L to '+before[j]+' L to measure '+target+' L for the seedlings.';
      m.settleFor=1.55;m.point('Garden watered with exactly '+target+' L.');
    }
  };
  m.step=m.settle=dt=>{
    if(m.reducedMotion){flow=null;pending.length=0;}
    let advance=dt*flowSpeed;
    while(flow&&advance>=.84-flow.time){
      advance-=.84-flow.time;flow=pending.shift()||null;
    }
    if(flow){
      flow.time+=advance;
      const mix=clip((flow.time-(flow.kind==='fill'?.10:.18))/.43,0,1);
      m.display=flow.from.map((v,i)=>v+(flow.to[i]-v)*mix);
      const added=flow.kind==='fill'?flow.to[flow.source]-flow.from[flow.source]:0;
      drawnVolume=flow.drawn-added*(1-mix);
    }else{m.display=m.jugs.slice();drawnVolume=m.drawn;}
    if(m.won&&!pending.length&&(!flow||flow.time>.2))bloom=m.reducedMotion?1:Math.min(1,bloom+dt/.66);
  };
  m.progressLabel=()=>{
    if(m.won)return target+' liters measured';
    if(!level){const total=m.jugs[0]+m.jugs[1];return total+(total===1?' liter':' liters')+' in your jugs';}
    const left=supply-m.drawn;return 'Tank · '+left+(left===1?' liter':' liters')+' left';
  };
  m.read=()=>[m.cursor===0?'Left jug · picked':'Left jug',m.jugs[0]+' of '+caps[0]+' liters',m.cursor===1?'Right jug · picked':'Right jug',m.jugs[1]+' of '+caps[1]+' liters'];
  m.draw=p=>{
    p.base(8.5,5.6,['#aacb94','#a2b5a1','#a2aa8b'][level],['#9b9b77','#788d82','#7e8270'][level]);
    if(!level){
      for(let i=0;i<6;i++)p.box(-3.63,.17,i*.54-1.48,.08,.31,.07,'#b99869');
      p.box(-3.63,.23,-.13,.065,.095,2.85,'#c7ac79');
    }else if(level===2){
      // The taller containers sit at a bench inside a greenhouse frame.
      for(const x of [-3.84,3.84]){
        p.beam([x,.04,-2.33],[x,2.39,-2.33],.09,'#6b8777');
        p.beam([x,2.39,-2.33],[0,3.28,-2.33],.09,'#6b8777');
      }
      for(const y of [.32,1.32,2.33])p.beam([-3.84,y,-2.33],[3.84,y,-2.33],.064,'#87a386');
      p.box(0,.095,-1.88,4.8,.17,.92,'#745b45');
    }
    if(level){
      const remaining=(supply-drawnVolume)/supply,x=-3.06,z=-1.55,h=1.6;
      p.drum(x,.16,z,1.08,.25,1.08,'#666f69');
      if(remaining>.001)p.drum(x,.29+h*remaining/2,z,.91,h*remaining,.91,'#68b6c8');
      for(const dx of [-.49,.49])p.box(x+dx,1.05,z,.08,h,.11,'#8d9486');
      p.drum(x,1.9,z,1.13,.13,1.13,'#788a7d');
      p.beam([x,.24,z],[x,.24,-.41],.11,'#72847c');p.beam([x,.24,-.41],[-1.57,.24,-.41],.11,'#72847c');
    }
    p.box(0,.08,.56,.94,.09,1.05,'#616e69');
    for(let n=-2;n<=2;n++)p.box(n*.15,.14,.56,.045,.06,.83,'#abb4a5');
    p.beam([-1.5,.18,-.88],[1.5,.18,-.88],.13,'#718880');
    for(let i=0;i<2;i++){
      const x=i?1.5:-1.5,h=caps[i]*.34+.35,f=m.display[i]*.34;
      const active=flow?.source===i,kind=active?flow.kind:'',t=active?flow.time:0;
      const lifting=kind==='pour'||kind==='drain',dir=i?-1:1;
      const grip=lifting?Math.min(1,t/.21,(.84-t)/.22):0;
      const tilt=-dir*.55*grip,destinationHeight=kind==='pour'?caps[1-i]*.34+.73:.16;
      const lift=grip*Math.max(.74,destinationHeight-h*.78+.74);
      const shiftX=dir*.66*grip,shiftZ=(kind==='drain'?.42:0)*grip;
      const pos=(dx,y,z)=>[x+shiftX+dx*Math.cos(tilt)-y*Math.sin(tilt),
        lift+.27+dx*Math.sin(tilt)+y*Math.cos(tilt),shiftZ+z];
      const rim=h+.03,tapHeight=rim+.93;
      p.beam([x,.18,-.88],[x,tapHeight,-.88],.14,'#718880');
      p.beam([x,tapHeight,-.88],[x,tapHeight,-.13],.14,'#718880');
      p.drum(x,tapHeight-.08,-.13,.2,.18,.2,kind==='dry'?'#be6447':'#677c76');
      p.drum(x,.12,0,2.12,.21,2.12,i===m.cursor?palette.gold:'#b7a180');
      p.drum(...pos(0,0,0),1.66,.21,1.66,'#b87955',0,0,tilt);
      // Open measurement cages make the water and the one-litre marks visible.
      for(const dx of [-.76,.76])p.box(...pos(dx,h/2+.02,0),.1,h,.14,'#966d55',0,0,tilt);
      for(let n=1;n<=caps[i];n++)p.box(...pos(.63,.05+n*.34,.09),.32,.045,.06,'#534e43',0,0,tilt);
      for(let n=0;n<12;n++){
        const a=n*Math.PI/6,b=(n+1)*Math.PI/6;
        p.beam(pos(.79*Math.cos(a),rim,.79*Math.sin(a)),pos(.79*Math.cos(b),rim,.79*Math.sin(b)),.105,'#d6a36e');
      }
      if(f>.012)p.drum(...pos(0,.08+f/2,0),1.45,f,1.45,'#62b9cd',0,0,tilt);
      if(active){
        const fill=kind==='fill'||kind==='dry';
        const origin=fill?[x,tapHeight-.19,-.13]:pos(dir*.77,rim,.02);
        const endX=fill?x:kind==='drain'?0:-x,endZ=kind==='drain'?.56:0;
        const endY=fill?.36+f:kind==='drain'?.17:.37+m.display[1-i]*.34;
        const travel=.33,elapsed=t-(fill?0:.15);
        const path=u=>[origin[0]+(endX-origin[0])*u,origin[1]+(endY-origin[1])*u*u,origin[2]+(endZ-origin[2])*u];
        const head=clip(elapsed/travel,0,1),tail=clip((elapsed-.35)/travel,0,1);
        if(kind!=='dry'&&head>tail){
          for(let n=0;n<4;n++)p.beam(path(tail+(head-tail)*n/4),path(tail+(head-tail)*(n+1)/4),.11,'#2e87a4');
        }
        for(let n=0;n<(kind==='dry'?2:10);n++){
          const u=(elapsed-n*.043)/travel;
          if(u<0||u>1)continue;
          p.ball(...path(u),.13,.19,.13,'#338da9');
        }
      }
    }
    for(let i=0;i<5;i++){
      const x=i*.86-1.7,z=-1.9;p.drum(x,.16,z,.57,.32,.57,'#b66f52');
      const growth=clip((bloom-.31-i*.045)*2.5,0,1),top=.75+growth*.43;
      p.beam([x,.32,z],[x,top,z],.085,'#599265');p.ball(x-.1,.57+growth*.19,z,.36,.17,.19,'#85b86e');
      if(growth>.01)p.ball(x,top+.06,z,.35*growth,.33*growth,.32*growth,palette.gold);
    }
  };return m;
}
function creek(level){
  const bottle='bottle',can='can';
  const setup=[
    {waves:[[bottle,bottle,bottle]],gates:[[2,1,0]],baskets:[[1,bottle,3]]},
    {waves:[[bottle,can,bottle,can,bottle,can]],gates:[[2,0,1,true],[1,1,0],[2,1,0],[3,2,-1]],baskets:[[0,bottle,3],[4,can,3]]},
    {waves:[[bottle,can,bottle],[can,bottle,can,bottle]],gates:[[2,0,-1,true],[1,1,-1],[2,1,0],[3,2,0]],baskets:[[0,bottle,2],[2,bottle,2],[4,can,3]]}
  ][level];
  const rows=[-1.58,-.10,1.28],pitch=1.45,inlet=-2.88,outlet=2.70,spacing=.53;
  const xFor=lane=>(lane-2)*pitch;
  const m=round(setup.waves.flat().length,'pieces caught');
  const gates=setup.gates.map(([lane,row,dir,screen])=>({lane,row,dir,screen,visual:dir}));
  const baskets=setup.baskets.map(([lane,kind,capacity])=>({lane,kind,capacity,items:[],saved:[],flash:0,warning:false}));
  let batch=[],wave=0,flowTime=0;
  m.cursor=0;m.testing=false;
  m.objective=[
    'Send three bottles into the bottle basket.',
    'Sort bottles and cans into their own baskets.',
    'Catch both storm waves. Move a gate when a basket fills.'
  ][level];
  m.notice='Tap a gate to turn it. Then let the litter go.';
  const direction=dir=>dir<0?'left':dir>0?'right':'straight';
  const title=kind=>kind===bottle?'Bottle':'Can';
  const bankName=lane=>lane<2?'Left':lane>2?'Right':'Middle';
  m.practicePoint=()=>[xFor(gates[m.cursor].lane),.15,rows[gates[m.cursor].row]-.38];
  function resetBatch(){
    batch=setup.waves[wave].map((kind,i)=>({kind,i,lane:2,x:0,z:inlet,wait:i*spacing,row:0,arrival:0,done:false}));
    for(const n of baskets){n.items=n.saved.slice();n.flash=0;n.warning=false;}
    m.score=baskets.reduce((total,n)=>total+n.items.length,0);
    flowTime=0;
  }
  m.selectGate=(x,z)=>{
    let best=-1,distance=.70;
    for(const [i,g] of gates.entries()){
      const a=x-xFor(g.lane),b=z-rows[g.row]+.38,dx=g.visual*.87,dz=.65;
      const u=clip((a*dx+b*dz)/(dx*dx+dz*dz),0,1);
      const d=Math.hypot(a-dx*u,b-dz*u);
      if(d<distance){best=i;distance=d;}
    }
    if(best<0)return false;
    m.cursor=best;return true;
  };
  m.input=k=>{
    if(m.ended)return;
    if(k==='left'||k==='right'){
      m.cursor=(m.cursor+gates.length+(k==='right'?1:-1))%gates.length;return;
    }
    if(k==='act'){
      const gate=gates[m.cursor];
      gate.dir=gate.screen?-gate.dir:gate.dir===0?-1:gate.dir===-1?1:0;
      if(m.reducedMotion)gate.visual=gate.dir;
      m.notice=gate.screen?'Bottles go '+direction(gate.dir)+'. Cans go straight.':
        'This gate sends litter '+direction(gate.dir)+'.';
      return;
    }
    if(k!=='test'||m.testing)return;
    resetBatch();m.testing=true;m.phaseLabel=level===2?'Storm wave '+(wave+1):'Litter on the move';
    m.notice='Watch where the litter goes.';
  };
  m.settle=dt=>{
    for(const g of gates)g.visual=m.reducedMotion?g.dir:g.visual+(g.dir-g.visual)*(1-Math.exp(-11*dt));
    for(const n of baskets){
      n.flash=Math.max(0,n.flash-dt);
      for(const b of n.items)b.arrival=m.reducedMotion?1:Math.min(1,b.arrival+dt*2.8);
    }
    for(const b of batch)if(b.done&&b.error)b.arrival=m.reducedMotion?1:Math.min(1,b.arrival+dt*2.5);
  };
  function receive(b){
    b.done=true;b.x=xFor(b.lane);b.z=outlet;
    const net=baskets.find(n=>n.lane===b.lane);
    if(net)net.flash=.65;
    if(!net)b.error='missed';
    else if(net.kind!==b.kind)b.error='wrong';
    else if(net.items.length>=net.capacity)b.error='full';
    else{net.items.push(b);m.score++;}
    if(net&&b.error)net.warning=true;
    if(m.reducedMotion)b.arrival=1;
  }
  m.step=dt=>{
    m.settle(dt);
    if(!m.testing)return;
    flowTime+=dt;
    const speed=[1.95,2.37,2.70][level]+(level===2?.26*Math.sin(flowTime*3.3):0);
    for(const b of batch){
      if(b.done||flowTime<b.wait)continue;
      b.z=Math.min(outlet,b.z+speed*dt);
      while(b.row<rows.length&&b.z>=rows[b.row]-.40){
        const row=b.row++,gate=gates.find(g=>g.lane===b.lane&&g.row===row);
        const target=gate&&(!gate.screen||b.kind===bottle)?clip(b.lane+gate.dir,0,4):b.lane;
        b.turn={start:rows[row]-.40,end:rows[row]+.47,from:xFor(b.lane),to:xFor(target)};
        b.lane=target;
      }
      if(b.turn){
        const {start,end,from,to}=b.turn,u=clip((b.z-start)/(end-start),0,1);
        b.x=from+(to-from)*u*u*(3-2*u);
      }
      if(b.z===outlet)receive(b);
    }
    if(batch.some(b=>!b.done))return;
    m.testing=false;
    const miss=batch.find(b=>b.error);
    if(miss){
      m.phaseLabel=level===2?'Retry wave '+(wave+1):'Try again';
      m.notice=miss.error==='full'?bankName(miss.lane)+' basket is full. Send those bottles to another basket.':
        miss.error==='wrong'?title(miss.kind)+' in the wrong basket. Follow its path back to a gate.':
        title(miss.kind)+' missed the basket. Turn a gate and try again.';
      return;
    }
    if(wave+1<setup.waves.length){
      for(const n of baskets)n.saved=n.items.slice();
      wave++;resetBatch();m.phaseLabel='Ready for wave '+(wave+1);
      m.notice='First wave caught! Check which baskets have room for the next wave.';
      return;
    }
    m.phaseLabel='Creek clean!';
    m.takeaway=[
      'The current pushed the bottles downstream. Your gate sent them sideways into the basket.',
      'The screen sent big bottles one way and let small cans go straight. The gates did the rest.',
      'Changing where the next wave went kept full baskets from spilling.'
    ][level];
    m.settleFor=.5;m.end(true,'Every piece of litter was caught!');
  };
  m.progressLabel=()=>m.score+' / '+m.goal+' caught';
  m.read=()=>{
    const gate=gates[m.cursor];
    return [gate.screen?'Sorting screen':'Gate '+(m.cursor+1),gate.screen?'Bottles '+direction(gate.dir)+' · Cans straight':
      'Points '+direction(gate.dir),'Baskets filled',baskets.map(n=>(level?bankName(n.lane)+' ':'')+n.items.length+'/'+n.capacity).join(' · ')];
  };
  m.draw=(p,t)=>{
    const water=[palette.water,'#5b9aa9','#477d92'][level];
    p.base(8.8,7.12,water,'#647f83');
    for(const x of [-4,4]){
      p.box(x,.15,0,.78,.30,7.08,['#829f75','#a18a69','#667d81'][level]);
      for(let i=0;i<6;i++){
        const z=-2.95+i*1.17;
        if(level)p.box(x,.31,z,.57,.17,.21,level===2?'#a2aca7':'#c4a97d');
        else if(i%2===0)p.ball(x,.24,z,.51,.26,.36,'#a3b588');
      }
    }
    if(level===2){
      for(const x of [-3.66,3.66]){
        p.box(x,.37,-3.1,.55,.56,.61,'#626f71');
        p.box(x,.68,-3.1,.72,.10,.68,'#b49e6f');
        p.ball(x,.78,-3.11,.17,.19,.17,'#f4c275');
      }
    }
    p.box(0,.16,-3.17,2.07,.27,.54,level===2?'#526974':'#7b8b79');
    for(const x of [-.93,.93])p.box(x,.34,-3.16,.15,.27,.58,'#c5ac6d');
    for(let lane=0;lane<5;lane++)for(let i=0;i<3;i++){
      const x=xFor(lane),z=(i*1.79+(m.reducedMotion?0:t*(level===2?.95:.54))+lane*.22)%5.37-2.6;
      p.beam([x-.105,.045,z-.14],[x,.045,z],.026,'#b4dcda');
      p.beam([x+.105,.045,z-.14],[x,.045,z],.026,'#b4dcda');
    }
    function litter(kind,x,y,z,scale=1,tilt=0){
      if(kind===bottle){
        p.drum(x,y,z,.32*scale,.43*scale,.32*scale,'#f5e9c1',0,0,tilt);
        p.drum(x,y,z,.33*scale,.14*scale,.33*scale,'#d2784d',0,0,tilt);
        p.drum(x-.23*scale*Math.sin(tilt),y+.245*scale*Math.cos(tilt),z,.155*scale,.11*scale,.155*scale,'#e8b95d',0,0,tilt);
      }else{
        p.drum(x,y-.049*scale,z,.32*scale,.28*scale,.32*scale,'#5591b0',0,0,tilt);
        p.drum(x,y+.095*scale,z,.33*scale,.06*scale,.33*scale,'#c8dad8',0,0,tilt);
        p.box(x,y+.134*scale,z,.109*scale,.025*scale,.060*scale,'#456373',0,0,tilt);
      }
    }
    for(const n of baskets){
      const x=xFor(n.lane),z=outlet+.29,color=n.kind===bottle?'#c88d53':'#568eaa';
      p.box(x,.115,z,1.22,.21,.99,'#546b6e');
      for(const dx of [-.59,.59])p.box(x+dx,.26,z,.075,.49,1.02,color);
      p.box(x,.27,z+.48,1.22,.43,.09,color);
      for(let i=0;i<5;i++)p.box(x+(i-2)*.17,.28,z+.425,.063,.275,.025,'#526269');
      p.box(x,.39,z+.50,1.22,.07,.19,n.warning?'#d56e54':n.flash?'#d8c281':'#9c9d80');
      const step=.86/n.capacity;
      for(let i=0;i<n.capacity;i++)
        p.box(x+(i-(n.capacity-1)/2)*step,.436,z+.48,step*.73,.035,.082,i<n.items.length?'#68bf91':'#e1cb94');
      litter(n.kind,x+.54,.62,z+.46,.80);
      for(const [i,b] of n.items.entries()){
        const u=b.arrival,dx=(i-(n.capacity-1)/2)*step;
        litter(b.kind,x+dx*u,.25+.20*Math.sin(Math.PI*u),outlet+(.33+(i%2)*.17)*u,.87);
      }
    }
    for(const [i,g] of gates.entries()){
      const x=xFor(g.lane),z=rows[g.row]-.38,dx=g.visual*.87;
      p.drum(x,.09,z,.53,.15,.53,i===m.cursor?'#f2c961':'#679296');
      p.drum(x,.24,z,.21,.38,.21,'#485b62');
      for(let j=0;j<4;j++){
        const a=j/4,b=(j+1)/4;
        p.beam([x+dx*a,.23,z+.65*a],[x+dx*b,.23,z+.65*b],g.screen?.22:.16,
          j%2?'#f0e4c6':g.screen?'#ac7355':'#d28d59');
      }
      if(g.screen){
        for(let j=0;j<3;j++)p.box(x+dx*(j+.5)/3,.35,z+.65*(j+.5)/3,.073,.25,.073,'#9e765e');
        p.beam([x,.095,z+.12],[x,.095,z+.72],.057,'#c4e2e4');
        for(const s of [-1,1])p.beam([x+s*.13,.095,z+.55],[x,.095,z+.72],.053,'#c4e2e4');
      }
    }
    for(const b of batch){
      if(b.done){
        if(b.error)litter(b.kind,b.x+(b.error==='missed'?0:.67*b.arrival),.25-.19*b.arrival,
          b.z+.65*b.arrival,1-.31*b.arrival,b.arrival*.7);
        continue;
      }
      if(b.z===inlet){
        if(m.testing&&b.wait<flowTime)continue;
        const offset=(b.i%3-1)*.47,z=inlet-.27-Math.floor(b.i/3)*.27;
        litter(b.kind,offset,.34,z,.84);
      }else{
        const bob=m.reducedMotion?0:.036*Math.sin(t*7+b.i);
        litter(b.kind,b.x,.26+bob,b.z,1,bob*3);
        if(!m.reducedMotion)for(const side of [-1,1])
          p.beam([b.x+side*.11,.061,b.z-.10],[b.x+side*.25,.061,b.z-.41],.043,'#bfe8e0');
      }
    }
  };
  resetBatch();return m;
}
function solarArray(level){
  const stages=[
    {charge:24,day:18,motor:0,clouds:[],top:'#adc594',side:'#8b9d80'},
    {charge:30,day:16,motor:.45,clouds:[[6,9]],top:'#a8adab',side:'#777f87'},
    {charge:26,day:16,motor:.85,clouds:[[2.8,6],[9,11.4]],top:'#c7ab86',side:'#967150'}
  ];
  const {charge,day:daylight,motor:turnCost,clouds,top,side}=stages[level];
  const m=round(charge,'J'),start=-1.05,end=1.05;
  const sunAngle=clock=>{
    const day=clip(clock/daylight,0,1);
    // The valley sun moves fastest around noon, between the two shade breaks.
    const travel=level===2?day+.105*Math.sin(2*Math.PI*day+Math.PI):day;
    return start+(end-start)*travel;
  };
  Object.assign(m,{angle:start,orbit:start,clock:0,charge:0,power:2.4,shade:false});
  m.objective=['Follow the sun. Fill the battery before dark.','Charge on the roof. A cloud will dim the light.','Catch the sunny breaks. The sun moves fastest near the middle.'][level];
  m.batteryPercent=()=>clip(Math.floor(100*m.charge/m.goal),0,100);
  m.progressLabel=()=>'Battery '+m.batteryPercent()+'% full';
  let baseline=0,motorEnergy=0,currentPhase=0,shutdown=0;
  m.settle=dt=>{shutdown=m.reducedMotion?1:Math.min(1,shutdown+dt/.72);};
  m.step=(dt,k)=>{
    dt=Math.min(dt,daylight-m.clock);m.clock+=dt;
    m.orbit=sunAngle(m.clock);
    const old=m.angle;
    m.angle=clip(old+axis(k,'left','right')*1.05*dt,-1.13,1.13);
    m.shade=clouds.some(([a,b])=>m.clock>=a&&m.clock<b);
    const available=m.shade?.84:2.4;
    m.power=available*Math.max(0,Math.cos(m.orbit-m.angle));
    currentPhase=(currentPhase+dt*m.power*.55)%1;
    baseline+=available*Math.max(0,Math.cos(m.orbit-start))*dt;
    const used=Math.abs(m.angle-old)*turnCost;motorEnergy+=used;
    m.charge=Math.max(0,m.charge+m.power*dt-used);
    m.score=Math.min(m.goal,Math.floor(m.charge));
    if(m.charge>=m.goal){
      m.takeaway='Your tracker stored '+m.goal+' J'+(level?' after '+motorEnergy.toFixed(1)+' J of motor work':'')+'. Left at its sunrise angle, it would have stored '+baseline.toFixed(1)+' J in the same light.';
      m.end(true,'The battery reached its energy target.');
    }else if(m.clock>=daylight)m.end(false,'Sunset with '+m.charge.toFixed(1)+' of '+m.goal+' J. '+(level?'Aim the panel at the sun and move only when needed.':'Tilt right with the sun to raise panel output.'));
    if(m.ended)m.settleFor=.72;
  };
  m.read=()=>{
    const seconds=Math.ceil(daylight-m.clock);
    const light=seconds===0&&!m.won?'Sunset':m.power<.2?'Almost none':m.shade?'Dim through clouds':m.power>=2?'Lots':m.power>=1?'Some':'A little';
    return ['Sunlight on panel',light,'Time left',seconds+(seconds===1?' second':' seconds')];
  };
  m.draw=p=>{
    p.base(8.9,5,top,side);
    if(!level){
      p.tree(-3.4,-1.35,.82);p.tree(3.67,-1.62,.64);
      for(let i=0;i<4;i++)p.box(-3.75+i*.44,.13,1.78,.06,.28,.06,'#9c8a68');
      p.box(-3.09,.21,1.78,1.38,.08,.058,'#c1a984');
    }else if(level===1){
      p.box(0,.19,-2.22,8.65,.39,.22,'#626d73');
      for(const x of [-4.17,4.17])p.box(x,.19,-.60,.20,.39,3.05,'#626d73');
      for(let i=0;i<7;i++)p.box(i*1.16-3.48,.016,-.16,.026,.02,3.7,'#879397');
      p.box(-3.19,.48,-1.25,1.08,.86,.80,'#939ea1');p.box(-3.19,.94,-1.25,1.21,.10,.88,'#52646f');
      for(let i=0;i<5;i++)p.box(-3.52+i*.16,.48,-.843,.048,.42,.025,'#637279');
    }else{
      for(const s of [-1,1])for(let i=0;i<3;i++){
        p.box(s*(3.90+i*.075),.28+i*.55,-1.57,1.18-i*.23,.56,1.48-i*.18,
          ['#ab7e5d','#ae8b6d','#b89977'][i]);
      }
      p.box(0,.027,-.94,5.1,.028,1.07,m.shade?'#856f6a':'#d4b993');
      p.box(-2.35,.09,1.65,1.47,.16,.64,'#7f765f');
      for(let i=0;i<4;i++)p.box(-2.86+i*.34,.18,1.65,.14,.034,.58,'#d6b979');
    }
    const x=Math.sin(m.orbit)*3.25;
    const sunset=m.ended&&!m.won?shutdown:0,y=(1.34+Math.cos(m.orbit)*3.25)*(1-sunset)+.22*sunset;
    p.ball(x,y,-.8,.85,.85,.85,'#ffc04f');
    for(let i=0;i<8;i++){const a=i*Math.PI/4,dx=Math.sin(a),dy=Math.cos(a);
      p.beam([x+dx*.53,y+dy*.53,-.8],[x+dx*.72,y+dy*.72,-.8],.075,'#ffc65c');}
    p.drum(0,.16,0,2.05,.3,1.6,'#879a90');p.drum(0,.75,0,.3,1.08,.3,'#626f78');
    const a=-m.angle,cy=1.34;
    p.box(0,cy,0,2.73,.14,1.66,m.power>1.9?'#68c4b2':'#416b86',0,0,a);
    p.beam([0,cy,0],[Math.sin(m.angle)*.79,cy+Math.cos(m.angle)*.79,0],.06,'#dfb658');
    for(const [begin,end] of clouds){
      if(m.clock<begin-2.25||m.clock>end+1.35)continue;
      const offset=m.clock<begin?clip((begin-m.clock)*2.1,0,4.3):m.clock>end?(end-m.clock)*2.1:0;
      const cloudX=clip(x+offset,-4.0,4.0);
      for(let i=-1;i<=1;i++)p.ball(cloudX+i*.37,y-.09+.16*(1-Math.abs(i)),-.18,
        level===2?.87:.79,.52,.42,m.shade?'#8a9ba5':'#b6c5c8');
    }
    for(let i=-2;i<=2;i++){const dx=i*.5;p.box(dx*Math.cos(a)-.09*Math.sin(a),cy+dx*Math.sin(a)+.09*Math.cos(a),0,.035,.023,1.62,'#c5dbd9',0,0,a);}
    for(const z of [-.48,0,.48])p.box(-.09*Math.sin(a),cy+.09*Math.cos(a),z,2.67,.026,.026,'#bbd5d9',0,0,a);
    // Rays follow the sun; the electrical contacts carry power from the fixed base to the battery.
    const light=(m.shade?.35:1)*(1-sunset);
    if(m.power>.12&&light>.05)for(const spot of [-.78,0,.78]){
      const dx=Math.sin(m.orbit),dy=Math.cos(m.orbit);
      const px=spot*Math.cos(a)-.15*Math.sin(a),py=cy+spot*Math.sin(a)+.15*Math.cos(a);
      const u=m.reducedMotion?.5:(m.clock*.88+(spot+1)*.27)%1;
      const distance=1.72*(1-u)-.42,tail=Math.max(0,distance),head=Math.min(1.30,distance+.42);
      if(head>tail+.002)p.beam([px+dx*tail,py+dy*tail,.32],[px+dx*head,py+dy*head,.32],
        .045+.042*light,m.shade?'#ded8ad':'#f5c954');
    }
    const cable=[[.31,.23,.73],[.89,.23,1.34],[1.66,.23,1.34],[2.45,.23,1.34]];
    for(let i=0;i<3;i++)p.beam(cable[i],cable[i+1],.102,'#606862');
    const finishRate=.72*m.power*.55;
    const drain=m.ended?finishRate*shutdown+(3-finishRate)*shutdown*shutdown:0;
    if(m.power>.12)for(let i=0;i<3;i++){
      const position=i+(m.reducedMotion?.5:currentPhase)+drain;
      if(position>=3)continue;
      const section=Math.floor(position),f=position-section,from=cable[section],to=cable[section+1];
      p.ball(from[0]+(to[0]-from[0])*f,.27,from[2]+(to[2]-from[2])*f,.17,.15,.17,'#ffce47');
    }
    p.box(3,.48,1.1,1.24,.95,.7,'#465961');for(let i=0;i<8;i++)p.box(2.48+i*.145,.5,1.47,.105,.51,.045,(i+1)*m.goal/8<=m.charge?'#91d6a0':'#647980');
    // The full-charge cutout visibly opens the contacts at the top of the pack.
    for(const tx of [2.72,3.23])p.drum(tx,1.02,1.1,.15,.14,.15,'#bd9b63');
    const cut=m.won?shutdown*1.04:0;
    p.beam([2.72,1.13,1.1],[2.72+.51*Math.cos(cut),1.13+.51*Math.sin(cut),1.1],.11,m.won?'#dabe75':'#76988f');
  };return m;
}
function fireflies(level){
  const keys=['left','up','right','down'],labels=['Left','Top','Right','Bottom'];
  const loc=[[-2.25,0],[0,-1.53],[2.25,0],[0,1.55]];
  const wiring=[[2,1,0,3],[1,2,0,3],[3,2,0,1]][level].slice();
  const budget=[Infinity,3,4][level],m=round(4,'verified');
  let selected=-1,swaps=0,probe=0,timer=0,firstFault=null,failedProbe=null;
  const terminals=[[-.69,0],[0,-.53],[.69,0],[0,.53]];
  const tested=Array(4).fill(null);
  const motions=Array(4).fill(null);
  let signals=[],beacon=0;
  function plug(i){
    const [x,z]=terminals[wiring[i]],motion=motions[i];
    const y=.57+(selected===i?.19:0);
    if(!motion||m.reducedMotion)return [x,y,z];
    const {from,time,arc,duration}=motion,t=Math.min(1,time/duration),u=t*t*(3-2*t);
    return [from[0]+(x-from[0])*u,from[1]+(y-from[1])*u+arc*Math.sin(Math.PI*u),from[2]+(z-from[2])*u];
  }
  const movePlug=(i,arc=0)=>{motions[i]=m.reducedMotion?null:{from:plug(i),time:0,arc,duration:arc?.39:.18};};
  const flash=()=>{if(!m.reducedMotion)signals.push({id:m.cursor,time:0});};
  m.settle=dt=>{
    for(const signal of signals)signal.time+=dt;
    signals=m.reducedMotion?[]:signals.filter(s=>s.time<.52);
    if(m.won)beacon=m.reducedMotion?1:Math.min(1,beacon+dt/.32);
    motions.forEach((motion,i)=>{if(motion){motion.time+=dt;if(m.reducedMotion||motion.time>=motion.duration)motions[i]=null;}});
  };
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
      m.cursor=id;flash();record();
      m.notice=selected<0?'Probe active. '+(wiring[id]===id?'This lead reaches its own channel.':'This lead reaches the wrong channel.'):
        labels[selected]+' plug held. Choose the second plug to exchange.';
      return;
    }
    if(k==='act'){
      if(swaps>=budget){m.notice='All swaps used. Run the sweep to check your patch.';return;}
      if(selected<0){movePlug(m.cursor);selected=m.cursor;flash();m.notice=labels[selected]+' plug held. Probe another sensor, then press Swap plug again.';return;}
      if(selected===m.cursor){movePlug(selected);selected=-1;m.notice='Plug released.';return;}
      movePlug(selected,.39);movePlug(m.cursor,.39);
      [wiring[selected],wiring[m.cursor]]=[wiring[m.cursor],wiring[selected]];
      flash();tested.fill(null);
      swaps++;selected=-1;m.score=0;record();
      m.notice='Plugs exchanged. '+(level?(budget-swaps)+' swaps left. ':'')+'Run a sweep to verify the wiring.';
      if(swaps===budget&&wiring.some((v,i)=>v!==i)){
        wiring.forEach((v,i)=>tested[i]=v===i);m.settleFor=.5;
        m.end(false,'The patch budget is spent and some leads are still crossed. Probe both ends before a swap.');
      }
      return;
    }
    if(k==='test'){
      if(selected>=0)movePlug(selected);
      selected=-1;m.phase='sweep';m.cursor=0;probe=0;timer=0;m.score=0;flash();tested.fill(null);failedProbe=null;m.notice='Checking all four signal paths…';
    }
  };
  m.step=dt=>{
    m.settle(dt);
    if(m.phase!=='sweep')return;
    timer+=dt;if(timer<.48)return;
    timer-=.48;
    tested[probe]=wiring[probe]===probe;
    if(tested[probe])m.score++;else if(failedProbe===null)failedProbe=probe;
    if(++probe<4){m.cursor=probe;flash();return;}
    m.phase='bench';
    if(m.score===4){
      const [id,channel]=firstFault;
      m.takeaway='The '+labels[id].toLowerCase()+' flash originally reached the '+labels[channel].toLowerCase()+' channel. After '+swaps+(swaps===1?' plug swap':' plug swaps')+', all four inputs passed the sweep.';
      m.settleFor=.32;m.end(true,'All four sensors now reach their own recorder channels.');
    }else{
      m.cursor=failedProbe;flash();record();
      m.notice=m.score+' of 4 passed. The '+labels[m.cursor].toLowerCase()+' flash reached the '+labels[wiring[m.cursor]].toLowerCase()+' channel.';
    }
  };
  m.progressLabel=()=>tested.every(v=>v===null)?'4 wires to check':tested.filter(Boolean).length+' of 4 wires matched';
  m.read=()=>['Firefly that blinked',labels[m.cursor], 'Plug that lit up',labels[wiring[m.cursor]]];
  m.draw=p=>{
    p.base(8,6.2,['#668f7a','#839881','#666e88'][level],['#5d746d','#5b7566','#525e75'][level]);
    p.box(0,.21,0,1.84,.39,1.52,level===2?'#35405c':'#394b50');
    if(m.won&&beacon>.002){
      p.drum(0,.4+.28*beacon,0,.18,.56*beacon,.18,'#879a90');
      p.ball(0,.4+.57*beacon,0,.38*beacon,.35*beacon,.38*beacon,'#97d8ac');
    }
    loc.forEach(([x,z],i)=>{
      const end=plug(i),start=[x,.26,z],active=i===m.cursor;
      const side=i%2===0?1:-1;
      const bend=level?[x*.61+side*z*.22,.26+level*.12,z*.61-side*x*.22]:[x*.55,.22,z*.55];
      const wire=active?'#f3cf6b':'#364d4f';
      if(level){
        p.drum(bend[0],bend[1]/2,bend[2],.17,bend[1],.17,level===2?'#b1a389':'#8d9077');
        p.drum(...bend,.21,.08,.21,'#758080');
      }
      p.beam(start,bend,.085,wire);p.beam(bend,end,.085,wire);
      p.drum(...end,.19,.18,.19,i===selected?'#83cfcf':'#c3ab86');
      for(const s of signals)if(s.id===i&&s.time<.42){
        const progress=s.time/.42;
        const f=progress<.5?progress*2:progress*2-1,a=progress<.5?start:bend,b=progress<.5?bend:end;
        p.ball(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f+.11,a[2]+(b[2]-a[2])*f,.26,.24,.26,'#ffdf69');
      }
    });
    terminals.forEach(([x,z],i)=>{
      const lead=wiring.indexOf(i),recent=signals.filter(s=>s.id===lead);
      const signal=recent.some(s=>s.time>.36)||(lead===m.cursor&&!recent.length);
      const result=tested[lead];
      const color=result===null?(signal?'#b1e1d8':'#83999a'):result?'#76cca4':'#e08759';
      p.drum(x,.45,z,.4,.12,.4,color);
      if(signal||result!==null)p.ring(x,.49,z,.55,.55,.38,color,-Math.PI/2);
    });
    loc.forEach(([x,z],i)=>{const lit=i===m.cursor,c=lit?'#ffdc6a':'#8fb590';
      p.drum(x,.16,z,1.27,.29,1.27,'#947b60');p.drum(x,.34,z,1.12,.11,1.12,'#c4a777');
      let lift=0,flap=0;
      for(const s of signals)if(s.id===i&&s.time<.42){
        const a=Math.PI*s.time/.42;lift=Math.max(lift,.25*Math.sin(a));flap+=Math.sin(a*4)*Math.sin(a);
      }
      flap=clip(flap,-1,1);
      p.ball(x,.78+lift,z,.53,.62,.53,c);
      for(const side of [-1,1])p.ball(x+side*.27,.9+lift+.08*flap,z-.035,.44,.13,.29,'#d6e6cf',0,0,side*flap*.66);
      if(lit)p.ring(x,.46,z,1.44,1.44,.6,palette.gold,-Math.PI/2);
      if(selected===i)p.ring(x,.24,z,1.73,1.73,.6,'#9ae2e3',-Math.PI/2);
    });
    if(level===2){
      for(const [x,z] of [[-3.2,-1.75],[3.15,-1.55],[-3.28,1.63]]){
        p.box(x,.71,z,.09,1.4,.09,'#4a526b');
        p.box(x,1.43,z,.29,.23,.29,'#b3a781');
        p.box(x,1.60,z,.41,.12,.41,'#4a526b');
      }
    }else{
      p.tree(-3,-1.85,1);p.tree(3.1,-1.6,.88);p.tree(-3.35,1.64,.54);
      if(level===1)for(let i=0;i<8;i++)p.box(i*.78-2.73,.075,-2.42,.66,.14,.29,'#c9a870');
    }
  };return m;
}
function warehouse(level){
  const maps=[
    ['.....','.X.o.','..C..','.R...','.....'],
    ['.....','.o.o.','.C...','..RC.','.X...'],
    ['....o','.X.C.','.C.X.','.o.R.','.....']
  ];
  const cells=maps[level].join(''),pads=[],walls=new Set();
  let crates=[];
  [...cells].forEach((v,i)=>{if(v==='o')pads.push(i);if(v==='X')walls.add(i);if(v==='C')crates.push(i);});
  const m=round(pads.length,'pads');
  const range=[null,14,30][level];
  Object.assign(m,{rover:cells.indexOf('R'),moves:0,pushes:0,history:[]});
  const cellX=id=>(id%5-2)*1.43,cellZ=id=>(Math.floor(id/5)-2)*1.43;
  const poses=[m.rover,...crates].map(id=>({x:cellX(id),z:cellZ(id)}));
  const clamps=pads.map(()=>0);
  const driveTime=.17,route=[];
  let driveClock=0,pace=1;
  m.step=m.settle=dt=>{
    let budget=m.reducedMotion?route.length*driveTime:dt*pace;
    while(route.length&&budget>0){
      const leg=route[0],step=Math.min(budget,driveTime-driveClock);
      driveClock+=step;budget-=step;
      const t=driveClock/driveTime,s=t*t*(3-2*t);
      poses.forEach((pose,i)=>{
        pose.x=cellX(leg.from[i])+(cellX(leg.to[i])-cellX(leg.from[i]))*s;
        pose.z=cellZ(leg.from[i])+(cellZ(leg.to[i])-cellZ(leg.from[i]))*s;
      });
      if(driveClock<driveTime)break;
      driveClock=0;route.shift();
    }
    if(!route.length)pace=1;
    pads.forEach((id,i)=>{
      const seated=Number(poses.some((p,j)=>j>0&&Math.hypot(p.x-cellX(id),p.z-cellZ(id))<.07));
      clamps[i]=m.reducedMotion?seated:clamps[i]+clip(seated-clamps[i],-dt*6,dt*6);
    });
  };
  m.objective=range?'Deliver both crates in '+range+' moves or fewer.':'Push the crate onto the gold pad.';
  const open=(id,d)=>{const [dx,dz]=directions[d],x=id%5+dx,z=Math.floor(id/5)+dz;
    return x>=0&&x<5&&z>=0&&z<5&&!walls.has(z*5+x)?z*5+x:-1;};
  m.input=k=>{
    if(m.ended)return;
    const from=[m.rover,...crates];
    if(k==='act'){const old=m.history.pop();if(!old){m.notice='Make a move before trying Undo.';return;}
      m.rover=old.pos;m.pushes=old.pushes;crates=old.boxes;m.moves--;m.notice='One move back. Try a different path.';}
    else{
      const d=dirIndex(k);if(d<0)return;const next=open(m.rover,d);
      if(next<0){m.notice='That way is blocked. Try another direction.';return;}
      const crate=crates.indexOf(next),push=crate>=0,beyond=push?open(next,d):-1;
      if(push&&(beyond<0||crates.includes(beyond))){m.notice='That crate is blocked. Try another side or undo.';return;}
      if(range&&m.moves>=range){m.notice='Out of moves. Undo a step and try a shorter path.';return;}
      m.history.push({pos:m.rover,boxes:[...crates],pushes:m.pushes});
      if(push){crates[crate]=beyond;m.pushes++;}
      m.rover=next;m.moves++;m.notice=push?'Your rover pushed the crate one square.':'';
      if(push&&!pads.includes(beyond)){
        const blockedAcross=open(beyond,1)<0||open(beyond,3)<0;
        const blockedAlong=open(beyond,0)<0||open(beyond,2)<0;
        if(blockedAcross&&blockedAlong)m.notice='That crate is stuck in a corner. Undo the push.';
      }
    }
    // Follow each accepted square, even when rapid steering turns a corner before a push finishes.
    route.push({from,to:[m.rover,...crates]});
    pace=Math.max(pace,(route.length*driveTime-driveClock)/.32);
    if(m.reducedMotion)m.settle(driveTime);
    m.score=pads.filter(id=>crates.includes(id)).length;if(m.score===m.goal){
      m.settleFor=.50;
      m.takeaway='Your route used '+m.pushes+' moves to push cargo and '+(m.moves-m.pushes)+' just to position the rover behind it.';
      m.end(true,'Every crate is on a delivery pad!');
    }
  };
  m.read=()=>['Moves used',m.moves+(range?' / '+range:''),'Crate pushes',String(m.pushes)];
  m.draw=p=>{
    p.base(7.6,7.6,['#a3b7ac','#a8b0ae','#869caa'][level],['#758c87','#737f83','#576c7b'][level]);
    const floorColors=[['#cad6c4','#d6dfce'],['#b3c1bf','#ccd5cd'],['#a3b5c1','#bbc9cd']][level];
    for(let i=0;i<25;i++){const x=(i%5-2)*1.43,z=(Math.floor(i/5)-2)*1.43;
      p.box(x,.065,z,1.37,.13,1.37,floorColors[i%2]);
      if(walls.has(i)){
        p.box(x,.56,z,1.22,1,1.18,'#799297');p.box(x,1.08,z,1.28,.13,1.25,'#526f7e');
        if(level)for(const y of [.24,.65,.99])p.box(x,y,z+.604,1.20,.085,.036,'#e1b669');
      }
      const pad=pads.indexOf(i);
      if(pad>=0){
        p.drum(x,.157,z,1.13,.06,1.13,palette.gold);p.ring(x,.197,z,.83,.83,.35,'#916d39',-Math.PI/2);
        const lock=clamps[pad];
        for(const side of [-1,1]){
          const jaw=x+side*(.64-.15*lock);
          p.box(jaw,.21+.17*lock,z,.13,.12+.34*lock,.56,lock>.95?'#397c65':'#667575');
        }
      }
    }
    crates.forEach((id,i)=>{
      const {x,z}=poses[i+1],docked=pads.some(pad=>Math.hypot(x-cellX(pad),z-cellZ(pad))<.07);
      p.crate(x,.2,z,.88,docked?'#86b797':'#d79760');
    });
    if(level)for(const z of [-3.63,3.63])for(let i=0;i<11;i++)
      p.box(i*.65-3.25,.027,z,.46,.04,.10,i%2?'#576973':'#c6af74');
    const {x,z}=poses[0];
    p.kart(x,.14,z,'#66acb7');p.beam([x+.26,.68,z+.24],[x+.26,1.02,z+.24],.045,palette.ink);p.ball(x+.26,1.06,z+.24,.14,.14,.14,palette.gold);
  };return m;
}
function circuit(level){
  const m=round(1,'lamp'),left=-2.78,right=2.78,back=-1.03,front=1.5,bus=.025,slot=.58;
  const battery=[left,.25],lamp=[right,.25];
  const route=[
    battery,[left,back],
    ...[ [[0,back]], [[-.96,back],[.96,back]], [[-1.05,back],[-1.05,-2.38],[1.05,-2.38],[1.05,back]] ][level],
    [right,back],lamp
  ];
  const active=[[2],[2,3],[2,4,5]][level];
  const unit=(from,to)=>to.map((coord,i)=>Math.sign(coord-from[i]));
  const tiles=active.map((index,i)=>{
    const center=route[index];
    const arms=[unit(center,route[index-1]),unit(center,route[index+1])];
    const cycle=arms[0][0]===-arms[1][0]&&arms[0][1]===-arms[1][1]?2:4;
    const turns=cycle-(level===2&&i===1?2:1);
    return {index,center,arms,cycle,turns,angle:turns*Math.PI/2};
  });
  const movable=new Set(active),loop=[...route,[right,front],[left,front],battery];
  const lengths=loop.slice(1).map(([x,z],i)=>Math.hypot(x-loop[i][0],z-loop[i][1]));
  const outward=lengths.slice(0,route.length-1).reduce((sum,n)=>sum+n,0);
  const total=lengths.reduce((sum,n)=>sum+n,0),duration=1.05;
  const aligned=()=>tiles.filter(tile=>tile.turns%tile.cycle===0).length;
  let signal=0;
  Object.assign(m,{cursor:0,animating:false,bulbLit:false,moves:0});
  if(level===2)m.view={aim:.57,frame:3.35};
  m.objective=['Turn the wire to light the lamp.','Line up both wires to light the lamp.','Turn the three corners to finish the loop.'][level];
  m.practicePoint=()=>[tiles[m.cursor].center[0],.28,tiles[m.cursor].center[1]];
  m.selectTile=(x,z)=>{
    const index=tiles.findIndex(({center})=>Math.hypot(center[0]-x,center[1]-z)<.79);
    if(index<0)return false;
    m.cursor=index;
    return true;
  };
  m.input=k=>{
    if(m.ended)return;
    if(k==='left'||k==='right'){m.cursor=clip(m.cursor+(k==='left'?-1:1),0,tiles.length-1);return;}
    if(k!=='act')return;
    const tile=tiles[m.cursor];
    tile.turns++;m.moves++;m.animating=!m.reducedMotion;
    if(aligned()===tiles.length){
      m.takeaway='The battery lights the lamp when the wires make a loop.';
      m.point('The loop is closed. The lamp lights up!');
      m.settleFor=duration+Math.max(...tiles.map(part=>(part.turns*Math.PI/2-part.angle)/10));
      if(m.reducedMotion)m.bulbLit=true;
    }else m.notice=tile.turns%tile.cycle===0?'That wire fits. Try the next gap.':'Turn the wire again. Match it to both ends.';
  };
  m.step=m.settle=dt=>{
    for(const tile of tiles){
      const target=tile.turns*Math.PI/2;
      tile.angle=m.reducedMotion?target:Math.min(target,tile.angle+dt*10);
    }
    const turning=tiles.some(tile=>tile.angle<tile.turns*Math.PI/2);
    if(m.won&&!turning){
      signal=m.reducedMotion?duration:Math.min(duration,signal+dt);
      m.bulbLit=signal>=.55;
    }
    m.animating=turning||m.won&&signal<duration;
  };
  m.progressLabel=()=>m.bulbLit?'Lamp on!':tiles.length===1?'Lamp off':aligned()+' of '+tiles.length+' wires lined up';
  m.read=()=>['Battery','Ready','Lamp',m.bulbLit?'On':'Off'];
  m.draw=p=>{
    p.base(7.38,level===2?6.42:4.74,['#416a69','#50677d','#4c5d70'][level],'#385759');
    if(level)for(const x of [-3.48,3.48])for(const z of [-1.92,1.94]){
      p.drum(x,.045,z,.24,.10,.24,'#aa9d78');p.box(x,.102,z,.15,.021,.026,'#516067');
    }
    if(level===2){
      // The crosspiece occupies the center, so the circuit has to turn around it.
      p.box(0,.24,-1.29,1.19,.46,.93,'#3b4c62');
      p.box(0,.49,-1.29,1.24,.08,1.0,'#6b7f90');
      for(let i=0;i<5;i++)p.box(i*.21-.42,.538,-1.29,.08,.036,.55,'#a09270');
    }
    const wire=m.bulbLit?'#ffd369':'#e2ac68',point=([x,z],y=.28)=>[x,y,z];
    const towards=(a,b,d)=>{const [x,z]=unit(a,b);return [a[0]+x*d,a[1]+z*d];};
    for(let i=0;i<loop.length-1;i++){
      const a=loop[i],b=loop[i+1];
      const start=towards(a,b,movable.has(i)?slot:bus),end=towards(b,a,movable.has(i+1)?slot:bus);
      p.beam(point(a,.115),point(b,.115),.21,'#2f5457');
      p.beam(point(start),point(end),.12,wire);
      if(movable.has(i))p.drum(...point(start),.22,.13,.22,'#ffdb99');
      if(movable.has(i+1))p.drum(...point(end),.22,.13,.22,'#ffdb99');
    }
    tiles.forEach((tile,i)=>{
      const [x,z]=tile.center,angle=m.reducedMotion?tile.turns*Math.PI/2:tile.angle;
      p.box(x,.105,z,1.23,.20,1.23,i===m.cursor?'#e7bb70':'#789391');
      p.drum(x,.215,z,1.03,.075,1.03,'#315c61');
      p.drum(x,.29,z,.184,.10,.184,wire);
      const c=Math.cos(angle),s=Math.sin(angle);
      for(const [dx,dz] of tile.arms){
        const end=[x+(dx*c-dz*s)*slot,.28,z+(dx*s+dz*c)*slot];
        p.beam([x,.28,z],end,.14,wire);
        p.drum(...end,.19,.09,.19,wire);
      }
    });
    p.box(left,.28,.25,.87,.42,1.20,'#243d4f');
    p.box(left,.507,.10,.74,.07,.92,'#527b91');
    p.box(left,.56,-.27,.62,.08,.2,'#db9562');
    p.box(left,.56,.05,.36,.027,.077,'#f5e3b8');
    p.box(left,.56,.05,.077,.027,.33,'#f5e3b8');
    p.drum(right,.26,.25,1.03,.40,1.03,'#233b48');
    p.drum(right,.52,.25,.67,.25,.67,'#78939a');
    p.ball(right,.92,.25,.86,.96,.86,m.bulbLit?'#ffdb66':'#a2b7ba');
    if(m.bulbLit){
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        const ray=d=>[right+Math.cos(a)*d,.50,.25+Math.sin(a)*d];
        p.beam(ray(.65),ray(.92),.045,'#f8e084');
      }
    }
    if(signal>0&&signal<duration){
      let distance=signal<=.55?outward*signal/.55:outward+(total-outward)*(signal-.55)/(duration-.55);
      for(let i=0;i<lengths.length;i++){
        if(distance>lengths[i]){distance-=lengths[i];continue;}
        const [x,z]=loop[i],next=loop[i+1],t=distance/lengths[i];
        p.ball(x+(next[0]-x)*t,.385,z+(next[1]-z)*t,.23,.23,.23,'#fff2a2');
        break;
      }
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
  let phase=m.layout,layoutStart=phase,layoutEnd=phase,layoutTime=.42;
  let chute=1,chuteStart=1,chuteTime=.18,drop=null,beltOffset=0,waiting=0;
  const jamTime=3.5;
  const counts=[0,0,0],dropTime=.48;
  m.settle=dt=>{
    layoutTime=m.reducedMotion?.42:Math.min(.42,layoutTime+dt);
    const r=layoutTime/.42;
    phase=layoutStart+(layoutEnd-layoutStart)*r*r*(3-2*r);
    // Keep the guide under the parcel until it leaves the mouth of the chute.
    const freeTime=drop?Math.max(0,dt-Math.max(0,.33-drop.time)):dt;
    chuteTime=m.reducedMotion?.18:Math.min(.18,chuteTime+freeTime);
    const u=chuteTime/.18;
    chute=chuteStart+(m.lane-chuteStart)*u*u*(3-2*u);
    if(drop){drop.time+=dt;if(m.reducedMotion||drop.time>=dropTime)drop=null;}
  };
  m.input=k=>{
    if(k==='left'||k==='right'){
      const lane=clip(m.lane+(k==='left'?-1:1),0,2);
      if(m.running)m.travel+=Math.abs(lane-m.lane);
      if(lane!==m.lane){m.lane=lane;chuteStart=chute;chuteTime=0;}
    }
    if(k==='act'){
      if(m.running){m.notice='Bins stay fixed during a batch.';return;}
      m.layout=(m.layout+1)%3;m.notice=names[bin(1)]+' now has the middle bin.';
      layoutStart=phase%3;layoutEnd=layoutStart+(m.layout-layoutStart+3)%3;layoutTime=0;
    }
    if(k==='test'&&!m.running){m.running=true;m.travel=Math.abs(m.lane-1);m.notice='Belt running. Aim at the matching bin.';}
    if(m.reducedMotion)m.settle(0);
  };
  m.step=dt=>{
    m.settle(dt);
    if(!m.running||m.ended)return;
    const advance=Math.min(1-m.belt,dt*(.79+level*.16));
    m.belt+=advance;beltOffset=(beltOffset+advance*2.08)%.41;
    if(m.belt<1)return;
    const item=order[m.index];
    if(m.travel>limit){m.settleFor=.42;m.end(false,'The chute used '+m.travel+' of '+limit+' allowed moves. Put a frequently visited bin in the middle.');return;}
    if(bin(m.lane)!==item){
      waiting+=dt;
      if(level===2&&waiting>=jamTime){
        m.settleFor=.42;m.end(false,'The belt jammed. Aim while the next shape is on its way.');return;
      }
      m.notice=names[item]+' waiting. Aim at its bin.';return;
    }
    if(chuteTime<.18||layoutTime<.42)return;
    m.last=m.lane;
    if(!m.reducedMotion)drop={time:0,type:item,slot:counts[item],lane:m.last};
    counts[item]++;m.belt=0;waiting=0;m.index++;m.point(names[item]+' sorted.');
    if(m.won){
      m.settleFor=dropTime;
      m.notice='Batch delivered within the travel limit.';
      const adjacent=order.slice(1).filter((item,i)=>item!==order[i]&&(item===bin(1)||order[i]===bin(1))).length;
      m.takeaway='Centering '+names[bin(1)].toLowerCase()+'s put '+adjacent+' of '+(order.length-1)+' successive deliveries one bay apart, and your chute traveled '+m.travel+' bays in total.';
    }
  };
  m.progressLabel=()=>m.score+' of '+m.goal+' shapes sorted';
  m.read=()=>m.running?['Next shape',m.won?'All sorted':names[order[m.index]],'Moves used',m.travel+' of '+limit]:
    ['Shape order',order.map(i=>icons[i]).join(' '),'Moves allowed',String(limit)];
  const shape=(p,n,x,y,z,s)=>{const fn=['box','ball','cone'][n];p[fn](x,y,z,s,s,s,colors[n]);};
  m.draw=(p,t)=>{
    p.base(8.3,8.25,['#c1c9b4','#a9b7b2','#8d9ba7'][level],['#889a8b','#718385','#626f7d'][level]);
    p.box(0,.54,-1.2,1.47,.55,4.1,'#4b6670');
    for(let i=0;i<10;i++)p.box(0,.84,-3.2+i*.41+beltOffset,1.37,.045,.08,'#849ba0');
    if(level)for(const side of [-1,1]){
      p.box(side*.77,.92,-1.32,.12,.15,3.85,'#71888c');
      for(let i=0;i<6;i++)p.box(side*.84,.18,-3.05+i*.72,.22,.12,.25,'#d8b971');
    }
    if(level===2){
      p.box(-1.22,.70,.70,.15,1.4,.15,'#536674');
      p.box(-1.22,1.42,.70,.53,.25,.26,'#455766');
      for(let i=0;i<3;i++)p.ball(-1.39+i*.17,1.44,.83,.13,.13,.09,
        waiting>jamTime*(i+1)/4?'#fda550':'#77998f');
      p.box(1.32,.23,-.80,.88,.45,1.64,'#637587');
      for(let i=0;i<4;i++)p.box(1.65,.28+i*.08,.024,.115,.035,.037,'#cbb281');
    }
    const x=(chute-1)*2.4;
    p.beam([0,.68,.85],[x,.4,2.05],.48,'#d6ab6a');
    p.box(0,.13,2.47,6.78,.12,.21,'#778584');
    const pocket=n=>[(n%2-.5)*.52,-.22+Math.floor(n/2)*.43];
    for(let type=0;type<3;type++){
      const slot=(type+phase)%3,back=clip(slot-2,0,1);
      // Two bins slide along the front rail; the last loops around to the first bay.
      const bx=(slot<=2?slot-1:1-2*back)*2.4,bz=2.46+Math.sin(Math.PI*back)*1.05;
      p.box(bx,.25,bz,1.72,.38,1.20,Math.abs(bx-x)<.4?'#ffc75d':'#959d8c');
      p.box(bx,.46,bz,1.46,.05,1.07,'#677777');
      p.box(bx,.57,bz-.5,.14,.25,.12,'#556b6b');
      shape(p,type,bx,.88,bz-.5,.52);
      const seated=counts[type]-(drop?.type===type?1:0);
      for(let n=0;n<seated;n++){
        const [dx,dz]=pocket(n);shape(p,type,bx+dx,.67,bz+dz,.38);
      }
    }
    if(m.index<order.length)shape(p,order[m.index],0,1.19,-1.25+m.belt*2.08,.67);
    if(m.index+1<order.length)shape(p,order[m.index+1],0,1.19,-3.33+m.belt*2.08,.67);
    if(drop){
      const u=clip(drop.time/dropTime,0,1),f=u*u*(3-2*u),[dx,dz]=pocket(drop.slot);
      const bx=(drop.lane-1)*2.4+dx,bz=2.46+dz;
      shape(p,drop.type,bx*f,1.19-.52*f+.14*Math.sin(Math.PI*u),.83+(bz-.83)*f,.67-.29*f);
    }
  };return m;
}
function gearWorks(level){
  const stages=[
    {goal:'Make the fan spin fast enough.',speed:1.2,pull:0,start:[1,1],ground:'#a4b9af',edge:'#6f8883'},
    {goal:'Pick gears that can lift the heavy crate.',speed:0,pull:1.5,start:[1,1],ground:'#c4b08c',edge:'#8d775e'},
    {goal:'Get the cart up the hill fast enough.',speed:.72,pull:1.25,start:[0,2],ground:'#98a8b8',edge:'#5d7286'}
  ];
  const stage=stages[level],m=round(1,'job'),sizes=['Small','Medium','Large'];
  const teeth=[12,18,24],pitch=.047,gearZ=.75,center=-.72;
  const colors=['#d9af62','#6f9cbe'];
  const gear=stage.start.slice(),turn=[0,0];
  const duration=2.35,driveRate=2.4;
  let changed=-1,swap=0,travel=0,result=null;
  m.objective=stage.goal;
  m.notice='Change a gear, then run the machine.';
  m.pickGear=(x,z)=>{
    if(Math.abs(x-center)>=2.55||Math.abs(z-gearZ)>=1.18)return null;
    const contact=center+(teeth[gear[0]]-teeth[gear[1]])*pitch/2;
    return x<contact?'left':'right';
  };
  m.input=k=>{
    if(m.run||m.ended)return;
    if(k==='left'||k==='right'){
      changed=k==='left'?0:1;
      gear[changed]=(gear[changed]+1)%teeth.length;
      turn.fill(0);swap=m.reducedMotion?0:1;travel=0;result=null;
      m.animating=swap>0;
      m.notice=(changed?'Blue':'Gold')+' gear is '+sizes[gear[changed]].toLowerCase()+'.';
      return;
    }
    if(k!=='act')return;
    const speed=teeth[gear[0]]/teeth[gear[1]],pull=1/speed;
    const strong=pull>=stage.pull,fast=speed>=stage.speed;
    m.run={time:0,speed,strong,fast};
    travel=0;result=null;
    m.notice=level===0?'Watch how fast the fan spins.':level===1?'Can the crate reach the top?':'Watch the cart climb.';
    if(m.reducedMotion)m.step(duration);
  };
  m.step=dt=>{
    swap=Math.max(0,swap-dt*4.6);
    m.animating=swap>0;
    if(!m.run)return;
    const run=m.run,step=Math.min(dt,duration-run.time);
    run.time+=step;
    // The teeth move at the same speed at contact, in opposite directions.
    if(run.strong){turn[0]+=driveRate*step;turn[1]-=driveRate*step*run.speed;}
    travel=run.strong?clip(run.time/duration*(run.fast?1:run.speed/stage.speed),0,1):0;
    if(run.time<duration)return;
    result=run;m.run=null;
    if(run.strong&&run.fast){
      m.takeaway=[
        'A bigger gold gear turned the smaller blue gear faster.',
        'A small gold gear turned a bigger blue gear. It went slower but could lift more.',
        'One pair gave the cart enough pull to climb and enough speed to reach the top.'
      ][level];
      m.point(['The fan is spinning fast!','The crate made it to the top!','The cart made it up the hill!'][level]);
      return;
    }
    if(!run.strong)m.notice='Need more pull. Try a bigger blue gear or a smaller gold gear.';
    else m.notice='Too slow. Try a bigger gold gear or a smaller blue gear.';
  };
  m.read=()=>result?
    ['Speed',result.fast?'Fast enough':'Too slow','Pull',result.strong?'Strong enough':'Too weak']:
    ['Gold gear',sizes[gear[0]],'Blue gear',sizes[gear[1]]];
  m.draw=p=>{
    p.base(8.9,5.32,stage.ground,stage.edge);
    p.box(center,.135,gearZ,5.15,.26,2.48,'#475d66');
    p.box(center,.276,gearZ,5.05,.045,2.34,'#73878b');
    const radii=gear.map(n=>teeth[n]*pitch);
    const distance=radii[0]+radii[1];
    const shafts=[center-distance/2,center+distance/2];
    for(const [i,x] of shafts.entries()){
      const z=gearZ,r=radii[i],count=teeth[gear[i]];
      const y=.59+(i===changed?.38*Math.sin(Math.PI/2*swap):0);
      const strain=m.run&&!m.run.strong&&!m.reducedMotion?.046*Math.sin(m.run.time*36):0;
      const angle=(m.reducedMotion?0:turn[i]+strain*(i?-(m.run?.speed??1):1))+(i?Math.PI-Math.PI/count:0);
      const color=colors[i];
      p.drum(x,.322,z,.55,.1,.55,'#43565f');
      p.drum(x,(.32+y)/2,z,.15,y-.29,.15,'#aeb5a7');
      p.drum(x,y,z,2*r-.085,.21,2*r-.085,color);
      for(let t=0;t<count;t++){
        const a=angle+t*2*Math.PI/count;
        p.box(x+r*Math.cos(a),y,z+r*Math.sin(a),.16,.21,.155,color,0,-a);
      }
      p.ring(x,y+.111,z,1.48*r,1.48*r,.50,'#485e65',-Math.PI/2);
      p.drum(x,y+.157,z,.29,.12,.29,'#364951');
      p.box(x+.46*r*Math.cos(angle),y+.118,z+.46*r*Math.sin(angle),.18,.035,.16,'#f9e7bc',0,-angle);
    }
    // The motor and its drive shafts stay visible while the gears turn.
    p.box(-3.49,.51,-.88,1.19,.94,1.12,'#546771');
    p.box(-3.49,1.01,-.88,1.26,.11,1.18,'#758b8e');
    for(let i=0;i<5;i++)p.box(-3.85+i*.18,.55,-.304,.062,.45,.035,'#3a505c');
    p.ball(-3.86,1.13,-.84,.21,.21,.21,m.run&&!m.run.strong?'#e49459':'#98c8a4');
    p.beam([-3.28,.27,-.32],[shafts[0],.27,.10],.145,'#ba9d66');
    p.beam([shafts[1],.24,-.02],[2.64,.24,-.54],.16,'#698997');
    if(level===0){
      const x=2.90,y=1.45,z=-.55,a=m.reducedMotion?0:-turn[1];
      p.box(x,.12,z,1.63,.23,1.43,'#64767c');
      p.beam([x,.24,z],[x,y,z],.20,'#496675');
      p.ring(x,y,z,1.93,1.93,.72,'#506b7b');
      p.ring(x,y,z-.16,1.93,1.93,.54,'#8ca7b2');
      for(let i=0;i<4;i++){
        const t=a+i*Math.PI/2;
        p.box(x+.46*Math.cos(t),y+.46*Math.sin(t),z+.01,.62,.26,.10,'#91bcc3',0,0,t+.25);
      }
      p.drum(x,y,z+.10,.38,.20,.38,'#c8a870',Math.PI/2);
      for(let i=0;i<3;i++){
        const flow=m.run?.strong&&!m.reducedMotion?Math.sin(m.run.time*13-i*.8)*Math.min(.13,.064*m.run.speed):0;
        const yLine=.81+i*.45;
        p.beam([x+.93,yLine,z+.32],[x+1.47,yLine+.14+flow,z+.42],.054,'#eadbaa');
      }
    }else if(level===1){
      const x=2.96,z=-.55,y=.30+1.25*travel;
      for(const dx of [-.82,.82]){
        p.box(x+dx,1.20,z,.17,2.4,.31,'#687d87');
        p.box(x+dx,.11,z,.33,.22,.84,'#546a70');
      }
      p.box(x,2.34,z,1.82,.19,.58,'#9a8056');
      p.beam([x,2.26,z],[x,y+.79,z],.065,'#56696c');
      p.box(x,y,z,1.48,.16,1.05,'#a4865a');
      p.crate(x,y+.08,z,.70,'#b97e4f');
      p.box(x+.84,1.57,z+.18,.18,.13,.092,palette.gold);
    }else{
      const x0=.08,x1=3.82,z=-1.68,y0=.19,y1=1.07;
      for(const dx of [.44,1.25,2.06,2.87,3.68]){
        const y=y0+(dx-x0)/(x1-x0)*(y1-y0);
        p.box(dx,y/2,z,.22,y,1.07,'#627b88');
      }
      for(const side of [-1,1])p.beam([x0,y0,z+side*.45],[x1,y1,z+side*.45],.125,'#c6a874');
      const x=x0+.43+(x1-x0-.95)*travel,y=y0+(x-x0)/(x1-x0)*(y1-y0);
      p.kart(x,y,z,'#bc8053',-Math.PI/2);
      p.flag(x1-.08,y1,z-.52,'#d9af62');
    }
  };
  return m;
}
const gameGroups=['Vehicles','Build & balance','Field work','Machines & logic'];
const dpad={up:'Up',left:'Left',down:'Down',right:'Right'};
function challenge(id,title,group,major,blurb,guide,concept,controls,create,view={}){
  return {id,title,group,major,blurb,guide,concept,controls,create,...view};
}
const questGames=[
  challenge('racecar','Go-Kart Dash',0,'Motorsports Engineering','Find the fastest safe speed for each bend.','Pick a lane before the cones. Hold Brake to reach the posted speed and release to accelerate. Three strikes end the run.','A kart needs grip to change direction. Tighter corners and wet pavement lower the speed the tires can sustain.',{left:'Lane left',right:'Lane right',act:'Brake'},pitLane,{camera:[1.6,8,12],frame:4.7}),
  challenge('flight','Paper Plane Toss',0,'Aeronautical and Astronautical Engineering','How far can you throw a paper plane?','Draw a crease across one wing, then throw. Try a second fold at the same speed and angle.','Folding more of the wing upward leaves less area exposed in this drag model. Compare the distances at the same launch settings.',{act:'Change fold',left:'Lower angle',right:'Raise angle',down:'Slower',up:'Faster',test:'Throw'},paperFlight,{camera:[1.1,8.2,14],aim:1.15,frame:2.65,width:4.9}),
  challenge('ferry','Balance the Boat',0,'Mechanical Engineering','Keep the boat steady as you load it.','Tap a spot to load a crate. Tap a crate and another spot to move it. Then tap Sail.','A crate near an end tips the boat more than the same crate near the center.',{left:'Previous spot',right:'Next spot',act:'Load or move',test:'Sail'},ferry,{camera:[1.3,7.9,13],aim:1,frame:3.6,width:5.1}),
  challenge('lander','Land on the Moon',0,'Aeronautical and Astronautical Engineering','Cancel drift and soften touchdown on limited fuel.','Steer over the pad and fire the opposite side jet to brake. Hold thrust to slow your descent below 1 m/s.','Thrusters change velocity. In a vacuum, coasting preserves sideways speed and gravity keeps accelerating the lander downward.',{left:'Steer left',right:'Steer right',act:'Thrust'},moonLander,{camera:[1,4.5,13],aim:1.65}),
  challenge('construction','Steady the Tower',1,'Construction Engineering','Use cables to keep a building steady.','Tap a space to change its cable. Match the slant to the arrows, then test the frame.','A sideways push makes one cable pull tight. The floor below also carries the push from above.',{...dpad,act:'Change cable',test:'Test frame'},tower,{camera:[1.8,3.7,13],aim:1.65,frame:3.55,width:5.25,levelCount:4}),
  challenge('bridge','Build a Bridge',1,'Civil Engineering','Build three kinds of bridge for a delivery cart.','Tap a gold spot to add a part, then test your bridge with the cart.','Piers hold a beam up, triangles stiffen a truss, and cables hold up a suspension deck.',{left:'Spot left',right:'Spot right',act:'Change part',test:'Test bridge'},bridgeSpan,{camera:[.65,4.5,13],aim:1.43,frame:2.7,width:4.9}),
  challenge('train-yard','Fix the Tracks',1,'Mechanical Engineering','Lay a track to the flag and pick up crates.','Turn the rails until their ends line up. A gold lever can send the train down a different track.','A train follows the joined rails. A switch can send it past a waiting crate.',{...dpad,act:'Turn track',test:'Send train'},railYard,{camera:[.3,9.6,10],frame:3.4,width:4.8,grid:[4,3,1.75,.18]}),
  challenge('marble','Stop the Marble',1,'Mechanical Engineering','Tilt the board and slow the marble inside the gold rings.','Tilt toward the gold ring. Tilt the other way to slow down. The blue dot shows where the marble might stop.','A marble rolls farther on a smoother board. Tilt back early to slow it down.',dpad,marble,{camera:[1,10,10]}),
  challenge('garden','Water the Garden',2,'Agricultural Engineering','Measure water for the plants.','Fill a jug or pour into the other one. Each mark means one liter.','When one jug fills up, the rest stays in the other jug. The marks show how much.',{left:'Left jug',right:'Right jug',act:'Fill jug',test:'Pour',down:'Empty jug'},garden),
  challenge('water','Clean the Creek',2,'Environmental and Ecological Engineering','Sort litter before it washes away.','Turn gates, then release the litter to test where it goes.','A screen can send big pieces one way while smaller pieces go through. Full baskets need a new route.',{left:'Previous gate',right:'Next gate',act:'Turn gate',test:'Release litter'},creek,{camera:[.25,10.6,10.9],aim:.48,frame:3.85,width:4.75}),
  challenge('solar','Catch the Sun',2,'Electrical Engineering','Fill a battery before sunset.','Point the panel at the sun and watch the battery fill. Turning the panel costs a little charge in later levels.','A panel facing the sun catches more light. The battery fills faster in bright sunlight.',{left:'Tilt left',right:'Tilt right'},solarArray,{camera:[.6,4.5,13],aim:1.45}),
  challenge('fireflies','Match the Fireflies',2,'Computer Engineering','Help each firefly light its own plug.','Make a firefly blink. See which plug lights up. Trade two plugs, then test all four.','Follow one blink to see where its wire goes. Trading two plugs changes where both blinks go.',{left:'Blink left',up:'Blink top',right:'Blink right',down:'Blink bottom',act:'Swap plug',test:'Test all four'},fireflies,{camera:[0,9,12]}),
  challenge('rover','Push the Boxes',3,'Computer Engineering','Push crates onto gold pads before your moves run out.','Drive behind each crate to push it. Use Undo if it gets stuck.','Driving to the far side of a crate takes moves too. A shorter path saves them.',{...dpad,act:'Undo'},warehouse,{camera:[.7,12,10]}),
  challenge('circuit','Light the Lamp',3,'Electrical Engineering','Join the wires and light the lamp.','Tap a wire tile to turn it. Line up its ends with the wires beside it.','A battery lights a lamp when the wires make a closed loop.',{left:'Previous wire',right:'Next wire',act:'Turn wire'},circuit,{camera:[1.18,10.7,9.4],aim:.3,frame:3.1,width:4.2}),
  challenge('factory','Sort the Shapes',3,'Industrial Engineering','Sort each shape into its matching bin.','Move the bins, start the belt, and aim the slide. Each space you move the slide counts as one move.','Shapes that come one after the other are quicker to sort when their bins sit side by side.',{left:'Aim left',right:'Aim right',act:'Move bins',test:'Start belt'},parcelLine,{camera:[1.6,9,12]}),
  challenge('balance','Pick the Gears',3,'Mechanical Engineering','Pick gears to drive three machines.','Tap a gear to change its size. Run the machine to test your pair.','Big and small gears trade speed for pulling power.',{left:'Gold gear',right:'Blue gear',act:'Run machine'},gearWorks,{camera:[.85,7,13],aim:.77,frame:3.35,width:4.75})
];
const questLevelNames={
  racecar:boilerKartCourses.map(course=>course.name),
  flight:['Park Throw','Windy Field','Gust Zone'],
  ferry:['Harbor Practice','Rough Water','Two Deliveries'],
  lander:['Practice Pad','Moon Base','Rock Ledge'],
  construction:['One Floor','Two Floors','Push Both Ways','Delivery Site'],
  bridge:['Beam Bridge','Truss Bridge','Suspension Bridge'],
  'train-yard':['First Run','One Pickup','Freight Run'],
  marble:['Wood Board','Smooth Board','Bumper Board'],
  garden:['Garden Tap','Rain Tank','Greenhouse'],
  water:['Bottle Catch','Sort the Creek','Storm Waves'],
  solar:['Sunny Field','Cloudy Roof','Shady Valley'],
  fireflies:['First Flash','Crossed Wires','Night Station'],
  rover:['Practice Bay','Loading Dock','Storage Maze'],
  circuit:['One Wire','Two Wires','Corner Loop'],
  factory:['Practice Belt','Fast Belt','Jam Watch'],
  balance:['Fan Test','Crate Lift','Hill Climb']
};
