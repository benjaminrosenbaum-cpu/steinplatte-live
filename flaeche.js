// Hintergrundarbeiter der 3D-Ansicht: setzt Bildkacheln zusammen, malt die Landschaft rundherum und pflanzt die Baeume
let GZ,X0,Y0,GW,GH,ORD,ST,COS,DZ,VOLL=12,UE,BASIS,kiste,hKiste,A,bloecke,SPERR=[],naechste=0;const offen=new Map();
const leinwand=(w,h)=>new OffscreenCanvas(w,h),adr=u=>new URL(u,BASIS).href;
const fragen=u=>new Promise(ja=>{const i=++naechste;offen.set(i,ja);postMessage({art:'bild',i,u})});
async function ausKiste(u){try{if(kiste){const a=await kiste.match(adr(u),{ignoreVary:true,ignoreSearch:true});return a?await a.blob():null}}catch{}return fragen(u)}
async function hoehenBild(z,x,y){const k=adr(`hoehe/${z}/${x}/${y}.png`);try{const a=await hKiste?.match(k);if(a)return await a.blob()}catch{}
 const a=await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`);if(!a.ok)throw Error('hoehe');const b=await a.blob();try{await hKiste?.put(k,new Response(b,{headers:{'Content-Type':'image/png'}}))}catch{}return b}
const hM=new Map();function feldZ(z,x,y){const k=z+'/'+x+'/'+y;if(hM.has(k)){const p=hM.get(k);hM.delete(k);hM.set(k,p);return p}
 const p=(async()=>{const b=await hoehenBild(z,x,y);let i;try{i=await createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'})}catch{i=await createImageBitmap(b)}const c=leinwand(256,256),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0);i.close();const d=g.getImageData(0,0,256,256).data,H=new Float32Array(65536);for(let j=0;j<65536;j++)H[j]=d[j*4]*256+d[j*4+1]+d[j*4+2]/256-32768;return H})();
 hM.set(k,p);p.catch(()=>hM.delete(k));while(hM.size>24)hM.delete(hM.keys().next().value);return p}
const hoeheIn=(H,u,v)=>{const x=Math.max(0,Math.min(254.999,u*256-.5)),y=Math.max(0,Math.min(254.999,v*256-.5)),a=x|0,b=y|0,p=x-a,q=y-b,i=b*256+a;return(H[i]*(1-p)+H[i+1]*p)*(1-q)+(H[i+256]*(1-p)+H[i+257]*p)*q};
async function hoehe(X,Y,g){const n=2**DZ,x=Math.floor(X*n),y=Math.floor(Y*n),H=await feldZ(DZ,x,y);return(u,v)=>hoeheIn(H,(X+u*g)*n-x,(Y+v*g)*n-y)}
const bm=new Map(),bild=(u,max)=>{if(bm.has(u)){const p=bm.get(u);bm.delete(u);bm.set(u,p);return p}
 const p=A.ausKiste(u).then(b=>b?createImageBitmap(b):null).catch(()=>null);bm.set(u,p);p.then(b=>{if(!b)bm.delete(u)});
 while(bm.size>max){bm.delete(bm.keys().next().value)}return p};
const feinU=(x,y)=>ST?`bild/fein/${x}/${y}.webp`:`${ORD}/fein/${x}/${y}.jpg`;
async function winter(z,x,y,roh){const c=leinwand(512,512),g=c.getContext('2d'),f=2**(GZ-z),S=512/f;g.imageSmoothingQuality='high';
 let grob=false;if(A.vorab){const v=await bild(A.vorab,VOLL);if(v)g.drawImage(v,(X0-x*f)*S,(Y0-y*f)*S,GW*S,GH*S)}
 for(const b of bloecke){const x0=(b.x-x*f)*S,y0=(b.y-y*f)*S;if(x0>=512||y0>=512||x0+b.w*S<=0||y0+b.h*S<=0)continue;const i=await bild(b.u,VOLL);if(i)g.drawImage(i,x0,y0,b.w*S+.6,b.h*S+.6);else grob=true}
 if(z>=15){const n=2**(16-z),s=512/n;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=feinU(x*n+i,y*n+j),b=await A.ausKiste(u);if(b)try{const m=await createImageBitmap(b);g.drawImage(m,i*s,j*s,s,s);m.close()}catch{}}}
 const q=2**(16-z)/512,k16=2**(16-GZ),L0=X0*k16,O0=Y0*k16,R0=(X0+GW)*k16,U0=(Y0+GH)*k16,rand=Math.min(1.5,(R0-L0)*.14),x6=x*2**(16-z),y6=y*2**(16-z),br=2**(16-z);
 const innen=x6-L0>=rand&&y6-O0>=rand&&R0-x6-br>=rand&&U0-y6-br>=rand;c.grob=grob;if(roh&&innen)return c;
 const I=g.getImageData(0,0,512,512),D=I.data;
 // Wald im Bild in der Farbe der stehenden Baeume malen, damit nah und fern gleich aussehen
 if(!roh)for(let o=0;o<D.length;o+=4){if(!D[o+3])continue;const R=D[o],G=D[o+1],B=D[o+2],l=.299*R+.587*G+.114*B,w=Math.min(1,Math.max(0,(G-B+5)/7))*Math.min(1,Math.max(0,(190-l)/34))*.88;
  if(w>0){const h=Math.max(.93,Math.min(1.16,1+(l-80)/330));D[o]=R+(WF[0]*h-R)*w;D[o+1]=G+(WF[1]*h-G)*w;D[o+2]=B+(WF[2]*h-B)*w}}
 // jenseits des Luftbilds geht die berechnete Landschaft weiter, der Uebergang ist weich und unregelmaessig
 if(!innen){const Q=await landschaft(z,x,y);for(let j=0,o=0;j<512;j++)for(let i=0;i<512;i++,o+=4){const X=x6+i*q,Y=y6+j*q,d=Math.min(X-L0,Y-O0,R0-X,U0-Y);let t=d<=0||!D[o+3]?0:1;if(t&&d<rand){t=Math.max(0,Math.min(1,d/rand*1.7-.7*rausch(X*2.6,Y*2.6)));t=t*t*(3-2*t)}
   if(t<1){const fx=Math.min(254.99,i/2),fy=Math.min(254.99,j/2),a=fx|0,b=fy|0,u=fx-a,v=fy-b,p=(b*256+a)*3;for(let e=0;e<3;e++){const m=(Q[p+e]*(1-u)+Q[p+3+e]*u)*(1-v)+(Q[p+768+e]*(1-u)+Q[p+771+e]*u)*v;D[o+e]=m+(D[o+e]-m)*t}D[o+3]=255}}}
 g.putImageData(I,0,0);return roh?c:c.transferToImageBitmap()}
const WF=[112,136,128];
const zz=(x,y,k)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(k,2147483647);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const rausch=(x,y)=>{const a=Math.floor(x),b=Math.floor(y);let u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);return(zz(a,b,9)*(1-u)+zz(a+1,b,9)*u)*(1-v)+(zz(a,b+1,9)*(1-u)+zz(a+1,b+1,9)*u)*v};
// Winterlandschaft allein aus dem Gelaende: Wald an den Haengen bis zur Baumgrenze, sonst Schnee, Fels im Steilen; 256 x 256 Farbwerte
const landM=new Map();async function landschaft(z,x,y){const k=z+'/'+x+'/'+y;if(landM.has(k)){const p=landM.get(k);landM.delete(k);landM.set(k,p);return p}
 let H=null,zh=Math.min(z,DZ);for(;zh>=5&&!H;zh--)try{H=await A.feldZ(zh,x>>(z-zh),y>>(z-zh))}catch{}const da=!!H;if(H)zh++;
 const f=da?2**(z-zh):1,hx=x/f-Math.floor(x/f),hy=y/f-Math.floor(y/f),E=new Float32Array(258*258),C=new Uint8ClampedArray(196608),me=40075016.7*COS/2**z/256,k6=2**(16-z)/256,x6=x*2**(16-z),y6=y*2**(16-z);
 if(da)for(let j=0;j<258;j++)for(let i=0;i<258;i++)E[j*258+i]=A.hoeheIn(H,hx+(i-.5)/256/f,hy+(j-.5)/256/f);
 const ss=(a,b,t)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t)},lz=Math.sin(.663),lw=Math.cos(.663),lx=-.819*lw,ly=-.574*lw;
 for(let j=0,o=0;j<256;j++)for(let i=0;i<256;i++,o+=3){const e=(j+1)*258+i+1,h=da?E[e]:1200,rx=i===0||i===255?1:2,ry=j===0||j===255?1:2,dx=(E[e+(i===255?0:1)]-E[e-(i===0?0:1)])/(rx*me),dy=(E[e+(j===255?0:258)]-E[e-(j===0?0:258)])/(ry*me),st=Math.hypot(dx,dy),nz=1/Math.sqrt(st*st+1),s=Math.max(.35,Math.min(1.45,Math.max(0,(-dx*lx-dy*ly+lz)*nz)/lz));
  const X=x6+i*k6,Y=y6+j*k6,n1=rausch(X*1.1,Y*1.1),n2=rausch(X*5.3+7,Y*5.3),n=n1*.65+n2*.35;
  let w=ss(.42,.52,n+.36*ss(.12,.42,st)-.1)*(1-ss(1640,1860,h+(n2-.5)*220))*(1-ss(1.15,1.5,st));if(!da)w=ss(.45,.6,n);
  const t=Math.max(0,Math.min(1,(s-.45)/.62)),fels=ss(.95,1.4,st)*ss(1500,1900,h)*.55,g=(.84+.36*t)*(z>13?.94+.12*rausch(X*24,Y*24):.88+.24*rausch(X*9,Y*9));
  let R=164+82*t,G=192+58*t,B=222+33*t;R+=(120*g-R)*fels;G+=(126*g-G)*fels;B+=(136*g-B)*fels;C[o]=R+(WF[0]*g-R)*w;C[o+1]=G+(WF[1]*g-G)*w;C[o+2]=B+(WF[2]*g-B)*w}
 if(da){landM.set(k,C);while(landM.size>40)landM.delete(landM.keys().next().value)}return C}
// Eine Kachel der Stufe 15 (rund 800 m). Die Baeume sind gemischt, so reicht fuer die Ferne der vordere Teil der Liste
const N=88;async function pflanzen(x,y){const c=await winter(15,x,y,true),k=leinwand(N,N),g=k.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(c,0,0,N,N);const D=g.getImageData(0,0,N,N).data,me=1/(40075016.7*COS)*65536,P=[];
 const H=await hoehe(x/32768,y/32768,1/32768),leer=!!c.grob;
 // Pisten, Lifttrassen und Haeuser freihalten
 const Q=N*4,k2=leinwand(Q,Q),f=k2.getContext('2d',{willReadFrequently:true}),mpx=40075016.7*COS/32768/Q;f.lineCap=f.lineJoin='round';
 const pfad=({p,b,k})=>{if(k[2]<x-.06||k[0]>x+1.06||k[3]<y-.06||k[1]>y+1.06)return;f.beginPath();for(let i=0;i<p.length;i+=2){const X=(p[i]-x)*Q,Y=(p[i+1]-y)*Q;i?f.lineTo(X,Y):f.moveTo(X,Y)}if(b){f.lineWidth=b/mpx;f.stroke()}else f.fill()};
 for(const w of SPERR)pfad(w);
 const frei=f.getImageData(0,0,Q,Q).data;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=(j*N+i)*4;if(D[o+3]<250)continue;const l=.299*D[o]+.587*D[o+1]+.114*D[o+2],X=x*N+i,Y=y*N+j;if(l>168+(zz(X,Y,1)-.5)*26||D[o+2]>D[o+1]+2)continue;
  const u=(i+zz(X,Y,2))/N,v=(j+zz(X,Y,3))/N,h=H(u,v);if(frei[(Math.min(Q-1,v*Q|0)*Q+Math.min(Q-1,u*Q|0))*4+3]>60)continue;P.push([zz(X,Y,7),u*2,v*2,h*UE*me,(9+8*zz(X,Y,4))*(h>1750?.6:h>1500?.8:1)*UE,Math.floor(zz(X,Y,5)*4)+zz(X,Y,6)*.98])}
 P.sort((a,b)=>a[0]-b[0]);const F=new Float32Array(P.length*5);P.forEach((p,i)=>F.set([p[1],p[2],p[3],p[4],p[5]],i*5));const mh=await hoehe(x/32768,y/32768,1/32768);return{x:x*2,y:y*2,h:mh(.5,.5)*UE,n:P.length,d:F,leer}}
// ---------- Auftraege der Reihe nach, abgebrochene werden uebersprungen ----------
const auftrag=[];let laeuft=false;
async function los(){if(laeuft)return;laeuft=true;while(auftrag.length){const a=auftrag.shift();try{if(a.art==='kachel'){const b=await winter(a.z,a.x,a.y);postMessage({i:a.i,b},[b])}else{const t=await pflanzen(a.x,a.y);postMessage({i:a.i,t},[t.d.buffer])}}catch(e){postMessage({i:a.i,f:String(e)})}}laeuft=false}
let bereit;onmessage=async({data:d})=>{if(d.art==='start'){bereit=(async()=>{({GZ,X0,Y0,GW,GH,ORD,ST,COS,DZ,VOLL,UE,BASIS,bloecke}=d);A={ausKiste,feldZ,hoeheIn,vorab:d.vorab};try{if(d.kiste)kiste=await caches.open(d.kiste)}catch{}try{hKiste=await caches.open('hoehe-v1')}catch{}})();return}
 if(d.art==='sperr'){SPERR=d.l;return}if(d.art==='bild'){offen.get(d.i)?.(d.b);offen.delete(d.i);return}
 if(d.art==='weg'){const k=auftrag.findIndex(a=>a.i===d.i);if(k>=0)auftrag.splice(k,1);return}
 if(d.art==='neu'){if(d.u)bm.delete(d.u);return}
 await bereit;auftrag.push(d);los()};
