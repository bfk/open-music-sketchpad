/* Makes the score, parts and timing sheet for every piece: node tools/render.js [folder], or build/scores without one.
   It opens the app in Chrome and prints the same pages the app draws, as sharp vector PDFs. Needs Node 22 and Chrome, nothing else.
   GitHub runs this after every change to a piece or to the app, and puts the result on the scores branch: see .github/workflows/scores.yml. */
const fs = require('fs'), path = require('path');
const T = require('./pieces.js'), { serve, browser } = require('./chrome.js');
const main = async dest => {
  const index = ['# Scores and parts', '', 'Made from the pieces on the main branch each time one is saved. This branch only holds the current set, so don\'t edit it. The score is A3 and the parts are A4.'];
  const site = await serve(T.ROOT), base = `http://127.0.0.1:${site.address().port}`, b = await browser();
  try {
    const app = await b.tab(base.replace('127.0.0.1', 'localhost') + '/app/index.html');
    for (let i = 0; ; i++) { if (await app.ask("typeof repoFiles !== 'undefined' && Engrave.on")) break; if (i > 150) throw Error('The app did not start.'); await new Promise(r => setTimeout(r, 200)); }
    for (const q of T.find()) {
      const piece = T.read(q), out = path.join(dest, q.name), { sheet, files } = await app.ask(`repoFiles(${JSON.stringify(piece)})`);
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
