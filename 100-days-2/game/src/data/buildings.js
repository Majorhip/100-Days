// Building pieces: cost, how they snap to the grid, and what they do.
// Standing rule: no three.js, no page.

import './recipes.js';   // load order: runs after this


/* place: 'free' anywhere, 'cell' snaps to the 3m build grid, 'edge' snaps to a grid edge */
const BUILDS = [
  { id: 'campfire', n: 'Campfire', e: ['🔥'], cost: { stone: 3, stick: 4 }, place: 'free', d: 'Light and cooking.' },
  { id: 'shelter', n: 'Lean-to Shelter', e: ['⛺'], cost: { stick: 6, fibre: 4 }, place: 'free', d: 'Sleep here when you are tired. Keeps the rain off.' },
  { id: 'chest', n: 'Storage Chest', e: ['📦'], cost: { wood: 6, rope: 1 }, place: 'free', d: 'Keeps your things safe if you black out.' },
  { id: 'floor', n: 'Wood Floor', e: ['🟫', '⬛'], cost: { wood: 2 }, place: 'cell', d: 'A flat floor. Start your cabin here.' },
  { id: 'wall', n: 'Wood Wall', e: ['🧱'], cost: { wood: 3 }, place: 'edge', d: 'Keeps the wind out.' },
  { id: 'door', n: 'Doorway', e: ['🚪'], cost: { wood: 3 }, place: 'edge', d: 'A wall with a door-sized gap.' },
  { id: 'roof', n: 'Thatch Roof', e: ['🏠'], cost: { wood: 2, fibre: 2 }, place: 'cell', d: 'Shelter from rain and sun. Fires stay lit under it.' },
  { id: 'bed', n: 'Bed', e: ['🛏️'], cost: { wood: 4, fibre: 3, rope: 2 }, place: 'free', d: 'The best sleep. You wake up here if you black out.' },
  { id: 'torchpost', n: 'Torch Post', e: ['🕯️'], cost: { stick: 3, fibre: 2 }, place: 'free', d: 'A standing torch. Lights up your camp.' },
  { id: 'collector', n: 'Rain Collector', e: ['🪣', '💧'], cost: { wood: 4, rope: 1 }, place: 'free', d: 'Fills with rain and dew. Fresh water at home.' },
  { id: 'garden', n: 'Berry Garden', e: ['🌱'], cost: { wood: 3, berries: 6 }, place: 'free', d: 'Grows berries every day.' },
  { id: 'flag', n: 'Camp Flag', e: ['🚩'], cost: { stick: 2, fibre: 2 }, place: 'free', d: 'Marks your camp on the map.' }
];
const BUILD_BY_ID = {}; BUILDS.forEach(b => BUILD_BY_ID[b.id] = b);

export { BUILDS, BUILD_BY_ID };
