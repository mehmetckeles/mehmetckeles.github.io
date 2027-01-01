/* Geceye göre ücret ve yer. Mehmet, 27 Ara 2026 (deneme): bir gecede evdeki köpek sayısı, yeni gelenle birlikte
   6 olunca gecelik ücret %10, 7'de %20, 8'de %30 artar. 2027 boyunca ev en çok 8 köpek ağırlar; 9.'ya yer yok.
   Sayılar "Misafirler" takviminden gelir (_bildirim/talep-bildirimi.gs › geceSayilariJson): yalnız tarih ve sayı; Cedric sayılmaz.
   Kullanan sayfalar: konaklama, ucret, odeme (js/hesap.js), bizde, gelirken, on-rezervasyon (js/form.js). */
window.Geceler=(function(){
  var URL_='https://script.google.com/macros/s/AKfycbwKtB63l09gq7bLoSmVAFuQLSMHf54G9StF38-EkFIHp2IwLJDZESgdLMna8PoAlIDb/exec?geceler=1';
  var EN_COK=8, kayit={};
  function gunler(a,b){var l=[],d=new Date(a+'T12:00');for(var x=a;x<b;){l.push(x);d.setDate(d.getDate()+1);x=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}return l}
  /* sayilar: {"2027-01-10":4} ya da null (bilgi gelmedi: normal ücret, yer var sayılır); n: birlikte gelen köpek */
  /* en büyük artış değişirse js/hesap.js › EN_COK_ARTIS da değişir */
  function artis(sayilar,gece,n){if(sayilar&&sayilar.sabit)return sayilar.sabit[gece]||0; var k=sayilar?(sayilar[gece]||0)+n:0; return k>=8?30:(k===7?20:(k===6?10:0))}
  function yerVar(sayilar,a,b,n){return !sayilar||gunler(a,b).every(function(x){return (sayilar[x]||0)+n<=EN_COK})}
  /* getir(f): bütün geceler (yeni rezervasyon). getir(f,giris,cikis): o rezervasyon yapıldığı andaki sayılar;
     sonradan gelenler ailenin ücretini değiştirmez. Aile formda gördüğü artışla kayıtlıysa o artış aynen gelir ({sabit:…}).
     ad: köpeğin adı (biliniyorsa), aynı gün gelen iki köpeği ayırır. En çok 6 saniye beklenir, geç gelen sayı yine işlenir.
     Bilgi hazırsa hemen, değilse gelince f(sayilar) çağrılır; hazır değilse false döner. */
  function getir(f,giris,cikis,ad){
    var k=giris?giris+'|'+cikis+'|'+(ad||''):'', o=kayit[k];
    if(o&&o.bitti){f(o.v);return true}
    if(o){o.f.push(f);return false}
    o=kayit[k]={f:[f],bitti:false,v:null};
    var bitir=function(v){if(o.bitti&&!v)return;o.bitti=true;o.v=v;o.f.forEach(function(g){g(v)})};
    setTimeout(function(){bitir(null)},6000);
    fetch(URL_+(giris?'&giris='+giris+'&cikis='+cikis+(ad?'&k='+encodeURIComponent(ad):''):'')).then(function(r){return r.json()}).then(function(v){bitir(v&&(v.artis?{sabit:v.artis}:v.geceler)||null)}).catch(function(){bitir(null)});
    return false;
  }
  /* 26 Aralık 2026'da takvimde olan dört rezervasyon 2026 ücretiyle sürer (Mehmet, 26 Ara 2026; günü değişse de: 1 Oca 2027).
     Köpeğin adından (açık yazılmaz, özetiyle) ve bırakılan günün düşebileceği aralıktan tanınır; aralık dışındaki
     konaklama yeni rezervasyondur. gunler: ad bilinmeyince (ödeme sayfası boş açılınca) bakılan bırakılan günler.
     Bütün sayfalar buraya bakar; hepsi bitince silinebilir. */
  var ESKI=[
    {ad:[3910131046],ilk:'2026-12-25',son:'2026-12-25',gunler:['2026-12-25']},
    {ad:[57778474,4078570074],ilk:'2026-12-27',son:'2026-12-27',gunler:['2026-12-27']},
    {ad:[4148361694],ilk:'2026-12-30',son:'2026-12-31',gunler:['2026-12-30','2026-12-31']},
    {ad:[2235724788],ilk:'2027-01-07',son:'2027-02-04',gunler:['2027-01-21']}];
  function ozet(ad){var h=2166136261;unescape(encodeURIComponent((ad||'').trim().toLocaleLowerCase('tr-TR').replace(/ı/g,'i'))).split('').forEach(function(c){h=Math.imul(h^c.charCodeAt(0),16777619)>>>0});return h}
  function eskiMi(ad,giris){var h=ozet(ad);return ESKI.some(function(x){return x.ad.indexOf(h)>=0&&giris>=x.ilk&&giris<=x.son})}
  function eskiGun(giris){return ESKI.some(function(x){return x.gunler.indexOf(giris)>=0})}
  function eskiAralik(giris){return ESKI.some(function(x){return giris>=x.ilk&&giris<=x.son})}
  /* o günlerin en kalabalık gecesinde evdeki misafir köpek sayısı (yeni gelen hariç); esit: her gece aynı mı */
  function ev(sayilar,a,b){var l=gunler(a,b).map(function(x){return sayilar[x]||0}),k=Math.max.apply(null,l);return {k:k,esit:l.every(function(x){return x===k})}}
  /* aynı uzunlukta, yeri olan en yakın günler: varsa bir önceki, bir sonraki (en çok 60 gün ötesi) */
  function yakin(sayilar,a,b,n,bugun){
    var kay=function(x,i){var d=new Date(x+'T12:00');d.setDate(d.getDate()+i);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}, l=[];
    [-1,1].forEach(function(yon){for(var i=1;i<=60;i++){var x=kay(a,yon*i),y=kay(b,yon*i);if(x<bugun)break;if(yerVar(sayilar,x,y,n)){l.push([x,y]);break}}});
    return l;
  }
  return {EN_COK:EN_COK,eskiMi:eskiMi,eskiGun:eskiGun,eskiAralik:eskiAralik,ev:ev,yakin:yakin,artis:artis,yerVar:yerVar,getir:getir,gunler:gunler,YER_YOK:'Bu tarihlerde yeni misafir kabul edemiyoruz. Başka bir tarih seçebilir ya da bize yazabilirsiniz.'};
})();
