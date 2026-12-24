/* One-off: converts every piece in the repo from format 1 to format 2. */
const fs = require('fs'), path = require('path');
const Format = require('../app/format.js'), Upgrade = require('../app/upgrade.js'), T = require('./pieces.js');
for (const q of T.find()) { const p = T.read(q); if (p.v === 1) { fs.writeFileSync(path.join(T.ROOT, q.file), Format.text(Upgrade.run(p))); console.log('converted ' + q.file); } }
