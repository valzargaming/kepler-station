// Temporary Node 24+ compatibility shim for legacy Yarn 2.4.1 / TGUI 4.
// Remove once TGUI is upgraded to Yarn 4 + TGUI 5 (M3).
const util = require('util');
if (typeof util.isDate !== 'function') util.isDate = util.types.isDate;
if (typeof util.isRegExp !== 'function') util.isRegExp = util.types.isRegExp;
if (typeof util.isArray !== 'function') util.isArray = Array.isArray;
