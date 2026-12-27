// Echte 3D-Ansicht: Gelaende aus Hoehendaten, darauf Winterbild, Pisten, Haeuser und stehende Baeume (MapLibre GL JS)
window.Drei=async function(A){
const{GB,GZ,X0,Y0,GW,GH,ORD,ST,COS,MPX}=A,UE=1.15; // leichte Ueberhoehung
const HURL=(z,x,y)=>`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`,DZ=A.DZ,hoehe=A.hoehe;
const warte=ms=>new Promise(o=>setTimeout(o,ms));
// ---------- Bildkacheln aus dem Handyspeicher zusammensetzen ----------
const bm=new Map(),bild=(u,max)=>{if(bm.has(u)){const p=bm.get(u);bm.delete(u);bm.set(u,p);return p}
 const p=A.ausKiste(u).then(b=>b?createImageBitmap(b):null).catch(()=>null);bm.set(u,p);p.then(b=>{if(!b)bm.delete(u)});
 while(bm.size>max){bm.delete(bm.keys().next().value)}return p};
const leinwand=(w,h)=>{if(window.OffscreenCanvas)return new OffscreenCanvas(w,h);const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const bloecke=A.teile.map((t,i)=>ST?{u:t.options.datei,x:X0+(i%2)*5,y:Y0+(i>>1)*5,w:5,h:5}:{u:t.options.datei,...t.options.block});
const feinU=(x,y)=>ST?`bild/fein/${x}/${y}.webp`:`${ORD}/fein/${x}/${y}.jpg`;
async function winter(z,x,y,roh){const c=leinwand(512,512),g=c.getContext('2d'),f=2**(GZ-z),S=512/f;g.imageSmoothingQuality='high';
 let grob=false;if(A.vorab){const v=await bild(A.vorab,14);if(v)g.drawImage(v,(X0-x*f)*S,(Y0-y*f)*S,GW*S,GH*S)}
 for(const b of bloecke){const x0=(b.x-x*f)*S,y0=(b.y-y*f)*S;if(x0>=512||y0>=512||x0+b.w*S<=0||y0+b.h*S<=0)continue;const i=await bild(b.u,14);if(i)g.drawImage(i,x0,y0,b.w*S+.6,b.h*S+.6);else grob=true}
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
 g.putImageData(I,0,0);if(roh)return c;return c.transferToImageBitmap?c.transferToImageBitmap():createImageBitmap(c)}
const WF=[112,136,128];
const zz=(x,y,k)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(k,2147483647);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const rausch=(x,y)=>{const a=Math.floor(x),b=Math.floor(y);let u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);return(zz(a,b,9)*(1-u)+zz(a+1,b,9)*u)*(1-v)+(zz(a,b+1,9)*(1-u)+zz(a+1,b+1,9)*u)*v};
// Winterlandschaft allein aus dem Gelaende: Wald an den Haengen bis zur Baumgrenze, sonst Schnee, Fels im Steilen; 256 x 256 Farbwerte
const landM=new Map();async function landschaft(z,x,y){const k=z+'/'+x+'/'+y;if(landM.has(k)){const p=landM.get(k);landM.delete(k);landM.set(k,p);return p}
 let H=null,zh=Math.min(z,DZ);for(;zh>=8&&!H;zh--)try{H=await A.feldZ(zh,x>>(z-zh),y>>(z-zh))}catch{}const da=!!H;if(H)zh++;
 const f=da?2**(z-zh):1,hx=x/f-Math.floor(x/f),hy=y/f-Math.floor(y/f),E=new Float32Array(258*258),C=new Uint8ClampedArray(196608),me=40075016.7*COS/2**z/256,k6=2**(16-z)/256,x6=x*2**(16-z),y6=y*2**(16-z);
 if(da)for(let j=0;j<258;j++)for(let i=0;i<258;i++)E[j*258+i]=A.hoeheIn(H,hx+(i-.5)/256/f,hy+(j-.5)/256/f);
 const ss=(a,b,t)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t)},lz=Math.sin(.663),lw=Math.cos(.663),lx=-.819*lw,ly=-.574*lw;
 for(let j=0,o=0;j<256;j++)for(let i=0;i<256;i++,o+=3){const e=(j+1)*258+i+1,h=da?E[e]:1200,rx=i===0||i===255?1:2,ry=j===0||j===255?1:2,dx=(E[e+(i===255?0:1)]-E[e-(i===0?0:1)])/(rx*me),dy=(E[e+(j===255?0:258)]-E[e-(j===0?0:258)])/(ry*me),st=Math.hypot(dx,dy),nz=1/Math.sqrt(st*st+1),s=Math.max(.35,Math.min(1.45,Math.max(0,(-dx*lx-dy*ly+lz)*nz)/lz));
  const X=x6+i*k6,Y=y6+j*k6,n1=rausch(X*1.1,Y*1.1),n2=rausch(X*5.3+7,Y*5.3),n=n1*.65+n2*.35;
  let w=ss(.42,.52,n+.36*ss(.12,.42,st)-.1)*(1-ss(1640,1860,h+(n2-.5)*220))*(1-ss(1.15,1.5,st));if(!da)w=ss(.45,.6,n);
  const t=Math.max(0,Math.min(1,(s-.45)/.62)),fels=ss(.95,1.4,st)*ss(1500,1900,h)*.55,g=(.84+.36*t)*(z>13?.94+.12*rausch(X*24,Y*24):.88+.24*rausch(X*9,Y*9));
  let R=164+82*t,G=192+58*t,B=222+33*t;R+=(120*g-R)*fels;G+=(126*g-G)*fels;B+=(136*g-B)*fels;C[o]=R+(WF[0]*g-R)*w;C[o+1]=G+(WF[1]*g-G)*w;C[o+2]=B+(WF[2]*g-B)*w}
 if(da){landM.set(k,C);while(landM.size>70)landM.delete(landM.keys().next().value)}return C}
