/* Bildirim betiğinin tanışma bölümü: node _testler/bildirim_testi.js (Google'a bağlanmaz, takvim taklittir) */
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const gun=d=>new Date(d.getTime()+3*36e5).toISOString().slice(0,10);
const G=n=>gun(new Date(Date.now()+n*864e5));
let kayitlar=[],randevular=[];
const ev=(ad,a,b,acik)=>({a,b,getTitle:()=>ad,getDescription:()=>acik||'',isAllDayEvent:()=>true,getDateCreated:()=>new Date(),
  getAllDayStartDate:()=>new Date(a+'T00:00:00+03:00'),getAllDayEndDate:()=>new Date(new Date(b+'T00:00:00+03:00').getTime()+864e5)});
const cik=x=>({x,setMimeType(){return this}});
const o={console,Date,RegExp,JSON,Math,String,
  Utilities:{formatDate:(d,z,f)=>f==='yyyy-MM-dd'?gun(d):new Date(d.getTime()+3*36e5).toISOString().slice(11,16)},
  CacheService:{getScriptCache:()=>({get:()=>null,put(){}})},
  ContentService:{MimeType:{},createTextOutput:cik},
  CalendarApp:{getDefaultCalendar:()=>({getEvents:(p,q)=>randevular.filter(k=>k.bitis>p&&k.bas<q)}),getCalendarsByName:()=>[{getEvents:(p,q)=>kayitlar.filter(k=>k.a<gun(q)||k.a===gun(q)),getEventsForDay:d=>kayitlar.filter(k=>k.a<=gun(d)&&gun(d)<=k.b)}]}};
o.SpreadsheetApp={getActive:()=>({getSheetByName:ad=>ad==='Misafir geçmişi'?{getDataRange:()=>({getValues:()=>[['ad'],['Lucy','','','','',"'240310 250601"]]})}:null})};
vm.createContext(o); vm.runInContext(fs.readFileSync(__dirname+'/../_bildirim/talep-bildirimi.gs','utf8'),o);
const sor=g=>JSON.parse(o.doGet({parameter:{tanisma:g}}).x);
const g=G(5);
kayitlar=[ev('Lucy · konaklama · Gizem Sır',G(-2),G(8),'Gizem Sır<br>Telefon: 0532<br>Kimlik: lucy<br>Renk: siyah<br>Boy: büyük<br>Cins: Avustralya çoban köpeği<br>Yaş: 4<br>Cinsiyet: dişi<br>Kısır: evet'),
  ev('Cedric · konaklama',G(-9),G(9)), ev('İPTAL Kaju',G(1),G(9)), ev('Dobby · gizli',G(1),G(9)),
  ev('Akşamcı · konaklama',g,G(9),'Ev Ekranı · geliş saati: 18.30'), ev('Sabahçı · konaklama',G(1),g,'Ev Ekranı · gidiş saati: 09.30'),
  ev('Lucy · gündüz',G(-6),G(-6)),
  ev('Leila · konaklama',G(1),g,'Ev Ekranı · gidiş saati: 17.00')];
