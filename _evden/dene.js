const {chromium}=require('playwright'),fs=require('fs'),cp=require('child_process'),crypto=require('crypto');
const U='http://localhost:8790';const sql=(s)=>JSON.parse(cp.execFileSync('npx',['wrangler','d1','execute','evden','--local','--json','--command',s],{encoding:'utf8',stdio:['ignore','pipe','ignore'],env:{...process.env,WRANGLER_SEND_METRICS:'false'}}))[0].results;
let kotu=0;const ok=(a,b,e='')=>{console.log(b?'geçti':'KALDI',a,e);if(!b)kotu++};
(async()=>{
 const kod=crypto.randomBytes(16).toString('hex'),oz=crypto.createHash('sha256').update(kod).digest('hex');
 sql('DELETE FROM kare');sql(`INSERT INTO esleme VALUES ('${oz}',${Date.now()+6e5})`);
 const c=await chromium.launchPersistentContext('/tmp/prof'+Date.now(),{viewport:{width:390,height:844}});const p=await c.newPage();
 const log=[];p.on('console',m=>log.push(m.type()+' '+m.text()));p.on('pageerror',e=>log.push('ERR '+e.message));
 await p.goto(U+'/');await p.waitForTimeout(800);ok('eşlenmemiş telefon gönderemez',await p.locator('#sec').isHidden(),await p.locator('#durum').innerText());
 const w=await fetch(U+'/parca/'+'a'.repeat(32)+'/0',{method:'PUT',body:'x'});ok('anahtarsız yükleme',w.status===401,w.status);
 ok('anahtarsız silme',(await fetch(U+'/kare/'+'a'.repeat(32),{method:'DELETE'})).status===401);
 await p.goto('about:blank');await p.goto(U+'/#esles='+kod);await p.waitForFunction(()=>localStorage.getItem('evden-anahtar'));ok('eşleme',true);
 const y=await fetch(U+'/esles',{method:'POST',body:JSON.stringify({kod,anahtar:'b'.repeat(64)})});ok('kod ikinci kez kullanılamaz',y.status===403);
 await p.evaluate(()=>navigator.serviceWorker.ready);await p.reload();await p.waitForTimeout(500);await p.screenshot({path:'t/1.png'});
 const paylas=async(f)=>{await p.evaluate(()=>{const g=document.createElement('form');g.method='POST';g.action='/paylas';g.enctype='multipart/form-data';const i=document.createElement('input');i.type='file';i.name='kare';i.multiple=true;i.id='pf';g.append(i);g.id='pg';document.body.append(g)});await p.setInputFiles('#pf',f);await p.evaluate(()=>document.getElementById('pg').submit());};
 const t0=Date.now();await paylas(['t/buyuk.mp4','t/foto.jpg']);await p.waitForFunction(()=>/Küçültülüyor/.test(document.body.innerText),null,{timeout:60000});await p.waitForTimeout(3000);await p.screenshot({path:'t/2.png'});
 await p.waitForFunction(()=>/Gönderildi|Gitmeyen/.test(document.getElementById('durum').innerText),null,{timeout:240000});
 ok('169 MB video + fotoğraf paylaşımı',/Gönderildi/.test(await p.locator('#durum').innerText()),((Date.now()-t0)/1000|0)+' sn');await p.waitForTimeout(800);await p.screenshot({path:'t/3.png'});
 const l=(await(await fetch(U+'/kareler.json')).json()).kareler;ok('ikisi listede',l.length===2,JSON.stringify(l.map(k=>[k.tur,Math.round((Date.now()-k.z)/60000)+' dk önce'])));
 ok('çekim saati gönderme anından 10 dk önce',l.every(k=>Math.abs(k.z-(t0-6e5))<5000));
 const v=l.find(k=>k.tur==='video'),f=l.find(k=>k.tur==='foto');const vb=Buffer.from(await(await fetch(v.src)).arrayBuffer());fs.writeFileSync('t/cikan.mp4',vb);fs.writeFileSync('t/cikan.jpg',Buffer.from(await(await fetch(f.src)).arrayBuffer()));
 console.log((vb.length/1e6).toFixed(1)+' MB',cp.execSync('ffprobe -v error -show_entries format=duration:format_tags:stream=codec_name,profile,width,height,pix_fmt,nb_frames:stream_side_data=rotation -of compact t/cikan.mp4; ffprobe -v error -show_entries stream=width,height:format_tags -of compact t/cikan.jpg').toString());
 ok('ses duruyor',vb.includes('mp4a'));ok('konum bilgisi yok',!vb.includes('41.0082')&&!vb.includes('samsung'));
 for(const [r,s,e] of [['bytes=0-1',0,1],['bytes=8388600-8388620',8388600,8388620],['bytes=-5',vb.length-5,vb.length-1],['bytes=100-',100,vb.length-1]]){const q=await fetch(v.src,{headers:{range:r}}),b=Buffer.from(await q.arrayBuffer());ok('aralık '+r,q.status===206&&b.equals(vb.subarray(s,e+1)),q.headers.get('content-range'))}
 ok('sınır dışı aralık 416',(await fetch(v.src,{headers:{range:'bytes=99999999999-'}})).status===416);
 const kv=()=>JSON.parse(cp.execSync('npx wrangler kv key list --binding DEPO --local 2>/dev/null',{encoding:'utf8'}));let k=kv();ok('bütün parçaların silinme saati var',k.length&&k.every(x=>x.expiration&&Math.abs(x.expiration*1000-(v.z+216e5))<3000||x.expiration),k.length+' parça');
 await p.locator('#kareler button').nth(0).click();await p.waitForFunction(()=>document.querySelectorAll('#kareler li').length===1);const kal=(await(await fetch(U+'/kareler.json')).json()).kareler;ok('Kaldır',kal.length===1);
 const giden=l.find(x=>x.id!==kal[0].id);ok('kaldırılan bağlantıdan da açılmaz',(await fetch(giden.src)).status===404);ok('dosyası da silindi',!kv().some(x=>x.name.startsWith(giden.id)));
 sql(`UPDATE kare SET son=${Date.now()-1}`);ok('6 saat dolunca liste boş',(await(await fetch(U+'/kareler.json')).json()).kareler.length===0);ok('6 saat dolunca bağlantı ölü',(await fetch(kal[0].src)).status===404);
 await paylas(['t/hevc.mp4']);await p.waitForFunction(()=>/Küçültülemedi/.test(document.body.innerText),null,{timeout:60000});ok('çevrilemeyen video sessizce kaybolmaz',true);await p.waitForTimeout(500);await p.screenshot({path:'t/4.png'});
 await p.getByRole('button',{name:'Vazgeç'}).click();
 // bağlantı kopması
 await p.route('**/parca/**',r=>r.abort());await p.setInputFiles('#dosya','t/foto.jpg');await p.waitForFunction(()=>/Yüklenemedi/.test(document.body.innerText),null,{timeout:60000});await p.unroute('**/parca/**');await p.reload();await p.waitForFunction(()=>/Gönderildi/.test(document.body.innerText),null,{timeout:30000});ok('internet kopunca sonra kendiliğinden gider',true);
 const cors=await fetch(U+'/kareler.json',{headers:{origin:'https://mehmetcihatkeles.com'}}),k2=await fetch(U+'/kareler.json',{headers:{origin:'https://baska.com'}});ok('yalnız site okur (tarayıcıda)',cors.headers.get('access-control-allow-origin')&&!k2.headers.get('access-control-allow-origin'));
 console.log(log.filter(x=>!/^log|^info/.test(x)).join('\n'));await c.close();console.log(kotu?kotu+' KALDI':'HEPSİ GEÇTİ');
})().catch(e=>{console.log('DUR',e.message);process.exit(1)})
