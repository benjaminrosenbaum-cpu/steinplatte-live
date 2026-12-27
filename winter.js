// Berechnet auf dem Handy aus Luftbild (basemap.at) und Gelaende (Terrain Tiles) eine Winterkarte mit gezeichneten Baeumen
const LUFT=(z,x,y)=>`https://mapsneu.wien.gv.at/basemap/bmaporthofoto30cm/normal/google3857/${z}/${y}/${x}.jpeg`;
const HOEHE=(z,x,y)=>`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
const ss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)},kl=(x,a,b)=>x<a?a:x>b?b:x;
const zufall=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hash=(x,y,k)=>{let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(k,2147483647);h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>16,2246822519);return((h^h>>>13)>>>0)/4294967296};
// Weichzeichner: dreimal Kasten, entspricht einer Glocke
function weich(A,W,H,sg){const r=Math.max(1,Math.round(Math.sqrt(sg*sg*4+1)/2-.5)),n=1/(2*r+1);let a=Float32Array.from(A),b=new Float32Array(a.length);const S=new Float64Array(W);
 for(let p=0;p<3;p++){for(let y=0;y<H;y++){const o=y*W,e=o+W-1;let s=a[o]*r;for(let i=0;i<=r;i++)s+=a[Math.min(e,o+i)];for(let x=0;x<W;x++){b[o+x]=s*n;const v=o+x+r+1,u=o+x-r;s+=a[v>e?e:v]-a[u<o?o:u]}}
  S.fill(0);for(let i=-r;i<=r;i++){const o=kl(i,0,H-1)*W;for(let x=0;x<W;x++)S[x]+=b[o+x]}
  for(let y=0;y<H;y++){const o=y*W,v=Math.min(H-1,y+r+1)*W,u=Math.max(0,y-r)*W;for(let x=0;x<W;x++){a[o+x]=S[x]*n;S[x]+=b[v+x]-b[u+x]}}}return a}
// ---------- Kachelabruf mit Zwischenspeicher ----------
const da=new Map();let geladen=0;
async function kachel(url){if(da.has(url)){const p=da.get(url);da.delete(url);da.set(url,p);return p}
 const p=(async()=>{for(let v=0,w=1500;;v++){try{const a=await fetch(url,{mode:'cors',signal:AbortSignal.timeout?.(25000)});if(a.status===404||a.status===400||a.status===204)return null;if(!a.ok)throw 0;const b=await a.blob();geladen+=b.size;if(!/image/.test(b.type)||b.size<200)return null;let m;try{m=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'})}catch{try{m=await createImageBitmap(b)}catch{return null}}const c=new OffscreenCanvas(256,256),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(m,0,0);m.close?.();return g.getImageData(0,0,256,256).data}catch(e){if(v>=7)throw new Error('netz');postMessage({art:'warten'});await new Promise(o=>setTimeout(o,w));w=Math.min(20000,w*2)}}})();
 da.set(url,p);p.catch(()=>da.delete(url));while(da.size>150)da.delete(da.keys().next().value);return p}
// Rechteck in Weltpixeln der Stufe z einsammeln
async function feld(fn,z,X,Y,W,H,ziel){const T=[];for(let y=Math.floor(Y/256);y*256<Y+H;y++)for(let x=Math.floor(X/256);x*256<X+W;x++)T.push([x,y,kachel(fn(z,x,y))]);
 for(const[x,y,p]of T){const d=await p,x0=Math.max(X,x*256),x1=Math.min(X+W,x*256+256),y0=Math.max(Y,y*256),y1=Math.min(Y+H,y*256+256);for(let v=y0;v<y1;v++)for(let u=x0;u<x1;u++)ziel((v-Y)*W+u-X,d,((v-y*256)*256+u-x*256)*4)}}
// ---------- Tannen ----------
const SW=26,SH=38,GR=Array.from({length:9},(_,i)=>9+25*i/8);let SP=null;
function tannen(){if(SP)return;SP=new Uint8Array(54*SH*SW*4);const S=6,w=SW*S,h=SH*S;
 GR.forEach((g,a)=>{for(let v=0;v<6;v++){const r=zufall(a*10+v+1),br=g*(.27+.07*r()),ti=(g<18?4:6)+(r()<.5?0:1);let N=new Float32Array(w*h);for(let i=0;i<N.length;i++)N[i]=r();N=weich(N,w,h,S*.55);let m=0,q=0;for(const x of N)m+=x;m/=N.length;for(const x of N)q+=(x-m)**2;q=Math.sqrt(q/N.length);
  for(let y=0;y<SH;y++)for(let x=0;x<SW;x++){let R=0,G=0,B=0,A=0;for(let j=0;j<S;j++)for(let i=0;i<S;i++){const yy=y+(j+.5)/S,xx=x+(i+.5)/S-SW/2,t=(yy-(SH-3-g))/g;if(t<0||t>=1)continue;const tt=Math.min(1,t/.93),ph=tt*ti%1;let b=br*(.05+.95*tt**.92)*(.66+.4*ph);b*=1+.1*Math.sin(xx*2.3+v*2+Math.floor(tt*ti)*1.7);
    if(t<=.93&&Math.abs(xx)<b){const u=xx/Math.max(b,.1),li=kl(.62-.52*u,0,1)*(1.05-.55*ph),n=(N[(y*S+j)*w+x*S+i]-m)/q,s=1/(1+Math.exp(-((.62-ph)*5.5-1.6*u+.75*n-1.35)));R+=(20+40*li)*(1-s)+(196+54*li)*s;G+=(42+62*li)*(1-s)+(214+38*li)*s;B+=(30+38*li)*(1-s)+(232+22*li)*s;A++}
    else if(t>.9&&Math.abs(xx)<Math.max(.5,g*.035)){R+=62;G+=48;B+=38;A++}}
   if(A){const o=((a*6+v)*SH*SW+y*SW+x)*4;SP[o]=R/A;SP[o+1]=G/A;SP[o+2]=B/A;SP[o+3]=A/S/S*255}}}})}
let SCH=null;function schattenform(){if(SCH)return;let s=new Float32Array(34*22);const c=Math.cos(.384),n=Math.sin(.384);for(let y=0;y<22;y++)for(let x=0;x<34;x++){const a=(x-15)*c+(y-9)*n,b=-(x-15)*n+(y-9)*c;s[y*34+x]=(a/13)**2+(b/4)**2<1?1:0}SCH=weich(s,34,22,1.4)}

// ---------- ein Block: X,Y,W,H in Weltpixeln der Stufe z ----------
async function block(z,X,Y,W,H,schwelle,baum){const n=W*H,R=new Float32Array(n),G=new Float32Array(n),B=new Float32Array(n),L=new Float32Array(n),leer=new Uint8Array(n);let fehlt=0;
 const hz=Math.min(14,z),k=2**(z-hz),hx=Math.floor(X/k)-2,hy=Math.floor(Y/k)-2,hw=Math.ceil(W/k)+5,hh=Math.ceil(H/k)+5;let E=new Float32Array(hw*hh);
 await Promise.all([feld(LUFT,z,X,Y,W,H,(i,d,j)=>{if(!d||(d[j]>251&&d[j+1]>251&&d[j+2]>251)){leer[i]=1;fehlt++;R[i]=G[i]=B[i]=L[i]=150;return}R[i]=d[j];G[i]=d[j+1];B[i]=d[j+2];L[i]=.299*d[j]+.587*d[j+1]+.114*d[j+2]}),
  feld(HOEHE,hz,hx,hy,hw,hh,(i,d,j)=>{E[i]=d?d[j]*256+d[j+1]+d[j+2]/256-32768:0})]);
 E=weich(E,hw,hh,.8);const la=Math.atan(Math.sinh(Math.PI*(1-2*(Y+H/2)/256/2**z))),cell=40075016.7*Math.cos(la)/256/2**hz;
 const Lw=weich(L,W,H,1.2),Lm=weich(L,W,H,z>=16?7:z===15?4:2.5),ab=new Float32Array(n);{const g=weich(L,W,H,2);for(let i=0;i<n;i++)ab[i]=Math.abs(L[i]-g[i])}const sd=weich(ab,W,H,3);
 const gx=new Float32Array(n),gy=new Float32Array(n),alt=new Float32Array(n),sh=new Float32Array(n),schnee=new Float32Array(n),wald=new Float32Array(n),eis=new Float32Array(n);
 const G0=Math.PI/180,lv=(az,el)=>[Math.sin(az*G0)*Math.cos(el*G0),-Math.cos(az*G0)*Math.cos(el*G0),Math.sin(el*G0)],[l0,l1,l2]=lv(305,38),[m0,m1,m2]=lv(250,55),flach=.75*Math.sin(38*Math.PI/180)+.25*Math.sin(55*Math.PI/180);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,fx=(X+x+.5)/k-hx-.5,fy=(Y+y+.5)/k-hy-.5,a=fx|0,b=fy|0,u=fx-a,v=fy-b,o=b*hw+a,q=(m)=>(E[m]*(1-u)+E[m+1]*u)*(1-v)+(E[m+hw]*(1-u)+E[m+hw+1]*u)*v;
  const dx=(q(o+1)-q(o-1))/(2*cell),dy=(b>0&&b<hh-2?(q(o+hw)-q(o-hw)):0)/(2*cell),nz=1/Math.sqrt(dx*dx+dy*dy+1);gx[i]=dx;gy[i]=dy;alt[i]=q(o);
  const s=(.75*Math.max(0,(-dx*l0-dy*l1+l2)*nz)+.25*Math.max(0,(-dx*m0-dy*m1+m2)*nz))/flach;sh[i]=kl(s,.35,1.45);
  const steil=Math.hypot(dx,dy);let sc=ss(schwelle-12,schwelle+12,.55*Lw[i]+.45*Lm[i]);
  const hoch=ss(1900,2120,alt[i]);if(hoch>0)sc=sc*(1-hoch)+Math.max(sc*.6,1-.8*ss(.72,1.25,steil))*hoch; // ueber der Baumgrenze: Fels nur im Steilen
  const gruen=ss(-10,2,G[i]-R[i]);if(leer[i])sc=1;else if(hoch<1&&sc<1)sc=Math.max(sc,(1-gruen)*.55*(1-hoch));
  const w=(steil<.035&&sd[i]<2.4&&Lm[i]<schwelle-4&&!leer[i])?1:0;schnee[i]=sc;eis[i]=w;wald[i]=hoch}
 // Wasser: nur zusammenhaengende glatte, ebene Flaechen
 const e2=weich(eis,W,H,z>=16?4:2);for(let i=0;i<n;i++)eis[i]=ss(.55,.8,e2[i]);
 for(let i=0;i<n;i++){const h=wald[i];wald[i]=(1-schnee[i])*(1-eis[i]);if(h>.5)wald[i]*=2*(1-h)}
 const ver=z>=16?[5,4]:[2,2];let sch=new Float32Array(n);for(let y=ver[1];y<H;y++)for(let x=ver[0];x<W;x++)sch[y*W+x]=wald[(y-ver[1])*W+x-ver[0]];sch=weich(sch,W,H,z>=16?2.2:1.2);
 const O=new Uint8ClampedArray(n*4);
 for(let i=0;i<n;i++){const s=sh[i],d=kl((L[i]-Lm[i])/40,-1,1),t=kl((s-.45)/.62,0,1),q=.3*sch[i]*schnee[i];
  let r=(164+82*t+d*9)*(1-q*1.1),g=(192+58*t+d*9)*(1-q*.85),b=(222+33*t+d*9)*(1-q*.55);
  const f=kl(.35+.68*s,.55,1.3);let p=kl((L[i]-Lm[i])/16,0,1)*(.35+.45*kl((alt[i]-900)/800,0,1));const fels=ss(1900,2120,alt[i]);
  const hf=.6+.35*kl(s,.5,1.1);let R1=(18+.62*L[i]+d*26)*f,G1=(32+.8*L[i]+d*26)*f,B1=(30+.62*L[i]+d*26)*f;if(fels>0){const m=(52+.72*L[i]+d*30)*f;R1+=(m-R1)*fels;G1+=(m*1.01-G1)*fels;B1+=(m*1.06-B1)*fels}
  R1=R1*(1-p)+228*hf*p;G1=G1*(1-p)+236*hf*p;B1=B1*(1-p)+244*hf*p;const c=schnee[i];r=R1*(1-c)+r*c;g=G1*(1-c)+g*c;b=B1*(1-c)+b*c;
  const w=eis[i];r+=(160-r)*w;g+=(190-g)*w;b+=(214-b)*w;const dach=.75*ss(18,50,R[i]-G[i])*c*(leer[i]?0:1)*(alt[i]<1900?1:0);r+=(R[i]-r)*dach;g+=(G[i]-g)*dach;b+=(B[i]-b)*dach;O[i*4]=r;O[i*4+1]=g;O[i*4+2]=b;O[i*4+3]=255}
 if(!baum)return{O,W,H};
 // auf doppelte Aufloesung und Baeume setzen
 tannen();schattenform();const W2=W*2,H2=H*2,Z=new Uint8ClampedArray(W2*H2*4);
 for(let y=0;y<H2;y++){const fy=kl((y+.5)/2-.5,0,H-1.001),b=fy|0,v=fy-b;for(let x=0;x<W2;x++){const fx=kl((x+.5)/2-.5,0,W-1.001),a=fx|0,u=fx-a,i=(b*W+a)*4,j=i+W*4,o=(y*W2+x)*4;for(let c=0;c<3;c++)Z[o+c]=(O[i+c]*(1-u)+O[i+4+c]*u)*(1-v)+(O[j+c]*(1-u)+O[j+4+c]*u)*v;Z[o+3]=255}}
 const sx=9.6,sy=8.2,P=[];for(let r=Math.floor(Y*2/sy)-1;r*sy<(Y+H)*2+sy;r++)for(let c=Math.floor(X*2/sx)-1;c*sx<(X+W)*2+sx;c++){
  const x=(c+.5*(r&1)+(hash(c,r,1)-.5)*.84)*sx-X*2,y=(r+(hash(c,r,2)-.5)*.84)*sy-Y*2;if(x<0||y<0||x>=W2||y>=H2)continue;const i=(y>>1)*W+(x>>1);if(wald[i]*255<95+70*hash(c,r,3))continue;
  const al=alt[i],f=al<1500?1:al<1750?1-.3*(al-1500)/250:Math.max(.3,.7-.4*(al-1750)/250),g=(26.5+4.6*(hash(c,r,4)+hash(c,r,5)+hash(c,r,6)-1.5)*2)*f;const a=kl(Math.round((g-9)/25*8),0,8);P.push([x|0,(y+GR[a]*.38)|0,a*6+(hash(c,r,7)*6|0),GR[a]/34,kl(.62+.42*sh[i],.72,1.12)*(.93+.14*hash(c,r,8))])}
 const M=new Float32Array(W2*H2);for(const[x,y,,g]of P)for(let b=0;b<22;b++){const q=y-5+b;if(q<0||q>=H2)continue;for(let a=0;a<34;a++){const p=x-3+a;if(p<0||p>=W2)continue;const v=SCH[b*34+a]*g,o=q*W2+p;if(v>M[o])M[o]=v}}
 for(let i=0;i<M.length;i++)if(M[i]>.01){Z[i*4]*=1-M[i]*.56;Z[i*4+1]*=1-M[i]*.45;Z[i*4+2]*=1-M[i]*.3}
 P.sort((a,b)=>a[1]-b[1]);for(const[x,y,k2,,h]of P){const x0=x-13,y0=y-SH+3;for(let b=0;b<SH;b++){const q=y0+b;if(q<0||q>=H2)continue;for(let a=0;a<SW;a++){const p=x0+a;if(p<0||p>=W2)continue;const s=(k2*SH*SW+b*SW+a)*4,A=SP[s+3]/255;if(!A)continue;const o=(q*W2+p)*4;for(let c=0;c<3;c++)Z[o+c]+=(SP[s+c]*h-Z[o+c])*A}}}
 return{O:Z,W:W2,H:H2}}
async function bild(b,x,y,w,h,q){const c=new OffscreenCanvas(w,h),g=c.getContext('2d');g.putImageData(new ImageData(b.O,b.W,b.H),-x,-y);return c.convertToBlob({type:'image/jpeg',quality:q})}
// Schwelle zwischen dunklem Wald und offener Flaeche aus dem Gebiet selbst bestimmen (Otsu)
async function schwelle(z,T){const h=new Float64Array(256);let n=0;await Promise.all(T.map(async([x,y])=>{const d=await kachel(LUFT(z,x,y));if(!d)return;const L=new Float32Array(65536);for(let i=0;i<65536;i++)L[i]=.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2];const m=weich(L,256,256,2.5);for(let i=0;i<65536;i+=5)if(m[i]<200&&d[i*4+1]>=d[i*4]-4){h[m[i]|0]++;n++}}));
 if(n<5000)return 62;let s=0,sb=0,wb=0,best=0,t=62;for(let i=0;i<256;i++)s+=i*h[i];for(let i=0;i<256;i++){wb+=h[i];if(!wb||wb===n)continue;sb+=i*h[i];const a=sb/wb,b=(s-sb)/(n-wb),v=wb*(n-wb)*(a-b)**2;if(v>best){best=v;t=i}}return kl(t,50,92)}

onmessage=async e=>{const a=e.data;try{
 const kiste=await caches.open(a.kiste),da0=new Set((await kiste.keys()).map(r=>r.url)),voll=u=>new URL(u,a.basis).href,rein=(u,b)=>kiste.put(voll(u),new Response(b,{headers:{'Content-Type':'image/jpeg'}}));
 let t=a.schwelle;if(!t){t=await schwelle(a.gz,a.probe);postMessage({art:'schwelle',t})}
 let n=0;const melde=(u,b)=>postMessage({art:'fertig',u,b,n:++n,geladen});
 if(a.vorab&&!da0.has(voll(a.vorab.u))){const v=a.vorab,b=await block(v.z,v.x,v.y,v.w,v.h,t,false),B=await bild(b,0,0,v.w,v.h,.8);await rein(v.u,B);postMessage({art:'vorab',u:v.u,b:B})}
 for(const g of a.grund){if(da0.has(voll(g.u))){melde(g.u);continue}const r=24,b=await block(a.gz,g.x*256-r,g.y*256-r,g.w*256+2*r,g.h*256+2*r,t,false),B=await bild(b,r,r,g.w*256,g.h*256,.8);await rein(g.u,B);melde(g.u,B)}
 const holen=f=>{if(f)for(let y=-1;y<3;y++)for(let x=-1;x<3;x++)kachel(LUFT(16,f[0]+x,f[1]+y)).catch(()=>{})};
 for(let nr=0;nr<a.fein.length;nr++){const f=a.fein[nr];const U=[];for(let j=0;j<2;j++)for(let i=0;i<2;i++)U.push([`${a.ordner}/fein/${f[0]+i}/${f[1]+j}.jpg`,i,j]);if(U.every(q=>da0.has(voll(q[0])))){melde(U[0][0]);continue}
  const r=26;holen(a.fein[nr+1]);const b=await block(16,f[0]*256-r,f[1]*256-r,512+2*r,512+2*r,t,true);for(const[u,i,j]of U)await rein(u,await bild(b,2*r+i*512,2*r+j*512,512,512,.72));melde(U[0][0])}
 postMessage({art:'ende',geladen})}catch(x){postMessage({art:'fehler',text:String(x?.name||'')+' '+String(x?.message||x)})}};
