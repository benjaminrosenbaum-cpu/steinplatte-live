// Berechnet auf dem Handy aus Luftbild (basemap.at, swisstopo, Land Suedtirol, in Norwegen Sentinel-2) und Gelaende (Terrain Tiles) eine Winterkarte mit gezeichneten Baeumen
// Amtliche Luftbilder je Land. Fehlt an der Grenze etwas, fuellt das Bild des Nachbarlandes die Luecke
const QUELLE={NO:1,A:(z,x,y)=>`https://mapsneu.wien.gv.at/basemap/bmaporthofoto30cm/normal/google3857/${z}/${y}/${x}.jpeg`,CH:(z,x,y)=>`https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/${z}/${x}/${y}.jpeg`,IT:(z,x,y)=>`https://geoservices.buergernetz.bz.it/mapproxy/root/wmts/p_bz-Orthoimagery:Aerial-2023-RGB/EPSG_3857/${z}/${x}/${y}.png`};
const RAHMEN={A:[9.4,46.3,17.3,49.1],CH:[5.8,45.7,10.6,47.9],IT:[10.3,46.15,12.55,47.15]};let LAND='A';
const leer1=(d,j)=>d[j+3]<128||d[j]>251&&d[j+1]>251&&d[j+2]>251;
// Norwegen: Satellitenbild Sentinel-2 (Kartverket, CC BY 4.0), rund 10 m je Bildpunkt, als fertige Kacheln der Stufe 13 im Ordner no/. Feinere Stufen weich vergroessert, groebere gemittelt
const NOZ=13,nok=(x,y)=>kachel(new URL(`no/${x}/${y}.webp`,location.href).href),noM=new Map();
function LUFT_NO(z,x,y){const k=z+'/'+x+'/'+y;let p=noM.get(k);if(p){noM.delete(k);noM.set(k,p);return p}p=noBild(z,x,y);noM.set(k,p);p.catch(()=>noM.delete(k));while(noM.size>60)noM.delete(noM.keys().next().value);return p}
async function noBild(z,x,y){const O=new Uint8ClampedArray(262144);O.fill(255);let da=false;
 if(z<=NOZ){const f=2**(NOZ-z);if(f>8)return null;const q=256/f;for(let b=0;b<f;b++)for(let a=0;a<f;a++){const d=await nok(x*f+a,y*f+b);if(!d)continue;da=true;
   for(let v=0;v<q;v++)for(let u=0;u<q;u++)for(let c=0;c<3;c++){let s=0;for(let j=0;j<f;j++)for(let i=0;i<f;i++)s+=d[((v*f+j)*256+u*f+i)*4+c];O[((b*q+v)*256+a*q+u)*4+c]=s/f/f}}return da?O:null}
 // Ausschnitt mit Rand aus bis zu vier Kacheln, danach kubisch vergroessern
 const f=2**(z-NOZ),X=x*256/f,Y=y*256/f,n=256/f,x0=Math.floor(X)-2,y0=Math.floor(Y)-2,w=Math.ceil(n)+5,S=new Float32Array(w*w*3).fill(255),T=new Map();
 for(const b of new Set([y0,y0+w-1].map(v=>Math.floor(v/256))))for(const a of new Set([x0,x0+w-1].map(v=>Math.floor(v/256))))T.set(a+'/'+b,await nok(a,b));
 for(let v=0;v<w;v++)for(let u=0;u<w;u++){const a=x0+u,b=y0+v,d=T.get(Math.floor(a/256)+'/'+Math.floor(b/256));if(!d)continue;da=true;const i=((b&255)*256+(a&255))*4;for(let c=0;c<3;c++)S[(v*w+u)*3+c]=d[i+c]}
 if(!da)return null;const B=t=>{const a=1-t;return[a*a*a/6,(3*t*t*t-6*t*t+4)/6,(3*a*a*a-6*a*a+4)/6,t*t*t/6]},K=o=>Array.from({length:256},(_,i)=>{const p=(i+.5)/f-.5+o,q=Math.floor(p);return[q-1,B(p-q)]}),kx=K(X-x0),ky=K(Y-y0),H=new Float32Array(256*w*3);
 for(let v=0;v<w;v++)for(let u=0;u<256;u++){const[q,g]=kx[u];for(let c=0;c<3;c++)H[(v*256+u)*3+c]=g[0]*S[(v*w+q)*3+c]+g[1]*S[(v*w+q+1)*3+c]+g[2]*S[(v*w+q+2)*3+c]+g[3]*S[(v*w+q+3)*3+c]}
 for(let v=0;v<256;v++){const[q,g]=ky[v];for(let u=0;u<256;u++){const o=(v*256+u)*4,e=(q*256+u)*3,C=[0,1,2].map(c=>g[0]*H[e+c]+g[1]*H[e+768+c]+g[2]*H[e+1536+c]+g[3]*H[e+2304+c]);
  // Wald bekommt eine feine Koernung, sonst wirkt er vergroessert glatt wie Wasser
  const gr=C[1]-Math.max(C[0],C[2]),k=gr>1?(hash(x*256+u,y*256+v,9)-.5)*Math.min(1,gr/6)*26:0;for(let c=0;c<3;c++)O[o+c]=C[c]+k}}
 return O}
