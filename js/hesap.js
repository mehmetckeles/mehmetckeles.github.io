/* Ücret hesaplayıcı.
   Fiyatlar tarihe bağlıdır: yeni fiyat, başladığı günle birlikte FIYATLAR'ın sonuna eklenir; eskisi silinmez.
   Her gece kendi tarihinin, gündüz misafirliği de o günün ücretiyle hesaplanır.
   Aynı liste bizde/index.html ve gelirken/index.html içinde de durur; üçü birlikte değişir. */
var FIYATLAR=[
  {bas:"2026-01-01", gece:2550, gunduz:1900},
  {bas:"2027-01-01", gece:3000, gunduz:2250}
];
/* 26 Aralık 2026'da kayıtlı olan rezervasyonlar 1 Ocak'tan sonra da 2026 ücretiyle devam eder (Mehmet, 26 Ara 2026).
   Liste js/geceler.js › ESKI'de. Ödeme sayfası onları köpeğin adından (?kd=), ad yoksa bırakılan günden tanır;
   ?tarife=2026 ya da ?tarife=2027 bu tanımanın önüne geçer. Yalnız adıyla tanınan rezervasyonun eski bağlantısındaki 2027 dikkate alınmaz.
   Konaklama ve ücret sayfaları yeni rezervasyon içindir, bu listeye bakmaz. */
function fiyatGunu(gun,eski){if(eski)return FIYATLAR[0];var f=FIYATLAR[0];FIYATLAR.forEach(function(x){if(x.bas<=gun)f=x});return f}
var FIYAT={teslimSiniri:"15:00",
  /* alış günü: 15.00'ten sonra gündüz misafirliği, 19.00'dan sonra bir gecelik ücret (Mehmet, 13 Ara 2026).
     tamGunDahil:false → tam 19.00'da alış hâlâ gündüz misafirliği sayılır */
  tamGunSiniri:"19:00", tamGunDahil:false,
  /* kreş: üç ay içinde en az 4 gün planlayan ailelere */
  kresIndirimi:function(gun,aralik){return (gun>=4&&aralik<=92)?20:0},
  /* ödeme sayfasında kişinin kendi kararı: %5'lik adımlarla −%5 ile +%20 arası */
  karar:{adim:5,alt:-5,ust:20},
  kopekIndirimi:function(n){return n>=3?15:(n===2?10:0)},
  geceIndirimi:function(g){return g>=10?10:(g>=5?5:0)}};
/* geceye göre artış ve yer: js/geceler.js */
/* sayfalarda yazan en yüksek gecelik ücret için: geceler.js'teki en büyük artış (%). Orası değişirse burası da değişir */
var EN_COK_ARTIS=30;

