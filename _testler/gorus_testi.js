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
  let {p,s}=await ac(Q,{artis:{'2027-02-12':10}}); const not=()=>p.textContent('#gorus-not');
  ok('Döküm açık gelir',await p.evaluate(()=>document.querySelector('.dokum').open));
  ok('Kalabalık gecenin nedeni yazar',(await p.textContent('.dokum')).includes('ilk 5 köpekten sonra %10 artış'));
  ok('Soru görünür, seçim yok',await p.isVisible('#gorus')&&await p.locator('#gorus [aria-pressed=true]').count()===0);
  ok('Yatay taşma yok',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(g) await p.screenshot({path:g+'/telefon.png',fullPage:true});
  const once=await p.textContent('.tutar strong');
  await p.click('#gorus-olcek button:nth-child(6)'); await p.waitForTimeout(200);
  ok('Tek dokunuş gönderir',s.ist.length===1&&s.ist[0].gorus==='6'&&s.ist[0].ad==='ali bey'&&s.ist[0].giris==='2027-02-10'&&+s.ist[0].tutar>0,s.ist);
  ok('Teşekkür yazar, tutar değişmez',(await not()).startsWith('Cevabınız bize ulaştı')&&await p.textContent('.tutar strong')===once,await not());
  await p.click('#gorus-olcek button:nth-child(7)'); await p.waitForTimeout(200);
  ok('Değiştirince aynı kimlik',s.ist[1]&&s.ist[1].id===s.ist[0].id&&s.ist[1].gorus==='7');
  s.ok=false; await p.click('#gorus-olcek button:nth-child(2)'); await p.waitForTimeout(200);
  ok('Ulaşmazsa söyler, eski seçim döner',(await not()).includes('ulaşmadı')&&await p.textContent('#gorus [aria-pressed=true]')==='7',await not());
  await p.reload(); await p.waitForTimeout(500);
  ok('Yeniden açınca cevap durur',await p.textContent('#gorus [aria-pressed=true]')==='7');
  await p.click('.dokum summary'); await p.click('[data-karar="1"]');
  ok('Ailenin kapattığı döküm kapalı kalır',!await p.evaluate(()=>document.querySelector('.dokum').open));
  ok('Betik hatası yok',!s.hata.length,s.hata);
  ({p,s}=await ac('')); ok('Tarihsiz açılışta soru yok',!await p.isVisible('#gorus'));
  ({p,s}=await ac('?hazirla&giris=2027-02-10&cikis=2027-02-12')); ok('Hazırlama ekranında soru yok',!await p.isVisible('#gorus')&&await p.isVisible('#hazirla'));
  ({p,s}=await ac(Q,{w:320})); ok('320 px: taşma yok',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(g){({p,s}=await ac(Q,{w:1280}));await p.screenshot({path:g+'/bilgisayar.png',fullPage:true});
    ({p,s}=await ac(Q));await p.evaluate(()=>document.querySelector('[data-theme-toggle]').click());await p.click('#gorus-olcek button:nth-child(6)');await p.waitForTimeout(300);await (await p.$('form.calc')).screenshot({path:g+'/gece.png'})}
  await b.close();
  // betik: sahte tabloyla
  const sat=[],posta=[],kes={};const sh={appendRow:v=>sat.push(v),getLastRow:()=>sat.length,getSheetId:()=>1,setFrozenRows(){},getRange:(r,c,n)=>({setValues(v){sat[r-1]=v[0];return{setFontWeight(){}}},getValue:()=>sat[r-1][c-1],getDisplayValues:()=>sat.slice(r-1,r-1+n).map(x=>[String(x[c-1]).replace(/^'/,'')])})};
  let var_=false;const x=vm.createContext({SpreadsheetApp:{getActive:()=>({getSheetByName:()=>var_?sh:null,insertSheet(){var_=true;return sh},getNumSheets:()=>1,getUrl:()=>'U'})},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},Utilities:{formatDate:()=>'2027-01-02'},console,PropertiesService:{getScriptProperties:()=>({getProperty:k=>kes[k],setProperty:(k,v)=>kes[k]=v})},MailApp:{sendEmail:m=>posta.push(m)},Session:{getEffectiveUser:()=>({getEmail:()=>'x'})},ContentService:{MimeType:{},createTextOutput:t=>({setMimeType:()=>t})}});
  vm.runInContext(fs.readFileSync(__dirname+'/../_bildirim/talep-bildirimi.gs','utf8'),x);
  const c=o=>JSON.parse(x.doGet({parameter:{id:'abcdefgh12',giris:'2027-02-10',cikis:'2027-02-16',kopek:'1',tutar:'18000',ad:'ali bey',...o}})).ok;
  ok('Betik: satır ve e-posta',c({gorus:'6'})&&sat.length===2&&sat[1][1]==='Ali Bey'&&sat[1][6]===6&&posta.length===1,[sat,posta]);
  ok('Betik: aynı kimlik satırı günceller',c({gorus:'7'})&&sat.length===2&&sat[1][6]===7&&posta[1].body.includes('önce 6'),posta);
  ok('Betik: aynı puan yeniden posta atmaz',c({gorus:'7'})&&posta.length===2);
  ok('Betik: bozuk puan, tutar, tarih yazılmaz',!c({gorus:'11'})&&!c({gorus:'x'})&&!c({gorus:'5',tutar:'a'})&&!c({gorus:'5',giris:'='})&&sat.length===2);
  c({gorus:'5',id:'zzzzzzzz99',ad:'=HYPERLINK("x")'}); ok('Betik: ad formüle dönüşmez',/^[A-Za-z]/.test(sat[2][1]),sat[2]);
  for(let i=0;i<30;i++)c({gorus:'4',id:'dddddddd'+i}); ok('Betik: e-posta sınırı günde 10',posta.length===10&&sat.length===33,posta.length);
  console.log(hata?hata+' HATA':'HEPSİ GEÇTİ'); process.exit(hata?1:0);
})();
