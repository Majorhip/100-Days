// Entry point. The modules form one chain: each imports the one that must run before it, and touch.js is the
// last, so loading it runs the whole game in order.
import './input/touch.js';
import * as ALL from './debug-exports.js';
import './ui/savefile.js';   // Export / Import save
import './ui/about.js';      // the About button in the settings: credits

// Read-only view for the checks in tests/ (its bindings are live).
window.__days2 = ALL;
