// The 18 scenarios and eight engineering areas come from the Middle school question bank.
const pathways = {
  C: ['Civil engineering', 'Plans and improves the places and systems communities use every day.', 'Bridges, roads, buildings, ramps, drainage, and clean water systems.', 'Forces, maps, materials, safety, and designing with the people who use a place.', 'Sketch two routes to a school garden. Compare which is safer, easier to use, and less likely to flood.', 'Architects, environmental engineers, planners, and construction crews.'],
  M: ['Mechanical engineering', 'Designs things that move, transfer energy, or help people do a task.', 'Machines, vehicles, robots, sports equipment, tools, and heating or cooling systems.', 'Motion, forces, energy, mechanisms, materials, and testing moving parts.', 'Build a paper mechanism. Change one part and record how the movement changes.', 'Electrical, computer, materials, and aerospace engineers.'],
  E: ['Electrical engineering', 'Makes electricity and signals useful in devices and larger systems.', 'Circuits, motors, sensors, communications, power systems, and controls.', 'Energy, circuits, signals, measurement, and making devices work reliably.', 'Map the sensors and signals in a familiar device, or build a simple low-voltage circuit with adult guidance.', 'Mechanical, computer, biomedical, and energy teams.'],
  S: ['Computer and software engineering', 'Uses code and computing systems to solve problems and control technology.', 'Apps, games, websites, data tools, device software, and robot controls.', 'Logic, algorithms, data, debugging, user needs, and testing many cases.', 'Sketch an app screen that helps someone at school. List the steps it must handle, including a mistake or unusual case.', 'Teams in nearly every engineering field that uses code.'],
  Env: ['Environmental engineering', 'Protects people and nature by improving how water, air, land, and waste are managed.', 'Water treatment, stormwater, pollution prevention, recycling, and healthier communities.', 'Water and air quality, ecosystems, chemistry, measurement, and tradeoffs.', 'Observe where rainwater goes near your school. Draw one way to slow or clean runoff; do not drink test water.', 'Civil engineers, scientists, public agencies, and community members.'],
  B: ['Biomedical engineering', 'Designs technology and tools around health, the human body, and people’s needs.', 'Medical devices, imaging tools, assistive technology, rehabilitation, and health sensors.', 'Body systems, materials, measurement, comfort, safety, and testing with users.', 'Choose an everyday task that is hard for someone. Sketch a tool that could make it easier and ask what the user would want changed.', 'Patients, clinicians, materials specialists, and electrical or mechanical teams.'],
  Ch: ['Chemical and materials engineering', 'Changes materials and processes so products can work safely and reliably.', 'Batteries, medicines, fabrics, plastics, food production, and ways to reuse materials.', 'Material properties, mixtures, reactions, separation, safety, and how a process scales up.', 'Compare two safe household materials for stretch or water resistance. Write down how you kept the test fair.', 'Environmental, biomedical, mechanical, and manufacturing teams.'],
  A: ['Aerospace engineering', 'Designs vehicles and systems that fly through the air or travel in space.', 'Aircraft, drones, satellites, spacecraft, flight controls, and exploration robots.', 'Forces, motion, energy, structures, navigation, and careful testing.', 'Change one feature of a paper airplane, fly it several times from the same place, and compare the distances.', 'Mechanical, electrical, computer, and materials engineers.']
};

