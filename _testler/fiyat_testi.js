// Yıl geçişinde fiyatlar: her gece kendi tarihinin ücretiyle mi hesaplanıyor?
// Çalıştırma: depo klasöründe 'python3 -m http.server 8767' açıkken 'node _testler/fiyat_testi.js' (playwright gerekir).
const {chromium}=require('playwright'), B='http://localhost:8767';
let hata=0; const ok=(ad,var_,bek)=>{const g=var_===bek; if(!g)hata++; console.log((g?'GEÇTİ ':'HATA  ')+ad+' — '+var_+(g?'':' (beklenen '+bek+')'))};
(async()=>{
  const b=await chromium.launch();
  const sayfa=async(gun)=>{const c=await b.newContext({viewport:{width:390,height:844},locale:'tr-TR',timezoneId:'Europe/Istanbul'});await c.clock.setFixedTime(new Date(gun+'T12:00:00+03:00'));
    await c.route(u=>u.hostname!=='localhost',r=>r.abort());const p=await c.newPage();p.on('pageerror',e=>{hata++;console.log('HATA  betik: '+e)});return p};
  let p=await sayfa('2026-12-27');
  const top=async(q,yol='/ucret/')=>{await p.goto(B+yol+'?'+q);return (await p.locator('form.calc .c-res .row.total span').last().textContent())};
  ok('Yalnız Aralık, 3 gece öğlen',await top('giris=2026-12-27&cikis=2026-12-30&saat=12:00'),'7.650 TL');
  ok('31 Ara gecesi eski ücret, 1 Ocak öğlen alış',await top('giris=2026-12-31&cikis=2027-01-01&saat=12:00'),'2.550 TL');
  ok('31 Ara–3 Oca: 2.550 + 2×3.000, akşam +2.250',await top('giris=2026-12-31&cikis=2027-01-03&saat=18:00'),'10.800 TL');
  ok('31 Ara–3 Oca, 19.15: + bir gece 3.000',await top('giris=2026-12-31&cikis=2027-01-03&saat=19:15'),'11.550 TL');
  ok('30 Ara–4 Oca: 5 gece, %5',await top('giris=2026-12-30&cikis=2027-01-04&saat=12:00'),'13.395 TL');
  ok('Ocak, 2 köpek 3 gece, %10',await top('giris=2027-01-10&cikis=2027-01-13&saat=12:00&kopek=2'),'16.200 TL');
  ok('Gündüz, Aralık',await top('giris=2026-12-28&cikis=2026-12-28'),'1.900 TL');
  ok('Gündüz, Ocak',await top('giris=2027-01-05&cikis=2027-01-05'),'2.250 TL');
  ok('Gündüz, Aralık + Ocak',await top('giris=2026-12-30&cikis=2026-12-30&ek=2027-01-05'),'4.150 TL');
  const od=async q=>{await p.goto(B+'/odeme/?'+q);return p.locator('.tutar strong').first().textContent()};
  ok('Ödeme, yeni rezervasyon',await od('giris=2026-12-29&cikis=2027-01-02&saat=18:00'),'12.900 TL');
  ok('Ödeme, kayıtlı 30 Ara–3 Oca (günü değişmiş): eski ücret',await od('giris=2026-12-30&cikis=2027-01-03&saat=19:00'),'12.100 TL');
  // Adla tanınan kayıtlar. Köpeklerin adı depoya yazılmaz; ortamdan verilir, verilmezse bu adım atlanır:
  // ESKI_ORNEK='[["ad","2027-01-22","2027-01-31","23.607 TL"]]' node _testler/fiyat_testi.js   (alış 19.00)
  const ORNEK=JSON.parse(process.env.ESKI_ORNEK||'[]'); if(!ORNEK.length) console.log('ATLANDI adla tanınan kayıtlar (ESKI_ORNEK verilmedi)');
  for(const [k,g,c,t] of ORNEK) for(const ek of ['','&tarife=2027']) ok('Ödeme, adıyla '+g+ek,await od('giris='+g+'&cikis='+c+'&saat=19:00&kd='+encodeURIComponent(k)+ek),t);
  ok('Aynı gün gelen başka köpek: yeni ücret',await od('giris=2026-12-30&cikis=2027-01-03&saat=19:00&kd=Pamuk'),'13.350 TL');
  ok('Aynı günlerde başka köpek: yeni ücret',await od('giris=2027-01-22&cikis=2027-01-31&saat=12:00&kd=Pamuk'),'25.650 TL');
  ok('Ödeme, kayıtlı 31 Ara–3 Oca: eski ücret',await od('giris=2026-12-31&cikis=2027-01-03&saat=18:00'),'9.550 TL');
  ok('Ödeme, kayıtlı 21–31 Oca, öğlen: eski ücret, %10',await od('giris=2027-01-21&cikis=2027-01-31&saat=12:00'),'22.950 TL');
  ok('Ödeme, aynı gün başlayan yeni rezervasyon (tarife=2027)',await od('giris=2026-12-31&cikis=2027-01-03&saat=18:00&tarife=2027'),'10.800 TL');
  const git=async()=>{const l=await p.locator('#bag-yazi').textContent();return Buffer.from(l.split('#')[1],'base64url').toString()};
  await od('hazirla&giris=2027-01-21&cikis=2027-01-31&saat=19:00'); await p.waitForTimeout(100);
  ok('Hazırlama: işaret kendiliğinden konur',await p.locator('#bag-tarife').isChecked(),true);
  ok('Hazırlama: bağlantı eski ücreti taşır',(await git()).includes('tarife=2026'),true);
  await p.locator('#bag-tarife').uncheck(); await p.waitForTimeout(100);
  ok('Hazırlama: işaret kalkınca yeni ücret',[await p.locator('.tutar strong').first().textContent(),(await git()).includes('tarife=2027')].join(),'29.025 TL,true');
  await od('hazirla&giris=2027-01-22&cikis=2027-01-31&saat=19:00'); await p.waitForTimeout(100);
  ok('Hazırlama: günü kaymış olabilir, işaret görünür ama boş',[await p.locator('#bag-tarife-kutu').isVisible(),await p.locator('#bag-tarife').isChecked()].join(),'true,false');
  await p.locator('#bag-tarife').check(); await p.waitForTimeout(100);
  ok('Hazırlama: işaretlenince eski ücret',[await p.locator('.tutar strong').first().textContent(),(await git()).includes('tarife=2026')].join(),'23.607 TL,true');
  await od('hazirla&giris=2027-02-10&cikis=2027-02-12&saat=19:00'); await p.waitForTimeout(100);
  ok('Hazırlama: yeni rezervasyonda işaret görünmez',await p.locator('#bag-tarife-kutu').isVisible(),false);
  for(const y of ['bizde','gelirken']) for(const [g,c,n,t] of [['2026-12-27','2026-12-30',1,'9.550 TL'],['2026-12-31','2027-01-03',1,'10.800 TL'],['2027-01-10','2027-01-13',2,'20.250 TL'],['2027-01-05','2027-01-05',1,'2.250 TL']]){
    await p.goto('about:blank'); await p.goto(B+'/'+y+'/#'+Buffer.from(['pamuk','',g,c,n].join('|')).toString('base64url'));
    ok(y+' '+g+' → '+c+', '+n+' köpek',await p.locator('#bz-tutar').textContent(),t);
    await p.goto(B+new URL(await p.locator('#bz-ucret').getAttribute('href'),B).href.slice(B.length)); await p.waitForTimeout(200);
    ok(y+' → ödeme aynı tutarı gösterir',await p.locator('.tutar strong').first().textContent(),t);
  }
  for(const y of ['bizde','gelirken']) for(const [k,g,c,t] of [['Pamuk','2027-01-21','2027-01-31','29.025 TL'],...ORNEK]){
    await p.goto('about:blank'); await p.goto(B+'/'+y+'/#'+Buffer.from([k,'',g,c,1].join('|')).toString('base64url'));
    ok(y+' '+k+' '+g,await p.locator('#bz-tutar').textContent(),t);
  }
  const yazi=async(y,s)=>{await p.goto(B+y);return (await p.locator(s).first().textContent()).replace(/\s+/g,' ').trim()};
  for(const [gun,buyuk,gunduz,not] of [
    ['2026-12-31','2.550 – 3.315 TLgecelik','1.900 TL',"1 Ocak'tan itibaren gecelik 3.000 – 3.900 TL, gündüz misafirliği 2.250 TL."],
    ['2027-01-01','3.000 – 3.900 TLgecelik','2.250 TL','']]){
    p=await sayfa(gun);
    ok(gun+' ana sayfa',await yazi('/','.stay-body .price'),buyuk);
    for(const y of ['/konaklama.html','/ucret/']){
      ok(gun+' '+y,await yazi(y,'.price-big'),buyuk);
      ok(gun+' '+y+' gündüz',await yazi(y,'[data-price="day"]'),gunduz);
      for(const d of await p.locator('.bilgi summary').all()) await d.click();   // ücret sayfasında kapalı soruların içinde
      ok(gun+' '+y+' sonraki ücret',[(await p.locator('[data-price="next"]').textContent()).replace(/\s+/g,' ').trim(),await p.locator('[data-price="next"]').isVisible()].join('|'),not+'|'+!!not);
    }
  }
  await b.close(); console.log(hata?hata+' HATA':'Hepsi geçti'); process.exit(hata?1:0);
})();
