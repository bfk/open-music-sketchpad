/* Makes the score, parts and timing sheet for every piece: node tools/render.js [folder], or build/scores without one.
   It opens the app in Chrome and prints the same pages the app draws, as sharp vector PDFs. Needs Node 22 and Chrome, nothing else.
   GitHub runs this after every change to a piece or to the app, and puts the result on the scores branch: see .github/workflows/scores.yml. */
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), { spawn } = require('child_process');
const T = require('./pieces.js');
const CHROME = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(f => fs.existsSync(f));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json' };

const serve = () => new Promise(ok => {
  const s = http.createServer((q, a) => {
    const f = path.join(T.ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (!f.startsWith(T.ROOT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { a.writeHead(404); return a.end(); }
    a.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(a);
  }).listen(0, '127.0.0.1', () => ok(s));
});

/* Just enough of Chrome's debugging protocol to load a page, ask it something, and print it */
const browser = async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'score-'));
  const p = spawn(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir=' + dir, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const url = await new Promise((ok, no) => { let t = ''; p.stderr.on('data', d => { t += d; const m = /ws:\/\/\S+/.exec(t); if (m) ok(m[0]); }); p.on('exit', () => no(Error('Chrome stopped: ' + t.slice(0, 500)))); });
  const ws = new WebSocket(url), wait = new Map; let n = 0;
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  ws.onmessage = e => { const m = JSON.parse(e.data), w = wait.get(m.id); if (!w) return; wait.delete(m.id); m.error ? w.no(Error(m.error.message)) : w.ok(m.result); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { wait.set(++n, { ok, no }); ws.send(JSON.stringify({ id: n, method, params, sessionId })); });
  const tab = async address => {
    const { targetId } = await send('Target.createTarget', { url: address }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const ask = async expression => { const q = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId); if (q.exceptionDetails) throw Error(q.exceptionDetails.exception?.description || q.exceptionDetails.text); return q.result.value; };
    return { ask, call: (m, p) => send(m, p, sessionId), close: () => send('Target.closeTarget', { targetId }) };
  };
  return { tab, close: async () => { ws.close(); p.removeAllListeners('exit'); p.kill(); await new Promise(ok => p.once('close', ok)); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } };
};

const main = async dest => {
  const index = ['# Scores and parts', '', 'Made from the pieces on the main branch each time one is saved. This branch only holds the current set, so don\'t edit it. The score is A3 and the parts are A4.'];
  const site = await serve(), base = `http://127.0.0.1:${site.address().port}`, b = await browser();
  try {
    const app = await b.tab(base.replace('127.0.0.1', 'localhost') + '/app/index.html');
    for (let i = 0; ; i++) { if (await app.ask("typeof __t !== 'undefined' && __t.Engrave.on")) break; if (i > 150) throw Error('The app did not start.'); await new Promise(r => setTimeout(r, 200)); }
    for (const q of T.find()) {
      const piece = T.read(q), out = path.join(dest, q.name), { sheet, files } = await app.ask(`__t.bundle(${JSON.stringify(piece)})`);
      fs.rmSync(path.join(out, 'parts'), { recursive: true, force: true }); fs.mkdirSync(path.join(out, 'parts'), { recursive: true });
      fs.writeFileSync(path.join(out, 'timing-sheet.md'), sheet.trim() + '\n');
      for (const f of files) {
        const [w, h] = f.a3 ? [420, 297] : [297, 210], page = await b.tab('about:blank');
        const html = `<!DOCTYPE html><meta charset="utf-8"><title>${q.name}</title><style>@page{size:${w}mm ${h}mm;margin:0}body{margin:0}svg.p{display:block;width:${w}mm;height:${h - 0.2}mm;break-after:page;break-inside:avoid}svg.p:last-child{break-after:auto}</style>` + f.pages.map(s => s.replace('<svg ', '<svg class="p" ')).join('');
        await page.ask(`document.open();document.write(${JSON.stringify(html)});document.close();document.fonts.ready.then(()=>1)`);
        const { data } = await page.call('Page.printToPDF', { preferCSSPageSize: true, printBackground: true });
        fs.writeFileSync(path.join(out, f.file + '.pdf'), Buffer.from(data, 'base64')); await page.close();
      }
      index.push('', `## ${piece.title}`, '', `- [Score](${q.name}/score.pdf)`, `- [Timing sheet](${q.name}/timing-sheet.md)`, '- Parts:', ...files.filter(f => !f.a3).map(f => `  - [${f.file.slice(6).replace(/-/g, ' ')}](${q.name}/${f.file}.pdf)`));
      console.log(`${q.name}: ${files.length} PDFs, ${files.reduce((a, f) => a + f.pages.length, 0)} pages`);
    }
    fs.writeFileSync(path.join(dest, 'README.md'), index.join('\n') + '\n');
  } finally { await b.close(); site.close(); }
};
main(path.resolve(process.argv[2] || path.join(T.ROOT, 'build/scores'))).then(() => process.exit(0), e => { console.error(e); process.exit(1); });
