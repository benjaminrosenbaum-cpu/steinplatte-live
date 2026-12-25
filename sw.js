// Macht die App ohne Netz nutzbar: App-Dateien und bereits angesehene Kartenkacheln
const APP='app-v1',KACHELN='kacheln-v1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(APP).then(c=>c.addAll(['./','manifest.webmanifest','icon.png'])));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
 if(u.hostname==='tile.openstreetmap.org')e.respondWith(caches.open(KACHELN).then(async c=>{const h=await c.match(e.request);if(h)return h;const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}));
 else if(u.origin===location.origin)e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(APP).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./'))))});
