/* Opens the real app in Chrome with a stand-in for GitHub, and works it the way a person would. */
const fs = require('fs'), path = require('path'), assert = require('node:assert');
const { serve, browser } = require('../../tools/chrome.js');
const ROOT = path.join(__dirname, '../..'), wait = ms => new Promise(r => setTimeout(r, ms));
const text = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

/* GitHub, near enough: a list of files, their earlier versions, and a token that has to be right */
const makeHub = (files = {}, { name = 'bfk/open-music-sketchpad', private: hidden = false, mine = true, others = [] } = {}) => {
  const hub = { name, others, files: {}, past: {}, saves: [], down: false, raw: {}, asked: [] }; let n = 0;
  const put = (f, body, message, when = '2026-12-24T12:00:00Z') => { const sha = 'c' + ++n; hub.files[f] = { sha, text: body }; (hub.past[f] ??= []).unshift({ sha, text: body, message, when }); };
  for (const [f, body] of Object.entries(files)) put(f, body, 'Add ' + f);
  hub.put = put;
  hub.answer = ({ url, method, headers, postData }) => {
    if (method === 'OPTIONS') return [204, null];
    if (hub.down) return null;
    const u = new URL(url), [, repo] = /^\/repos\/([^/]+\/[^/]+)/.exec(decodeURIComponent(u.pathname)), other = others.find(h => h.name === repo);
    if (other) return other.answer({ url, method, headers, postData });
    const p = decodeURIComponent(u.pathname).replace(/^\/repos\/[^/]+\/[^/]+\//, ''), auth = headers.Authorization || headers.authorization;
    if (auth && auth !== 'Bearer github_pat_good') return [401, {}];
    if (repo !== name || (hidden && !auth)) return [404, {}];
    if (/^\/repos\/[^/]+\/[^/]+$/.test(p)) return [200, { full_name: name, private: hidden, default_branch: 'main', ...(auth ? { permissions: { push: mine } } : {}) }];
    if (p.startsWith('git/trees')) return [200, { tree: Object.keys(hub.files).map(path => ({ path })) }];
    if (p === 'commits') return [200, (hub.past[u.searchParams.get('path')] || []).map(q => ({ sha: q.sha, commit: { message: q.message, committer: { date: q.when } } }))];
    const f = p.replace('contents/', ''), ref = u.searchParams.get('ref');
    if (ref === 'video') { const at = `${name}/video/${f}/`, all = Object.keys(hub.raw).filter(q => q.startsWith(at)); return all.length ? [200, all.map(q => ({ name: q.slice(at.length), type: 'file', size: hub.raw[q].length }))] : [404, {}]; }
    if (method === 'PUT') {
      if (!auth) return [401, {}];
      if (!mine) return [403, {}];
      const b = JSON.parse(postData), body = Buffer.from(b.content, 'base64').toString();
      if ((hub.files[f]?.sha || undefined) !== b.sha) return [409, {}];
      put(f, body, b.message); hub.saves.push({ file: f, message: b.message }); return [200, { commit: {} }];
    }
    const q = ref && ref !== 'main' ? hub.past[f]?.find(q => q.sha === ref) : hub.files[f];
    return q ? [200, { sha: q.sha, content: Buffer.from(q.text).toString('base64') }] : [404, {}];
  };
  return hub;
};

/* One Chrome for each test file */
const open = async () => {
  const site = await serve(ROOT), chrome = await browser(), folder = `http://localhost:${site.address().port}/app/`;
  const page = async ({ width = 1180, height = 820, touch = false, files = {}, hub = makeHub(files), before = '', at = '', file = 'index.html', phone = false } = {}) => {
    const t = await chrome.tab('about:blank'), errors = [];
    await t.call('Page.enable'); await t.call('Runtime.enable');
    t.on('Runtime.exceptionThrown', e => errors.push(e.exceptionDetails.exception?.description || e.exceptionDetails.text));
    t.on('Page.javascriptDialogOpening', () => { p.asked++; t.call('Page.handleJavaScriptDialog', { accept: true }); });
    await t.call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: phone, ...(phone ? { screenWidth: width, screenHeight: height } : {}) });
    if (touch) await t.call('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await t.call('Fetch.enable', { patterns: [{ urlPattern: 'https://*' }] });
    t.on('Fetch.requestPaused', async ({ requestId, request }) => {
      const RAW = 'https://raw.githubusercontent.com/', file = request.url.startsWith(RAW) && !hub.down ? request.url.slice(RAW.length) : '';
      if (file) { // as GitHub sends it: any site may read it, but it isn't called video
        hub.asked.push(file); const body = hub.raw[file];
        return t.call('Fetch.fulfillRequest', { requestId, responseCode: body ? 200 : 404, responseHeaders: [['access-control-allow-origin', '*'], ['content-type', 'application/octet-stream'], ['x-content-type-options', 'nosniff']].map(([name, value]) => ({ name, value })), body: Buffer.from(body || '').toString('base64') }).catch(() => {});
      }
      const a = request.url.startsWith('https://api.github.com/') ? hub.answer(request) : null;
      const closed = e => { if (!/Session with given id not found|Invalid InterceptionId/.test(e.message)) throw e; }; // the tab went away before its answer came
      if (!a) return t.call('Fetch.failRequest', { requestId, errorReason: 'ConnectionFailed' }).catch(closed);
      const cors = [['access-control-allow-origin', '*'], ['access-control-allow-headers', '*, authorization'], ['access-control-allow-methods', '*'], ['content-type', 'application/json']];
      t.call('Fetch.fulfillRequest', { requestId, responseCode: a[0], responseHeaders: cors.map(([name, value]) => ({ name, value })), body: Buffer.from(JSON.stringify(a[1])).toString('base64') }).catch(closed);
    });
    if (before) await t.call('Page.addScriptToEvaluateOnNewDocument', { source: before });
    const p = {
      errors, hub, asked: 0, ask: t.ask, call: t.call, wait, close: t.close,
      until: async (what, why = what) => { for (let i = 0; i < 80; i++) { try { if (await t.ask(`!!(${what})`)) return; } catch { } await wait(50); } assert.fail('Waited too long for: ' + why); },
      go: async (hash = '') => { await t.call('Page.navigate', { url: folder + file + (hash ? '#' + hash : '') }); await p.ready(); },
      reload: async () => { await t.call('Page.reload'); await wait(150); await p.ready(); },
      ready: () => p.until("document.readyState === 'complete' && (document.querySelector('#t-form') ? !!document.querySelector('#t-form').onsubmit : document.querySelector('#pad') ? typeof KeptLoop !== 'undefined' : typeof Engrave !== 'undefined' && Engrave.on)", 'the app to start'),
      /* the middle of something on screen, scrolled into view */
      where: async s => { const q = await t.ask('(()=>{const e=document.querySelector(args[0]);if(!e||!e.getClientRects().length)return null;e.scrollIntoViewIfNeeded?.();const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()', s); assert.ok(q, s + ' is not on screen'); return q; },
      mouse: (type, x, y, more = {}) => t.call('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1, ...more }),
      clickAt: async (x, y) => { await p.mouse('mouseMoved', x, y, { button: 'none' }); await p.mouse('mousePressed', x, y); await p.mouse('mouseReleased', x, y); await wait(30); },
      click: async s => p.clickAt(...await p.where(s)),
      drag: async (x, y, x2, y2, n = 6) => { await p.mouse('mousePressed', x, y); for (let i = 1; i <= n; i++) await p.mouse('mouseMoved', x + (x2 - x) * i / n, y + (y2 - y) * i / n, { buttons: 1 }); await p.mouse('mouseReleased', x2, y2); await wait(40); },
      fingers: async (from, to, n = 8) => { const pts = a => a.map(([x, y], id) => ({ x, y, id })), send = (type, a) => t.call('Input.dispatchTouchEvent', { type, touchPoints: pts(a) }); await send('touchStart', from); for (let i = 1; i <= n; i++) { await send('touchMove', from.map((a, k) => [a[0] + (to[k][0] - a[0]) * i / n, a[1] + (to[k][1] - a[1]) * i / n])); await wait(12); } await send('touchEnd', []); await wait(150); },
      key: async (key, modifiers = 0) => { const k = { key, modifiers, windowsVirtualKeyCode: key.length === 1 ? key.toUpperCase().charCodeAt(0) : { Escape: 27, Delete: 46, Tab: 9 }[key] }; await t.call('Input.dispatchKeyEvent', { type: 'keyDown', ...k, ...(key.length === 1 && !modifiers ? { text: key } : {}) }); await t.call('Input.dispatchKeyEvent', { type: 'keyUp', ...k }); await wait(30); },
      fill: async (s, v) => { await p.where(s); await t.ask("(()=>{const e=document.querySelector(args[0]);e.focus();e.value=args[1];e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));e.blur()})()", s, v); await wait(40); },
      choose: (s, v) => p.fill(s, v),
      see: s => t.ask('(()=>{const e=document.querySelector(args[0]);return e&&e.getClientRects().length?e.innerText.trim():null})()', s),
      fine: async () => { assert.deepEqual(errors, []); assert.deepEqual(await t.ask("typeof Engrave === 'undefined' ? [] : [...Engrave.missing]"), [], 'missing music symbols'); }
    };
    await p.go(at); return p;
  };
  return { page, close: async () => { await chrome.close(); site.close(); } };
};
module.exports = { open, makeHub, text, ROOT };