const questions = [
  ['Which problem at your school would you help solve?', [['A cracked sidewalk or unsafe stairwell', 'C'], ['Recycling bins that students find and use', 'Env'], ['A vending machine or locker that keeps jamming', 'M'], ['An app to help students find their classrooms or buses', 'S']]],
  ['Which class project would you pick?', [['A tower or bridge out of spaghetti or popsicle sticks', 'C'], ['A small working car or catapult', 'M'], ['A blinking light or simple alarm circuit', 'E'], ['A short animation or mini-game on the computer', 'S']]],
  ['Your backpack strap keeps breaking. What would you investigate?', [['How the strap shape affects where it tears', 'M'], ['Whether a different fabric would last longer', 'Ch'], ['A small sensor that warns when the strap is pulled too hard', 'E'], ['Redesigning the whole bag to feel better on your back', 'B']]],
  ['Which activity would you choose?', [['Taking apart a toy to see how the gears move', 'M'], ['Writing a sequence of steps to solve a puzzle', 'S'], ['Untangling a mess of wires or lights', 'E'], ['Figuring out the best route on a map', 'C']]],
  ['Your neighborhood keeps flooding after big storms. Which engineering problems interest you?', [['Designing better drains, sidewalks, or a small bridge', 'C'], ['Testing floodwater for harmful substances', 'Env'], ['Building a sensor that warns when water is rising', 'E'], ['Using records of past storms to predict where flooding may happen', 'S']]],
  ['Which invention would you most like to help build?', [['A robot arm that helps sort recycling', 'M'], ['A wearable device that reminds someone to take medicine', 'B'], ['A better, safer battery for phones', 'Ch'], ['A tiny satellite that takes pictures of Earth', 'A']]],
  ['Your gaming controller or remote stops working. What do you check first?', [['Whether a wire or the battery is loose', 'E'], ['Whether the game or app itself has a glitch', 'S'], ['Whether a button or gear inside is stuck', 'M'], ['Whether the plastic case is cracked or worn out', 'Ch']]],
  ['Your school wants a new outdoor hangout space. What would you work on?', [['Planning where the paths, benches, and ramps go', 'C'], ['Picking plants that do not need much watering', 'Env'], ['Adding solar-powered lights', 'E'], ['Designing a touchscreen kiosk with school information', 'S']]],
  ['Which question would you most want to answer?', [['How do buildings stay standing in an earthquake?', 'C'], ['How can we get plastic out of the ocean?', 'Env'], ['How does a smartwatch count your heartbeat?', 'B'], ['How does a heavy plane stay in the air?', 'A']]],
  ['In a group project, which job would you pick?', [['Sketch the design and decide how it should look', 'C'], ['Build the model and test its moving parts', 'M'], ['Write the steps or organize the group’s data', 'S'], ['Check how the finished design affects people or nature', 'Env']]],
  ['What would you build with craft supplies and basic tools?', [['A little car, ramp, or launcher', 'M'], ['A circuit that lights up or makes noise', 'E'], ['A model rocket or a glider, an airplane without an engine', 'A'], ['Something stretchy, waterproof, or color-changing', 'Ch']]],
  ['Which result would you most want to see?', [['A tower holding a heavier load after a redesign', 'C'], ['Your code running exactly the way you planned', 'S'], ['A device that helps someone move or feel better', 'B'], ['A park or stream looking cleaner than before', 'Env']]],
  ['Your school’s sports teams ask for help. Which problem would you pick?', [['Design a safer helmet or knee pad', 'B'], ['Find a better material for the soles of running shoes', 'Ch'], ['Build a camera setup that tracks how fast players run', 'E'], ['Build an app that tracks team stats', 'S']]],
  ['Which tool would you like to learn?', [['A 3D printer or a basic building kit', 'M'], ['A block-based coding app or simple game maker', 'S'], ['A circuit kit with wires, batteries, and small lights', 'E'], ['A model-building or map-drawing tool', 'C']]],
  ['Which topic would you pick to learn more about?', [['How engines, machines, and motion work', 'M'], ['How electricity, magnets, and signals work', 'E'], ['How the human body and medical tools work', 'B'], ['How weather, water, and ecosystems work', 'Env']]],
  ['Supplies need to reach a place with no roads. Which part would you work on?', [['Designing a path or small bridge to get there', 'C'], ['Building a drone to fly it in', 'A'], ['Programming the drone’s flight path', 'S'], ['Testing lightweight packaging that protects the supplies', 'Ch']]],
  ['Pick a challenge for a school invention fair.', [['Make a classroom use less electricity', 'E'], ['Make your cafeteria produce less trash', 'Env'], ['Make a chore or task at home easier with a machine', 'M'], ['Make a medical tool more comfortable for kids', 'B']]],
  ['Which larger project would you like to work on?', [['Designing a new stadium, bridge, or water park', 'C'], ['Building a robot or an electric go-kart', 'M'], ['Creating an app or video game that makes people’s lives easier', 'S'], ['Designing something that flies: a plane, drone, spacecraft, or flying car', 'A']]]
];

