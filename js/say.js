/* Ziyaret sayacı. Her sayfa açılışını mck-istatistik.cihatk.workers.dev'e (Cloudflare) bildirir; panel bu sayıları gösterir.
   Çerez yok, ad ya da IP saklanmaz. Mehmet'in kendi cihazları sayılmaz: panel bir kez açılınca
   o tarayıcıya 'mck-ben' işareti konur (alt alanlar için tek bir işaret çerezi; ziyaretçilere çerez konmaz). Alt siteler (okula, tarihten, finansal) aynı dosyayı
   https://mehmetcihatkeles.com/js/say.js adresinden yükler. */
(function(){
  try{ if(localStorage.getItem('mck-ben')||/(^|; )mck-ben=1/.test(document.cookie)) return; }catch(e){}
  if(navigator.webdriver) return;
  var h=location.hostname;
  if(!/(^|\.)mehmetcihatkeles\.com$|\.github\.io$/.test(h)) return;
  var U='https://mck-istatistik.cihatk.workers.dev/api/say';
  var p=location.pathname;
  var s=/^okula\./.test(h)||/^\/okula(\/|$)/.test(p)?'okula'
       :/tarihten/.test(h)||/^\/tarihten(\/|$)/.test(p)?'tarihten'
       :/finansal/.test(h)||/^\/finansal(\/|$)/.test(p)?'finansal':'ana';
  var son='';
  function gonder(){
    /* Alt siteler tek sayfa; yazı adı #/ ile gelir. Ana sitede # sonrası gönderilmez (ödeme ve misafirlik bağlantıları orada bilgi taşır). */
    var yol=location.pathname; try{ yol=decodeURIComponent(yol); }catch(e){}
    if(s!=='ana'&&/^#\//.test(location.hash)){ var hs=location.hash; try{ hs=decodeURIComponent(hs); }catch(e){} yol+=hs; }
    if(yol===son) return; son=yol;
    var r=''; try{ if(document.referrer&&document.referrer.indexOf(location.origin)!==0) r=new URL(document.referrer).hostname; }catch(e){}
    var b=JSON.stringify({s:s,p:yol,r:r});
    try{
      if(navigator.sendBeacon&&navigator.sendBeacon(U,new Blob([b],{type:'text/plain'}))) return;
      fetch(U,{method:'POST',body:b,mode:'no-cors',keepalive:true});
    }catch(e){}
  }
  /* Sayfa açık ve önde durdukça 30 sn'de bir "hâlâ burada" haberi (panelde "Şu an sitede"). Sayıma eklenmez; 30 dk sonra durur. */
  var N=U.replace(/say$/,'nabiz'), bas=Date.now();
  function nabiz(){
    if(document.hidden||Date.now()-bas>18e5||!son) return;
    try{ navigator.sendBeacon?navigator.sendBeacon(N,new Blob([JSON.stringify({s:s,p:son})],{type:'text/plain'})):fetch(N,{method:'POST',body:JSON.stringify({s:s,p:son}),mode:'no-cors',keepalive:true}); }catch(e){}
  }
  gonder();
  addEventListener('hashchange',gonder);
  setInterval(nabiz,30000);
  document.addEventListener('visibilitychange',nabiz);
})();
