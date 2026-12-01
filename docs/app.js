const pathways={C:['Civil engineering','Designing bridges, roads, buildings, water systems, and safer communities.','Try a bridge-load test or sketch a safer route through your school.'],M:['Mechanical engineering','Designing machines, moving parts, sports equipment, vehicles, and robots.','Redesign a paper mechanism, launcher, or small moving model.'],E:['Electrical engineering','Working with circuits, sensors, power, electronics, and communication devices.','Build a simple circuit or map the sensors in an everyday device.'],S:['Computer & software engineering','Creating apps, games, code, AI tools, and systems that process information.','Prototype an app screen, game rule, or short program that solves a real problem.'],Env:['Environmental engineering','Protecting water, air, land, ecosystems, and community health.','Test a simple water-filter idea or audit one way your school could reduce waste.'],B:['Biomedical engineering','Designing technology that helps people stay healthy or recover from injury.','Sketch a more comfortable medical or accessibility tool for a real user.'],Ch:['Chemical & materials engineering','Creating useful substances and improving materials such as batteries, plastics, fabrics, and medicines.','Compare materials for strength, stretch, water resistance, or reuse.'],A:['Aerospace engineering','Designing aircraft, spacecraft, satellites, drones, and exploration technology.','Run a paper-airplane redesign challenge and record what changes its flight.']};
const pathwayDetails={C:['Civil engineers plan and improve the built systems that connect and support communities.','Bridges, buildings, roads, accessible paths, drainage, and water systems.','Geometry, forces, materials, mapping, safety, and listening to the people who use a place.','Try sketching two routes to a community garden. Compare access, safety, and how rain might affect each one.','Mechanical, environmental, electrical, and planning teams.'],M:['Mechanical engineers design and test things that move, transfer energy, or help someone do a task.','Machines, robots, vehicles, tools, sports equipment, and heating or cooling systems.','Motion, forces, energy, mechanisms, materials, and repeated prototype testing.','Build a paper mechanism. Change one feature at a time and record how its movement changes.','Electrical, computer, materials, biomedical, and aerospace teams.'],E:['Electrical engineers work with electricity, signals, sensors, and power systems.','Circuits, motors, communication devices, sensors, controls, and electric power.','Energy, circuits, signals, measurement, safety, and reliability.','Map the sensors in an everyday device, or build a simple low-voltage circuit with appropriate supervision.','Mechanical, computer, biomedical, and energy teams.'],S:['Computer and software engineers create programs and computing systems that help people or control technology.','Apps, games, websites, data systems, device software, and automation.','Logic, algorithms, data, debugging, interface design, security, and testing edge cases.','Sketch a school-help app. List its steps, then describe what it should do when someone makes a mistake.','Every engineering area, because modern products and infrastructure often use software.'],Env:['Environmental engineers reduce risks to people and ecosystems by improving how water, air, land, and waste are managed.','Water treatment, stormwater, pollution prevention, recycling, and community health systems.','Water and air quality, ecosystems, chemistry, measurement, and balancing environmental and community needs.','Observe where rainwater flows near school and sketch one way to slow or filter runoff. Do not drink test water.','Civil, chemical, biological science, and community partners.'],B:['Biomedical engineers design and test technology around health, the human body, and people’s needs.','Medical devices, health sensors, imaging tools, assistive technology, and rehabilitation equipment.','Body systems, materials, measurement, comfort, safety, and careful testing with users.','Pick a daily task that is difficult for someone and sketch a tool that could help. Ask what the user would want changed.','Patients, clinicians, mechanical, electrical, materials, and software teams.'],Ch:['Chemical and materials engineers create or improve materials and processes so products work safely and reliably.','Batteries, medicines, fabrics, plastics, food production, and material reuse.','Material properties, mixtures, reactions, separation, safety, and scaling a process.','Compare two safe materials for stretch or water resistance. Keep the test fair and record what you observe.','Environmental, biomedical, mechanical, and manufacturing teams.'],A:['Aerospace engineers design vehicles and systems that fly through the air or travel in space.','Aircraft, drones, satellites, spacecraft, flight controls, and exploration robots.','Forces, motion, energy, structures, navigation, computing, and careful testing.','Change one feature of a paper airplane, launch from the same place several times, and compare the distances.','Mechanical, electrical, computer, and materials teams.']};

