// App-Dateien: neueste Fassung, sonst die gespeicherte
const APP='app-v57',KACHELN='kacheln-v1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(APP).then(c=>c.addAll(['./','manifest.webmanifest','icon.png','kacheln.json','winter.js','drei.js','flaeche.js','baeume.webp','gelaende.webp','haeuser.webp','modelle.bin','maplibre-5.24.2.js','maplibre-5.24.2.css'].map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('app-')&&x!==APP).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const zuerst=(name,rq,merken)=>caches.open(name).then(async c=>{const h=await c.match(rq);if(h)return h;const r=await fetch(rq);if(merken&&r.ok)c.put(rq,r.clone());return r});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.pathname.endsWith('/lifte.json'))return;
 if(u.hostname==='tile.openstreetmap.org')e.respondWith(zuerst(KACHELN,e.request,true));
 else if(u.origin===location.origin&&u.pathname.includes('/maplibre-'))e.respondWith(zuerst(APP,e.request,true));
 else if(u.origin===location.origin&&u.pathname.includes('/bild/'))return; // Bildspeicher verwaltet die Seite selbst
 else if(u.origin===location.origin&&u.pathname.startsWith(new URL('./',location).pathname))e.respondWith(caches.open(APP).then(async c=>{ // neueste Fassung holen; bei schwachem oder ohne Netz nach 2,5 s die gespeicherte
  const h=await c.match(e.request,{ignoreSearch:true,ignoreVary:true}),n=fetch(e.request.mode==='navigate'?new Request(e.request.url,{cache:'no-cache'}):e.request).then(r=>{if(r.ok)e.waitUntil(c.put(e.request.mode==='navigate'?'./':e.request,r.clone()));return r});
  if(!h)return n.catch(()=>c.match('./'));n.catch(()=>{});
  return Promise.race([n.then(r=>r.ok?r:h).catch(()=>h),new Promise(o=>setTimeout(()=>o(h),2500))])}));
});
