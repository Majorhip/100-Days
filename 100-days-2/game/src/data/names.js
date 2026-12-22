// The made-up names in the game, all in one place: change them here and they change everywhere.
// The town has no name until the meeting on day 91, when the player picks one (or types one).
// Standing rule: no three.js, no page.
const NAMES = {
  towns: ['Sandfly Landing', 'Soggy Point', 'Pelican Town'],   // what the meeting can choose from. The first is used if nobody chooses
  islands: ['Hat Island', 'Biscuit Island', 'Big Lunch Island', 'The Crumb'],   // in the order of ISLANDS (src/data/coast.js): the last one is the sand cay
  cyclone: 'Nigel'
};

export { NAMES };
