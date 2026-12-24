const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const Format = require('../app/format.js'), T = require('../tools/pieces.js');

for (const q of T.find()) {
  test(`${q.file} opens in this version of the app`, () => assert.deepEqual(Format.problems(T.read(q)), []));
  test(`${q.file} is tidy (run node tools/pieces.js)`, () => assert.equal(fs.readFileSync(path.join(T.ROOT, q.file), 'utf8'), Format.text(T.read(q))));
}
test('the index matches the pieces (run node tools/pieces.js)', () => assert.equal(fs.readFileSync(path.join(T.ROOT, 'pieces/index.json'), 'utf8'), T.index()));
test('every piece folder has its file where the app looks', () => {
  const dirs = fs.readdirSync(path.join(T.ROOT, 'pieces'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
  assert.deepEqual(dirs.filter(d => !T.find().some(q => q.top === 'pieces' && q.name === d)), []);
});
const good = () => T.read(T.find()[0]);
test('an older or newer format is refused', () => { assert.equal(Format.problems({ ...good(), v: Format.VERSION + 1 }).length, 1); assert.equal(Format.problems({}).length, 1); });
test('broken pieces are described', () => {
  const p = good(); p.ev[0].lane = 'nobody'; p.ev[0].type = 'line'; p.ev.push({ ...p.ev[1] });
  const o = Format.problems(p).join(' ');
  assert.match(o, /no part called nobody/); assert.match(o, /pts/); assert.match(o, /used twice/);
});
test('tidying changes nothing but the order', () => { const p = good(), n = JSON.parse(Format.text(p)); assert.equal(n.ev.length, p.ev.length); assert.deepEqual(n.lanes, p.lanes); assert.deepEqual(n.sections, p.sections); });