const teil=u=>u.split('://')[1].split('?')[0].split('/').map(Number);
maplibregl.addProtocol('winter',async p=>({data:await winter(...teil(p.url))}));
maplibregl.addProtocol('hoehe',async p=>{const b=await A.hoehenBild(...teil(p.url));return{data:await b.arrayBuffer()}});
// ---------- Karte ----------
const mp=(m,min=0)=>['interpolate',['exponential',2],['zoom'],10,min+m/(MPX/2/2**10),22,m/(MPX/2/2**22)],leer={type:'FeatureCollection',features:[]};
const box=[GB.getWest(),GB.getSouth(),GB.getEast(),GB.getNorth()],rund={'line-cap':'round','line-join':'round'};
const start=A.blick();
const map=new maplibregl.Map({container:'map3d',attributionControl:false,pixelRatio:Math.min(2,devicePixelRatio||1),maxPitch:74,minZoom:Math.max(9.5,start.zoom-.45),maxZoom:17.6,fadeDuration:0,maxTileCacheZoomLevels:3,center:start.center,zoom:start.zoom,pitch:start.pitch,bearing:start.bearing,dragRotate:true,
 canvasContextAttributes:{antialias:true},
 style:{version:8,sources:{
  hoehe:{type:'raster-dem',tiles:['hoehe://{z}/{x}/{y}'],encoding:'terrarium',tileSize:256,minzoom:6,maxzoom:DZ},
  schatten:{type:'raster-dem',tiles:['hoehe://{z}/{x}/{y}'],encoding:'terrarium',tileSize:256,minzoom:6,maxzoom:Math.min(DZ,12)},
  winter:{type:'raster',tiles:['winter://{z}/{x}/{y}'],tileSize:512,minzoom:8,maxzoom:16,bounds:[box[0]-.45,box[1]-.3,box[2]+.45,box[3]+.3]},
  pisten:{type:'geojson',data:leer,tolerance:.4},pfeile:{type:'geojson',data:leer,tolerance:0},lifte:{type:'geojson',data:leer},spur:{type:'geojson',data:leer},hell:{type:'geojson',data:leer,tolerance:.1},haus:{type:'geojson',data:leer,tolerance:0},schilder:{type:'geojson',data:leer}},
  layers:[{id:'schnee',type:'background',paint:{'background-color':'#e6eef5'}},
  {id:'land',type:'color-relief',source:'schatten',paint:{'color-relief-opacity':1,'color-relief-color':['interpolate',['linear'],['elevation'],300,'#d5e0e1',650,'#c3d1d0',950,'#a9bdb7',1550,'#a5bab3',1850,'#d4e0e6',2150,'#eff5fa']}},
  {id:'relief',type:'hillshade',source:'schatten',paint:{'hillshade-illumination-direction':305,'hillshade-illumination-anchor':'map','hillshade-exaggeration':.55,'hillshade-shadow-color':'#5f7f9c','hillshade-highlight-color':'#ffffff','hillshade-accent-color':'#8aa5bb'}},
  {id:'winter',type:'raster',source:'winter',paint:{'raster-fade-duration':0}},
  {id:'rand',type:'line',source:'pisten',filter:['!=',['get','fl'],1],layout:rund,paint:{'line-color':'#fff','line-width':mp(33,3.4),'line-opacity':.8}},
  {id:'flaeche',type:'fill',source:'pisten',filter:['==',['get','fl'],1],paint:{'fill-color':['get','f'],'fill-opacity':.55}},
  {id:'hell',type:'line',source:'hell',layout:rund,paint:{'line-color':'#ffd23f','line-width':mp(52)}},
  {id:'piste',type:'line',source:'pisten',filter:['all',['!=',['get','fl'],1],['!=',['get','r'],1]],layout:rund,paint:{'line-color':['get','f'],'line-width':mp(23,2.1),'line-opacity':.86}},
  {id:'route',type:'line',source:'pisten',filter:['==',['get','r'],1],layout:{'line-cap':'butt'},paint:{'line-color':['get','f'],'line-width':mp(12,1.6),'line-opacity':.9,'line-dasharray':[1.6,1.2]}},
  {id:'pfeile',type:'line',source:'pfeile',minzoom:12.6,layout:rund,paint:{'line-color':'#fff','line-width':mp(2.6),'line-opacity':['interpolate',['linear'],['zoom'],12.6,0,13.2,.95]}},
  {id:'spur',type:'line',source:'spur',layout:rund,paint:{'line-color':'#ff2e7e','line-width':mp(5),'line-opacity':.85}},
  {id:'lift',type:'line',source:'lifte',layout:rund,paint:{'line-color':'#1d3850','line-width':mp(5,1.4),'line-opacity':.28}},
  {id:'wand',type:'fill-extrusion',source:'haus',minzoom:13,paint:{'fill-extrusion-color':'#8a5a3a','fill-extrusion-height':['*',UE,['get','h']],'fill-extrusion-vertical-gradient':true}},
  {id:'dach',type:'fill-extrusion',source:'haus',minzoom:13,paint:{'fill-extrusion-color':'#fbfdff','fill-extrusion-base':['*',UE,['get','h']],'fill-extrusion-height':['*',UE,['+',['get','h'],1.3]]}},
  {id:'namen',type:'symbol',source:'schilder',minzoom:14,filter:['==',['get','a'],'name'],layout:{'icon-image':['get','i'],'icon-anchor':'bottom','icon-offset':[0,-16]}},
  {id:'ampel',type:'symbol',source:'schilder',filter:['==',['get','a'],'ampel'],layout:{'icon-image':['get','i'],'icon-size':['interpolate',['linear'],['zoom'],start.zoom-.45,.5,start.zoom+2,.95]}},
  {id:'nummer2',type:'symbol',source:'schilder',filter:['==',['get','a'],'nr2'],layout:{'icon-image':['get','i'],'icon-anchor':'bottom','icon-size':['interpolate',['linear'],['zoom'],start.zoom-.45,A.viele()?.56:.74,start.zoom+2,1],'icon-padding':0}},
  {id:'nummer',type:'symbol',source:'schilder',filter:['==',['get','a'],'nr1'],layout:{'icon-image':['get','i'],'icon-anchor':'bottom','icon-allow-overlap':true,'icon-size':['interpolate',['linear'],['zoom'],start.zoom-.45,A.viele()?.56:.74,start.zoom+2,1]}}],
  sky:{'sky-color':'#3f8edb','horizon-color':'#cfe4f6','fog-color':'#d3e4f2','sky-horizon-blend':.7,'horizon-fog-blend':.6,'fog-ground-blend':.75},
  light:{anchor:'map',position:[1.4,305,40],intensity:.4}}});