const root = document.querySelector('#explorer');
const answers = Array(questions.length).fill(null);
let step = 0;

function focusHeading() {
  root.querySelector('h1')?.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function showIntro() {
  root.innerHTML = `<section class="explorer-shell">
    <span class="explorer-intro-mark" aria-hidden="true">🤖</span>
    <p class="eyebrow">Middle school · Engineering interests</p>
    <h1 tabindex="-1">Which problems interest you?</h1>
    <p class="explorer-lead">Answer 18 short questions in three rounds. Pick the tasks you'd like to try, or choose “None of these.” There are no right or wrong answers. Plan 20-25 minutes including reflection. There is no timer. At the end, choose a small project to try.</p>
    <button class="button button-primary explorer-next" id="begin">Start the quiz <span aria-hidden="true">→</span></button>
    <div class="explorer-note"><p><strong>Pick what sounds interesting.</strong> You don't need to know how to build it yet.</p></div>
  </section>`;
  root.querySelector('#begin').addEventListener('click', () => { step = 0; showQuestion(); });
}

function selectAnswer(index) {
  answers[step] = index;
  root.querySelectorAll('[data-answer]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.answer) === index)));
  root.querySelector('#next').disabled = false;
}

function advanceQuestion() {
  if (answers[step] === null) return;
  if (step === questions.length - 1) showResults();
  else { step++; showQuestion(); }
}

function showQuestion() {
  const [question, options] = questions[step];
  root.innerHTML = `<section class="explorer-shell">
    <div class="explorer-meta"><span>Middle school · Engineering interests</span><span id="question-progress">Question ${step + 1} of ${questions.length}</span></div>
    <div class="explorer-progress" role="progressbar" aria-label="Quiz progress" aria-valuemin="0" aria-valuemax="${questions.length}" aria-valuenow="${step + 1}"><span style="width:${((step + 1) / questions.length) * 100}%"></span></div>
    <p class="eyebrow">Round ${Math.floor(step / 6) + 1} of 3 · Pick the task you'd try</p>
    <h1 class="explorer-question" tabindex="-1" aria-describedby="question-progress">${question}</h1>
    <div class="explorer-answers" role="group" aria-label="Answer choices">
      ${options.map(([label], index) => `<button class="explorer-answer" type="button" data-answer="${index}" aria-pressed="${answers[step] === index}"><span class="explorer-letter" aria-hidden="true">${String.fromCharCode(65 + index)}</span><span>${label}</span></button>`).join('')}
      <button class="explorer-answer" type="button" data-answer="-1" aria-pressed="${answers[step] === -1}"><span>None of these</span></button>
    </div>
    <div class="explorer-actions"><button class="explorer-back" type="button" id="back">← ${step === 0 ? 'Introduction' : 'Previous question'}</button><button class="button button-primary explorer-next" type="button" id="next" ${answers[step] === null ? 'disabled' : ''}>${step === questions.length - 1 ? 'See my results' : 'Next question'} <span aria-hidden="true">→</span></button></div>
    <p class="explorer-keyboard-hint">Choose an answer, then press Enter or → to continue. Press ← to go back.</p>
  </section>`;
  root.querySelectorAll('[data-answer]').forEach(button => button.addEventListener('click', () => selectAnswer(Number(button.dataset.answer))));
  root.querySelector('#back').addEventListener('click', () => { if (step === 0) showIntro(); else { step--; showQuestion(); } });
  root.querySelector('#next').addEventListener('click', advanceQuestion);
  focusHeading();
}

function showResults() {
  const available = Object.fromEntries(Object.keys(pathways).map(code => [code, 0]));
  const selected = Object.fromEntries(Object.keys(pathways).map(code => [code, 0]));
  questions.forEach(([, options], index) => {
    if (answers[index] === -1) return;
    options.forEach(([, code]) => available[code]++);
    selected[options[answers[index]][1]]++;
  });
  // Each area appears a different number of times in the source bank. Compare
  // selections against its opportunities so frequently listed areas do not win by default.
  const top = Object.keys(pathways).filter(code => selected[code] > 0)
    .sort((a, b) => selected[b] / available[b] - selected[a] / available[a] || selected[b] - selected[a] || Object.keys(pathways).indexOf(a) - Object.keys(pathways).indexOf(b))
    .slice(0, 3);
  const answeredCount = answers.filter(answer => answer !== null && answer !== -1).length;
  const evidenceFor = (code) => questions.flatMap(([, options], index) => {
    const picked = options[answers[index]];
    return picked?.[1] === code ? [picked[0]] : [];
  });
  root.innerHTML = `<section class="explorer-shell">
    <p class="eyebrow">Quiz complete</p>
    <h1 tabindex="-1">Your engineering interests</h1>
    <p class="explorer-result-intro">${top.length ? `You chose an activity in ${answeredCount} of ${questions.length} questions. Your results reflect your choices and how often each field appeared in the questions you answered.${answeredCount < 3 ? ' You made only a few selections, so explore other fields too.' : ''}` : 'You chose “None of these” for every question, so there are no interest results to show. You can take the quiz again or explore Purdue engineering majors.'}</p>
    ${top.length ? `<ol class="explorer-results">${top.map((code, index) => { const evidence = evidenceFor(code); return `<li class="explorer-result"><span class="explorer-rank" aria-hidden="true">${index + 1}</span><div><h2>${pathways[code][0]}</h2><p>${pathways[code][1]}</p><dl class="explorer-result-details"><dt>Problems people work on</dt><dd>${pathways[code][2]}</dd><dt>Skills and concepts</dt><dd>${pathways[code][3]}</dd><dt>What you picked</dt><dd>You chose this kind of work ${selected[code]} time${selected[code] === 1 ? '' : 's'}, including ${evidence.slice(0, 2).map(choice => `“${choice}”`).join(' and ')}.</dd></dl><p class="mission"><strong>Try this:</strong> ${pathways[code][4]}</p><p class="field-connection"><strong>People they work with:</strong> ${pathways[code][5]}</p>${ofeMajorLinks(code)}<button class="explorer-pick" type="button" data-try="${code}">Try this activity →</button></div></li>`; }).join('')}</ol><div class="try-plan" id="try-plan" aria-live="polite">Choose a field above for one activity to try this week.</div>` : '<p><a href="https://www.purdue.edu/futureengineers/engineeringmajors/">Explore Purdue engineering majors</a></p>'}
    <p class="explorer-fine-print">This is an interest quiz, not a test of your engineering skills. Your interests may change as you try more projects.</p>
    <div class="download-actions"><button class="button button-primary" data-download-results>Download results as PDF</button></div><p class="explorer-fine-print">No email or account is needed. Your download stays on your device.</p>
    <button class="button button-primary explorer-next" type="button" id="restart">Take the quiz again</button>
  </section>`;
  root.querySelectorAll('[data-try]').forEach(button => button.addEventListener('click', () => { const code = button.dataset.try; root.querySelector('#try-plan').innerHTML = `<strong>Try ${pathways[code][0]}</strong><p>${pathways[code][4]}</p><small>Afterward, write down what you liked and what you'd change.</small>`; root.querySelector('#try-plan').scrollIntoView({ block: 'nearest' }); }));
  root.querySelector('#restart').addEventListener('click', () => { answers.fill(null); showIntro(); focusHeading(); });
  focusHeading();
  window.celebrateCompletion?.();
}

root.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const next = root.querySelector('#next');
  if (!next || event.target.closest('input, textarea, select, [contenteditable]')) return;

  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    if (!event.repeat) root.querySelector('#back').click();
  } else if (event.key === 'ArrowRight' || (event.key === 'Enter' &&
    (!event.target.closest('button, a') || event.target.closest('[data-answer][aria-pressed="true"]')))) {
    event.preventDefault();
    if (!event.repeat && !next.disabled) next.click();
  }
});

showIntro();