const tracks={
 elementary:{label:"Community Design Quest",games:[
  {title:'A rainy-day problem',scene:'🏫  🌧️  🧒',instruction:'The walk to the school garden gets slippery after rain. Add someone you want your invention to help.',options:[['🧒','Add a friend'],['👵','Add a grandparent'],['🐕','Add a service dog']],feedback:'Added to your story! Engineers begin by caring about the people they help.'},
  {title:'Your design promise',scene:'🌧️  ➜  🌻',instruction:'Choose one promise for your new garden path.',options:[['🛟','Keep it safe'],['♿','Make it easy to use'],['🌎','Care for nature']],feedback:'Promise saved! Every engineering idea has a job it needs to do.'},
  {title:'Open the build box',scene:'🧱  🪵  🟫',instruction:'Choose a material to try in your first path design.',options:[['🧱','Try brick'],['🪵','Try wood'],['🟫','Try stepping stones']],feedback:'Blueprint updated! First ideas are meant to be tested, not perfect.'},
  {title:'Rain test!',scene:'🌧️  🛤️  ✨',instruction:'The rain arrives. Choose your next engineer move.',options:[['🔎','Watch what happens'],['✏️','Change the design'],['🗣️','Listen to the user']],feedback:'That is how engineers grow an idea: test, listen, and improve.'}
 ],result:{title:"You are a Community Engineer!",text:"You helped someone, chose what mattered, made an idea, and improved it. That is real engineering-not getting one perfect answer the first time.",next:["Draw your garden path or another helpful invention.","Circle one thing it must do: be safe, easy to use, fun, or kind to nature.","Tell someone what you would test and change next."]}},
 middle:{label:'Middle school · Engineering interests',questions:[
 ['If you could fix or improve one thing at your school, what would it be?',[['A cracked sidewalk or unsafe stairwell','C'],['Recycling bins that students find and use','Env'],['A vending machine or locker that keeps jamming','M'],['An app that helps students find classrooms or buses','S']]],
 ['Which class project would you be most excited to build?',[['A tower or bridge from spaghetti or popsicle sticks','C'],['A small working car or catapult','M'],['A blinking light or simple alarm circuit','E'],['A short animation or mini-game on a computer','S']]],
 ['Your backpack strap keeps snapping. What part interests you most?',[['Why the shape of the strap makes it rip','M'],['Whether a different fabric would stretch less','Ch'],['A tiny sensor that beeps before it breaks','E'],['Redesigning the whole bag to feel better on someone’s back','B']]],
 ['Which kind of puzzle is most fun for you?',[['Taking apart a toy to see how the gears move','M'],['Following clues in order to crack a code','S'],['Untangling a mess of wires or lights','E'],['Figuring out the best route on a map','C']]],
 ['Your neighborhood keeps flooding after big storms. What would you work on?',[['Better drains, sidewalks, or a small bridge','C'],['Testing whether floodwater is safe or dirty','Env'],['A sensor that warns when water is rising','E'],['Using past-storm data to predict flooding','S']]],
 ['Which invention would make you most proud to help build?',[['A robot arm that helps sort recycling','M'],['A wearable that reminds someone to take medicine','B'],['A safer battery for phones','Ch'],['A tiny satellite that photographs Earth','A']]],
 ['Your gaming controller or remote stops working. What do you check first?',[['Whether a wire or battery is loose','E'],['Whether the game or app has a glitch','S'],['Whether a button or gear is stuck','M'],['Whether the plastic case is cracked or worn out','Ch']]],
 ['Your school wants a new outdoor hangout space. What part excites you most?',[['Planning paths, benches, and ramps','C'],['Picking plants that need little water','Env'],['Adding solar-powered lights','E'],['Designing a touchscreen kiosk with school information','S']]],
 ['Which everyday question would you most want to answer?',[['How do buildings stay standing in an earthquake?','C'],['How can we get plastic out of the ocean?','Env'],['How does a smartwatch count a heartbeat?','B'],['How does a heavy plane stay in the air?','A']]],
 ['In a group project, which role would you choose?',[['Sketch the design and plan how it should work','C'],['Build the model and make sure it moves','M'],['Write the steps or organize the group’s data','S'],['Check how the finished design affects people or nature','Env']]],
 ['If you had a box of craft and hardware supplies, what would you build?',[['A small car, ramp, or launcher','M'],['A circuit that lights up or makes noise','E'],['A model rocket or glider','A'],['Something stretchy, waterproof, or color-changing','Ch']]],
 ['Which result would feel most satisfying to see?',[['A tower holding far more weight than expected','C'],['Your code running exactly as planned','S'],['A device that helps someone move or feel better','B'],['A park or stream looking cleaner than before','Env']]],
 ['Your school’s sports teams ask for help. Which problem would you pick?',[['Designing a safer helmet or knee pad','B'],['Finding a better material for running-shoe soles','Ch'],['Building a camera setup that tracks player speed','E'],['Building an app that tracks team statistics','S']]],
 ['Which tool would you most want to learn?',[['A 3D printer or basic building kit','M'],['A coding environment or game maker','S'],['A circuit kit with wires, batteries, and lights','E'],['A model-building or map-drawing tool','C']]],
 ['Which topic would you pick to learn more about?',[['How engines, machines, and motion work','M'],['How electricity, magnets, and signals work','E'],['How the human body and medical tools work','B'],['How weather, water, and ecosystems work','Env']]],
 ['A delivery must reach a place with no roads. Which solution sounds most fun?',[['Designing a path or small bridge','C'],['Building a drone to fly it in','A'],['Programming the drone’s flight path','S'],['Designing lightweight packaging so nothing breaks','Ch']]],
 ['Pick a challenge for a school invention fair.',[['Make a classroom use less electricity','E'],['Make a cafeteria produce less trash','Env'],['Make a home task easier with a machine','M'],['Make a medical tool more comfortable for kids','B']]],
 ['Fast forward ten years: which project would you be most excited to work on?',[['A new stadium, bridge, or water park','C'],['A robot or electric go-kart','M'],['An app or game that makes people’s lives easier','S'],['A plane, drone, spacecraft, or flying car','A']]]
 ]},
 high:{label:'High school · Engineering pathways',questions:[
 ['A city is growing fast. Which problem would you take on?',[['Planning safer transit, streets, and public spaces','C'],['Reducing urban heat and stormwater runoff','Env'],['Designing connected traffic signals','E'],['Building a data tool for city services','S']]],
 ['A Mars mission needs a new system. What would you build?',[['A lightweight landing structure','A'],['A rover’s moving arm and wheels','M'],['Power generation and communication','E'],['Software that navigates the mission','S']]],
 ['A hospital wants patients to feel less stressed. What would you work on?',[['A more comfortable wearable monitor','B'],['A scheduling system that predicts wait times','S'],['Materials that make equipment easier to clean','Ch'],['A reliable sensor that catches warning signs','E']]],
 ['A campus wants better phone charging stations. Which part would you work on?',[['Improving battery chemistry','Ch'],['Designing a safer charging circuit','E'],['Reducing energy waste in the building','Env'],['Designing a compact stand that holds phones while they charge','M']]],
 ['Which transportation project would you join?',[['Designing a bridge that handles heavier traffic','C'],['Improving the parts that move an electric vehicle','M'],['Creating vehicle-to-vehicle communication','E'],['Writing software that optimizes routes','S']]],
 ['After a hurricane, which system would you help rebuild?',[['Roads, drainage, and shelters built to withstand future storms','C'],['Drones that inspect hard-to-reach areas','A'],['Emergency power and warning sensors','E'],['A map that helps people find safe routes','S']]],
 ['A factory keeps producing faulty parts. Where would you start?',[['Improving the moving parts on a production line','M'],['Using sensors to find problems earlier','E'],['Writing software to identify patterns in the data','S'],['Choosing a material that is more consistent','Ch']]],
 ['Pollution threatens a town’s drinking-water source. What would you work on?',[['Protecting the land and streams that feed the water source','Env'],['Designing a process that removes pollutants from the water','Ch'],['Upgrading pipes and pumping systems','C'],['Installing sensors that report water quality','E']]],
 ['A farm wants to grow more food with fewer resources. Which idea stands out?',[['Designing an irrigation plan that saves water','Env'],['Building a machine that sorts crops','M'],['Using sensors to measure soil conditions','E'],['Creating software that predicts harvest needs','S']]],
 ['Which accessibility project would you work on?',[['An artificial limb or rehabilitation device','B'],['A smoother wheelchair ramp and route','C'],['A control system that helps a chair move safely','E'],['An app that maps accessible entrances','S']]],
 ['A community wants to prepare for hotter summers. What would you study?',[['Cooler roofs and shade structures','C'],['Air quality and neighborhood heat patterns','Env'],['Efficient cooling controls','E'],['A dashboard that shares heat-risk information','S']]],
 ['An autonomous vehicle team needs help. Which part would you work on?',[['The code that makes driving decisions','S'],['The cameras, radar, and electronics','E'],['The steering, braking, and moving hardware','M'],['How it safely travels on roads and intersections','C']]],
 ['A medical team needs faster ways to analyze images. What would you explore?',[['A tool that helps doctors spot patterns','S'],['A sensor that captures clearer signals','E'],['A material for safer imaging equipment','Ch'],['A device designed around patient comfort','B']]],
 ['A handheld medical device must withstand rain, drops, and heat. Which part would you work on?',[['Testing new coatings or materials made from combined layers','Ch'],['Redesigning the mechanism that opens and closes','M'],['Reducing its environmental footprint','Env'],['Making the interface easier for people to use','B']]],
 ['A satellite team is planning an Earth-observation mission. Which role fits best?',[['Designing its orbit and flight systems','A'],['Building the power and communications hardware','E'],['Writing code to process satellite images','S'],['Choosing materials that survive extreme temperatures','Ch']]],
 ['A school is building a new science wing. Which part would you work on?',[['The foundation, structure, and accessible layout','C'],['Ventilation that reduces indoor air pollution','Env'],['The electrical distribution and lab controls','E'],['The building-management software','S']]],
 ['Which clean-energy project would you choose?',[['Making a grid more stable during peak demand','E'],['Planning where solar and wind projects should go','C'],['Measuring environmental impacts of new projects','Env'],['Writing software that forecasts energy use','S']]],
 ['A team is building a robot to help people with limited mobility. Which part would you work on?',[['The arms, drivetrain, and mechanical motion','M'],['The sensors and control electronics','E'],['The code that plans its actions','S'],['A gripper designed around the user’s movement and comfort','B']]],
 ['A company is redesigning a household cleaner. What would you work on?',[['Testing a formula with less harmful ingredients','Ch'],['Designing packaging that is easier to recycle','Env'],['Building a dispenser that delivers the right amount','M'],['Adding a sensor that detects when the dispenser is empty','E']]],
 ['Which part of an aircraft would you like to improve?',[['How aircraft wings and structures handle loads','A'],['How engines use fuel more efficiently','M'],['How flight-control systems communicate','E'],['How software plans safer flight paths','S']]],
 ['A physical therapist wants a better way to track recovery. What would you design?',[['A wearable that measures movement safely','B'],['A device that supports repeated exercises','M'],['An app that shows progress over time','S'],['A fabric that is flexible and comfortable to wear','Ch']]],
 ['A flood-prone region needs a long-term plan. What would you contribute?',[['A model for drainage, levees, and road elevations','C'],['A plan to protect wetlands and water quality','Env'],['Software that predicts flood risk from data','S'],['Sensors that report river levels in real time','E']]],
 ['Which connected-device problem is most interesting?',[['Protecting the software from security risks','S'],['Designing low-power electronics','E'],['Making the enclosure durable and repairable','M'],['Creating a health-monitoring feature for users','B']]],
 ['A delivery company wants packaging that creates less waste. What would you test?',[['A new reusable or compostable material','Ch'],['A design that uses less packaging overall','Env'],['A machine that packs items more reliably','M'],['A tracking system that reduces failed deliveries','S']]],
 ['A public-health department needs better community data. What would you build?',[['A device that makes testing more comfortable','B'],['A model that identifies health trends','S'],['Sensors that monitor a local environmental exposure','E'],['A safer water or air system for neighborhoods','Env']]],
 ['A drone company wants to inspect power lines. Which challenge would you choose?',[['Keeping the drone stable in wind','A'],['Designing its cameras and electrical systems','E'],['Building a light but durable frame','M'],['Writing software that detects line damage','S']]],
 ['A building must use less energy and last for decades. What interests you most?',[['Designing its structural system for a changing climate','C'],['Selecting low-carbon, durable materials','Ch'],['Using controls to reduce lighting and power use','E'],['Measuring its water and environmental performance','Env']]],
 ['Your project team has a large set of product data. What would you do with it?',[['Finding useful patterns with code','S'],['Connecting the data to a physical system model','C'],['Testing how a moving mechanism affects the results','M'],['Evaluating the environmental tradeoffs','Env']]],
 ['A startup is redesigning a health product. What would you improve?',[['How it fits and feels for the person using it','B'],['The material’s safety and durability','Ch'],['The mechanism that makes it easy to use','M'],['The electronics that collect useful information','E']]],
 ['During an internship, which project would you choose first?',[['Inspecting a bridge or transportation project','C'],['Building and testing a machine prototype','M'],['Debugging a sensor board or power system','E'],['Developing a feature for a software product','S']]],
 ['Which final engineering project would you choose?',[['Roads and drainage that hold up better during storms','C'],['A machine that solves a hands-on problem','M'],['A digital tool people can use every day','S'],['A vehicle or system that explores beyond Earth','A']]],
 ['Which research question would you choose?',[['How can structures stay safe during earthquakes?','C'],['How can robots work safely beside people?','M'],['How can computers learn from real-world data?','S'],['How can spacecraft travel farther with limited power?','A']]],
 ['A school district wants safer buses. What would you work on?',[['A traffic-flow and pickup-area redesign','C'],['A system that tracks vehicle maintenance','M'],['Sensors that alert drivers to hazards','E'],['Software that plans more efficient routes','S']]],
 ['A company needs a new material for a medical device. What matters most to you?',[['How the material works with the human body','B'],['How its chemical properties can be tuned','Ch'],['How it can be manufactured reliably','M'],['How sensors could monitor it in use','E']]],
 ['A coastal community is preparing for sea-level rise. Which part would you work on?',[['Designing stronger seawalls and elevated infrastructure','C'],['Restoring ecosystems that reduce flood impacts','Env'],['Installing sensor networks for tides and storms','E'],['Creating models that show long-term risk','S']]],
 ['Which space technology would you most want to prototype?',[['A small satellite or flight system','A'],['A robotic arm for a rover','M'],['A power system for a remote mission','E'],['Software that guides a spacecraft autonomously','S']]],
 ['A product team is trying to cut its carbon footprint. Which work would you choose?',[['Redesigning the product with lower-impact materials','Ch'],['Measuring emissions across the product life cycle','Env'],['Making its mechanical system use less energy','M'],['Adding controls that reduce wasted power','E']]],
 ['A research lab needs to collect data from a remote river. What would you design?',[['A structure that safely supports the equipment','C'],['A water-quality sampling system','Env'],['A solar-powered sensor station','E'],['Software that turns measurements into useful forecasts','S']]],
 ['After college, which problem would you choose to work on?',[['Making buildings and transportation safer for more people','C'],['Creating a device that improves someone’s health','B'],['Building technology that protects ecosystems','Env'],['Designing aircraft or spacecraft for research missions','A']]],
 ['A company keeps missing deliveries. Which part of the system would you improve?',[['The roads, ports, and warehouses that move products','C'],['The machines that sort and package items','M'],['The tracking systems that report where items are','S'],['The battery and sensor systems inside smart shipments','E']]]
 ]}
};
const purdueMajorOptions = {
  C: [['Civil Engineering','Designs and improves structures, transport, and community infrastructure.'],['Construction Engineering','Focuses on planning and delivering built projects safely.']],
  M: [['Mechanical Engineering','Studies motion, machines, energy, and physical products.'],['Motorsports Engineering','Applies vehicle and performance engineering to racing systems.']],
  E: [['Electrical Engineering','Focuses on power, circuits, signals, and electronics.'],['Computer Engineering','Connects hardware, computing, and embedded systems.']],
  S: [['Computer Engineering','Builds computer hardware and the software close to it.'],['Industrial Engineering','Improves complex systems using data, people, and processes.']],
  Env: [['Environmental and Ecological Engineering','Works on environmental systems and sustainable solutions.'],['Environmental and Natural Resources Engineering','Connects engineering with land, water, and natural resources.']],
  B: [['Biomedical Engineering','Builds tools and systems for health and medicine.'],['Biological Engineering','Applies engineering to living systems, food, health, and the environment.']],
  Ch: [['Chemical Engineering','Designs processes that turn materials into useful products.'],['Materials Engineering','Studies why materials behave as they do and how to improve them.']],
  A: [['Aeronautics and Astronautics','Focuses on aircraft, spacecraft, and flight systems.'],['Mechanical Engineering','Connects to structures, motion, energy, and propulsion.']]
};
// These six original practice items use the three science competencies in the
// OECD PISA 2025 framework. They are learning activities, not PISA items.
const reasoningQuestions = [
  {
    competency: 'Explain a phenomenon',
    prompt: 'A solar garden light works after a sunny day but dims early after several cloudy days. Which explanation best fits the evidence?',
    options: ['Clouds permanently damage the lamp', 'Less sunlight reaches the panel, so the battery stores less energy', 'The switch creates less electricity at night', 'The lamp uses no energy when the sky is cloudy'],
    correct: 1,
    why: 'With less sunlight, the panel supplies less energy to charge the battery. The lamp may then run out of stored energy sooner.'
  },
  {
    competency: 'Design a fair investigation',
    prompt: 'You want to compare two insulation materials for a food container. How would you keep the test fair?',
    options: ['Use different containers, starting temperatures, and materials', 'Ask friends which material looks warmer', 'Use identical containers, starting temperatures, and insulation thicknesses. Change only the material', 'Test one material in winter and the other in summer'],
    correct: 2,
    why: 'Changing only the insulation makes it easier to connect a temperature difference to the material rather than another factor.'
  },
  {
    competency: 'Interpret evidence',
    prompt: 'Two equal-size rain gardens receive the same amount of runoff. Garden A lets 18 liters leave; Garden B lets 11 liters leave. What does this test show?',
    options: ['B reduced runoff more in this test, but more trials would strengthen the conclusion', 'B will always work better in every climate', 'A absorbed more water because 18 is larger', 'The test proves both gardens are equally effective'],
    correct: 0,
    why: 'Less runoff left Garden B in this trial. One test is evidence, but repeated tests in varied conditions would support a stronger claim.'
  },
  {
    competency: 'Evaluate information',
    prompt: 'A company advertises that its new water filter removes every pollutant. What evidence should you look for first?',
    options: ['A dramatic photo in the advertisement', 'A celebrity endorsement', 'Independent tests that name the pollutants, methods, and results', 'The number of people who liked the post'],
    correct: 2,
    why: 'A broad claim needs test methods and results that others can inspect. Independent testing helps check for bias.'
  },
  {
    competency: 'Make an informed decision',
    prompt: 'A town is choosing a lower-energy water treatment design. What should the team measure before recommending it?',
    options: ['Only the color of the equipment', 'Energy use and treated-water quality across repeated tests', 'Only the purchase price', 'How quickly the team can announce the project'],
    correct: 1,
    why: 'A treatment system must meet water-quality needs while using energy responsibly. Measure both across repeated tests.'
  },
  {
    competency: 'Evaluate and improve a design',
    prompt: 'Some people cannot finish crossing before the signal changes. What should the team do next?',
    options: ['Keep the timing because most people can cross', 'Increase the timing without observing the crossing again', 'Test revised timing with a range of users and measure safe crossing times', 'Remove the signal and ask walkers to decide themselves'],
    correct: 2,
    why: 'Test the revised timing with people who walk at different speeds. Their crossing times show whether the change gives them enough time.'
  }
];

