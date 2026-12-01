// Destinations verified against the OFE homepage on 2026-10-27.
const ofeMajorPaths = {
  'Civil Engineering':'civil-engineering', 'Construction Engineering':'construction-engineering',
  'Mechanical Engineering':'mechanical-engineering', 'Motorsports Engineering':'motorsports-engineering',
  'Electrical Engineering':'electrical-engineering', 'Computer Engineering':'computer-engineering',
  'Industrial Engineering':'industrial-engineering', 'Environmental and Ecological Engineering':'environmental-and-ecological-engineering',
  'Biomedical Engineering':'biomedical-engineering', 'Biological Engineering':'biological-engineering',
  'Chemical Engineering':'chemical-engineering', 'Materials Engineering':'materials-engineering',
  'Aeronautical and Astronautical Engineering':'aeronautical-and-astronautical-engineering',
  'Aeronautics and Astronautics':'aeronautical-and-astronautical-engineering',
  'Agricultural Engineering':'agricultural-engineering', 'Nuclear Engineering':'nuclear-engineering',
  'Interdisciplinary Engineering':'interdisciplinary-engineering', 'Multidisciplinary Engineering':'multidisciplinary-engineering'
};
function ofeMajorUrl(name) {
  if (name === 'Environmental and Natural Resources Engineering') return 'https://engineering.purdue.edu/ABE/academics/undergraduate/enre.html';
  const base = name.startsWith('Multidisciplinary') ? 'Multidisciplinary Engineering' : name.startsWith('Interdisciplinary') ? 'Interdisciplinary Engineering' : name;
  return 'https://www.purdue.edu/futureengineers/' + (ofeMajorPaths[base] || 'engineeringmajors') + '/';
}
function ofeMajorLinks(code) {
  const names = {C:['Civil Engineering'], M:['Mechanical Engineering'], E:['Electrical Engineering'], S:['Computer Engineering'], Env:['Environmental and Ecological Engineering'], B:['Biomedical Engineering'], Ch:['Chemical Engineering','Materials Engineering'], A:['Aeronautical and Astronautical Engineering']}[code] || [];
  return '<div class="program-links">'+names.map(name=>'<a href="'+ofeMajorUrl(name)+'" target="_blank" rel="noopener noreferrer">Explore '+name+' at Purdue<span class="sr-only"> (opens in a new tab)</span> ↗</a>').join('')+'</div>';
}
// The visible labels describe engineering types; the official directory supplies
// the underlying degree and concentration names.
const purdueMissionMajors = {
  bridge: ['Civil Engineering','Compare load paths, support, span, foundations, and resource use.'],
  rover: ['Computer Engineering','Program a route, inspect an execution trace, and respond to obstacles.']
};
if(typeof majorGames!=='undefined')majorGames.forEach(game=>{purdueMissionMajors[game.id]=[game.type,game.concept];});
function missionMajorBadge(id){const type=purdueMissionMajors[id];return type?'<span class="mission-major"><small>Engineering connection</small>'+type[0]+'</span>':'';}
function missionMajorPanel(id){const type=purdueMissionMajors[id];return type?'<div class="purdue-connection"><div><span class="connection-label">Engineering connection</span><strong>'+type[0]+'</strong><p>'+type[1]+'</p></div><a href="'+ofeMajorUrl(type[0])+'" target="_blank" rel="noopener">Explore this field at Purdue<span class="sr-only"> (opens in a new tab)</span></a></div>':'';}
