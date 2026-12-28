/* Karşılama ve planlama yolu: siteye giren bu telefonda tanıdığımız bir aile mi?
   Bilgi yalnız ailenin kendi cihazındaki 'mck-aile' kaydından okunur (js/form.js yazar); burada hiçbir şey yazılmaz ya da gönderilmez.
   Tanınan aile: adıyla karşılanır, tanışma ona sunulmaz. Tanınmayan: sayfa olduğu gibi kalır, ön rezervasyondan önce tanışıp tanışmadığımız sorulur. */
(function(){
  var o=null; try{o=JSON.parse(localStorage.getItem('mck-aile')||'null')}catch(e){}
  var aile=!!(o&&o.ad&&o.telefon&&o.kopek), ad=aile?kopekAdi(o.kopek):'';

  /* "Pamuk, golden" → "Pamuk"; "Pamuk ve Boncuk" olduğu gibi kalır (js/form.js'teki kuralla aynı) */
  function kopekAdi(v){
    v=String(v).trim(); var ve=v.match(/^([^\s,(\/]+) ve ([^\s,(\/]+)/i);
    var a=ve?[ve[1],ve[2]]:[v.split(/[,(\/;]| - | – /)[0].trim().split(/\s+/)[0]];
    return a.map(function(x){return x.charAt(0).toLocaleUpperCase('tr-TR')+x.slice(1)}).join(' ve ');
  }
  /* Pamuk'un, Lucy'nin, Leyla'nın */
  function tamlayan(ad){
    var h=ad.toLocaleLowerCase('tr-TR'), u=h.match(/[aıoueiöüâî]/g)||['i'], s=/y$/.test(h)&&!/[aıoueiöüâî]y$/.test(h)?'i':u[u.length-1];
    var sesli=/[aeıioöuüâî]$/.test(h)||/[^aeıioöuüâî]y$/.test(h);
    return ad+"'"+(sesli?'n':'')+(/[aıâ]/.test(s)?'ı':/[ou]/.test(s)?'u':/[öü]/.test(s)?'ü':'i')+'n';
  }
  function yaz(secici,metin){[].forEach.call(document.querySelectorAll(secici),function(e){e.textContent=metin; e.hidden=false})}

  if(aile&&ad){
    document.documentElement.classList.add('tanidik-aile');
    yaz('[data-aile-ad]',tamlayan(ad)+' ailesi');
    yaz('[data-aile-kim]','Sizi yeniden görmek ne güzel.');
    yaz('[data-aile-planla]',ad+' için planla');
    yaz('[data-aile-kime]',ad+' için');
    [].forEach.call(document.querySelectorAll('[data-yeni]'),function(e){e.hidden=true});
    [].forEach.call(document.querySelectorAll('[data-tanisma-yerine]'),function(a){a.href='/planla/'; a.firstChild.textContent=ad+' için planla '});
  }

  /* ön rezervasyon: önce tek soru, "Evet" deyince form açılır */
  var soru=document.getElementById('r-tanistik'), form=document.getElementById('f-rez'); if(!soru||!form) return;
  var u=new URLSearchParams(location.search), gunduz=u.get('tur')==='gunduz'||(u.get('giris')&&u.get('giris')===u.get('cikis'));
  if(gunduz) document.getElementById('r-tur').textContent='Gündüz misafirliği';
  var evet=false; try{evet=sessionStorage.getItem('mck-tanistik')==='1'}catch(e){}
  if(aile||evet){soru.hidden=true; return}
  form.hidden=true;
  document.getElementById('r-evet').addEventListener('click',function(){
    try{sessionStorage.setItem('mck-tanistik','1')}catch(e){}
    soru.hidden=true; form.hidden=false; scrollTo(0,0);
    var ilk=document.getElementById('r-ad'); if(ilk) ilk.focus({preventScroll:true});
  });
})();
