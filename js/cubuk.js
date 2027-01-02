/* Ücret görüşü çubuğunun tutamağı: evin köpeği Cedric (çizim js/misafir.js'teki). Mehmet, 2 Oca 2027: söz yok, anlamı yüz verir.
   Sağa (fazla) çekildikçe şaşırır, sola (düşük) çekildikçe sevinir, en solda alkışlar, en sağda patisini kalbine koyar. Yalnız görüntüdür; değeri okur, hiçbir şey göndermez. */
window.cedricCubuk=function(cubuk){
  var durgun=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var alan=document.createElement('div'); alan.className='cubuk-alan'; cubuk.parentNode.insertBefore(alan,cubuk); alan.appendChild(cubuk);
  var K='#151515', pati=function(c){ return '<g class="'+c+'"><path d="M-6 6 Q-7 -7 0 -7 Q7 -7 6 6 Q5 11 0 11 Q-5 11 -6 6Z" fill="#FFFDF9" stroke="#CDBFA9" stroke-width="1.2"/><path d="M-2.3 -6.4 V-2.8 M2.3 -6.4 V-2.8" stroke="#CDBFA9" stroke-width="1.2" stroke-linecap="round"/></g>'; };
  var goz=function(x){ return '<g class="goz"><circle cx="'+x+'" cy="30.5" r="3.1" fill="#3A2418"/><circle cx="'+x+'" cy="30.5" r="2" fill="#0E0B0A"/><circle cx="'+(x+1)+'" cy="29.4" r="1" fill="#fff"/></g>'; };
  var d=document.createElement('div'); d.className='cedric'; d.setAttribute('aria-hidden','true');
  d.innerHTML='<svg viewBox="-4 -2 72 72"><g class="bas">'
   +'<path d="M14 43 Q10 51 13 58 L18 56 L21 62 L27 59 L32 64 L37 59 L43 62 L46 56 L51 58 Q54 51 50 43Z" fill="#EFE7DA"/>'
   +'<g class="kulak"><path d="M13 27 Q10 10 14 3 Q23 7 29 16Z" fill="#FBF8F2"/><path d="M15.5 21 Q14 12 15.8 7.5 Q21 11 24.5 16Z" fill="#E9B9AE"/></g>'
   +'<g class="kulak"><path d="M51 27 Q54 10 50 3 Q41 7 35 16Z" fill="#FBF8F2"/><path d="M48.5 21 Q50 12 48.2 7.5 Q43 11 39.5 16Z" fill="#E9B9AE"/></g>'
   +'<path d="M32 12 Q45 12 50 23 Q53 29 52 35 L56 39 L51.5 41 L53 46 L47.5 46.5 Q42 53 32 53 Q22 53 16.5 46.5 L11 46 L12.5 41 L8 39 L12 35 Q11 29 14 23 Q19 12 32 12Z" fill="#FFFDF9"/>'
   +'<path d="M28 13 Q30 19 29 23 M32 12.5 Q32.5 18 32 21 M36 13 Q35 18 35.5 22" stroke="#E2D9CB" stroke-width="1.1" fill="none" stroke-linecap="round"/>'
   +'<g class="yanak" fill="#F4A3A0"><ellipse cx="17.8" cy="37.5" rx="3.6" ry="2.5"/><ellipse cx="46.2" cy="37.5" rx="3.6" ry="2.5"/></g>'
   +'<path d="M32 33 Q40 33 42 41 Q42 49 32 49.5 Q22 49 22 41 Q24 33 32 33Z" fill="#F1E8DA"/>'
   +goz(24)+goz(40)
   +'<path class="gulen" d="M19.8 32 Q24 26 28.2 32 M35.8 32 Q40 26 44.2 32" stroke="#1A1512" stroke-width="2" fill="none" stroke-linecap="round"/>'
   +'<path class="yumuk" opacity="0" d="M20.4 30.4 Q24 33.8 27.6 30.4 M36.4 30.4 Q40 33.8 43.6 30.4" stroke="#1A1512" stroke-width="1.8" fill="none" stroke-linecap="round"/>'
   +'<path class="kas" d="M20.5 25.5 Q23.5 23 26.5 24.6 M37.5 24.6 Q40.5 23 43.5 25.5" stroke="#8C7B69" stroke-width="1.5" fill="none" stroke-linecap="round"/>'
   +'<path class="agiz" fill="#6E2530"/><path class="dil" fill="#E86A7A"/>'
   +'<path class="dudak" stroke="#1A1512" stroke-width="1.2" fill="none" stroke-linecap="round"/>'
   +'<ellipse class="o" cx="32" cy="45.6" fill="#6E2530"/>'
   +'<ellipse cx="32" cy="37.8" rx="3.9" ry="2.9" fill="#1A1512"/></g>'
   +pati('pati')+pati('pati')+'</svg>';
  alan.appendChild(d); cubuk.classList.add('canli');
  var $=function(s){ return d.querySelectorAll(s) }, bas=$('.bas')[0], kulak=$('.kulak'), gz=$('.goz'), gulen=$('.gulen')[0], yumuk=$('.yumuk')[0], kas=$('.kas')[0], yanak=$('.yanak')[0], agiz=$('.agiz')[0], dil=$('.dil')[0], dudak=$('.dudak')[0], o=$('.o')[0], pt=$('.pati');
  var ara=function(x,a,b){ return Math.max(0,Math.min(1,(x-a)/(b-a))) }, T=function(e,s){ e.setAttribute('transform',s) }, O=function(e,v){ e.setAttribute('opacity',v.toFixed(2)) };
  var hedef=0, m=0, hiz=0, el=0, sonM=0, pati_=0, alkis=0, kirp=0, q=0, geldi=0, cerceve=0, son=0;
  function ciz(t){
    /* q: en sağda şaşkınlık yumuşar, baş eğilir, göz bir kez usulca kapanıp açılır, pati kalbe gider */
    var s=Math.max(0,m)*(1-.6*q), h=Math.max(0,-m), egil=geldi?ara(t-geldi,750,1150)*(1-ara(t-geldi,1750,2150))*q:0, kapa=Math.max(ara(h,.2,.36),egil), kr=kirp?Math.abs(Math.cos(Math.min(1,(t-kirp)/170)*Math.PI)):1;
    var vur=alkis?Math.abs(Math.sin((t-alkis)/1000*Math.PI*3.2)):0;
    T(bas,'translate(0 '+(-1.5*s-(alkis?2.2*vur:0)+2.6*egil).toFixed(2)+') rotate('+(9*ara(s,.25,1)+el).toFixed(2)+' 32 48)');
    [-1,1].forEach(function(y,i){ T(kulak[i],'translate('+(32+y*11.5)+' 24) rotate('+(y*(24*h-5*s)).toFixed(2)+') scale('+(1+.06*s).toFixed(3)+' '+(1+.2*s-.1*h).toFixed(3)+') translate('+(-32-y*11.5)+' -24)');
      var x=32+y*8, b=1+.5*s; T(gz[i],'translate('+x+' '+(30.5-.5*s)+') scale('+b.toFixed(3)+' '+(b*Math.max(.08,(1-kapa)*kr)).toFixed(3)+') translate('+(-x)+' -30.5)'); O(gz[i],1-ara(kapa,.4,.75)); });
    O(gulen,egil?0:ara(kapa,.35,.75)); O(yumuk,ara(egil,.35,.75)); O(kas,ara(s,.15,.6)); T(kas,'translate(0 '+(1-5*s).toFixed(2)+')'); O(yanak,.75*h);
    /* ağız: gülüş genişler ya da küçük bir "o" olur */
    h=Math.max(h,.26*q); var g=ara(s,.12,.5)*(1-ara(q,.1,.7)), w=4+3.2*h, y=45-1.6*h, dp=8.5*h, dw=2.2+1.6*h;
    dudak.setAttribute('d','M32 40.5 Q32 '+(44-.6*h)+' '+(32-w)+' '+y+' M32 40.5 Q32 '+(44-.6*h)+' '+(32+w)+' '+y); O(dudak,1-g);
    agiz.setAttribute('d','M'+(32-w+.6)+' '+(y-.1)+' Q32 '+(y-1.6*h)+' '+(32+w-.6)+' '+(y-.1)+' Q'+(32+w-1)+' '+(y+dp)+' 32 '+(y+dp)+' Q'+(32-w+1)+' '+(y+dp)+' '+(32-w+.6)+' '+(y-.1)+'Z'); O(agiz,ara(h,.08,.25));
    dil.setAttribute('d','M'+(32-dw)+' '+(y+.3*dp)+' Q32 '+(51.5+5*h)+' '+(32+dw)+' '+(y+.3*dp)+'Z'); O(dil,(1-g)*(1-q));
    o.setAttribute('rx',(1.2+2*s).toFixed(2)); o.setAttribute('ry',(1+3*s).toFixed(2)); O(o,g);
    [-1,1].forEach(function(yn,i){ T(pt[i],'translate('+(32+yn*(alkis?7+8*(1-vur):7)).toFixed(2)+' '+(62+22*(1-pati_)).toFixed(2)+') rotate('+(yn*(alkis?4+14*(1-vur):4)).toFixed(1)+')'); O(pt[i],ara(pati_,0,.3)); });
    if(q>.01){ T(pt[1],'translate('+(45-8.5*q).toFixed(2)+' '+(78-16*q).toFixed(2)+') rotate('+(-52*q).toFixed(1)+')'); O(pt[1],ara(q,0,.3)); }
  }
  function adim(t){
    var dt=Math.min(.032,(t-son)/1000||.016); son=t; cerceve=0;
    hiz+=((hedef-m)*260-hiz*22)*dt; m+=hiz*dt; el+=(Math.max(-14,Math.min(14,hiz*2.4))-el)*Math.min(1,dt*12);
    var p=hedef<=-.9?1:0; pati_+=(p-pati_)*Math.min(1,dt*14);
    var u=hedef>=.9&&geldi&&t-geldi>700?1:0; q+=(u-q)*Math.min(1,dt*(u?6:16));
    if(alkis&&(t-alkis>1900||!p)) alkis=0;
    if(kirp&&t-kirp>170) kirp=0;
    ciz(t);
    if(alkis||kirp||Math.abs(hedef-m)>.002||Math.abs(hiz)>.01||Math.abs(el)>.05||Math.abs(p-pati_)>.01||Math.abs(u-q)>.01||(geldi&&t-geldi<2300)) iste(); 
  }
  function iste(){ if(!cerceve) cerceve=requestAnimationFrame(adim); }
  function yer(){ var v=+cubuk.value; hedef=(v-5.5)/4.5; d.style.setProperty('--o',(v-cubuk.min)/(cubuk.max-cubuk.min)); }
  function guncelle(){ yer(); if(durgun){ m=hedef; pati_=m<=-.9?1:0; q=m>=.9?1:0; ciz(0); } else { if(!cerceve) son=performance.now(); iste(); } }
  function konfeti(){
    for(var i=0;i<14;i++){ var c=document.createElement('i'), a=-Math.PI*(.12+.76*i/13), r=46+(i*37%34);
      c.style.cssText='--x:'+Math.round(Math.cos(a)*r)+'px;--y:'+Math.round(Math.sin(a)*r)+'px;--d:'+(i*83%360)+'deg;background:'+['#F0707F','#8ED1E6','#E3EF2B',K][i%4]+';animation-delay:'+(i%3*60)+'ms';
      c.onanimationend=function(){ this.remove() }; d.appendChild(c); }
  }
  function kalp(){
    var c=document.createElement('b'); c.innerHTML='<svg viewBox="0 0 24 22"><path d="M12 21 Q1 13 1 7 Q1 1 6.5 1 Q10 1 12 5 Q14 1 17.5 1 Q23 1 23 7 Q23 13 12 21Z" fill="#F0707F"/></svg>';
    c.onanimationend=function(){ this.remove() }; d.appendChild(c);
  }
  cubuk.addEventListener('input',function(){ var once=sonM; guncelle(); sonM=hedef;
    if(hedef<.9){ geldi=0; d.querySelectorAll('b').forEach(function(x){ x.remove() }); } else if(once<.9&&!durgun){ geldi=performance.now(); kalp(); }
    if(hedef<=-.9&&once>-.9&&!durgun){ alkis=performance.now(); konfeti(); } });
  if(!durgun) setInterval(function(){ if(!document.hidden&&d.offsetParent&&Math.abs(m)<.5&&!kirp){ kirp=performance.now(); son=kirp; iste(); } },3600);
  if(+cubuk.value>=9.55) geldi=performance.now()-5000;
  yer(); m=sonM=hedef; pati_=m<=-.9?1:0; q=m>=.9?1:0; ciz(0);
  return {guncelle:function(){ if(hedef!==(+cubuk.value-5.5)/4.5) geldi=+cubuk.value>=9.55?performance.now()-5000:0; guncelle(); sonM=hedef; }};
};