/* ödeme sayfasının 3. adımı son tutarı buradan okur */
function odemeTutar(o){window.sonOdemeTutar=o.detail;document.dispatchEvent(new CustomEvent('odeme-tutar',o));}
(function(){
  var tl=function(n){return n.toLocaleString('tr-TR')+' TL'};
  var iso=function(x){return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
  /* sayfadaki fiyat yazıları: bugünün ücreti ve varsa açıklanmış bir sonraki ücret */
  (function(){
    var AY=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
    var EK=["'tan","'tan","'tan","'dan","'tan","'dan","'dan","'tan","'den","'den","'dan","'tan"];
    var bu=iso(new Date()), simdi=fiyatGunu(bu), sonra=FIYATLAR.filter(function(x){return x.bas>bu})[0];
    var yaz=function(ad,metin){document.querySelectorAll('[data-price="'+ad+'"]').forEach(function(e){e.textContent=metin})};
    var gun=function(x){var p=x.split('-');return (+p[2])+' '+AY[p[1]-1]+EK[p[1]-1]+' itibaren '};
    /* gecelik ücret en az–en çok aralığıyla yazılır; gündüz misafirliği doluluğa göre değişmez */
    var bosluksuz=function(m){return m.replace(/ /g,'\u00a0')};
    var aralik=function(f){return bosluksuz(f.gece.toLocaleString('tr-TR')+' – '+tl(Math.round(f.gece*(100+EN_COK_ARTIS)/100)))};
    yaz('night',aralik(simdi)); yaz('day',bosluksuz(tl(simdi.gunduz)));
    yaz('next',sonra?gun(sonra.bas)+'gecelik '+aralik(sonra)+', gündüz misafirliği '+bosluksuz(tl(sonra.gunduz))+'.':'');
    document.querySelectorAll('[data-price="next"]').forEach(function(e){(e.closest('.disc > span')||e).hidden=!sonra});
  })();
  /* tarihleri ücretine göre toplar: [{ucret:2550,adet:2},{ucret:3000,adet:3}] */
  function grupla(gunler,tur,eski){
    var l=[]; gunler.forEach(function(x){var u=fiyatGunu(x,eski)[tur],s=l[l.length-1]; if(s&&s.ucret===u)s.adet++; else l.push({ucret:u,adet:1})}); return l;
  }
  /* geceleri o geceki ücretine göre toplar; n: birlikte gelecek köpek sayısı */
  function geceGrupla(gunler,n,sayilar,eski){
    var l=[]; gunler.forEach(function(x){
      var artis=Geceler.artis(sayilar,x,n), u=Math.round(fiyatGunu(x,eski).gece*(100+artis)/100), s=l[l.length-1];
      if(s&&s.ucret===u)s.adet++; else l.push({ucret:u,adet:1,artis:artis})}); return l;
  }
  function geceler(a,g){var l=[];for(var i=0;i<g;i++){var d=new Date(a+'T12:00');d.setDate(d.getDate()+i);l.push(iso(d))}return l}
  function nights(a,b){var A=new Date(a+'T12:00'),B=new Date(b+'T12:00');return Math.round((B-A)/864e5)}
  function row(l,v,cls){return '<div class="row'+(cls?' '+cls:'')+'"><span>'+l+'</span><span>'+v+'</span></div>'}

  /* 28 Ara 2026: aile tarihlerini seçince evin o günlerdeki hâli, köpek sayısıyla söylenir */
  var AYLAR=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  function kisaTarih(a,b){var x=a.split('-'),y=b.split('-');return (+x[2])+(x[1]===y[1]?'':' '+AYLAR[x[1]-1])+'–'+(+y[2])+' '+AYLAR[y[1]-1]}
  /* Evin düzeni 5 köpek için; 6-8 istisna. Artış, aileler erken planlasın diye var (Mehmet, 28 Ara 2026). */
  function evCumlesi(sayilar,a,b,n,dolu){
    var uzak=nights(iso(new Date()),a);
    if(!sayilar||uzak>390) return '';   /* takvim sayıları yaklaşık 400 günü kapsar */
    var e=Geceler.ev(sayilar,a,b), k=e.k, kopek='<b>'+k+' köpek</b>', not='', c;
    if(n>Geceler.EN_COK) c='Aynı anda en çok '+Geceler.EN_COK+' köpek ağırlıyoruz.';
    else if(dolu) c=(e.esit?'O günlerde':'O günlerin bir bölümünde')+' evde '+kopek+' olacak. '+(k<Geceler.EN_COK?'Sizinkilerin hepsine yer kalmıyor.':'Her birine vakit ayırabilmek için misafir sayımızı sınırlı tutuyoruz.');
    else{
      c=k?'O günlerde evde '+(e.esit?'':'en çok ')+kopek+' olacak.':'O günlerde evde başka misafir yok.';
      var artan=Geceler.gunler(a,b).some(function(x){return Geceler.artis(sayilar,x,n)>0});
      if(artan&&n>1) c+=' Sizinkilerle '+(k+n)+' olacağız.';   /* tek köpekte yalnız sayı (Mehmet, 28 Ara) */
      if(artan) not='<p class="fine ev-not">İlk 5 köpekten sonra gecelik ücret artıyor.'+(uzak<90?' Bir dahaki sefere daha erken planlarsanız, başlangıç ücretiyle gelebilirsiniz.':'')+'</p>';
    }
    if(dolu) not='<p class="fine ev-not">Bir sonraki konaklama için erken rezervasyon yapmanızı öneririz. Dilerseniz bu konuyu birlikte konuşabiliriz.</p>';
    return '<div class="ev-hali'+(dolu?' yer-yok':'')+'"><p>'+c+'</p>'+not+'</div>';
  }
  function init(root){
    var q=function(c){return root.querySelector(c)};
    var n=1, out=q('.c-n'), res=q('.c-res'), rezLink=root.dataset.rez||'on-rezervasyon/';
    var oran=0, odeme=('odeme' in root.dataset), tarife=null, kopekAdi=odeme?(new URLSearchParams(location.search).get('kd')||''):'';
    if(!odeme) Geceler.getir(function(){});   /* sayılar tarih seçilmeden hazır olsun */
    /* yalnız ödeme sayfası: bu rezervasyon eski ücretle mi hesaplanıyor? */
    root.kayitli=function(){var g=q('.c-in').value;return odeme&&(kopekAdi?Geceler.eskiMi(kopekAdi,g):Geceler.eskiGun(g))};
    /* hazırlama ekranı: ad bilinmiyorsa, kayıtlı bir rezervasyonun kayabileceği günlerde işaret seçenek olarak görünür */
    root.eskiOlabilir=function(){return odeme&&(root.kayitli()||(!kopekAdi&&Geceler.eskiAralik(q('.c-in').value)))};
    root.eskiUcret=function(){return odeme&&(tarife?tarife==='2026':root.kayitli())};
    root.tarifeSec=function(x){tarife=x;calc()};
    if(odeme) res.addEventListener('click',function(e){
      var b=e.target.closest('[data-karar]'); if(!b) return;
      oran=Math.min(FIYAT.karar.ust,Math.max(FIYAT.karar.alt,oran+(+b.dataset.karar)*FIYAT.karar.adim)); calc();
    });
    /* aynı gün seçilince: kreş için başka günler eklenebilir */
    var kutu=document.createElement('div'); kutu.className='c-gunler'; kutu.hidden=true;
    kutu.innerHTML='<div class="c-ek"></div><button type="button" class="btn ghost ek-ekle">+ Bir gün daha ekle</button>';
    q('.grid-in').after(kutu);
    var ekListe=kutu.querySelector('.c-ek');
    function ekGun(deger){
      if(ekListe.children.length>=14) return;
      var r=document.createElement('div'); r.className='ek-gun';
      r.innerHTML='<input type="date" aria-label="Kreş günü"'+(('odeme' in root.dataset)?'':' min="'+iso(new Date())+'"')+'><button type="button" aria-label="Bu günü çıkar">Çıkar</button>';
      r.querySelector('input').addEventListener('change',calc); r.querySelector('input').addEventListener('input',calc);
      r.querySelector('button').addEventListener('click',function(){r.remove();calc()});
      ekListe.appendChild(r);
      if(deger) r.querySelector('input').value=deger; else r.querySelector('input').focus({preventScroll:true});
    }
    kutu.querySelector('.ek-ekle').addEventListener('click',function(){ekGun()});
    res.addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(!b)return;q('.c-in').value=b.dataset.a;q('.c-out').min=b.dataset.a;q('.c-out').value=b.dataset.b;cikisElle=true;calc()});
    root.querySelectorAll('[data-step]').forEach(function(b){b.addEventListener('click',function(){
      n=Math.min(10,Math.max(1,n+(+b.dataset.step))); out.textContent=n; calc();})});
    ['.c-in','.c-out','.c-time'].forEach(function(c){q(c).addEventListener('input',calc);q(c).addEventListener('change',calc)});
    /* tarihler boş başlar; kişinin yerine karar vermeyiz.
       Giriş seçilince çıkış aynı güne gelir; çıkışa kişi dokunmadıkça girişi izler.
       Kişi çıkışı kendisi seçtiyse yalnızca girişten önceye düşerse girişe çekilir. Geçmiş gün seçilemez. */
    var bugun=iso(new Date()), cikisElle=false;
    var gecmisSerbest='odeme' in root.dataset; /* ödeme sayfasında geçmiş konaklama da hesaplanır */
    if(!gecmisSerbest){q('.c-in').min=bugun; q('.c-out').min=bugun;}
    function cikisDegisti(){ if(q('.c-out').value) cikisElle=true; }
    function girisDegisti(){
      var a=q('.c-in').value, o=q('.c-out');
      if(!a) return;
      o.min=a;
      if(!cikisElle || !o.value || o.value<a) o.value=a;
      calc();
    }
    q('.c-out').addEventListener('change',cikisDegisti); q('.c-out').addEventListener('input',cikisDegisti);
    q('.c-in').addEventListener('change',girisDegisti); q('.c-in').addEventListener('input',girisDegisti);
    function calc(){
      var a=q('.c-in').value,b=q('.c-out').value,t=q('.c-time').value||'19:00';
      var bosAdim='<div class="tutar-blok"><p class="adim"><span>2</span>Ödeyeceğiniz tutar</p><p class="tutar-bos">Tarihleri girince tutar burada görünür.</p></div>';
      if(!a||!b){res.innerHTML=odeme?bosAdim:'';kutu.hidden=true;if(odeme)odemeTutar({detail:null});return}
      var g=nights(a,b);
      if(g<0){if(odeme)odemeTutar({detail:null});res.innerHTML=(odeme?bosAdim:'')+'<p class="err">Alacağınız gün, bırakacağınız günden önce olamaz.</p>';return}
      var eski=root.eskiUcret(), sayilar=null;
      if(g>0&&!eski){
        /* bilgi sonradan gelirse ve tarihler değişmediyse yeniden hesaplanır */
        var ilk=true, hazir=Geceler.getir(function(v){sayilar=v;if(!ilk&&q('.c-in').value===a&&q('.c-out').value===b)calc()},odeme?a:null,b,kopekAdi);
        ilk=false;
        if(!hazir){kutu.hidden=true;res.innerHTML=(odeme?'<div class="tutar-blok"><p class="adim"><span>2</span>Ödeyeceğiniz tutar</p><p class="tutar-bos">Ücret hesaplanıyor…</p></div>':'<p class="fine">Ücret hesaplanıyor…</p>');if(odeme)odemeTutar({detail:null});return}
        if(!odeme&&!Geceler.yerVar(sayilar,a,b,n)){
          var yk=Geceler.yakin(sayilar,a,b,n,bugun);
          kutu.hidden=true;
          res.innerHTML=evCumlesi(sayilar,a,b,n,true)
            +(yk.length?'<p class="fine yakin-l">Size en yakın uygun günler</p><div class="yakin">'+yk.map(function(x){return '<button type="button" class="btn ghost" data-a="'+x[0]+'" data-b="'+x[1]+'">'+kisaTarih(x[0],x[1])+'</button>'}).join('')+'</div>'
              :'')
            +'<div class="actions"><a class="btn ghost" href="https://wa.me/905052806448">WhatsApp\'tan yazın <span class="ar">→</span></a></div>';
          return}
      }
      var h='',per=0,sinir=FIYAT.teslimSiniri.replace(':','.');
      kutu.hidden=g!==0;
      var gunler=[a], kres=0;
      if(g===0){
        [].forEach.call(ekListe.querySelectorAll('input'),function(i){if(i.value&&gunler.indexOf(i.value)<0)gunler.push(i.value)});
        gunler.sort();
        var k=gunler.length, aralik=nights(gunler[0],gunler[k-1]);
        grupla(gunler,'gunduz',eski).forEach(function(x){per+=x.adet*x.ucret;h+=row(k===1?'Gündüz misafirliği':x.adet+' gün kreş × '+tl(x.ucret),tl(x.adet*x.ucret))});
        kres=FIYAT.kresIndirimi(k,aralik);
        var kresNot=(k>=4&&!kres)?'<p class="fine">Dört günlük kreş indirimi, üç ay içindeki günlere uygulanır.</p>':'';
      }
      else{
        geceGrupla(geceler(a,g),n,sayilar,eski).forEach(function(x){per+=x.adet*x.ucret;h+=row(x.adet+' gece × '+tl(x.ucret),tl(x.adet*x.ucret))});
        var alis=fiyatGunu(b,eski);
        var tamGun=FIYAT.tamGunDahil?t>=FIYAT.tamGunSiniri:t>FIYAT.tamGunSiniri, sinir2=FIYAT.tamGunSiniri.replace(':','.');
        if(tamGun){per+=alis.gece;h+=row(sinir2+(odeme?"'dan sonra aldınız":"'dan sonra alıyorsunuz")+" · bir gecelik ücret",tl(alis.gece));}
        else if(t>FIYAT.teslimSiniri){per+=alis.gunduz;h+=row(sinir+(odeme?"'ten sonra aldınız":"'ten sonra alıyorsunuz")+" · gündüz misafirliği",tl(alis.gunduz));}
        else h+=row(sinir+(odeme?"'ten önce aldınız":"'ten önce alıyorsunuz"),'0 TL');
      }
      var sub=per*n, kd=FIYAT.kopekIndirimi(n), gd=g>0?FIYAT.geceIndirimi(g):0;
      if(n>1) h+=row(n+' köpek','× '+n);
      if(kd||gd||kres||n>1) h+=row('Ara toplam',tl(sub));
      var tot=sub;
      if(kd){var x=Math.round(sub*kd/100);tot-=x;h+=row((n>=3?'3 ve daha fazla köpek':'2 köpek')+' indirimi (%'+kd+')','−'+tl(x),'minus');}
      if(gd){var y=Math.round(sub*gd/100);tot-=y;h+=row((g>=10?'10':'5')+' gece ve üzeri indirimi (%'+gd+')','−'+tl(y),'minus');}
      if(kres){var z=Math.round(sub*kres/100);tot-=z;h+=row('4 gün ve üzeri kreş indirimi (%'+kres+')','−'+tl(z),'minus');}
      if(!odeme) h+=row('Toplam',tl(tot),'total');
      if(odeme){
        /* ödeme sayfası: tek büyük rakam, döküm kapalı, − / + rakamın yanında */
        var son=Math.round(tot*(100+oran)/100), isaret=oran>0?'+%'+oran:'−%'+(-oran);
        var dokum='<details class="dokum"><summary>Hesap dökümü</summary>'+h+row('Hesaplanan tutar',tl(tot),oran!==0?'':'total')
          +(oran!==0?row((oran<0?'Kendi indiriminiz':'Kendi eklemeniz')+' ('+isaret+')',(oran<0?'−':'+')+tl(Math.abs(son-tot)),oran<0?'minus':'')+row('Ödeyeceğiniz tutar',tl(son),'total'):'')+'</details>';
        h='<div class="tutar-blok">'
          +'<p class="adim"><span>2</span>Ödeyeceğiniz tutar</p>'
          +'<div class="tutar-satir"><div class="tutar"><strong>'+tl(son)+'</strong>'+(oran!==0?'<s>'+tl(tot)+'</s>':'')+'</div>'
          +'<div class="karar">'+(oran!==0?'<output class="karar-oran">'+isaret+'</output>':'')
          +'<button type="button" class="karar-btn" data-karar="-1" aria-label="Tutarı %5 azalt"'+(oran<=FIYAT.karar.alt?' disabled':'')+'>−</button>'
          +'<button type="button" class="karar-btn" data-karar="1" aria-label="Tutarı %5 artır"'+(oran>=FIYAT.karar.ust?' disabled':'')+'>+</button>'
          +'</div></div>'
          +(oran<0?'<p class="karar-metin">Hesaplanan tutarın %'+(-oran)+' altında: '+tl(tot-son)+' eksik. Ödediğiniz ücret evin kira, fatura ve bakım giderlerini karşılıyor. Bu seçenek, ücreti kendi koşullarınıza göre ayarlayabilmeniz için var.</p>'
            :oran>0?'<p class="karar-metin">Hesaplanan tutarın %'+oran+' üzerinde: '+tl(son-tot)+' fazla. Ödediğiniz ücret evin kira, fatura ve bakım giderlerini karşılıyor; aradaki fark da bu giderlere ekleniyor.</p>':'')
          +'</div>'+dokum;
        odemeTutar({detail:{tutar:son,yazi:tl(son)}});
      }
      if(g===0&&kresNot) h+=kresNot;
      if(g>0&&!odeme) h=evCumlesi(sayilar,a,b,n,false)+h;
      var ekq=(g===0&&gunler.length>1)?'&ek='+gunler.filter(function(x){return x!==a}).join(','):'';
      if(!('odeme' in root.dataset)) h+='<div class="actions"><a class="btn ghost" href="'+rezLink+'?giris='+a+'&cikis='+b+ekq+(n>1?'&kopek='+n:'')+'">'+(g>0?'Bu tarihlerle ön rezervasyon':(gunler.length>1?'Bu günler için ön rezervasyon':'Bu gün için ön rezervasyon'))+' <span class="ar">→</span></a></div>';
      var dk=res.querySelector('.dokum'), dkAcik=dk&&dk.open;
      res.innerHTML=h;
      if(dkAcik&&res.querySelector('.dokum')) res.querySelector('.dokum').open=true;
    }
    /* bağlantıyla gelen hazır hesap: ?giris=YYYY-AA-GG&cikis=…&saat=SS:DD&kopek=2&ek=…,…&oran=-5 */
    (function(){
      var u=new URLSearchParams(location.search), tarih=/^\d{4}-\d{2}-\d{2}$/;
      if(tarih.test(u.get('giris')||'')){ q('.c-in').value=u.get('giris'); if(!odeme) q('.c-out').min=u.get('giris'); }
      if(tarih.test(u.get('cikis')||'')){ q('.c-out').value=u.get('cikis'); cikisElle=true; }
      else if(q('.c-in').value) q('.c-out').value=q('.c-in').value;
      if(/^\d{2}:\d{2}$/.test(u.get('saat')||'')) q('.c-time').value=u.get('saat');
      else if(tarih.test(u.get('giris')||'')) q('.c-time').value='12:00';   /* saatsiz eski bağlantılar 12.00 ile hazırlanmıştı */
      var k=parseInt(u.get('kopek'),10); if(k>=1&&k<=10){ n=k; out.textContent=n; }
      (u.get('ek')||'').split(',').filter(function(x){return tarih.test(x)}).forEach(ekGun);
      if(odeme&&/^202[67]$/.test(u.get('tarife')||'')) tarife=u.get('tarife');
      if(tarife==='2027'&&!u.has('hazirla')&&Geceler.eskiMi(kopekAdi,q('.c-in').value)) tarife=null;
      var o=parseInt(u.get('oran'),10);
      if(odeme&&!isNaN(o)&&o%FIYAT.karar.adim===0) oran=Math.min(FIYAT.karar.ust,Math.max(FIYAT.karar.alt,o));
    })();
    /* hazırlama ekranı (/odeme?hazirla) için o anki hesabın bağlantısı */
    root.baglanti=function(){
      var p=new URLSearchParams(), a=q('.c-in').value, b=q('.c-out').value;
      if(!a||!b) return null;
      p.set('giris',a); p.set('cikis',b);
      if(q('.c-time').value) p.set('saat',q('.c-time').value);   /* saat her zaman yazılır */
      if(n>1) p.set('kopek',n);
      var ek=[].map.call(ekListe.querySelectorAll('input'),function(i){return i.value}).filter(Boolean);
      if(a===b&&ek.length) p.set('ek',ek.join(','));
      if(kopekAdi) p.set('kd',kopekAdi);
      if(oran) p.set('oran',oran);
      if(tarife||root.eskiUcret()) p.set('tarife',root.eskiUcret()?'2026':'2027');
      return location.origin+location.pathname+'?'+p.toString().replace(/%2C/g,',').replace(/%3A/g,':');
    };
    calc();
  }
  document.querySelectorAll('[data-calc]').forEach(init);

  /* alttan açılan panel: sayfa yerinden oynamaz */
  var panel=document.getElementById('hesap-panel');
  if(panel){
    var last=null;
    function open(){last=document.activeElement;panel.hidden=false;requestAnimationFrame(function(){panel.classList.add('open')});document.body.style.overflow='hidden';var c=panel.querySelector('.sheet-close');c&&c.focus({preventScroll:true})}
    function close(){panel.classList.remove('open');document.body.style.overflow='';setTimeout(function(){panel.hidden=true},250);if(last)try{last.focus({preventScroll:true})}catch(e){}}
    document.querySelectorAll('[data-open-calc]').forEach(function(b){b.addEventListener('click',function(e){e.preventDefault();open()})});
    panel.querySelectorAll('[data-close-calc]').forEach(function(b){b.addEventListener('click',close)});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!panel.hidden)close()});
    if(location.hash==='#hesapla'){open();history.replaceState(null,'',location.pathname)}
  }
})();
