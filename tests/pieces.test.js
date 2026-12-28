const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const Format = require('../app/format.js'), T = require('../tools/pieces.js');

for (const q of T.find()) {
  test(`${q.file} opens in this version of the app`, () => assert.deepEqual(Format.problems(T.read(q)), []));
  test(`${q.file} is tidy (run node tools/pieces.js)`, () => assert.equal(fs.readFileSync(path.join(T.ROOT, q.file), 'utf8').trim(), Format.text(T.read(q)).trim()));
}
test('no piece is hidden in a folder, where the app would miss it', () => {
  const isPiece = f => { try { return Array.isArray(JSON.parse(fs.readFileSync(f, 'utf8')).ev); } catch { return false; } };
  const deep = ['pieces', 'examples'].flatMap(top => fs.readdirSync(path.join(T.ROOT, top), { recursive: true }).filter(f => f.includes(path.sep) && f.endsWith('.json') && isPiece(path.join(T.ROOT, top, f))));
  assert.deepEqual(deep, []); assert.ok(T.find().length >= 3);
});
const good = () => T.read(T.find().find(f => f.file.includes('goosebumps')));
test('an older or newer format is refused', () => { assert.equal(Format.problems({ ...good(), v: Format.VERSION + 1 }).length, 1); assert.equal(Format.problems({}).length, 1); });
test('broken pieces are described', () => {
  const p = good(); p.ev[0].lane = 'nobody'; p.ev[0].type = 'line'; p.ev.push({ ...p.ev[1] });
  const o = Format.problems(p).join(' ');
  assert.match(o, /no part called nobody/); assert.match(o, /pts/); assert.match(o, /used twice/);
});
test('tidying changes nothing but the order', () => { const p = good(), n = JSON.parse(Format.text(p)); assert.equal(n.ev.length, p.ev.length); assert.deepEqual(n.lanes, p.lanes); assert.deepEqual(n.sections, p.sections); });
test('every kept loop can be opened, and is named after its file', () => {
  const K = require('../app/kept-loop.js'), Repo = require('../app/repo.js'), dir = path.join(T.ROOT, 'loops'); if (!fs.existsSync(dir)) return;
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) { const q = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); assert.deepEqual(K.problems(q), [], f); assert.equal(Repo.slug(q.name) + '.json', f); }
});
