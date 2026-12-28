/* The manual has to match the app */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const manual = read('docs/manual.md'), app = fs.readdirSync(path.join(ROOT, 'app')).filter(f => /\.(js|html)$/.test(f)).map(f => read('app/' + f)).join('\n');
test('links inside the documents go somewhere', () => {
  for (const f of ['README.md', 'FORMAT.md', 'docs/manual.md', 'pieces/README.md']) {
    const t = read(f), slug = h => h.toLowerCase().replace(/[^\w\- ]/g, '').replace(/ /g, '-'), heads = d => [...d.matchAll(/^#+ (.+)$/gm)].map(m => slug(m[1]));
    for (const [, to] of t.matchAll(/\]\((?!https?:)([^)]+)\)/g)) { const [file, hash] = to.split('#'), at = file ? path.join(path.dirname(f), file) : f; assert.ok(fs.existsSync(path.join(ROOT, at)), `${f}: ${to}`); if (hash) assert.ok(heads(read(at)).includes(hash), `${f}: ${to}`); }
  }
});
test('buttons and menus the manual names are in the app', () => {
  const names = [...manual.matchAll(/\*\*Settings → ([^*]+)\*\*/g)].map(m => m[1]); assert.ok(names.length > 4);
  for (const n of [...names, 'Try another', 'Build from your motif', 'Show ideas', 'Close up', 'Make room', 'Write the other parts', 'Show versions', 'Pass by', 'Use this', 'Dodge, then arrive', 'Leave open', 'Open this draft', 'Generate', 'Change it partway', 'End where they meet', 'Work on this part alone', 'Start parts at different times', 'One at a time', 'Hear it', 'Copy and open GitHub', 'Connect to GitHub', 'Change', 'Disconnect', 'Copy a link to this piece', 'Go back to this', 'Open a file', 'Save to a file', 'Add a video', 'Add clips on GitHub', 'Look again', 'Clip at the start', 'Hide words', 'Full screen']) { assert.ok(manual.includes(n), `the manual doesn't mention ${n}`); assert.ok(app.includes(n), `the app has no ${n}`); }
});
test('the typed notes in the manual can be read', () => {
  const N = require('../app/notation.js'), rows = manual.slice(manual.indexOf('### Typing instead'), manual.indexOf('## Loops')).split('\n').filter(l => l.startsWith('| `')); assert.ok(rows.length > 8);
  for (const l of rows) for (const [, t] of l.split('|')[1].matchAll(/`([^`]+)`/g)) { const n = N.parse(t); assert.deepEqual([...n.bad], [], t); }
});
