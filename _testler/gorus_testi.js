// /odeme/: açık döküm ve ücret görüşü. Kök klasörde 'python3 -m http.server 8767' açıkken: node _testler/gorus_testi.js [görsel klasörü]
// Google'a hiçbir şey gitmez; istekler burada yakalanır.
const {chromium}=require('playwright'),fs=require('fs'),vm=require('vm');
const B='http://localhost:8767'; let hata=0; const ok=(a,k,x)=>{if(!k)hata++;console.log((k?'GEÇTİ ':'HATA  ')+a+(k?'':' — '+JSON.stringify(x)))};
(async()=>{
  const b=await chromium.launch(), g=process.argv[2];
  const ac=async(q,o={})=>{const c=await b.newContext({viewport:{width:o.w||390,height:844},deviceScaleFactor:2,locale:'tr-TR',colorScheme:o.koyu?'dark':'light'});const s={ist:[],ok:true,hata:[]};
    await c.route(u=>u.hostname==='script.google.com',r=>{const u=new URL(r.request().url());if(u.searchParams.has('gorus')){s.ist.push(Object.fromEntries(u.searchParams));return s.ok?r.fulfill({json:{ok:true}}):r.fulfill({body:'<html>'})}return r.fulfill({json:{artis:o.artis||{}}})});
    const p=await c.newPage();p.on('pageerror',e=>s.hata.push(String(e)));await p.goto(B+'/odeme/'+q);await p.waitForTimeout(500);return {p,s}};
  const Q='?giris=2027-02-10&cikis=2027-02-16&saat=18:00&ad=ali+bey';
  let {p,s}=await ac(Q,{artis:{'2027-02-12':10}}); const sur=async(o,pp=p)=>{const k=await pp.locator('#gorus-cubuk').boundingBox();const y=k.y+k.height/2;await pp.mouse.move(k.x+k.width/2,y);await pp.mouse.down();await pp.mouse.move(k.x+36+(k.width-72)*o,y,{steps:5});await pp.mouse.up();await pp.waitForTimeout(2300)}; const yer=()=>p.$eval('#gorus-cubuk',e=>+e.value); const not=()=>p.textContent('#gorus-not');
  ok('Döküm açık gelir',await p.evaluate(()=>document.querySelector('.dokum').open));
  ok('Kalabalık gecenin nedeni yazar',(await p.textContent('.dokum')).includes('ilk 5 köpekten sonra %10 artış'));
  ok('Soru görünür, seçim yok',await p.isVisible('#gorus')&&!await p.locator('#gorus-cubuk.secili').count());
  ok('Soruda hiçbir rakam yok',!/\d/.test(await p.innerText('#gorus')),await p.innerText('#gorus'));
  ok('Yatay taşma yok',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(g) await p.screenshot({path:g+'/telefon.png',fullPage:true});
  ok('Çubukta söz yok, Cedric var, okuyucu karşılığı durur',await p.locator('.cedric svg').count()===1&&await p.getAttribute('#gorus-cubuk','aria-valuetext')==='adil'&&!/adil|düşük|fazla/.test(await p.innerText('#gorus')));
  ok('Yakınlaştırma serbest',!/user-scalable|maximum-scale/.test(await p.getAttribute('meta[name=viewport]','content')));
  const once=await p.textContent('.tutar strong');
  await p.locator('#gorus-cubuk').scrollIntoViewIfNeeded(); await sur(.5);
  ok('Ortada bırakmak da cevaptır, bir kez gider',s.ist.length===1&&['5','6'].includes(s.ist[0].gorus),s.ist); s.ist.length=0; await sur(.55);
  ok('Bırakınca gönderir',s.ist.length===1&&s.ist[0].gorus==='6'&&s.ist[0].ad==='ali bey'&&s.ist[0].giris==='2027-02-10'&&+s.ist[0].tutar>0,s.ist);
  ok('Teşekkür yazar, tutar değişmez',(await not()).startsWith('Cevabınız bize ulaştı')&&await p.textContent('.tutar strong')===once,await not());
  await sur(.667); const son=await yer();
  ok('Değiştirince aynı kimlik',s.ist[1]&&s.ist[1].id===s.ist[0].id&&s.ist[1].gorus==='7');
  s.ok=false; await sur(0);
  ok('Ulaşmazsa söyler, eski seçim döner',(await not()).includes('ulaşmadı')&&await yer()===son,await not());
  s.ok=true; s.ist.length=0; await p.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.startsWith('mck-gorus'))localStorage.removeItem(k)});
  {const y=await ac(Q+'&kopek=2');const q=y.p;await q.locator('#gorus-cubuk').scrollIntoViewIfNeeded();const k=await q.locator('#gorus-cubuk').boundingBox(),yy=k.y+k.height/2,X=o=>k.x+36+(k.width-72)*o;
   await q.mouse.move(X(.5),yy);await q.mouse.down();await q.mouse.move(X(1),yy,{steps:6});await q.waitForTimeout(700);await q.mouse.move(X(.75),yy,{steps:5});await q.waitForTimeout(700);await q.mouse.move(X(.5),yy,{steps:5});await q.mouse.up();await q.waitForTimeout(500);
   ok('Hemen göndermez, çekmeyi bekler',!y.s.ist.length); await q.waitForTimeout(1900);
   ok('İz: fazla, fazlaya yakın, adil; tek gönderim',y.s.ist.length===1&&/^10-8-[56]$/.test(y.s.ist[0].iz),y.s.ist);
   await q.mouse.click(X(0),yy);await q.evaluate(()=>dispatchEvent(new Event('pagehide')));await q.waitForTimeout(200);
   ok('Sayfa kapanırken bekletmez, iz sürer',y.s.ist.length===2&&/-1$/.test(y.s.ist[1].iz)&&y.s.ist[1].id===y.s.ist[0].id,y.s.ist)}
  {const y=await ac(Q);const q=y.p;await q.locator('#gorus-cubuk').scrollIntoViewIfNeeded();const k=await q.locator('#gorus-cubuk').boundingBox();
   await q.mouse.click(k.x+k.width-25,k.y+k.height/2);await q.click('[data-karar="1"]');await q.waitForTimeout(2400);
   ok('Hemen ardından tutar değişse de bırakılan yer gider',y.s.ist.length===1&&y.s.ist[0].gorus==='10'&&await q.$eval('#gorus-cubuk',e=>+e.value)>9.5,y.s.ist)}
  {const y=await ac(Q);const q=y.p;const gor=()=>q.locator('#gorus-cubuk').scrollIntoViewIfNeeded(),kus=()=>q.$eval('.cedric .buzuk',e=>+e.getAttribute('opacity'));await gor();
   await sur(.9,q);ok('Uca gelmeden küsmez',await kus()===0);await sur(1,q);ok('Tam en sağda küser',await kus()===1&&y.s.ist.length===2&&y.s.ist[1].gorus==='10',y.s.ist);
   await q.reload();await q.waitForTimeout(500);await gor();ok('Yeniden açınca küs durur, puf yeniden çıkmaz',await kus()===1&&!await q.locator('.cedric b').count());
   await sur(0,q);ok('En sola çekince barışır, alkışlar',await kus()===0&&await q.$$eval('.cedric .pati',e=>e.every(x=>+x.getAttribute('opacity')===1))&&!await q.locator('.cedric b').count())}
  await sur(.72); const son2=await yer();
  await p.reload(); await p.waitForTimeout(500);
  ok('Yeniden açınca cevap durur',await yer()===son2);
  await p.click('.dokum summary'); await p.click('[data-karar="1"]');
  ok('Ailenin kapattığı döküm kapalı kalır',!await p.evaluate(()=>document.querySelector('.dokum').open));
  ok('Betik hatası yok',!s.hata.length,s.hata);
  ({p,s}=await ac('')); ok('Tarihsiz açılışta soru yok',!await p.isVisible('#gorus'));
  ({p,s}=await ac('?hazirla&giris=2027-02-10&cikis=2027-02-12')); ok('Hazırlama ekranında soru yok',!await p.isVisible('#gorus')&&await p.isVisible('#hazirla'));
  ({p,s}=await ac(Q,{w:320})); ok('320 px: taşma yok',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(g){({p,s}=await ac(Q,{w:1280}));await p.screenshot({path:g+'/bilgisayar.png',fullPage:true});
    ({p,s}=await ac(Q));await p.evaluate(()=>document.querySelector('[data-theme-toggle]').click());await p.locator('#gorus-cubuk').scrollIntoViewIfNeeded();await sur(.6,p);await (await p.$('form.calc')).screenshot({path:g+'/gece.png'})}
  await b.close();
  // betik: sahte tabloyla
  const sat=[],posta=[],kes={};const sh={appendRow:v=>sat.push(v),getLastRow:()=>sat.length,getSheetId:()=>1,setFrozenRows(){},getRange:(r,c,n)=>({setValues(v){sat[r-1]=v[0];return{setFontWeight(){}}},setValue(v){sat[r-1][c-1]=v;return{setFontWeight(){}}},getValue:()=>sat[r-1][c-1],getDisplayValues:()=>sat.slice(r-1,r-1+n).map(x=>[String(x[c-1]).replace(/^'/,'')])})};
  let var_=false;const x=vm.createContext({SpreadsheetApp:{getActive:()=>({getSheetByName:()=>var_?sh:null,insertSheet(){var_=true;return sh},getNumSheets:()=>1,getUrl:()=>'U'})},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},Utilities:{formatDate:()=>'2027-01-02'},console,PropertiesService:{getScriptProperties:()=>({getProperty:k=>kes[k],setProperty:(k,v)=>kes[k]=v})},MailApp:{sendEmail:m=>posta.push(m)},Session:{getEffectiveUser:()=>({getEmail:()=>'x'})},ContentService:{MimeType:{},createTextOutput:t=>({setMimeType:()=>t})}});
  vm.runInContext(fs.readFileSync(__dirname+'/../_bildirim/talep-bildirimi.gs','utf8'),x);
  const c=o=>JSON.parse(x.doGet({parameter:{id:'abcdefgh12',giris:'2027-02-10',cikis:'2027-02-16',kopek:'1',tutar:'18000',ad:'ali bey',...o}})).ok;
  ok('Betik: satır ve e-posta',c({gorus:'6'})&&sat.length===2&&sat[1][1]==='Ali Bey'&&sat[1][6]===6&&posta.length===1,[sat,posta]);
  ok('Betik: yol sözle yazılır',c({gorus:'6',id:'yolyolyol1',iz:'10-8-6-5'})&&sat[2][8]==='fazla → fazlaya yakın → adil'&&sat[0][8]==='Çubuktaki yolu'&&posta[1].body.includes('fazlaya yakın → adil')&&x.gorusYolu('6')==='doğrudan adil'&&x.gorusYolu('=1')==='',sat); sat.length=2; posta.length=1;
  ok('Betik: aynı kimlik satırı günceller',c({gorus:'7'})&&sat.length===2&&sat[1][6]===7&&posta[1].body.includes('önce 6'),posta);
  ok('Betik: aynı puan yeniden posta atmaz',c({gorus:'7'})&&posta.length===2);
  ok('Betik: bozuk puan, tutar, tarih yazılmaz',!c({gorus:'11'})&&!c({gorus:'x'})&&!c({gorus:'5',tutar:'a'})&&!c({gorus:'5',giris:'='})&&sat.length===2);
  c({gorus:'5',id:'zzzzzzzz99',ad:'=HYPERLINK("x")'}); ok('Betik: ad formüle dönüşmez',/^[A-Za-z]/.test(sat[2][1]),sat[2]);
  for(let i=0;i<30;i++)c({gorus:'4',id:'dddddddd'+i}); ok('Betik: e-posta sınırı günde 10',posta.length===9&&sat.length===33,posta.length);
  console.log(hata?hata+' HATA':'HEPSİ GEÇTİ'); process.exit(hata?1:0);
})();