assert.deepStrictEqual(sor(g),{gun:g,kopekler:[{ad:'Lucy',gelis:4,ilk:'2024-03',renk:'siyah',boy:'buyuk',cins:'Avustralya çoban köpeği',yas:'4 yaş',cinsiyet:'dişi',kisir:'kısır'},{ad:'Leila'}]});
kayitlar=[ev('Pamuk',g,g,'Cins: golden, Gizem Hanım 0532 111<br>Yaş: 4, ilaç alıyor<br>Cinsiyet: dişi (kızgın)<br>Kısır: evet, 2024')];
assert.deepStrictEqual(Object.keys(sor(g).kopekler[0]).sort(),['ad','kulak','renk']);
// tanışmaya gelen köpek misafir değildir: ne o günün listesinde ne ana sayfada görünür, gelişi de sayılmaz
kayitlar=[ev('Leo · tanışma · Gizem',g,g),ev('Leo · tanışma · Gizem',G(0),G(0)),ev('Leo · tanışma · Gizem',G(1),G(1)),ev('Leila · konaklama',G(-1),g)];
assert.deepStrictEqual(sor(g).kopekler.map(x=>x.ad),['Leila']);
{const m=o.bugunkuMisafirler(); assert.strictEqual(m.misafirler.map(x=>x.ad)+"/"+m.yarin.length,"Leila/0");}
kayitlar=[ev('Leo · tanışma · Gizem',G(-3),G(-3)),ev('Leo · konaklama · Gizem',G(0),g,'Kimlik: leo')];
assert.strictEqual(o.bugunkuMisafirler().misafirler[0].gelis,1); assert.strictEqual(o.profilVerisi('leo').liste.length,1);
kayitlar=[];
for(const x of [G(-1),G(22),'x']) assert.strictEqual(sor(x).kopekler,null);
assert.strictEqual(sor(G(21)).kopekler.length,0); assert.strictEqual(sor(G(0)).kopekler.length,0);
assert(!/_acik|Telefon/.test(JSON.stringify(o.bugunkuMisafirler())));
// yaklaşan tanışmalar: Mehmet'in takvimindeki kesin randevudan yalnız köpek, ailenin ön adı, gün ve saat çıkar
{const rv=(ad,n,s,tum)=>{const bas=new Date(G(n)+'T'+s+':00+03:00');return {bas,bitis:new Date(bas.getTime()+45*6e4),getTitle:()=>ad,getDescription:()=>{throw Error('açıklama okunmaz')},isAllDayEvent:()=>!!tum,getStartTime:()=>bas}};
randevular=[rv('Tanışma görüşmesi · Leo · Gizem Dölek',1,'13:00'),rv('Tanışma görüşmesi · İnci ve Mia · Ali Kaya',3,'10:30'),
  rv('Tanışma görüşmesi · Geç · Ali',4,'10:00'),rv('Tanışma görüşmesi · Eski · Ali',-1,'10:00'),rv('Tanışma görüşmesi · Gizem Dölek',1,'11:00'),
  rv('Tanışma görüşmesi · Gizem Dölek · Leo',1,'11:00'),rv('İPTAL Tanışma görüşmesi · Leo · Gizem',1,'11:00'),rv('Tanışma görüşmesi · Leo · Gizem (gizli)',1,'11:00'),
  rv('Diş hekimi',1,'12:00'),rv('Tanışma görüşmesi · Tüm · Gün',2,'12:00',1)];
const l=JSON.parse(o.doGet({parameter:{misafir:'1'}}).x).tanismalar;
assert.deepStrictEqual(l,[{ad:'Leo',gun:G(1),saat:'13.00',aile:'Gizem Hanım'},{ad:'İnci ve Mia',gun:G(3),saat:'10.30',aile:'Ali Bey'}]); randevular=[];
assert.deepStrictEqual(JSON.parse(JSON.stringify(o.yaklasanTanismalar())),[]);}
const y=new Date().getFullYear();
const t=(tar,tur)=>{const t=o.talepOku(['x',tur||'Tanışma','ayşe yılmaz','05321112233','Pamuk, golden',tar,'Düşünülen konaklama: 10-15 Şubat']);return [o.bildirim(t,'#'),t]};
let [b]=t('4 Ocak '+(y+1)+' Pazartesi, saat 11.00');
assert(b.konu.endsWith('Tanışma, 4 Ocak '+(y+1)+' Pazartesi, saat 11.00'),b.konu); assert(b.duz.includes('Tanışma günü (onayınızı bekliyor): 4 Ocak'));
console.log(b.konu+'\n'+b.metin);
[b]=t('31/12/2026 saat 13:00'); assert(b.duz.includes('Düşünülen konaklama: 31/12/2026')&&b.konu.endsWith('· Tanışma'));
[b]=t('01.02.2027 → 03.02.2027','Ön rezervasyon'); assert(b.duz.includes('Tarihler: 01.02.2027'));
console.log('GEÇTİ');