await new Promise((ja,nein)=>{map.once('load',ja);setTimeout(()=>nein(new Error('zeit')),25000);map.getCanvas().addEventListener('webglcontextlost',()=>A.ausfall())});
map.setTerrain({source:'hoehe',exaggeration:UE});map.touchPitch.enable();
// ---------- Schilder ----------
const zeichne=(id,w,h,f)=>{if(map.hasImage(id))return;const c=document.createElement('canvas');c.width=w*3;c.height=h*3;const g=c.getContext('2d');g.scale(3,3);f(g);map.addImage(id,g.getImageData(0,0,w*3,h*3),{pixelRatio:3})};
const nrBild=(t,farbe)=>{const id='n'+farbe+t;zeichne(id,30,40,g=>{g.strokeStyle='#23333d';g.lineWidth=2.4;g.beginPath();g.moveTo(15,26);g.lineTo(15,40);g.stroke();g.beginPath();g.arc(15,14.5,12.5,0,7);g.fillStyle=farbe;g.fill();g.lineWidth=2;g.strokeStyle='#fff';g.stroke();g.fillStyle='#fff';g.font=`700 ${t.length>2?9.5:12.5}px system-ui,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,15,15)});return id};
const ampel=(farbe,an)=>{const id='a'+farbe;zeichne(id,26,26,g=>{g.beginPath();g.roundRect?g.roundRect(2,2,22,22,7):g.rect(2,2,22,22);g.fillStyle=farbe;g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();g.lineWidth=3;g.lineCap=g.lineJoin='round';g.beginPath();if(an){g.moveTo(8,13.5);g.lineTo(11.5,17);g.lineTo(18,9.5)}else{g.moveTo(9,9);g.lineTo(17,17);g.moveTo(17,9);g.lineTo(9,17)}g.stroke()});return id};
const mess=document.createElement('canvas').getContext('2d');
const nameBild=t=>{const id='t'+t;mess.font='600 12px system-ui,sans-serif';zeichne(id,Math.ceil(mess.measureText(t).width)+10,20,g=>{g.font='600 12px system-ui,sans-serif';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=4;g.strokeStyle='#ffffffe6';g.strokeText(t,5,10);g.fillStyle='#2b1a52';g.fillText(t,5,10)});return id};
const punkt=(p,e)=>({type:'Feature',properties:e,geometry:{type:'Point',coordinates:[p[1],p[0]]}}),weg=(k,e,fl)=>({type:'Feature',properties:e,geometry:fl?{type:'Polygon',coordinates:[k.map(p=>[p[1],p[0]])]}:{type:'LineString',coordinates:k.map(p=>[p[1],p[0]])}}),satz=(id,f)=>map.getSource(id).setData({type:'FeatureCollection',features:f});
function daten(){const W=A.wege();if(!W.length)return;const S=[],da=[],erste=new Map(),NR=new Map();for(const w of W)if(!w.lift&&w.nr){if(!NR.has(w.nr))NR.set(w.nr,[]);NR.get(w.nr).push(w)}
 for(const[n,L1]of[...NR].sort((a,b)=>a[1].reduce((s,w)=>s+w.m.length,0)-b[1].reduce((s,w)=>s+w.m.length,0))){let best=null;for(const w of L1){const K=w.m.length,st=Math.max(1,Math.floor(K/12));for(let i=0;i<K;i+=st){const p=w.m[i],d=Math.min(1500,...da.map(q=>Math.hypot(q[0]-p[0],q[1]-p[1])))-Math.abs(i/(K-1||1)-.5)*160;if(!best||d>best.d)best={d,w,i,p}}}da.push(best.p);erste.set(best.w,best.i)}
 const zwei=[];
 satz('pisten',W.filter(w=>!w.lift).map(w=>weg(w.kurve,{f:w.farbe,fl:w.fl?1:0,r:w.route?1:0,i:W.indexOf(w)},w.fl)));
 satz('lifte',W.filter(w=>w.lift&&w.ll.some(p=>GB.contains(p))).map(w=>weg(w.ll,{f:w.zf||w.farbe,i:W.indexOf(w)})));
 for(const w of W)if(w.lift){if(!w.ll.some(p=>GB.contains(p)))continue;const a=w.ll[0],b=w.ll.at(-1),m=k=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];if(w.auf!=null&&w.titel!=='Lift')S.push(punkt(m(.38),{a:'ampel',i:ampel(w.zf,w.auf)}));if(w.titel!=='Lift')S.push(punkt(m(.5),{a:'name',i:nameBild(w.titel)}))}
  else if(w.nr){const i=erste.get(w);if(i!=null){S.push(punkt(w.ll[i],{a:'nr1',i:nrBild(String(w.nr),w.farbe)}));zwei.push([w.nr,...w.m[i]])}}
 for(const w of W)if(!w.lift&&w.nr&&!erste.has(w)){const i=w.m.length>>1,p=w.m[i];if(zwei.some(x=>x[0]===w.nr&&Math.hypot(x[1]-p[0],x[2]-p[1])<600))continue;zwei.push([w.nr,...p]);S.push(punkt(w.ll[i],{a:'nr2',i:nrBild(String(w.nr),w.farbe)}))}
 satz('schilder',S);pfeile();seile()}
const pfeile=()=>satz('pfeile',A.wege().flatMap(w=>w.pfeile||[]).map(k=>weg(k,{})));
let hausL=[];function haeuser(l){hausL=l;satz('haus',l.filter(g=>g.p.length>3).map(g=>({type:'Feature',properties:{h:g.h||5.5},geometry:{type:'Polygon',coordinates:[g.p.map(p=>[p[1]/1e5,p[0]/1e5])]}})))}
// ---------- Baeume: stehen dort, wo das Winterbild Wald zeigt ----------
const wald={id:'baeume',type:'custom',renderingMode:'3d',B:new Map(),loesche(k,t){if(t.v){this.gl.deleteVertexArray(t.v);this.gl.deleteBuffer(t.b)}this.B.delete(k)},
 onAdd(m,gl){const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x},P=this.P=gl.createProgram();
  gl.attachShader(P,sh(gl.VERTEX_SHADER,`#version 300 es
in vec2 e;in vec4 o;in float s;uniform mat4 M;uniform vec3 re,ob;uniform float gr;out vec2 t;out float l;
void main(){float h=o.w*gr;vec3 p=o.xyz+re*(e.x-.5)*h*.62+ob*(e.y*h-.6);gl_Position=M*vec4(p,1.);float k=floor(s);t=vec2((k+.03+.94*e.x)*.25,1.-e.y);l=.82+.3*(s-k);}`));
  gl.attachShader(P,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision mediump float;in vec2 t;in float l;uniform sampler2D B;uniform float ab;out vec4 c;void main(){vec4 f=texture(B,t);if(f.a<ab)discard;c=vec4(f.rgb/f.a*l,1.);}`));
  gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P));
  this.a=Object.fromEntries(['e','o','s'].map(n=>[n,gl.getAttribLocation(P,n)]));this.u=Object.fromEntries(['M','re','ob','B','gr','ab'].map(n=>[n,gl.getUniformLocation(P,n)]));
  this.q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.q);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
  const c=document.createElement('canvas');c.width=512;c.height=206;const g=c.getContext('2d');let z=7;const r=()=>(z=(z*16807)%2147483647)/2147483647; // vier Tannen mit Schnee
  for(let k=0;k<4;k++){const x=k*128+64;g.fillStyle='#4a392c';g.fillRect(x-4,186,8,20);const n=7+k%2;for(let i=n-1;i>=0;i--){const y1=30+(192-30)*(i+1)/n,y0=4+(192-30)*i/n*.93,b=(9+50*(i+1)/n)*(.92+.12*r());
    g.beginPath();g.moveTo(x,y0);g.lineTo(x+b,y1);for(let j=6;j>=-6;j--)g.lineTo(x+b*j/6.5,y1+(j&1?-7:3)*r());g.closePath();const f=g.createLinearGradient(x-b,0,x+b,0);f.addColorStop(0,'#456a55');f.addColorStop(.5,'#2c4d3d');f.addColorStop(1,'#1b352b');g.fillStyle=f;g.fill();
    g.save();g.clip();for(let j=0;j<16;j++){const a=(r()*2-1),yy=y0+(y1-y0)*(.45+.5*r());g.fillStyle=a<.1?'#f2f8fdee':'#c4d8e8dd';g.beginPath();g.ellipse(x+a*b*.85*(yy-y0)/(y1-y0),yy,b*.2,4.5,a*.55,0,7);g.fill()}g.restore()}}
  this.T=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.T);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);const pm=gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,pm);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);this.gl=gl},
 render(gl,a){if(!this.B.size)return;const kl=map.transform.getCameraLngLat(),kh=map.transform.getCameraAltitude(),km=maplibregl.MercatorCoordinate.fromLngLat(kl),kx=km.x*65536,ky=km.y*65536;const V=a.defaultProjectionData.mainMatrix,b=map.getBearing()*Math.PI/180,p=map.getPitch()*Math.PI/180,E=1/65536,m=1/(40075016.7*COS)/E; // Einheit: eine Kachel der Stufe 16
  gl.useProgram(this.P);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.T);gl.uniform1i(this.u.B,0);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.disable(gl.STENCIL_TEST);
  gl.uniform3f(this.u.re,Math.cos(b)*m,Math.sin(b)*m,0);gl.uniform3f(this.u.ob,Math.sin(b)*Math.cos(p)*m,-Math.cos(b)*Math.cos(p)*m,Math.max(.35,Math.sin(p))*m);
  const{e,o,s}=this.a;
  const e6=1/m;let summe=0;for(const t of this.B.values()){if(!t.n)continue;const w=Math.hypot((t.x+1-kx)*e6,(t.y+1-ky)*e6,kh-t.h);t.f=Math.max(.07,Math.min(1,(1500/Math.max(1,w-450))**1.35));summe+=t.n*t.f}const spar=Math.min(1,130000/Math.max(1,summe));
  for(const t of this.B.values()){if(!t.n)continue;const f=t.f*spar,zahl=Math.ceil(t.n*f);gl.uniform1f(this.u.gr,f**-.4);gl.uniform1f(this.u.ab,f<.6?.3:.42);
   const M=new Float32Array(16);for(let i=0;i<4;i++){M[i]=V[i]*E;M[4+i]=V[4+i]*E;M[8+i]=V[8+i]*E;M[12+i]=V[i]*t.x*E+V[4+i]*t.y*E+V[12+i]}gl.uniformMatrix4fv(this.u.M,false,M);
   if(!t.v){t.v=gl.createVertexArray();gl.bindVertexArray(t.v);gl.bindBuffer(gl.ARRAY_BUFFER,this.q);gl.enableVertexAttribArray(e);gl.vertexAttribPointer(e,2,gl.FLOAT,false,0,0);t.b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,t.b);gl.bufferData(gl.ARRAY_BUFFER,t.d,gl.STATIC_DRAW);t.d=null;gl.enableVertexAttribArray(o);gl.vertexAttribPointer(o,4,gl.FLOAT,false,20,0);gl.vertexAttribDivisor(o,1);gl.enableVertexAttribArray(s);gl.vertexAttribPointer(s,1,gl.FLOAT,false,20,16);gl.vertexAttribDivisor(s,1)}
   else gl.bindVertexArray(t.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,zahl)}
  gl.bindVertexArray(null)}};
