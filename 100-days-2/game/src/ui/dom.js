// Page helper: $(id) finds an element on the page.

import '../core/math.js';   // load order: runs after this

const $ = id => document.getElementById(id);

export { $ };
