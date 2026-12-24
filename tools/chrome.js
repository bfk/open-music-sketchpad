/* Runs Chrome for the printer and the browser tests, with no packages to install. Needs Node 22 and Chrome. */
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), { spawn } = require('child_process');
const CHROME = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(f => fs.existsSync(f));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json' };

/* Serves a folder on this machine only */
const serve = root => new Promise(ok => {
  const s = http.createServer((q, a) => {
    const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { a.writeHead(404); return a.end(); }
    a.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(a);
  }).listen(0, '127.0.0.1', () => ok(s));
});

/* Just enough of Chrome's debugging protocol to load a page, ask it something, and print it */
const browser = async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'score-'));
  const p = spawn(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir=' + dir, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const url = await new Promise((ok, no) => { let t = ''; p.stderr.on('data', d => { t += d; const m = /ws:\/\/\S+/.exec(t); if (m) ok(m[0]); }); p.on('exit', () => no(Error('Chrome stopped: ' + t.slice(0, 500)))); });
  const ws = new WebSocket(url), wait = new Map, heard = new Set; let n = 0;
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.method) { for (const f of heard) f(m); return; } const w = wait.get(m.id); if (!w) return; wait.delete(m.id); m.error ? w.no(Error(m.error.message)) : w.ok(m.result); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { wait.set(++n, { ok, no }); ws.send(JSON.stringify({ id: n, method, params, sessionId })); });
  /* each tab has a profile of its own, so nothing carries over */
  const tab = async address => {
    const { browserContextId } = await send('Target.createBrowserContext'), { targetId } = await send('Target.createTarget', { url: address, browserContextId }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    /* An expression to work out in the page. Values passed after it are args[0], args[1] and so on. */
    const ask = async (expression, ...args) => {
      const how = { awaitPromise: true, returnByValue: true }, page = args.length && (await send('Runtime.evaluate', { expression: 'globalThis' }, sessionId)).result.objectId;
      const q = page ? await send('Runtime.callFunctionOn', { functionDeclaration: `function(...args){return (${expression})}`, objectId: page, arguments: args.map(value => ({ value })), ...how }, sessionId) : await send('Runtime.evaluate', { expression, ...how }, sessionId); if (q.exceptionDetails) throw Error(q.exceptionDetails.exception?.description || q.exceptionDetails.text); return q.result.value; };
    const on = (method, f) => heard.add(m => m.sessionId === sessionId && m.method === method && f(m.params));
    return { ask, on, call: (m, p) => send(m, p, sessionId), close: () => send('Target.disposeBrowserContext', { browserContextId }) };
  };
  return { tab, close: async () => { ws.close(); p.removeAllListeners('exit'); p.kill(); await new Promise(ok => p.once('close', ok)); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } };
};

module.exports = { serve, browser };
