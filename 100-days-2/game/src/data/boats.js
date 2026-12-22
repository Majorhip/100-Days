// The boats and their motors (PLAN.md section 7). Plain numbers: no three.js, no page.
// Lengths in metres, speeds in metres a second. A motor's speed is the boat's flat out, with one person in it.
// burn: litres a game hour, flat out.
const BOATS = {
  kayak: {
    n: 'Kayak', len: 3.4, beam: 0.72, paddle: 1,
    draft: 0.14,             // the water it needs under it to float and drive
    motors: { 0: { v: 4, burn: 0 } }   // (a paddle)
  },
  tinny: {
    n: 'Tinny', len: 3.7, beam: 1.5, draft: 0.35, tank: 25,
    motors: { 4: { v: 6, burn: 2 }, 8: { v: 9, burn: 4 }, 15: { v: 12, burn: 7 }, 20: { v: 14, burn: 9 } }
  },
  // has: what it comes with (FITTINGS in shop.js); odd: motors that go on it, slowly, but aren't sold for it
  console: {
    n: 'Centre console', len: 5.5, beam: 2.2, draft: 0.42, tank: 100, has: ['shade', 'light', 'sounder', 'rods'], odd: [15, 20],
    motors: { 15: { v: 5.5, burn: 7 }, 20: { v: 7, burn: 9 }, 40: { v: 14, burn: 12 }, 60: { v: 18, burn: 17 }, 90: { v: 22, burn: 24 } }
  },
  reefer: {
    n: 'Reef boat', len: 9, beam: 2.8, draft: 0.55, tank: 220, bunk: 1, has: ['shade', 'light', 'sounder', 'rods'], odd: [40],
    motors: { 40: { v: 6.5, burn: 12 }, 60: { v: 9, burn: 17 }, 90: { v: 12, burn: 24 }, 115: { v: 16, burn: 30 }, 150: { v: 20, burn: 38 } }
  }
};
/* how far east each boat can go before the swell turns it back (the islands: 170 to 370; the outer reef: 870 to 990).
   slow: how much slower for each metre past that; back: metres a second it carries you home, at most; warn: metres before */
const SWELL = {
  kayak: { clear: 520, rain: 380, storm: 60 }, tinny: { clear: 640, rain: 520, storm: 200 },
  console: { clear: 1e9, rain: 1e9, storm: 640 }, reefer: { clear: 1e9 }, slow: 0.4, back: 0.9, warn: 50
};
const MOTOR_SIZES = [4, 8, 15, 20];   // in horsepower
/** litres used in gh game hours with the throttle at thr (0 to 1): a motor idling uses hardly any */
const fuelUsed = (hp, thr, gh, kind = 'tinny') => BOATS[kind].motors[hp].burn * (0.05 + 0.95 * Math.pow(Math.abs(thr), 1.6)) * gh;

export { BOATS, MOTOR_SIZES, SWELL, fuelUsed };