const content = document.querySelector('#quiz-content');
let step = 0;
let choices = [];
let reasoningStep = 0;
let reasoningAnswers = Array(reasoningQuestions.length).fill(null);

function focusQuiz() {
  content.querySelector('#quiz-title')?.focus();
}

function showQuestion() {
  const [question, answers] = tracks.high.questions[step];
  const total = tracks.high.questions.length;
  const progress = `<p class="quiz-progress" id="question-progress">High school · Question ${step + 1} of ${total}</p><div class="quiz-progress-track" role="progressbar" aria-label="Interest quiz progress" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${step + 1}"><span style="width:${((step + 1) / total) * 100}%"></span></div>`;
  content.innerHTML = `<div class="quiz-wrap">${progress}<p class="quiz-round">${step < 10 ? 'People and places' : step < 20 ? 'Technology and systems' : step < 30 ? 'Evidence and impact' : 'Future challenges'}</p><h1 id="quiz-title" tabindex="-1" aria-describedby="question-progress">${question}</h1><div class="answers" role="group" aria-label="Choose the task that interests you most">${answers.map(([answer, category]) => `<button type="button" class="answer" data-category="${category}" aria-pressed="${choices[step] === category}">${answer}</button>`).join('')}<button type="button" class="answer" data-category="none" aria-pressed="${choices[step] === 'none'}">None of these</button></div><div class="quiz-nav"><button type="button" class="quiz-back" id="quiz-back">← ${step > 0 ? 'Previous question' : 'Introduction'}</button><button class="button button-primary" id="quiz-next" ${choices[step] ? '' : 'disabled'}>${step === total - 1 ? 'See my results' : 'Next question'} →</button></div><p class="disclaimer">Pick the work that interests you. This section does not test your ability.</p></div>`;
  content.querySelectorAll('.answer').forEach(button => button.addEventListener('click', () => {
    choices[step] = button.dataset.category;
    content.querySelectorAll('.answer').forEach(option => option.setAttribute('aria-pressed', String(option === button)));
    content.querySelector('#quiz-next').disabled = false;
  }));
  content.querySelector('#quiz-next').addEventListener('click', () => {
    if (!choices[step]) return;
    step++;
    if (step < total) showQuestion(); else showResult();
  });
  content.querySelector('#quiz-back').addEventListener('click', () => { if (step === 0) { showHighIntro(); focusQuiz(); } else { step--; showQuestion(); } });
  focusQuiz();
}

