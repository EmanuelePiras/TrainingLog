// Service worker delle due app (training_mobile.html e training_mobile_s.html): apertura anche senza connessione.
// Pagine e file dell'app: prima la rete (gli aggiornamenti pubblicati arrivano subito), poi la copia salvata se la rete manca o tarda.
// Font Google: prima la copia salvata. Le altre richieste (sincronizzazione JSONBin, YouTube) non passano dalla cache.
const CACHE='traininglog-v1';
const CORE=['training_mobile.html','training_mobile_s.html','manifest_mobile.webmanifest','manifest_mobile_s.webmanifest',
  'icons/icon_mobile_192.png','icons/icon_mobile_512.png','icons/icon_mobile_s_192.png','icons/icon_mobile_s_512.png'];
const NET_TIMEOUT=4000;

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(CORE.map(u=>c.add(u)))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
function networkFirst(req){
  return caches.open(CACHE).then(cache=>new Promise(resolve=>{
    let done=false;
    const fallback=()=>cache.match(req,{ignoreSearch:true}).then(r=>r||cache.match(new URL(req.url).pathname.endsWith('/')?'training_mobile.html':req.url));
    const timer=setTimeout(()=>{fallback().then(r=>{if(r&&!done){done=true;resolve(r);}});},NET_TIMEOUT);
    fetch(req).then(res=>{
      if(res&&res.ok)cache.put(req,res.clone());
      clearTimeout(timer);
      if(!done){done=true;resolve(res);}
    }).catch(()=>{
      clearTimeout(timer);
      fallback().then(r=>{if(!done){done=true;resolve(r||new Response('Offline',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}}));}});
    });
  }));
}
function cacheFirst(req){
  return caches.open(CACHE).then(cache=>cache.match(req).then(hit=>{
    const net=fetch(req).then(res=>{if(res&&(res.ok||res.type==='opaque'))cache.put(req,res.clone());return res;}).catch(()=>hit);
    return hit||net;
  }));
}
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin===self.location.origin){e.respondWith(networkFirst(req));return;}
  if(url.hostname==='fonts.googleapis.com'||url.hostname==='fonts.gstatic.com'){e.respondWith(cacheFirst(req));return;}
});
