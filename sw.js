// App-Dateien sofort aus dem Speicher (Aktualisierung im Hintergrund), Winterbild nur einmal laden
const APP='app-v4',BILD='winter-v2',KACHELN='kacheln-v1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(APP).then(c=>c.addAll(['./','manifest.webmanifest','icon.png','kacheln.json'].map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('app-')&&x!==APP).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const zuerst=(name,rq,merken)=>caches.open(name).then(async c=>{const h=await c.match(rq);if(h)return h;const r=await fetch(rq);if(merken&&r.ok)c.put(rq,r.clone());return r});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.pathname.endsWith('/lifte.json'))return;
 if(u.hostname==='tile.openstreetmap.org')e.respondWith(zuerst(KACHELN,e.request,true));
 else if(u.origin===location.origin&&u.pathname.includes('/bild/'))e.respondWith(zuerst(BILD,e.request,true));
 else if(u.origin===location.origin&&u.pathname.startsWith(new URL('./',location).pathname))e.respondWith(caches.open(APP).then(async c=>{const h=await c.match(e.request,{ignoreSearch:true}),n=fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok&&!u.search)c.put(e.request,r.clone());return r});if(h){n.catch(()=>{});return h}return n.catch(()=>c.match('./'))}))});
