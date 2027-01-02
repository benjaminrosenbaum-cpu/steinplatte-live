// Hintergrundarbeiter der 3D-Ansicht: setzt Bildkacheln zusammen, malt die Landschaft rundherum und pflanzt die Baeume
let GZ,X0,Y0,GW,GH,ORD,ST,COS,DZ,VOLL=12,UE,BASIS,kiste,hKiste,A,bloecke,SPERR=[],naechste=0;const offen=new Map();
const leinwand=(w,h)=>new OffscreenCanvas(w,h),adr=u=>new URL(u,BASIS).href;
const fragen=u=>new Promise(ja=>{const i=++naechste;offen.set(i,ja);postMessage({art:'bild',i,u})});
async function ausKiste(u){try{if(kiste){const a=await kiste.match(adr(u),{ignoreVary:true});return a?await a.blob():null}}catch{}return fragen(u)}
async function hoehenBild(z,x,y){const k=adr(`hoehe/${z}/${x}/${y}.png`);try{const h=await hKiste?.match(k.slice(0,-3)+'h');if(h)return new Blob([await h.arrayBuffer()],{type:'application/x-h'});const a=await hKiste?.match(k);if(a)return await a.blob()}catch{}
 let b;for(let v=0;;v++)try{const a=await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`,{signal:AbortSignal.timeout?.(12000)});if(!a.ok)throw Error('hoehe');b=await a.blob();break}catch(e){if(v>1)throw e;await new Promise(o=>setTimeout(o,700*(v+1)))}try{await hKiste?.put(k,new Response(b,{headers:{'Content-Type':'image/png'}}))}catch{}return b}
// Messfehler in den freien Hoehendaten: nadelspitze Tuerme, die rundum in 115 m Abstand mindestens 150 m abfallen, gibt es nicht. Durch die Umgebung ersetzen
function zacken(H,z){const r=Math.round(115/(40075016*COS/2**z/256));if(r<2||r>60)return 0;const W=256,s=Math.max(1,r>>2),K=[],D=Array.from({length:16},(_,i)=>[Math.round(Math.cos(i*Math.PI/8)*r),Math.round(Math.sin(i*Math.PI/8)*r)]);
 for(let y=0;y<W;y+=s)for(let x=0;x<W;x+=s){const g=H[y*W+x]-150;if(x+r<W&&H[y*W+x+r]>g||x>=r&&H[y*W+x-r]>g||y+r<W&&H[(y+r)*W+x]>g||y>=r&&H[(y-r)*W+x]>g)continue;K.push([H[y*W+x],x,y])}
 let n=0;K.sort((a,b)=>b[0]-a[0]);for(const[h,x,y]of K){if(H[y*W+x]!==h)continue;const R=[];let ok=true;for(const[a,b]of D){const u=x+a,v=y+b;if(u<0||v<0||u>=W||v>=W)continue;const q=H[v*W+u];if(q>h-150){ok=false;break}R.push([u,v,q])}if(!ok||R.length<8)continue;n++;
  const T=[];for(let v=Math.max(0,y-r);v<=Math.min(W-1,y+r);v++)for(let u=Math.max(0,x-r);u<=Math.min(W-1,x+r);u++){const d=Math.hypot(u-x,v-y)/r;if(d>=1)continue;let a=0,b=0;for(const[p,q,t]of R){const w=1/((p-u)**2+(q-v)**2+.5);a+=w*t;b+=w}const k=Math.min(1,(1-d)*4);T.push([v*W+u,H[v*W+u]*(1-k)+a/b*k])}for(const[i,t]of T)H[i]=t}
 return n}
// Hoehen Byte fuer Byte aus der PNG-Datei lesen, nie ueber eine Leinwand: Im privaten Modus veraendert Safari ausgelesene Bildpunkte absichtlich
// (Schutz vor Verfolgung). Ein einziger Schritt im roten Wert waeren 256 Hoehenmeter: Baeume in der Luft, falscher Schatten
async function pngLesen(b){const a=new Uint8Array(await b.arrayBuffer()),v=new DataView(a.buffer),T=[];if(v.getUint32(0)!==0x89504e47)throw Error('png');let p=8,w=0,h=0,n=0;while(p+8<=a.length){const l=v.getUint32(p),t=v.getUint32(p+4);if(t===0x49484452){w=v.getUint32(p+8);h=v.getUint32(p+12);n=a[p+16]===8&&!a[p+20]?{2:3,6:4}[a[p+17]]:0;if(!n)throw Error('png')}else if(t===0x49444154)T.push(a.subarray(p+8,p+8+l));else if(t===0x49454e44)break;p+=12+l}
 const r=new Uint8Array(await new Response(new Blob(T).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()),z=w*n,d=new Uint8Array(z*h);if(!z||r.length<(z+1)*h)throw Error('png');
 for(let y=0,q=0,o=0;y<h;y++){const f=r[q++];for(let x=0;x<z;x++,o++,q++){const L=x>=n?d[o-n]:0,U=y?d[o-z]:0;let e=0;if(f===1)e=L;else if(f===2)e=U;else if(f===3)e=(L+U)>>1;else if(f===4){const C=x>=n&&y?d[o-z-n]:0,k=L+U-C,A=Math.abs(k-L),B=Math.abs(k-U),D=Math.abs(k-C);e=A<=B&&A<=D?L:B<=D?U:C}d[o]=r[q]+e}}return{w,h,n,d}}
// Hoehen kompakt im Handyspeicher (Endung .h): auf 1/16 m gerundet (die Messung selbst ist auf mehrere Meter genau), Unterschied zu den Nachbarn, verpackt. Rund 60 % kleiner als das PNG
async function hAuspacken(b){const P=new Uint8Array(await new Response(b.slice(4).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());if(P.length!==131072)throw Error('h');const I=new Int32Array(65536),H=new Float32Array(65536);for(let y=0,i=0;y<256;y++)for(let x=0;x<256;x++,i++){const e=P[i]|P[65536+i]<<8,d=e&1?-(e+1>>1):e>>1,p=x&&y?I[i-1]+I[i-256]-I[i-257]:x?I[i-1]:y?I[i-256]:32000;H[i]=(I[i]=p+d)/16}return H}
async function hoehenAus(b){if(b.type==='application/x-h')return hAuspacken(b);try{const{w,h,n,d}=await pngLesen(b);if(w!==256||h!==256)throw Error('png');const H=new Float32Array(65536);for(let j=0,o=0;j<65536;j++,o+=n)H[j]=d[o]*256+d[o+1]+d[o+2]/256-32768;return H}catch{}
 let i;try{i=await createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'})}catch{i=await createImageBitmap(b)}const c=leinwand(256,256),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0);i.close();const d=g.getImageData(0,0,256,256).data,H=new Float32Array(65536);for(let j=0;j<65536;j++)H[j]=d[j*4]*256+d[j*4+1]+d[j*4+2]/256-32768;return H}
const hM=new Map();function feldZ(z,x,y){const k=z+'/'+x+'/'+y;if(hM.has(k)){const p=hM.get(k);hM.delete(k);hM.set(k,p);return p}
 const p=(async()=>{const H=await hoehenAus(await hoehenBild(z,x,y));zacken(H,z);return H})();
 hM.set(k,p);p.catch(()=>hM.delete(k));while(hM.size>24)hM.delete(hM.keys().next().value);return p}
const hoeheIn=(H,u,v)=>{const x=Math.max(0,Math.min(254.999,u*256-.5)),y=Math.max(0,Math.min(254.999,v*256-.5)),a=x|0,b=y|0,p=x-a,q=y-b,i=b*256+a;return(H[i]*(1-p)+H[i+1]*p)*(1-q)+(H[i+256]*(1-p)+H[i+257]*p)*q};
async function hoehe(X,Y,g){const n=2**DZ,x=Math.floor(X*n),y=Math.floor(Y*n),H=await feldZ(DZ,x,y);return(u,v)=>hoeheIn(H,(X+u*g)*n-x,(Y+v*g)*n-y)}
const altB=[];const bm=new Map(),bild=(u,max)=>{if(bm.has(u)){const p=bm.get(u);bm.delete(u);bm.set(u,p);return p}
 const p=A.ausKiste(u).then(b=>b?createImageBitmap(b):null).catch(()=>null);bm.set(u,p);p.then(b=>{if(!b)bm.delete(u)});
 while(bm.size>max){const k=bm.keys().next().value;altB.push(bm.get(k));bm.delete(k)}return p};
const nahU=(x,y)=>`${ORD}/foto17/${x}/${y}.jpg`,feinU=(x,y)=>ST?`bild/foto/${x}/${y}.webp`:`${ORD}/foto/${x}/${y}.jpg`;
// ---------- Schneelage: unterhalb der Schneegrenze kommen Wiesen und Wald in Winterfarben ohne Schnee heraus ----------
// SCHN: h Hoehenstufen in Metern, d Schneehoehe in cm, g wie gruen die Wiesen zu dieser Jahreszeit sind (0 braun bis 1 gruen)
let SCHN=null;const weich=(a,b,t)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t)},
 cmBei=h=>{const{h:H,d}=SCHN,p=(h-H[0])/(H[1]-H[0]),i=Math.max(0,Math.min(H.length-2,Math.floor(p))),t=Math.max(0,Math.min(1,p-i));return d[i]*(1-t)+d[i+1]*t},
 // Suedhaenge bekommen mehr Sonne, dort liegt weniger; Nordhaenge halten den Schnee laenger. nS: Gefaelle nach Sueden
 amHang=(cm,nS)=>cm*(1-.5*Math.max(-.5,Math.min(1,nS/.5))),
 // Anteil des Bodens, der weiss ist; bei wenigen Zentimetern fleckig
 deckt=(cm,n)=>weich(.12,.62,cm/9+(n-.5)*.7*Math.min(1,cm/1.5)),
 wiese=(o,h,n,k)=>{const g=Math.max(0,Math.min(1,SCHN.g*(1-weich(1500,2100,h))+(n-.5)*.55));o[0]=(144-40*g)*k;o[1]=(134-7*g)*k;o[2]=(92-25*g)*k};
async function ausapern(D,z,x,y){if(!SCHN||SCHN.d[0]>=20)return;let H=null,zh=Math.min(z,DZ);for(;zh>=5&&!H;zh--)try{H=await A.feldZ(zh,x>>(z-zh),y>>(z-zh))}catch{}if(!H){luecke=true;return}zh++;
 const f=2**(z-zh),hx=x/f-Math.floor(x/f),hy=y/f-Math.floor(y/f),E=new Float32Array(129*131),C=new Float32Array(16641),HO=new Float32Array(16641),m=40075016.7*COS/2**z/64;C.n=HO.n=128;let min=1e9;
 for(let j=0;j<131;j++)for(let i=0;i<129;i++)E[j*129+i]=hoeheIn(H,hx+i/128/f,hy+(j-1)/128/f);
 for(let j=0,o=0;j<129;j++)for(let i=0;i<129;i++,o++){const h=HO[o]=E[o+129],c=C[o]=amHang(cmBei(h),(E[o]-E[o+258])/m);if(c<min)min=c}
 if(min>=9)return;const q=2**(16-z)/512,x6=x*2**(16-z),y6=y*2**(16-z),c3=[0,0,0],nah=z>13;
 for(let j=0,o=0;j<512;j++)for(let i=0;i<512;i++,o+=4){if(!D[o+3])continue;const u=(i+.5)/512,v=(j+.5)/512,cm=lichtAn(C,u,v);if(cm>=9)continue;const X=x6+i*q,Y=y6+j*q,n1=rausch(X*3.1+11,Y*3.1),n=n1*.5+rausch(X*9.7,Y*9.7+5)*.5,c=1-deckt(cm,n);if(c<.01)continue;
  const R=D[o],G=D[o+1],B=D[o+2],l=.299*R+.587*G+.114*B,w=weich(96,136,l)*weich(-12,-4,B-G);
  if(w<1&&G>=R){const k=c*(1-w);D[o]=R*(1-.07*k);D[o+1]=G*(1+.03*k);D[o+2]=B*(1-.15*k)}
  if(w>0){wiese(c3,lichtAn(HO,u,v),n1,Math.max(.62,Math.min(1.18,1+(l-216)/170))*(nah?.93+.14*rausch(X*47,Y*47):.96+.08*n));const k=c*w;D[o]+=(c3[0]-D[o])*k;D[o+1]+=(c3[1]-D[o+1])*k;D[o+2]+=(c3[2]-D[o+2])*k}}}
async function winter(z,x,y,roh){const c=leinwand(512,512),g=c.getContext('2d'),f=2**(GZ-z),S=512/f;g.imageSmoothingQuality='high';
 let grob=false,grund=false;if(A.vorab){const v=await bild(A.vorab,VOLL);if(v){g.drawImage(v,(X0-x*f)*S,(Y0-y*f)*S,GW*S,GH*S);grund=true}}
 // weit herausgezoomt ist das Uebersichtsbild schon scharf genug, die vielen Einzelbilder braucht es dann nicht
 const reicht=grund&&z+1<=GZ-(GZ>12?2:1);if(!reicht)for(const b of bloecke){const x0=(b.x-x*f)*S,y0=(b.y-y*f)*S;if(x0>=512||y0>=512||x0+b.w*S<=0||y0+b.h*S<=0)continue;const i=await bild(b.u,VOLL);if(i)g.drawImage(i,x0,y0,b.w*S+.6,b.h*S+.6);else grob=true}
 const echt=new Uint8Array(4),mal=async(u,X,Y,B)=>{const b=await A.ausKiste(u);if(!b)return false;try{const m=await createImageBitmap(b);g.drawImage(m,X,Y,B,B);m.close();return true}catch{return false}};
 if(z===17){if(await mal(feinU(x>>1,y>>1),-(x&1)*512,-(y&1)*512,1024))echt.fill(1);if(await mal(nahU(x,y),0,0,512))echt.fill(1)}else if(z>=(GZ<14?13:14)&&!(roh&&z<15)){const n=2**(16-z),s=512/n,zahl=[0,0,0,0];await Promise.all(Array.from({length:n*n},async(_,k)=>{const i=k%n,j=k/n|0,b=await A.ausKiste(feinU(x*n+i,y*n+j));if(b)try{const m=n>2?await createImageBitmap(b,{resizeWidth:s,resizeHeight:s,resizeQuality:'high'}):await createImageBitmap(b);g.drawImage(m,i*s,j*s,s,s);m.close();if(n===1)echt.fill(1);else zahl[(j*2/n|0)*2+(i*2/n|0)]++}catch{}}));if(n>1)for(let k=0;k<4;k++)if(zahl[k]>=n*n/4*.7)echt[k]=1;if(z===16)for(let j=0;j<2;j++)for(let i=0;i<2;i++)if(await mal(nahU(x*2+i,y*2+j),i*256,j*256,256))echt[j*2+i]=1}
 const q=2**(16-z)/512,k16=2**(16-GZ),L0=X0*k16,O0=Y0*k16,R0=(X0+GW)*k16,U0=(Y0+GH)*k16,rand=Math.min(1.5,(R0-L0)*.14),x6=x*2**(16-z),y6=y*2**(16-z),br=2**(16-z);
 const leck=grob&&!grund;if(leck)luecke=true;const innen=!leck&&x6-L0>=rand&&y6-O0>=rand&&R0-x6-br>=rand&&U0-y6-br>=rand;c.grob=grob;if(roh&&innen)return c;
 const I=g.getImageData(0,0,512,512),D=I.data;
 // Nachschaerfen: Kanten von Fels, Wald und Rinnen kommen klarer heraus, bei vergroesserten Bildern mit groesserem Radius
 if(!roh){const Lu=new Float32Array(262144);for(let i=0,o=0;i<262144;i++,o+=4)Lu[i]=.299*D[o]+.587*D[o+1]+.114*D[o+2];const gr=Math.max(1,Math.min(3,Math.round(S/256)));
  for(let j=0,i=0;j<512;j++)for(let k=0;k<512;k++,i++){const e=echt[(j>>8)*2+(k>>8)],r=e?1:gr,a=j<r?0:r,b=j>511-r?0:r,l=k<r?0:r,m=k>511-r?0:r,d=(Lu[i]*4-Lu[i-l]-Lu[i+m]-Lu[i-a*512]-Lu[i+b*512])*(e?.2:.3),v=d>26?26:d<-26?-26:d,o=i*4;D[o]+=v;D[o+1]+=v;D[o+2]+=v}}
 // Wald im Bild in der Farbe der stehenden Baeume malen, damit nah und fern gleich aussehen; einzelne Kronen und Luecken als Struktur
 const KR=Math.min(52,1/(2.2*q));let FS=null,RS=null;
 if(!roh)for(let o=0;o<D.length;o+=4){if(!D[o+3])continue;const R=D[o],G=D[o+1],B=D[o+2],l=.299*R+.587*G+.114*B,w=Math.min(1,Math.max(0,(G-B+5)/7))*Math.min(1,Math.max(0,(190-l)/34))*.94;
  if(w>0){const i=o>>2,X=x6+(i&511)*q,Y=y6+(i>>9)*q,ph=echt[(i>>17)*2+((i&511)>>8)];if(ph){const m=w*.18;D[o]=R+(WF[0]*l/72-R)*m;D[o+1]=G+(WF[1]*l/72-G)*m;D[o+2]=B+(WF[2]*l/72-B)*m;continue}const h=Math.max(.7,Math.min(1.5,1+(l-80)/170))*(.76+.48*rausch(X*KR,Y*KR));D[o]=R+(WF[0]*h-R)*w;D[o+1]=G+(WF[1]*h-G)*w;D[o+2]=B+(WF[2]*h-B)*w}}
 if(!roh)await ausapern(D,z,x,y);
 // Berge plastisch: Sonnenhaenge heller, Schattenhaenge dunkler und etwas blauer
 if(!roh){const S=await relief(z,x,y),sA=z>15?.07:z>14?.05:0;FS=S.st;RS=S;struktur(sA>0);for(let j=0,o=0;j<512;j++)for(let i=0;i<512;i++,o+=4){if(!D[o+3])continue;let s=lichtAn(S,(i+.5)/512,(j+.5)/512);if(z>14&&D[o]>150&&!echt[(j>>8)*2+(i>>8)]){const X=x6+i*q,Y=y6+j*q;s*=.955+.06*rausch(X*34+Y*9,Y*70)+.03*rausch(X*110,Y*110)}
  const pI=j*512+i;if(D[o]>132&&D[o+2]>D[o+1]-6)s*=sA?1+SN[pI]*sA:1;
  if(s<1){const t=1-s;D[o]*=1-t*1.12;D[o+1]*=1-t*1.;D[o+2]*=1-t*.82}else{D[o]*=s;D[o+1]*=s;D[o+2]*=s-Math.min(.05,(s-1)*.3)}}}
 // jenseits des Luftbilds geht die berechnete Landschaft weiter, der Uebergang ist weich und unregelmaessig
 if(!innen){const Q=await landschaft(z,x,y,RS);for(let j=0,o=0;j<512;j++)for(let i=0;i<512;i++,o+=4){const X=x6+i*q,Y=y6+j*q,d=Math.min(X-L0,Y-O0,R0-X,U0-Y);let t=d<=0||!D[o+3]?0:1;if(t&&d<rand){t=Math.max(0,Math.min(1,d/rand*1.7-.7*rausch(X*2.6,Y*2.6)));t=t*t*(3-2*t)}
   if(t<1){const fx=Math.min(254.99,i/2),fy=Math.min(254.99,j/2),a=fx|0,b=fy|0,u=fx-a,v=fy-b,p=(b*256+a)*3;for(let e=0;e<3;e++){const m=(Q[p+e]*(1-u)+Q[p+3+e]*u)*(1-v)+(Q[p+768+e]*(1-u)+Q[p+771+e]*u)*v;D[o+e]=m+(D[o+e]-m)*t}D[o+3]=255}}}
 // Fels an steilen Haengen, senkrecht zerklueftet; aus der Ferne ist die Steilheit grob gerechnet, deshalb dort schon frueher
 if(FS){const f0=z>13?.86:z>12?.72:z>11?.62:z>10?.52:.44,am=z>13?.75:z>12?.55:.26,br=z>12?.28:.36,al=z>12?.8:.62;for(let j=0,o=0,k=0;j<512;j++)for(let i=0;i<512;i++,o+=4,k++){if(D[o]<112||D[o+2]<D[o+1]-6)continue;const st=lichtAn(FS,(i+.5)/512,(j+.5)/512);if(st<f0-.3)continue;const fe=FE[k];let t=(st+(fe-.5)*am-f0)/br;if(t<=0)continue;t=Math.min(1,t);t=t*t*(3-2*t)*al;const g=(1+(fe-.5)*(z>12?1.05:.5))*Math.min(1.12,D[o+2]/225);D[o]+=(80*g-D[o])*t;D[o+1]+=(90*g-D[o+1])*t;D[o+2]+=(110*g-D[o+2])*t}}
 g.putImageData(I,0,0);return roh?c:c.transferToImageBitmap()}
const WF=[50,65,58];
// Licht und Schatten an den Haengen (Licht aus Richtung der Sonne, nachts vom Mond im Nordwesten) aus den Hoehen, an Kachelgrenzen nahtlos: 129 x 129 Werte, 1 = eben
let GEN=0,luecke=false;let LICHT=[-.819*Math.cos(.62),-.574*Math.cos(.62),Math.sin(.62)],LK=1;
async function relief(z,x,y,G){const zh=Math.min(z,DZ),f=2**(zh-z),n=!G&&z<=DZ&&z>11?256:128,S=new Float32Array((n+1)**2).fill(1),ST1=G?null:new Float32Array((n+1)**2),mp=40075016.7*COS/2**zh/256,d=G?Math.max(1.2,256*f/n*.8,22/mp):Math.max(z<13?2:1.2,22/mp),dk=Math.max(d*1.5,60/mp),dg=G?dk:Math.max(dk,Math.min(170/mp,40));S.n=n;S.st=ST1;const SL=G?null:S.l=new Float32Array((n+1)**2).fill(1);if(!G)ST1.n=SL.n=n;const K=new Map(),
  a0=Math.floor((x*f*256-dg-1)/256),a1=Math.floor(((x+1)*f*256+dg+1)/256),b0=Math.floor((y*f*256-dg-1)/256),b1=Math.floor(((y+1)*f*256+dg+1)/256);
 for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++)try{K.set(a+'/'+b,await feldZ(zh,a,b))}catch{luecke=true;return S}
 const wB=a1-a0+1,L=[...K.values()],p0=(i,j)=>L[((j>>8)-b0)*wB+(i>>8)-a0][(j&255)*256+(i&255)];let p=p0;
// Fernansicht: ausserhalb der genauen Vermessung sind die Hoehen aus Hoehenlinien geschaetzt und haben Stufen; geglaettet verschwinden die Streifen
 if(!G&&z>=13){const P=Math.ceil(dg)+3,N=Math.ceil(256*f)+2*P,X0=Math.floor(x*f*256)-P,Y0=Math.floor(y*f*256)-P,B1=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const X=X0+i,Y=Y0+j;B1[j*N+i]=X<a0*256||Y<b0*256||X>a1*256+255||Y>b1*256+255?0:p0(X,Y)}p=(i,j)=>B1[(j-Y0)*N+i-X0]}else if(!G){const P=Math.ceil(dg)+3,N=Math.ceil(256*f)+2*P,R=z<13?3:Math.max(3,Math.min(8,Math.round(100/mp))),K1=2*R+1,T=Array.from({length:K1},(_,k)=>(R+1-Math.abs(k-R))/(R+1)**2),X0=Math.floor(x*f*256)-P,Y0=Math.floor(y*f*256)-P,g=(v,l)=>Math.max(l[0],Math.min(l[1],v)),lx=[a0*256,a1*256+255],ly=[b0*256,b1*256+255],A1=new Float32Array(N*(N+2*R)),B1=new Float32Array(N*N);for(let j=0;j<N+2*R;j++){const Q=g(Y0+j-R,ly),r=new Float32Array(N+2*R);for(let i=0;i<N+2*R;i++)r[i]=p0(g(X0+i-R,lx),Q);for(let i=0;i<N;i++){let u=0;for(let k=0;k<K1;k++)u+=r[i+k]*T[k];A1[j*N+i]=u}}for(let j=0;j<N;j++)for(let i=0;i<N;i++){let u=0;for(let k=0;k<K1;k++)u+=A1[(j+k)*N+i]*T[k];B1[j*N+i]=u}p=(i,j)=>B1[(j-Y0)*N+i-X0]}
 const h=(X,Y)=>{X-=.5;Y-=.5;const i=Math.floor(X),j=Math.floor(Y),u=X-i,v=Y-j;return(p(i,j)*(1-u)+p(i+1,j)*u)*(1-v)+(p(i,j+1)*(1-u)+p(i+1,j+1)*u)*v},q=1.7/(2*d*mp);
 for(let j=0,o=0;j<=n;j++)for(let i=0;i<=n;i++,o++){const X=(x+i/n)*f*256,Y=(y+j/n)*f*256,r1=h(X+d,Y),l1=h(X-d,Y),u1=h(X,Y+d),o1=h(X,Y-d),dx=(r1-l1)*q,dy=(u1-o1)*q,s=G?(G[0][o]=dx,G[1][o]=dy,1):Math.max(0,(-dx*LICHT[0]-dy*LICHT[1]+LICHT[2])/Math.sqrt(dx*dx+dy*dy+1))/LICHT[2];S[o]=1+LK*(s<1?.55*s**.8-.55:Math.min(.24,(s-1)*.42));if(SL)SL[o]=s;if(!G){const w=(h(X+dk,Y)+h(X-dk,Y)+h(X,Y+dk)+h(X,Y-dk)-4*h(X,Y))/(dk*mp);const wg=(h(X+dg,Y)+h(X-dg,Y)+h(X,Y+dg)+h(X,Y-dg)-4*h(X,Y))/(dg*mp);S[o]*=(1-Math.max(-.12,Math.min(.24,w*(w>0?.36:.24))))*(1-Math.max(-.05,Math.min(.13,wg*(wg>0?.16:.08))));ST1[o]=Math.sqrt(dx*dx+dy*dy)/1.7-Math.max(-.3,Math.min(.55,w*1.05))}}return S}
const lichtAn=(S,u,v)=>{const n=S.n||128,X=Math.min(n-.001,u*n),Y=Math.min(n-.001,v*n),a=X|0,b=Y|0,p=X-a,q=Y-b,i=b*(n+1)+a,k=i+n+1;return(S[i]*(1-p)+S[i+1]*p)*(1-q)+(S[k]*(1-p)+S[k+1]*p)*q};
// Feine Struktur fuer Schnee (vom Wind gestreift) und Fels (senkrecht zerklueftet), einmal berechnet; an den Kachelraendern nahtlos
let SN=null,FE=null;const struktur=nah=>{if(FE&&(SN||!nah))return;const mF=!FE,mS=nah&&!SN;if(mS)SN=new Float32Array(262144);if(mF)FE=new Float32Array(262144);const wr=(k,px,py)=>(x,y)=>{const a=Math.floor(x),b=Math.floor(y);let u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);const m=(q,n)=>((q%n)+n)%n,w=(i,j)=>zz(m(i,px),m(j,py),k);return(w(a,b)*(1-u)+w(a+1,b)*u)*(1-v)+(w(a,b+1)*(1-u)+w(a+1,b+1)*u)*v};
 const a1=wr(31,24,52),a2=wr(32,70,120),a3=wr(33,14,20),b1=wr(41,44,44),b2=wr(42,112,104),b3=wr(43,230,220);for(let j=0,o=0;j<512;j++)for(let i=0;i<512;i++,o++){const x=i/512,y=j/512;if(mS){const v=a3(x*14,y*20);SN[o]=((a1(x*24+a3(x*14,y*20)*1.4,y*52+a3(x*14+3,y*20+5)*3)-.5)*.9+(a2(x*70+v*2,y*120+v*4)-.5)*.5)*(.4+1.2*v)+(zz(i,j,34)-.5)*.16}if(mF)FE[o]=b1(x*44,y*44)*.4+b2(x*112,y*104)*.36+b3(x*230,y*220)*.24}};
const zz=(x,y,k)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(k,2147483647);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const rausch=(x,y)=>{const a=Math.floor(x),b=Math.floor(y);let u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);return(zz(a,b,9)*(1-u)+zz(a+1,b,9)*u)*(1-v)+(zz(a,b+1,9)*(1-u)+zz(a+1,b+1,9)*u)*v};
// Winterlandschaft allein aus dem Gelaende: Wald an den Haengen bis zur Baumgrenze, sonst Schnee, Fels im Steilen; 256 x 256 Farbwerte
const landM=new Map();async function landschaft(z,x,y,S){const k=z+'/'+x+'/'+y;if(landM.has(k)){const p=landM.get(k);landM.delete(k);landM.set(k,p);return p}
 let H=null,zh=Math.min(z,DZ);for(;zh>=5&&!H;zh--)try{H=await A.feldZ(zh,x>>(z-zh),y>>(z-zh))}catch{}const da=!!H;if(H)zh++;
 const f=da?2**(z-zh):1,hx=x/f-Math.floor(x/f),hy=y/f-Math.floor(y/f),E=new Float32Array(258*258),C=new Uint8ClampedArray(196608),k6=2**(16-z)/256,x6=x*2**(16-z),y6=y*2**(16-z);
 if(da)for(let j=0;j<258;j++)for(let i=0;i<258;i++)E[j*258+i]=A.hoeheIn(H,hx+(i-.5)/256/f,hy+(j-.5)/256/f);
 const SN0=S?SCHN:null,c3=[0,0,0],m2=40075016.7*COS/2**z/128;const SW=S&&S.st?S:null;const ss=(a,b,t)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t)};
 for(let j=0,o=0;j<256;j++)for(let i=0;i<256;i++,o+=3){const e=(j+1)*258+i+1,h=da?E[e]:1200,u0=(i+.5)/256,v0=(j+.5)/256,st=SW?Math.max(0,lichtAn(SW.st,u0,v0)):0,s=SW?Math.max(.35,Math.min(1.45,lichtAn(SW.l,u0,v0))):1;
  const X=x6+i*k6,Y=y6+j*k6,n1=rausch(X*1.1,Y*1.1),n2=rausch(X*5.3+7,Y*5.3),n=n1*.65+n2*.35;
  let w=ss(.42,.52,n+.36*ss(.12,.42,st)-.1)*(1-ss(1640,1860,h+(n2-.5)*220))*(1-ss(1.15,1.5,st));if(!da)w=ss(.45,.6,n);
  const t=Math.max(0,Math.min(1,(s-.45)/.62)),fels=0,g=(.6+.62*t)*(z>13?.94+.12*rausch(X*24,Y*24):.88+.24*rausch(X*9,Y*9));
  let R=164+82*t,G=192+58*t,B=222+33*t;if(SN0&&da){const cm=amHang(cmBei(h),(E[e-258]-E[e+258])/m2);if(cm<9){const c=1-deckt(cm,n);wiese(c3,h,n1,(.5+.56*t)*(.93+.14*n2));R+=(c3[0]-R)*c;G+=(c3[1]-G)*c;B+=(c3[2]-B)*c}}R+=(120*g-R)*fels;G+=(126*g-G)*fels;B+=(136*g-B)*fels;C[o]=R+(WF[0]*g-R)*w;C[o+1]=G+(WF[1]*g-G)*w;C[o+2]=B+(WF[2]*g-B)*w}
 if(da&&(SW||!S)){landM.set(k,C);while(landM.size>40)landM.delete(landM.keys().next().value)}return C}
// Eine Kachel der Stufe 15 (rund 800 m). Die Baeume sind gemischt, so reicht fuer die Ferne der vordere Teil der Liste
// Fertig bepflanzte Kacheln liegen beim Gebiet im Handyspeicher. Die Pruefzahl aendert sich mit Pisten, Haeusern und Luftbild
async function pruefzahl(x,y){let h=2166136261;const m=v=>{h=Math.imul(h^v,16777619)};m(8);m(UE*100);m(DZ);for(const{p,b,k}of SPERR){if(k[2]<x-.06||k[0]>x+1.06||k[3]<y-.06||k[1]>y+1.06)continue;m(b);for(let i=0;i<p.length;i++)m(Math.round((p[i]-(i&1?y:x))*4096))}
 for(let i=0;i<4;i++)m(await kiste.match(adr(feinU(x*2+(i&1),y*2+(i>>1))),{ignoreVary:true})?7:3);return String(h>>>0)}
// Alle schon bepflanzten Kacheln auf einmal aus dem Speicher holen, damit der Wald beim Oeffnen sofort steht
// Baeume kompakt speichern: Lage, Groesse, Art und Reihenfolge ergeben sich aus der Zufallsfunktion zz und dem Rasterplatz. Gespeichert werden nur Rasterplatz,
// Hoehe (Schritt BS, rund 20 cm) und Hangneigung als Unterschied zu den Nachbarn. Aendert sich pflanzen() oder zz, muss auch das hier und pruefzahl mit
const N=112,BS=.0006,BK=[1.04,.84,.66],bGr=(x,y,k,ue)=>Math.min(255,(9+8*zz(x,y,4))*BK[k]*ue*12.75)|0;
const auf=async b=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
function bNachbar(M,o,i,j){const l=i?M[o-1]:j?M[o-N]:0,v=j?M[o-N]:l;return i&&j?(l+v)/2:v}
async function bPacken(F,x,y,ue){const n=F.length/12,V=new DataView(F.buffer,F.byteOffset,F.length),K=new Int32Array(N*N).fill(-1);
 for(let q=0;q<n;q++){const o=q*12,a=V.getUint16(o,true),b=V.getUint16(o+2,true),i0=a/65535*N|0,j0=b/65535*N|0;let c=-1;for(let j=Math.max(0,j0-1);j<=j0+1&&j<N&&c<0;j++)for(let i=Math.max(0,i0-1);i<=i0+1&&i<N;i++){const X=x*N+i,Y=y*N+j;if((Math.min(65535,(i+zz(X,Y,2))/N*2*32767.5)|0)===a&&(Math.min(65535,(j+zz(X,Y,3))/N*2*32767.5)|0)===b&&K[j*N+i]<0){c=j*N+i;break}}if(c<0)return null;K[c]=q}
 const P=new Uint8Array(4+N*N/8+n*5),B=4+N*N/8,H=new Float64Array(N*N),G=[new Float64Array(N*N),new Float64Array(N*N)];P[0]=66;P[1]=Math.round(ue*100);P[2]=n;P[3]=n>>8;let t=0;
 for(let j=0,c=0;j<N;j++)for(let i=0;i<N;i++,c++){const ph=bNachbar(H,c,i,j),p1=bNachbar(G[0],c,i,j),p2=bNachbar(G[1],c,i,j),q=K[c];if(q<0){H[c]=ph;G[0][c]=p1;G[1][c]=p2;continue}
  const X=x*N+i,Y=y*N+j,o=q*12,g=F[o+8],k=[0,1,2].find(k=>bGr(X,Y,k,ue)===g);if(k===undefined||F[o+9]!==((Math.floor(zz(X,Y,5)*4)+zz(X,Y,6)*.98)*64|0))return null;
  const h=Math.round(V.getFloat32(o+4,true)/BS),d=h-Math.round(ph),e=d<0?-2*d-1:2*d;if(e>65535)return null;P[4+(c>>3)]|=1<<(c&7);P[B+t]=k;P[B+n+t]=e;P[B+2*n+t]=e>>8;P[B+3*n+t]=F[o+10]-Math.round(p1);P[B+4*n+t]=F[o+11]-Math.round(p2);H[c]=h;G[0][c]=F[o+10];G[1][c]=F[o+11];t++}
 return new Uint8Array(await new Response(new Blob([P]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())}
async function bLesen(b,x,y){const P=await auf(b),ue=P[1]/100,n=P[2]|P[3]<<8,B=4+N*N/8;if(P[0]!==66||P.length!==B+n*5)throw Error('baum');const H=new Float64Array(N*N),G1=new Float64Array(N*N),G2=new Float64Array(N*N),R=new Float64Array(n),F=new Uint8Array(n*12),V=new DataView(F.buffer);let t=0;
 for(let j=0,c=0;j<N;j++)for(let i=0;i<N;i++,c++){const ph=bNachbar(H,c,i,j),p1=bNachbar(G1,c,i,j),p2=bNachbar(G2,c,i,j);if(!(P[4+(c>>3)]>>(c&7)&1)){H[c]=ph;G1[c]=p1;G2[c]=p2;continue}
  const e=P[B+n+t]|P[B+2*n+t]<<8;H[c]=Math.round(ph)+(e&1?-(e+1>>1):e>>1);G1[c]=Math.round(p1)+P[B+3*n+t]&255;G2[c]=Math.round(p2)+P[B+4*n+t]&255;R[t]=zz(x*N+i,y*N+j,7)*4294967296*16384+c;K2[c]=P[B+t];t++}
 R.sort();for(let q=0;q<n;q++){const c=R[q]%16384,i=c%N,j=c/N|0,X=x*N+i,Y=y*N+j,o=q*12;V.setUint16(o,Math.min(65535,(i+zz(X,Y,2))/N*2*32767.5),true);V.setUint16(o+2,Math.min(65535,(j+zz(X,Y,3))/N*2*32767.5),true);V.setFloat32(o+4,H[c]*BS,true);F[o+8]=bGr(X,Y,K2[c],ue);F[o+9]=(Math.floor(zz(X,Y,5)*4)+zz(X,Y,6)*.98)*64;F[o+10]=G1[c];F[o+11]=G2[c]}return F}
const K2=new Uint8Array(N*N),baumAus=async(a,x,y)=>a.headers.get('X-B')?bLesen(await a.arrayBuffer(),x,y):new Uint8Array(await a.arrayBuffer());
async function gepflanzt(l){if(!kiste)return[];const R=[];for(let i=0;i<l.length;i+=48)R.push(...await Promise.all(l.slice(i,i+48).map(async([x,y])=>{try{const a=await kiste.match(adr(`baum/${x}/${y}`));if(!a||a.headers.get('X-Pruef')!==await pruefzahl(x,y))return null;const d=await baumAus(a,x,y);return{x:x*2,y:y*2,h:+a.headers.get('X-Hoehe'),n:d.length/12,d,leer:false}}catch{return null}})));return R}
async function pflanzen(x,y){const ort=adr(`baum/${x}/${y}`);let pz;
 if(kiste)try{pz=await pruefzahl(x,y);const a=await kiste.match(ort);if(a&&a.headers.get('X-Pruef')===pz){const d=await baumAus(a,x,y);return{x:x*2,y:y*2,h:+a.headers.get('X-Hoehe'),n:d.length/12,d,leer:false}}}catch{}
 const c=await winter(15,x,y,true),k=leinwand(N,N),g=k.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(c,0,0,N,N);const D=g.getImageData(0,0,N,N).data,me=1/(40075016.7*COS)*65536,P=[];
 const H=await hoehe(x/32768,y/32768,1/32768),GX=new Float32Array(16641),GY=new Float32Array(16641),RL=await relief(15,x,y,[GX,GY]),leer=!!c.grob;
 // Pisten, Lifttrassen und Haeuser freihalten
 const Q=N*4,k2=leinwand(Q,Q),f=k2.getContext('2d',{willReadFrequently:true}),mpx=40075016.7*COS/32768/Q;f.lineCap=f.lineJoin='round';
 const pfad=({p,b,k})=>{if(k[2]<x-.06||k[0]>x+1.06||k[3]<y-.06||k[1]>y+1.06)return;f.beginPath();for(let i=0;i<p.length;i+=2){const X=(p[i]-x)*Q,Y=(p[i+1]-y)*Q;i?f.lineTo(X,Y):f.moveTo(X,Y)}if(b){f.lineWidth=b/mpx;f.stroke()}else f.fill()};
 for(const w of SPERR)pfad(w);
 const frei=f.getImageData(0,0,Q,Q).data;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=(j*N+i)*4;if(D[o+3]<250)continue;const l=.299*D[o]+.587*D[o+1]+.114*D[o+2],X=x*N+i,Y=y*N+j;const blau=D[o+2]-D[o+1]-2;if(l>168+(zz(X,Y,1)-.5)*26||blau>0&&l>112-blau)continue;
  const u=(i+zz(X,Y,2))/N,v=(j+zz(X,Y,3))/N,h=H(u,v);
  // Blaeulich und dunkel ist Wald im Schatten; Seen (eben), Felswaende (sehr steil) und Fels ueber der Baumgrenze bleiben frei
  if(blau>0){const st=Math.hypot(lichtAn(GX,u,v),lichtAn(GY,u,v))/1.7;if(st<.09||st>1.15||h+HV>2080+zz(X,Y,8)*120)continue}
  if(frei[(Math.min(Q-1,v*Q|0)*Q+Math.min(Q-1,u*Q|0))*4+3]>60)continue;P.push([zz(X,Y,7),u*2,v*2,h*UE*me,(9+8*zz(X,Y,4))*(h+HV>2000?.66:h+HV>1800?.84:1.04)*UE,Math.floor(zz(X,Y,5)*4)+zz(X,Y,6)*.98,lichtAn(GX,u,v),lichtAn(GY,u,v)])}
 P.sort((a,b)=>a[0]-b[0]);const F=new Uint8Array(P.length*12),V=new DataView(F.buffer);P.forEach((p,i)=>{const o=i*12;V.setUint16(o,Math.min(65535,p[1]*32767.5),true);V.setUint16(o+2,Math.min(65535,p[2]*32767.5),true);V.setFloat32(o+4,p[3],true);F[o+8]=Math.min(255,p[4]*12.75);F[o+9]=p[5]*64;for(const e of[0,1])F[o+10+e]=Math.max(0,Math.min(255,Math.round((p[6+e]/5+.5)*255)))});const hm=H(.5,.5)*UE;
 if(kiste&&pz&&!leer)try{const k=await bPacken(F,x,y,UE).catch(()=>null);await ersetzen(kiste,ort,new Response(k||F.slice(),{headers:{'X-Pruef':pz,'X-Hoehe':String(hm),...(k?{'X-B':'2'}:{})}}))}catch{}
 return{x:x*2,y:y*2,h:hm,n:P.length,d:F,leer}}
// ---------- Auftraege der Reihe nach, abgebrochene werden uebersprungen ----------
const auftrag=[];let laeuft=false;
// Nichts mehr zu tun: Arbeitsspeicher zurueckgeben, die fertigen Stuecke liegen ja verpackt bereit
let ruheT=0;const ruhe=()=>{clearTimeout(ruheT);ruheT=setTimeout(()=>{if(laeuft)return;for(const p of[...altB.splice(0),...bm.values()])p.then(b=>b?.close());bm.clear();hM.clear();landM.clear()},4000)};
async function los(){if(laeuft)return;laeuft=true;while(auftrag.length){for(const p of altB.splice(0))p.then(b=>b?.close());
 // grobe Kartenstuecke zuerst, damit nie eine Luecke steht; bei gleicher Stufe das zuletzt gewuenschte
 let w=0;for(let i=1;i<auftrag.length;i++){const p=auftrag[i],q=auftrag[w];if(p.art==='kachel'&&q.art==='kachel'&&p.z<=q.z)w=i}const a=auftrag.splice(w,1)[0];try{if(a.art==='kachel'){const g=GEN;luecke=false;const b=await winter(a.z,a.x,a.y),l=luecke;let k=null;if(!l)try{k=leinwand(512,512);k.getContext('2d').drawImage(b,0,0)}catch{k=null}if(a.vor){/* auf Vorrat: nur verpackt ablegen, noch nicht anzeigen */b.close();const p=k?await k.convertToBlob({type:'image/jpeg',quality:.93}).catch(()=>null):null;postMessage({i:a.i,p,g,l:l||!p});continue}postMessage({i:a.i,b,g,l},[b]);k?.convertToBlob({type:'image/jpeg',quality:.93}).then(b=>postMessage({art:'fertig',k:a.z+'/'+a.x+'/'+a.y,b,g})).catch(()=>{})}else if(a.art==='sonne'||a.art==='zeiten'||a.art==='haenge'){postMessage({i:a.i,r:await(a.art==='sonne'?sonne(a):a.art==='haenge'?haenge(a):sonnenzeiten(a))})}else if(a.art==='gepflanzt'){const g=GEN,T=(await gepflanzt(a.l)).map(t=>t&&Object.assign(t,{g}));postMessage({i:a.i,T},T.filter(Boolean).map(t=>t.d.buffer))}else{const g=GEN,t=await pflanzen(a.x,a.y);t.g=g;postMessage({i:a.i,t},[t.d.buffer])}}catch(e){postMessage({i:a.i,f:String(e)})}}laeuft=false;ruhe()}
// ---------- Aufraeumen im Leerlauf: schon Gespeichertes kleiner packen, immer nur kurz am Stueck; die Seite fragt nach, solange die Karte ruht ----------
async function hEinpacken(H){const I=new Int32Array(65536),P=new Uint8Array(131072);for(let i=0;i<65536;i++)I[i]=Math.round(H[i]*16);for(let y=0,i=0;y<256;y++)for(let x=0;x<256;x++,i++){const p=x&&y?I[i-1]+I[i-256]-I[i-257]:x?I[i-1]:y?I[i-256]:32000,d=I[i]-p,e=d<0?-2*d-1:2*d;if(e>65535)return null;P[i]=e;P[65536+i]=e>>8}
 return new Blob(['SKH1',await new Response(new Blob([P]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()],{type:'application/x-h'})}
// Safari legt kleine Inhalte (unter 16 KB) anders ab und laesst beim Ueberschreiben die alte grosse Datei fuer immer liegen: deshalb erst loeschen, dann schreiben.
// klein3.json = einmaliges Neuschreiben aller schon gepackten kleinen Stuecke, damit solche Reste verschwinden
const ersetzen=async(c,u,a)=>{await c.delete(u);await c.put(u,a)};
let packL=null,packN=0,packO=null;async function packen(d){const E=performance.now()+d.ms;if(!packL){packL=[];try{const c=await caches.open('hoehe-v1');for(const q of await c.keys())if(/\/hoehe\/.*\.png$/.test(q.url))packL.push([c,q.url,'h']);for(const n of d.kisten){const g=await caches.open(n),K=await g.keys(),hat=s=>K.some(q=>q.url.endsWith(s));if(!hat('/daten/klein2.json')){for(const q of K)if(/\/baum\/\d+\/\d+$/.test(q.url))packL.push([g,q.url,'b']);packL.push([g,adr(`daten/klein2.json`),'z'])}if(d.q&&!hat('/daten/klein3.json')){for(const q of K)if(/\/baum\/\d+\/\d+$|\/(foto|foto17|grund)\/.*\.jpg$/.test(q.url))packL.push([g,q.url,'r']);packL.push([g,adr(`daten/klein3.json`),'z'])}if(d.q&&!hat('/daten/klein.json')){for(const q of K)if(/\/(foto|foto17|grund)\/.*\.jpg$/.test(q.url))packL.push([g,q.url,'f']);packL.push([g,adr(`daten/klein.json`),'z'])}}}catch{}packN=packL.length}
 let i=0;while(packL.length&&performance.now()<E){const[c,u,w]=packL.shift();try{if(w==='z'){await c.put(u,new Response('1'));continue}const a=await c.match(u);if(!a||w==='f'&&a.headers.get('X-Q'))continue;if(w==='r'){if(!a.headers.get('X-B')&&!a.headers.get('X-Q'))continue;const b=await a.arrayBuffer();if(b.byteLength<2e4){await ersetzen(c,u,new Response(b,{headers:a.headers}));i++}continue}if(w==='b'){if(a.headers.get('X-B'))continue;const m=/(\d+)\/(\d+)$/.exec(u),F=new Uint8Array(await a.arrayBuffer()),k=F.length%12?null:await bPacken(F,+m[1],+m[2],d.ue);if(k){await ersetzen(c,u,new Response(k,{headers:{'X-Pruef':a.headers.get('X-Pruef'),'X-Hoehe':a.headers.get('X-Hoehe'),'X-B':'2'}}));i++}continue}const b=await a.blob();
   if(w==='h'){const h=await hEinpacken(await hoehenAus(b));if(h){await c.put(u.slice(0,-3)+'h',new Response(h));await c.delete(u);i++}continue}
   const m=await createImageBitmap(b),k=packO?.width===m.width&&packO.height===m.height?packO:packO=leinwand(m.width,m.height);k.getContext('2d').drawImage(m,0,0);m.close();const n=await k.convertToBlob({type:'image/jpeg',quality:/foto17/.test(u)?d.q[1]:d.q[0]});if(n.size>2e3&&n.size<b.size*.87){await ersetzen(c,u,new Response(n,{headers:{'Content-Type':'image/jpeg','X-Q':'2'}}));i++}}catch{}}
 postMessage({art:'gepackt',rest:packL.length,von:packN,neu:i})}
/* Baumgrenze tiefer als in den Alpen, in Metern (Norwegen) */let HV=0;let bereit;onmessage=async({data:d})=>{if(d.art==='packen'){if(d.basis)BASIS=d.basis;packen(d);return}if(d.art==='start'){bereit=(async()=>{({GZ,X0,Y0,GW,GH,ORD,ST,COS,DZ,VOLL,UE,BASIS,bloecke}=d);HV=d.HV||0;A={ausKiste,feldZ,hoeheIn,vorab:d.vorab};try{if(d.kiste)kiste=await caches.open(d.kiste)}catch{}try{hKiste=await caches.open('hoehe-v1')}catch{}})();return}
 if(d.art==='sperr'){SPERR=d.l;return}if(d.art==='bild'){offen.get(d.i)?.(d.b);offen.delete(d.i);return}
 if(d.art==='weg'){const k=auftrag.findIndex(a=>a.i===d.i);if(k>=0)auftrag.splice(k,1);return}
 if(d.art==='schnee'){SCHN=d.s;landM.clear();return}
 if(d.art==='licht'){LICHT=d.v;LK=d.k;landM.clear();return}
 if(d.art==='neu'){GEN=d.g;if(d.u)bm.delete(d.u);return}
 await bereit;auftrag.push(d);los()};
// ---------- Sonne und Schatten: vom Gelaende verdeckte Sonne, gerechnet aus den Hoehen ----------
let SF=null;
async function sonnenFeld(b){if(SF)return SF;const mx=(lo,z)=>(lo+180)/360*2**z*256,my=(la,z)=>(1-Math.asinh(Math.tan(la*Math.PI/180))/Math.PI)/2*2**z*256;
 let z=12;if((mx(b[3],z)-mx(b[1],z))*(my(b[0],z)-my(b[2],z))>5e5)z=11;const mpp=156543.034*COS/2**z,M=Math.round(9000/mpp),R=Math.round(1800/mpp);
 const x0=Math.floor(mx(b[1],z))-R,y0=Math.floor(my(b[2],z))-R,w=Math.ceil(mx(b[3],z))+R-x0,h=Math.ceil(my(b[0],z))+R-y0,W=w+2*M,Ho=h+2*M,H=new Float32Array(W*Ho).fill(-500);let max=0,luecke=false;
 for(let ty=Math.floor((y0-M)/256);ty*256<y0-M+Ho;ty++)for(let tx=Math.floor((x0-M)/256);tx*256<x0-M+W;tx++){let F=null,k=0;for(;k<4&&!F;k++)try{F=await feldZ(z-k,tx>>k,ty>>k)}catch{}if(k>1||!F)luecke=true;k--;if(!F){if((tx+1)*256>x0&&tx*256<x0+w&&(ty+1)*256>y0&&ty*256<y0+h)throw Error('hoehen');continue}const g=2**k,gx=(tx%g)/g,gy=(ty%g)/g;
  for(let j=0;j<256;j++){const y=ty*256+j-y0+M;if(y<0||y>=Ho)continue;for(let i=0;i<256;i++){const x=tx*256+i-x0+M;if(x<0||x>=W)continue;const v=k?hoeheIn(F,gx+(i+.5)/256/g,gy+(j+.5)/256/g):F[j*256+i];H[y*W+x]=v;if(v>max)max=v}}}
 const S={z,mpp,M,x0,y0,w,h,W,Ho,H,max};if(!luecke)SF=S;return S}
// Verdeckung an einer Stelle: 0 = volle Sonne, 1 = Schatten; am Rand weich
// x, y zaehlen in Pixelmitten (ganze Zahl = Mitte eines Hoehenwerts); die eigene Hoehe wird wie die der Umgebung zwischen den Werten gemittelt
function verdeckt(S,x,y,sx,sy,te){const{H,W,Ho,mpp,max}=S,a0=x|0,b0=y|0,p0=x-a0,q0=y-b0,i0=b0*W+a0,h0=(p0||q0?(H[i0]*(1-p0)+H[i0+1]*p0)*(1-q0)+(H[i0+W]*(1-p0)+H[i0+W+1]*p0)*q0:H[i0])+3;let m=-9;for(let d=1.2,s=1;d<9000/mpp;d+=s,s=Math.min(3,s*1.025)){const X=x+sx*d,Y=y+sy*d;if(X<0||Y<0||X>=W-1||Y>=Ho-1)break;const a=X|0,b=Y|0,p=X-a,q=Y-b,i=b*W+a,h=(H[i]*(1-p)+H[i+1]*p)*(1-q)+(H[i+W]*(1-p)+H[i+W+1]*p)*q,D=d*mpp,t=(h-h0)/D;if(t>m){m=t;if(m>te+.02)return 1}if(h0+D*te>max)break}return m<te-.015?0:(m-te+.015)/.035}
async function sonne(d){const S=await sonnenFeld(d.box),{w,h,M,mpp}=S,te=Math.tan(d.el),sx=Math.sin(d.az),sy=-Math.cos(d.az),N=new Uint8Array(w*h);
 if(d.el<=0)N.fill(255);else for(let y=0;y<h;y++)for(let x=0;x<w;x++)N[y*w+x]=255*verdeckt(S,x+M,y+M,sx,sy,te);
 // Schatten tiefblau, besonnte Haenge warm; je direkter die Sonne auf den Hang scheint, desto waermer
 const c=leinwand(w,h),g=c.getContext('2d'),I=g.createImageData(w,h),D=I.data,r=Math.round(1500/mpp),ka=(d.live||.58)*.9,co=Math.cos(d.el),L0=[sx*co,sy*co,Math.sin(d.el)],warm=d.el<=0?0:ka*(.13+.2*Math.max(0,1-d.el/.42));
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const s=N[i]/255,e=Math.min(1,Math.min(x,y,w-1-x,h-1-y)/r),o=i*4,q=(y+M)*S.W+x+M,H=S.H,dx=(H[q+1]-H[q-1])/(2*mpp),dy=(H[q+S.W]-H[q-S.W])/(2*mpp),f=Math.max(0,(-dx*L0[0]-dy*L0[1]+L0[2])/Math.sqrt(dx*dx+dy*dy+1)),a=ka*s,b=warm*(1-s)*Math.min(1,.1+f*1.2),t=a+b||1;D[o]=(12*a+255*b)/t;D[o+1]=(22*a+206*b)/t;D[o+2]=(44*a+118*b)/t;D[o+3]=255*e*t}
 g.putImageData(I,0,0);const k=x=>x/256/2**S.z,la=y=>Math.atan(Math.sinh(Math.PI*(1-2*k(y))))*180/Math.PI;
 return{N,w,h,x0:S.x0,y0:S.y0,z:S.z,png:await c.convertToBlob({type:'image/png'}),b:[la(S.y0+h),k(S.x0)*360-180,la(S.y0),k(S.x0+w)*360-180]}}
async function sonnenzeiten(d){const S=await sonnenFeld(d.box);return d.L.map(([az,el])=>el>0&&verdeckt(S,d.x*2**S.z*256-S.x0+S.M-.5,d.y*2**S.z*256-S.y0+S.M-.5,Math.sin(az),-Math.cos(az),Math.tan(el))<.5)}
// Berghaenge fuer den Sonnenplan. d.P: Pistenstuecke (Punkte x,y in 0..1), d.T: Sonnenstaende des Tages.
// Rueckgabe je Hang: Stuecke, Gefaelle (nach Osten, nach Sueden), Laenge, Mitte und je Zeit der besonnte Anteil und die Staerke der Sonne
async function haenge(d){const S=await sonnenFeld(d.box),{M,mpp,H,W,Ho}=S;if(!S.max)throw Error('hoehen');const n=2**S.z*256,Tn=d.T.map(([az,el])=>[Math.sin(az),-Math.cos(az),Math.tan(el),Math.cos(el),Math.sin(el)]);
 const G=[];d.P.forEach((p,i)=>{let gx=0,gy=0,k=0,cx=0,cy=0;const Q=[];for(let j=0;j<p.length;j+=2){const x=p[j]*n-S.x0+M-.5,y=p[j+1]*n-S.y0+M-.5,a=Math.round(x),b=Math.round(y);if(a<3||b<3||a>=W-3||b>=Ho-3)continue;const o=b*W+a,dx=(H[o+2]-H[o-2])/(4*mpp),dy=(H[o+2*W]-H[o-2*W])/(4*mpp);gx-=dx;gy-=dy;cx+=x;cy+=y;k++;Q.push([x,y,dx,dy])}
  if(k)G.push({s:[i],Q,l:d.L[i],gx:gx/k*d.L[i],gy:gy/k*d.L[i],cx:cx/k*d.L[i],cy:cy/k*d.L[i],bb:[cx/k,cy/k,cx/k,cy/k]})});
 const m=(g,q)=>g[q]/g.l,wi=(a,b)=>{const u=Math.hypot(a.gx,a.gy)/a.l,v=Math.hypot(b.gx,b.gy)/b.l;return u<.07||v<.07?.8:(a.gx*b.gx+a.gy*b.gy)/(u*v*a.l*b.l)},ab=(a,b)=>Math.hypot(m(a,'cx')-m(b,'cx'),m(a,'cy')-m(b,'cy'))*mpp,
  gr=(a,b)=>Math.hypot(Math.max(a.bb[2],b.bb[2])-Math.min(a.bb[0],b.bb[0]),Math.max(a.bb[3],b.bb[3])-Math.min(a.bb[1],b.bb[1]))*mpp,
  zu=(a,b)=>{a.s.push(...b.s);a.Q.push(...b.Q);for(const k of['l','gx','gy','cx','cy'])a[k]+=b[k];a.bb=[Math.min(a.bb[0],b.bb[0]),Math.min(a.bb[1],b.bb[1]),Math.max(a.bb[2],b.bb[2]),Math.max(a.bb[3],b.bb[3])];b.in=a};
 // nahe, gleich ausgerichtete Stuecke zuerst verbinden, bis ein Hang rund zwei Kilometer gross ist
 const E=[];for(let i=0;i<G.length;i++)for(let j=0;j<i;j++){const e=ab(G[i],G[j]);if(e<850){const w=wi(G[i],G[j]);if(w>.6)E.push([e+900*(1-w),G[i],G[j]])}}E.sort((a,b)=>a[0]-b[0]);
 const wo=g=>{while(g.in)g=g.in;return g};for(const[,a,b]of E){const x=wo(a),y=wo(b);if(x!==y&&wi(x,y)>.68&&gr(x,y)<1900)zu(x,y)}
 for(const g of G.filter(g=>!g.in).sort((a,b)=>a.l-b.l)){if(g.in||g.l>700)continue;let z=null,zd=750;for(const h of G)if(!h.in&&h!==g&&wi(g,h)>.2&&gr(g,h)<2400){const e=ab(g,h);if(e<zd){zd=e;z=h}}if(z)zu(z,g)}
 const R=[];for(const g of G){if(g.in||g.l<450)continue;const licht=[],kraft=[];for(const[sx,sy,te,c,e]of Tn){let a=0,b=0;if(e>.01)for(const[x,y,dx,dy]of g.Q){const v=1-verdeckt(S,x,y,sx,sy,te);if(v>0){a+=v;b+=v*Math.max(0,(-dx*sx*c-dy*sy*c+e)/Math.sqrt(dx*dx+dy*dy+1))}}licht.push(a/g.Q.length);kraft.push(b/g.Q.length)}
  R.push({s:g.s,l:g.l,gx:m(g,'gx'),gy:m(g,'gy'),x:(m(g,'cx')-M+S.x0)/n,y:(m(g,'cy')-M+S.y0)/n,r:Math.max(gr(g,g),300),licht,kraft})}
 return R}
