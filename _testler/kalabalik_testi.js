// Kalabalık gecelerde gecelik ücret: betikteki sayım ve sitedeki hesap.
// Çalıştırma: depo klasöründe 'python3 -m http.server 8767' açıkken 'node _testler/kalabalik_testi.js' (playwright gerekir).
const {chromium}=require('playwright'), fs=require('fs'), vm=require('vm'), path=require('path'), B='http://localhost:8767';
let hata=0; const ok=(ad,v,bek)=>{v=JSON.stringify(v);bek=JSON.stringify(bek);const g=v===bek; if(!g)hata++; console.log((g?'GEÇTİ ':'HATA  ')+ad+' — '+v+(g?'':' (beklenen '+bek+')'))};

/* 1) betik: sahte takvimle sayım */
const T=s=>new Date(s+'T00:00:00+03:00'), SIMDI=new Date('2026-12-27T12:00:00+03:00');
const ev=(baslik,bas,son,acik='',yazildi='2027-01-02')=>({getDateCreated:()=>T(yazildi),getTitle:()=>baslik,getDescription:()=>acik,isAllDayEvent:()=>true,getAllDayStartDate:()=>T(bas),getAllDayEndDate:()=>T(son)});
function say(kayitlar,g,c,ad){
  class D extends Date{constructor(...a){a.length?super(...a):super(SIMDI)}}
  const k={Date:D,console,CalendarApp:{getCalendarsByName:()=>[{getEvents:()=>kayitlar}]},
    Utilities:{formatDate:d=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul'}).format(d)}};
  vm.createContext(k); vm.runInContext(fs.readFileSync(path.join(__dirname,'../_bildirim/talep-bildirimi.gs'),'utf8'),k);
  return JSON.parse(JSON.stringify(g?(r=>r.geceler||r)(k.rezervasyonSayilari(g,c,ad)):k.geceSayilari()));
}
ok('Alış günü gece sayılmaz, geçmiş gece çıkmaz',say([ev('Lucy · konaklama · A','2026-12-25','2026-12-30')]),{'2026-12-27':1,'2026-12-28':1});
ok('Cedric, iptal, çift kayıt ve gündüz sayılmaz',say([ev('Cedric','2026-12-20','2026-12-31'),ev('İPTAL · Can · konaklama','2026-12-27','2026-12-30'),ev('ÇİFT KAYIT · Zeytin','2026-12-27','2026-12-30'),ev('Kaju · gündüz · N','2026-12-28','2026-12-29')]),{});
ok('Aynı ad bir kez, "ve" ile iki köpek, "2 köpek" notu',say([ev('Dobby','2026-12-28','2026-12-30'),ev('Dobby · konaklama','2026-12-28','2026-12-30'),ev('Pamuk ve Mia · konaklama','2026-12-28','2026-12-30'),ev('Lola · konaklama','2026-12-28','2026-12-30','alış 29 Aralık, 2 köpek.')]),{'2026-12-28':5});

const uc=(y)=>[ev('A','2027-01-10','2027-01-13','','2026-12-20'),ev('B','2027-01-09','2027-01-12','','2027-01-03'),ev('Ben','2027-01-10','2027-01-14','',y),ev('Sonra','2027-01-10','2027-01-14','','2027-01-08'),ev('Ben','2027-01-05','2027-01-20','','2026-12-01')];
ok('Rezervasyon: yalnız kendinden önce yazılanlar',say(uc('2027-01-05').slice(0,4),'2027-01-10','2027-01-13'),{'2027-01-10':2,'2027-01-11':1});
ok('Rezervasyon: aynı köpeğin öbür kaydı sayılmaz',say(uc('2027-01-05'),'2027-01-10','2027-01-13'),{'2027-01-10':2,'2027-01-11':1});
ok('Kademeden önce yazılmış kayıt: normal ücret',say([ev('Curry','2027-01-21','2027-02-01','','2026-11-23'),ev('B','2027-01-21','2027-02-01','','2026-11-20')],'2027-01-21','2027-01-31'),{});
ok('Takvimde kaydı yoksa herkes sayılır',say([ev('B','2027-01-09','2027-01-15')],'2027-01-10','2027-01-12'),{'2027-01-10':1,'2027-01-11':1});

const iki=[ev('Eski','2027-01-10','2027-01-14','','2026-12-01'),ev('Yeni','2027-01-10','2027-01-14','Gece artışı: 0,10,20','2027-01-06')];
ok('Aynı gün iki köpek adıyla ayrılır, kayıttaki artış aynen döner',[say(iki,'2027-01-10','2027-01-13','eski'),say(iki,'2027-01-10','2027-01-13','yeni')],[{},{artis:{'2027-01-11':10,'2027-01-12':20}}]);

/* 2) site */
(async()=>{
  const b=await chromium.launch();
  const ac=async(geceler,yol,q,secici)=>{
    const c=await b.newContext({viewport:{width:390,height:844},locale:'tr-TR',timezoneId:'Europe/Istanbul'}); await c.clock.setFixedTime(SIMDI);
    await c.route(u=>u.hostname!=='localhost',r=>geceler&&r.request().url().includes('geceler=1')?r.fulfill({json:{geceler}}):r.abort());
    const p=await c.newPage(); p.on('pageerror',e=>{hata++;console.log('HATA  betik: '+e)});
    await p.goto(B+yol+'?'+q); await p.waitForTimeout(250);
    const o={satir:(await p.locator('form.calc').first().locator('.c-res .row').allTextContents()).filter(x=>/gece ×/.test(x)),
      toplam:await p.locator('form.calc').first().locator(secici||'.c-res .row.total span').last().textContent(), not:await p.locator('form.calc').first().locator('.ev-not').count()};
    await c.close(); return o;
  };
  const q='giris=2027-01-10&cikis=2027-01-13&saat=12:00', g=(a,b,c)=>({'2027-01-10':a,'2027-01-11':b,'2027-01-12':c});
  for(const y of ['/ucret/','/konaklama.html']){
    ok(y+' 5. köpek: normal',await ac(g(4,4,4),y,q),{satir:['3 gece × 3.000 TL9.000 TL'],toplam:'9.000 TL',not:0});
    ok(y+' 5, 6, 7: her gece kendi ücreti',await ac(g(4,5,6),y,q),{satir:['1 gece × 3.000 TL3.000 TL','1 gece × 3.300 TL3.300 TL','1 gece × 3.600 TL3.600 TL'],toplam:'9.900 TL',not:1});
    ok(y+' 8. köpek: %30',await ac(g(7,7,7),y,q),{satir:['3 gece × 3.900 TL11.700 TL'],toplam:'11.700 TL',not:1});
  }
  ok('2 köpek birlikte: evde 4 + 2 = 6, %10',await ac(g(4,4,4),'/ucret/',q+'&kopek=2'),{satir:['3 gece × 3.300 TL9.900 TL'],toplam:'17.820 TL',not:1});
  ok('Akşam alış eki normal gündüz ücreti',(await ac(g(5,5,5),'/ucret/','giris=2027-01-10&cikis=2027-01-13&saat=18:00')).toplam,'12.150 TL');
  ok('Gündüz misafirliği değişmez',(await ac(g(7,7,7),'/ucret/','giris=2027-01-10&cikis=2027-01-10')).toplam,'2.250 TL');
  ok('Sayı gelmezse normal ücret',await ac(null,'/ucret/',q),{satir:['3 gece × 3.000 TL9.000 TL'],toplam:'9.000 TL',not:0});
  ok('Ödeme sayfası aynı kademeyi gösterir',(await ac(g(4,5,6),'/odeme/',q,'.tutar strong')).toplam,'9.900 TL');
  ok('Ödeme, eski ücretli rezervasyon: artış yok',(await ac({'2027-01-21':7},'/odeme/','giris=2027-01-21&cikis=2027-01-22&saat=12:00','.tutar strong')).toplam,'2.550 TL');
  const sayfa=async(geceler,yol)=>{const c=await b.newContext({viewport:{width:390,height:844},locale:'tr-TR',timezoneId:'Europe/Istanbul'}); await c.clock.setFixedTime(SIMDI);
    const p=await c.newPage(); p.istek=[]; await c.route(u=>u.hostname!=='localhost',r=>{p.istek.push(r.request().url());return geceler&&r.request().url().includes('geceler=1')?r.fulfill({json:{geceler}}):r.abort()});
    p.on('pageerror',e=>{hata++;console.log('HATA  betik: '+e)}); await p.goto(B+yol); await p.waitForTimeout(250); if(await p.locator('#r-evet').isVisible()) await p.click('#r-evet'); /* ön rezervasyon: önce "tanıştık mı?" */ return p};
  let p;
  for(const y of ['/ucret/','/konaklama.html']){
    p=await sayfa(g(4,8,4),y+'?'+q); const f=p.locator('form.calc').first();
    ok(y+' dolu gece: tutar ve ön rezervasyon yok',[await f.locator('.yer-yok').count(),await f.locator('.total').count(),await f.locator('a[href*="on-rezervasyon"]').count()],[1,0,0]);
    p=await sayfa(g(7,7,7),y+'?'+q+'&kopek=2'); ok(y+' 7 varken 2 köpeğe yer yok',await p.locator('form.calc').first().locator('.yer-yok').count(),1);
  }
  { const met=async(geceler,ek='')=>{const p=await sayfa(geceler,'/ucret/?'+q+ek);return p.locator('form.calc .ev-hali p').allTextContents()};
    const not='İlk 5 köpekten sonra gecelik ücret artıyor. Bir dahaki sefere daha erken planlarsanız, başlangıç ücretiyle gelebilirsiniz.';
    const dnot='Bir sonraki konaklama için erken rezervasyon yapmanızı öneririz. Dilerseniz bu konuyu birlikte konuşabiliriz.';
    ok('Ev hâli: 0',await met({'2027-02-01':1}),['O günlerde evde başka misafir yok.']);
    ok('Ev hâli: 4, normal ücret',await met(g(4,4,4)),['O günlerde evde 4 köpek olacak.']);
    ok('Ev hâli: 7, son yer',await met(g(7,7,7)),['O günlerde evde 7 köpek olacak.',not]);
    ok('Ev hâli: geceler farklı',await met(g(4,6,4)),['O günlerde evde en çok 6 köpek olacak.',not]);
    ok('Ev hâli: 2 köpekle',await met(g(4,4,4),'&kopek=2'),['O günlerde evde 4 köpek olacak. Sizinkilerle 6 olacağız.',not]);
    ok('Ev hâli: dolu',await met(g(8,8,8)),['O günlerde evde 8 köpek olacak. Her birine vakit ayırabilmek için misafir sayımızı sınırlı tutuyoruz.',dnot]);
    ok('Ev hâli: 7 varken 2 köpek',await met(g(7,7,7),'&kopek=2'),['O günlerde evde 7 köpek olacak. Sizinkilerin hepsine yer kalmıyor.',dnot]);
    ok('Ev hâli: 9 köpek',await met({'2027-02-01':1},'&kopek=9'),['Aynı anda en çok 8 köpek ağırlıyoruz.',dnot]);
    p=await sayfa({'2027-05-10':6},'/ucret/?giris=2027-05-10&cikis=2027-05-11&saat=12:00'); ok('Ev hâli: aylar öncesinden bakan aileye erken planlama denmez',await p.locator('form.calc .ev-hali p').allTextContents(),['O günlerde evde 6 köpek olacak.','İlk 5 köpekten sonra gecelik ücret artıyor.']);
    ok('Ev hâli: sayı gelmezse söylenmez',await met(null),[]);
    p=await sayfa(g(8,8,8),'/ucret/?'+q); ok('Dolu: en yakın uygun günler',await p.locator('.yakin button').allTextContents(),['7–10 Ocak','13–16 Ocak']);
    await p.locator('.yakin button').last().click(); ok('Dolu: güne dokununca hesaplanır',await p.locator('.c-res .total span').last().textContent(),'9.000 TL'); }
  for(const y of ['bizde','gelirken']){
    p=await sayfa(g(5,5,5),'/'+y+'/#'+Buffer.from('Pamuk||2027-01-10|2027-01-13|1').toString('base64url'));
    ok(y+': kademeli tutar, akşam alış',await p.locator('#bz-tutar').textContent(),'12.150 TL');
    ok(y+': istek günleri ve köpeği taşır',p.istek.some(x=>/geceler=1&giris=2027-01-10&cikis=2027-01-13&k=Pamuk$/.test(x)),true);
    await p.goto(new URL(await p.locator('#bz-ucret').getAttribute('href'),B).href); await p.waitForTimeout(250); ok(y+' → ödeme aynı tutar',await p.locator('.tutar strong').first().textContent(),'12.150 TL');
  }
  const doldur=async p=>{await p.fill('[name=ad]','Deneme');await p.fill('[name=telefon]','05551112233');await p.fill('[name=kopek]','Pamuk');await p.locator('[name=degisti][value=hayir]').check({force:true});await p.locator('#f-rez button[type=submit]').click();await p.waitForTimeout(250)};
  p=await sayfa(g(8,8,8),'/on-rezervasyon/?deneme&giris=2027-01-10&cikis=2027-01-13'); ok('Form: dolu gecede uyarı',await p.locator('#r-yer').isVisible(),true); await doldur(p); ok('Form: dolu gecede gönderilmez',await p.locator('#tesekkur').isVisible(),false);
  await p.fill('[name=giris]','2027-02-10'); await p.fill('[name=cikis]','2027-02-12'); ok('Form: başka tarihte uyarı kalkar',await p.locator('#r-yer').isVisible(),false);
  await p.locator('#f-rez button[type=submit]').click(); await p.waitForTimeout(250); ok('Form: başka tarihte gönderilir',await p.locator('#tesekkur').isVisible(),true);
  const yolla=async(geceler,ek,kopek)=>{const p=await sayfa(geceler,'/on-rezervasyon/?giris=2027-01-10&cikis=2027-01-13'+ek); let g=null; await p.route('**/formResponse',r=>{g=new URLSearchParams(r.request().postData()).get('entry.71232531');return r.fulfill({status:200,body:''})}); await p.fill('[name=ad]','D');await p.fill('[name=telefon]','05551112233');await p.fill('[name=kopek]',kopek);await p.locator('[name=degisti][value=hayir]').check({force:true});await p.locator('#f-rez button[type=submit]').click();await p.waitForTimeout(250);return g&&g.split('\n').filter(x=>/artışı|^\d köpek/.test(x))};
  ok('Form: görülen artış kaydedilir',await yolla(g(4,5,6),'','Pamuk, siyah ve beyaz'),['Gece artışı: 0,10,20']);
  ok('Form: hesaplayıcıdaki 2 köpek taşınır',await yolla(g(4,4,4),'&kopek=2','Pamuk, Boncuk'),['2 köpek','Gece artışı: 10,10,10']);
  ok('Form: 7 varken 2 köpek gönderilmez',await yolla(g(7,7,7),'&kopek=2','Pamuk, Boncuk'),null);
  ok('Form: 7 varken "siyah ve beyaz" tek köpek',await yolla(g(7,7,7),'','Pamuk, siyah ve beyaz'),['Gece artışı: 30,30,30']);
  {const c=await b.newContext({locale:'tr-TR'}); await c.route(u=>u.hostname!=='localhost',r=>r.request().url().includes('geceler=1')?r.fulfill({json:{artis:{'2027-01-11':10}}}):r.abort()); const p=await c.newPage(); await p.goto(B+'/odeme/?'+q); await p.waitForTimeout(250); ok('Ödeme: kayıttaki artış',await p.locator('.tutar strong').first().textContent(),'9.300 TL')}
  await b.close(); console.log(hata?hata+' HATA':'Hepsi geçti'); process.exit(hata?1:0);
})();