async function LUFT(z,x,y){if(LAND==='NO')return LUFT_NO(z,x,y);const n=2**z,lo=(x+.5)/n*360-180,la=Math.atan(Math.sinh(Math.PI*(1-2*(y+.5)/n)))*180/Math.PI;let bild=null;
 for(const l of[LAND,...['A','CH','IT'].filter(l=>l!==LAND)]){const r=RAHMEN[l];if(l!==LAND&&(lo<r[0]||la<r[1]||lo>r[2]||la>r[3]))continue;const d=await kachel(QUELLE[l](z,x,y));if(!d)continue;
  if(bild){for(let j=0;j<262144;j+=4)if(leer1(bild,j)&&!leer1(d,j)){bild[j]=d[j];bild[j+1]=d[j+1];bild[j+2]=d[j+2];bild[j+3]=255}}else bild=d.slice();
  let k=0;for(let j=0;j<262144;j+=64)if(leer1(bild,j))k++;if(k<80)break}
 if(bild)for(let j=0;j<262144;j+=4)if(bild[j+3]<128)bild[j]=bild[j+1]=bild[j+2]=bild[j+3]=255;return bild}
const HOEHE=(z,x,y)=>kachel(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`);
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
async function feld(fn,z,X,Y,W,H,ziel){const T=[];for(let y=Math.floor(Y/256);y*256<Y+H;y++)for(let x=Math.floor(X/256);x*256<X+W;x++)T.push([x,y,fn(z,x,y)]);
 for(const[x,y,p]of T){const d=await p,x0=Math.max(X,x*256),x1=Math.min(X+W,x*256+256),y0=Math.max(Y,y*256),y1=Math.min(Y+H,y*256+256);for(let v=y0;v<y1;v++)for(let u=x0;u<x1;u++)ziel((v-Y)*W+u-X,d,((v-y*256)*256+u-x*256)*4)}}
// ---------- ein Block: X,Y,W,H in Weltpixeln der Stufe z ----------
async function block(z,X,Y,W,H,schwelle,baum){const n=W*H,R=new Float32Array(n),G=new Float32Array(n),B=new Float32Array(n),L=new Float32Array(n),leer=new Uint8Array(n);let fehlt=0;
 const hz=Math.min(14,z),k=2**(z-hz),hx=Math.floor(X/k)-2,hy=Math.floor(Y/k)-2,hw=Math.ceil(W/k)+5,hh=Math.ceil(H/k)+5;let E=new Float32Array(hw*hh);
 await Promise.all([feld(LUFT,z,X,Y,W,H,(i,d,j)=>{if(!d||(d[j]>251&&d[j+1]>251&&d[j+2]>251)){leer[i]=1;fehlt++;R[i]=G[i]=B[i]=L[i]=150;return}R[i]=d[j];G[i]=d[j+1];B[i]=d[j+2];L[i]=.299*d[j]+.587*d[j+1]+.114*d[j+2]}),
  feld(HOEHE,hz,hx,hy,hw,hh,(i,d,j)=>{E[i]=d?d[j]*256+d[j+1]+d[j+2]/256-32768:0})]);
 E=weich(E,hw,hh,.8);const la=Math.atan(Math.sinh(Math.PI*(1-2*(Y+H/2)/256/2**z))),cell=40075016.7*Math.cos(la)/256/2**hz,hv=LAND==='NO'?(la>1.15?1300:800):0;/* tiefere Baumgrenze */
 const Lw=weich(L,W,H,1.2),gz=Math.max(1,2**(z-16)),Lm=weich(L,W,H,z>=16?7*gz:z===15?4:2.5),ab=new Float32Array(n);{const g=weich(L,W,H,2*gz);for(let i=0;i<n;i++)ab[i]=Math.abs(L[i]-g[i])}const sd=weich(ab,W,H,3*gz);
 const gx=new Float32Array(n),gy=new Float32Array(n),alt=new Float32Array(n),sh=new Float32Array(n),schnee=new Float32Array(n),wald=new Float32Array(n),eis=new Float32Array(n);
 const G0=Math.PI/180,lv=(az,el)=>[Math.sin(az*G0)*Math.cos(el*G0),-Math.cos(az*G0)*Math.cos(el*G0),Math.sin(el*G0)],[l0,l1,l2]=lv(305,38),[m0,m1,m2]=lv(250,55),flach=.75*Math.sin(38*Math.PI/180)+.25*Math.sin(55*Math.PI/180);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,fx=(X+x+.5)/k-hx-.5,fy=(Y+y+.5)/k-hy-.5,a=fx|0,b=fy|0,u=fx-a,v=fy-b,o=b*hw+a,q=(m)=>(E[m]*(1-u)+E[m+1]*u)*(1-v)+(E[m+hw]*(1-u)+E[m+hw+1]*u)*v;
  const dx=(q(o+1)-q(o-1))/(2*cell),dy=(b>0&&b<hh-2?(q(o+hw)-q(o-hw)):0)/(2*cell),nz=1/Math.sqrt(dx*dx+dy*dy+1);gx[i]=dx;gy[i]=dy;alt[i]=q(o)+hv;
  const s=(.75*Math.max(0,(-dx*l0-dy*l1+l2)*nz)+.25*Math.max(0,(-dx*m0-dy*m1+m2)*nz))/flach;sh[i]=kl(s,.35,1.45);
  const steil=Math.hypot(dx,dy);let sc=ss(schwelle-12,schwelle+12,.55*Lw[i]+.45*Lm[i]);
  const hoch=ss(1900,2120,alt[i]);if(hoch>0)sc=sc*(1-hoch)+Math.max(sc*.6,1-.8*ss(.72,1.25,steil))*hoch; // ueber der Baumgrenze: Fels nur im Steilen
  const gruen=ss(-10,2,G[i]-R[i]);if(leer[i])sc=1;else if(hoch<1&&sc<1)sc=Math.max(sc,(1-gruen)*.55*(1-hoch));
  const w=(steil<.035&&sd[i]<2.4&&Lm[i]<schwelle-4&&!leer[i])?1:0;schnee[i]=sc;eis[i]=w;wald[i]=hoch}
 // Wasser: nur zusammenhaengende glatte, ebene Flaechen
 const e2=weich(eis,W,H,z>=16?4*gz:2);for(let i=0;i<n;i++)eis[i]=ss(.55,.8,e2[i]);
 for(let i=0;i<n;i++){const h=wald[i];wald[i]=(1-schnee[i])*(1-eis[i]);if(h>.5)wald[i]*=2*(1-h)}
 const ver=z>=16?[5*gz,4*gz]:[2,2];let sch=new Float32Array(n);for(let y=ver[1];y<H;y++)for(let x=ver[0];x<W;x++)sch[y*W+x]=wald[(y-ver[1])*W+x-ver[0]];sch=weich(sch,W,H,z>=16?2.2*gz:1.2);
 const O=new Uint8ClampedArray(n*4);
 for(let i=0;i<n;i++){const s=sh[i],d=kl((L[i]-Lm[i])/40,-1,1),t=kl((s-.45)/.62,0,1),q=.3*sch[i]*schnee[i];
  let r=(164+82*t+d*9)*(1-q*1.1),g=(192+58*t+d*9)*(1-q*.85),b=(222+33*t+d*9)*(1-q*.55);
  const f=kl(.35+.68*s,.55,1.3);let p=kl((L[i]-Lm[i])/16,0,1)*(.35+.45*kl((alt[i]-900)/800,0,1));const fels=ss(1900,2120,alt[i]);
  const hf=.6+.35*kl(s,.5,1.1);let R1=(18+.62*L[i]+d*26)*f,G1=(32+.8*L[i]+d*26)*f,B1=(30+.62*L[i]+d*26)*f;if(fels>0){const m=(52+.72*L[i]+d*30)*f;R1+=(m-R1)*fels;G1+=(m*1.01-G1)*fels;B1+=(m*1.06-B1)*fels}
  R1=R1*(1-p)+228*hf*p;G1=G1*(1-p)+236*hf*p;B1=B1*(1-p)+244*hf*p;const c=schnee[i];r=R1*(1-c)+r*c;g=G1*(1-c)+g*c;b=B1*(1-c)+b*c;
  const w=eis[i];r+=(160-r)*w;g+=(190-g)*w;b+=(214-b)*w;const dach=.75*ss(18,50,R[i]-G[i])*c*(leer[i]?0:1)*(alt[i]<1900?1:0);r+=(R[i]-r)*dach;g+=(G[i]-g)*dach;b+=(B[i]-b)*dach;O[i*4]=r;O[i*4+1]=g;O[i*4+2]=b;O[i*4+3]=255}
 if(!baum)return{O,W,H,fehlt:fehlt/n};
 // Nahbild: doppelte Aufloesung aus dem echten Luftbild, Kronen, Schatten, Felsen und Wege bleiben erhalten, darauf liegt Schnee
 const fu=z>16?1:2,W2=W*fu,H2=H*fu,Z=new Uint8ClampedArray(W2*H2*4),cr=t=>[((-.5*t+1)*t-.5)*t,((1.5*t-2.5)*t)*t+1,((-1.5*t+2)*t+.5)*t,((.5*t-.5)*t)*t],ga=cr(.25),gb=cr(.75);
 const hoch2=A=>{const T=new Float32Array(W2*H),U=new Float32Array(W2*H2);for(let y=0;y<H;y++)for(let x=0;x<W2;x++){const q=x&1?ga:gb,a=(x>>1)-(x&1?1:2);let v=0;for(let k=0;k<4;k++)v+=q[k]*A[y*W+kl(a+k,0,W-1)];T[y*W2+x]=v}
  for(let y=0;y<H2;y++){const q=y&1?ga:gb,a=(y>>1)-(y&1?1:2),r=[0,1,2,3].map(k=>kl(a+k,0,H-1)*W2);for(let x=0;x<W2;x++)U[y*W2+x]=q[0]*T[r[0]+x]+q[1]*T[r[1]+x]+q[2]*T[r[2]+x]+q[3]*T[r[3]+x]}return U};
 const tex=new Float32Array(n);for(let i=0;i<n;i++)tex[i]=ss(4.2,8.5,sd[i])*ss(3,13,G[i]-R[i]); // sonniger Laubwald ist hell, aber rau
 const tx=weich(tex,W,H,3*gz),[R2,G2,B2]=fu>1?[hoch2(R),hoch2(G),hoch2(B)]:[R,G,B];
 for(let y=0;y<H2;y++){const fy=kl((y+.5)/fu-.5,0,H-1.001),b0=fy|0,v=fy-b0;for(let x=0;x<W2;x++){const fx=kl((x+.5)/fu-.5,0,W-1.001),a0=fx|0,u=fx-a0,i=b0*W+a0,o=(y*W2+x)*4,m=A=>(A[i]*(1-u)+A[i+1]*u)*(1-v)+(A[i+W]*(1-u)+A[i+W+1]*u)*v;
  const p=y*W2+x,r0=R2[p],g0=G2[p],b1=B2[p],l=.299*r0+.587*g0+.114*b1,lm=m(Lm),al=m(alt),s=m(sh),le=m(leer),ho=ss(1950,2150,al),dl=l-lm;
  let c=ss(schwelle-12,schwelle+14,.34*l+.46*m(Lw)+.2*lm-2)*ss(schwelle-20,schwelle+2,lm);c*=1-.88*m(tx)*(1-ss(26,60,dl));if(ho>0){const f2=ss(-34,-8,dl);c=c*(1-ho)+Math.max(c*.7,.25+.75*f2)*ho}if(le>.3)c=1;
  // Wald: Farben des Fotos, winterlich entsaettigt, Schnee auf den besonnten Kronen
  const gr=.299*r0+.587*g0+.114*b1,e=.5-.42*ss(schwelle-6,schwelle+16,lm)*(1-m(tx)),k=1.3;let r=(gr+(r0-gr)*e)*k*.93,g=(gr+(g0-gr)*e)*k,b=(gr+(b1-gr)*e)*k*.94+7;const f=.74+.32*kl(s,.4,1.2);r=r*f+7;g=g*f+9;b=b*f+7;const kr=ss(1,30,dl)*(.4+.25*kl((al-800)/900,0,1));r+=(196*f+18-r)*kr;g+=(211*f+18-g)*kr;b+=(229*f+18-b)*kr;
  // Schnee: Gelaendelicht und die feinen Strukturen des Fotos
  const t=kl((s-.45)/.62,0,1),d=dl<0?-.75*(1-Math.exp(dl/26)):Math.min(1,dl/34),ko=(hash(X*2+x,Y*2+y,5)-.5)*3.2,q=.3*m(sch);let rs=(168+80*t+d*17+ko)*(1-q*1.1),gs=(195+56*t+d*15.500+ko)*(1-q*.85),bs=(224+31*t+d*11+ko)*(1-q*.55);
  const w=m(eis);rs+=(160-rs)*w;gs+=(190-gs)*w;bs+=(214-bs)*w;const da2=.8*ss(18,50,r0-g0)*(1-le)*(al<1900?1:0);rs+=(r0-rs)*da2;gs+=(g0-gs)*da2;bs+=(b1-bs)*da2;
  Z[o]=r+(rs-r)*c;Z[o+1]=g+(gs-g)*c;Z[o+2]=b+(bs-b)*c;Z[o+3]=255}}
 return{O:Z,W:W2,H:H2,fehlt:fehlt/n}}
// Safari packt JPEG bei gleicher Guetezahl doppelt so gross wie Chrome. Diese Werte ergeben dort rund ein Drittel weniger Platz und messbar mindestens die Bildguete von Chrome
const SAF=/AppleWebKit/.test(navigator.userAgent)&&!/Chrome\//.test(navigator.userAgent),QF=SAF?.55:.72,QN=SAF?.5:.8,QG=SAF?.55:.8;
async function bild(b,x,y,w,h,q){const c=new OffscreenCanvas(w,h),g=c.getContext('2d');g.putImageData(new ImageData(b.O,b.W,b.H),-x,-y);return c.convertToBlob({type:'image/jpeg',quality:q})}
// Schwelle zwischen dunklem Wald und offener Flaeche aus dem Gebiet selbst bestimmen (Otsu)
async function schwelle(z,T){const h=new Float64Array(256);let n=0;await Promise.all(T.map(async([x,y])=>{const d=await LUFT(z,x,y);if(!d)return;const L=new Float32Array(65536);for(let i=0;i<65536;i++)L[i]=.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2];const m=weich(L,256,256,2.5);for(let i=0;i<65536;i+=5)if(m[i]<200&&d[i*4+1]>=d[i*4]-4){h[m[i]|0]++;n++}}));
 if(n<5000)return 62;let s=0,sb=0,wb=0,best=0,t=62;for(let i=0;i<256;i++)s+=i*h[i];for(let i=0;i<256;i++){wb+=h[i];if(!wb||wb===n)continue;sb+=i*h[i];const a=sb/wb,b=(s-sb)/(n-wb),v=wb*(n-wb)*(a-b)**2;if(v>best){best=v;t=i}}return kl(t,50,92)}

// Nahstufe: ein Kartenstueck der Stufe 17 aus dem feinsten Luftbild (rund 40 cm je Bildpunkt)
async function nahstueck(a){const kiste=await caches.open(a.kiste),u=new URL(`${a.ordner}/foto17/${a.x}/${a.y}.jpg`,a.basis).href;if(await kiste.match(u))return{da:true};const r=40,b=await block(18,a.x*512-r,a.y*512-r,512+2*r,512+2*r,a.schwelle,true);if(b.fehlt>.15)return{leer:true};await kiste.put(u,new Response(await bild(b,r,r,512,512,QN),{headers:{'Content-Type':'image/jpeg','X-Q':'2'}}));return{neu:true}}
// Dasselbe fuer die mittlere Hoehe: vier Kartenstuecke der Stufe 16, wie sie sonst nur entlang der Pisten berechnet werden
async function mittelstueck(a){const kiste=await caches.open(a.kiste),U=[];for(let j=0;j<2;j++)for(let i=0;i<2;i++)U.push([new URL(`${a.ordner}/foto/${a.x*2+i}/${a.y*2+j}.jpg`,a.basis).href,i,j]);if((await Promise.all(U.map(u=>kiste.match(u[0])))).every(Boolean))return{da:true};
 const r=26,b=await block(16,a.x*512-r,a.y*512-r,512+2*r,512+2*r,a.schwelle,true);if(b.fehlt>.15)return{leer:true};for(const[u,i,j]of U)await kiste.put(u,new Response(await bild(b,2*r+i*512,2*r+j*512,512,512,QF),{headers:{'Content-Type':'image/jpeg','X-Q':'2'}}));return{neu:true}}
onmessage=async e=>{const a=e.data;LAND=QUELLE[a.land]?a.land:'A';if(a.nah){try{postMessage({art:'nah',x:a.x,y:a.y,mittel:a.mittel,...await(a.mittel?mittelstueck:nahstueck)(a)})}catch{postMessage({art:'nah',x:a.x,y:a.y,mittel:a.mittel,fehler:true})}return}try{
 const kiste=await caches.open(a.kiste),da0=new Set((await kiste.keys()).map(r=>r.url)),voll=u=>new URL(u,a.basis).href,rein=(u,b)=>kiste.put(voll(u),new Response(b,{headers:{'Content-Type':'image/jpeg','X-Q':'2'}}));
 let t=a.schwelle;if(!t){t=await schwelle(a.gz,a.probe);postMessage({art:'schwelle',t})}
 let n=0;const melde=(u,b)=>postMessage({art:'fertig',u,b,n:++n,geladen});
 if(a.vorab&&!da0.has(voll(a.vorab.u))){const v=a.vorab,b=await block(v.z,v.x,v.y,v.w,v.h,t,false),B=await bild(b,0,0,v.w,v.h,QG);await rein(v.u,B);postMessage({art:'vorab',u:v.u,b:B})}
 for(const g of a.grund){if(da0.has(voll(g.u))){melde(g.u);continue}const r=24,b=await block(a.gz,g.x*256-r,g.y*256-r,g.w*256+2*r,g.h*256+2*r,t,false),B=await bild(b,r,r,g.w*256,g.h*256,QG);await rein(g.u,B);melde(g.u,B)}
 const holen=f=>{if(f)for(let y=-1;y<3;y++)for(let x=-1;x<3;x++)LUFT(16,f[0]+x,f[1]+y).catch(()=>{})};
 for(let nr=0;nr<a.fein.length;nr++){const f=a.fein[nr];const U=[];for(let j=0;j<2;j++)for(let i=0;i<2;i++)U.push([`${a.ordner}/foto/${f[0]+i}/${f[1]+j}.jpg`,i,j]);if(U.every(q=>da0.has(voll(q[0])))){melde(U[0][0]);continue}
  const r=26;holen(a.fein[nr+1]);const b=await block(16,f[0]*256-r,f[1]*256-r,512+2*r,512+2*r,t,true);for(const[u,i,j]of U)await rein(u,await bild(b,2*r+i*512,2*r+j*512,512,512,QF));melde(U[0][0])}
 postMessage({art:'ende',geladen})}catch(x){postMessage({art:'fehler',text:String(x?.name||'')+' '+String(x?.message||x)})}};
