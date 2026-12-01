// Each cue uses the controls of the round the child is already playing.
const questTutorials = {
  racecar: [
    {text:'Hold Brake before a tight turn.',keys:['act']},
    {text:'Steer through the gap between cones.',keys:['left','right'],ready:m=>m.score>0}
  ],
  flight: [
    {text:'Draw a crease on one wing.',keys:['act'],accept:m=>m.canFold()},
    {text:'Throw toward the flag.',keys:['test']}
  ],
  ferry: [
    {text:'Tap empty spots to load your crates.',keys:['act'],accept:m=>m.launchState().ready,ready:m=>m.launchState().ready},
    {text:'Tap Sail and watch both ends.',keys:['test'],accept:m=>Boolean(m.run)}
  ],
  lander: [
    {text:'Let it fall a little, then tap Thrust.',keys:['act']},
    {text:'Steer gently toward the landing pad.',keys:['left','right'],ready:m=>m.won}
  ],
  construction: [
    {text:'Add a cable across one empty space.',keys:['act'],observe:m=>m.read()[1],accept:(m,k,before)=>m.read()[1]!==before},
    {text:'Test the frame and watch the roof.',keys:['test'],accept:m=>Boolean(m.run)}
  ],
  bridge: [
    {text:'Put a brace in a section with a gold block.',keys:['act']},
    {text:'Test the bridge with the cart.',keys:['test']}
  ],
  'train-yard': [
    {text:'Turn a track so its ends line up.',keys:['act']},
    {text:'Send the train and follow its wheels.',keys:['test'],accept:m=>Boolean(m.run)}
  ],
  marble: [
    {text:'Tilt toward the first gold ring.',keys:['up','right','down','left']},
    {text:'Tilt the other way to slow the marble.',keys:['up','right','down','left']}
  ],
  garden: [
    {text:'Pick a jug and fill it.',keys:['act'],observe:m=>m.drawn,accept:(m,k,before)=>m.drawn>before,ready:m=>m.jugs.some(v=>v>0)},
    {text:'Pour its water into the other jug.',keys:['test'],observe:m=>m.jugs[m.cursor],accept:(m,k,before)=>m.jugs[m.cursor]<before}
  ],
  water: [
    {text:'Turn a floating arm toward a basket.',keys:['act']},
    {text:'Let the bottles go. Watch them drift.',keys:['test']}
  ],
  solar: [
    {text:'Point the panel at the sun.',keys:['right','left']},
    {text:'Follow the sun as the battery fills.',keys:[],ready:m=>m.charge>=3}
  ],
  fireflies: [
    {text:'Make a firefly blink. Follow its wire.',keys:['left','up','right','down']},
    {text:'Pick up its plug.',keys:['act']},
    {text:'Blink another firefly, then trade their plugs.',keys:['left','up','right','down','act'],observe:m=>m.read()[3],accept:(m,k,before)=>k==='act'&&m.read()[3]!==before}
  ],
  rover: [
    {text:'Drive one square toward a crate.',keys:['up','right','down','left'],observe:m=>m.rover,accept:(m,k,before)=>m.rover!==before},
    {text:'Get behind a crate. Push it one square.',keys:['up','right','down','left'],accept:m=>m.pushes>0,ready:m=>m.pushes>0}
  ],
  circuit: [
    {text:'Press a switch. Watch the lamps.',keys:['act']},
    {text:'Pick another switch. Find its gold rings.',keys:['up','right','down','left','act']}
  ],
  factory: [
    {text:'Move the bins. Watch their shapes.',keys:['act'],observe:m=>m.layout,accept:(m,k,before)=>m.layout!==before,ready:m=>m.running},
    {text:'Start the belt.',keys:['test'],accept:m=>m.running,ready:m=>m.running},
    {text:'Aim the slide at the matching bin.',keys:['left','right'],accept:m=>m.score>0,ready:m=>m.score>0}
  ],
  balance: [
    {text:'Slide the orange stack or add a weight.',keys:['left','right','up','down'],observe:m=>m.slot*m.weight,accept:(m,k,before)=>m.slot*m.weight!==before},
    {text:'Test the beam. Does it sit level?',keys:['act']}
  ]
};

