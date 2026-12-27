const { test, before, after } = require('node:test'), assert = require('node:assert');
const { open, makeHub, text } = require('./app.js');
const RIVER = 'pieces/river.json', files = { [RIVER]: text(RIVER), 'examples/ten-minutes.json': text('examples/ten-minutes.json') };
const TOKEN = "localStorage.setItem('oms:token','github_pat_good')";
let app; before(async () => { app = await open(); }); after(() => app.close());
const edit = p => p.ask("makeEdit(()=>piece.title+='!')"), saved = p => p.see('#save');

test('a new sketch says it is not saved, and keeps nothing in the browser', async () => {
  const p = await app.page({ files }); await p.click('#h-go'); assert.equal(await saved(p), 'Save'); await edit(p); await p.wait(400);
  assert.deepEqual(await p.ask('Object.keys(localStorage)'), []);
  await p.click('#save'); assert.match(await p.see('#side'), /This is a sketch\. It isn't saved anywhere/); await p.fine(); await p.close();
});
test('a piece from the repo is saved in one tap, to the same place', async () => {
  const p = await app.page({ files, before: TOKEN, at: 'river' }); await p.until("source?.name==='river'"); assert.equal(await saved(p), 'Saved');
  await edit(p); assert.equal(await saved(p), 'Save'); await p.click('#save'); await p.until('isSaved()');
  assert.deepEqual(p.hub.saves, [{ file: RIVER, message: 'Update A River!' }]); assert.equal(JSON.parse(p.hub.files[RIVER].text).title, 'A River!');
  await edit(p); await p.click('#save'); await p.until('isSaved()'); assert.equal(p.hub.saves.length, 2); await p.fine(); await p.close();
});
test('a sketch gets a folder of its own, and its address', async () => {
  const p = await app.page({ files, before: TOKEN }); await p.fill('#h-title', 'Tide Tables'); await p.click('#h-go'); await p.click('#save'); await p.click('#r-save'); await p.until('isSaved()');
  assert.equal(p.hub.saves[0].file, 'pieces/tide-tables.json'); assert.equal(await p.ask('location.hash'), '#tide-tables');
  await p.click('#back'); await p.until("!!document.querySelector('[data-repo=\"tide-tables\"]')"); await p.fine(); await p.close();
});
test("somebody else's newer version is never overwritten by accident", async () => {
  const p = await app.page({ files, before: TOKEN, at: 'river' }); await p.until("source?.name==='river'"); p.hub.put(RIVER, files[RIVER].replace('"A River"', '"Theirs"'), 'Their change');
  await edit(p); await p.click('#save'); await p.until("!!document.querySelector('#r-clash')"); assert.equal(JSON.parse(p.hub.files[RIVER].text).title, 'Theirs'); assert.equal(await saved(p), 'Save');
  await p.click('#c-new'); await p.until('isSaved()'); assert.equal(p.hub.saves[0].file, 'pieces/river-2.json'); assert.equal(JSON.parse(p.hub.files[RIVER].text).title, 'Theirs'); await p.fine(); await p.close();
});
test('a new piece cannot land on top of one with the same name', async () => {
  const p = await app.page({ files, before: TOKEN }); await p.fill('#h-title', 'River'); await p.click('#h-go'); await p.click('#save'); await p.click('#r-save'); await p.until("!!document.querySelector('#r-clash')");
  assert.match(await p.see('#r-clash'), /already a piece with this name/); assert.equal(p.hub.saves.length, 0); await p.close();
});
test('leaving with changes asks first, and Stay stays', async () => {
  const p = await app.page({ files, before: TOKEN, at: 'river' }); await p.until("source?.name==='river'"); await p.click('#back'); assert.equal(await p.ask('atHome'), true, 'nothing changed, so nothing to ask');
  await p.click('[data-repo="river"]'); await p.until("source?.name==='river'"); await edit(p); await p.click('#back'); assert.ok(await p.see('#leaving')); await p.click('#leaving [value=stay]'); assert.equal(await p.ask('atHome'), false);
  await p.click('#back'); await p.click('#leave-save'); await p.until('atHome'); assert.equal(p.hub.saves.length, 1);
  await p.click('[data-repo="river"]'); await p.until("source?.name==='river'"); await edit(p); await p.click('#back'); await p.click('#leaving [value=leave]'); await p.until('atHome'); assert.equal(p.hub.saves.length, 1); await p.fine(); await p.close();
});
test('work survives a reload of the tab, with undo, and is still marked unsaved', async () => {
  const p = await app.page({ files, before: TOKEN, at: 'river' }); await p.until("source?.name==='river'"); await edit(p); await p.wait(400); await p.reload(); await p.until("source?.name==='river'");
  assert.equal(await p.ask('piece.title'), 'A River!'); assert.equal(await saved(p), 'Save'); await p.click('#undo'); assert.equal(await p.ask('piece.title'), 'A River'); assert.equal(await saved(p), 'Saved');
  await p.wait(400); p.hub.put(RIVER, files[RIVER].replace('"A River"', '"Newer"'), 'Newer'); await p.reload(); await p.until("piece.title==='Newer'", 'an unchanged piece to load fresh from GitHub'); await p.fine(); await p.close();
});
test('a sketch survives a reload too, and going home drops it', async () => {
  const p = await app.page({ files }); await p.fill('#h-title', 'Scrap'); await p.click('#h-go'); await p.wait(400); await p.reload(); await p.until("!atHome&&piece.title==='Scrap'"); await p.click('#back'); await p.reload(); assert.equal(await p.ask('atHome'), true); await p.close();
});
test('earlier versions come from GitHub, and can be undone', async () => {
  const p = await app.page({ files, before: TOKEN, at: 'river' }); await p.until("source?.name==='river'"); await edit(p); await p.click('#save'); await p.until('isSaved()'); await p.click('#piece'); await p.click('#r-list'); await p.until("document.querySelectorAll('[data-past]').length===2");
  await p.click('#r-past li:last-child [data-past]'); await p.until("piece.title==='A River'"); assert.equal(await saved(p), 'Save'); await p.click('#undo'); assert.equal(await p.ask('piece.title'), 'A River!'); assert.equal(await saved(p), 'Saved'); await p.fine(); await p.close();
});
test('without a token, pasting into GitHub by hand is noticed', async () => {
  const p = await app.page({ files, at: 'river', before: "navigator.clipboard.writeText=async t=>{window.copied=t};document.addEventListener('click',e=>e.target.id==='r-hand'&&e.preventDefault())" }); await p.until("source?.name==='river'"); await edit(p); await p.click('#save'); await p.click('#r-other summary');
  assert.match(await p.ask("document.querySelector('#r-hand').href"), /edit\/main\/pieces\/river\.json$/); await p.click('#r-hand'); assert.equal(await saved(p), 'Save');
  p.hub.put(RIVER, await p.ask('copied') + '\n', 'By hand'); await p.ask("document.dispatchEvent(new Event('visibilitychange'))"); await p.until('isSaved()'); await p.fine(); await p.close();
});
test('a refused token and a lost connection are explained, and nothing is marked saved', async () => {
  const p = await app.page({ files, before: TOKEN.replace('good', 'old'), at: '' }); await p.click('#h-go'); await p.click('#save'); await p.click('#r-save'); await p.until("/refused the token/.test(document.querySelector('#msg').textContent)"); assert.equal(await saved(p), 'Save');
  p.hub.down = true; await p.click('#r-save'); await p.wait(200); assert.equal(await saved(p), 'Save'); await p.close();
});
test('the token has its own page, checks it with GitHub, and brings the work back', async () => {
  const p = await app.page({ files }), GOOD = 'github_pat_good'; await p.click('#h-go'); await p.ask("makeEdit(()=>{piece.title='Not lost'})"); await p.click('#save');
  await p.ask("document.querySelector('#r-token').click()"); await p.until("location.pathname.endsWith('token.html') && document.readyState === 'complete' && document.querySelector('#t-form').onsubmit");
  assert.deepEqual(await p.ask("[...document.querySelectorAll('input,textarea,select')].map(e=>e.autocomplete)"), ['username', 'current-password']);
  await p.fill('#token', 'ghp_wide'); await p.click('#t-form button'); assert.match(await p.see('#t-say'), /fine-grained/); assert.equal(await p.ask('githubToken()'), '');
  await p.fill('#token', 'github_pat_old'); await p.click('#t-form button'); await p.until("/refused/.test(document.querySelector('#t-say').textContent)"); assert.equal(await p.ask('githubToken()'), '');
  await p.fill('#token', GOOD); await p.click('#t-form button'); await p.until("location.pathname.endsWith('index.html') && typeof piece !== 'undefined' && !atHome"); await p.ready();
  assert.equal(await p.ask('piece.title'), 'Not lost'); assert.equal(await p.ask('githubToken()'), GOOD); assert.equal(await saved(p), 'Save'); await p.fine(); await p.close();
});
test('password managers are told to leave every other page alone, and the token page only goes back to the app', async () => {
  for (const file of ['index.html', 'tap.html']) { const p = await app.page({ files, file }); assert.equal(await p.ask("document.body.hasAttribute('data-1p-ignore') && !document.querySelector('input[type=password]')"), true, file); await p.close(); }
  for (const [ask, to] of [['?from=tap', 'tap.html'], ['?from=score#river', 'index.html?score#river'], ['?from=index#rhythm-2', 'index.html#rhythm-2'], ['?from=https://example.com', 'index.html'], ['?from=__proto__#//example.com', 'index.html'], ['', 'index.html']]) {
    const p = await app.page({ files, file: 'token.html' + ask }); assert.equal(await p.ask("document.querySelector('#t-back').getAttribute('href')"), to); assert.equal(await p.ask("document.body.hasAttribute('data-1p-ignore')"), false); await p.close();
  }
});
test('a token that has strayed into a piece is never saved', async () => {
  const p = await app.page({ files, before: TOKEN }); await p.click('#h-go'); await p.ask("makeEdit(()=>{piece.title='github_pat_'+'A1b2'.repeat(12)})"); await p.click('#save'); await p.fill('#r-name', 'oops'); await p.click('#r-save'); await p.until("/GitHub token in this/.test(document.querySelector('#msg').textContent)"); assert.equal(p.hub.files['pieces/oops.json'], undefined); assert.equal(await saved(p), 'Save'); await p.close();
});
test('pieces left in the browser by an earlier version can be rescued', async () => {
  const old = JSON.parse(files[RIVER]); old.title = 'Old one';
  const p = await app.page({ files, before: `${TOKEN};if(!localStorage.getItem('done')){localStorage.setItem('done',1);localStorage.setItem('oms:r:a',${JSON.stringify(JSON.stringify({ id: 'a', kind: 'piece', title: 'Old one', len: 600, updated: 1, json: JSON.stringify(old) }))});localStorage.setItem('oms:h:a','[]')}` });
  assert.match(await p.see('#h-left'), /Old one/); await p.click('[data-open="a"]'); assert.equal(await p.ask('piece.title'), 'Old one'); assert.equal(await saved(p), 'Save');
  await p.click('#save'); await p.click('#r-save'); await p.until('isSaved()'); await p.click('#back'); assert.equal(await p.see('#h-left'), null); assert.deepEqual((await p.ask('Object.keys(localStorage)')).sort(), ['done', 'oms:repo-info', 'oms:token']); await p.fine(); await p.close();
});
test('when GitHub cannot be reached, the first screen says so and still lets you sketch', async () => {
  const p = await app.page({ files }); p.hub.down = true; await p.reload(); await p.until("!!document.querySelector('#h-retry')"); await p.click('#h-go'); assert.equal(await p.ask('atHome'), false); await p.click('#back'); p.hub.down = false; await p.click('#h-retry'); await p.until("!!document.querySelector('[data-repo=river]')"); await p.close();
});

/* ---------- which repo ---------- */
const FRIEND = 'friend/open-music-sketchpad', PRIVATE = 'bfk/quiet';
const world = () => makeHub(files, { others: [makeHub({ [RIVER]: files[RIVER].replace('"A River"', '"With words"') }, { name: FRIEND }), makeHub({ 'pieces/secret.json': files[RIVER].replace('"A River"', '"Secret"') }, { name: PRIVATE, private: true }), makeHub({ [RIVER]: files[RIVER] }, { name: 'else/where', mine: false })] });
const on = (hub, n) => hub.others.find(h => h.name === n);
const join = async (p, repo, token = 'github_pat_good') => { await p.ask("document.querySelector('#h-connect, #r-token').click()"); await p.until("location.pathname.endsWith('token.html')"); await p.ready(); await p.fill('#username', repo); if (token) await p.fill('#token', token); await p.click('#t-form button'); };
const back = async p => { await p.until("location.pathname.endsWith('index.html')"); await p.ready(); };
test('the first screen says which repo it is, and connecting to a private one lists and saves there', async () => {
  const hub = world(), p = await app.page({ hub }); await p.until("document.querySelector('[data-repo=river]')"); assert.match(await p.see('#h-conn'), /bfk\/open-music-sketchpad\s+Public/); assert.match(await p.see('#h-conn'), /connect to GitHub/); assert.equal(await p.see('#h-leave'), null);
  await join(p, 'https://github.com/bfk/quiet/tree/main'); await back(p); await p.until("document.querySelector('[data-repo=secret]')"); assert.match(await p.see('#h-conn'), /bfk\/quiet\s+Private/); assert.match(await p.see('#h-conn'), /can save here/);
  await p.click('#h-go'); await p.click('#save'); assert.match(await p.ask("document.querySelector('#side').textContent"), /only people you've invited on GitHub/); await p.fill('#r-name', 'draft'); await p.click('#r-save'); await p.until('isSaved()');
  assert.ok(on(hub, PRIVATE).files['pieces/draft.json']); assert.equal(hub.files['pieces/draft.json'], undefined); assert.equal(await p.ask('location.hash'), '#bfk/quiet/draft');
  await p.reload(); await p.until("source?.name === 'draft'"); assert.equal(await saved(p), 'Saved'); await p.click('#back'); await p.click('#h-leave'); await p.wait(200); await back(p); assert.match(await p.see('#h-conn'), /Disconnected/); assert.deepEqual(await p.ask("[githubToken(),REPO,localStorage.getItem('oms:repo')]"), ['', 'bfk/open-music-sketchpad', null]); await p.fine(); await p.close();
});
test('a wrong name, a hidden repo and an expired token are explained, and change nothing', async () => {
  const p = await app.page({ hub: world(), file: 'token.html' }), say = async t => { await p.click('#t-form button'); await p.until(`/${t}/.test(document.querySelector('#t-say').textContent)`); };
  await p.fill('#username', 'nonsense'); await say("look right"); await p.fill('#username', PRIVATE); await say('needs a token'); await p.fill('#token', 'github_pat_old'); await say('refused'); await p.fill('#token', 'github_pat_good'); await p.fill('#username', 'no/body'); await say("find that");
  p.hub.down = true; await say("be reached"); assert.deepEqual(await p.ask('Object.keys(localStorage)'), []); await p.close();
});
test("a repo you can't write to can be looked at, and says so", async () => {
  const p = await app.page({ hub: world() }); await join(p, 'else/where'); await back(p); await p.until("document.querySelector('[data-repo=river]')"); assert.match(await p.see('#h-conn'), /can't save/);
  await p.click('[data-repo=river]'); await p.until("source?.name === 'river'"); await edit(p); await p.click('#save'); await p.until("/said no/.test(document.querySelector('#msg').textContent)"); assert.equal(await saved(p), 'Save'); await p.close();
});
test("a link to a friend's version opens a copy, and saving never touches theirs", async () => {
  const hub = world(), p = await app.page({ hub, before: TOKEN, at: FRIEND + '/river' }); await p.until("!atHome && piece.title === 'With words'"); assert.equal(await p.ask('source'), null); assert.equal(await saved(p), 'Save'); assert.equal(await p.ask('REPO'), 'bfk/open-music-sketchpad');
  await p.click('#save'); await p.fill('#r-name', 'river'); await p.click('#r-save'); await p.until("document.querySelector('#r-clash')"); assert.equal(on(hub, FRIEND).saves.length, 0); assert.equal(hub.saves.length, 0); await p.fine(); await p.close();
});
test('changing repo with work open keeps the work, as something new', async () => {
  const hub = world(), p = await app.page({ hub, before: "if(!localStorage.getItem('oms:repo-info'))" + TOKEN, at: 'river' }); await p.until("source?.name === 'river'"); await edit(p); const title = await p.ask('piece.title'), was = await p.ask('pieceHash()'); await p.ask("stored(localStorage,'token',null)"); await p.click('#save'); await p.wait(200); await p.ask("openSavePanel()");
  await join(p, FRIEND); await back(p); await p.until('!atHome'); assert.deepEqual(await p.ask('[piece.title,pieceHash(),source,REPO]'), [title, was, null, FRIEND]); assert.equal(await saved(p), 'Save'); assert.equal(hub.saves.length, 0); await p.fine(); await p.close();
});
test('copied links name the repo when they need to', async () => {
  const clip = "navigator.clipboard.writeText=async t=>{window.copied=t};" + TOKEN + ";"; for (const [repo, end] of [[null, '/#river'], [FRIEND, '/#' + FRIEND + '/river']]) {
    const p = await app.page({ hub: world(), before: clip + (repo ? `localStorage.setItem('oms:repo','${repo}')` : '') }); await p.until("document.querySelector('[data-repo=river]')"); await p.click('[data-repo=river]'); await p.until("source?.name === 'river'"); await p.ask('openSavePanel()'); await p.click('#r-link'); assert.ok((await p.ask('copied')).endsWith('/open-music-sketchpad' + end), await p.ask('copied')); assert.equal(await p.ask("/Score and parts/.test(document.querySelector('#side').textContent)"), !repo); await p.close();
  }
});
test('kept loops are listed on the first screen, and open in Tap a loop', async () => {
  const loop = { v: 1, name: 'Bus stop', meter: '4/4', steps: 16, on: [0, 3], parts: [0, -2], unfold: 'none' }, p = await app.page({ files: { ...files, 'loops/bus-stop.json': JSON.stringify(loop) } }); await p.until("document.querySelector('#h-loops a')"); await p.click('#h-loops a'); await p.until("location.pathname.endsWith('tap.html') && typeof on !== 'undefined' && on.size === 2"); assert.equal(await p.ask('kept.name'), 'Bus stop'); await p.fine(); await p.close();
});
test("the app doesn't say 'repo' to people", async () => {
  const seen = async (p, where) => assert.doesNotMatch(await p.ask("document.body.innerText + [...document.querySelectorAll('dialog')].map(d=>d.textContent).join(' ')"), /\brepos?\b/i, where);
  for (const before of ['', TOKEN, `${TOKEN};localStorage.setItem('oms:repo','bfk/quiet')`]) { const p = await app.page({ hub: world(), before }); await p.until("document.querySelector('[data-repo]')"); await seen(p, 'first screen'); await p.click('#h-go'); await p.ask('openSavePanel()'); await seen(p, 'save panel'); await p.close(); }
  const c = await app.page({ hub: world(), file: 'token.html' }); await seen(c, 'connecting'); await c.close(); const l = await app.page({ hub: world(), file: 'tap.html' }); await l.until("!/Asking/.test(document.querySelector('#list').textContent)"); await seen(l, 'Tap a loop'); await l.ask("on.add(0);showKeep()"); await seen(l, 'keeping'); await l.close();
});