function showHighIntro() {
  content.innerHTML = `<div class="quiz-wrap"><p class="result-tag">High school · Engineering pathways</p><h1 id="quiz-title" tabindex="-1">Which engineering problems interest you?</h1><p class="result-text">In each of 40 situations, pick the task you'd want to do, or choose “None of these.” There are no right or wrong answers in this section. Your results suggest engineering fields and Purdue majors to explore.</p><p class="result-text">Plan 30-35 minutes including reflection. There is no timer. Afterward, you can try six optional questions about evidence and fair tests. They draw on the OECD PISA 2025 science framework.</p><button class="button button-primary" id="begin-high">Start the quiz →</button><p class="disclaimer">This is independent practice. It is not an official PISA test or a validated career assessment.</p></div>`;
  content.querySelector('#begin-high').addEventListener('click', showQuestion);
}

function showResult(celebrate = true) {
  const bank = tracks.high.questions;
  const scores = Object.fromEntries(Object.keys(pathways).map(code => [code, 0]));
  const opportunities = Object.fromEntries(Object.keys(pathways).map(code => [code, 0]));
  bank.forEach(([, options], index) => {
    if (choices[index] === 'none') return;
    options.forEach(([, code]) => opportunities[code]++);
    scores[choices[index]]++;
  });
  const answeredCount = choices.filter(choice => choice && choice !== 'none').length;
  const top = Object.keys(pathways).filter(code => scores[code] > 0)
    .sort((a, b) => scores[b] / opportunities[b] - scores[a] / opportunities[a] || scores[b] - scores[a] || a.localeCompare(b)).slice(0, 3);
  const cards = top.map(code => {
    const [work, examples, ideas, activity, team] = pathwayDetails[code];
    const evidence = bank.flatMap(([question, options], index) => {
      const picked = options.find(([, category]) => category === choices[index]);
      return picked?.[1] === code ? [[question, picked[0]]] : [];
    }).slice(0, 2);
    return `<li><h2>${pathways[code][0]}</h2><p>${pathways[code][1]}</p><div class="major-compare"><strong>Compare these Purdue majors</strong>${purdueMajorOptions[code].map(([major, difference]) => `<p><a href="${ofeMajorUrl(major)}" target="_blank" rel="noopener noreferrer">${major}<span class="sr-only"> (opens in a new tab)</span></a> - ${difference}</p>`).join('')}</div><dl class="pathway-detail"><dt>Work in this field</dt><dd>${work}</dd><dt>Example projects</dt><dd>${examples}</dd><dt>Ideas and skills</dt><dd>${ideas}</dd><dt>What you picked</dt><dd>You picked this kind of work ${scores[code]} time${scores[code] === 1 ? '' : 's'}. ${evidence.map(([question, answer]) => `<span class="answer-evidence">${question}<strong>${answer}</strong></span>`).join('')}</dd><dt>Try this</dt><dd>${activity}</dd><dt>People they work with</dt><dd>${team}</dd></dl></li>`;
  }).join('');
  content.innerHTML = `<div class="quiz-wrap"><p class="result-tag">Quiz complete</p><h1 id="quiz-title" tabindex="-1">Your engineering interests</h1><p class="result-text">${top.length ? `You chose an activity in ${answeredCount} of ${bank.length} situations. We adjusted the results for how often each field appeared in those situations. These results reflect your interests, not your skills or a recommendation to choose a particular major.${answeredCount < 3 ? ' You made only a few selections, so explore other fields too.' : ''}` : 'You chose “None of these” for every situation, so there are no interest results to show. You can take the quiz again or explore Purdue engineering majors.'}</p>${top.length ? `<ol class="pathway-results">${cards}</ol>` : '<p><a href="https://www.purdue.edu/futureengineers/engineeringmajors/">Explore Purdue engineering majors</a></p>'}<div class="download-actions"><button class="button button-primary" data-download-results>Download results as PDF</button></div><p class="disclaimer">Your download stays on your device. No email or account is needed.</p><section class="college-next"><p class="eyebrow">Explore college majors</p><h2>Compare two majors</h2><ol><li>Read each major's course plan. Which later classes would you want to take?</li><li>Try one project from your results. Notice which parts of the work you enjoy.</li><li>Ask a student or advisor what classes and team projects are like.</li></ol><p>At Purdue West Lafayette, students enter First-Year Engineering and explore specialties before transitioning to a major. Check <a href="https://www.purdue.edu/futureengineers/first-year-engineering/" target="_blank" rel="noopener">Purdue’s current First-Year Engineering page</a> for the process and preparation guidance, then browse the <a href="https://engineering.purdue.edu/Engr/Academics/Undergraduate/majors" target="_blank" rel="noopener">full major list</a>. Use the major list to look beyond your quiz results, too.</p></section><section class="reasoning-callout"><p class="eyebrow">Optional reasoning practice</p><h2>How would you test an idea?</h2><p>Answer six questions about evidence and fair tests. You'll see an explanation after each one.</p><button class="button button-primary" id="start-reasoning">Try the practice questions →</button></section><button class="button" id="retake-high">Retake quiz (clears answers)</button><button class="button restart" id="restart">Choose another grade</button><p class="disclaimer">Talk with a teacher or advisor before making college decisions. This quiz has not been validated as a career assessment.</p></div>`;
  content.querySelector('#retake-high').addEventListener('click', () => { step = 0; choices = []; showHighIntro(); focusQuiz(); });
  content.querySelector('#start-reasoning').addEventListener('click', () => { reasoningAnswers = Array(reasoningQuestions.length).fill(null); reasoningStep = 0; showReasoningQuestion(); });
  content.querySelector('#restart').addEventListener('click', () => { window.location.href = 'index.html#choose-track'; });
  focusQuiz();
  if (celebrate) window.celebrateCompletion?.();
}

