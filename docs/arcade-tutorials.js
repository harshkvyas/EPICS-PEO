// Pete gives one move at a time in an unscored copy of the level.
const questTutorials = {
  racecar: [
    {text:'Tap Left or Right to change lanes.',keys:['left','right'],observe:m=>m.lane,accept:(m,k,before)=>m.lane!==before},
    {text:'Hold Brake to slow the kart.',keys:['act'],hold:.18,wait:.24}
  ],
  flight: [
    {text:'Draw a fold on the paper, or tap Change fold.',keys:['act']},
    {text:'Slide Throw speed to change how fast the plane starts.',keys:['speed']},
    {text:'Slide Air drag to change how much the air slows it down.',keys:['drag']},
    {text:'Tap Throw. Watch what your fold does.',keys:['test'],wait:1.10}
  ],
  ferry: [
    {text:'Tap empty spots to load the crates.',keys:['act'],ready:m=>m.launchState().ready},
    {text:'Tap Sail. Watch which end dips.',keys:['test'],wait:1.08}
  ],
  lander: [
    {text:'Hold Left or Right to fire a side jet.',keys:['left','right'],hold:.16},
    {text:'Hold Thrust to slow your fall.',keys:['act'],hold:.16,wait:.30}
  ],
  construction: [
    {text:'Tap a space to add a cable.',keys:['act'],observe:m=>m.read()[1],accept:(m,k,before)=>m.read()[1]!==before},
    {text:'Tap Test frame. Watch which way it leans.',keys:['test'],accept:m=>Boolean(m.run),wait:.94}
  ],
  bridge: level=>[
    {text:['Tap a gold spot to add a pier.','Pick a slant, then add a brace at a gold mark.','Tap a gold spot on a bank to add an anchor.'][level],
      keys:['act'],tools:level===1?['up','down']:[],spot:true,
      accept:level===2?m=>!m.read()[1].startsWith('0'):undefined},
    level===2
      ?{text:'Tap a spot on the deck to hang a short cable.',keys:['act'],accept:m=>!m.read()[3].startsWith('0'),wait:.50}
      :{text:'Tap Test bridge to send the cart.',keys:['test'],wait:.83}
  ],
  'train-yard': [
    {text:'Tap a track tile to turn it.',keys:['act']},
    {text:'Tap Send train. Watch where it goes.',keys:['test'],wait:.94}
  ],
  marble: [
    {text:'Hold an arrow to roll the marble.',keys:['up','right','down','left'],hold:.18},
    {text:'Tilt the other way to slow it down.',keys:['up','right','down','left'],hold:.18,wait:.32}
  ],
  garden: [
    {text:'Tap Fill jug to fill the chosen jug.',keys:['act'],ready:m=>m.jugs.some(v=>v>0)},
    {text:'Tap Pour to move water into the other jug.',keys:['test'],observe:m=>m.jugs[m.cursor],accept:(m,k,before)=>m.jugs[m.cursor]<before,wait:.88}
  ],
  water: level=>[
    {text:level?'Tap a gate. Watch which way it points.':'Tap the gold gate to turn it.',keys:['act'],spot:true},
    {text:'Tap Release litter. Follow a piece.',keys:['test'],accept:m=>m.testing,wait:1.08}
  ],
  solar: [
    {text:'Hold a tilt button to turn the panel toward the sun.',keys:['right','left'],hold:.18,wait:1.05}
  ],
  fireflies: [
    {text:'Tap an arrow to blink a firefly.',keys:['left','up','right','down'],wait:.40},
    {text:'Tap Swap plug to pick up the wire it lights.',keys:['act'],wait:.44}
  ],
  rover: [
    {text:'Tap an arrow to drive a square.',keys:['up','right','down','left'],observe:m=>m.rover,accept:(m,k,before)=>m.rover!==before},
    {text:'Get behind a crate and push it one square.',keys:['up','right','down','left'],ready:m=>m.pushes>0,wait:.28}
  ],
  circuit: [
    {text:'Tap the gold wire to turn it.',keys:['act'],spot:true,wait:1.24}
  ],
  factory: [
    {text:'Tap Move bins to change their order.',keys:['act'],observe:m=>m.layout,accept:(m,k,before)=>m.layout!==before},
    {text:'Tap Start belt to send the first shape.',keys:['test'],accept:m=>m.running,wait:.37},
    {text:'Move the slide toward the bin with the same shape.',keys:['left','right'],observe:m=>m.lane,accept:(m,k,before)=>m.lane!==before,wait:.70}
  ],
  balance: [
    {text:'Tap a gear to change its size.',keys:['left','right']},
    {text:'Tap Run machine. Watch the blue gear.',keys:['act'],wait:.88}
  ]
};

