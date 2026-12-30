// "EVİN HÂLİ" bölümünün aslı ev-hali/hal.js içindedir; Ev Ekranı (ekran/ev/index.html) aynı bölümün kopyasını taşır, çünkü evin içinden
// ve internetsiz de çalışır. Aslı değişince: node _testler/evin_hali_kopya.js --yaz   Denetim: node _testler/evin_hali_kopya.js
'use strict';
const fs = require('fs'), path = require('path');
const BAS = '/* EVİN HÂLİ · BAŞI */', SON = '/* EVİN HÂLİ · SONU */', yol = (p) => path.join(__dirname, '..', p);
const parca = (m, ad) => { const a = m.split(BAS), b = m.split(SON); if (a.length !== 2 || b.length !== 2) throw new Error(ad + ': bölüm işaretleri bir kez geçmeli'); return m.slice(m.indexOf(BAS), m.indexOf(SON) + SON.length); };
const asil = parca(fs.readFileSync(yol('ev-hali/hal.js'), 'utf8'), 'hal.js'), hedef = yol('ekran/ev/index.html'), ekran = fs.readFileSync(hedef, 'utf8'), kopya = parca(ekran, 'ekran');
if (asil === kopya) console.log('GEÇTİ  Ev Ekranı, evin hâlini siteyle aynı kuraldan okuyor');
else if (process.argv.includes('--yaz')) { fs.writeFileSync(hedef, ekran.replace(kopya, () => asil)); console.log('Kopya yenilendi. Ev Ekranı\'nın SURUM numarasını artır.'); }
else { console.log('HATA  Ev Ekranı\'ndaki kopya eski; --yaz ile yenile.'); process.exitCode = 1; }
