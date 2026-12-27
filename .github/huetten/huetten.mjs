// Sammelt Huetten und Restaurants an den Pisten aus OpenStreetMap und sucht auf deren Webseiten den Link zur Speisekarte.
// Wenige gebuendelte Anfragen nacheinander; bei "ueberlastet" wird gewartet, bei Ablehnung sofort aufgehoert. Es wird nur der Link gemerkt, kein Inhalt kopiert.
import fs from'node:fs';import{hole,AGENT}from'../../werkzeug/robots.mjs';import{kennung}from'../../werkzeug/liftstatus.mjs';
const ziel=process.argv[2],warte=s=>new Promise(o=>setTimeout(o,s*1000));fs.mkdirSync(ziel,{recursive:true});
const G=[...fs.readFileSync(new URL('gebiete.txt',import.meta.url),'utf8').trim().split('\n').map(z=>z.split('|')).map(([n,,b])=>({n,b:b.split(',').map(Number)}))];
if(!G.some(g=>/^Steinplatte/.test(g.n)))G.unshift({n:'Steinplatte-Winklmoosalm',b:[47.575,12.535,47.672,12.625]});
const NUR=(process.env.NUR||'').trim();if(NUR){const A=G.filter(g=>g.n===NUR);if(!A.length)throw Error('Gebiet unbekannt');G.splice(0,G.length,...A)}
const E=new Map();let versuche=0;
async function frage(q){for(let v=0;;v++){if(++versuche>45)throw Error('Zu viele Versuche, ich hoere auf');let r;try{r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'User-Agent':AGENT},body:new URLSearchParams({data:q}),signal:AbortSignal.timeout(200000)})}catch(e){if(v>2)throw e;console.log('keine Antwort',e.cause?.code||e.message);await warte(120*2**v);continue}
  if([403,406].includes(r.status))throw Error('Abgelehnt mit '+r.status);
  if(r.ok){const j=await r.json();if(!j.remark)return j.elements;console.log(j.remark)}else console.log('HTTP',r.status);
  if(v>2)throw Error('Server ueberlastet');await warte(Math.max(+r.headers.get('retry-after')||0,90*2**v))}}
for(let i=0;i<G.length;i+=6){const T=G.slice(i,i+6),q='[out:json][timeout:170];'+T.map(g=>{const b=g.b.join(',');return`(way["piste:type"="downhill"](${b});way["aerialway"~"^(cable_car|gondola|mixed_lift|chair_lift)$"](${b}););node(w)->.p;(nwr["amenity"~"^(restaurant|cafe|bar|fast_food|pub|biergarten)$"]["name"](around.p:180)(${b});nwr["tourism"="alpine_hut"]["name"](around.p:180)(${b}););out tags center;`}).join('');
 for(const e of await frage(q))E.set(e.type+e.id,e);console.log(`${Math.min(i+6,G.length)}/${G.length} Gebiete, ${E.size} Huetten`);await warte(12)}
const url=u=>{if(!u)return'';u=u.split(';')[0].trim();if(!/^https?:/i.test(u))u='https://'+u.replace(/^\/+/,'');try{const x=new URL(u);return/\./.test(x.hostname)?x.href:''}catch{return''}};
const L=[...E.values()].flatMap(e=>{const t=e.tags,la=e.lat??e.center?.lat,lo=e.lon??e.center?.lon;if(la==null||t.disused||t['opening_hours']==='closed')return[];
 return[{n:t.name,la:+la.toFixed(5),lo:+lo.toFixed(5),a:t.tourism==='alpine_hut'?'alpine_hut':t.amenity,w:url(t.website||t['contact:website']||t.url),m:url(t['website:menu']||t['menu:url']||t['contact:menu']||(/^https?:/.test(t.menu||'')?t.menu:'')),z:t['opening_hours:winter']||t.opening_hours||'',t:(t.phone||t['contact:phone']||t['contact:mobile']||'').split(';')[0].trim(),k:t.cuisine||''}]});
// Link zur Speisekarte auf der Startseite suchen
const ent=s=>s.replace(/&amp;/g,'&').replace(/&uuml;|&#252;/g,'ü').replace(/&#x?[0-9a-f]+;|&\w+;/gi,' ');
function karte(h,basis){let best=null;for(const m of h.replace(/<!--[\s\S]*?-->/g,'').matchAll(/<a\b([^>]*)>([\s\S]{0,600}?)<\/a>/gi)){const f=/href\s*=\s*["']?([^"'\s>]+)/i.exec(m[1])?.[1];if(!f||/^(#|javascript|mailto|tel)/i.test(f))continue;let u;try{u=new URL(ent(f),basis)}catch{continue}if(!/^https?:$/.test(u.protocol)||u.href.split('#')[0]===new URL(basis).href.split('#')[0]&&!u.hash)continue;
  const t=ent(m[2].replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ').trim(),p=decodeURIComponent(u.pathname.replace(/%(?![0-9a-f]{2})/gi,''));let s=0;
  if(/speise(n)?-?\s?karte|men(ü|u)-?karte/i.test(t))s=10;else if(/speise(n)?-?_?karte|menuekarte|menukarte/i.test(p))s=9;else if(/^(unsere )?(speisen( (&|und|\+) getränke)?|menü|menu|karte|food (&|and) drinks|essen (&|und) trinken)$/i.test(t))s=6;else if(/\/(speisen|menu|menue|essen-trinken)\b/i.test(p))s=5;
  if(!s||/hochzeit|event|gutschein|datenschutz|impressum|anfahrt|webcam/i.test(t+p))continue;if(/wein|getränke|dessert|kinder/i.test(t+p)&&!/speise/i.test(t+p))s-=4;if(!best||s>best.s)best={s,u:u.href}}return best&&best.s>2?best.u:''}
const sozial=/facebook|instagram|google|tripadvisor|booking|wikipedia|youtube/i,seiten=[...new Set(L.filter(h=>h.w&&!h.m&&!sozial.test(h.w)).map(h=>h.w))],F=new Map();let k=0,tot=0;
await Promise.all(Array.from({length:5},async()=>{for(let u;(u=seiten[k++]);)try{const a=await hole(u),t=typeof a==='string'?a:await a.text();const m=karte(t,u);if(m)F.set(u,m)}catch{tot++}}));
for(const h of L)if(!h.m&&F.has(h.w))h.m=F.get(h.w);
let mit=0;for(const g of G){const H=L.filter(h=>h.la>g.b[0]&&h.la<g.b[2]&&h.lo>g.b[1]&&h.lo<g.b[3]);if(H.length)mit++;fs.writeFileSync(`${ziel}/${kennung(g.n)}.json`,JSON.stringify({stand:new Date().toISOString(),h:H.map(h=>Object.fromEntries(Object.entries(h).filter(([,v])=>v!=='')))}))}
console.log(`ERGEBNIS ${L.length} Huetten in ${mit} von ${G.length} Gebieten, ${L.filter(h=>h.w).length} mit Webseite, ${L.filter(h=>h.m).length} mit Speisekarte, ${L.filter(h=>h.z).length} mit Zeiten, ${L.filter(h=>h.t).length} mit Telefon, ${tot} Seiten nicht lesbar`);
for(const n of['Steinplatte','Sölden'])if(G.some(g=>g.n.startsWith(n)))console.log(n,JSON.stringify(L.filter(h=>{const b=G.find(g=>g.n.startsWith(n)).b;return h.la>b[0]&&h.la<b[2]&&h.lo>b[1]&&h.lo<b[3]}).map(h=>[h.n,h.a,h.m||h.w||'-',h.z||''])));
