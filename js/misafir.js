/* Bugünkü misafirler: "Misafirler" takviminden (Apps Script, herkese açık dağıtım) yalnızca köpek adı ve kalan gün gelir.
   Bugün gelecek (henüz gelmemiş) ve yarın gelecek köpekler evdekilerin altında ayrı başlıkla durur.
   Ana sayfada kırmızı kart, konaklama sayfasında liste. Köpek yüzleri kodla çizilir; renk köpeğin adından seçilir. Evde kimse yoksa ve bugün, yarın gelen de yoksa ikisi de görünmez. */
(function(){
  var U='https://script.google.com/macros/s/AKfycbwKtB63l09gq7bLoSmVAFuQLSMHf54G9StF38-EkFIHp2IwLJDZESgdLMna8PoAlIDb/exec?misafir=1';
  var rozet=document.querySelector('[data-misafir-rozet]'), liste=document.querySelector('[data-misafir-liste]');
  /* Mehmet'in söylediği görünüşler (ad küçük harfle). renk: aşağıdaki RENKLER'den biri; boy: kucuk | orta | buyuk.
     tip: 'schnauzer' → kendi çizimi (koyu gri baş, katlanan kulak, açık renk kaş ve sakal); renk ve kulak satırlarından önce gelir.
          'avustralya' → Avustralya çoban köpeği, üç renk (siyah baş, öne katlanan kulak, beyaz yüz çizgisi ve göğüs, bakır kaş ve yanak).
          'cedric' → evin köpeği (krem, dağınık tüylü, dik kulak, beyaz yüz).
     Burada olmayan köpek rastgele (adından) bir renk ve orta boy alır. */
  var KOPEK={
    'kaju':{renk:'kahverengi',boy:'orta'},
    'dobi':{renk:'beyaz-siyah',boy:'orta'}, 'dobby':{renk:'beyaz-siyah',boy:'orta'},
    'cedric':{renk:'krem',boy:'orta',tip:'cedric'}, 'karamel':{renk:'kahverengi',boy:'orta',kulak:'dusuk'},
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
  /* Cedric, fotoğrafından (17 Aralık 2026): krem, dağınık tüylü baş, dik ve içi koyu kulaklar, dağınık perçem, beyaz yüz, burun çevresi gri */
  function cedric(boy){
    return '<svg class="yuz'+boy+'" viewBox="0 0 64 64" aria-hidden="true">'
      +'<g stroke-width="1.4" stroke-linejoin="round"><path d="M51 46.5L52.7 50.1L49.8 50.8L49.8 54.2L46.9 54.2L46.4 57.9L43 56.7L41.4 59.6L38.7 58.2L36.4 60.6L34.3 58.9L31.4 61.7L29.7 58.9L25.8 62.3L25.3 58.2L20.6 60.5L21 56.7L15.9 57.9L17.1 54.2L13.2 53.5L14.2 50.8L10.3 49.2L13 46.5L11.1 44L14.2 42.2L13.7 39.7L17.1 38.8L17.5 36.4L21 36.3L21.8 33.9L25.3 34.8L26.2 30.7L29.7 34.1L32.8 30.2L34.3 34.1L39.1 31.4L38.7 34.8L44.5 33.6L43 36.3L47.6 37L46.9 38.8L51.4 40.5L49.8 42.2L54.1 45.3L51 46.5Z" fill="#F7EFE0" stroke="#F7EFE0"/>'
      +'<path d="M27 19L24.5 22.7L22.3 21.7L17.3 25L17.7 24.4L12.9 27.4L13.2 26.8L10 24.3L12.3 21.5L9 17.8L11.5 16.2L11 12.1L13 11L13 6.6L14.6 5.9L14.9 1.8L18 5.9L20.2 5.8L21.8 9.5L23.3 10.4L24.4 14.3L28.1 14.3L27 19Z" fill="#EBD9B8" stroke="#EBD9B8"/>'
      +'<path d="M37 19L39.5 22.7L41.7 21.7L46.7 25L46.3 24.4L51.1 27.4L50.8 26.8L54 24.3L51.7 21.5L55 17.8L52.5 16.2L53 12.1L51 11L51 6.6L49.4 5.9L49.1 1.8L46 5.9L43.8 5.8L42.2 9.5L40.7 10.4L39.6 14.3L35.9 14.3L37 19Z" fill="#EBD9B8" stroke="#EBD9B8"/>'
      +'<path d="M15 23Q13 13 16.2 8Q21.5 12 23.5 19Z M49 23Q51 13 47.8 8Q42.5 12 40.5 19Z" fill="#A07A78"/>'
      +'<path d="M14 26L18.2 17L19.2 21L23.5 15L24 24Z M50 26L45.8 17L44.8 21L40.5 15L40 24Z" fill="#F3E5C9"/>'
      +'<path d="M50.3 32.5L52.8 35.5L49.7 36.8L51 40.2L48.2 40.9L49.6 45.2L45.6 44.5L45 47.9L42.3 47.3L41.5 51.6L38.4 49.3L36.4 52.8L34.2 50.3L31.4 52.5L29.8 50.3L26.3 52.9L25.6 49.3L22.1 49.9L21.7 47.3L17.4 47.8L18.4 44.5L14.9 43.4L15.8 40.9L12.7 39.1L14.3 36.8L10.8 34.4L13.7 32.5L9.9 29.1L14.3 28.2L13.1 24.7L15.8 24.1L15.3 20.3L18.4 20.5L18.1 15.9L21.7 17.7L22.2 12.4L25.6 15.7L27.5 11.6L29.8 14.7L32.6 11.6L34.2 14.7L38 10.9L38.4 15.7L41.9 15L42.3 17.7L47.2 16.3L45.6 20.5L49.5 21.2L48.2 24.1L51.4 25.8L49.7 28.2L52.4 30.6L50.3 32.5Z" fill="#F3E5C9" stroke="#F3E5C9"/>'
      +'<path d="M22 22L22.5 12L26 17L27.5 8.5L30.5 15.5L33 7.5L35 15.5L38.5 9.5L39 17L42.5 13L42 22Q32 27 22 22Z" fill="#F3E5C9" stroke="#F3E5C9"/>'
      +'<path d="M27.5 13Q28.5 18 28 23M32.6 12Q32.4 18 32 22.5M37.6 14Q36 19 36.4 23" stroke="#D3B98C" stroke-width="1.1" fill="none" stroke-linecap="round"/>'
      +'<path d="M32 31Q38 31 41 35L47.5 36L45.5 39.5L49 42.5L44.5 44L45 48L40.5 47.8L39 52L35.5 50L32 54L28.5 50L25 52L23.5 47.8L19 48L19.5 44L15 42.5L18.5 39.5L16.5 36L23 35Q26 31 32 31Z" fill="#FFFCF5" stroke="#FFFCF5"/>'
      +'<ellipse cx="23.8" cy="31" rx="4.2" ry="3.5" fill="#BFA68A" opacity=".6"/><ellipse cx="40.2" cy="31" rx="4.2" ry="3.5" fill="#BFA68A" opacity=".6"/>'
      +'<circle cx="24" cy="31" r="2.9" fill="#1A1210"/><circle cx="40" cy="31" r="2.9" fill="#1A1210"/><circle cx="24.9" cy="30" r=".9" fill="#fff"/><circle cx="40.9" cy="30" r=".9" fill="#fff"/>'
      +'<path d="M18.5 28.5L20.5 25.2L22 27L24.5 24.3L25.5 26.6L28.8 25.5L27.5 29Q23 26.8 18.5 28.5Z M45.5 28.5L43.5 25.2L42 27L39.5 24.3L38.5 26.6L35.2 25.5L36.5 29Q41 26.8 45.5 28.5Z" fill="#FBF3E2" stroke="#FBF3E2" stroke-width=".6"/>'
      +'<ellipse cx="32" cy="42.6" rx="6.2" ry="4.3" fill="#A79A90" opacity=".55"/>'
      +'<ellipse cx="32" cy="38.8" rx="4.3" ry="3.2" fill="#16110F"/><ellipse cx="30.8" cy="37.7" rx="1.1" ry=".6" fill="#6B625E"/>'
      +'<path d="M32 41.8Q32 45 28.3 45.8M32 41.8Q32 45 35.7 45.8" stroke="#1A1512" stroke-width="1.2" fill="none" stroke-linecap="round"/></g>'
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
  function ciz(v){
    var misafirMi=function(x){return !evinKopegi(x)}, hepsi=((v&&v.misafirler)||[]).filter(misafirMi), evde=hepsi.filter(function(x){return !x.bekleniyor}),
      bugun=hepsi.filter(function(x){return x.bekleniyor}), yarin=((v&&v.yarin)||[]).filter(misafirMi);
    bugun.concat(yarin).forEach(function(x){ x.yolda=true; });
    yarin.forEach(function(x){ if(!(x.gelis>1)) x.kimlik=null; });   /* ilk kez gelecek köpeğin profili henüz boş */
    var m=evde.concat(bugun,yarin); if(!m.length) return;
    var gruplar=[['',evde],['Bugün geliyor',bugun],['Yarın geliyor',yarin]].filter(function(g){return g[1].length}).concat([['Ev sahibi',[EV_KOPEGI]]]);
    /* ev boşken başlık gelecekleri söyler: "1 köpek ikinci evine geliyor"; yalnız yarın gelen varsa "1 köpek yarın ikinci evinde" */
    function baslik(kok){
      kok.querySelector('[data-sayi]').textContent=(evde.length?evde:bugun.length?bugun:yarin).length;
      if(!evde.length){
        var em=kok.querySelector('[data-hal]'), ust=kok.querySelector('[data-ust]');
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
      if(kisiler.length>2) yer.classList.add('cok');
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
      if(location.hash==='#misafirler'){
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
  var k='mck-misafir9', simdi=Date.now(), bugun=new Date().toDateString();
  try{ var o=JSON.parse(sessionStorage.getItem(k)||'null'); if(o&&o.gun===bugun&&simdi-o.t<600000){ ciz(o.v); return; } }catch(e){}
  fetch(U).then(function(r){return r.json()}).then(function(v){
    try{ sessionStorage.setItem(k,JSON.stringify({t:simdi,gun:bugun,v:v})); }catch(e){}
    ciz(v);
  }).catch(function(){});
})();
