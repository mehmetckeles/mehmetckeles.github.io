/* Talep formları: Google Form'a gider, Drive'daki "Site talepleri" tablosuna düşer.
   Tabloya bağlı "Talep bildirimi" Apps Script'i her yeni talepte e-posta yollar (_bildirim/talep-bildirimi.gs). */
(function(){
  var FORM='https://docs.google.com/forms/d/e/1FAIpQLSdfu0jZr6BJRK3GxRTbwdAbm5t7yUwNxJz2gHfAoy1aWvlW6g/formResponse';
  var ALAN={tur:'entry.1679659265',ad:'entry.1228144126',tel:'entry.1329993373',kopek:'entry.2127242662',tarih:'entry.130478542',ayrinti:'entry.71232531'};
  var ETIKET={semt:'Semt',yas:'Yaşı',cinsiyet:'Cinsiyeti',kisir:'Kısırlaştırıldı mı',iliski:'Diğer köpeklerle',asi:'Aşı ve parazit',alerji:'Alerji',karakter:'Anlatılanlar',konaklama_tarihleri:'Düşünülen konaklama',uygun_zaman:'Tanışma için uygun zaman',degisiklik:'Son görüşmeden beri değişiklik',ilac:'İlaç / özel bakım'};
  function trTarih(v){if(!v)return'';var p=v.split('-');return p[2]+'.'+p[1]+'.'+p[0]}
  function gonder(f){
    var fd=new FormData(f), tur=f.dataset.form==='tanisma'?'Tanışma':'Ön rezervasyon', satir=[];
    Object.keys(ETIKET).forEach(function(k){var v=(fd.get(k)||'').toString().trim(); if(v) satir.push(ETIKET[k]+': '+v)});
    if(fd.get('degisti')==='hayir'||fd.get('b_ayni')==='evet') satir.push(ETIKET.degisiklik+': yok');
    if(f.querySelector('#r-bakim')){var bn=Bakim.satir(); if(bn) satir.push(bn)}
    var ek=fd.getAll('ek_gun').filter(Boolean).map(trTarih);
    var ayniGun=tur!=='Tanışma'&&fd.get('giris')&&fd.get('giris')===fd.get('cikis');
    var tarih=tur==='Tanışma'?(fd.get('tanisma_gun')?Tanisma.yazi(fd.get('tanisma_gun'),fd.get('tanisma_saat')):(fd.get('konaklama_tarihleri')||'')):(ayniGun?('Gündüz: '+[trTarih(fd.get('giris'))].concat(ek).join(', ')):(trTarih(fd.get('giris'))+' → '+trTarih(fd.get('cikis'))));
    if(ayniGun&&ek.length) satir.unshift('Gündüz misafirliği günleri: '+[trTarih(fd.get('giris'))].concat(ek).join(', '));
    /* ailenin gördüğü artış kayıtla birlikte saklanır; ödeme ve aile sayfaları sonradan bunu okur */
    if(tur!=='Tanışma'&&!ayniGun&&fd.get('giris')&&fd.get('cikis')){
      var kn=kacKopek(); if(kn>1) satir.push(kn+' köpek');
      if(geceSayi) satir.push('Gece artışı: '+Geceler.gunler(fd.get('giris'),fd.get('cikis')).map(function(x){return Geceler.artis(geceSayi,x,kn)}).join(','));
    }
    var p=new URLSearchParams();
    p.append(ALAN.tur,tur);
    p.append(ALAN.ad,((fd.get('ad')||'')+' '+(fd.get('soyad')||'')).trim());
    p.append(ALAN.tel,fd.get('telefon')||'');
    p.append(ALAN.kopek,fd.get('kopek')||'');
    p.append(ALAN.tarih,tarih);
    p.append(ALAN.ayrinti,satir.join('\n'));
    /* ?deneme: telefonda denemek için; talep tabloya gitmez */
    if(/[?&]deneme\b/.test(location.search)) return Promise.resolve();
    return fetch(FORM,{method:'POST',mode:'no-cors',body:p});
  }
  /* hesaplayıcıdan gelen tarihler */
  var u=new URLSearchParams(location.search);
  ['giris','cikis'].forEach(function(k){var el=document.querySelector('[name="'+k+'"]'); if(el&&u.get(k)) el.value=u.get(k)});

  /* giriş ve çıkış aynı günse: gündüz misafirliği, birden çok gün eklenebilir */
  var gIn=document.querySelector('[name="giris"]'), gOut=document.querySelector('[name="cikis"]'), kutu=document.getElementById('r-gunduz');
  /* ?tur=gunduz: yalnız getirilecek gün sorulur, alınacak gün aynı gün sayılır */
  var gunduzModu=u.get('tur')==='gunduz'&&gIn&&gOut&&kutu;
  if(gunduzModu){
    var alan=gOut.closest('.field'); alan.hidden=true; gOut.required=false;
    gIn.closest('.field').classList.add('full');
    var lbl=document.querySelector('label[for="'+gIn.id+'"]'); if(lbl) lbl.innerHTML='Getireceğiniz gün <em>*</em>';
    var ip=kutu.querySelector('.hint'); if(ip) ip.textContent='Köpeğiniz akşam evine dönüyor. Başka günler de gelecekse buraya ekleyebilirsiniz.';
  }
  (function(){
    if(!gIn||!gOut) return;
    var t=new Date(), bugun=t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
    gIn.min=bugun; gOut.min=gIn.value||bugun;
    var elle=!!gOut.value;
    function ayarla(){ if(!gIn.value) return; gOut.min=gIn.value; if(gunduzModu||!elle||!gOut.value||gOut.value<gIn.value){gOut.value=gIn.value;gOut.dispatchEvent(new Event('change'));} }
    gIn.addEventListener('change',ayarla); gIn.addEventListener('input',ayarla);
    gOut.addEventListener('input',function(){ if(gOut.value) elle=true; });
  })();
  if(gIn&&gOut&&kutu){
    var liste=document.getElementById('r-ekgunler');
    function bak(){kutu.hidden=gunduzModu?false:!(gIn.value&&gIn.value===gOut.value)}
    gIn.addEventListener('change',bak);gOut.addEventListener('change',bak);gIn.addEventListener('input',bak);gOut.addEventListener('input',bak);bak();
    function ekle(deger){
      if(liste.children.length>=14) return;
      var r=document.createElement('div'); r.className='ek-gun';
      r.innerHTML='<input type="date" name="ek_gun" aria-label="Ek gün" min="'+gIn.min+'"><button type="button" aria-label="Bu günü çıkar">Çıkar</button>';
      r.querySelector('button').addEventListener('click',function(){r.remove()});
      liste.appendChild(r);
      if(deger) r.querySelector('input').value=deger; else r.querySelector('input').focus({preventScroll:true});
    }
    document.getElementById('r-ekle').addEventListener('click',function(){ekle()});
    (u.get('ek')||'').split(',').filter(function(x){return /^\d{4}-\d{2}-\d{2}$/.test(x)}).forEach(ekle);
  }

  /* seçilen gecelerde ev doluysa (en çok 8 köpek) ön rezervasyon alınmaz; bilgi gelmezse form olduğu gibi çalışır */
  var yerKutu=document.getElementById('r-yer'), geceSayi=null;
  /* köpek sayısı: hesaplayıcıdan geldiyse o, yoksa "Pamuk ve Boncuk" gibi yazılmış iki ad */
  function kacKopek(){ var h=parseInt(u.get('kopek'),10)||1; return Math.max(h,/ ve /.test(kopekAdi(document.querySelector('[name="kopek"]').value))?2:1); }
  function yerYok(){
    if(!yerKutu||!gIn.value||!gOut.value||gIn.value>=gOut.value) return false;
    return !Geceler.yerVar(geceSayi,gIn.value,gOut.value,kacKopek());
  }
  function yerBak(){ var y=yerYok(); yerKutu.hidden=!y; yerKutu.textContent=y?Geceler.YER_YOK:''; }
  if(yerKutu&&window.Geceler&&gIn&&gOut){
    [gIn,gOut,document.querySelector('[name="kopek"]')].forEach(function(el){el.addEventListener('change',yerBak);el.addEventListener('input',yerBak)});
    Geceler.getir(function(v){geceSayi=v;yerBak()});
  }

  /* "değişen bir şey var mı?": Evet seçilirse ne değiştiği sorulur */
  document.querySelectorAll('input[name="degisti"]').forEach(function(r){
    r.addEventListener('change',function(){
      var alan=document.getElementById('r-degisim-alan'), t=document.getElementById('r-degisim'); if(!alan) return;
      var evet=r.form.querySelector('input[name="degisti"]:checked').value==='evet';
      alan.hidden=!evet; t.required=evet; if(evet) t.focus({preventScroll:true});
    });
  });

  /* tanıyan aileler: iletişim ve köpek bilgisi yalnızca bu cihazda saklanır, bir dahaki formda hazır gelir */
  var ANAHTAR='mck-aile', KAYIT_ALAN=['ad','soyad','telefon','kopek'];
  function oku(){try{return JSON.parse(localStorage.getItem(ANAHTAR)||'null')}catch(e){return null}}
  function yaz(f){
    var kutu=f.querySelector('#r-hatirla'); if(!kutu) return;
    try{
      if(!kutu.checked){localStorage.removeItem(ANAHTAR);return}
      var o={}; KAYIT_ALAN.forEach(function(k){var el=f.querySelector('[name="'+k+'"]'); if(el) o[k]=el.value.trim()});
      localStorage.setItem(ANAHTAR,JSON.stringify(o));
    }catch(e){}
  }
  (function(){
    var f=document.querySelector('form[data-form="rezervasyon"]'), kart=document.getElementById('r-tanidik'); if(!f||!kart) return;
    var o=oku(); if(!o||!o.ad||!o.telefon||!o.kopek) return;
    KAYIT_ALAN.forEach(function(k){var el=f.querySelector('[name="'+k+'"]'); if(el&&o[k]&&!el.value) el.value=o[k]});
    var kisi=document.getElementById('r-kisi'), kopekAlan=f.querySelector('[name="kopek"]').closest('.field');
    var ozet=document.getElementById('r-ozet');
    ozet.textContent='';
    [((o.ad||'')+' '+(o.soyad||'')).trim(), o.telefon+' · '+o.kopek].forEach(function(t){var sp=document.createElement('span'); sp.textContent=t; ozet.appendChild(sp)});
    kart.hidden=false; kisi.hidden=true; kopekAlan.hidden=true;
    document.getElementById('r-degistir').addEventListener('click',function(){kart.hidden=true; kisi.hidden=false; kopekAlan.hidden=false; f.querySelector('[name="ad"]').focus({preventScroll:true})});
  })();

  /* bakım notları: köpeğin notu bu cihazda kayıtlıysa "Son görüşmemizden bu yana…" sorusunun yerini "Bakım notları aynı mı?" alır */
  (function(){
    var el=document.getElementById('r-bakim'); if(!el) return;
    var k=document.querySelector('[name="kopek"]'), bilgi=document.getElementById('r-bilgi');
    function uygula(){
      var v=Bakim.kayitli(); bilgi.hidden=v;
      bilgi.querySelectorAll('[name="degisti"]').forEach(function(r){r.required=!v&&r.value==='hayir'; if(v) r.checked=false});
      document.getElementById('r-bakim-no').textContent=v?'03':'04';
    }
    Bakim.kur(el,k.value); uygula();
    k.addEventListener('change',function(){Bakim.kopek(k.value); uygula()});
  })();

  /* Teşekkür ekranı (ön rezervasyon): seçilen günler görünür, misafir onları
     takvimine, WhatsApp'ta kendine ya da e-postayla kaydedebilir. Hiçbir şey sunucuya gitmez. */
  var AY=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  var GUN=['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
  function gunYaz(x){var d=new Date(x+'T12:00');return d.getDate()+' '+AY[d.getMonth()]+', '+GUN[d.getDay()]}
  function sonraki(x){var d=new Date(x+'T12:00');d.setDate(d.getDate()+1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
  function geceSay(a,b){return Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5)}
  /* "Pamuk, golden" ya da "Pamuk (malti)" → "Pamuk"; "Pamuk ve Boncuk" olduğu gibi kalır */
  function kopekAdi(v){
    v=(v||'').trim(); if(!v) return '';
    var ve=v.match(/^([^\s,(\/]+) ve ([^\s,(\/]+)/i); if(ve) return ve[1]+' ve '+ve[2];
    return v.split(/[,(\/;]| - | – /)[0].trim().split(/\s+/)[0];
  }
  function ozetle(f){
    var fd=new FormData(f), giris=fd.get('giris')||'', cikis=fd.get('cikis')||giris;
    if(!giris) return null;
    var gunduz=giris===cikis, gunler=[giris];
    if(gunduz){
      fd.getAll('ek_gun').filter(Boolean).forEach(function(x){if(gunler.indexOf(x)<0) gunler.push(x)});
      gunler.sort();
    }
    return {gunduz:gunduz, gunler:gunler, giris:giris, cikis:cikis, kopek:kopekAdi(fd.get('kopek')), tel:(fd.get('telefon')||'').toString()};
  }
  /* misafirin kendine kaydettiği her şeyin altındaki kişisel not ve iletişim bilgileri */
  function not(o){
    var kim=o.kopek?o.kopek+' için':'Köpeğiniz için';
    return [kim+' talebiniz bize ulaştı. '+(o.gunduz?'Günleri':'Tarihleri')+' kontrol edip sizi arayacağız. Bu arada bir şey değişirse yazmanız yeterli.',
      '','Görüşmek üzere,','',
      'Mehmet Cihat Keleş','Hokairi Köpek Evi · Ataşehir, İstanbul','Telefon ve WhatsApp: 0505 280 64 48','Instagram: @ikinciev.cihat','mehmetcihatkeles.com'].join('\n');
  }
  function metin(o){
    var ad=o.kopek||'Köpeğiniz', s=[];
    if(o.gunduz){
      s.push(ad+' · gündüz misafirliği');
      o.gunler.forEach(function(g){s.push(gunYaz(g))});
    } else {
      s.push(ad+' · konaklama');
      s.push('Bırakacağınız gün: '+gunYaz(o.giris));
      s.push('Alacağınız gün: '+gunYaz(o.cikis));
      s.push(geceSay(o.giris,o.cikis)+' gece');
    }
    s.push('');
    s.push(not(o));
    return s.join('\n');
  }
  function icsKacis(t){return t.replace(/\\/g,'\\\\').replace(/;/g,'\;').replace(/,/g,'\\,').replace(/\n/g,'\\n')}
  function kayitlar(o){
    var ad=o.kopek||'Köpeğiniz', n=not(o);
    if(o.gunduz) return o.gunler.map(function(g){return {bas:g, son:sonraki(g), baslik:ad+' · gündüz misafirliği', not:n}});
    return [{bas:o.giris, son:sonraki(o.cikis), baslik:ad+' · konaklama ('+geceSay(o.giris,o.cikis)+' gece)', not:'Bırakacağınız gün: '+gunYaz(o.giris)+'\nAlacağınız gün: '+gunYaz(o.cikis)+'\n\n'+n}];
  }
  function ics(o){
    var simdi=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,''), r=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//mehmetcihatkeles.com//on-rezervasyon//TR','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
    kayitlar(o).forEach(function(k,i){
      r.push('BEGIN:VEVENT','UID:'+k.bas.replace(/-/g,'')+'-'+i+'-'+Math.random().toString(36).slice(2,10)+'@mehmetcihatkeles.com','DTSTAMP:'+simdi,
        'DTSTART;VALUE=DATE:'+k.bas.replace(/-/g,''),'DTEND;VALUE=DATE:'+k.son.replace(/-/g,''),
        'SUMMARY:'+icsKacis(k.baslik),'DESCRIPTION:'+icsKacis(k.not),'LOCATION:Ataşehir\\, İstanbul','STATUS:TENTATIVE','TRANSP:TRANSPARENT','END:VEVENT');
    });
    r.push('END:VCALENDAR'); return r.join('\r\n');
  }
  function googleBag(k){
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(k.baslik)+'&dates='+k.bas.replace(/-/g,'')+'/'+k.son.replace(/-/g,'')+'&details='+encodeURIComponent(k.not)+'&location='+encodeURIComponent('Ataşehir, İstanbul');
  }
  function waNo(t){
    var d=(t||'').replace(/\D/g,'');
    if(/^05\d{9}$/.test(d)) return '9'+d; if(/^5\d{9}$/.test(d)) return '90'+d; if(/^905\d{9}$/.test(d)) return d;
    return '';
  }
  function tesekkurGoster(o){
    var kutu=document.getElementById('t-secilen'); if(!kutu||!o) return;
    var ul=document.getElementById('t-gunler'); ul.textContent='';
    function satir(ust,g){var li=document.createElement('li'); li.textContent=gunYaz(g).replace(/, .*/,''); var sm=document.createElement('small'); sm.textContent=(ust?ust+' · ':'')+GUN[new Date(g+'T12:00').getDay()]; li.appendChild(sm); ul.appendChild(li)}
    if(o.gunduz){
      o.gunler.forEach(function(g){satir('',g)});
      document.getElementById('t-baslik').textContent=(o.kopek?o.kopek+' için ':'')+(o.gunler.length>1?'seçtiğiniz günler':'seçtiğiniz gün');
      document.getElementById('t-sure').textContent=o.gunler.length+' gün · gündüz misafirliği';
    } else {
      satir('Bırakış',o.giris); satir('Alış',o.cikis);
      document.getElementById('t-baslik').textContent=(o.kopek?o.kopek+' için ':'')+'seçtiğiniz tarihler';
      document.getElementById('t-sure').textContent=geceSay(o.giris,o.cikis)+' gece · konaklama';
      document.getElementById('t-soru').textContent='Bu tarihleri nereye kaydedelim?';
    }
    kutu.hidden=false;
    /* teşekkür ekranında formun başlığı ve giriş yazısı kalkar */
    ['.form-page h1','.form-page .lead'].forEach(function(c){var el=document.querySelector(c); if(el) el.hidden=true});
    var m=metin(o), konu=(o.kopek||'Köpeğim')+' · ön rezervasyon '+(o.gunduz?'günleri':'tarihleri');
    var no=waNo(o.tel);
    document.getElementById('t-wa').href='https://wa.me/'+no+'?text='+encodeURIComponent(m);
    document.getElementById('t-eposta').href='mailto:?subject='+encodeURIComponent(konu)+'&body='+encodeURIComponent(m);
    var ua=navigator.userAgent, android=/Android/i.test(ua), iosDisi=/CriOS|FxiOS|EdgiOS|Instagram|FBAN|FBAV/i.test(ua);
    var takvim=document.getElementById('t-takvim'), gday=document.getElementById('t-gday');
    var veri='data:text/calendar;charset=utf-8,'+encodeURIComponent(ics(o));
    takvim.onclick=function(){
      if(android||iosDisi){
        /* Android'de Google Takvim .ics dosyasını açmaz, Instagram'ın ve Chrome'un iPhone tarayıcısı da indirmez: her gün için ayrı "ekle" bağlantısı */
        gday.textContent='';
        kayitlar(o).forEach(function(k){
          var a=document.createElement('a'); a.href=googleBag(k); a.target='_blank'; a.rel='noopener';
          a.textContent=o.gunduz?gunYaz(k.bas):(gunYaz(o.giris)+' – '+gunYaz(o.cikis));
          var i=document.createElement('i'); i.textContent='Ekle +'; a.appendChild(i);
          a.addEventListener('click',function(){a.querySelector('i').textContent='Eklendi ✓'});
          gday.appendChild(a);
        });
        var dosya=document.createElement('a'); dosya.href=veri; dosya.download='on-rezervasyon.ics';
        dosya.textContent='Hepsini dosya olarak indir'; var di=document.createElement('i'); di.textContent='.ics'; dosya.appendChild(di);
        gday.appendChild(dosya);
        gday.hidden=!gday.hidden;
      } else {
        /* iPhone, iPad ve bilgisayar: tek dosya, takvim uygulaması "Tümünü ekle" der */
        var a=document.createElement('a'); a.href=veri; a.download='on-rezervasyon.ics'; document.body.appendChild(a); a.click(); a.remove();
      }
    };
    document.getElementById('t-kaydet').hidden=false;
  }

  document.querySelectorAll('form[data-form]').forEach(function(f){
    f.addEventListener('submit',function(e){
      e.preventDefault();
      f.querySelectorAll('.field').forEach(function(x){x.classList.remove('bad')});
      var bad=[].slice.call(f.querySelectorAll('[required]')).filter(function(el){
        if(el.type==='radio') return !f.querySelector('input[name="'+el.name+'"]:checked');
        return !el.value.trim();});
      var warn=f.querySelector('.warn');
      if(bad.length){
        bad.forEach(function(el){el.closest('.field').classList.add('bad')});
        warn.hidden=false;
        warn.textContent=bad.length===1?'Bir soru eksik kaldı; işaretli soruya bakar mısınız?':bad.length+' soru eksik kaldı; işaretli sorulara bakar mısınız?';
        return;
      }
      if(f.dataset.form==='rezervasyon'&&yerYok()){warn.hidden=false;warn.textContent=Geceler.YER_YOK;return}
      warn.hidden=true;
      var btn=f.querySelector('button[type=submit]'); btn.disabled=true;
      var ozet=f.dataset.form==='rezervasyon'?ozetle(f):null;
      gonder(f).then(function(){
        yaz(f);
        if(f.querySelector('#r-bakim')){
          var vardi=Bakim.kayitli();
          document.getElementById('t-bakim').textContent=Bakim.oku()&&!vardi?' Bakım notlarınızı da aldık, bir dahaki sefere yeniden yazmanız gerekmeyecek.':Bakim.sonra()?' Bakım notlarını, gelmeden önce göndereceğimiz hatırlatmada yazabilirsiniz.':'';
          var h=document.getElementById('r-hatirla'); if(!h.checked) document.getElementById('t-bakim').textContent=Bakim.oku()?' Bakım notlarınızı da aldık.':document.getElementById('t-bakim').textContent;
          Bakim.sakla(f.querySelector('[name="kopek"]').value,h.checked);
        }
        if(ozet) tesekkurGoster(ozet);
        var tz=document.getElementById('t-secilen-zaman');
        if(tz&&f.tanisma_gun){
          tz.querySelector('b').textContent=Tanisma.gunYaz(f.tanisma_gun.value)+', saat '+f.tanisma_saat.value;
          tz.nextElementSibling.textContent='Sizi arayıp günü ve saati kesinleştireceğiz.'; tz.hidden=false;
        }
        f.hidden=true;
        var ok=document.getElementById('tesekkur'); ok.hidden=false;
        window.scrollTo(0,0);
      }).catch(function(){
        btn.disabled=false; warn.hidden=false;
        warn.textContent='Gönderilemedi; bağlantıda bir sorun olmuş olabilir. Biraz sonra yeniden deneyebilir ya da WhatsApp\'tan yazabilirsiniz: 0505 280 64 48';
      });
    });
  });
})();
