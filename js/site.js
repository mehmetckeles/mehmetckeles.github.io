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

  var top=document.getElementById('top');
  addEventListener('scroll',function(){top.classList.toggle('scrolled',scrollY>8)},{passive:true});
})();

/* Ev hâli: sitenin üstünde küçük bir alan. Dokununca evin canlı sayfası açılır.
   Nokta evin hâlini değil kaydın güncel olduğunu gösterir: son ölçüm 15 dakikadan eskiyse gri. */
(function(){
  var top=document.getElementById('top'); if(!top) return;
  var css=document.createElement('style');
  css.textContent='.top .wrap.ev-serit{display:flex;align-items:center;height:34px;border-top:1px solid var(--rule)}'+
    '.ev-git{display:inline-flex;align-items:center;gap:8px;font-family:var(--mono);font-size:var(--t-etiket);letter-spacing:.08em;text-transform:uppercase;color:var(--ink)}'+
    '.ev-nokta{width:9px;height:9px;border-radius:50%;background:#2EB356;display:inline-block;box-shadow:0 0 6px 1px rgba(46,179,86,.75);animation:ev-nabiz 2.4s ease-in-out infinite}'+
    '.ev-nokta.eski{background:var(--rule);box-shadow:none;animation:none}'+
    '@keyframes ev-nabiz{0%,100%{box-shadow:0 0 6px 1px rgba(46,179,86,.75),0 0 0 0 rgba(46,179,86,.45)}50%{box-shadow:0 0 10px 3px rgba(46,179,86,.55),0 0 0 6px rgba(46,179,86,0)}}'+
    '@media(prefers-reduced-motion:reduce){.ev-nokta{animation:none}}'+
    'nav.main .ev-git{font-family:var(--display);font-size:var(--t-kucuk);letter-spacing:0;text-transform:none;color:var(--ink-2)}'+
    '@media(min-width:860px){.top .wrap.ev-serit{display:none}}';
  document.head.appendChild(css);
  var yol=location.pathname.replace(/index\.html$/,'');
  var burada=yol==='/ev-hali/';
  function bag(sinif){var a=document.createElement('a');a.className='ev-git '+(sinif||'');a.href='/ev-hali/';
    if(burada)a.setAttribute('aria-current','page');
    a.innerHTML='<i class="ev-nokta" aria-hidden="true"></i><span>Ev hâli</span>';return a}
  if(!burada){var serit=document.createElement('div');serit.className='wrap ev-serit';serit.appendChild(bag());top.appendChild(serit);}
  var nav=top.querySelector('nav.main'),tema=nav&&nav.querySelector('.theme');
  if(nav)nav.insertBefore(bag(),tema||null);
  fetch('https://evhali.cihatk.workers.dev/gunler?n=1',{cache:'no-store'}).then(function(r){return r.json()}).then(function(g){
    var son=g&&g.gunler&&g.gunler[0]&&Date.parse(g.gunler[0].son);
    var taze=son&&Date.now()-son<=15*60000;
    document.querySelectorAll('.ev-nokta').forEach(function(n){n.classList.toggle('eski',!taze)});
  }).catch(function(){document.querySelectorAll('.ev-nokta').forEach(function(n){n.classList.add('eski')})});
})();
