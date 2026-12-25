const test = require('node:test'), assert = require('node:assert');
const Repo = require('../app/repo.js');

/* A stand-in for GitHub that keeps files in memory */
const hub = () => {
  const files = {}, calls = []; let n = 0;
  const get = async (url, o = {}) => {
    const u = new URL(url), p = decodeURIComponent(u.pathname.replace('/repos/a/b/', '')); calls.push({ method: o.method || 'GET', p, auth: o.headers.Authorization });
    const ok = b => ({ ok: true, json: async () => b }), no = status => ({ ok: false, status });
    if (p.startsWith('git/trees')) return ok({ tree: Object.keys(files).map(path => ({ path })) });
    const f = p.replace('contents/', '');
    if (o.method !== 'PUT') return files[f] ? ok({ sha: files[f].sha, content: Repo.enc(files[f].text) }) : no(404);
    if (!o.headers.Authorization) return no(401);
    const b = JSON.parse(o.body); if (files[f] && files[f].sha !== b.sha) return no(409);
    files[f] = { sha: 's' + ++n, text: Repo.dec(b.content), message: b.message, branch: b.branch }; return ok({ commit: { html_url: 'c' + n } });
  };
  return { files, calls, get };
};
const P = 'pieces/river.json';

test('a new piece is saved to main, accents and flats intact', async () => {
  const h = hub(), r = Repo.make('a/b', h.get, () => 't'); assert.ok((await r.save('river', 'Breandán B♭ 🌊', 'First')).saved);
  assert.equal(h.files[P].text, 'Breandán B♭ 🌊'); assert.equal(h.files[P].branch, 'main'); assert.equal(h.files[P].message, 'First');
});
test('saving again over your own version works', async () => {
  const h = hub(), r = Repo.make('a/b', h.get, () => 't'); await r.save('river', 'one', 'm');
  assert.ok((await r.save('river', 'two', 'm', [Repo.hash('one')])).saved); assert.equal(h.files[P].text, 'two');
});
test("somebody else's newer version is never overwritten", async () => {
  const h = hub(), r = Repo.make('a/b', h.get, () => 't'); h.files[P] = { sha: 'x', text: 'theirs' };
  assert.ok((await r.save('river', 'mine', 'm', [Repo.hash('old')])).conflict); assert.ok((await r.save('river', 'mine', 'm')).conflict); assert.equal(h.files[P].text, 'theirs');
});
test('nothing is committed when nothing changed', async () => {
  const h = hub(), r = Repo.make('a/b', h.get, () => 't'); h.files[P] = { sha: 'x', text: 'one\n' };
  assert.ok((await r.save('river', 'one', 'm')).same); assert.ok(!h.calls.some(c => c.method === 'PUT'));
});
test('a bad token is explained', async () => { const h = hub(), r = Repo.make('a/b', h.get, () => ''); await assert.rejects(r.save('river', 'x', 'm'), /refused the token/); });
test('only piece files are listed', async () => {
  const h = hub(), r = Repo.make('a/b', h.get, () => ''); for (const f of [P, 'pieces/README.md', 'pieces/river/score.json', 'examples/x.json', 'pieces/river/poem/other.json']) h.files[f] = { sha: '1', text: '{}' };
  assert.deepEqual((await r.list()).map(q => [q.name, q.example]), [['river', false], ['x', true]]);
});
test('names and repos', () => {
  assert.equal(Repo.slug('Río Fáilte: A River!'), 'rio-failte-a-river'); assert.equal(Repo.slug('…'), 'untitled');
  assert.equal(Repo.which({ hostname: 'bfk.github.io', pathname: '/open-music-sketchpad/app/' }, 'z/z'), 'bfk/open-music-sketchpad'); assert.equal(Repo.which({ hostname: 'localhost', pathname: '/app/' }, 'z/z'), 'z/z');
});
test('kept loops have their own folder, and are never overwritten by accident', async () => {
  const h = hub(), r = Repo.make('a/b', h.get, () => 't'); assert.ok((await r.keepLoop('bus', 'one', 'm')).saved); assert.equal(h.files['loops/bus.json'].text, 'one'); assert.deepEqual(await r.loops(), ['bus']); assert.deepEqual(await r.list(), []);
  assert.equal(await r.readLoop('bus'), 'one'); assert.ok((await r.keepLoop('bus', 'two', 'm')).conflict); assert.ok((await r.keepLoop('bus', 'two', 'm', [Repo.hash('one')])).saved);
});
test('nothing that looks like a GitHub token is ever sent', async () => {
  const h = hub(), r = Repo.make('a/b', h.get, () => 't'), bad = 'github_pat_' + 'A1b2'.repeat(12); await assert.rejects(r.save('river', `{"d":"${bad}"}`, 'm'), /GitHub token in this/); await assert.rejects(r.keepLoop('x', 'fine', bad), /GitHub token in this/); assert.equal(h.calls.length, 0);
});
test('a repo can be typed or pasted, and nothing odd gets through', () => {
  for (const [a, b] of [['bfk/x', 'bfk/x'], [' https://github.com/bfk/open-music/tree/main?x#y ', 'bfk/open-music'], ['github.com/a/b.git', 'a/b'], ['www.github.com/a/b/', 'a/b']]) assert.equal(Repo.parse(a), b, a);
  for (const a of ['', 'bfk', 'a/..', '../a', 'https://example.com/a/b', 'a b/c', '/a/b', 'a/b c']) assert.equal(Repo.parse(a), null, a);
});
test('it uses the repo\'s own main branch, and an empty repo has no pieces', async () => {
  const asked = [], get = async (u, o = {}) => { asked.push([o.method || 'GET', u, o.body]); return u.includes('git/trees') ? { ok: false, status: 409 } : u.includes('contents') && !o.method ? { ok: false, status: 404 } : { ok: true, json: async () => ({ full_name: 'a/b', private: true, default_branch: 'trunk', permissions: { push: true } }) }; };
  const r = Repo.make('a/b', get, () => 't', () => 'trunk'); assert.deepEqual(await r.about(), { repo: 'a/b', private: true, canSave: true, branch: 'trunk' }); assert.equal(asked[0][1], 'https://api.github.com/repos/a/b'); assert.deepEqual(await r.list(), []); await r.save('x', '{}', 'm'); assert.equal(JSON.parse(asked.at(-1)[2]).branch, 'trunk'); assert.ok(asked.every(q => !q[1].includes('main'))); assert.match(r.page('x', true), /edit\/trunk/);
});
