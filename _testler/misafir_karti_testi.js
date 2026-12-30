// Ana sayfadaki kırmızı köpek kartı (js/misafir.js): saklı liste ne zaman gösterilir, ne zaman gösterilmez. node _testler/misafir_karti_testi.js
// Playwright ister. Takvime bağlanmaz; yanıtlar taklittir.
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), kok = path.join(__dirname, '..');
const gun = (n) => new Date(Date.now() + 108e5 + n * 864e5).toISOString().slice(0, 10), K = 'mck-misafir-son';
const L = (g, adlar, ek) => Object.assign({ tarih: gun(g), misafirler: adlar.map((ad) => ({ ad, tur: 'konaklama', kalan: 2, gelis: 2 })), yarin: [] }, ek);
const sakli = (v, dk, g) => ({ t: Date.now() - dk * 6e4, gun: gun(g || 0), v: JSON.stringify(v) });
const D = [
  ['İlk ziyaret: kart ancak yanıt gelince', null, L(0, ['Lucy']), '', 'Lucy|1|ikinci evinde'],
  ['Bir saatlik liste hemen görünür, sonra yenilenir', sakli(L(0, ['Lucy', 'Dobi', 'Leila']), 60), L(0, ['Kaju']), 'Lucy Dobi Leila|3|ikinci evinde', 'Kaju|1|ikinci evinde'],
  ['Dünün listesi gösterilmez', sakli(L(-1, ['Lucy']), 60, -1), L(0, ['Kaju']), '', 'Kaju|1|ikinci evinde'],
  ['Bugün saklanmış ama dünün tarihini taşıyan liste gösterilmez', sakli(L(-1, ['Lucy']), 5), L(0, ['Kaju']), '', 'Kaju|1|ikinci evinde'],
  ['Üç saatten eski liste gösterilmez', sakli(L(0, ['Lucy']), 181), L(0, ['Kaju']), '', 'Kaju|1|ikinci evinde'],
  ['Saati ileri kaydedilmiş liste gösterilmez', sakli(L(0, ['Lucy']), -30), L(0, ['Kaju']), '', 'Kaju|1|ikinci evinde'],
  ['Herkes gittiyse kart kapanır', sakli(L(0, ['Lucy']), 60), L(0, []), 'Lucy|1|ikinci evinde', ''],
  ['Takvime ulaşılamazsa eski adlar kalmaz', sakli(L(0, ['Lucy']), 60), null, 'Lucy|1|ikinci evinde', ''],
  ['Yarın gelecek köpek bugün geldiyse başlık düzelir', sakli(L(0, [], { yarin: [{ ad: 'Lucy', tur: 'konaklama', kalan: 2 }] }), 60), L(0, ['Lucy']), 'Lucy|1|yarın ikinci evinde', 'Lucy|1|ikinci evinde'],
  ['Bozuk kayıt sayfayı bozmaz', 'bozuk', L(0, ['Kaju']), '', 'Kaju|1|ikinci evinde'],
  ['Saklı liste aynıysa kart yerinde kalır, tanışma şeridi yanıtla gelir', sakli(L(0, ['Lucy']), 5), L(0, ['Lucy'], { tanismalar: [{ ad: 'Pamuk', aile: 'Ece', gun: gun(1), saat: '15.00' }] }), 'Lucy|1|ikinci evinde', 'Lucy|1|ikinci evinde', 'Pamuk'],
];
(async () => {
  const TIP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
  const s = http.createServer((q, r) => { let f = path.join(kok, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TIP[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : b); }); }).listen(0, '127.0.0.1');
  await new Promise((t) => s.once('listening', t));
  const ev = 'http://127.0.0.1:' + s.address().port, b = await chromium.launch(); let hata = 0;
  const bak = (p, sec) => p.evaluate((sec) => { const e = document.querySelector(sec); if (!e || e.hidden) return ''; const ad = [...e.querySelectorAll(sec.includes('rozet') ? '.mk b' : 'li .ad')].map((x) => x.textContent).filter((x) => x !== 'Cedric').join(' '); return [ad, e.querySelector('[data-sayi]').textContent, e.querySelector('[data-hal]').textContent.replace('.', '')].join('|'); }, sec);
  for (const [ad, once, yanit, ilk, son, serit] of D) for (const [sayfa, sec] of [['/index.html', '[data-misafir-rozet]'], ['/konaklama.html', '[data-misafir-liste]']]) {
    const c = await b.newContext({ viewport: { width: 390, height: 800 } }), p = await c.newPage(), js = [];
    p.on('pageerror', (e) => js.push(e.message));
    let ver; const izin = new Promise((t) => { ver = t; });
    await p.route('**/*', async (r) => { const u = r.request().url(); if (u.startsWith(ev)) return r.continue(); if (!u.includes('misafir=1')) return r.abort(); await izin; return yanit ? r.fulfill({ json: yanit, headers: { 'access-control-allow-origin': '*' } }) : r.abort(); });
    await p.addInitScript(([k, v]) => { if (v) localStorage.setItem(k, v === 'bozuk' ? '{x' : JSON.stringify(v)); }, [K, once]);
    await p.goto(ev + sayfa, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(150);
    const seritOku = () => p.evaluate(() => { const e = document.querySelector('[data-tanismalar]'); return e && !e.hidden ? e.textContent : ''; }), i = await bak(p, sec), s0 = await seritOku(); ver(); await p.waitForTimeout(350); const n = await bak(p, sec), tamam = i === ilk && n === son && !js.length && !s0 && (sayfa !== '/index.html' || (serit ? (await seritOku()).includes(serit) : !(await seritOku()))) && !(await p.evaluate(() => localStorage.getItem('mck-misafir-son') || '')).includes('Ece');
    if (!tamam) hata++;
    console.log((tamam ? 'GEÇTİ ' : 'HATA  ') + ad + ' (' + sayfa.slice(1) + ')' + (tamam ? '' : ` — önce "${i}", sonra "${n}" ${js}`)); await c.close();
  }
  console.log(`\nKöpek kartı: ${D.length * 2 - hata}/${D.length * 2}`); await b.close(); s.close(); process.exitCode = hata ? 1 : 0;
})();
