// Legt Pisten, Lifte und Haeuser aller Gebiete als fertige Dateien ab, damit nicht jedes Handy die OpenStreetMap-Server fragt.
// Wenige gebuendelte Anfragen nacheinander; bei "ueberlastet" warten, bei Ablehnung sofort aufhoeren.
import fs from'node:fs';import{AGENT}from'../../werkzeug/robots.mjs';import{kennung}from'../../werkzeug/kennung.mjs';import{FRAGE,verbau}from'./verbau.mjs';import{FRAGE_BAHN,frageEnden,raeum}from'./lose.mjs';
const ziel=process.argv[2],warte=s=>new Promise(o=>setTimeout(o,s*1000));fs.mkdirSync(ziel,{recursive:true});
const G=fs.readFileSync(new URL('gebiete.txt',import.meta.url),'utf8').trim().split('\n').map(z=>z.split('|')).map(([n,,b])=>({n,b:b.split(',').map(Number)}));
if(!G.some(g=>/^Steinplatte/.test(g.n)))G.unshift({n:'Steinplatte-Winklmoosalm',b:[47.575,12.535,47.672,12.625]});
const LIFTE='gondola|cable_car|mixed_lift|chair_lift|drag_lift|t-bar|j-bar|platter|rope_tow|magic_carpet';
const NUR=(process.env.NUR||'').trim(),A=NUR?G.filter(g=>g.n===NUR):G;if(!A.length)throw Error('Gebiet unbekannt');
let versuche=0;async function frage(q){for(let v=0;;v++){if(++versuche>200)throw Error('Zu viele Versuche, ich hoere auf');let r;
  try{r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'User-Agent':AGENT},body:new URLSearchParams({data:q}),signal:AbortSignal.timeout(200000)});
   if([403,406].includes(r.status))throw Object.assign(Error('Abgelehnt mit '+r.status),{aus:1});
   if(r.ok){const j=await r.json();if(!j.remark)return j.elements;console.log(j.remark)}else console.log('HTTP',r.status)}catch(e){if(e.aus)throw e;console.log('keine Antwort',e.cause?.code||e.message)}
  if(v>2)throw Error('Server ueberlastet');await warte(Math.max(+r?.headers.get('retry-after')||0,90*2**v))}}
const r6=x=>Math.round(x*1e6)/1e6,TAG=/^(aerialway|piste:.*|ref|name|ski|seasonal|area|(disused|abandoned|demolished|removed|razed|dismantled|destroyed)(:.*)?)$/,in_=(b,p)=>p&&p.lat>=b[0]&&p.lat<=b[2]&&p.lon>=b[1]&&p.lon<=b[3];
// Monterosa liegt im Kartenausschnitt von Zermatt, gehoert aber nicht dazu
const fremd=(g,e)=>g.n==='Zermatt'&&e.geometry.filter(Boolean).every(p=>p.lat<45.935&&p.lon>7.7);
// Keine Piste ins Nichts (lose.mjs): so lange nachfragen, was es an losen Enden gibt, bis alles geklaert ist. Klappt das nicht, bleibt die alte Datei des Gebiets stehen
const Bahn=await frage(FRAGE_BAHN);if(Bahn.length<300)throw Error('Standseilbahnen fehlen');await warte(8);const um=new Map(),gefragt=new Set();
async function sauber(e,n){for(let i=0;i<14;i++){const r=raeum(e,[...um.values()],Bahn,gefragt);if(!r.fehlt.length){for(const w of r.weg)console.log(' weg',n,w.join(' | '));return r.e}
 for(const x of await frage(frageEnden(r.fehlt)))um.set(x.type+x.id,x);r.fehlt.forEach(k=>gefragt.add(k));await warte(5)}throw Error('Enden nicht geklaert: '+n)}
let gut=0,bytes=0;const schreib=(n,o)=>{const t=JSON.stringify(o);bytes+=t.length;fs.writeFileSync(`${ziel}/${n}.json`,t)};
for(let i=0;i<A.length;i+=4){const T=A.slice(i,i+4),bb=g=>g.b.join(',');try{
  const W=await frage('[out:json][timeout:170];('+T.map(g=>`way["piste:type"="downhill"](${bb(g)});way["aerialway"~"^(${LIFTE})$"](${bb(g)});`).join('')+');out tags geom;');await warte(8);
  for(const g of T){const e=W.filter(e=>e.geometry?.some(p=>in_(g.b,p))&&!fremd(g,e)).map(e=>({id:e.id,tags:Object.fromEntries(Object.entries(e.tags||{}).filter(([k])=>TAG.test(k))),geometry:e.geometry.filter(Boolean).map(p=>({lat:r6(p.lat),lon:r6(p.lon)}))}));
   if(!e.some(x=>x.tags['piste:type']))continue;schreib('p-'+kennung(g.n),{t:Date.now(),e:await sauber(e,g.n)});gut++}
  const H=await frage('[out:json][timeout:170];'+T.map(g=>/^Steinplatte/.test(g.n)?'way["building"](47.597,12.541,47.6727,12.5958);out tags geom;':`(way["piste:type"="downhill"](${bb(g)});way["aerialway"~"^(${LIFTE})$"](${bb(g)}););node(w)->.p;way["building"](around.p:120)(${bb(g)});out tags geom 1500;`).join(''));await warte(8);
  for(const g of T){const da=new Set(),l=H.filter(e=>e.geometry?.some(p=>in_(g.b,p))&&!da.has(e.id)&&da.add(e.id)).map(e=>({p:e.geometry.filter(Boolean).map(p=>[Math.round(p.lat*1e5),Math.round(p.lon*1e5)]),h:Math.min(14,parseFloat(e.tags.height)||(parseFloat(e.tags['building:levels'])||0)*2.9)||0,s:e.tags.aerialway==='station'?1:0}));if(l.length)schreib('h-'+kennung(g.n),l)}
 }catch(e){console.log('Abbruch bei',T.map(g=>g.n).join(', '),e.message);if(e.aus||/Zu viele/.test(e.message))break}
 console.log(`${Math.min(i+4,G.length)}/${G.length} Gebiete, ${gut} mit Pisten, ${(bytes/1e6).toFixed(1)} MB`)}
// Lawinenverbauungen: eine Anfrage fuer den ganzen Alpenraum; klappt sie nicht, bleiben die alten Dateien stehen
if(gut)try{await warte(8);const E=(await frage(FRAGE)).filter(e=>e.type==='way');if(E.length<5000)throw Error('nur '+E.length+' Eintraege');let n=0;for(const g of A){const l=verbau(E,g.b);n+=l.length;schreib('v-'+kennung(g.n),{t:Date.now(),l})}console.log(n,'Lawinenverbauungen')}catch(e){console.log('Verbauungen unveraendert:',e.message)}
console.log(`ERGEBNIS ${gut} von ${G.length} Gebieten, ${(bytes/1e6).toFixed(1)} MB, ${versuche} Anfragen`);if(!gut)process.exit(1)
