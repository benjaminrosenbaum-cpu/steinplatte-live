// Keine Piste endet im Nichts. Ergaenzt fehlende Bahnen am Rand des Ausschnitts und Standseilbahnen, nimmt Skirouten, Freeride-Strecken und Stillgelegtes ohne Anschluss heraus
// und merkt sich zu echten Talabfahrten ohne Lift den Ort am Ende. Rein rechnerisch, ohne Netz; die Abfragen macht karten.mjs.
const LIFT=/^(gondola|cable_car|mixed_lift|chair_lift|drag_lift|t-bar|j-bar|platter|rope_tow|magic_carpet)$/,TOT=/stillgelegt|abandonn|ehemalig|ehem\.|\(projekt|dismess|abgebaut|disused/i,ROUTE=/ski-?route|skitour|itin[eé]raire|variante|notweg|freeride|couloir/i;
const NAH=150,FUSS=350,BAHN=250,KY=111130;
export const FRAGE_BAHN='[out:json][timeout:170];(way["railway"="funicular"](45.8,5.8,48.0,16.6);way["railway"="funicular"](57.8,4.5,71.3,31.3););out tags geom;';
// was es rund um lose Enden wirklich gibt
export const frageEnden=P=>'[out:json][timeout:170];('+P.map(p=>`way["aerialway"](around:360,${p});way["railway"="narrow_gauge"](around:160,${p});node["highway"="bus_stop"](around:500,${p});node["railway"~"^(station|halt)$"](around:500,${p});node["place"~"^(village|town|city|hamlet|suburb)$"](around:1500,${p});`).join('')+');out tags geom;';
const nm=t=>(t['piste:name']||t.name||'').trim();
// In OpenStreetMap als stillgelegt, aufgegeben oder abgebaut eingetragen. Nur ausdrueckliche Eintraege zaehlen; ein blosser Wechsel der Schwierigkeit (disused:piste:difficulty neben einer gueltigen) nicht
const AUS='(disused|abandoned|demolished|removed|razed|dismantled|destroyed)',AUS1=RegExp('^'+AUS+'$'),AUS2=RegExp('^'+AUS+':(aerialway|railway|piste:type)$'),AUS3=RegExp('^'+AUS+':piste:difficulty$');
// Von Hand geprueft: im Winter nicht in Betrieb oder noch nicht gebaut (Stand 1.1.2027)
const KEINE=new Set([37050056/* Gosaukammbahn, nur Sommer */,172645946/* Langkofelscharte, nur Sommer */,25725684/* Duerrnbachhorn, nur Sommer */,46736925/* Rischli-Brunnenboden, nur Sommer */,1418030825/* Breitboden-Rosenritz, geplant */]);
export const tot=t=>TOT.test(nm(t))||Object.entries(t).some(([k,v])=>AUS1.test(k)?v!=='no':AUS2.test(k)||AUS3.test(k)&&!t['piste:difficulty']&&!t.aerialway);
const frei=t=>/^(freeride|extreme)$/.test(t['piste:difficulty']||'')||t['piste:grooming']==='backcountry'||!t['piste:difficulty']&&!t.ref||ROUTE.test(nm(t));
export function raeum(e,U,F,gefragt){const la0=e[0].geometry[0].lat,KX=111320*Math.cos(la0*Math.PI/180),xy=p=>[p.lon*KX,p.lat*KY];
 const bau=(x,extra)=>{const m=x.geometry.filter(Boolean).map(xy),X=m.map(p=>p[0]),Y=m.map(p=>p[1]);return{x,m,...extra,b:[Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)],lift:!!x.tags.aerialway&&!x.tags['piste:type'],fl:x.tags.area==='yes'||m.length>3&&Math.hypot(m[0][0]-m.at(-1)[0],m[0][1]-m.at(-1)[1])<1}};
 const sg=(p,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],q=u*u+v*v,t=q?Math.max(0,Math.min(1,((p[0]-a[0])*u+(p[1]-a[1])*v)/q)):0;return Math.hypot(p[0]-a[0]-t*u,p[1]-a[1]-t*v)};
 const dist=(p,w,g=400)=>{const b=w.b;if(p[0]<b[0]-g||p[0]>b[2]+g||p[1]<b[1]-g||p[1]>b[3]+g)return 1e9;let d=1e9;for(let i=1;i<w.m.length;i++)d=Math.min(d,sg(p,w.m[i-1],w.m[i]));return d};
 const hy=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const len=w=>{let s=0;for(let i=1;i<w.m.length;i++)s+=Math.hypot(w.m[i][0]-w.m[i-1][0],w.m[i][1]-w.m[i-1][1]);return s};
 const weg=[],dazu=[],raus=(w,g)=>{weg.push([w.x.id,nm(w.x.tags)||w.x.tags.ref||'',w.lift?'Lift':w.x.tags['piste:difficulty']||'',Math.round(len(w)),g])};
 let L=e.filter(x=>x.geometry?.length>1).map(x=>bau(x));
 const T=[];/* stillgelegte Lifte */
 L=L.filter(w=>!KEINE.has(w.x.id)&&!tot(w.x.tags)||(raus(w,'stillgelegt'),w.lift&&T.push(w),false));
 const ids=new Set(L.map(w=>w.x.id)),plus=x=>{if(ids.has(x.id))return;ids.add(x.id);const w=bau(x);L.push(w);dazu.push([x.id,x.tags.name||'',x.tags.aerialway])};
 const R=[0,1,2,3].map(k=>L.filter(w=>!w.lift&&!frei(w.x.tags)).reduce((s,w)=>k<2?Math.min(s,w.b[k]):Math.max(s,w.b[k]),k<2?1e9:-1e9));
 for(const x of standseil(F)){const w=bau(x),E=[w.m[0],w.m.at(-1)],n=E.filter(p=>L.some(y=>dist(p,y)<NAH)).length,[a,b]=w.m[w.m.length>>1];if(n&&len(w)>380&&(n>1||a>R[0]-1500&&a<R[2]+1500&&b>R[1]-1500&&b<R[3]+1500))plus(x)}
 const zahl=p=>`${p.lat.toFixed(4)},${p.lon.toFixed(4)}`,rund=(p,z)=>Math.hypot((p.lat-z.lat)*KY,(p.lon-z.lon)*KX),fehlt=new Set(),Z=new Map();
 const Bn=U.filter(x=>LIFT.test(x.tags?.aerialway||'')&&x.geometry&&!KEINE.has(x.id)&&!tot(x.tags)&&x.tags.ski!=='no').map(x=>bau({id:x.id,tags:x.tags,geometry:x.geometry.filter(Boolean)}));
 const Zb=U.filter(x=>x.tags?.railway==='narrow_gauge'&&x.geometry).map(x=>bau({id:x.id,tags:x.tags,geometry:x.geometry.filter(Boolean)}));/* Zahnrad- und Schmalspurbahnen */
 for(let runde=0;runde<12;runde++){const fort=new Set();
  for(const w of L){if(w.lift||w.fl)continue;for(const ende of[0,1]){const p=w.m.at(ende?-1:0),g=w.x.geometry.at(ende?-1:0),k=zahl(g);let d=1e9;const t0=T.length&&T.some(t=>Math.min(hy(p,t.m[0]),hy(p,t.m.at(-1)))<NAH)&&!L.some(y=>y.lift&&dist(p,y)<FUSS);/* hier stand nur ein stillgelegter Lift */
   for(const y of L)if(y!==w&&!fort.has(y)&&!(t0&&!y.lift&&hy(p,y.m.at(ende?-1:0))<NAH&&hy(p,y.m.at(ende?0:-1))>NAH)){d=Math.min(d,dist(p,y));if(d<NAH)break}
   Z.delete(w.x.id+'/'+ende);if(d<NAH)continue;if(!gefragt.has(k)){fehlt.add(k);continue}
   const zb=Zb.some(y=>dist(p,y)<NAH);if(!zb&&!frei(w.x.tags)){const l=Bn.filter(y=>dist(p,y)<BAHN),m=l.length?l:Bn.filter(y=>dist(p,y)<FUSS);if(m.length){m.forEach(y=>plus(y.x));continue}}
   const H=U.filter(x=>x.lat&&(x.tags.highway==='bus_stop'||/^(station|halt)$/.test(x.tags.railway||''))&&rund(x,g)<500),bf=H.find(x=>x.tags.railway&&rund(x,g)<400);
   if(d<=FUSS&&!t0||zb&&!H.length)continue;
   if(!zb&&(frei(w.x.tags)&&!bf||!H.length||!ende&&!bf&&len(w)>0&&!H.some(x=>rund(x,g)<150))){fort.add(w);w.g=frei(w.x.tags)?'Skiroute ohne Anschluss':ende?'endet im Nichts':'beginnt im Nichts';continue}
   const o=U.filter(x=>x.lat&&x.tags.place&&x.tags.name&&rund(x,g)<1500).sort((a,b)=>rund(a,g)*(a.tags.place==='hamlet'?1.6:1)-rund(b,g)*(b.tags.place==='hamlet'?1.6:1))[0],h=H.sort((a,b)=>rund(a,g)-rund(b,g))[0],name=(o?.tags.name||bf?.tags.name||(h.tags.name||'').split(',')[0]||'').split(/ \/ | - /)[0].trim();
   if(name)Z.set(w.x.id+'/'+ende,[name,bf?1:0,Math.round(g.lat*1e5),Math.round(g.lon*1e5),w.x.id])}}
  if(!fort.size)break;for(const w of fort)raus(w,w.g);L=L.filter(w=>!fort.has(w))}
 // Gruppen ganz ohne Lift
 const V=L.map((_,i)=>i),f=i=>{while(V[i]!==i)i=V[i]=V[V[i]];return i};L.forEach((a,i)=>{const P=a.fl?a.m:[a.m[0],a.m.at(-1)];L.forEach((b,j)=>{if(i!==j&&f(i)!==f(j)&&P.some(p=>dist(p,b)<NAH))V[f(i)]=f(j)})});
 const mitL=new Set(L.flatMap((w,i)=>w.lift?[f(i)]:[]));L=L.filter((w,i)=>mitL.has(f(i))||(raus(w,'ohne Lift'),false));
 // Ort am Ende steht als [0 Anfang / 1 Ende, Name, 1 Bahnhof] bei der Piste
 const S=[];for(const w of L){const l=[0,1].flatMap(i=>{const z=Z.get(w.x.id+'/'+i);return z?[[i,z[0],z[1]]]:[]});if(l.length){w.x={...w.x,tags:{...w.x.tags,ende:l}};S.push(...l)}}
 const r6=x=>Math.round(x*1e6)/1e6;return{e:L.map(({x})=>({id:x.id,tags:Object.fromEntries(Object.entries(x.tags).filter(([k])=>/^(aerialway|piste:.*|ref|name|ski|seasonal|area|ende)$/.test(k))),geometry:x.geometry.filter(Boolean).map(p=>({lat:r6(p.lat),lon:r6(p.lon)}))})),z:S,weg,dazu,fehlt:[...fehlt]}}
