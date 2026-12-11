// Auditoría visual (opcional: necesita Playwright, no forma parte de `npm test`).
// Recorre las cinco pestañas en español e inglés y a tres anchos de pantalla, y busca
// el fallo que se coló en 4.06: un texto que ocupa varias líneas, está centrado y vive
// dentro de una caja alineada a la izquierda (queda «descentrado» respecto al resto).
// Uso:  node tools/auditoria/auditoria-visual.js      (código de salida 1 si encuentra algo)
const http = require('http'), fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('Falta Playwright: npm i -D playwright'); process.exit(0); }
const raiz = path.join(__dirname, '../../www');
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => {
  const f = path.join(raiz, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!f.startsWith(raiz) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': tipos[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
(async () => {
  await new Promise(ok => srv.listen(0, ok)); const url = 'http://localhost:' + srv.address().port + '/index.html';
  const b = await chromium.launch(), hallazgos = new Map();
  for (const lang of ['es', 'en']) for (const w of [320, 360, 412]) {
    const p = await b.newPage({ viewport: { width: w, height: 780 } });
    await p.addInitScript(l => {
      localStorage.setItem('mpt_accept', JSON.stringify({ v: 1, ts: 1 })); localStorage.setItem('mpt_lang', JSON.stringify(l));
      localStorage.setItem('mpt_cfg', JSON.stringify({ startH: 8, startM: 0, freq: 2, span: 14, favPerDay: 0, catsPref: {}, visDia: false,
        dia: { on: true, mModo: 'hora', mh: 1, dOn: true, dModo: 'azar', dCada: 3, dN: 5, nModo: 'hora', nh: 1430 }, libres: { rangos: [], basicas: 0, finde: false, fest: [] } }));
    }, lang);
    await p.goto(url); await p.waitForTimeout(2500);
    for (const tab of ['home', 'lib', 'fav', 'body', 'set']) {
      await p.evaluate(tb => { gotoTab(tb); if (tb === 'home') { showDay = showNextDay = showWeek = showPast = true; renderHome(); } }, tab);
      await p.waitForTimeout(250);
      const f = await p.evaluate(() => {
        const o = [];
        document.querySelectorAll('#main *').forEach(el => {
          if (el.closest('svg,button,.tbtn,.btn,.cbtn,.center,h1,h2,h3,h4,.czchip,figure,select,option,label')) return;
          const cs = getComputedStyle(el); if (cs.textAlign !== 'center' || getComputedStyle(el.parentElement).textAlign === 'center') return;
          if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 3)) return;
          const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3;
          if (el.getBoundingClientRect().height > lh * 1.6) o.push(el.tagName + '.' + el.className + ' | ' + el.textContent.trim().slice(0, 50));
        });
        return o;
      });
      f.forEach(x => { const k = tab + ' · ' + x; hallazgos.set(k, (hallazgos.get(k) || 0) + 1); });
    }
    await p.close();
  }
  await b.close(); srv.close();
  if (!hallazgos.size) { console.log('Auditoría visual: sin textos centrados en varias líneas dentro de cajas a la izquierda.'); return; }
  console.log([...hallazgos].map(([k, v]) => v + '× ' + k).join('\n')); process.exit(1);
})();
