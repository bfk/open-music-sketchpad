/* Checks and tidies every piece in the repo: node tools/pieces.js Pieces saved from the app are tidy already. */
const fs = require('fs'), path = require('path');
const Format = require('../app/format.js');
const ROOT = path.join(__dirname, '..');

/* pieces/<name>/input/<name>.json, and the same under examples/ */
const find = () => ['pieces', 'examples'].flatMap(top => {
  const dir = path.join(ROOT, top);
  return fs.existsSync(dir) ? fs.readdirSync(dir).sort().filter(n => fs.existsSync(path.join(dir, n, 'input', n + '.json'))).map(n => ({ name: n, top, file: `${top}/${n}/input/${n}.json` })) : [];
});
const read = q => JSON.parse(fs.readFileSync(path.join(ROOT, q.file), 'utf8'));

module.exports = { ROOT, find, read };
if (require.main === module) {
  let bad = 0;
  for (const q of find()) {
    const p = read(q), o = Format.problems(p);
    if (o.length) { bad++; console.error(`${q.file}\n  ${o.join('\n  ')}`); continue; }
    fs.writeFileSync(path.join(ROOT, q.file), Format.text(p));
  }
  if (bad) process.exit(1);
  console.log(`${find().length} tidy`);
}