// Pete responds to the move or test the player just made.
const questCoaches = {
  racecar:{
    goal:(level,m)=>m.objective,
    react(m,event){
      if(event==='point'){
        if(m.won)return '';
        const gate=m.read()[2],lane=gate.split(' ')[0];
        const hazard=m.nextHazard();
        if(hazard?.type==='sweeper')return 'Watch the moving barrier. Go around it.';
        if(hazard?.type==='tires')return 'Go around the tire stack, then line up for the gate.';
        if(hazard?.type==='puddle')return 'Go around the puddle or brake before you reach it.';
        if(gate.endsWith('wet'))return 'Gate cleared! The next bend is wet. Brake early.';
        return 'Gate cleared! Aim for the '+lane.toLowerCase()+' lane next.';
      }
      if(event==='act'&&!m.skid)return 'Hold Brake for the bend. Release it to speed up.';
      if(event!=='feedback')return '';
      if(m.notice.startsWith('Back on'))return 'Back on the road. Line up for the next gate.';
      if(m.notice.startsWith('Missed'))return m.skid?.cone!==undefined?'Cone hit! Change lanes before the cones.':'You missed the gap. Aim for the green strip.';
      if(m.notice.startsWith('Hit a tire'))return 'Tire stack hit! Pick a clear lane before the stack.';
      if(m.notice.startsWith('Hit the sweeping'))return 'Barrier hit! Go around it when it moves past.';
      if(m.notice.startsWith('Slid through a puddle'))return 'That puddle was slippery. Brake or go around it.';
      if(m.notice.startsWith('Slid'))return 'You slid off the wet road. Brake earlier next time.';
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
    goal:level=>'Fold your plane and fly past the '+[6,9,12][level]+'-meter flag.',
    react(m,event,level){
      const short=/^(\d+(?:\.\d+)?) m!/.exec(m.notice);
      if(event==='feedback'&&short){
        const [,speed]=m.read()[1].split(' at ');
        const next=parseFloat(speed)<16?'Try a faster throw.':parseFloat(m.read()[1])>40?'Lower your throwing angle.':'Raise your throwing angle.';
        const target=[6,9,12][level];
        if(Number(short[1])>=target)return 'Just shy of the '+target+'-meter flag. '+next;
        return 'You flew '+short[1]+' meters. Aim for '+target+' meters. '+next;
      }
      if(event==='act')return m.foldCount()>0?'Add another fold, or throw to see how it flies.':'Draw a fold, or throw this preset.';
      if(event==='test')return 'Watch where the nose touches down.';
      return '';
    },
    win:m=>'Your plane flew '+m.read()[3]+'. Folded-up wings catch less air here.',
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
      'Land gently with little fuel. Use short bursts to slow down.'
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
    goal:level=>[
      'Brace the first section so the cart can cross.',
      'Brace the first two sections so the cart can cross.',
      'Brace every section. The middle needs two braces.'
    ][level],
    react:(m,event)=>{
      if(event==='feedback')return m.notice;
      if(event==='left'||event==='right')return 'You picked the '+m.read()[3]+' section.';
      return '';
    },
    win:()=> 'Your braces made triangles that held the cart up.',
    lose:()=> 'Count the gold blocks in the section where the cart stopped.'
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
      return '';
    },
    win:()=> 'Tilting back slowed the marble enough for the cup to catch it.',
    lose:()=> 'Steer around the hole. Tilt back earlier to slow down.'
  },
  balance:{
    goal:level=>level===2?'Balance both blue stacks using one orange stack.':'Make the beam level for all three loads.',
    react:(m,event)=>{
      if(event==='point')return 'The beam sits level. A new blue load is coming.';
      if(event==='feedback'&&m.notice.includes('dips'))return m.notice;
      if(event==='left'||event==='right')return 'The orange stack is on mark '+m.slot+'.';
      if(event==='up'||event==='down')return 'The orange stack now has '+m.weight+' '+(m.weight===1?'weight.':'weights.');
      return '';
    },
    win:()=> 'Farther from the middle, a lighter stack can balance a heavier one.',
    lose:()=> 'Watch which side dips. Move the orange stack one mark.'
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
    goal(level){return level===2?'Catch four bottles. Each basket holds just two.':'Guide all three bottles into the basket.';},
    react(m,event){
      if(m.ended)return '';
      if(m.notice.includes('reached a full basket'))return 'One basket filled up. Turn an arm toward the other basket.';
      if(m.notice.includes('missed the basket'))return m.score+' of '+m.goal+' caught. Which arm could guide the others?';
      if(event==='act'||(event==='feedback'&&m.notice.startsWith('Boom ')))return 'This arm now guides bottles '+m.read()[1].split(' ').pop().toLowerCase()+'.';
      if(event==='test')return 'Follow one bottle. Where does it change direction?';
      if(event==='point')return m.score+' of '+m.goal+' bottles caught. Watch the next one.';
      return '';
    },
    win(m,level){return level===2?'Your arms steered two bottles into each basket. Both had room.':level===0?'The stream carried bottles forward. Your floating arm steered some sideways.':'The stream carried bottles forward. Your floating arms steered some sideways.';},
    lose(){return 'Follow a missed bottle. Try turning the arm it passed.';}
  },
  solar: {
    goal(level){return level?'Fill the battery by sunset. Each turn uses a little charge.':'Point the panel at the sun. Fill the battery by sunset.';},
    react(m,event,level){
      if(m.ended||!['left','right','point'].includes(event))return '';
      if(!m.shade&&event==='point'&&m.score%5!==0)return '';
      if(m.shade)return 'A cloud blocks some sunlight. The battery fills more slowly.';
      const gap=m.orbit-m.angle;
      if(Math.abs(gap)>.26)return 'The sun is farther '+(gap>0?'right':'left')+'. Tilt toward it.';
      return level?'The panel faces the sun. Let it charge before turning again.':'The panel faces the sun. Watch the battery fill.';
    },
    win(m,level){return level?'You kept the panel facing the sun while it charged.':'Facing the sun helped your panel fill the battery.';},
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
    goal(level){return level?'Turn on all nine lamps in '+[0,5,6][level]+' presses or fewer.':'Turn on all nine lamps.';},
    react(m,event,level){
      if(m.ended)return '';
      if(['left','up','right','down'].includes(event))return 'This switch flips '+parseInt(m.read()[3],10)+' lamps. Look for their gold rings.';
      if(!['act','point','feedback'].includes(event))return '';
      if(level&&[0,5,6][level]-m.moves===1)return 'One press left. Which gold rings cover the dark lamps?';
      return m.score+' of 9 lamps on. Pressing this switch again flips them back.';
    },
    win(){return 'Each switch flipped a group. Together your presses lit every lamp.';},
    lose(){return 'Look for gold rings around dark lamps before your next press.';}
  },
  factory: {
    goal(level,m){return 'Sort '+m.goal+' shapes in '+[7,6,8][level]+' moves or fewer.';},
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
    lose(){return 'Put a shape you see often in the middle to shorten trips.';}
  }
};
