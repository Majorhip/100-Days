// What lives in the rockpools at the foot of the headland. You look, and you learn; the only thing you take is
// bait. Standing rule: no three.js, no page.
//   safe: 0 means look with your eyes only; w: how often you find it
const POOL_LIFE = {
  star: { n: 'Blue sea star', e: '⭐', w: 5, d: 'It walks on hundreds of tiny tube feet. Very, very slowly.' },
  hermit: { n: 'Hermit crab', e: '🐚', w: 6, d: 'It is trying on a new shell. The old one was tight around the bottom.' },
  anemone: { n: 'Sea anemone', e: '🌺', w: 5, d: 'It looks like a flower, but it is a hungry animal! Its arms have tiny stingers on them.' },
  goby: { n: 'Little goby', e: '🐟', w: 6, d: 'It remembers the way between the pools, and jumps from one to the next.' },
  cucumber: { n: 'Sea cucumber', e: '🥒', w: 4, d: 'It eats dirty sand, and poos out clean sand. Thank you, sea cucumber!' },
  octopus: { n: 'Blue-ringed octopus', e: '🐙', w: 1.5, safe: 0, d: 'As small as a golf ball, and one of the most venomous animals in the sea. Don\'t touch it!' },
  cone: { n: 'Cone shell', e: '🐌', w: 2, safe: 0, d: 'A beautiful shell with a poison dart inside. Never pick one up.' },
  slug: { n: 'Sea slug', e: '🐛', w: 3, d: 'Purple, orange and frilly, like a tiny birthday party.' }
};
const POOL_BAIT = [3, 5];   // baits from one pool: little prawns and crabs, at least and at most
/** which one you see: one you haven't met yet is twice as likely. met: { id: day } */
function poolFind(met, rand) {
  const all = Object.keys(POOL_LIFE).map(id => [id, POOL_LIFE[id].w * (met && met[id] ? 1 : 2)]); let r = rand() * all.reduce((n, q) => n + q[1], 0);
  for (const [id, w] of all) if ((r -= w) < 0) return id;
  return all[0][0];
}
export { POOL_LIFE, POOL_BAIT, poolFind };
