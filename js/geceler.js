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
  /* o günlerin en kalabalık gecesinde evdeki misafir köpek sayısı (yeni gelen hariç); esit: her gece aynı mı */
  function ev(sayilar,a,b){var l=gunler(a,b).map(function(x){return sayilar[x]||0}),k=Math.max.apply(null,l);return {k:k,esit:l.every(function(x){return x===k})}}
  /* aynı uzunlukta, yeri olan en yakın günler: varsa bir önceki, bir sonraki (en çok 60 gün ötesi) */
  function yakin(sayilar,a,b,n,bugun){
    var kay=function(x,i){var d=new Date(x+'T12:00');d.setDate(d.getDate()+i);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}, l=[];
    [-1,1].forEach(function(yon){for(var i=1;i<=60;i++){var x=kay(a,yon*i),y=kay(b,yon*i);if(x<bugun)break;if(yerVar(sayilar,x,y,n)){l.push([x,y]);break}}});
    return l;
  }
  return {EN_COK:EN_COK,ev:ev,yakin:yakin,artis:artis,yerVar:yerVar,getir:getir,gunler:gunler,YER_YOK:'Bu tarihlerde yeni misafir kabul edemiyoruz. Başka bir tarih seçebilir ya da bize yazabilirsiniz.'};
})();
