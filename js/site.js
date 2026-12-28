(function(){
  var root=document.documentElement;
  function setTheme(t){root.setAttribute('data-theme',t);
    document.querySelectorAll('[data-theme-toggle]').forEach(function(b){b.textContent=t==='dark'?'Gündüz':'Gece'});
    try{localStorage.setItem('mck-theme',t)}catch(e){}}
  var saved=null;try{saved=localStorage.getItem('mck-theme')}catch(e){}
  setTheme(saved||(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
  document.querySelectorAll('[data-theme-toggle]').forEach(function(b){b.addEventListener('click',function(){
    setTheme(root.getAttribute('data-theme')==='dark'?'light':'dark')})});

  var sheet=document.getElementById('sheet'), openBtn=document.querySelector('[data-menu]');
  function open(){sheet.classList.add('open');openBtn.setAttribute('aria-expanded','true');document.body.style.overflow='hidden'}
  function close(){sheet.classList.remove('open');openBtn.setAttribute('aria-expanded','false');document.body.style.overflow=''}
  openBtn.addEventListener('click',open);
  document.querySelector('[data-menu-close]').addEventListener('click',close);
  sheet.querySelectorAll('[data-close]').forEach(function(a){a.addEventListener('click',close)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')close()});

  /* ana sayfa: yukarıdaki Planla, sayfadaki büyük planla düğmesi geride kalınca belirir */
  var ust=document.querySelector('[data-planla-sonra]'), ana=document.querySelector('[data-planla-ana]');
  if(ust&&ana&&'IntersectionObserver' in window){
    new IntersectionObserver(function(k){
      var e=k[k.length-1]; ust.classList.toggle('gizli',e.isIntersecting||e.boundingClientRect.top>0);
    },{rootMargin:'-110px 0px 0px 0px'}).observe(ana);
  }

  var top=document.getElementById('top');
  addEventListener('scroll',function(){top.classList.toggle('scrolled',scrollY>8)},{passive:true});
})();

/* Ev hâli: sitenin her sayfasının üstünde (telefonda) canlı bant. Dokununca evin saati açılır.
   Cümleyi ev-hali/hal.js yazar (Evin saati'nin açılış cümlesiyle aynı). Nokta kaydın güncel olduğunu gösterir:
   son ölçüm 15 dakikadan eskiyse gri, CANLI yazısı gizlenir. */
(function(){
  var top=document.getElementById('top'); if(!top) return;
  var css=document.createElement('style');
  css.textContent='.top .wrap.ev-serit{display:block;height:auto;padding-top:16px;padding-bottom:16px;background:rgba(46,179,86,.11);border-top:1px solid rgba(46,179,86,.22);border-bottom:1px solid rgba(46,179,86,.22)}'+
    '.ev-bant-a{display:flex;align-items:center;gap:12px;color:var(--ink);text-decoration:none;min-height:24px}'+
    /* nokta ve CANLI cümlenin başında, metinle akar: şerit en uzun cümlede de en çok iki satır */
    '.ev-bant-a .ev-govde{flex:1;min-width:0;font-family:var(--display);font-size:15px;line-height:1.3;text-wrap:pretty}'+
    '@media(max-width:380px){.ev-bant-a .ev-govde{font-size:14px}}'+
    '.ev-govde .ev-nokta{vertical-align:middle;margin:0 7px 0 1px;position:relative;top:-1px}'+
    '.ev-bant-a .et{font-family:var(--mono);font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--ink-2);margin-right:7px;vertical-align:1px}'+
    '.ev-bant.eski .et{display:none}'+
    '.top .wrap.ev-serit.eski{background:none;border-bottom:0;border-top-color:var(--rule)}'+
    '.ev-bant-a .ok{flex:none;width:30px;height:30px;border-radius:50%;border:1px solid rgba(46,179,86,.4);display:grid;place-items:center;font-family:var(--display);font-size:15px;line-height:1}'+
    '.ev-bant.eski .ok{border-color:var(--rule)}'+
    '.ev-bant-a .gizli{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}'+
    '.ev-bant-a:active{opacity:.6}'+
    '.ev-git{display:inline-flex;align-items:center;gap:8px;font-family:var(--display);font-size:var(--t-kucuk);color:var(--ink-2)}'+
    '.ev-nokta{width:9px;height:9px;border-radius:50%;background:#2EB356;display:inline-block;flex:none;box-shadow:0 0 6px 1px rgba(46,179,86,.75);animation:ev-nabiz 2.4s ease-in-out infinite}'+
    '.ev-nokta.eski{background:var(--rule);box-shadow:none;animation:none}'+
    '@keyframes ev-nabiz{0%,100%{box-shadow:0 0 6px 1px rgba(46,179,86,.75),0 0 0 0 rgba(46,179,86,.45)}50%{box-shadow:0 0 10px 3px rgba(46,179,86,.55),0 0 0 6px rgba(46,179,86,0)}}'+
    '@media(prefers-reduced-motion:reduce){.ev-nokta{animation:none}}'+
    '@media(min-width:860px){.top .wrap.ev-serit{display:none}}';
  document.head.appendChild(css);
  var yol=location.pathname.replace(/index\.html$/,'');
  var burada=yol==='/ev-hali/';
  if(!burada){var serit=document.createElement('div');serit.className='wrap ev-serit ev-bant';
    serit.innerHTML='<a class="ev-bant-a" href="/ev-hali/"><span class="ev-govde"><i class="ev-nokta" aria-hidden="true"></i><span class="et">Canlı</span><span class="ev-cumle">Ev hâli</span></span><span class="ok"><span class="gizli">Evin saati</span><span aria-hidden="true">→</span></span></a>';
    top.appendChild(serit);}
  /* üst çubuğun gerçek yüksekliği (şerit dahil): #misafirler gibi bağlantılar bunun altında dursun */
  function olc(){document.documentElement.style.setProperty('--ust-h',top.offsetHeight+'px')}
  olc(); if(window.ResizeObserver) new ResizeObserver(olc).observe(top); else addEventListener('resize',olc);
  var nav=top.querySelector('nav.main'),tema=nav&&nav.querySelector('.theme');
  if(nav){var a=document.createElement('a');a.className='ev-git';a.href='/ev-hali/';if(burada)a.setAttribute('aria-current','page');
    a.innerHTML='<i class="ev-nokta" aria-hidden="true"></i><span>Ev hâli</span>';nav.insertBefore(a,tema||null);}
  var js=document.createElement('script');js.src='/ev-hali/hal.js';js.defer=true;document.head.appendChild(js);
})();
