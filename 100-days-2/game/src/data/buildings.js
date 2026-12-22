// Building pieces: cost, how they snap to the grid, and what they do.
// Standing rule: no three.js, no page.

import './recipes.js';   // load order: runs after this


/* place: 'free' anywhere, 'cell' snaps to the 3m build grid, 'edge' snaps to a grid edge, 'bank': from dry land out over
   the water. whole: taking it apart gives everything back (the others give half) */
const BUILDS = [
  { id: 'campfire', n: 'Campfire', e: ['🔥'], cost: { stone: 3, stick: 4 }, place: 'free', d: 'Light and cooking.' },
  { id: 'shelter', n: 'Lean-to Shelter', e: ['⛺'], cost: { stick: 6, fibre: 4 }, place: 'free', d: 'Sleep here when you are tired. Keeps the rain off.' },
  { id: 'swag', n: 'Swag', e: ['🛌'], cost: { swag: 1 }, place: 'free', whole: 1, d: 'Sleep anywhere. It has its own fly screen. Rolls up again.' },
  { id: 'chest', n: 'Storage Chest', e: ['📦'], cost: { wood: 6, rope: 1 }, place: 'free', d: 'Keeps your things safe if you black out.' },
  { id: 'floor', n: 'Wood Floor', e: ['🟫', '⬛'], cost: { wood: 2 }, place: 'cell', d: 'A flat floor. Start your cabin here.' },
  { id: 'wall', n: 'Wood Wall', e: ['🧱'], cost: { wood: 3 }, place: 'edge', d: 'Keeps the wind out.' },
  { id: 'door', n: 'Doorway', e: ['🚪'], cost: { wood: 3 }, place: 'edge', d: 'A wall with a door-sized gap.' },
  { id: 'screen', n: 'Fly Screen', e: ['🪟'], cost: { wood: 1, stick: 2, net: 1 }, place: 'edge', d: 'A wall you can see through. No mosquitoes!' },
  { id: 'sdoor', n: 'Screen Door', e: ['🚪'], cost: { wood: 2, net: 1 }, place: 'edge', d: 'Walk in. The mosquitoes can\'t.' },
  { id: 'roof', n: 'Thatch Roof', e: ['🏠'], cost: { wood: 2, fibre: 2 }, place: 'cell', d: 'Shelter from rain and sun. Fires stay lit under it.' },
  { id: 'bed', n: 'Bed', e: ['🛏️'], cost: { wood: 4, fibre: 3, rope: 2 }, place: 'free', d: 'The best sleep. You wake up here if you black out.' },
  { id: 'torchpost', n: 'Torch Post', e: ['🕯️'], cost: { stick: 3, fibre: 2 }, place: 'free', d: 'A standing torch. Lights up your camp.' },
  { id: 'collector', n: 'Rain Collector', e: ['🪣', '💧'], cost: { wood: 4, rope: 1 }, place: 'free', d: 'Fills with rain and dew. Fresh water at home.' },
  { id: 'tank', n: 'Rain Tank', e: ['🛢️'], cost: { drum: 1, wood: 4, rope: 1 }, place: 'free', d: 'Holds 30 drinks. A Rain Collector holds 10.' },
  { id: 'table', n: 'Cleaning Table', e: ['🔪'], cost: { wood: 5, stone: 2 }, place: 'free', d: 'One more piece from every fish, and the frame for bait.' },
  { id: 'smokehouse', n: 'Smokehouse', e: ['💨'], cost: { wood: 8, stone: 6, wire: 2 }, place: 'free', d: 'Smoked fish never goes off, and Jo pays more for it.' },
  { id: 'baittank', n: 'Bait Tank', e: ['🐟'], cost: { wood: 5, net: 2, rope: 1 }, place: 'free', d: 'Live mullet stay alive in here. Holds 10.' },
  { id: 'landing', n: 'Jetty', e: ['⚓'], cost: { wood: 12, rope: 4 }, place: 'bank', d: 'Your own jetty. Fish from it, and tie up your boat.' },
  { id: 'garden', n: 'Berry Garden', e: ['🌱'], cost: { wood: 3, berries: 6 }, place: 'free', d: 'Grows berries every day.' },
  { id: 'flag', n: 'Camp Flag', e: ['🚩'], cost: { stick: 2, fibre: 2 }, place: 'free', d: 'Marks your camp on the map.' }
];
const BUILD_BY_ID = {}; BUILDS.forEach(b => BUILD_BY_ID[b.id] = b);

export { BUILDS, BUILD_BY_ID };
