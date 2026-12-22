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
  }
};
const MOTOR_SIZES = [4, 8, 15, 20];   // in horsepower
/** litres used in gh game hours with the throttle at thr (0 to 1): a motor idling uses hardly any */
const fuelUsed = (hp, thr, gh) => BOATS.tinny.motors[hp].burn * (0.05 + 0.95 * Math.pow(Math.abs(thr), 1.6)) * gh;

export { BOATS, MOTOR_SIZES, fuelUsed };