// ---------- Lifte als gespannte Seile mit Stuetzen ----------
const seil={id:'seile',type:'custom',renderingMode:'3d',n:0,
 onAdd(m,gl){this.gl=gl;const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x},P=this.P=gl.createProgram();
  gl.attachShader(P,sh(gl.VERTEX_SHADER,`#version 300 es
in vec2 e;in vec3 a,b;in vec4 f;uniform mat4 M;uniform vec2 g;out vec3 c;
void main(){vec4 p=M*vec4(a,1.),q=M*vec4(b,1.);c=f.rgb;if(p.w<1e-6||q.w<1e-6){gl_Position=vec4(2.,2.,2.,1.);return;}vec2 d=(q.xy/q.w-p.xy/p.w)*g;float l=max(length(d),1e-4);vec2 n=vec2(-d.y,d.x)/l;vec4 r=e.x<.5?p:q;r.xy+=n*(e.y-.5)*f.a*2./g*r.w;r.z-=2e-5*r.w;gl_Position=r;}`));
  gl.attachShader(P,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision mediump float;in vec3 c;out vec4 o;void main(){o=vec4(c,1.);}`));gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P));
  this.M=gl.getUniformLocation(P,'M');this.g=gl.getUniformLocation(P,'g');this.q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.q);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);this.b=gl.createBuffer();
  this.v=gl.createVertexArray();gl.bindVertexArray(this.v);const at=(n,k,o,buf,s)=>{const l=gl.getAttribLocation(P,n);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,k,gl.FLOAT,false,s,o);gl.vertexAttribDivisor(l,s?1:0)};at('e',2,0,this.q,0);at('a',3,0,this.b,40);at('b',3,12,this.b,40);at('f',4,24,this.b,40);gl.bindVertexArray(null);if(this.d)this.setz(this.d)},
 setz(d){this.d=d;this.n=d.length/10;if(!this.gl)return;this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.b);this.gl.bufferData(this.gl.ARRAY_BUFFER,d,this.gl.STATIC_DRAW)},
 render(gl,a){if(!this.n)return;const V=a.defaultProjectionData.mainMatrix,E=1/65536,M=new Float32Array(16),r=devicePixelRatio>2?2:devicePixelRatio||1;for(let i=0;i<4;i++){M[i]=V[i]*E;M[4+i]=V[4+i]*E;M[8+i]=V[8+i]*E;M[12+i]=V[i]*SX*E+V[4+i]*SY*E+V[12+i]}
  gl.useProgram(this.P);gl.uniformMatrix4fv(this.M,false,M);gl.uniform2f(this.g,gl.drawingBufferWidth/r,gl.drawingBufferHeight/r);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.disable(gl.STENCIL_TEST);gl.bindVertexArray(this.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.n);gl.bindVertexArray(null)}};
const SX=X0*2**(16-GZ),SY=Y0*2**(16-GZ);let seilN=0;
async function seile(){const n=++seilN,me=65536/(40075016.7*COS),F=[];try{for(const w of A.wege()){if(!w.lift||!w.ll.some(p=>GB.contains(p)))continue;const c=w.zf||w.farbe,f=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255),T=[],schlepp=/schlepp|teller|seil|band|bügel/i.test(w.art||'');
   for(let i=0;i<w.ll.length;i++){const a=w.ll[i],b=w.ll[i+1];const k=b?Math.max(1,Math.round(Math.hypot(w.m[i+1][0]-w.m[i][0],w.m[i+1][1]-w.m[i][1])/130)):1;for(let j=0;j<k;j++)T.push(b?[a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k]:a)}
   let vor=null;for(let i=0;i<T.length;i++){const p=T[i],m=maplibregl.MercatorCoordinate.fromLngLat([p[1],p[0]]),x=m.x*65536-SX,y=m.y*65536-SY,h=await A.hoeheAn(p[0],p[1]),o=/band/i.test(w.art||'')?1:schlepp?5:i&&i<T.length-1?13:7,u=h*UE*me,z=(h+o)*UE*me;F.push(x,y,u,x,y,z,.33,.37,.42,1.5);if(vor)F.push(...vor,x,y,z,...f,2.6);vor=[x,y,z]}}
  if(n===seilN){seil.setz(new Float32Array(F));map.triggerRepaint()}}catch{setTimeout(()=>{if(n===seilN)seile()},20000)}}
// Eine Kachel der Stufe 15 (rund 800 m). Die Baeume sind gemischt, so reicht fuer die Ferne der vordere Teil der Liste
const N=88;async function pflanzen(x,y){const c=await winter(15,x,y,true),k=leinwand(N,N),g=k.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(c,0,0,N,N);const D=g.getImageData(0,0,N,N).data,me=1/(40075016.7*COS)*65536,P=[];
 const H=await hoehe(x/32768,y/32768,1/32768),leer=!!c.grob;
 // Pisten, Lifttrassen und Haeuser freihalten
 const Q=N*4,k2=leinwand(Q,Q),f=k2.getContext('2d',{willReadFrequently:true}),mpx=40075016.7*COS/32768/Q;f.lineCap=f.lineJoin='round';
 const pt=(la,lo)=>{const m=maplibregl.MercatorCoordinate.fromLngLat([lo,la]);return[(m.x*32768-x)*Q,(m.y*32768-y)*Q]},pfad=(L1,b)=>{const P=L1.map(p=>pt(p[0],p[1]));if(!P.some((p,i)=>{const q=P[i+1]||p;return Math.max(p[0],q[0])>-20&&Math.min(p[0],q[0])<Q+20&&Math.max(p[1],q[1])>-20&&Math.min(p[1],q[1])<Q+20}))return;f.beginPath();P.forEach((p,i)=>i?f.lineTo(p[0],p[1]):f.moveTo(p[0],p[1]));if(b){f.lineWidth=b/mpx;f.stroke()}else f.fill()};
 for(const w of A.wege())if(w.lift)pfad(w.ll,14);else{if(w.fl)pfad(w.kurve,0);pfad(w.kurve,w.route?22:42)}
 for(const h of hausL)pfad(h.p.map(p=>[p[0]/1e5,p[1]/1e5]),9);
 const frei=f.getImageData(0,0,Q,Q).data;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=(j*N+i)*4;if(D[o+3]<250)continue;const l=.299*D[o]+.587*D[o+1]+.114*D[o+2],X=x*N+i,Y=y*N+j;if(l>168+(zz(X,Y,1)-.5)*26||D[o+2]>D[o+1]+2)continue;
  const u=(i+zz(X,Y,2))/N,v=(j+zz(X,Y,3))/N,h=H(u,v);if(frei[(Math.min(Q-1,v*Q|0)*Q+Math.min(Q-1,u*Q|0))*4+3]>60)continue;P.push([zz(X,Y,7),u*2,v*2,h*UE*me,(9+8*zz(X,Y,4))*(h>1750?.6:h>1500?.8:1)*UE,Math.floor(zz(X,Y,5)*4)+zz(X,Y,6)*.98])}
 P.sort((a,b)=>a[0]-b[0]);const F=new Float32Array(P.length*5);P.forEach((p,i)=>F.set([p[1],p[2],p[3],p[4],p[5]],i*5));const mh=await hoehe(x/32768,y/32768,1/32768);return{x:x*2,y:y*2,h:mh(.5,.5)*UE,n:P.length,d:F,leer}}
map.addLayer(wald,'namen');map.addLayer(seil,'namen');let sucht=false,nochmal=false;
async function baeume(){if(sucht){nochmal=true;return}if(aus)return;sucht=true;try{const c=maplibregl.MercatorCoordinate.fromLngLat(map.getCenter()),cx=c.x*32768,cy=c.y*32768,r=6,k15=2**(15-GZ),W=[];
  for(let y=Math.floor(cy-r);y<cy+r;y++)for(let x=Math.floor(cx-r);x<cx+r;x++){const d=Math.hypot(x+.5-cx,y+.5-cy);if(d<r)W.push([d,x,y])}
  W.sort((p,q)=>p[0]-q[0]);const soll=W.slice(0,112),S=new Set(soll.map(w=>w[1]+'/'+w[2]));
  for(const[,x,y]of soll){const k=x+'/'+y;{const t0=wald.B.get(k);if(t0&&!t0.alt)continue}if(aus)break;const t=await pflanzen(x,y).catch(()=>null);if(t){const t0=wald.B.get(k);if(t0)wald.loesche(k,t0);wald.B.set(k,t);map.triggerRepaint()}await warte(map.isMoving()?60:8);if(nochmal)break}
  for(const[k,t]of wald.B)if(wald.B.size>126&&!S.has(k))wald.loesche(k,t)}finally{sucht=false;if(nochmal){nochmal=false;baeumeBald()}}}
// ---------- Bedienung ----------
// Eigene Kamerafahrt: easeTo von MapLibre fuehrt mit Gelaende die Hoehe der Kamera nicht nach
let fahrtN=0;function fahr(z,ms,weich=t=>t*(2-t)){const n=++fahrtN,c=map.getCenter(),a={x:c.lng,y:c.lat,z:map.getZoom(),p:map.getPitch(),b:map.getBearing()},[x,y]=z.center||[a.x,a.y],db=z.bearing==null?0:((z.bearing-a.b)%360+540)%360-180,t0=performance.now();
 const s=()=>{if(n!==fahrtN||aus)return;const k=ms?Math.min(1,(performance.now()-t0)/ms):1,q=weich(k);map.jumpTo({center:[a.x+(x-a.x)*q,a.y+(y-a.y)*q],zoom:a.z+((z.zoom??a.z)-a.z)*q,pitch:a.p+((z.pitch??a.p)-a.p)*q,bearing:a.b+db*q,padding:unten()});if(k<1)requestAnimationFrame(s)};s()}
let bT=0;const baeumeBald=()=>{if(!bT)bT=setTimeout(()=>{bT=0;baeume()},250)};
let frisch=[],alles=false,aus=false,hand=0,frei=false,ich=null,neuT=0,spurT=0;
// Ausserhalb der Pisten sanft zurueckholen: nie direkt aus dem Kartenereignis heraus, sonst ruft es sich endlos selbst auf
let klemmT=0;const klemmen=()=>{klemmT=0;if(aus)return;if(map.isMoving()||hand>Date.now()){klemmT=setTimeout(klemmen,250);return}const g=start.grenze,c=map.getCenter(),x=Math.max(g[0],Math.min(g[2],c.lng)),y=Math.max(g[1],Math.min(g[3],c.lat));if(Math.hypot(x-c.lng,y-c.lat)>4e-4)fahr({center:[x,y]},350)};
map.on('moveend',()=>{baeumeBald();if(!klemmT)klemmT=setTimeout(klemmen,250)});
for(const e of['mousedown','touchstart','wheel'])map.getCanvas().addEventListener(e,()=>{fahrtN++;hand=Date.now()+(e==='wheel'?800:1e9)},{passive:true});
for(const e of['mouseup','touchend','touchcancel'])addEventListener(e,()=>{if(hand>Date.now()+5000)hand=Date.now()+900},{passive:true});
map.on('dragstart',e=>{if(e.originalEvent)A.gezogen()});map.on('rotatestart',e=>{if(e.originalEvent)frei=true});
map.on('click',e=>{const q=e.point,f=map.queryRenderedFeatures([[q.x-9,q.y-9],[q.x+9,q.y+9]],{layers:['piste','route','flaeche','lift']})[0];if(!f)return;const d=document.createElement('div');d.textContent=A.text(A.wege()[f.properties.i]);d.style.cssText='white-space:pre-line;color:#12313f;font-size:15px;line-height:1.35';new maplibregl.Popup({closeButton:false,maxWidth:'260px'}).setLngLat(e.lngLat).setDOMContent(d).addTo(map)});
const unten=()=>({top:60,bottom:A.panel(),left:0,right:0});map.setPadding(unten());
await 0;daten();const hl=await A.haeuserDa();if(hl)haeuser(hl);baeume();
const neuPflanzen=()=>{for(const t of wald.B.values())t.alt=true;baeumeBald()};let wegeAlt=A.wege();
return{map,wald,pfeile,daten(){daten();if(A.wege()!==wegeAlt){wegeAlt=A.wege();neuPflanzen()}},haeuser(l){haeuser(l);neuPflanzen()},
 ansicht(b,weich){frei=true;fahr(b,weich?900:0)},
 hier(la,lo,kurs,folgen,weich){if(!ich){const e=document.createElement('div');e.className='ich';e.innerHTML='<svg width="68" height="68" viewBox="-22 -22 44 44"><path d="M0-19 14 15 0 7-14 15Z" stroke-width="3.5" stroke-linejoin="round"/></svg>';ich=new maplibregl.Marker({element:e,rotationAlignment:'map',pitchAlignment:'map',opacityWhenCovered:.55}).setLngLat([lo,la]).addTo(map);
   frei=false;if(folgen)map.jumpTo({center:[lo,la],zoom:Math.max(15,map.getZoom()),pitch:62,padding:unten(),...(kurs!=null?{bearing:kurs}:{})});return}
  ich.setLngLat([lo,la]);if(folgen&&Date.now()>hand&&!aus)fahr({center:[lo,la],...(kurs!=null&&!frei?{bearing:kurs}:{})},weich?980:0,t=>t)},
 dreh(z){if(!ich)return;ich.getElement().classList.toggle('offen',z==null);if(z!=null)ich.setRotation(z)},
 zuMir(la,lo){frei=false;hand=0;fahr({center:[lo,la],zoom:Math.max(15,map.getZoom()),pitch:62},700)},
 weg(){ich?.remove();ich=null},
 hell(w){satz('hell',w&&!w.lift&&!w.fl?[weg(w.kurve,{})]:w?[weg(w.ll,{})]:[])},
 spur(P,jetzt){if(!jetzt&&Date.now()-spurT<4000)return;spurT=Date.now();const F=[];let Q=[];P.forEach((p,i)=>{if(i&&p.t-P[i-1].t>90000){if(Q.length>1)F.push(weg(Q,{}));Q=[]}Q.push([p.la,p.lo])});if(Q.length>1)F.push(weg(Q,{}));satz('spur',F)},
 // nur die Kacheln neu zeichnen, in deren Bereich gerade ein Bild fertig wurde
 neu(u){const b=u&&bloecke.find(b=>b.u===u),m=/fein\/(\d+)\/(\d+)/.exec(u||'');if(b)frisch.push([b.x,b.y,b.w,b.h,GZ,10]);else if(m)frisch.push([+m[1],+m[2],2,2,16,15]);else alles=true;
  if(neuT)return;neuT=setTimeout(function los(){if(map.isMoving()&&!alles){neuT=setTimeout(los,700);return}neuT=0;const F=frisch,al=alles;frisch=[];alles=false;if(al)map.refreshTiles('winter');else{const K=new Map();for(const[x,y,w,h,z0,ab]of F)for(let z=ab;z<=16;z++){const f=2**(z-z0);for(let Y=Math.floor(y*f);Y<(y+h)*f;Y++)for(let X=Math.floor(x*f);X<(x+w)*f;X++)K.set(z+'/'+X+'/'+Y,{z,x:X,y:Y})}map.refreshTiles('winter',[...K.values()])}
   for(const t of wald.B.values())if(t.leer)t.alt=true;baeumeBald()},A.vorab&&!u?300:3000)},
 an(j){aus=!j;if(j){map.resize();baeume()}}}
};