function showReasoningQuestion() {
  const item = reasoningQuestions[reasoningStep];
  const picked = reasoningAnswers[reasoningStep];
  content.innerHTML = `<div class="quiz-wrap"><p class="quiz-progress" id="question-progress">Reasoning practice · ${reasoningStep + 1} of ${reasoningQuestions.length}</p><div class="quiz-progress-track" role="progressbar" aria-label="Reasoning practice progress" aria-valuemin="0" aria-valuemax="${reasoningQuestions.length}" aria-valuenow="${reasoningStep + 1}"><span style="width:${((reasoningStep + 1) / reasoningQuestions.length) * 100}%"></span></div><p class="quiz-round">${item.competency}</p><h1 id="quiz-title" tabindex="-1" aria-describedby="question-progress">${item.prompt}</h1><div class="answers" role="group" aria-label="Choose the strongest answer">${item.options.map((option, index) => `<button type="button" class="answer reasoning-answer" data-reasoning-answer="${index}" aria-pressed="${picked === index}" ${picked !== null ? 'disabled' : ''}>${option}</button>`).join('')}</div>${picked !== null ? `<div class="reasoning-feedback ${picked === item.correct ? 'correct' : 'retry'}" role="status"><strong>${picked === item.correct ? 'Correct.' : 'Look at the evidence again.'}</strong><p>${item.why}</p><p><strong>Strongest answer:</strong> ${item.options[item.correct]}</p></div><button class="button button-primary" id="reasoning-next">${reasoningStep === reasoningQuestions.length - 1 ? 'Review my answers' : 'Next question'} →</button>` : '<p class="disclaimer">Choose the strongest answer. The explanation appears right away.</p>'}</div>`;
  content.querySelectorAll('[data-reasoning-answer]').forEach(button => button.addEventListener('click', () => {
    reasoningAnswers[reasoningStep] = Number(button.dataset.reasoningAnswer);
    showReasoningQuestion();
    const feedback = content.querySelector('.reasoning-feedback');
    if (feedback) { feedback.tabIndex = -1; feedback.focus(); }
  }));
  content.querySelector('#reasoning-next')?.addEventListener('click', () => { reasoningStep++; if (reasoningStep < reasoningQuestions.length) showReasoningQuestion(); else showReasoningResult(); });
  focusQuiz();
}