// Pete responds to the move or test the player just made.
const questCoaches = {
  racecar:{
    goal:(level,m)=>m.objective,
    react(m,event){
      if(event==='point'){
        if(m.won)return '';
        if(m.score===m.goal)return 'All gates clear! Cross the checkered finish line.';
        const gate=m.read()[2],lane=gate.split(' ')[0];
        const hazard=m.nextHazard();
        if(hazard?.type==='sweeper')return 'Watch the moving barrier. Go around it.';
        if(hazard?.type==='tires')return 'Go around the tire stack, then line up for the gate.';
        if(hazard?.type==='puddle')return 'Puddles slow you down. Go around if you have room.';
        if(gate.endsWith('wet'))return 'Gate cleared! The next bend is wet. Brake early.';
        return 'Gate cleared! Aim for the '+lane.toLowerCase()+' lane next.';
      }
      if(event==='act'&&!m.skid)return 'Hold Brake for the bend. Release it to speed up.';
      if(event!=='feedback')return '';
      if(m.notice.startsWith('Back on'))return 'Back on the road. Line up for the gate.';
      if(m.notice.startsWith('Missed'))return m.skid?.cone!==undefined?'Cone hit! Change lanes before the cones.':'You missed the gap. Aim for the green strip.';
      if(m.notice.startsWith('Hit a tire'))return 'Tire stack hit! Pick a clear lane before the stack.';
      if(m.notice.startsWith('Hit the sweeping'))return 'Barrier hit! Go around it when it moves past.';
      if(m.notice.startsWith('Splash'))return 'The water slowed you down. Keep steering toward the gap.';
      if(m.notice.startsWith('Slid'))return 'You went too fast in that wet turn. Brake when the sign tells you.';
      if(m.notice.startsWith('Ran wide'))return 'You slid off the road. Brake before the next tight bend.';
      return '';
    },
    win:m=>m.takeaway,
    lose:m=>m.notice.startsWith('Time ran out')?'Time ran out. Release Brake on the straights.':
      m.notice.startsWith('Missed')?'Out of lives. Steer toward the green gap earlier.':
      m.notice.startsWith('Hit')?'Out of lives. Switch lanes before the obstacle.':
      'Out of lives. Brake before the tight turns.'
  },
  flight:{
    goal:level=>[
      'Fold your plane and fly past the flag.',
      'Fly past the flag with wind blowing toward you.',
      'Fly through the strong gusts and past the flag.'
    ][level],
    react(m,event,level){
      const short=/^(\d+(?:\.\d+)?) m!/.exec(m.notice);
      if(event==='feedback'&&short){
        const {speed,drag}=m.throwSettings();
        const next=speed<flightSliders.speed.max?'Try a faster throw.':drag>flightSliders.drag.min?'Try less air drag.':
          parseFloat(m.read()[1])>40?'Lower your throwing angle.':'Raise your throwing angle.';
        const target=[6,9,12][level];
        if(Number(short[1])>=target)return 'Just shy of the flag! '+next;
        return 'You flew '+short[1]+' meters. '+next;
      }
      if(event==='act')return m.foldCount()>0?'Add another fold, or throw to see how it flies.':'Draw a fold, or throw this preset.';
      if(event==='test')return 'Watch where the nose touches down.';
      return '';
    },
    win:(m,level)=>level?'You made it through the wind. A fold can help your plane push through the air.':
      'Your plane flew '+m.read()[3]+'. Folded-up wings catch less air here.',
    lose:()=> 'Try a faster throw at the same angle.'
  },
  ferry:{
    goal:(level,m)=>m.objective,
    react:(m,event)=>['act','test','feedback','point'].includes(event)?m.notice:'',
    win:m=>m.takeaway,
    lose:()=> 'Move a crate away from the low end and try again.'
  },
  lander:{
    goal:level=>[
      'Land gently on the pad.',
      'Slow your sideways slide before touching the pad.',
      'Fly past the rock ledge. Then land gently on the pad.'
    ][level],
    react(m,event){
      if(m.ended)return '';
      if(!['left','right','act'].includes(event))return '';
      if(m.fuel<=0)return 'Fuel is gone. Watch how the lander keeps drifting.';
      if(event==='act')return m.vy>0?'You’re climbing. Release Thrust to come back down.':
        'A short burst of Thrust slows your fall.';
      if((event==='left'&&m.vx>.10)||(event==='right'&&m.vx<-.10))return 'That jet pushes against your sideways drift.';
      return '';
    },
    win:()=> 'You slowed both your fall and your sideways drift.',
    lose(m,level){
      if(m.notice.startsWith('Hit the rock'))return 'Fly right past the ledge before you drop.';
      if(m.notice.startsWith('Hard landing'))return 'You landed too fast. Tap Thrust a little earlier.';
      if(m.notice.startsWith('Sideways'))return 'You slid on landing. Tap Steer '+(m.vx>0?'left':'right')+' before touchdown.';
      if(m.notice.startsWith('Missed'))return 'You missed the pad. Steer '+(m.x<1.65+level*.28?'right':'left')+' toward it sooner.';
      return m.y>5.35?'You flew too high. Use shorter bursts of Thrust.':
        'You passed the edge. Tap Steer '+(m.x>0?'left':'right')+' sooner.';
    }
  },
  construction:{
    goal:level=>[
      'Use one cable to keep the roof steady.',
      'Brace both floors with three cables before the push.',
      'Use five cables to hold pushes from both sides.',
      'Brace both ways. Keep the striped space open for deliveries.'
    ][level],
    react:(m,event)=>{
      if(m.slip&&event==='feedback'){
        const {floor,load}=m.slip,needed=Math.abs(load);
        return 'Floor '+(floor+1)+' needs '+(needed===1?'one cable':'two cables')+' leaning '+(load>0?'right.':'left.');
      }
      if(event==='point')return 'The frame held. Now the roof gets pushed left.';
      if(event!=='feedback')return '';
      if(m.run)return 'Watch which floor leans as the frame gets pushed.';
      return m.notice;
    },
    win:(m,level)=>[
      'Your slanted cable pulled tight and held the roof steady.',
      'The bottom cables held the push from both floors.',
      'When the push changed sides, different cables pulled tight.',
      'Your X held both ways and left room for deliveries.'
    ][level],
    lose:()=> 'Look for the leaning floor. Change one cable there.'
  },
  bridge:{
    goal:(level,m)=>m.objective,
    react:(m,event)=>['feedback','act','test','up','down'].includes(event)?m.notice:'',
    win:m=>m.takeaway,
    lose:m=>m.notice
  },
  'train-yard':{
    goal:level=>[
      'Join the tracks so the train reaches the flag.',
      'Guide the train past the crate, then to the flag.',
      'Pick up both crates before the train reaches the flag.'
    ][level],
    react:(m,event)=>event==='feedback'?m.notice:'',
    win:(m,level)=>level?'Your switches sent the train past every crate.':'Joining both ends of each track gave the wheels a path.',
    lose:()=> 'Turn the track where the train stopped. Send it again.'
  },
  marble:{
    goal:(level,m)=>m.objective,
    react:(m,event)=>{
      if(event==='point')return 'You slowed down inside the ring. Find the next one.';
      if(event==='feedback'&&m.notice.startsWith('Too fast'))return 'Too fast! Tilt the other way before the ring.';
      if(event==='feedback'&&m.notice.startsWith('That bumper'))return m.notice;
      return '';
    },
    win:()=> 'Tilting back slowed the marble enough for the cup to catch it.',
    lose:()=> 'Steer around the hole. Tilt back earlier to slow down.'
  },
  balance:{
    goal:(level,m)=>m.objective,
    react:(m,event)=>['left','right','act','feedback'].includes(event)?m.notice:'',
    win:m=>m.takeaway
  },
  rover:{
    goal:level=>level?'Get both crates onto gold pads in '+[0,14,30][level]+' moves or fewer.':'Push the crate onto the gold pad.',
    react:(m,event)=>{
      if(event==='point')return 'One crate is on a pad. Find the other crate.';
      if(event==='feedback')return m.notice;
      if(m.moves===1&&!m.notice)return 'Get behind the crate to push it toward the pad.';
      return '';
    },
    win:()=> 'You lined up behind each crate to push it toward a pad.',
    lose:()=> 'Undo a push and approach the crate from another side.'
  },
  garden: {
    goal(level){
      const dose=[2,4,5][level];
      return level?'Measure '+dose+' liters in one jug. The tank holds '+[0,11,13][level]+'.':'Measure 2 liters in one jug for the plants.';
    },
    react(m,event,level){
      if(m.ended||!['act','down','test','left','right','feedback'].includes(event))return '';
      const i=m.cursor,j=1-i,cap=level===2?[4,7]:[3,5],room=cap[j]-m.jugs[j];
      if(event==='left'||event==='right'){
        const free=cap[i]-m.jugs[i];
        return free?'The jug you picked has room for '+free+(free===1?' more liter.':' more liters.'):'This jug is full. Try pouring some out.';
      }
      if(m.notice.startsWith('The other jug is full'))return 'That jug has no room. Empty it before pouring into it.';
      if(m.notice.startsWith('This jug is empty')||m.notice.startsWith('Already empty'))return 'This jug is empty. Pick the other jug or fill this one.';
      if(m.notice.startsWith('Poured'))return m.jugs[i]===0?'Your pouring jug emptied. Check how much the other jug holds.':'The other jug filled up. Check how much stayed behind.';
      if(m.notice.startsWith('Jug emptied'))return 'Now water from the other jug can fit here.';
      if(m.notice.startsWith('Jug filled')||m.notice.startsWith('Already full'))
        return room?'This jug is full. The other has room for '+room+(room===1?' liter.':' liters.'):'Both jugs are full. Empty one to make room.';
      return '';
    },
    win(m,level){
      const dose=[2,4,5][level];
      return m.jugs[m.cursor]===dose?'The other jug filled up, leaving exactly '+dose+' liters behind.':'The pouring jug emptied when the other reached '+dose+' liters.';
    },
    lose(m,level){const left=[0,11,13][level]-m.drawn;return 'The tank had '+left+(left===1?' liter':' liters')+' left. Try moving water between jugs.';}
  },
  water: {
    goal:(level,m)=>m.objective,
    react:(m,event)=>['act','test','feedback'].includes(event)?m.notice:'',
    win:m=>m.takeaway,
    lose:m=>m.notice
  },
  solar: {
    goal:(level,m)=>m.objective,
    react(m,event,level){
      if(m.ended||!['left','right','point'].includes(event))return '';
      if(!m.shade&&event==='point'&&m.score%5!==0)return '';
      if(m.shade)return level===2?'The cloud blocks light. Get ready for the next sunny break.':'The cloud blocks light, so the battery fills more slowly.';
      const gap=m.orbit-m.angle;
      if(Math.abs(gap)>.26)return 'The sun is farther '+(gap>0?'right':'left')+'. Tilt toward it.';
      return level?'The panel faces the sun. Let it charge before turning again.':'The panel faces the sun. Watch the battery fill.';
    },
    win(m,level){return level===2?'Catching the sunny breaks gave your battery the charge it needed.':'Facing the sun helped your panel fill the battery.';},
    lose(m){return 'Your battery reached '+m.batteryPercent()+'%. Try following the sun earlier.';}
  },
  fireflies: {
    goal(level){return level?'Match four fireflies to their plugs in '+[0,3,4][level]+' swaps or fewer.':'Make each firefly light its matching plug.';},
    react(m,event){
      if(m.ended)return '';
      const [,lit,,plug]=m.read();
      if(m.phase==='sweep')return event==='test'?'Watch each firefly and the plug it lights.':'';
      if(m.notice.includes('plug held.'))return m.notice.startsWith(lit+' plug held.')
        ?'One plug is in your hand. Make a different firefly blink.'
        :'You picked a different firefly. Swap the two plugs now.';
      if(m.notice.startsWith('Plug released'))return 'That plug went back. Pick two different fireflies to trade plugs.';
      if(m.notice.startsWith('Plugs exchanged')&&(event==='act'||event==='feedback'))return 'Two plugs traded places. Flash a firefly to check its wire.';
      if(['left','up','right','down','feedback'].includes(event))
        return lit===plug?'The '+lit.toLowerCase()+' firefly lights its matching plug.':'The '+lit.toLowerCase()+' firefly lights the '+plug.toLowerCase()+' plug. Trace that wire.';
      return '';
    },
    win(){return 'Trading plugs made every flash arrive at its matching spot.';},
    lose(){return 'Your swaps ran out. Trace two wires before trading their plugs.';}
  },
  circuit: {
    goal:(level,m)=>m.objective,
    react:(m,event)=>m.ended||!['act','feedback'].includes(event)?'':m.notice,
    win:m=>m.takeaway
  },
  factory: {
    goal(level,m){return level===2?'Aim early so the belt keeps moving. Sort all '+m.goal+' shapes in 8 moves.':
      'Sort '+m.goal+' shapes in '+[7,6][level]+' moves or fewer.';},
    react(m,event,level){
      if(m.ended)return '';
      if(!m.running){
        if(event==='act'||(event==='feedback'&&m.notice.includes('middle bin')))
          return 'The '+['ball','block','cone'][m.layout]+' bin is in the middle. Check the shape order.';
        return '';
      }
      if(m.notice.includes('Bins stay fixed'))return 'The belt is moving. Aim the slide at a bin.';
      const item=m.read()[1].toLowerCase();
      if(m.notice.includes(' waiting.'))return 'A '+item+' is waiting. Aim at the bin with that shape.';
      if(event==='point')return m.score+(m.score===1?' shape':' shapes')+' sorted. A '+item+' comes next.';
      if(event==='test')return 'A '+item+' is coming. Look for its matching bin.';
      if((event==='left'||event==='right')&&m.travel===[7,6,8][level])return 'You used your last move.';
      return '';
    },
    win(m){return 'Your bin order helped you sort every shape in '+m.travel+' moves.';},
    lose(m){return m.notice.startsWith('The belt jammed')?'Look at the next shape and aim before it reaches the slide.':
      'Put a shape you see often in the middle to shorten trips.';}
  }
};
