/* Tanışma formu: gün ve saat seçimi, seçilen gün evde olacak köpekler.
   Gün ve saatler YALNIZ buradan değişir (Mehmet, 28 Ara 2026: "Tanışma görüşmeleri sabah 10 ile 14 arasında").
   Seçilen zaman bir istektir; Mehmet arayıp onaylayınca kesinleşir. */
window.Tanisma=(function(){
  var SAATLER=['10.00','11.00','12.00','13.00'];   /* başlangıç saatleri */
  var GUNLER=[1,2,3,4,5,6,0];                      /* açık günler: 1 pazartesi … 6 cumartesi, 0 pazar */
  var KAPALI=[];                                   /* tek tek kapalı günler: '2027-01-01' gibi */
  var ILERI=21;                                    /* yarından başlayarak kaç gün (betikte TANISMA_ILERI ile aynı) */
  var U='https://script.google.com/macros/s/AKfycbwKtB63l09gq7bLoSmVAFuQLSMHf54G9StF38-EkFIHp2IwLJDZESgdLMna8PoAlIDb/exec?tanisma=';

  var AY=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  var GUN=['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
  function d(iso){return new Date(iso+'T12:00:00Z')}
  function gunYaz(iso){var x=d(iso);return x.getUTCDate()+' '+AY[x.getUTCMonth()]+' '+GUN[x.getUTCDay()]}
  /* talebe yazılan biçim: "4 Ocak 2027 Pazartesi, saat 11.00" (bildirim betiği bunu okur) */
  function yazi(iso,saat){var x=d(iso);return x.getUTCDate()+' '+AY[x.getUTCMonth()]+' '+x.getUTCFullYear()+' '+GUN[x.getUTCDay()]+', saat '+saat}
  /* günler İstanbul'a göre; yurt dışından doldurulsa da kaymaz */
  function gunler(){
    var x=new Date(Date.now()+3*36e5), l=[];
    for(var i=1;i<=ILERI;i++){
      var y=new Date(Date.UTC(x.getUTCFullYear(),x.getUTCMonth(),x.getUTCDate()+i,12)), iso=y.toISOString().slice(0,10);
      if(GUNLER.indexOf(y.getUTCDay())>-1&&KAPALI.indexOf(iso)<0) l.push(iso);
    }
    return l;
  }
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

  var sec=document.getElementById('t-gun'), saatler=document.getElementById('t-saatler'), ev=document.getElementById('t-ev');
  if(sec) gunler().forEach(function(g){var o=document.createElement('option');o.value=g;o.textContent=gunYaz(g);sec.appendChild(o)});
  if(saatler) saatler.innerHTML=SAATLER.map(function(s,i){return '<label><input type="radio" name="tanisma_saat" value="'+s+'"'+(i?'':' required')+'><span>'+s+'</span></label>'}).join('');

  /* bir köpek: çizimi, adı ve bilinen bilgileri; bilinmeyen bilgi yazılmaz */
  function kopek(x,ne){
    var b=ne||[x.cins,x.yas,x.cinsiyet,x.kisir].filter(Boolean).join(' · ');
    var i=(x.ilk||'').split('-'), g=x.gelis>1?x.gelis+'. gelişi'+(i[1]?' · ilk kez '+AY[+i[1]-1]+' '+i[0]:''):'';
    return '<li>'+(window.mckYuz?window.mckYuz(x.ad,x):'')+'<span><b>'+esc(x.ad)+'</b>'+(b?'<small>'+esc(b)+'</small>':'')+(g?'<small>'+esc(g)+'</small>':'')+'</span></li>';
  }
  function liste(l){
    return '<p>'+(l.length?'O gün evde olması beklenen köpekler':'O gün evde misafir köpek görünmüyor')+'</p><ul>'+l.map(function(x){return kopek(x)}).join('')+kopek({ad:'Cedric'},'ev sahibi')+'</ul>';
  }
  /* o günün köpeklerini betikten sorar; bilgi gelmezse null verir */
  function sor(g,cb){
    fetch(U+g).then(function(r){return r.json()}).then(function(v){return v&&v.gun===g&&Array.isArray(v.kopekler)?v.kopekler:null}).catch(function(){return null}).then(cb);
  }
  /* aynı liste başka sayfada (/tanismaya-gelirken/): bilgi gelirse kutuya çizilir, gelmezse kutu gizli kalır */
  function evde(g,kutu){ sor(g,function(l){ if(l){ kutu.innerHTML=liste(l); kutu.hidden=false; } }); }
  var kayit={};
  function goster(g,l){
    if(sec.value!==g) return;      /* bu arada başka gün seçildi */
    if(!l){ev.hidden=true;return}  /* bilgi gelmedi: hiçbir şey söylenmez, form olduğu gibi çalışır */
    ev.innerHTML=liste(l);
    ev.hidden=false;
  }
  function getir(){
    var g=sec.value; ev.hidden=true; if(!g) return;
    if(kayit[g]) return goster(g,kayit[g]);
    sor(g,function(l){ if(l) kayit[g]=l; goster(g,l); });
  }
  if(sec&&ev) sec.addEventListener('change',getir);
  return {yazi:yazi,gunYaz:gunYaz,evde:evde};
})();
