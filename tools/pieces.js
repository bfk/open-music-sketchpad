/* Checks and tidies every piece in the repo: node tools/pieces.js
   Pieces saved from the app are tidy already. With --index it also writes pieces/index.json, a list for
   copies of the page that can't ask GitHub. Git ignores that file. */
const fs = require('fs'), path = require('path');
const Format = require('../app/format.js');
const ROOT = path.join(__dirname, '..');

/* pieces/<name>/input/<name>.json, and the same under examples/ */
const find = () => ['pieces', 'examples'].flatMap(top => {
  const dir = path.join(ROOT, top);
  return fs.existsSync(dir) ? fs.readdirSync(dir).sort().filter(n => fs.existsSync(path.join(dir, n, 'input', n + '.json'))).map(n => ({ name: n, top, file: `${top}/${n}/input/${n}.json` })) : [];
});
const read = q => JSON.parse(fs.readFileSync(path.join(ROOT, q.file), 'utf8'));
const index = () => JSON.stringify(find().map(q => { const p = read(q); return { name: q.name, title: p.title, by: p.by || '', len: p.sections.reduce((a, s) => a + s.d, 0), example: q.top === 'examples', file: q.file }; }), null, 1) + '\n';

module.exports = { ROOT, find, read, index };
if (require.main === module) {
  let bad = 0;
  for (const q of find()) {
    const p = read(q), o = Format.problems(p);
    if (o.length) { bad++; console.error(`${q.file}\n  ${o.join('\n  ')}`); continue; }
    fs.writeFileSync(path.join(ROOT, q.file), Format.text(p));
  }
  if (bad) process.exit(1);
  if (process.argv.includes('--index')) fs.writeFileSync(path.join(ROOT, 'pieces/index.json'), index());
  console.log(`${find().length} tidy`);
}
