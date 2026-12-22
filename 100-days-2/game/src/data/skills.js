// Getting better at things by doing them (PLAN.md, section 8): five small steps each, and no points to spend.
// Standing rule: no three.js, no page.
const SKILLS = {
  cast: { n: 'Casting', e: '🎣', d: 'You throw further.', up: 'You can throw a bit further now.' },
  line: { n: 'Fighting fish', e: '💪', d: 'The green part of the bar is wider.', up: 'The green part is a bit wider now.' },
  lure: { n: 'Making lures', e: '✋', d: 'Fish like your own lures more.', up: 'Fish like your own lures a bit more now.' }
};
/* how many casts, fish landed and lures made it takes for each step */
const STEPS = { cast: [20, 60, 140, 280, 500], line: [10, 30, 70, 140, 250], lure: [1, 4, 8, 14, 22] };

export { SKILLS, STEPS };