function showReasoningResult() {
  const correct = reasoningQuestions.filter((item, index) => reasoningAnswers[index] === item.correct).length;
  content.innerHTML = `<div class="quiz-wrap"><p class="result-tag">Reasoning practice complete</p><h1 id="quiz-title" tabindex="-1">Science practice review</h1><p class="result-text">You chose the strongest answer on ${correct} of ${reasoningQuestions.length} questions. Read the explanations for any you missed. This short practice set does not measure your overall science ability.</p><ol class="reasoning-review">${reasoningQuestions.map((item, index) => `<li><strong>${item.competency}</strong><span>${reasoningAnswers[index] === item.correct ? '✓ Strongest answer chosen' : 'Review this answer'}</span><p>${item.why}</p></li>`).join('')}</ol><p class="disclaimer">Question design was informed by the <a href="https://pisa-framework.oecd.org/science-2025/" target="_blank" rel="noopener">OECD PISA 2025 Science Framework</a> and its emphasis on explaining phenomena, evaluating investigations, and using information to decide. This is independent practice, not an official PISA assessment.</p><div class="download-actions"><button class="button button-primary" data-download-results>Download practice review as PDF</button><button class="button" id="return-interests">Back to my interest results</button></div><button class="button button-primary" id="retry-reasoning">Try again</button><button class="button restart" id="restart">Choose another grade</button></div>`;
  content.querySelector('#return-interests').addEventListener('click', () => showResult(false));
  content.querySelector('#retry-reasoning').addEventListener('click', () => { reasoningAnswers = Array(reasoningQuestions.length).fill(null); reasoningStep = 0; showReasoningQuestion(); });
  content.querySelector('#restart').addEventListener('click', () => { window.location.href = 'index.html#choose-track'; });
  focusQuiz();
  window.celebrateCompletion?.();
}

document.querySelector('.track-card[data-track="elementary"]')?.addEventListener('click', () => { window.location.href = 'elementary.html'; });
if (content) showHighIntro();
