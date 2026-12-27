// Hintergrundarbeiter der 3D-Ansicht: setzt Bildkacheln zusammen, malt die Landschaft rundherum und pflanzt die Baeume
let GZ,X0,Y0,GW,GH,ORD,ST,COS,DZ,VOLL=12,UE,BASIS,kiste,hKiste,A,bloecke,SPERR=[],naechste=0;const offen=new Map();
const leinwand=(w,h)=>new OffscreenCanvas(w,h),adr=u=>new URL(u,BASIS).href;
const fragen=u=>new Promise(ja=>{const i=++naechste;offen.set(i,ja);postMessage({art:'bild',i,u})});
async function ausKiste(u){try{if(kiste){const a=await kiste.match(adr(u),{ignoreVary:true,ignoreSearch:true});return a?await a.blob():null}}catch{}return fragen(u)}
async function hoehenBild(z,x,y){const k=adr(`hoehe/${z}/${x}/${y}.png`);try{const a=await hKiste?.match(k);if(a)return await a.blob()}catch{}
 let b;for(let v=0;;v++)try{const a=await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`,{signal:AbortSignal.timeout?.(12000)});if(!a.ok)throw Error('hoehe');b=await a.blob();break}catch(e){if(v>1)throw e;await new Promise(o=>setTimeout(o,700*(v+1)))}try{await hKiste?.put(k,new Response(b,{headers:{'Content-Type':'image/png'}}))}catch{}return b}
const hM=new Map();function feldZ(z,x,y){const k=z+'/'+x+'/'+y;if(hM.has(k)){const p=hM.get(k);hM.delete(k);hM.set(k,p);return p}
 const p=(async()=>{const b=await hoehenBild(z,x,y);let i;try{i=await createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'})}catch{i=await createImageBitmap(b)}const c=leinwand(256,256),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0);i.close();const d=g.getImageData(0,0,256,256).data,H=new Float32Array(65536);for(let j=0;j<65536;j++)H[j]=d[j*4]*256+d[j*4+1]+d[j*4+2]/256-32768;return H})();
 hM.set(k,p);p.catch(()=>hM.delete(k));while(hM.size>40)hM.delete(hM.keys().next().value);return p}
const hoeheIn=(H,u,v)=>{const x=Math.max(0,Math.min(254.999,u*256-.5)),y=Math.max(0,Math.min(254.999,v*256-.5)),a=x|0,b=y|0,p=x-a,q=y-b,i=b*256+a;return(H[i]*(1-p)+H[i+1]*p)*(1-q)+(H[i+256]*(1-p)+H[i+257]*p)*q};
async function hoehe(X,Y,g){const n=2**DZ,x=Math.floor(X*n),y=Math.floor(Y*n),H=await feldZ(DZ,x,y);return(u,v)=>hoeheIn(H,(X+u*g)*n-x,(Y+v*g)*n-y)}
const bm=new Map(),bild=(u,max)=>{if(bm.has(u)){const p=bm.get(u);bm.delete(u);bm.set(u,p);return p}
 const p=A.ausKiste(u).then(b=>b?createImageBitmap(b):null).catch(()=>null);bm.set(u,p);p.then(b=>{if(!b)bm.delete(u)});
 while(bm.size>max){bm.delete(bm.keys().next().value)}return p};
const nahU=(x,y)=>`${ORD}/foto17/${x}/${y}.jpg`,feinU=(x,y)=>ST?`bild/foto/${x}/${y}.webp`:`${ORD}/foto/${x}/${y}.jpg`;
async function winter(z,x,y,roh){const c=leinwand(512,512),g=c.getContext('2d'),f=2**(GZ-z),S=512/f;g.imageSmoothingQuality='high';
 let grob=false,grund=false;if(A.vorab){const v=await bild(A.vorab,VOLL);if(v){g.drawImage(v,(X0-x*f)*S,(Y0-y*f)*S,GW*S,GH*S);grund=true}}
 // weit herausgezoomt ist das Uebersichtsbild schon scharf genug, die vielen Einzelbilder braucht es dann nicht
 const reicht=grund&&z+1<=GZ-(GZ>12?2:1);if(!reicht)for(const b of bloecke){const x0=(b.x-x*f)*S,y0=(b.y-y*f)*S;if(x0>=512||y0>=512||x0+b.w*S<=0||y0+b.h*S<=0)continue;const i=await bild(b.u,VOLL);if(i)g.drawImage(i,x0,y0,b.w*S+.6,b.h*S+.6);else grob=true}
 const echt=new Uint8Array(4),mal=async(u,X,Y,B)=>{const b=await A.ausKiste(u);if(!b)return false;try{const m=await createImageBitmap(b);g.drawImage(m,X,Y,B,B);m.close();return true}catch{return false}};
 if(z===17){if(await mal(feinU(x>>1,y>>1),-(x&1)*512,-(y&1)*512,1024))echt.fill(1);if(await mal(nahU(x,y),0,0,512))echt.fill(1)}else if(z>=15){const n=2**(16-z),s=512/n;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=feinU(x*n+i,y*n+j),b=await A.ausKiste(u);if(b)try{const m=await createImageBitmap(b);g.drawImage(m,i*s,j*s,s,s);m.close();if(n===1)echt.fill(1);else echt[j*2+i]=1}catch{}}if(z===16)for(let j=0;j<2;j++)for(let i=0;i<2;i++)if(await mal(nahU(x*2+i,y*2+j),i*256,j*256,256))echt[j*2+i]=1}
 const q=2**(16-z)/512,k16=2**(16-GZ),L0=X0*k16,O0=Y0*k16,R0=(X0+GW)*k16,U0=(Y0+GH)*k16,rand=Math.min(1.5,(R0-L0)*.14),x6=x*2**(16-z),y6=y*2**(16-z),br=2**(16-z);
 const leck=grob&&!grund;if(leck)luecke=true;const innen=!leck&&x6-L0>=rand&&y6-O0>=rand&&R0-x6-br>=rand&&U0-y6-br>=rand;c.grob=grob;if(roh&&innen)return c;
 const I=g.getImageData(0,0,512,512),D=I.data;
 // Wald im Bild in der Farbe der stehenden Baeume malen, damit nah und fern gleich aussehen; einzelne Kronen und Luecken als Struktur
 const KR=Math.min(52,1/(2.2*q));
 if(!roh)for(let o=0;o<D.length;o+=4){if(!D[o+3])continue;const R=D[o],G=D[o+1],B=D[o+2],l=.299*R+.587*G+.114*B,w=Math.min(1,Math.max(0,(G-B+5)/7))*Math.min(1,Math.max(0,(190-l)/34))*.94;
  if(w>0){const i=o>>2,X=x6+(i&511)*q,Y=y6+(i>>9)*q,ph=echt[(i>>17)*2+((i&511)>>8)];if(ph){const m=w*.18;D[o]=R+(WF[0]*l/72-R)*m;D[o+1]=G+(WF[1]*l/72-G)*m;D[o+2]=B+(WF[2]*l/72-B)*m;continue}const h=Math.max(.7,Math.min(1.5,1+(l-80)/170))*(.76+.48*rausch(X*KR,Y*KR));D[o]=R+(WF[0]*h-R)*w;D[o+1]=G+(WF[1]*h-G)*w;D[o+2]=B+(WF[2]*h-B)*w}}
 // Berge plastisch: Sonnenhaenge heller, Schattenhaenge dunkler und etwas blauer
 if(!roh){const S=await relief(z,x,y);for(let j=0,o=0;j<512;j++)for(let i=0;i<512;i++,o+=4){if(!D[o+3])continue;let s=lichtAn(S,(i+.5)/512,(j+.5)/512);if(z>14&&D[o]>150&&!echt[(j>>8)*2+(i>>8)]){const X=x6+i*q,Y=y6+j*q;s*=.955+.06*rausch(X*34+Y*9,Y*70)+.03*rausch(X*110,Y*110)}if(s<1){const t=1-s;D[o]*=1-t*1.12;D[o+1]*=1-t*.96;D[o+2]*=1-t*.72}else{D[o]*=s;D[o+1]*=s;D[o+2]*=s}}}
 // jenseits des Luftbilds geht die berechnete Landschaft weiter, der Uebergang ist weich und unregelmaessig
 if(!innen){const Q=await landschaft(z,x,y);for(let j=0,o=0;j<512;j++)for(let i=0;i<512;i++,o+=4){const X=x6+i*q,Y=y6+j*q,d=Math.min(X-L0,Y-O0,R0-X,U0-Y);let t=d<=0||!D[o+3]?0:1;if(t&&d<rand){t=Math.max(0,Math.min(1,d/rand*1.7-.7*rausch(X*2.6,Y*2.6)));t=t*t*(3-2*t)}
   if(t<1){const fx=Math.min(254.99,i/2),fy=Math.min(254.99,j/2),a=fx|0,b=fy|0,u=fx-a,v=fy-b,p=(b*256+a)*3;for(let e=0;e<3;e++){const m=(Q[p+e]*(1-u)+Q[p+3+e]*u)*(1-v)+(Q[p+768+e]*(1-u)+Q[p+771+e]*u)*v;D[o+e]=m+(D[o+e]-m)*t}D[o+3]=255}}}
 g.putImageData(I,0,0);return roh?c:c.transferToImageBitmap()}
const WF=[54,76,66];
// Licht und Schatten an den Haengen (Licht aus Richtung der Sonne, nachts vom Mond im Nordwesten) aus den Hoehen, an Kachelgrenzen nahtlos: 129 x 129 Werte, 1 = eben
let GEN=0,luecke=false;let LICHT=[-.819*Math.cos(.62),-.574*Math.cos(.62),Math.sin(.62)],LK=1;
async function relief(z,x,y,G){const S=new Float32Array(16641).fill(1),zh=Math.min(z,DZ),f=2**(zh-z),n=128,mp=40075016.7*COS/2**zh/256,d=Math.max(1.2,256*f/n*.8,22/mp),K=new Map(),
  a0=Math.floor((x*f*256-d-1)/256),a1=Math.floor(((x+1)*f*256+d+1)/256),b0=Math.floor((y*f*256-d-1)/256),b1=Math.floor(((y+1)*f*256+d+1)/256);
 for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++)try{K.set(a+'/'+b,await feldZ(zh,a,b))}catch{luecke=true;return S}
 const wB=a1-a0+1,L=[...K.values()],p=(i,j)=>L[((j>>8)-b0)*wB+(i>>8)-a0][(j&255)*256+(i&255)],h=(X,Y)=>{X-=.5;Y-=.5;const i=Math.floor(X),j=Math.floor(Y),u=X-i,v=Y-j;return(p(i,j)*(1-u)+p(i+1,j)*u)*(1-v)+(p(i,j+1)*(1-u)+p(i+1,j+1)*u)*v},q=1.7/(2*d*mp);
 for(let j=0,o=0;j<=n;j++)for(let i=0;i<=n;i++,o++){const X=(x+i/n)*f*256,Y=(y+j/n)*f*256,dx=(h(X+d,Y)-h(X-d,Y))*q,dy=(h(X,Y+d)-h(X,Y-d))*q,s=G?(G[0][o]=dx,G[1][o]=dy,1):Math.max(0,(-dx*LICHT[0]-dy*LICHT[1]+LICHT[2])/Math.sqrt(dx*dx+dy*dy+1))/LICHT[2];S[o]=1+LK*(s<1?.42*s**.85-.42:Math.min(.22,(s-1)*.38))}return S}
const lichtAn=(S,u,v)=>{const X=Math.min(127.999,u*128),Y=Math.min(127.999,v*128),a=X|0,b=Y|0,p=X-a,q=Y-b,i=b*129+a;return(S[i]*(1-p)+S[i+1]*p)*(1-q)+(S[i+129]*(1-p)+S[i+130]*p)*q};
const zz=(x,y,k)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(k,2147483647);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const rausch=(x,y)=>{const a=Math.floor(x),b=Math.floor(y);let u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);return(zz(a,b,9)*(1-u)+zz(a+1,b,9)*u)*(1-v)+(zz(a,b+1,9)*(1-u)+zz(a+1,b+1,9)*u)*v};
// Winterlandschaft allein aus dem Gelaende: Wald an den Haengen bis zur Baumgrenze, sonst Schnee, Fels im Steilen; 256 x 256 Farbwerte
const landM=new Map();async function landschaft(z,x,y){const k=z+'/'+x+'/'+y;if(landM.has(k)){const p=landM.get(k);landM.delete(k);landM.set(k,p);return p}
 let H=null,zh=Math.min(z,DZ);for(;zh>=5&&!H;zh--)try{H=await A.feldZ(zh,x>>(z-zh),y>>(z-zh))}catch{}const da=!!H;if(H)zh++;
 const f=da?2**(z-zh):1,hx=x/f-Math.floor(x/f),hy=y/f-Math.floor(y/f),E=new Float32Array(258*258),C=new Uint8ClampedArray(196608),me=40075016.7*COS/2**z/256,k6=2**(16-z)/256,x6=x*2**(16-z),y6=y*2**(16-z);
 if(da)for(let j=0;j<258;j++)for(let i=0;i<258;i++)E[j*258+i]=A.hoeheIn(H,hx+(i-.5)/256/f,hy+(j-.5)/256/f);
 const ss=(a,b,t)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t)},[lx,ly,lz]=LICHT;
 for(let j=0,o=0;j<256;j++)for(let i=0;i<256;i++,o+=3){const e=(j+1)*258+i+1,h=da?E[e]:1200,rx=i===0||i===255?1:2,ry=j===0||j===255?1:2,dx=(E[e+(i===255?0:1)]-E[e-(i===0?0:1)])/(rx*me),dy=(E[e+(j===255?0:258)]-E[e-(j===0?0:258)])/(ry*me),st=Math.hypot(dx,dy),nz=1/Math.sqrt(st*st+1),s=Math.max(.35,Math.min(1.45,Math.max(0,(-dx*lx-dy*ly+lz)*nz)/lz));
  const X=x6+i*k6,Y=y6+j*k6,n1=rausch(X*1.1,Y*1.1),n2=rausch(X*5.3+7,Y*5.3),n=n1*.65+n2*.35;
  let w=ss(.42,.52,n+.36*ss(.12,.42,st)-.1)*(1-ss(1640,1860,h+(n2-.5)*220))*(1-ss(1.15,1.5,st));if(!da)w=ss(.45,.6,n);
  const t=Math.max(0,Math.min(1,(s-.45)/.62)),fels=ss(.95,1.4,st)*ss(1500,1900,h)*.55,g=(.6+.62*t)*(z>13?.94+.12*rausch(X*24,Y*24):.88+.24*rausch(X*9,Y*9));
  let R=164+82*t,G=192+58*t,B=222+33*t;R+=(120*g-R)*fels;G+=(126*g-G)*fels;B+=(136*g-B)*fels;C[o]=R+(WF[0]*g-R)*w;C[o+1]=G+(WF[1]*g-G)*w;C[o+2]=B+(WF[2]*g-B)*w}
 if(da){landM.set(k,C);while(landM.size>40)landM.delete(landM.keys().next().value)}return C}
// Eine Kachel der Stufe 15 (rund 800 m). Die Baeume sind gemischt, so reicht fuer die Ferne der vordere Teil der Liste
// Fertig bepflanzte Kacheln liegen beim Gebiet im Handyspeicher. Die Pruefzahl aendert sich mit Pisten, Haeusern und Luftbild
async function pruefzahl(x,y){let h=2166136261;const m=v=>{h=Math.imul(h^v,16777619)};m(6);m(UE*100);m(DZ);for(const{p,b,k}of SPERR){if(k[2]<x-.06||k[0]>x+1.06||k[3]<y-.06||k[1]>y+1.06)continue;m(b);for(let i=0;i<p.length;i++)m(Math.round((p[i]-(i&1?y:x))*4096))}
 for(let i=0;i<4;i++)m(await kiste.match(adr(feinU(x*2+(i&1),y*2+(i>>1))),{ignoreVary:true,ignoreSearch:true})?7:3);return String(h>>>0)}
const N=104;async function pflanzen(x,y){const ort=adr(`baum/${x}/${y}`);let pz;
 if(kiste)try{pz=await pruefzahl(x,y);const a=await kiste.match(ort);if(a&&a.headers.get('X-Pruef')===pz){const d=await a.arrayBuffer();return{x:x*2,y:y*2,h:+a.headers.get('X-Hoehe'),n:d.byteLength/12,d:new Uint8Array(d),leer:false}}}catch{}
 const c=await winter(15,x,y,true),k=leinwand(N,N),g=k.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(c,0,0,N,N);const D=g.getImageData(0,0,N,N).data,me=1/(40075016.7*COS)*65536,P=[];
 const H=await hoehe(x/32768,y/32768,1/32768),GX=new Float32Array(16641),GY=new Float32Array(16641),RL=await relief(15,x,y,[GX,GY]),leer=!!c.grob;
 // Pisten, Lifttrassen und Haeuser freihalten
 const Q=N*4,k2=leinwand(Q,Q),f=k2.getContext('2d',{willReadFrequently:true}),mpx=40075016.7*COS/32768/Q;f.lineCap=f.lineJoin='round';
 const pfad=({p,b,k})=>{if(k[2]<x-.06||k[0]>x+1.06||k[3]<y-.06||k[1]>y+1.06)return;f.beginPath();for(let i=0;i<p.length;i+=2){const X=(p[i]-x)*Q,Y=(p[i+1]-y)*Q;i?f.lineTo(X,Y):f.moveTo(X,Y)}if(b){f.lineWidth=b/mpx;f.stroke()}else f.fill()};
 for(const w of SPERR)pfad(w);
 const frei=f.getImageData(0,0,Q,Q).data;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=(j*N+i)*4;if(D[o+3]<250)continue;const l=.299*D[o]+.587*D[o+1]+.114*D[o+2],X=x*N+i,Y=y*N+j;if(l>168+(zz(X,Y,1)-.5)*26||D[o+2]>D[o+1]+2)continue;
  const u=(i+zz(X,Y,2))/N,v=(j+zz(X,Y,3))/N,h=H(u,v);if(frei[(Math.min(Q-1,v*Q|0)*Q+Math.min(Q-1,u*Q|0))*4+3]>60)continue;P.push([zz(X,Y,7),u*2,v*2,h*UE*me,(9+8*zz(X,Y,4))*(h>1750?.6:h>1500?.8:1)*UE,Math.floor(zz(X,Y,5)*4)+zz(X,Y,6)*.98,lichtAn(GX,u,v),lichtAn(GY,u,v)])}
 P.sort((a,b)=>a[0]-b[0]);const F=new Uint8Array(P.length*12),V=new DataView(F.buffer);P.forEach((p,i)=>{const o=i*12;V.setUint16(o,Math.min(65535,p[1]*32767.5),true);V.setUint16(o+2,Math.min(65535,p[2]*32767.5),true);V.setFloat32(o+4,p[3],true);F[o+8]=Math.min(255,p[4]*12.75);F[o+9]=p[5]*64;for(const e of[0,1])F[o+10+e]=Math.max(0,Math.min(255,Math.round((p[6+e]/5+.5)*255)))});const hm=H(.5,.5)*UE;
 if(kiste&&pz&&!leer)try{await kiste.put(ort,new Response(F.slice(),{headers:{'X-Pruef':pz,'X-Hoehe':String(hm)}}))}catch{}
 return{x:x*2,y:y*2,h:hm,n:P.length,d:F,leer}}
// ---------- Auftraege der Reihe nach, abgebrochene werden uebersprungen ----------
const auftrag=[];let laeuft=false;
async function los(){if(laeuft)return;laeuft=true;while(auftrag.length){
 // grobe Kartenstuecke zuerst, damit nie eine Luecke steht; bei gleicher Stufe das zuletzt gewuenschte
 let w=0;for(let i=1;i<auftrag.length;i++){const p=auftrag[i],q=auftrag[w];if(p.art==='kachel'&&q.art==='kachel'&&p.z<=q.z)w=i}const a=auftrag.splice(w,1)[0];try{if(a.art==='kachel'){const g=GEN;luecke=false;const b=await winter(a.z,a.x,a.y);postMessage({i:a.i,b,g,l:luecke},[b])}else if(a.art==='sonne'||a.art==='zeiten'){postMessage({i:a.i,r:await(a.art==='sonne'?sonne(a):sonnenzeiten(a))})}else{const g=GEN,t=await pflanzen(a.x,a.y);t.g=g;postMessage({i:a.i,t},[t.d.buffer])}}catch(e){postMessage({i:a.i,f:String(e)})}}laeuft=false}
let bereit;onmessage=async({data:d})=>{if(d.art==='start'){bereit=(async()=>{({GZ,X0,Y0,GW,GH,ORD,ST,COS,DZ,VOLL,UE,BASIS,bloecke}=d);A={ausKiste,feldZ,hoeheIn,vorab:d.vorab};try{if(d.kiste)kiste=await caches.open(d.kiste)}catch{}try{hKiste=await caches.open('hoehe-v1')}catch{}})();return}
 if(d.art==='sperr'){SPERR=d.l;return}if(d.art==='bild'){offen.get(d.i)?.(d.b);offen.delete(d.i);return}
 if(d.art==='weg'){const k=auftrag.findIndex(a=>a.i===d.i);if(k>=0)auftrag.splice(k,1);return}
 if(d.art==='licht'){LICHT=d.v;LK=d.k;landM.clear();return}
 if(d.art==='neu'){GEN=d.g;if(d.u)bm.delete(d.u);return}
 await bereit;auftrag.push(d);los()};
// ---------- Sonne und Schatten: vom Gelaende verdeckte Sonne, gerechnet aus den Hoehen ----------
let SF=null;
async function sonnenFeld(b){if(SF)return SF;const mx=(lo,z)=>(lo+180)/360*2**z*256,my=(la,z)=>(1-Math.asinh(Math.tan(la*Math.PI/180))/Math.PI)/2*2**z*256;
 let z=12;if((mx(b[3],z)-mx(b[1],z))*(my(b[0],z)-my(b[2],z))>5e5)z=11;const mpp=156543.034*COS/2**z,M=Math.round(9000/mpp),R=Math.round(1800/mpp);
 const x0=Math.floor(mx(b[1],z))-R,y0=Math.floor(my(b[2],z))-R,w=Math.ceil(mx(b[3],z))+R-x0,h=Math.ceil(my(b[0],z))+R-y0,W=w+2*M,Ho=h+2*M,H=new Float32Array(W*Ho).fill(-500);let max=0;
 for(let ty=Math.floor((y0-M)/256);ty*256<y0-M+Ho;ty++)for(let tx=Math.floor((x0-M)/256);tx*256<x0-M+W;tx++){let F;try{F=await feldZ(z,tx,ty)}catch{continue}
  for(let j=0;j<256;j++){const y=ty*256+j-y0+M;if(y<0||y>=Ho)continue;for(let i=0;i<256;i++){const x=tx*256+i-x0+M;if(x<0||x>=W)continue;const v=F[j*256+i];H[y*W+x]=v;if(v>max)max=v}}}
 return SF={z,mpp,M,x0,y0,w,h,W,Ho,H,max}}
// Verdeckung an einer Stelle: 0 = volle Sonne, 1 = Schatten; am Rand weich
function verdeckt(S,x,y,sx,sy,te){const{H,W,Ho,mpp,max}=S,h0=H[(y|0)*W+(x|0)]+3;let m=-9;for(let d=1.2,s=1;d<9000/mpp;d+=s,s=Math.min(3,s*1.025)){const X=x+sx*d,Y=y+sy*d;if(X<0||Y<0||X>=W-1||Y>=Ho-1)break;const a=X|0,b=Y|0,p=X-a,q=Y-b,i=b*W+a,h=(H[i]*(1-p)+H[i+1]*p)*(1-q)+(H[i+W]*(1-p)+H[i+W+1]*p)*q,D=d*mpp,t=(h-h0)/D;if(t>m){m=t;if(m>te+.02)return 1}if(h0+D*te>max)break}return m<te-.015?0:(m-te+.015)/.035}
async function sonne(d){const S=await sonnenFeld(d.box),{w,h,M,mpp}=S,te=Math.tan(d.el),sx=Math.sin(d.az),sy=-Math.cos(d.az),N=new Uint8Array(w*h);
 if(d.el<=0)N.fill(255);else for(let y=0;y<h;y++)for(let x=0;x<w;x++)N[y*w+x]=255*verdeckt(S,x+M,y+M,sx,sy,te);
 const c=leinwand(w,h),g=c.getContext('2d'),I=g.createImageData(w,h),D=I.data,r=Math.round(1500/mpp);for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const s=N[i]/255,e=Math.min(1,Math.min(x,y,w-1-x,h-1-y)/r),o=i*4;if(d.live){D[o]=20;D[o+1]=38;D[o+2]=82;D[o+3]=255*e*d.live*s}else{D[o]=255-240*s;D[o+1]=196-166*s;D[o+2]=70+10*s;D[o+3]=255*e*(.08+.38*s)}}
 g.putImageData(I,0,0);const k=x=>x/256/2**S.z,la=y=>Math.atan(Math.sinh(Math.PI*(1-2*k(y))))*180/Math.PI;
 return{N,w,h,x0:S.x0,y0:S.y0,z:S.z,png:await c.convertToBlob({type:'image/png'}),b:[la(S.y0+h),k(S.x0)*360-180,la(S.y0),k(S.x0+w)*360-180]}}
async function sonnenzeiten(d){const S=await sonnenFeld(d.box);return d.L.map(([az,el])=>el>0&&verdeckt(S,d.x*2**S.z*256-S.x0+S.M,d.y*2**S.z*256-S.y0+S.M,Math.sin(az),-Math.cos(az),Math.tan(el))<.5)}
