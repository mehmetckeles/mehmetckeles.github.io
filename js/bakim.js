/* Bakım notları: ön rezervasyon formunun ve /gelirken/ sayfasının ortak bölümü.
   Aile dokunarak seçer, hazır yazısını yapıştırır ya da sonraya bırakır; hiçbir soru zorunlu değildir.
   Notlar talebin ayrıntısıyla "Site talepleri" tablosuna gider; hatırlama yalnız ailenin cihazında ('mck-bakim', köpeğin adına göre).
   Tabloya giden satırda "aktarıldı" kelimesi bilerek var: bildirim betiği takvim açıklamasından köpeğin rengini okurken
   bu kelimenin geçtiği satırı atlar; yoksa nottaki "sarı torba" köpeğin sitedeki rengini değiştirir. Not bu yüzden tek satırdır. */
window.Bakim=(function(){
  var ANAHTAR='mck-bakim', kutu, liste=null, kopek='';
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function kimlik(ad){return (ad||'').trim().split(/[,(\/;]| - | – /)[0].trim().toLocaleLowerCase('tr-TR')}
  function hepsi(){try{return JSON.parse(localStorage.getItem(ANAHTAR)||'{}')||{}}catch(e){return {}}}
  function sec(ad,tip,ops){return '<div class="choices">'+ops.map(function(o){return '<label><input type="'+tip+'" name="b_'+ad+'" value="'+esc(o)+'"><span>'+esc(o)+'</span></label>'}).join('')+'</div>'}
  function alan(et,ic,id){return '<div class="field full"'+(id?' id="'+id+'" hidden':'')+'><span class="lbl">'+et+'</span>'+ic+'</div>'}
  function yazi(ad,et,ip){return '<textarea name="b_'+ad+'" aria-label="'+et+'" placeholder="'+(ip||'')+'"></textarea>'}
  function q(s){return kutu.querySelector(s)}
  function deger(ad){var e=q('[name="b_'+ad+'"]:checked')||q('textarea[name="b_'+ad+'"],input[type=text][name="b_'+ad+'"],input[type=time][name="b_'+ad+'"]');return e?e.value.trim():''}
  function goster(id,x){var e=kutu.querySelector('#'+id);if(e)e.hidden=!x}
  var OGUN={'1':['Öğün'],'2':['Sabah','Akşam'],'3':['Sabah','Öğle','Akşam']};

  function ilk(){
    kutu.innerHTML='<p class="bk-giris">Evdeki düzeni burada da sürsün. Bir kez yazmanız yeterli, sonraki gelişinde hazır olacak.</p>'+
      sec('yol','radio',['Dokunarak seçeyim','Yazım hazır, yapıştırayım'].concat(kutu.dataset.sonra==='yok'?[]:['Sonra yazayım']))+
      '<div class="form-grid" id="bk-dokun" hidden>'+
      alan('Günde kaç öğün yiyor?',sec('ogun','radio',['1','2','3'])+'<div class="bk-saat" id="bk-saat"></div>')+
      alan('Maması dışında bir şey yiyebilir mi?',sec('disi','radio',['Yemesin','Ödülünü getireceğiz','Yiyebilir']))+
      alan('Kullandığı ilaç var mı?',sec('ilac','radio',['Yok','Var, yazayım'])+'<div id="bk-ilac" hidden>'+yazi('ilacNe','İlacı','Adı, dozu ve saati')+'</div>')+
      alan('Alerjisi ya da dokunan bir şey var mı?',sec('alerji','radio',['Yok','Var, yazayım'])+'<div id="bk-alerji" hidden>'+yazi('alerjiNe','Alerjisi','Neye, nasıl tepki veriyor?')+'</div>')+
      alan('Nelerden çekinir?',sec('korku','checkbox',['Yüksek ses','Havai fişek','Gök gürültüsü','Elektrikli süpürge','Yabancı insanlar','Yalnız kalmak']))+
      alan('Veterineri kim?','<input type="text" name="b_vet" aria-label="Veterineri" placeholder="Adı ve telefonu" autocomplete="off">')+
      alan('Eklemek istediğiniz bir şey',yazi('ek','Eklemek istediğiniz bir şey'))+'</div>'+
      '<div class="field full" id="bk-yapistir" hidden>'+yazi('metin','Bakım notunuz','Notunuzu buraya yapıştırın.')+'</div>';
  }
  function tekrar(){
    kutu.innerHTML='<div class="field full"><span class="lbl">Bakım notları aynı mı?</span>'+
      '<div class="choices"><label><input type="radio" name="b_ayni" value="evet" required><span>Evet, aynı</span></label><label><input type="radio" name="b_ayni" value="hayir"><span>Değişen var</span></label></div></div>'+
      '<dl class="bk-kart">'+liste.map(function(x,i){return '<div><dt>'+esc(x[0])+'</dt><dd>'+esc(x[1])+'</dd><textarea data-i="'+i+'" aria-label="'+esc(x[0])+'" hidden>'+esc(x[1])+'</textarea></div>'}).join('')+'</dl>'+
      '<div class="field full" id="bk-ek" hidden><span class="lbl">Eklemek istediğiniz bir şey</span>'+yazi('ek','Eklemek istediğiniz bir şey')+'</div>';
  }
  function degisti(e){
    var n=e.target.name;
    if(n==='b_yol'){goster('bk-dokun',e.target.value==='Dokunarak seçeyim');goster('bk-yapistir',e.target.value==='Yazım hazır, yapıştırayım')}
    if(n==='b_ogun') q('#bk-saat').innerHTML=OGUN[e.target.value].map(function(x,i){return '<label>'+x+'<input type="time" name="b_s'+i+'"></label>'}).join('');
    if(n==='b_ilac') goster('bk-ilac',e.target.value!=='Yok');
    if(n==='b_alerji') goster('bk-alerji',e.target.value!=='Yok');
    if(n==='b_ayni'){var d=e.target.value==='hayir';kutu.querySelectorAll('.bk-kart dd').forEach(function(x){x.hidden=d});kutu.querySelectorAll('.bk-kart textarea').forEach(function(x){x.hidden=!d});goster('bk-ek',d)}
  }
  /* [[başlık, metin], …] ya da null */
  function oku(){
    var r=[]; function k(a,b){if(b)r.push([a,b])}
    if(liste){
      if(deger('ayni')!=='hayir') return liste;
      kutu.querySelectorAll('.bk-kart textarea').forEach(function(t){k(liste[+t.dataset.i][0],t.value.trim())});
      k('Eklediğiniz',deger('ek')); return r.length?r:null;
    }
    var yol=deger('yol');
    if(yol==='Yazım hazır, yapıştırayım'){k('Bakım notunuz',deger('metin'));return r.length?r:null}
    if(yol!=='Dokunarak seçeyim') return null;
    var o=deger('ogun');
    if(o){var s=OGUN[o].map(function(x,i){var v=deger('s'+i);return v?x+' '+v.replace(':','.'):''}).filter(Boolean);k('Mama','Günde '+o+' öğün.'+(s.length?' '+s.join(', ')+'.':''))}
    k('Maması dışında',deger('disi'));
    ['ilac:İlacı','alerji:Alerjisi'].forEach(function(x){x=x.split(':');var v=deger(x[0]);k(x[1],v==='Var, yazayım'?(deger(x[0]+'Ne')||'Var'):v)});
    k('Çekindikleri',[].map.call(kutu.querySelectorAll('[name="b_korku"]:checked'),function(e){return e.value}).join(', '));
    k('Veterineri',deger('vet')); k('Eklediğiniz',deger('ek'));
    return r.length?r:null;
  }
  return {
    kur:function(el,ad){kutu=el;el.addEventListener('change',degisti);this.kopek(ad)},
    /* köpek değişince o köpeğin kayıtlı notu gelir; kayıtlıysa true */
    kopek:function(ad){var y=kimlik(ad),l=y&&hepsi()[y]||null; if(kutu.firstChild&&y===kopek) return !!liste; var ayni=kutu.firstChild&&!l&&!liste; kopek=y; liste=l; if(!ayni){if(l)tekrar();else ilk()} return !!l},
    kayitli:function(){return !!liste}, oku:oku,
    ayni:function(){return !!liste&&deger('ayni')==='evet'},
    sonra:function(){return deger('yol')==='Sonra yazayım'},
    satir:function(){var n=oku(); return n?'Bakım notları (aileden aktarıldı): '+n.map(function(x){return x[0]+': '+x[1].replace(/\s*\n+\s*/g,' / ')}).join(' • '):''},
    sakla:function(ad,x){try{var h=hepsi(),y=kimlik(ad),n=oku(); if(!y) return; if(!x) delete h[y]; else if(n) h[y]=n; else return; if(Object.keys(h).length) localStorage.setItem(ANAHTAR,JSON.stringify(h)); else localStorage.removeItem(ANAHTAR)}catch(e){}}
  };
})();
