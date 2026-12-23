// Which animals are where, for the camera and the wildlife book. Each animal's own file says it, so nothing here knows about any of them:
//   sight('croc', () => ({ x, y, z, doing: 'gape', spell: 'warm', long: 4 }));   or a list of those, or null: none now. y is its middle
const SIGHTS = [];
const sight = (id, now) => { SIGHTS.push([id, now]); };
/** everything there is now: [{ id, x, y, z, ... }] */
function sights() { const out = []; for (const [id, now] of SIGHTS) { const q = now(); if (q) for (const s of Array.isArray(q) ? q : [q]) if (s) out.push(Object.assign(s, { id })); } return out; }
export { sight, sights };
