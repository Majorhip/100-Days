// How long a message has to stay up. Caspar reads slowly, so every message is timed by its words: nothing in the
// game may use a shorter time than this. Rule only: no three.js, no page.

const READ = { notice: 2, word: 0.65, least: 4 };   // seconds: to see that it is there, for each word (about 90 words a minute), and the shortest of all

const wordsIn = html => String(html).replace(/<[^>]+>/g, ' ').split(/\s+/).filter(w => /[a-z0-9]/i.test(w)).length;
/** seconds a message stays up. least: longer, if the caller wants it */
const readSecs = (html, least) => Math.max(READ.least, least || 0, READ.notice + READ.word * wordsIn(html));

export { READ, wordsIn, readSecs };
