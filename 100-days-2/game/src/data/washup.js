// What the tide leaves on the beach and in the mangroves. src/world/washup.js puts it there; the rules are in
// src/game/camp.js. Standing rule: no three.js, no page.
/* gives: always; or: one of these as well (null: nothing) */
const WASH = {
  net: { n: 'an old net', verb: 'Cut up the old net', gives: { net: 3, rope: 1 }, say: 'Old nets go on catching animals for years. But not this one. Well done!' },
  shells: { n: 'shells', verb: 'Pick through the shells', gives: { shell: 3, feather: 2 } },
  junk: { n: 'junk', verb: 'Look through the junk', gives: { wire: 2 }, or: ['spoon', 'spoon', 'drum', null] }
};
/* places along the beach: [z, kind, how high up the sand], from north to south. The ground there gives the rest */
const BEACH = [[330, 'shells'], [372, 'junk'], [410, 'shells'], [455, 'net'], [500, 'shells'], [545, 'junk'], [590, 'shells'], [640, 'net'], [690, 'junk'], [740, 'shells'], [790, 'net'], [-330, 'shells'], [-420, 'junk'], [-520, 'net']];
/* in the mangroves and along the river: near [x, z]; the nearest mud you can stand on */
const MUDDY = [[-330, 182, 'net'], [-400, 170, 'junk'], [-300, 40, 'net'], [-420, 30, 'junk'], [-250, -60, 'net'], [-400, -150, 'net'], [-480, 180, 'net'], [-560, 70, 'junk']];
/* on the islands: near [x, z], on the side that faces the town */
const ISLE = [[70, -330, 'junk'], [300, 120, 'shells'], [110, 620, 'junk'], [130, 560, 'net']];

export { WASH, BEACH, MUDDY, ISLE };
