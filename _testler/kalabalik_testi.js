// Kalabalık gecelerde gecelik ücret: betikteki sayım ve sitedeki hesap.
// Çalıştırma: depo klasöründe 'python3 -m http.server 8767' açıkken 'node _testler/kalabalik_testi.js' (playwright gerekir).
const {chromium}=require('playwright'), fs=require('fs'), vm=require('vm'), path=require('path'), B='http://localhost:8767';
let hata=0; const ok=(ad,v,bek)=>{v=JSON.stringify(v);bek=JSON.stringify(bek);const g=v===bek; if(!g)hata++; console.log((g?'GEÇTİ ':'HATA  ')+ad+' — '+v+(g?'':' (beklenen '+bek+')'))};

/* 1) betik: sahte takvimle sayım */
const T=s=>new Date(s+'T00:00:00+03:00'), SIMDI=new Date('2026-12-27T12:00:00+03:00');
const ev=(baslik,bas,son,acik='')=>({getTitle:()=>baslik,getDescription:()=>acik,isAllDayEvent:()=>true,getAllDayStartDate:()=>T(bas),getAllDayEndDate:()=>T(son)});
function say(kayitlar){
  class D extends Date{constructor(...a){a.length?super(...a):super(SIMDI)}}
  const k={Date:D,console,CalendarApp:{getCalendarsByName:()=>[{getEvents:()=>kayitlar}]},
    Utilities:{formatDate:d=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul'}).format(d)}};
  vm.createContext(k); vm.runInContext(fs.readFileSync(path.join(__dirname,'../_bildirim/talep-bildirimi.gs'),'utf8'),k);
  return JSON.parse(JSON.stringify(k.geceSayilari()));
}
ok('Alış günü gece sayılmaz, geçmiş gece çıkmaz',say([ev('Lucy · konaklama · A','2026-12-25','2026-12-30')]),{'2026-12-27':1,'2026-12-28':1});
ok('Cedric, iptal, çift kayıt ve gündüz sayılmaz',say([ev('Cedric','2026-12-20','2026-12-31'),ev('İPTAL · Can · konaklama','2026-12-27','2026-12-30'),ev('ÇİFT KAYIT · Zeytin','2026-12-27','2026-12-30'),ev('Kaju · gündüz · N','2026-12-28','2026-12-29')]),{});
ok('Aynı ad bir kez, "ve" ile iki köpek, "2 köpek" notu',say([ev('Dobby','2026-12-28','2026-12-30'),ev('Dobby · konaklama','2026-12-28','2026-12-30'),ev('Pamuk ve Mia · konaklama','2026-12-28','2026-12-30'),ev('Lola · konaklama','2026-12-28','2026-12-30','alış 29 Aralık, 2 köpek.')]),{'2026-12-28':5});

/* 2) site */
(async()=>{
  const b=await chromium.launch();
  const ac=async(geceler,yol,q,secici)=>{
    const c=await b.newContext({viewport:{width:390,height:844},locale:'tr-TR',timezoneId:'Europe/Istanbul'}); await c.clock.setFixedTime(SIMDI);
    await c.route(u=>u.hostname!=='localhost',r=>geceler&&r.request().url().includes('geceler=1')?r.fulfill({json:{geceler}}):r.abort());
    const p=await c.newPage(); p.on('pageerror',e=>{hata++;console.log('HATA  betik: '+e)});
    await p.goto(B+yol+'?'+q); await p.waitForTimeout(250);
    const o={satir:(await p.locator('form.calc').first().locator('.c-res .row').allTextContents()).filter(x=>/gece ×/.test(x)),
      toplam:await p.locator('form.calc').first().locator(secici||'.c-res .row.total span').last().textContent(), not:await p.locator('form.calc').first().locator('.kalabalik').count()};
    await c.close(); return o;
  };
  const q='giris=2027-01-10&cikis=2027-01-13&saat=12:00', g=(a,b,c)=>({'2027-01-10':a,'2027-01-11':b,'2027-01-12':c});
  for(const y of ['/ucret/','/konaklama.html']){
    ok(y+' 5. köpek: normal',await ac(g(4,4,4),y,q),{satir:['3 gece × 3.000 TL9.000 TL'],toplam:'9.000 TL',not:0});
    ok(y+' 5, 6, 7: her gece kendi ücreti',await ac(g(4,5,6),y,q),{satir:['1 gece × 3.000 TL3.000 TL','1 gece × 3.300 TL3.300 TL','1 gece × 3.600 TL3.600 TL'],toplam:'9.900 TL',not:1});
    ok(y+' 8 ve 9: %30',await ac(g(7,7,8),y,q),{satir:['3 gece × 3.900 TL11.700 TL'],toplam:'11.700 TL',not:1});
  }
  ok('2 köpek birlikte: evde 4 + 2 = 6, %10',await ac(g(4,4,4),'/ucret/',q+'&kopek=2'),{satir:['3 gece × 3.300 TL9.900 TL'],toplam:'17.820 TL',not:1});
  ok('Akşam alış eki normal gündüz ücreti',(await ac(g(5,5,5),'/ucret/','giris=2027-01-10&cikis=2027-01-13&saat=18:00')).toplam,'12.150 TL');
  ok('Gündüz misafirliği değişmez',(await ac(g(7,7,7),'/ucret/','giris=2027-01-10&cikis=2027-01-10')).toplam,'2.250 TL');
  ok('Sayı gelmezse normal ücret',await ac(null,'/ucret/',q),{satir:['3 gece × 3.000 TL9.000 TL'],toplam:'9.000 TL',not:0});
  ok('Ödeme sayfası etkilenmez',(await ac(g(7,7,7),'/odeme/',q,'.tutar strong')).toplam,'9.000 TL');
  await b.close(); console.log(hata?hata+' HATA':'Hepsi geçti'); process.exit(hata?1:0);
})();