// Teilstuecke einer Standseilbahn (Ausweichen, Tunnel, Bruecken) zu einer Linie zwischen den beiden Endpunkten verbinden
let SB=null;export function standseil(F){if(SB)return SB;const r=x=>Math.round(x*1e6)/1e6,N=new Map(),K=p=>r(p.lat)+'/'+r(p.lon),A=F.filter(x=>x.geometry&&!/aufzug|schr[aä]glift|shuttle|hotel|schacht|cauma|skytrain|snow cab|raup/i.test(x.tags.name||'')&&!/industrial|military/.test(x.tags.usage||'')&&!/^(yard|siding)$/.test(x.tags.service||''));
 for(const x of A){const g=x.geometry.filter(Boolean);for(let i=0;i<g.length;i++){const k=K(g[i]);if(!N.has(k))N.set(k,{p:{lat:r(g[i].lat),lon:r(g[i].lon)},n:[],x:[]});N.get(k).x.push(x);if(i){const j=K(g[i-1]),d=Math.hypot((g[i].lat-g[i-1].lat)*KY,(g[i].lon-g[i-1].lon)*76000);N.get(k).n.push([j,d]);N.get(j).n.push([k,d])}}}
 const lauf=s=>{const D=new Map([[s,0]]),V=new Map(),Q=[s];while(Q.length){Q.sort((a,b)=>D.get(b)-D.get(a));const k=Q.pop();for(const[j,d]of N.get(k).n){const n=D.get(k)+d;if(n<(D.get(j)??1e9)-1e-6){if(!D.has(j)||!Q.includes(j))Q.push(j);D.set(j,n);V.set(j,k)}}}let w=s;for(const[k,d]of D)if(d>D.get(w))w=k;return{D,V,w}};
 const fertig=new Set();SB=[];for(const s of N.keys()){if(fertig.has(s))continue;const a=lauf(s);for(const k of a.D.keys())fertig.add(k);const b=lauf(a.w),P=[];for(let k=b.w;k;k=b.V.get(k))P.push(N.get(k).p);if(P.length<2)continue;const X=[...a.D.keys()].flatMap(k=>N.get(k).x),z={};for(const x of X)if(x.tags.name)z[x.tags.name]=(z[x.tags.name]||0)+1;const n=Object.entries(z).sort((a,b)=>b[1]-a[1])[0]?.[0];SB.push({id:Math.min(...X.map(x=>x.id)),tags:{aerialway:'funicular',...(n?{name:n.split(' - ')[0].replace(/ funicular$/,'')}:{})},geometry:P})}return SB}
