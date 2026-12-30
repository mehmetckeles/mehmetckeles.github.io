/* Bugünkü misafirler: "Misafirler" takviminden (Apps Script, herkese açık dağıtım) yalnızca köpek adı ve kalan gün gelir.
   Bugün gelecek (henüz gelmemiş) ve yarın gelecek köpekler evdekilerin altında ayrı başlıkla durur.
   Ana sayfada kırmızı kart, konaklama sayfasında liste. Köpek yüzleri kodla çizilir; renk köpeğin adından seçilir. Evde kimse yoksa ve bugün, yarın gelen de yoksa ikisi de görünmez. */
(function(){
  var U='https://script.google.com/macros/s/AKfycbwKtB63l09gq7bLoSmVAFuQLSMHf54G9StF38-EkFIHp2IwLJDZESgdLMna8PoAlIDb/exec?misafir=1';
  var rozet=document.querySelector('[data-misafir-rozet]'), liste=document.querySelector('[data-misafir-liste]');
  /* Mehmet'in söylediği görünüşler (ad küçük harfle). renk: aşağıdaki RENKLER'den biri; boy: kucuk | orta | buyuk.
     tip: 'schnauzer' → kendi çizimi (koyu gri baş, katlanan kulak, açık renk kaş ve sakal); renk ve kulak satırlarından önce gelir.
          'avustralya' → Avustralya çoban köpeği, üç renk (siyah baş, öne katlanan kulak, beyaz yüz çizgisi ve göğüs, bakır kaş ve yanak).
          'cedric' → evin köpeği (beyaz, dik kulak, tüylü yanak ve göğüs).
     Burada olmayan köpek rastgele (adından) bir renk ve orta boy alır. */
  var KOPEK={
    'kaju':{renk:'kahverengi',boy:'orta'},
    'dobi':{renk:'beyaz-siyah',boy:'orta'}, 'dobby':{renk:'beyaz-siyah',boy:'orta'},
    'cedric':{renk:'beyaz',boy:'orta',tip:'cedric'}, 'karamel':{renk:'kahverengi',boy:'orta',kulak:'dusuk'},
    'leila':{renk:'gri',boy:'kucuk',tip:'schnauzer'},
    'lucy':{renk:'siyah',boy:'buyuk',tip:'avustralya'}
  };
  /* Evin kendi köpeği (25 Aralık 2026): misafir değil, ev sahibi.
     misafir sayısına katılmaz, takvimde kaydı olsa da misafirler arasında görünmez; kartın sonunda kendi başlığıyla durur. */
  var EV_KOPEGI={ad:'Cedric'};
  function evinKopegi(x){ return x.ad.toLocaleLowerCase('tr-TR')===EV_KOPEGI.ad.toLocaleLowerCase('tr-TR'); }
  var RENKLER={ 'kahverengi':['#8A5A2E','#5C3818'], 'beyaz':['#FBF8F2','#E2D9CB'], 'beyaz-siyah':['#FBF8F2','#1E1A18',1],
    'siyah':['#2B2522','#151110'], 'gri':['#9A8F86','#5E554F'], 'sari':['#E0B25A','#A97A26'], 'krem':['#F1E3C8','#C9A877'], 'kizil':['#B9643A','#7A3A1C'] };
  var RENK=[['#C8873E','#8A5520'],['#F1E3C8','#C9A877'],['#2B2522','#151110'],['#9A8F86','#5E554F'],['#E0B25A','#A97A26'],['#B9643A','#7A3A1C'],['#FFFFFF','#D9D2C7']];
  function sira(ad){var h=0;for(var i=0;i<ad.length;i++)h=(h*31+ad.charCodeAt(i))>>>0;return h}
  /* aynı gün iki köpek aynı yüzü almasın: renk + kulak birleşimi doluysa sıradakine geç */
  var dolu={}, secim={};
  function sec(ad){ if(secim[ad]) return secim[ad]; var h=sira(ad), k=Math.floor(h/7)%3;
    for(var i=0;i<RENK.length;i++){ var r=(h+i)%RENK.length; if(!dolu[r]){ dolu[r]=1; return secim[ad]=[r,k]; } }
    return secim[ad]=[h%RENK.length,k]; }
  /* schnauzer: koyu gri baş, öne katlanan gri kulaklar, krem kaşlar ve geniş, ucu tüylü sakal */
  function schnauzer(boy){
    return '<svg class="yuz'+boy+'" viewBox="0 0 64 64" aria-hidden="true">'
      +'<circle cx="32" cy="32" r="20" fill="#4B4644"/>'
      +'<path d="M25 12 Q14 7 9 15 Q4 24 9 34 Q12 37 15 32 Q17 22 25 12Z" fill="#8F8882"/><path d="M39 12 Q50 7 55 15 Q60 24 55 34 Q52 37 49 32 Q47 22 39 12Z" fill="#8F8882"/>'
      +'<path d="M28.5 33 Q32 24 35.5 33 L36 40 L28 40Z" fill="#8F8882"/>'
      +'<path d="M15 39 Q22 34 32 37 Q42 34 49 39 Q52 48 46 54 L43 53 L41 58 L37 56 L32 61 L27 56 L23 58 L21 53 L18 54 Q12 48 15 39Z" fill="#F3E8D2"/>'
      +'<circle cx="24.5" cy="31" r="3" fill="#1A1512"/><circle cx="39.5" cy="31" r="3" fill="#1A1512"/>'
      +'<circle cx="25.4" cy="30" r="1" fill="#fff"/><circle cx="40.4" cy="30" r="1" fill="#fff"/>'
      +'<path d="M18 28 Q22 21 29.5 26 Q23 25.5 18 28Z" fill="#F3E8D2"/><path d="M46 28 Q42 21 34.5 26 Q41 25.5 46 28Z" fill="#F3E8D2"/>'
      +'<ellipse cx="32" cy="40" rx="4.2" ry="3.1" fill="#1A1512"/>'
      +'<path d="M32 43 Q32 46.5 28 47.5 M32 43 Q32 46.5 36 47.5" stroke="#1A1512" stroke-width="1.2" fill="none" stroke-linecap="round"/>'
      +'</svg>';
  }
  /* Avustralya çoban köpeği, üç renk: siyah baş, öne katlanan tüylü kulaklar, alından buruna inen beyaz çizgi, bakır kaş ve yanaklar, beyaz göğüs tüyü */
  function avustralya(boy){
    return '<svg class="yuz'+boy+'" viewBox="0 0 64 64" aria-hidden="true">'
      +'<path d="M14 42 Q10 50 13 57 L18 55 L21 61 L27 58 L32 63 L37 58 L43 61 L46 55 L51 57 Q54 50 50 42Z" fill="#FBF8F2"/>'
      +'<circle cx="32" cy="32" r="20" fill="#2B2522"/>'
      +'<path d="M13.5 34 Q20 34 23 41 Q25 47 24 50.3 Q15 46 13.5 34Z" fill="#B9693A"/><path d="M50.5 34 Q44 34 41 41 Q39 47 40 50.3 Q49 46 50.5 34Z" fill="#B9693A"/>'
      +'<path d="M32 12 Q34.5 14 34.3 22 Q34.5 30 38 34.5 Q43 39 42 45 Q39 52 32 52 Q25 52 22 45 Q21 39 26 34.5 Q29.5 30 29.7 22 Q29.5 14 32 12Z" fill="#FBF8F2"/>'
      +'<path d="M26 13 Q18 4 10 9 Q5 14 6 27 L10 25 L12 30 Q15 21 26 13Z" fill="#14100F"/><path d="M38 13 Q46 4 54 9 Q59 14 58 27 L54 25 L52 30 Q49 21 38 13Z" fill="#14100F"/>'
      +'<ellipse cx="23.5" cy="24.8" rx="3.2" ry="2" fill="#B9693A" transform="rotate(-14 23.5 24.8)"/><ellipse cx="40.5" cy="24.8" rx="3.2" ry="2" fill="#B9693A" transform="rotate(14 40.5 24.8)"/>'
      +'<circle cx="24" cy="31" r="3.1" fill="#7A4522"/><circle cx="40" cy="31" r="3.1" fill="#7A4522"/>'
      +'<circle cx="24" cy="31" r="1.9" fill="#0E0B0A"/><circle cx="40" cy="31" r="1.9" fill="#0E0B0A"/>'
      +'<circle cx="24.9" cy="30" r=".9" fill="#fff"/><circle cx="40.9" cy="30" r=".9" fill="#fff"/>'
      +'<ellipse cx="32" cy="39.5" rx="3.8" ry="2.8" fill="#1A1512"/>'
      +'<path d="M32 42 Q32 45 28.5 46 M32 42 Q32 45 35.5 46" stroke="#1A1512" stroke-width="1.2" fill="none" stroke-linecap="round"/>'
      +'<path d="M30 46.3 Q32 52 34 46.3Z" fill="#E86A7A"/>'
      +'</svg>';
  }
  /* Cedric: beyaz baş, dik kulaklar, tüylü yanaklar ve göğüs */
  function cedric(boy){
    return '<svg class="yuz'+boy+'" viewBox="0 0 64 64" aria-hidden="true">'
      +'<path d="M14 43 Q10 51 13 58 L18 56 L21 62 L27 59 L32 64 L37 59 L43 62 L46 56 L51 58 Q54 51 50 43Z" fill="#EFE7DA"/>'
      +'<path d="M13 27 Q10 10 14 3 Q23 7 29 16Z" fill="#FBF8F2"/><path d="M51 27 Q54 10 50 3 Q41 7 35 16Z" fill="#FBF8F2"/>'
      +'<path d="M15.5 21 Q14 12 15.8 7.5 Q21 11 24.5 16Z" fill="#E9B9AE"/><path d="M48.5 21 Q50 12 48.2 7.5 Q43 11 39.5 16Z" fill="#E9B9AE"/>'
      +'<path d="M32 12 Q45 12 50 23 Q53 29 52 35 L56 39 L51.5 41 L53 46 L47.5 46.5 Q42 53 32 53 Q22 53 16.5 46.5 L11 46 L12.5 41 L8 39 L12 35 Q11 29 14 23 Q19 12 32 12Z" fill="#FFFDF9"/>'
      +'<path d="M28 13 Q30 19 29 23 M32 12.5 Q32.5 18 32 21 M36 13 Q35 18 35.5 22" stroke="#E2D9CB" stroke-width="1.1" fill="none" stroke-linecap="round"/>'
      +'<path d="M32 33 Q40 33 42 41 Q42 49 32 49.5 Q22 49 22 41 Q24 33 32 33Z" fill="#F1E8DA"/>'
      +'<circle cx="24" cy="30.5" r="3.1" fill="#3A2418"/><circle cx="40" cy="30.5" r="3.1" fill="#3A2418"/><circle cx="24" cy="30.5" r="2" fill="#0E0B0A"/><circle cx="40" cy="30.5" r="2" fill="#0E0B0A"/>'
      +'<circle cx="25" cy="29.4" r="1" fill="#fff"/><circle cx="41" cy="29.4" r="1" fill="#fff"/>'
      +'<ellipse cx="32" cy="37.8" rx="3.9" ry="2.9" fill="#1A1512"/><path d="M32 40.5 Q32 44 28 45 M32 40.5 Q32 44 36 45" stroke="#1A1512" stroke-width="1.2" fill="none" stroke-linecap="round"/><path d="M29.8 45 Q32 51.5 34.2 45Z" fill="#E86A7A"/>'
      +'</svg>';
  }
  function yuz(ad,x){   /* x: takvimden gelen renk/boy (varsa tablodan önce gelir) */
    var tablo=KOPEK[ad.toLocaleLowerCase('tr-TR')]||{}, bilgi={renk:(x&&x.renk)||tablo.renk, boy:(x&&x.boy)||tablo.boy, kulak:(x&&x.kulak)||tablo.kulak}, s=sec(ad),
      kulak=bilgi.kulak==='dusuk'?3:bilgi.kulak==='dik'?1:s[1];
    var r=(bilgi.renk&&RENKLER[bilgi.renk])||RENK[s[0]], leke=!!r[2], koyu=(r[0]==='#2B2522');
    var boy=bilgi.boy==='kucuk'?' kucuk':bilgi.boy==='buyuk'?' buyuk':'';
    if(tablo.tip==='schnauzer') return schnauzer(boy);
    if(tablo.tip==='avustralya') return avustralya(boy);
    if(tablo.tip==='cedric') return cedric(boy);
    var g=koyu?'#F6F1E7':'#1A1512';
    var k = kulak===0 ? '<ellipse cx="13" cy="25" rx="7" ry="13" transform="rotate(18 13 25)" fill="'+r[1]+'"/><ellipse cx="51" cy="25" rx="7" ry="13" transform="rotate(-18 51 25)" fill="'+r[1]+'"/>'
          : kulak===1 ? '<path d="M12 22 L16 4 L28 16Z" fill="'+r[1]+'"/><path d="M52 22 L48 4 L36 16Z" fill="'+r[1]+'"/>'
          : kulak===2 ? '<path d="M10 18 Q12 6 24 12 Q18 22 14 30Z" fill="'+r[1]+'"/><path d="M54 18 Q52 6 40 12 Q46 22 50 30Z" fill="'+r[1]+'"/>'
          : '';
    /* düşük kulak (cocker, beagle…): başın iki yanından aşağı sarkar, ucu dalgalı tüy */
    var sarkik = kulak===3 ? '<path d="M21 17 Q10 17 8 30 Q6 44 8 52 Q10 56 13 53 Q15 57 18 53 Q21 55 22 49 Q24 36 21 17Z" fill="'+r[1]+'"/>'
          +'<path d="M43 17 Q54 17 56 30 Q58 44 56 52 Q54 56 51 53 Q49 57 46 53 Q43 55 42 49 Q40 36 43 17Z" fill="'+r[1]+'"/>' : '';
    var lekeSvg = leke ? '<ellipse cx="38.5" cy="30" rx="7.5" ry="6.5" fill="'+r[1]+'" transform="rotate(-15 38.5 30)"/><path d="M18 22 Q24 15 30 19 Q25 23 22 29Z" fill="'+r[1]+'"/>' : '';
    return '<svg class="yuz'+boy+'" viewBox="0 0 64 64" aria-hidden="true">'+k
      +'<circle cx="32" cy="34" r="20" fill="'+r[0]+'"/>'+lekeSvg+sarkik
      +'<ellipse cx="32" cy="43" rx="10" ry="8" fill="'+(koyu?'#4A403A':(r[0]==='#FBF8F2'?'#EFE6D8':'#FFF8EC'))+'" opacity=".9"/>'
      +'<circle cx="25" cy="32" r="2.6" fill="'+g+'"/>'+(leke?'<circle cx="39" cy="32" r="3.4" fill="#FBF8F2"/>':'')+'<circle cx="39" cy="32" r="2.6" fill="'+g+'"/>'
      +'<circle cx="25.8" cy="31.2" r=".8" fill="#fff"/><circle cx="39.8" cy="31.2" r=".8" fill="#fff"/>'
      +'<ellipse cx="32" cy="39.5" rx="3.6" ry="2.6" fill="#1A1512"/>'
      +'<path d="M32 42 Q32 45 29 46 M32 42 Q32 45 35 46" stroke="#1A1512" stroke-width="1.2" fill="none" stroke-linecap="round"/>'
      +'<path d="M30 46.5 Q32 52 34 46.5Z" fill="#E86A7A"/>'
      +'</svg>';
  }
  function ne(x){
    return x===EV_KOPEGI ? 'bu evde yaşıyor'
      : x.yolda ? (x.tur==='gunduz' ? 'gündüz misafirliğine geliyor' : 'konaklamaya geliyor')
      : x.tur==='gunduz' ? 'bugün gündüz misafirimiz'
      : x.kalan<=0 ? 'bu akşam evine dönüyor'
      : (x.yeni ? 'bugün geldi · ' : '')+x.kalan+' gün daha bizimle';
  }
  /* ana sayfadaki kartta adın altındaki kısa bilgi */
  function kisa(x,baslik){
    return x.yolda ? baslik.toLocaleLowerCase('tr-TR') : x.tur==='gunduz' ? 'gündüz misafiri'
      : x.kalan<=0 ? 'bu akşam dönüyor' : x.kalan+' gün daha';
  }
  /* adına ikinci dokunuş köpeğin profilini açar (/kopek/); bunun için bir davet yazısı yok */
  var PROFIL='/kopek/#';
  function gelis(x){
    if(!x.gelis) return '';
    if(x.gelis===1) return 'İlk gelişi';
    var i=x.ilk?x.ilk.split('-'):null;
    return x.gelis+'. gelişi'+(i?' · ilk kez '+AY[+i[1]-1]+' '+i[0]:'');
  }
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  var AY=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'], GUN=['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
  function tarih(t){ var d=t?new Date(t+'T12:00'):new Date(); return d.getDate()+' '+AY[d.getMonth()]+' '+GUN[d.getDay()]; }
  /* Yaklaşan tanışmalar (v.tanismalar: köpeğin adı, ailenin ön adı, gün, saat). Kırmızı karttan bağımsızdır: evde kimse yokken de görünür, tanışma yoksa hiç görünmez.
     Köpeği henüz tanımadığımız için yüzü değil, pati çizilir. */
  var serit=document.querySelector('[data-tanismalar]');
  var PATI='<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="16" rx="5.4" ry="4.6"/><circle cx="4.8" cy="10.4" r="2.2"/><circle cx="9.2" cy="6" r="2.3"/><circle cx="14.8" cy="6" r="2.3"/><circle cx="19.2" cy="10.4" r="2.2"/></svg>';
  function tanismaCiz(v){
    var l=(v&&v.tanismalar)||[]; if(!serit) return; if(!l.length){ serit.hidden=true; return; }
    serit.innerHTML=l.map(function(x){
      var fark=Math.round((new Date(x.gun+'T12:00')-new Date(v.tarih+'T12:00'))/864e5), d=new Date(x.gun+'T12:00');
      var ne=fark===0?'Bugün':fark===1?'Yarın':d.getDate()+' '+AY[d.getMonth()]+' '+GUN[d.getDay()];
      return '<span class="t">'+PATI+'<span><span class="z">'+ne+', '+esc(x.saat)+'</span><span><b>'+esc(x.aile?x.ad.replace(' ve ',', '):x.ad)+'</b>'+(x.aile?' ve '+esc(x.aile):'')+' ile tanışıyoruz</span></span></span>';
    }).join('');
    serit.hidden=false;
  }
  /* Bir sayfada iki kez çalışabilir: önce saklı liste, sonra yenisi. Her çizim öncekinin izini siler. */
  var kaydi=false;
  function ciz(v){
    dolu={}; secim={};
    tanismaCiz(v);
    var misafirMi=function(x){return !evinKopegi(x)}, hepsi=((v&&v.misafirler)||[]).filter(misafirMi), evde=hepsi.filter(function(x){return !x.bekleniyor}),
      bugun=hepsi.filter(function(x){return x.bekleniyor}), yarin=((v&&v.yarin)||[]).filter(misafirMi);
    bugun.concat(yarin).forEach(function(x){ x.yolda=true; });
    yarin.forEach(function(x){ if(!(x.gelis>1)) x.kimlik=null; });   /* ilk kez gelecek köpeğin profili henüz boş */
    var m=evde.concat(bugun,yarin); if(!m.length){ sakla(); return; }
    var gruplar=[['',evde],['Bugün geliyor',bugun],['Yarın geliyor',yarin]].filter(function(g){return g[1].length}).concat([['Ev sahibi',[EV_KOPEGI]]]);
    /* ev boşken başlık gelecekleri söyler: "1 köpek ikinci evine geliyor"; yalnız yarın gelen varsa "1 köpek yarın ikinci evinde" */
    function baslik(kok){
      kok.querySelector('[data-sayi]').textContent=(evde.length?evde:bugun.length?bugun:yarin).length;
      var em=kok.querySelector('[data-hal]'), ust=kok.querySelector('[data-ust]');
      [em,ust].forEach(function(e){ if(!e) return; if(e._ilk===undefined) e._ilk=e.textContent; e.textContent=e._ilk; });
      if(!evde.length){
        em.textContent=em.textContent.replace(bugun.length?'evinde':'ikinci',bugun.length?'evine geliyor':'yarın ikinci');
        if(ust) ust.textContent='Bugün';
      }
    }
    [].forEach.call(document.querySelectorAll('[data-tarih]'),function(e){ e.textContent=tarih(v.tarih); });
    if(rozet){
      baslik(rozet);
      /* ev sahibi başlığın yanında, misafirler çizginin altında. Tek misafirin kalan günü de yazar; çoğalınca yalnız ad
         (ve gelecek olanın "yarın geliyor"u) kalır ki kart uzamasın. */
      var kisiler=[]; gruplar.forEach(function(g){ if(g[1][0]!==EV_KOPEGI) g[1].slice(0,5).forEach(function(x){ kisiler.push([x,g[0]]); }); });
      var yer=rozet.querySelector('[data-yuzler]'), ev=rozet.querySelector('[data-ev]');
      yer.classList.toggle('cok',kisiler.length>2);
      yer.innerHTML=kisiler.map(function(k){ var x=k[0];
        return '<span class="mk">'+yuz(x.ad,x)+'<span><b>'+esc(x.ad)+'</b>'+(kisiler.length===1||x.yolda?'<span>'+kisa(x,k[1])+'</span>':'')+'</span></span>'}).join('');
      if(ev) ev.innerHTML=yuz(EV_KOPEGI.ad,EV_KOPEGI)+'<b>'+esc(EV_KOPEGI.ad)+'</b><span>ev sahibi</span>';
      rozet.hidden=false;
    }
    if(liste){
      baslik(liste);
      liste.querySelector('[data-gruplar]').innerHTML=gruplar.map(function(g){ return (g[0]?'<h3 class="m-grup">'+g[0]+'</h3>':'')+'<ul>'+g[1].map(function(x){
        var g=gelis(x);
        return '<li'+(g?' class="acilir" tabindex="0" role="button" aria-expanded="false"':'')+'>'+yuz(x.ad,x)+'<span class="ad">'+esc(x.ad)+'</span><span class="ne">'+esc(ne(x))+'</span>'
          +(g?'<span class="gelis" hidden>'+esc(g)+'</span>':'')+'</li>';
      }).join('')+'</ul>'; }).join('');
      var acilan=m.filter(gelis);   /* yalnız açılır satırlar, ekrandaki sırayla */
      [].forEach.call(liste.querySelectorAll('li.acilir'),function(li,i){
        var x=acilan[i];
        function ac(){
          var g=li.querySelector('.gelis'), a=g.hidden;
          if(!a&&x.kimlik){ location.href=PROFIL+encodeURIComponent(x.kimlik); return; }
          g.hidden=!a; li.setAttribute('aria-expanded',a?'true':'false');
        }
        li.addEventListener('click',ac);
        li.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); ac(); } });
      });
      liste.hidden=false;
      /* ana sayfadaki karttan (#misafirler) gelindiyse: liste veri gelince göründüğü için tarayıcı oraya kendisi kaydıramıyor;
         kartın tamamını, başlığıyla, üst çubuğun altında göster. Yazı tipi yüklenince yukarısı uzayabilir, bir kez daha hizala. */
      if(!kaydi&&location.hash==='#misafirler'){
        kaydi=true;
        var dokundu=false; ['touchstart','wheel','keydown'].forEach(function(e){addEventListener(e,function(){dokundu=true},{once:true,passive:true})});
        var hizala=function(){ if(!dokundu) liste.scrollIntoView({block:'start',behavior:'instant'}); };
        hizala(); requestAnimationFrame(hizala);
        if(document.fonts&&document.fonts.ready) document.fonts.ready.then(hizala);
        addEventListener('load',hizala,{once:true});
      }
    }
  }
  window.mckYuz=yuz;   /* köpek profili sayfası da aynı yüzü çizer */
  if(!rozet&&!liste) return;
  /* Son köpek listesi bu tarayıcıda saklanır ki kart, takvim yanıt verene kadar (1-2 saniye) boş durmasın. Yanlış köpek adı görünmesin diye saklı liste
     yalnızca aynı günün (İstanbul) listesiyse ve en çok 3 saatlikse gösterilir; hemen ardından yenisi alınır, alınamazsa kart gizlenir.
     Tanışmalar (aile adı geçer) bu saklı kopyaya girmez. Aynı sekmede 10 dakikadan yeni yanıt varsa yeniden sorulmaz. */
  function sakla(){ if(rozet) rozet.hidden=true; if(liste) liste.hidden=true; if(serit) serit.hidden=true; }
  function gun(){ return new Date(Date.now()+108e5).toISOString().slice(0,10); }
  function kopekler(v){ return JSON.stringify({tarih:v.tarih,misafirler:v.misafirler,yarin:v.yarin}); }
  var k='mck-misafir10', SON='mck-misafir-son', ESKI=108e5, eski=null;
  try{ var o=JSON.parse(sessionStorage.getItem(k)||'null'); if(o&&o.gun===gun()&&Date.now()-o.t<600000){ ciz(o.v); return; } }catch(e){}
  try{
    var s=JSON.parse(localStorage.getItem(SON)||'null'), yas=s?Date.now()-s.t:-1;
    if(s&&yas>=0&&yas<ESKI&&s.gun===gun()&&JSON.parse(s.v).tarih===s.gun){ ciz(JSON.parse(s.v)); eski=s.v; }
    else if(s) localStorage.removeItem(SON);
  }catch(e){ eski=null; sakla(); }
  fetch(U).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(v){
    var y=kopekler(v), t=Date.now();
    try{ sessionStorage.setItem(k,JSON.stringify({t:t,gun:gun(),v:v})); localStorage.setItem(SON,JSON.stringify({t:t,gun:gun(),v:y})); }catch(e){}
    if(y===eski) tanismaCiz(v); else ciz(v);
  }).catch(sakla);
})();
