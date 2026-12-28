// Echte 3D-Ansicht: Gelaende aus Hoehendaten, darauf Winterbild, Pisten, Haeuser und stehende Baeume (MapLibre GL JS)
window.Drei=async function(A){
const{GB,GZ,X0,Y0,GW,GH,ORD,ST,COS,MPX}=A,UE=1.3; // Ueberhoehung, damit die Berge deutlicher stehen
const HURL=(z,x,y)=>`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`,DZ=A.DZ,hoehe=A.hoehe;
const warte=ms=>new Promise(o=>setTimeout(o,ms));
// ---------- Bildkacheln aus dem Handyspeicher zusammensetzen ----------
const bloecke=A.teile.map((t,i)=>ST?{u:t.options.datei,x:X0+(i%2)*5,y:Y0+(i>>1)*5,w:5,h:5}:{u:t.options.datei,...t.options.block});
const arbeiter=voll=>{const w=new Worker('flaeche.js'),O=new Map();let n=0;w.onmessage=async({data:d})=>{if(d.art==='bild'){w.postMessage({art:'bild',i:d.i,b:await A.ausKiste(d.u)});return}const o=O.get(d.i);O.delete(d.i);if(!o){d.b?.close?.();return}d.f?o[1](Error(d.f)):o[0](d)};
  w.onerror=e=>{for(const o of O.values())o[1](Error('Arbeiter: '+e.message));O.clear()};
  w.postMessage({art:'start',GZ,X0,Y0,GW,GH,ORD,ST,COS,DZ,UE,VOLL:voll,BASIS:location.href.split(/[?#]/)[0],bloecke,vorab:A.vorab,kiste:A.kisteName()});
  return{w,frag:(d,ab)=>new Promise((ja,nein)=>{const i=++n;O.set(i,[ja,nein]);ab?.addEventListener('abort',()=>{if(O.delete(i)){w.postMessage({art:'weg',i});nein(new DOMException('ab','AbortError'))}});w.postMessage({...d,i})})}};
const AK=arbeiter(12),AB=arbeiter(6);
// Licht zur Uhrzeit: Richtung zur Sonne (x nach Osten, y nach Sueden, z nach oben), Kraft der Schattierung, Farbe der Baeume
const richtung=w=>{if(!w||w.el<-.05)return[-.819*Math.cos(.62),-.574*Math.cos(.62),Math.sin(.62)];const e=Math.max(.5,w.el);return[Math.sin(w.az)*Math.cos(e),-Math.cos(w.az)*Math.cos(e),Math.sin(e)]};
const licht={v:[0,0,1],k:1,fa:[1,1,1]},setzLicht=w=>{const v=richtung(w),k=w?1-.45*w.kb:1,neu=v[0]*licht.v[0]+v[1]*licht.v[1]+v[2]*licht.v[2]<.993||Math.abs(k-licht.k)>.12;if(neu){licht.v=v;licht.k=k;AK.w.postMessage({art:'licht',v,k})}return neu};setzLicht(A.licht());
// Welcher Datenstand steckt in welchem Kartenstueck? Kommt ein Luftbild erst danach an, wird das Stueck neu gezeichnet
const stempel=new Map(),neues=[];let gen=0,ganzG=0;
const veraltet=(z,x,y,u)=>{const s=stempel.get(z+'/'+x+'/'+y+(u?'u':''));if(!s)return false;if(s.g<ganzG||s.l&&Date.now()-s.t>8000)return true;for(const n of neues){if(n.g<=s.g||z<n.ab)continue;const f=2**(z-n.z);if(x<(n.x+n.w)*f&&x+1>n.x*f&&y<(n.y+n.h)*f&&y+1>n.y*f)return true}return false};
const teil=u=>u.split('://')[1].split('?')[0].split('/').map(Number);
maplibregl.addProtocol('winter',async(p,ab)=>{const[z,x,y]=teil(p.url);const a=await AK.frag({art:'kachel',z,x,y},ab?.signal);stempel.set(z+'/'+x+'/'+y+(p.url.endsWith('?u')?'u':''),{g:a.g,l:a.l,t:Date.now()});return{data:a.b}});
maplibregl.addProtocol('hoehe',async p=>{const b=await A.hoehenBild(...teil(p.url));return{data:await b.arrayBuffer()}});
// ---------- Karte ----------
const mp=(m,min=0)=>['interpolate',['exponential',2],['zoom'],10,min+m/(MPX/2/2**10),22,m/(MPX/2/2**22)],leer={type:'FeatureCollection',features:[]};
const box=[GB.getWest(),GB.getSouth(),GB.getEast(),GB.getNorth()],rund={'line-cap':'round','line-join':'round'};
const start=A.blick();
const map=new maplibregl.Map({container:'map3d',attributionControl:false,pixelRatio:Math.min(2,devicePixelRatio||1),maxPitch:74,minZoom:Math.max(9.5,start.zoom-.45),maxZoom:17.6,fadeDuration:0,maxTileCacheZoomLevels:3,center:start.center,zoom:start.zoom,pitch:start.pitch,bearing:start.bearing,dragRotate:true,
 canvasContextAttributes:{antialias:true},
 style:{version:8,sources:{
  hoehe:{type:'raster-dem',tiles:['hoehe://{z}/{x}/{y}'],encoding:'terrarium',tileSize:256,minzoom:6,maxzoom:DZ},
  winter:{type:'raster',tiles:['winter://{z}/{x}/{y}'],tileSize:Math.min(2,devicePixelRatio||1)>1.4?300:512,minzoom:5,maxzoom:17},
  uebersicht:{type:'raster',tiles:['winter://{z}/{x}/{y}?u'],tileSize:512,minzoom:5,maxzoom:Math.max(8,Math.floor(start.zoom)-1)},
  pisten:{type:'geojson',data:leer,tolerance:.4},pfeile:{type:'geojson',data:leer,tolerance:0},lifte:{type:'geojson',data:leer},spur:{type:'geojson',data:leer},hell:{type:'geojson',data:leer,tolerance:.1},haus:{type:'geojson',data:leer,tolerance:0},schilder:{type:'geojson',data:leer},sonne:{type:'image',url:'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',coordinates:[[box[0],box[3]],[box[2],box[3]],[box[2],box[1]],[box[0],box[1]]]}},
  layers:[{id:'schnee',type:'background',paint:{'background-color':'#e6eef5'}},
  {id:'uebersicht',type:'raster',source:'uebersicht',paint:{'raster-fade-duration':0}}, // bleibt immer geladen: darunter ist nie etwas leer
  {id:'winter',type:'raster',source:'winter',paint:{'raster-fade-duration':0}},
  {id:'stimmung',type:'background',paint:{'background-color':'#0c1c3e','background-opacity':0}},
  {id:'rand',type:'line',source:'pisten',filter:['!=',['get','fl'],1],layout:rund,paint:{'line-color':'#fff','line-width':mp(33,3.4),'line-opacity':.8}},
  {id:'flaeche',type:'fill',source:'pisten',filter:['==',['get','fl'],1],paint:{'fill-color':['get','f'],'fill-opacity':.55}},
  {id:'hell',type:'line',source:'hell',layout:rund,paint:{'line-color':'#ffd23f','line-width':mp(43,4.5)}},
  {id:'piste',type:'line',source:'pisten',filter:['all',['!=',['get','fl'],1],['!=',['get','r'],1]],layout:rund,paint:{'line-color':['get','f'],'line-width':mp(23,2.1),'line-opacity':.86}},
  {id:'route',type:'line',source:'pisten',filter:['==',['get','r'],1],layout:{'line-cap':'butt'},paint:{'line-color':['get','f'],'line-width':mp(12,1.6),'line-opacity':.9,'line-dasharray':[1.6,1.2]}},
  {id:'sonne',type:'raster',source:'sonne',layout:{visibility:'none'},paint:{'raster-fade-duration':0,'raster-resampling':'linear'}},
  {id:'pfeile',type:'line',source:'pfeile',minzoom:12.6,layout:rund,paint:{'line-color':'#fff','line-width':mp(2.6),'line-opacity':['interpolate',['linear'],['zoom'],12.6,0,13.2,.95]}},
  {id:'spur',type:'line',source:'spur',layout:rund,paint:{'line-color':'#ff2e7e','line-width':mp(5),'line-opacity':.85}},
  {id:'lift',type:'line',source:'lifte',layout:rund,paint:{'line-color':'#1d3850','line-width':mp(5,1.4),'line-opacity':.28}},
  {id:'wand',type:'fill-extrusion',source:'haus',minzoom:13,paint:{'fill-extrusion-color':'#8a5a3a','fill-extrusion-height':['*',UE,['get','h']],'fill-extrusion-vertical-gradient':true}},
  {id:'dach',type:'fill-extrusion',source:'haus',minzoom:13,paint:{'fill-extrusion-color':'#fbfdff','fill-extrusion-base':['*',UE,['get','h']],'fill-extrusion-height':['*',UE,['+',['get','h'],1.3]]}},
  {id:'hnamen',type:'symbol',source:'schilder',minzoom:14.2,filter:['==',['get','a'],'hname'],layout:{'icon-padding':0,'icon-image':['get','i'],'icon-anchor':'bottom','icon-offset':['interpolate',['exponential',2],['zoom'],14,['literal',[0,-2]],16,['literal',[0,-14]],17,['literal',[0,-28]],18,['literal',[0,-56]],19,['literal',[0,-110]]]}},
  {id:'huette',type:'symbol',source:'schilder',minzoom:12.4,filter:['==',['get','a'],'huette'],layout:{'icon-image':['get','i'],'icon-anchor':'bottom','icon-padding':0,'icon-offset':['interpolate',['exponential',2],['zoom'],14,['literal',[0,-4]],16,['literal',[0,-40]],17,['literal',[0,-54]],18,['literal',[0,-82]],19,['literal',[0,-136]]],'icon-size':['interpolate',['linear'],['zoom'],12.4,.6,14.5,1]}},
  {id:'namen',type:'symbol',source:'schilder',minzoom:14,filter:['==',['get','a'],'name'],layout:{'icon-image':['get','i'],'icon-anchor':'bottom','icon-offset':[0,-16]}},
  {id:'ampel',type:'symbol',source:'schilder',filter:['==',['get','a'],'ampel'],layout:{'icon-image':['get','i'],'icon-size':['interpolate',['linear'],['zoom'],start.zoom-.45,.5,start.zoom+2,.95]}},
  {id:'nummer2',type:'symbol',source:'schilder',filter:['==',['get','a'],'nr2'],layout:{'icon-image':['get','i'],'icon-anchor':'bottom','icon-size':['interpolate',['linear'],['zoom'],start.zoom-.45,A.viele()?.56:.74,start.zoom+2,1],'icon-padding':0}},
  {id:'nummer',type:'symbol',source:'schilder',filter:['==',['get','a'],'nr1'],layout:{'icon-image':['get','i'],'icon-anchor':'bottom','icon-allow-overlap':true,'icon-size':['interpolate',['linear'],['zoom'],start.zoom-.45,A.viele()?.56:.74,start.zoom+2,1]}}],
  sky:{'sky-color':'#3f8edb','horizon-color':'#cfe4f6','fog-color':'#d3e4f2','sky-horizon-blend':.7,'horizon-fog-blend':.6,'fog-ground-blend':.75},
  light:{anchor:'map',position:[1.4,305,40],intensity:.4}}});
await new Promise((ja,nein)=>{map.once('load',ja);setTimeout(()=>nein(new Error('zeit')),25000);map.getCanvas().addEventListener('webglcontextlost',()=>A.ausfall())});
map.setTerrain({source:'hoehe',exaggeration:UE});
// Gelaendetextur in der Ferne sauber verkleinern, sonst werden Pisten dort zu Treppchen und der Wald flimmert
try{const R=map.painter.renderToTexture,alt=R.getTexture.bind(R),P=R.pool,T=new Map();R.getTexture=k=>{const t=alt(k);try{const o=P.getObjectForId(k.rtt[R._stacks.length-1].id);if(T.get(o)!==o.stamp){T.set(o,o.stamp);const g=map.painter.context.gl;g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,t.texture);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)}}catch{}return t}}catch{}
map.touchPitch.enable();
// ---------- Schilder ----------
const zeichne=(id,w,h,f)=>{if(map.hasImage(id))return;const c=document.createElement('canvas');c.width=w*3;c.height=h*3;const g=c.getContext('2d');g.scale(3,3);f(g);map.addImage(id,g.getImageData(0,0,w*3,h*3),{pixelRatio:3})};
const mess=document.createElement('canvas').getContext('2d');
const nrBild=(nr,farbe)=>{const t=A.nrText(nr),id='n'+farbe+t,f=`700 ${t.length>2?10.5:12.5}px system-ui,sans-serif`;mess.font=f;const w=t.length>2?Math.max(30,Math.ceil(mess.measureText(t).width)+17):30; // lange Nummern bekommen ein breiteres Schild
 zeichne(id,w,40,g=>{const m=w/2,r=12.5;g.strokeStyle='#23333d';g.lineWidth=2.4;g.beginPath();g.moveTo(m,26);g.lineTo(m,40);g.stroke();g.beginPath();g.arc(15,14.5,r,Math.PI/2,Math.PI*1.5);g.arc(w-15,14.5,r,Math.PI*1.5,Math.PI/2);g.closePath();g.fillStyle=farbe;g.fill();g.lineWidth=2;g.strokeStyle='#fff';g.stroke();g.fillStyle='#fff';g.font=f;g.textAlign='center';g.textBaseline='middle';g.fillText(t,m,15)});return id};
const ampel=(farbe,an)=>{const id='a'+farbe;zeichne(id,26,26,g=>{g.beginPath();g.roundRect?g.roundRect(2,2,22,22,7):g.rect(2,2,22,22);g.fillStyle=farbe;g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();g.lineWidth=3;g.lineCap=g.lineJoin='round';g.beginPath();if(an){g.moveTo(8,13.5);g.lineTo(11.5,17);g.lineTo(18,9.5)}else{g.moveTo(9,9);g.lineTo(17,17);g.moveTo(17,9);g.lineTo(9,17)}g.stroke()});return id};
const huetteBild=()=>{zeichne('huette',32,38,g=>{g.strokeStyle='#23333d';g.lineWidth=2.4;g.beginPath();g.moveTo(16,26);g.lineTo(16,38);g.stroke();g.beginPath();g.roundRect?g.roundRect(3,2,26,26,8):g.rect(3,2,26,26);g.fillStyle='#e8890c';g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();g.lineWidth=1.9;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(12,7.5);g.lineTo(12,22.5);g.moveTo(9,7.5);g.lineTo(9,11.5);g.quadraticCurveTo(9,14,12,14);g.quadraticCurveTo(15,14,15,11.5);g.lineTo(15,7.5);g.moveTo(21,22.5);g.lineTo(21,7.5);g.quadraticCurveTo(17.6,10,18.2,15.5);g.lineTo(21,15.5);g.stroke()});return'huette'};
const nameBild=t=>{const id='t'+t;mess.font='600 12px system-ui,sans-serif';zeichne(id,Math.ceil(mess.measureText(t).width)+10,20,g=>{g.font='600 12px system-ui,sans-serif';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=4;g.strokeStyle='#ffffffe6';g.strokeText(t,5,10);g.fillStyle='#2b1a52';g.fillText(t,5,10)});return id};
const punkt=(p,e)=>({type:'Feature',properties:e,geometry:{type:'Point',coordinates:[p[1],p[0]]}}),weg=(k,e,fl)=>({type:'Feature',properties:e,geometry:fl?{type:'Polygon',coordinates:[k.map(p=>[p[1],p[0]])]}:{type:'LineString',coordinates:k.map(p=>[p[1],p[0]])}}),satz=(id,f)=>map.getSource(id).setData({type:'FeatureCollection',features:f});
function daten(){const W=A.wege();if(!W.length)return;sperren();const S=[],da=[],erste=new Map(),NR=new Map();for(const w of W)if(!w.lift&&w.nr){if(!NR.has(w.nr))NR.set(w.nr,[]);NR.get(w.nr).push(w)}
 for(const[n,L1]of[...NR].sort((a,b)=>a[1].reduce((s,w)=>s+w.m.length,0)-b[1].reduce((s,w)=>s+w.m.length,0))){let best=null;for(const w of L1){const K=w.m.length,st=Math.max(1,Math.floor(K/12));for(let i=0;i<K;i+=st){const p=w.m[i],d=Math.min(1500,...da.map(q=>Math.hypot(q[0]-p[0],q[1]-p[1])))-Math.abs(i/(K-1||1)-.5)*160;if(!best||d>best.d)best={d,w,i,p}}}da.push(best.p);erste.set(best.w,best.i)}
 const zwei=[];
 satz('pisten',W.filter(w=>!w.lift).map(w=>weg(w.kurve,{f:w.farbe,fl:w.fl?1:0,r:w.route?1:0,i:W.indexOf(w)},w.fl)));
 satz('lifte',W.filter(w=>w.lift&&w.ll.some(p=>GB.contains(p))).map(w=>weg(w.ll,{f:w.zf||w.farbe,i:W.indexOf(w)})));
 for(const w of W)if(w.lift){if(!w.ll.some(p=>GB.contains(p)))continue;const a=w.ll[0],b=w.ll.at(-1),m=k=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];if(w.auf!=null&&w.titel!=='Lift')S.push(punkt(m(.38),{a:'ampel',i:ampel(w.zf,w.auf)}));if(w.titel!=='Lift')S.push(punkt(m(.5),{a:'name',i:nameBild(w.titel)}))}
  else if(w.nr){const i=erste.get(w);if(i!=null){S.push(punkt(w.ll[i],{a:'nr1',i:nrBild(String(w.nr),w.farbe)}));zwei.push([w.nr,...w.m[i]])}}
 // weitere Schilder: in der Mitte jedes Abschnitts und auf langen Pisten etwa alle 700 m
 for(const w of W)if(!w.lift&&w.nr){const T=[];if(w.fl)T.push(w.m.length>>1);else{const D=[0];for(let i=1;i<w.m.length;i++)D.push(D[i-1]+Math.hypot(w.m[i][0]-w.m[i-1][0],w.m[i][1]-w.m[i-1][1]));const l=D.at(-1),n=Math.max(1,Math.round(l/700));for(let k=0;k<n;k++){const z=l*(k+.5)/n;let i=D.findIndex(d=>d>=z);if(i>0&&z-D[i-1]<D[i]-z)i--;T.push(Math.max(0,i))}}
  for(const i of T){const p=w.m[i];if(zwei.some(x=>x[0]===w.nr&&Math.hypot(x[1]-p[0],x[2]-p[1])<450))continue;zwei.push([w.nr,...p]);S.push(punkt(w.ll[i],{a:'nr2',i:nrBild(String(w.nr),w.farbe)}))}}
 A.huetten().forEach((h,i)=>{S.push(punkt([h.la,h.lo],{a:'huette',i:huetteBild(),h:i}));S.push(punkt([h.la,h.lo],{a:'hname',i:nameBild(h.n),h:i}))});
 satz('schilder',S);pfeile();seile();kleines.planen();if(hutZahl>=0&&A.huetten().length!==hutZahl){almhaeuser();neuPflanzen()}}
const pfeile=()=>satz('pfeile',A.wege().flatMap(w=>w.pfeile||[]).map(k=>weg(k,{})));
let hausL=[];
// Pisten, Lifttrassen und Haeuser, auf denen keine Baeume stehen duerfen, in Kacheleinheiten der Stufe 15
function sperren(){const F=[],z=(L1,b)=>{const p=new Float64Array(L1.length*2),k=[1e9,1e9,-1e9,-1e9];L1.forEach((q,i)=>{const m=maplibregl.MercatorCoordinate.fromLngLat([q[1],q[0]]),x=p[2*i]=m.x*32768,y=p[2*i+1]=m.y*32768;k[0]=Math.min(k[0],x);k[1]=Math.min(k[1],y);k[2]=Math.max(k[2],x);k[3]=Math.max(k[3],y)});F.push({p,b,k})};
 for(const w of A.wege())if(w.lift)z(w.ll,14);else{if(w.fl)z(w.kurve,0);z(w.kurve,w.route?22:42)}for(const h of hausL)z(h.p.map(p=>[p[0]/1e5,p[1]/1e5]),9);for(const w of A.wege())if(w.lift&&!/band/i.test(w.art||''))for(const p of[w.ll[0],w.ll.at(-1)])z([p,[p[0]+1e-5,p[1]]],26);for(const h of A.huetten())z([[h.la,h.lo],[h.la+1e-5,h.lo]],46);AB.w.postMessage({art:'sperr',l:F})}
function haeuser(l){hausL=l;sperren();kleines.neuN++;kleines.Z.clear();kleines.holen();almhaeuser()}
// ---------- Baeume: stehen dort, wo das Winterbild Wald zeigt ----------
const wald={id:'baeume',type:'custom',renderingMode:'3d',B:new Map(),max:90000,schatten(o){this.neuS=o||null;if(!o)this.so=null},laden(o){const gl=this.gl;this.neuS=null;const a=gl.getParameter(gl.UNPACK_ALIGNMENT),p=gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL),f=gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL);this.ST??=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.ST);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,o.w,o.h,0,gl.RED,gl.UNSIGNED_BYTE,o.N);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,a);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,p);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,f);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);const k=2**(o.z-16)*256;this.so=[k/o.w,k/o.h,o.x0/o.w,o.y0/o.h,k]},loesche(k,t){if(t.v){this.gl.deleteVertexArray(t.v);this.gl.deleteBuffer(t.b)}this.B.delete(k)},
 onAdd(m,gl){const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x},P=this.P=gl.createProgram();
  gl.attachShader(P,sh(gl.VERTEX_SHADER,`#version 300 es
in vec2 e,q0;in float z;in vec4 g;uniform mat4 M;uniform vec4 li;uniform float he;uniform vec3 re,ob;uniform vec3 wu;uniform float gr,sa;uniform vec4 so;uniform sampler2D S;out vec2 t;out float l;
void main(){vec4 o=vec4(q0*2.,z,g.x*20.);float s=floor(g.y*255.+.5)/64.;s=floor(s)*2.+floor(fract(s)*2.)+fract(s*2.)*.98;float h=o.w*gr*wu.z*clamp((wu.x-float(gl_InstanceID))*wu.y,0.,1.);if(h<.05){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 p=o.xyz+re*(e.x-.5)*h*.62+ob*(e.y*h-.6);gl_Position=M*vec4(p,1.);vec4 q=M*vec4(p+vec3(0.,0.,he*length(re)),1.);if(q.w>0.&&gl_Position.w>0.)gl_Position.z=min(gl_Position.z,q.z/q.w*gl_Position.w);float k=floor(s);t=vec2((k+.02+.96*e.x)*.125,1.-e.y);vec2 n=(g.zw-.5)*5.;float r=max(0.,dot(vec3(-n,1.),li.xyz))/sqrt(dot(n,n)+1.)/li.z;l=(.82+.3*(s-k))*(1.+li.w*(r<1.?.42*pow(r,.85)-.42:min(.22,(r-1.)*.38)));if(sa>0.){vec2 w=o.xy*so.xy+so.zw;if(w.x>0.&&w.y>0.&&w.x<1.&&w.y<1.)l*=mix(1.+.06*sa,1.-.4*sa,texture(S,w).r);}}`));
  gl.attachShader(P,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision mediump float;in vec2 t;in float l;uniform sampler2D B;uniform float ab;uniform vec3 fa;out vec4 c;void main(){vec4 f=texture(B,t);if(f.a<ab)discard;c=vec4(f.rgb/f.a*l*fa,1.);}`));
  gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P));
  this.a=Object.fromEntries(['e','q0','z','g'].map(n=>[n,gl.getAttribLocation(P,n)]));this.u=Object.fromEntries(['M','re','ob','B','gr','ab','sa','so','S','wu','li','fa','he'].map(n=>[n,gl.getUniformLocation(P,n)]));
  this.q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.q);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
  // acht verschiedene Fichten und Tannen: dunkles Nadelgruen, haengende Aeste, Schnee auf den Zweigen
  const BW=192,BH=320,c=document.createElement('canvas');c.width=BW*8;c.height=BH;const g=c.getContext('2d');let z=7;const r=()=>(z=(z*16807)%2147483647)/2147483647;
  for(let k=0;k<8;k++){const x=k*BW+BW/2,schmal=[1,.8,.92,.7,1.04,.86,.76,.96][k],schnee=[.5,.3,.7,.4,.25,.85,.55,.15][k],oben=8+r()*14,unten=BH-22,n=15+(k%3)*2,grund=[[50,84,58],[42,76,56],[56,88,62],[38,70,54]][k%4],F=(h,al=1)=>`rgba(${grund.map(v=>Math.min(255,v*h)|0).join()},${al})`;
   g.fillStyle='#3a2a1f';g.fillRect(x-5,unten-6,10,26);
   g.beginPath();g.moveTo(x,oben);g.lineTo(x+BW*.33*schmal,unten-8);g.lineTo(x-BW*.33*schmal,unten-8);g.closePath();g.fillStyle=F(.42);g.fill(); // dunkles Inneres
   for(let i=n-1;i>=0;i--){const t=(i+.6)/n,y=oben+(unten-oben)*t**.94,b=BW*.46*schmal*t**.86*(.86+.24*r())+3,d=(unten-oben)/n;
    for(let j=9;j>=0;j--){const s0=j%2?1:-1,a=(j/9)**.8*(.9+.2*r()),X=x+s0*a*b,Y=y+a*d*.95+r()*5-2,h=(s0<0?1.12:.72)*(.8+.4*r()),w=b*.2+5;
     g.beginPath();g.moveTo(x+s0*a*b*.12,y-d*.75);g.quadraticCurveTo(X-s0*w*.3,Y-d*.65,X+s0*w*.55,Y+3);for(let e=1;e<=4;e++)g.lineTo(X+s0*w*(.55-e*.38),Y+(e%2?-4:5)*(.6+.6*r()));g.closePath();g.fillStyle=F(h);g.fill();
     if(r()<schnee*.75){g.beginPath();g.ellipse(X-s0*w*.05,Y-d*.24,w*(.34+.25*r()),2.1+2.2*r(),s0*.42,0,7);g.fillStyle=s0<0?'rgba(240,247,253,.93)':'rgba(176,199,219,.88)';g.fill()}}}
   g.beginPath();g.moveTo(x,oben-7);g.lineTo(x+3.5,oben+14);g.lineTo(x-3.5,oben+14);g.fillStyle=F(1);g.fill()}
  this.T=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.T);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);const pm=gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,pm);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);this.gl=gl},
 render(gl,a){if(!this.B.size)return;if(this.neuS)this.laden(this.neuS);const kl=map.transform.getCameraLngLat(),kh=map.transform.getCameraAltitude(),km=maplibregl.MercatorCoordinate.fromLngLat(kl),kx=km.x*65536,ky=km.y*65536;const V=a.defaultProjectionData.mainMatrix,b=map.getBearing()*Math.PI/180,p=map.getPitch()*Math.PI/180,E=1/65536,m=1/(40075016.7*COS)/E; // Einheit: eine Kachel der Stufe 16
  gl.useProgram(this.P);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.T);gl.uniform1i(this.u.B,0);gl.uniform1i(this.u.S,1);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.so?this.ST:null);gl.uniform1f(this.u.sa,this.so?this.staerke??1:0);gl.uniform4f(this.u.li,...licht.v,licht.k);gl.uniform3f(this.u.fa,...licht.fa);gl.uniform1f(this.u.he,Math.max(16,Math.min(60,5*2**(15-map.getZoom()))));gl.activeTexture(gl.TEXTURE0);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.disable(gl.STENCIL_TEST);
  gl.uniform3f(this.u.re,Math.cos(b)*m,Math.sin(b)*m,0);gl.uniform3f(this.u.ob,Math.sin(b)*Math.cos(p)*m,-Math.cos(b)*Math.cos(p)*m,Math.max(.35,Math.sin(p))*m);
  const{e,q0,z:az,g:ag}=this.a,M=this.M4??=new Float32Array(16);let waechst=false;
  // Bildrate beobachten: laeuft das Zoomen nicht fluessig, stehen weniger und dafuer groessere Baeume
  const jetzt=performance.now(),dt=jetzt-(this.zt||0);this.zt=jetzt;if(map.isMoving()&&dt<250){this.dt=(this.dt||16)*.85+dt*.15;if(this.dt>23)this.max=Math.max(30000,this.max*.98);else if(this.dt<18.5)this.max=Math.min(130000,this.max*1.006)}
  const sicht=t=>{let l=0,r2=0,u=0,o2=0,h2=0;for(let i=0;i<8;i++){const X=(t.x+(i&1?2.1:-.1))*E,Y=(t.y+(i&2?2.1:-.1))*E,Z=(t.h+(i&4?500:-450))*m*E,c=V[3]*X+V[7]*Y+V[11]*Z+V[15],x=V[0]*X+V[4]*Y+V[8]*Z+V[12],y=V[1]*X+V[5]*Y+V[9]*Z+V[13];if(c<=0)h2++;if(x<-c)l++;if(x>c)r2++;if(y<-c)u++;if(y>c)o2++}return l<8&&r2<8&&u<8&&o2<8&&h2<8};
  const e6=1/m;let summe=0;for(const t of this.B.values()){t.da=t.n&&sicht(t);if(!t.da)continue;const w=Math.hypot((t.x+1-kx)*e6,(t.y+1-ky)*e6,kh-t.h);t.f=Math.max(.03,Math.min(1,(1500/Math.max(1,w-450))**1.35));summe+=t.n*t.f}const spar=Math.min(1,this.max/Math.max(1,summe*1.15));
  for(const t of this.B.values()){if(!t.da)continue;const f=t.f*spar,voll=t.n*f,zahl=Math.min(t.n,Math.ceil(voll*1.3));t.seit??=jetzt;const al=Math.min(1,(jetzt-t.seit)/900);if(al<1)waechst=true;/* die letzten Baeume der Liste sind klein und wachsen beim Naeherkommen, statt aufzuploppen */gl.uniform3f(this.u.wu,voll*1.3,1/Math.max(1,voll*.3),al*(2-al));gl.uniform1f(this.u.gr,Math.min(2.9,f**-.4));gl.uniform1f(this.u.ab,f<.6?.3:.42);if(this.so)gl.uniform4f(this.u.so,this.so[0],this.so[1],t.x*this.so[0]-this.so[2],t.y*this.so[1]-this.so[3]);
   for(let i=0;i<4;i++){M[i]=V[i]*E;M[4+i]=V[4+i]*E;M[8+i]=V[8+i]*E;M[12+i]=V[i]*t.x*E+V[4+i]*t.y*E+V[12+i]}gl.uniformMatrix4fv(this.u.M,false,M);
   if(!t.v){t.v=gl.createVertexArray();gl.bindVertexArray(t.v);gl.bindBuffer(gl.ARRAY_BUFFER,this.q);gl.enableVertexAttribArray(e);gl.vertexAttribPointer(e,2,gl.FLOAT,false,0,0);t.b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,t.b);gl.bufferData(gl.ARRAY_BUFFER,t.d,gl.STATIC_DRAW);t.d=null;for(const[l,k,ty,nm,ab]of[[q0,2,gl.UNSIGNED_SHORT,true,0],[az,1,gl.FLOAT,false,4],[ag,4,gl.UNSIGNED_BYTE,true,8]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,k,ty,nm,12,ab);gl.vertexAttribDivisor(l,1)}}
   else gl.bindVertexArray(t.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,zahl)}
  gl.bindVertexArray(null);if(waechst)map.triggerRepaint()}};
// ---------- Lifte als gespannte Seile mit Stuetzen ----------
const seil={id:'seile',type:'custom',renderingMode:'3d',n:0,
 onAdd(m,gl){this.gl=gl;const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x},P=this.P=gl.createProgram();
  gl.attachShader(P,sh(gl.VERTEX_SHADER,`#version 300 es
in vec2 e;in vec3 a,b;in vec4 f;uniform mat4 M;uniform vec2 g,hu;uniform float sw;out vec3 c;out vec2 ra;
void main(){vec3 v=vec3(0.);if(f.a>2.){vec2 r=b.xy-a.xy;v.xy=vec2(-r.y,r.x)/max(length(r),1e-6)*sw*(f.a>2.65?-1.:1.);}vec4 p=M*vec4(a+v,1.),q=M*vec4(b+v,1.);c=f.rgb;float br=f.a>2.?f.a*1.75:f.a;ra=vec2(e.y*2.-1.,f.a>2.?1.:0.);if(p.w<1e-6||q.w<1e-6){gl_Position=vec4(2.,2.,2.,1.);return;}vec2 d=(q.xy/q.w-p.xy/p.w)*g;float l=max(length(d),1e-4);vec2 n=vec2(-d.y,d.x)/l;vec4 r=e.x<.5?p:q;/* in der Ferne ist das Gelaende groeber: so tun, als haenge das Seil dort hoeher, damit es nicht im Berg verschwindet */vec4 u=M*vec4((e.x<.5?a:b)+v+vec3(0.,0.,hu.x*min(4.,r.w*hu.y)),1.);r.xy+=n*(e.y-.5)*br*2./g*r.w;r.z-=2e-5*r.w;if(u.w>0.)r.z=min(r.z,u.z/u.w*r.w);gl_Position=r;}`));
  gl.attachShader(P,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision mediump float;in vec3 c;in vec2 ra;uniform float na;out vec4 o;void main(){o=vec4(mix(mix(c,vec3(.86,.82,1.),na),vec3(.97,.98,1.)*(1.-.5*na),ra.y*smoothstep(.5,.68,abs(ra.x))),1.);}`));gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P));
  this.M=gl.getUniformLocation(P,'M');this.g=gl.getUniformLocation(P,'g');this.hu=gl.getUniformLocation(P,'hu');this.na=gl.getUniformLocation(P,'na');this.sw=gl.getUniformLocation(P,'sw');this.q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.q);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);this.b=gl.createBuffer();
  this.v=gl.createVertexArray();gl.bindVertexArray(this.v);const at=(n,k,o,buf,s)=>{const l=gl.getAttribLocation(P,n);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,k,gl.FLOAT,false,s,o);gl.vertexAttribDivisor(l,s?1:0)};at('e',2,0,this.q,0);at('a',3,0,this.b,40);at('b',3,12,this.b,40);at('f',4,24,this.b,40);gl.bindVertexArray(null);if(this.d)this.setz(this.d)},
 setz(d){this.d=d;this.n=d.length/10;if(!this.gl)return;this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.b);this.gl.bufferData(this.gl.ARRAY_BUFFER,d,this.gl.STATIC_DRAW)},
 render(gl,a){if(!this.n)return;const V=a.defaultProjectionData.mainMatrix,E=1/65536,M=new Float32Array(16),r=map.getPixelRatio();for(let i=0;i<4;i++){M[i]=V[i]*E;M[4+i]=V[4+i]*E;M[8+i]=V[8+i]*E;M[12+i]=V[i]*SX*E+V[4+i]*SY*E+V[12+i]}
  gl.useProgram(this.P);gl.uniformMatrix4fv(this.M,false,M);gl.uniform2f(this.g,gl.drawingBufferWidth/r,gl.drawingBufferHeight/r);gl.uniform1f(this.na,Math.max(0,1-licht.fa[0])*.75);gl.uniform1f(this.sw,seilweite()*65536/(40075016.7*COS));gl.uniform2f(this.hu,Math.max(4,Math.min(220,10*2**(15-map.getZoom())))/(40075016.7*COS)*65536,1/map.transform.cameraToCenterDistance);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.disable(gl.STENCIL_TEST);gl.bindVertexArray(this.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.n);gl.bindVertexArray(null)}};
const SX=X0*2**(16-GZ),SY=Y0*2**(16-GZ);let seilN=0;
async function seile(){const n=++seilN,me=65536/(40075016.7*COS),F=[],LN=[];try{for(const w of A.wege()){if(!w.lift||!w.ll.some(p=>GB.contains(p)))continue;const c=w.zf||w.farbe,f=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255),T=[],schlepp=/schlepp|teller|seillift|band|bügel/i.test(w.art||'');
   for(let i=0;i<w.ll.length;i++){const a=w.ll[i],b=w.ll[i+1];const k=b?Math.max(1,Math.round(Math.hypot(w.m[i+1][0]-w.m[i][0],w.m[i+1][1]-w.m[i][1])/130)):1;for(let j=0;j<k;j++)T.push(b?[a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k]:a)}
   const band=/band/i.test(w.art||''),kette=[],hoch=i=>band?1:schlepp?(i?5:3.4):i?13:4.5;
   // Kuppen: wo das Seil dem Boden zu nahe kaeme, steht eine weitere Stuetze
   let Q=await Promise.all(T.map(async p=>({p,h:await A.hoeheAn(...p)})));Q.forEach((q,i)=>q.z=q.h+hoch(i&&i<Q.length-1));if(!band)for(let runde=0;runde<4;runde++){const N=[Q[0]];let neu=false;for(let i=1;i<Q.length;i++){const a=Q[i-1],b=Q[i],K=await Promise.all([.2,.35,.5,.65,.8].map(async t=>{const p=[a.p[0]+(b.p[0]-a.p[0])*t,a.p[1]+(b.p[1]-a.p[1])*t],h=await A.hoeheAn(...p);return{p,h,z:h+hoch(1),frei:a.z+(b.z-a.z)*t-h}})),k=K.reduce((m,x)=>x.frei<m.frei?x:m);if(k.frei<(schlepp?2.5:4.2)&&Math.hypot((b.p[0]-a.p[0])*111200,(b.p[1]-a.p[1])*75800)>30){N.push(k);neu=true}N.push(b)}Q=N;if(!neu)break}
   T.length=0;T.push(...Q.map(q=>q.p));let vor=null;for(let i=0;i<T.length;i++){const p=T[i],m=maplibregl.MercatorCoordinate.fromLngLat([p[1],p[0]]),x=m.x*65536-SX,y=m.y*65536-SY,h=Q[i].h,mitte=i&&i<T.length-1,o=hoch(mitte),u=h*UE*me,z=(h+o)*UE*me;kette.push([x,y,z]);if(mitte){F.push(x,y,u,x,y,z,.33,.37,.42,1.5);if(!band){const q=kette[i-1],l=Math.hypot(x-q[0],y-q[1])||1,a=-(y-q[1])/l*2.9*me,b=(x-q[0])/l*2.9*me;F.push(x-a,y-b,z,x+a,y+b,z,.33,.37,.42,1.4)}}if(vor){F.push(...vor,x,y,z,...f,2.6);if(!band)F.push(...vor,x,y,z,...f,2.7)}vor=[x,y,z]}
   if(!band&&kette.length>1){if(kette[0][2]>kette.at(-1)[2])kette.reverse();const D=[0];for(let i=1;i<kette.length;i++)D.push(D[i-1]+Math.hypot(kette[i][0]-kette[i-1][0],kette[i][1]-kette[i-1][1])/me);const art=schlepp?'buegel':/sessel/i.test(w.art||'')?'sessel':/^seilbahn/i.test(w.art||'')?'pendel':'kabine';if(D.at(-1)>60)LN.push({P:kette,D,art,auf:w.auf===true,z:Math.abs(Math.sin(kette[0][0]*12.9898+kette[0][1]*78.233)*43758.5453)%1,v:{buegel:3,sessel:4.5,kabine:6,pendel:9}[art],ab:{buegel:34,sessel:46,kabine:95}[art]})}}
  if(n===seilN){fahrt.L=LN;seil.setz(new Float32Array(F));map.triggerRepaint()}}catch{setTimeout(()=>{if(n===seilN)seile()},20000)}}
// ---------- Gondeln, Sessel und Buegel am Seil: bei offenen Liften fahren sie, sonst haengen sie still ----------
const gondelgross=()=>Math.max(1.6,Math.min(2.7,1.6*2**((17.2-map.getZoom())*.5))),seilweite=()=>2.7*gondelgross()/1.6*Math.max(0,Math.min(1,(map.getZoom()-14.4)/.8)),fahrt={L:[],tipp:performance.now(),ruhe:matchMedia('(prefers-reduced-motion:reduce)').matches};
for(const e of['pointerdown','touchmove','wheel'])addEventListener(e,()=>{const alt=performance.now()-fahrt.tipp>6e4;fahrt.tipp=performance.now();if(alt)map.triggerRepaint()},{passive:true});
const gondeln={id:'gondeln',type:'custom',renderingMode:'3d',zahl:0,faehrt:0,onAdd(){},
 auf(gl){const P=huetten.P;this.P=P;this.G={};for(const n of['kabine','pendel','sessel_leer','sessel_voll','buegel','buegel_voll']){const v=gl.createVertexArray(),b=gl.createBuffer(),at=(n,z,s,o,d)=>{const l=gl.getAttribLocation(P,n);if(l<0)return;gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,z,gl.FLOAT,false,s,o);gl.vertexAttribDivisor(l,d)};gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,huetten.q);for(const[n,z,o]of[['a',2,0],['b',3,8],['c',2,20],['n',3,28],['u',2,40],['m',1,48]])at(n,z,52,o,0);gl.bindBuffer(gl.ARRAY_BUFFER,b);for(const[n,z,o]of[['o',3,0],['k',4,12],['s',3,28]])at(n,z,40,o,1);this.G[n]={v,b,d:[]}}gl.bindVertexArray(null)},
 render(gl,a){this.zahl=this.faehrt=0;const zo=map.getZoom();if(zo<14.2||!fahrt.L.length||!huetten.P)return;if(this.P!==huetten.P)this.auf(gl);
  const V=a.defaultProjectionData.mainMatrix,E=1/65536,M=this.M??=new Float32Array(16),me=65536/(40075016.7*COS),mpp=78271.5*COS/2**zo;for(let i=0;i<4;i++){M[i]=V[i]*E;M[4+i]=V[4+i]*E;M[8+i]=V[8+i]*E;M[12+i]=V[i]*SX*E+V[4+i]*SY*E+V[12+i]}
  const jetzt=performance.now()/1000,gross=gondelgross(),sw=seilweite()*me;for(const k in this.G)this.G[k].d.length=0;
  for(const l of fahrt.L){const D=l.D,P=l.P,n=D.length,ges=D[n-1],zeit=l.auf?jetzt*l.v:0;let laeuft=false;
   const setz=(s,seite,hin,typ,z)=>{if(s<9||s>ges-9)return;let i=1,j=n-1;while(i<j){const m=i+j>>1;if(D[m]<s)i=m+1;else j=m}const p=P[i-1],q=P[i],t=(s-D[i-1])/(D[i]-D[i-1]||1),rx=(q[0]-p[0])*hin,ry=(q[1]-p[1])*hin,r=Math.hypot(rx,ry)||1,x=p[0]+(q[0]-p[0])*t-ry/r*sw*seite,y=p[1]+(q[1]-p[1])*t+rx/r*sw*seite,h=p[2]+(q[2]-p[2])*t,
     w=M[3]*x+M[7]*y+M[11]*h+M[15];if(w<=0||w*mpp>2600)return;if(Math.abs(M[0]*x+M[4]*y+M[8]*h+M[12])>w*1.1||Math.abs(M[1]*x+M[5]*y+M[9]*h+M[13])>w*1.15)return;
     this.G[typ].d.push(x,y,h,gross,gross,3,Math.atan2(rx,ry),l.z+z,3,0);this.zahl++;laeuft=true};
   if(l.art==='pendel'){const T=2*ges/l.v+80,u=((zeit/l.v)%T)/T,f=u<.04?0:u<.5?(u-.04)/.46:u<.54?1:1-(u-.54)/.46,s=12+(ges-24)*(l.auf?f*f*(3-2*f):0);setz(s,1,1,'pendel',0);setz(ges-s,1,-1,'pendel',0)}
   else{const N=Math.max(2,Math.round(2*ges/l.ab)),sch=2*ges/N;for(let i=0;i<N;i++){const s=(zeit+i*sch)%(2*ges),hoch=s<ges,z=(i*.618)%1;if(l.art==='buegel'){if(hoch)setz(s,1,1,l.auf&&z<.5?'buegel_voll':'buegel',0)}else setz(hoch?s:2*ges-s,1,hoch?1:-1,l.art==='kabine'?'kabine':hoch&&l.auf&&z<.62?'sessel_voll':'sessel_leer',0)}}
   if(laeuft&&l.auf)this.faehrt++}
  if(!this.zahl)return;const u=huetten.u;gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.disable(gl.STENCIL_TEST);
  gl.useProgram(this.P);gl.uniformMatrix4fv(u.M,false,M);gl.uniform1f(u.me,me);gl.uniform1f(u.he,Math.max(17,Math.min(70,6*2**(15-zo))));gl.uniform1f(u.gs,gross);gl.uniform4f(u.li,...licht.v,licht.k);gl.uniform3f(u.fa,...licht.fa);gl.uniform1f(u.na,Math.max(0,.93-licht.fa[0])*1.6);
  for(const k in this.G){const g=this.G[k],c=g.d.length/10;if(!c)continue;gl.bindBuffer(gl.ARRAY_BUFFER,g.b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g.d),gl.STREAM_DRAW);gl.bindVertexArray(g.v);gl.drawArraysInstanced(gl.TRIANGLES,teileH[k][0],teileH[k][1],c)}gl.bindVertexArray(null);
  // rund 30 Bilder je Sekunde, nur solange fahrende Lifte im Bild sind; nach einer Minute ohne Beruehrung Pause, das spart Akku
  if(this.faehrt&&!fahrt.ruhe&&!map.isMoving()&&!this.w&&!aus&&!document.hidden&&performance.now()-fahrt.tipp<6e4)this.w=setTimeout(()=>{this.w=0;map.triggerRepaint()},33)}};
// ---------- Haeuser im oesterreichischen Stil, Terrassen und Liftstationen ----------
// Musterkoerper aus wenigen Flaechen; Bretter, Fenster, Laeden und Glas malt der Fragmentshader, jedes Haus bekommt eigene Masse und Farben
const teileH={},muster=(()=>{const V=[],W4=[[-1,0],[1,0],[1,1],[-1,1]];
 const f=(P,n,u,m)=>{const L1=P.length;for(let i=1;i<L1-1;i++)for(const j of[0,i,i+1])V.push(...P[j],...(Array.isArray(n[0])?n[j]:n),...(u[j]||u[u.length-1]),m)}; // Ecke: ax,ay (halbe Breite/Laenge), bx,by,bz (Meter), cH,cR (Wand-/Firsthoehe)
 const kiste=(ax,ay,x0,x1,y0,y1,z0,z1,cH,cR,m,oben,u=W4)=>{const p=(x,y,z)=>[ax,ay,x,y,z,cH,cR];f([p(x0,y1,z0),p(x1,y1,z0),p(x1,y1,z1),p(x0,y1,z1)],[0,1,0],u,m);f([p(x1,y0,z0),p(x0,y0,z0),p(x0,y0,z1),p(x1,y0,z1)],[0,-1,0],u,m);f([p(x1,y1,z0),p(x1,y0,z0),p(x1,y0,z1),p(x1,y1,z1)],[1,0,0],u,m);f([p(x0,y0,z0),p(x0,y1,z0),p(x0,y1,z1),p(x0,y0,z1)],[-1,0,0],u,m);if(oben!=null)f([p(x0,y0,z1),p(x1,y0,z1),p(x1,y1,z1),p(x0,y1,z1)],[0,0,1],u,oben)};
 const m0=(x0,x1,y0,y1,z0,z1,m,oben,u)=>kiste(0,0,x0,x1,y0,y1,z0,z1,0,0,m,oben,u),q=(x,y,z)=>[0,0,x,y,z,0,0];
 // Tonnendach laengs der Seilrichtung: Halbellipse, oben mit Schnee
 const tonne=(b,h,z,y0,y1,vorn,hinten,m)=>{const N=12,A=[];for(let i=0;i<=N;i++){const w=Math.PI*i/N;A.push([Math.cos(w)*b,z+Math.sin(w)*h,Math.cos(w)/b,Math.sin(w)/h])}for(let i=0;i<N;i++){const a=A[i],c=A[i+1],n=e=>{const l=Math.hypot(e[2],e[3]);return[e[2]/l,0,e[3]/l]};f([q(a[0],y0,a[1]),q(a[0],y1,a[1]),q(c[0],y1,c[1]),q(c[0],y0,c[1])],[n(a),n(a),n(c),n(c)],W4,m)}
  f(A.map(a=>q(a[0],y1,a[1])),[0,1,0],[[0,0]],vorn);f([...A].reverse().map(a=>q(a[0],y0,a[1])),[0,-1,0],[[0,0]],hinten)};
 const rad=(x,y,z,r,h,m)=>{const N=14,P=[];for(let i=0;i<N;i++){const w=2*Math.PI*i/N;P.push([x+Math.cos(w)*r,y+Math.sin(w)*r])}for(let i=0;i<N;i++){const a=P[i],c=P[(i+1)%N];f([q(...a,z),q(...c,z),q(...c,z+h),q(...a,z+h)],[(a[0]+c[0]-2*x)/2/r,(a[1]+c[1]-2*y)/2/r,0],W4,14)}for(const s of[0,1])f(P.map(p=>q(...p,z+s*h)),[0,0,s?1:-1],[[0,0]],m)};
 const teil=(n,fn)=>{const a=V.length/13;fn();teileH[n]=[a,V.length/13-a]};
 teil('haus',()=>{const wand=(a,b,n,m,h0,h1,z0,o)=>f([[...a,n[0]*o,n[1]*o,z0,h0,0],[...b,n[0]*o,n[1]*o,z0,h0,0],[...b,n[0]*o,n[1]*o,0,h1,0],[...a,n[0]*o,n[1]*o,0,h1,0]],n,W4,m);
  for(const[a,b,n,e]of[[[-1,1],[1,1],[0,1,0],0],[[1,-1],[-1,-1],[0,-1,0],0],[[1,1],[1,-1],[1,0,0],.25],[[-1,-1],[-1,1],[-1,0,0],.25]]){wand(a,b,n,0+e,0,.46,-6,0);wand(a,b,n,1+e,.46,1,0,.18)}
  for(const s of[1,-1])f([[-s,s,0,s*.18,0,1,0],[s,s,0,s*.18,0,1,0],[0,s,0,s*.18,0,1,1]],[0,s,0],[[-1,1],[1,1],[0,2]],1); // Giebel
  const R=.46,L=Math.hypot(1,R); // Dach: zwei Platten mit Ueberstand, oben Schnee
  let fern=0;for(const lauf of[0,1]){if(lauf)fern=V.length/13;for(const s of[1,-1]){const e=(y,d)=>[s,y,s*1.15,y*1.3,-.53+d,1,0],g=(y,d)=>[0,y,0,y*1.3,d,1,1],n=[s*R/L,0,1/L];if(!lauf){f([e(-1,.62),e(1,.62),g(1,.62),g(-1,.62)],n,W4,2);continue}f([e(-1,0),e(1,0),g(1,0),g(-1,0)],[-n[0],0,-n[2]],W4,3);f([e(-1,0),e(1,0),e(1,.62),e(-1,.62)],[s,0,0],W4,4);for(const y of[1,-1])f([e(y,0),g(y,0),g(y,.62),e(y,.62)],[0,y,0],W4,4)}}teileH.fern=fern;
  const b=(x,y,z)=>[x,1,x*.05,y,z,.46,0];f([b(-1,1.35,-.18),b(1,1.35,-.18),b(1,1.35,1),b(-1,1.35,1)],[0,1,0],W4,5);f([b(-1,.1,0),b(1,.1,0),b(1,1.35,0),b(-1,1.35,0)],[0,0,1],W4,3);f([b(-1,.1,-.18),b(1,.1,-.18),b(1,1.35,-.18),b(-1,1.35,-.18)],[0,0,-1],W4,3);for(const s of[1,-1])f([b(s,.1,-.18),b(s,1.35,-.18),b(s,1.35,1),b(s,.1,1)],[s,0,0],W4,5);
  kiste(.42,-.35,-.45,.45,-.45,.45,-1.6,1.3,1,.6,6,2)}); // Balkon zur Talseite, Schornstein mit Schneehaube
 teil('terrasse',()=>{const t=(x0,x1,y0,y1,z0,z1,m,o,u)=>kiste(0,1,x0,x1,y0,y1,z0,z1,0,0,m,o,u),v=(x,y,z)=>[0,1,x,y,z,0,0];
  t(-6.4,6.4,1.3,10.4,-.05,.35,17,17);t(-6.1,6.1,1.3,10,-7,-.05,20,null);for(const s of[-1,1])t(s*6.3-.05,s*6.3+.05,1.4,10.3,1.05,1.15,17,17);for(const[x,y]of[[-4.3,3.6],[0,3.6],[4.3,3.6],[-4.3,7],[0,7]]){t(x-1.05,x+1.05,y-.42,y+.42,1.02,1.12,17,17);t(x-.9,x+.9,y-.06,y+.06,.35,1.02,17);for(const s of[-1,1])t(x-1.05,x+1.05,y+s*.82-.17,y+s*.82+.17,.72,.8,17,17)}
  for(const[x,y]of[[-2.15,5.3],[2.15,5.3]]){t(x-.05,x+.05,y-.05,y+.05,.35,3.1,13);const S=8,P=i=>[x+1.75*Math.cos(i*Math.PI/4),y+1.75*Math.sin(i*Math.PI/4)];for(let i=0;i<S;i++){const a=P(i),c=P(i+1),n=[Math.cos((i+.5)*Math.PI/4)*.35,Math.sin((i+.5)*Math.PI/4)*.35,.93];f([v(...a,2.75),v(...c,2.75),v(x,y,3.3)],n,[[0,i%2]],16)}}
  for(const[X,Y]of[[3.1,6.9],[3.1,9.3],[-5.6,9.5]]){t(X,X+2.7,Y-.05,Y+.05,1.25,1.35,17,17);t(X,X+.09,Y-.3,Y+.3,.35,1.35,17,17);t(X+2.61,X+2.7,Y-.3,Y+.3,.35,1.35,17,17);for(let i=0;i<9;i++){const x=X+.26+i*.27;t(x,x+.11,Y+.07,Y+.13,.38,2+.12*(i%3),15,15,[[0,i+X]])}}
  t(6.5,6.62,1.4,1.52,-6,9.5,7,7);f([v(6.62,1.46,6.6),v(9.7,1.46,6.6),v(9.7,1.46,9.3),v(6.62,1.46,9.3)],[0,1,0],W4,8)});
 // Stationen: +y ist die Seite, an der das Seil hinausgeht
 teil('gondel',()=>{m0(-6.2,6.2,-10,9,-7,.4,11);for(const s of[1,-1]){f([q(s*6.2,s*9,.4),q(s*6.2,-s*9-(s>0?1:-1)*(s>0?1:0),.4),q(s*6.2,-s*9-(s>0?1:0),4.2),q(s*6.2,s*9,4.2)],[s,0,0],W4,9)}
  f([q(6.2,-10,.4),q(-6.2,-10,.4),q(-6.2,-10,4.2),q(6.2,-10,4.2)],[0,-1,0],W4,9);f([q(-6.2,8.6,.4),q(6.2,8.6,.4),q(6.2,8.6,4.2),q(-6.2,8.6,4.2)],[0,1,0],W4,12);for(const s of[1,-1]){m0(s*5.3-.9,s*5.3+.9,8.4,9,.4,4.2,9)}
  for(const s of[1,-1])f([q(s*6.26,9,3.7),q(s*6.26,-10,3.7),q(s*6.26,-10,4.5),q(s*6.26,9,4.5)],[s,0,0],W4,14);f([q(6.2,-10.06,3.7),q(-6.2,-10.06,3.7),q(-6.2,-10.06,4.5),q(6.2,-10.06,4.5)],[0,-1,0],W4,14);
  tonne(6.7,4.7,4.2,-10.8,10,12,9,10);tonne(6.75,4.76,4.2,9.3,10.4,12,12,14);m0(-4.6,4.6,9,14,-7,.35,11,11);
  for(const[x,y]of[[-2.1,12],[2.1,9.9],[2.1,-4]]){m0(x-.95,x+.95,y-.95,y+.95,1.5,3.9,19,2);m0(x-.07,x+.07,y-.07,y+.07,3.9,6,13)}});
 const kabine=()=>{m0(3.9,6.7,-2.2,1.3,-6,3,18);m0(3.5,7.1,-2.6,1.7,3,3.3,3,2)};
 teil('sessel',()=>{m0(-3.4,3.4,-5,7,-6,.3,11,2);m0(-.55,.55,-2,-.8,.3,4.7,11);m0(-.45,.45,2.6,3.5,.3,4.7,11);rad(0,-1.4,4.05,2.5,.3,13);tonne(2.3,1.7,4.7,-5.2,5.2,14,14,10);f([q(-2.3,-5.2,4.7),q(2.3,-5.2,4.7),q(2.3,5.2,4.7),q(-2.3,5.2,4.7)],[0,0,-1],W4,13);for(const s of[1,-1]){const x=s*2.45,y=s*2+3;m0(x-.05,x+.05,y-.05,y+.05,1.2,4.6,13);m0(x-1.15,x+1.15,y-.25,y+.25,.95,1.1,14,14);m0(x-1.15,x+1.15,y-.3,y-.2,1.1,1.75,14,14)}kabine()});
 teil('schlepp',()=>{m0(-.25,.25,-.9,-.4,-5,4.6,13);m0(-.18,.18,1.6,1.96,-5,4.6,13);m0(-.2,.2,-1,2.3,4.4,4.75,14,2);rad(0,-.2,4.05,1.35,.22,13);kabine()});
 // Fahrzeuge: Nullpunkt am Seil, +y ist die Fahrtrichtung
 const leute=(X,y,z)=>{for(const[x,c]of X){m0(x-.24,x+.24,y-.16,y+.2,z,z+.62,15,15,[[0,c]]);m0(x-.14,x+.14,y-.1,y+.16,z+.62,z+.92,15,15,[[0,c+2.3]]);m0(x-.2,x+.2,y+.1,y+.62,z-.14,z+.06,13,13);m0(x-.18,x+.18,y+.5,y+.66,z-.62,z-.1,13);m0(x-.17,x-.06,y+.1,y+1.5,z-.7,z-.64,15,15,[[0,c+1]]);m0(x+.06,x+.17,y+.1,y+1.5,z-.7,z-.64,15,15,[[0,c+1]])}};
 teil('kabine',()=>{m0(-.1,.1,-.45,.45,-.18,.12,13,13);m0(-.06,.06,-.06,.06,-1.25,-.1,13);m0(-.95,.95,-1.05,1.05,-3.35,-1.25,21,2);m0(-1.2,-.98,-.7,.7,-3,-2.2,13,13)});
 teil('pendel',()=>{m0(-.16,.16,-1.6,1.6,-.25,.16,13,13);m0(-.12,.12,-.12,.12,-2,-.2,13);m0(-1.5,1.5,-2.5,2.5,-4.6,-2,21,2)});
 const sessel=()=>{m0(-.05,.05,-.3,.3,-.12,.1,13,13);m0(-.05,.05,-.05,.05,-1.9,-.1,13);m0(-1.35,1.35,-.28,-.18,-1.95,-1.85,13,13);for(const s of[-1,1])m0(s*1.35-.05,s*1.35+.05,-.28,.4,-2.95,-1.85,13);m0(-1.3,1.3,-.2,.4,-3,-2.88,14,14);m0(-1.3,1.3,-.3,-.18,-2.95,-2.25,14,14)};
 teil('sessel_leer',sessel);teil('sessel_voll',()=>{sessel();leute([[-.9,1],[-.3,3.4],[.35,5.1],[.95,7.7]],.02,-2.86)});
 const buegel=()=>{m0(-.12,.12,-.2,.2,-.35,.1,13,13);m0(-.03,.03,-.03,.03,-2.55,-.3,13)};teil('buegel',()=>{buegel();m0(-.7,.7,-.05,.05,-2.62,-2.52,17,17)});teil('buegel_voll',()=>{buegel();m0(-.7,.7,-.05,.05,-3.1,-3,17,17);m0(-.03,.03,-.03,.03,-3,-2.5,13);for(const[x,c]of[[-.4,2],[.4,4.6]]){m0(x-.22,x+.22,.05,.4,-3.15,-2.45,15,15,[[0,c]]);m0(x-.14,x+.14,.1,.36,-2.45,-2.15,15,15,[[0,c+2.3]]);m0(x-.16,x+.16,.1,.34,-3.85,-3.15,13);m0(x-.17,x-.06,-.6,1,-3.92,-3.85,15,15,[[0,c+1]]);m0(x+.06,x+.17,-.6,1,-3.92,-3.85,15,15,[[0,c+1]])}});return{d:new Float32Array(V)}})();
const KB=52,huetten={id:'huetten3d',type:'custom',renderingMode:'3d',C:[],
 onAdd(m,gl){this.gl=gl;const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x},prog=(a,b)=>{const P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,a));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,b));gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P));return P},U=(P,L1)=>Object.fromEntries(L1.map(n=>[n,gl.getUniformLocation(P,n)]));
  this.P=prog(`#version 300 es
in vec2 a;in vec3 b;in vec2 c;in vec3 n;in vec2 u;in float m;in vec3 o;in vec4 k;in vec3 s;uniform mat4 M;uniform float me,he,gs;uniform vec4 li;out vec2 t,lp;out vec3 w;flat out float mm,sd;out float l,hh,nz,g1;
void main(){vec3 p=vec3(a*k.xy+(s.y>2.5?b.xy*k.xy:b.xy),b.z+c.x*k.z+c.y*s.z);lp=p.xy;g1=abs(n.y)>.5?p.x:p.y;p.z*=gs;vec2 d=vec2(sin(k.w),cos(k.w));vec3 q=vec3(p.x*d.y+p.y*d.x,-p.x*d.x+p.y*d.y,p.z),N=vec3(n.x*d.y+n.y*d.x,-n.x*d.x+n.y*d.y,n.z);
q*=me;gl_Position=M*vec4(o+q,1.);vec4 z=M*vec4(o+q+vec3(0.,0.,he*me),1.);if(z.w>0.&&gl_Position.w>0.)gl_Position.z=min(gl_Position.z,z.z/z.w*gl_Position.w);
float br=abs(n.x)>.5?k.y:k.x;t=vec2(u.x*br,p.z);w=vec3(br,k.z,u.y);mm=m;sd=s.x;hh=s.y;nz=n.z;l=mix(.78,.58+.5*max(0.,dot(N,li.xyz)),.45+.55*li.w)+.06*N.z;}`,`#version 300 es
precision highp float;in vec2 t,lp;in vec3 w;flat in float mm,sd;in float l,hh,nz,g1;uniform vec3 fa;uniform float na;out vec4 o;
float h1(float x){return fract(sin(x*91.7+sd*37.1)*4375.5);}
vec3 bunt(float x){float f=fract(x*.6180);return f<.2?vec3(.85,.13,.14):f<.4?vec3(.12,.42,.80):f<.6?vec3(.98,.76,.12):f<.8?vec3(.10,.62,.42):vec3(.93,.93,.95);}
void main(){int m=int(mm+.01);float px=max(fwidth(t.x),fwidth(t.y)),fein=1.-smoothstep(.12,.5,px);vec3 holz=mix(vec3(.30,.17,.09),mix(vec3(.45,.27,.14),vec3(.36,.29,.23),step(.66,h1(3.))),h1(1.)),c=holz,schnee=vec3(.95,.97,1.),akz=h1(11.)<.5?vec3(.80,.10,.13):h1(11.)<.75?vec3(.08,.36,.62):vec3(.95,.70,.08);float an=0.;
if(m==0||m==1){float H=w.y,un=m==0?0.:H*.46;if(m==0){c=mix(vec3(.93,.91,.86),vec3(.90,.84,.72),step(.6,h1(2.)));float st=step(t.y,.7);if(hh>.5||h1(5.)>.75)st=step(t.y,H*.3);vec2 q=vec2(t.x/.7+floor(t.y/.38)*.5,t.y/.38);vec3 stein=vec3(.56,.54,.51)*(.82+.36*h1(floor(q.x)+floor(q.y)*13.));vec2 fq=fract(q);stein=mix(stein,vec3(.72,.70,.66),(1.-step(.08,fq.x)*step(.12,fq.y))*fein);c=mix(c,stein,st);}
 else{float r=t.y/.26;c*=1.-.35*fein*smoothstep(.75,1.,fract(r))+.14*(h1(floor(r))-.5);if(t.y>H)c*=.93;}
 float z=t.y-un,hz=H*(m==0?.46:.54),rh=min(1.35,hz*.52),n=max(1.,floor((w.x*2.-.8)/2.7)),b=(w.x*2.-.6)/n,x=t.x+w.x-.3,i=floor(x/b),fx=(fract(x/b)-.5)*b,mz=hz*.55;bool gb=t.y>H;if(gb){n=1.;i=9.;fx=t.x;mz=hz+.75;rh=.95;}
 bool ja=gb?w.x>3.2:(i>=0.&&i<n);bool tuer=m==0&&!gb&&i==floor(n*.5)&&mm<.2;float hb=tuer?.55:.52,zz=z-mz;if(tuer){zz=z-1.05;rh=2.1;}
 if(ja){float ax=abs(fx),az=abs(zz);vec3 laden=h1(7.)<.45?vec3(.13,.33,.20):h1(7.)<.8?vec3(.60,.12,.10):vec3(.33,.19,.10);
  if(az<rh*.5+.02&&ax>hb+.1&&ax<hb+.62&&!tuer&&!gb)c=laden*(1.-.22*fein*step(.6,fract(zz/.17)));
  if(ax<hb+.1&&az<rh*.5+.1)c=tuer?holz*.7:vec3(.95,.94,.90);
  if(ax<hb&&az<rh*.5){if(tuer)c=laden*.8+.06;else{c=mix(vec3(.20,.27,.34),vec3(.42,.55,.66),clamp(zz/rh+.5+fx*.3,0.,1.));an=step(.3,h1(i*3.+float(m)*17.+float(gb)*5.));if(ax<.045||abs(zz-rh*.12)<.045)c=mix(c,vec3(.95,.94,.9),fein);}}
  if(m==1&&!gb&&zz<-rh*.5-.02&&zz>-rh*.5-.36&&ax<hb+.05){float q=h1(floor(fx*7.)+floor(zz*8.)*31.+i*5.);c=q<.45?vec3(.80,.12,.14):q<.6?vec3(.95,.55,.62):vec3(.16,.36,.16);an=0.;}}
 c*=mix(1.,.72,smoothstep(w.y*.78,w.y,t.y)*step(t.y,w.y)*step(.2,fract(mm)));if(an<.5)c+=vec3(.30,.17,.05)*na*exp(-abs(zz)*1.1)*(gb?0.:1.);}
else if(m==2)c=schnee;
else if(m==3)c=holz*.62;
else if(m==4)c=w.z<.42?holz*.8:vec3(.93,.96,1.);
else if(m==5){float e=w.z;c=holz*1.12;c*=1.-.45*fein*step(.62,fract(t.x/.32))*step(e,.78)*step(.1,e);if(e>.62&&e<.96){float q=h1(floor(t.x*4.)+floor(e*9.)*17.);if(fract(t.x/2.4+.1)<.8)c=q<.42?vec3(.82,.10,.14):q<.58?vec3(.96,.60,.66):vec3(.15,.37,.16);}}
else if(m==6)c=vec3(.80,.77,.72);
else if(m==7)c=vec3(.88);
else if(m==8)c=abs(w.z-.5)<.167?vec3(.97):vec3(.83,.10,.14);
else if(m==9){vec2 q=vec2(fract(g1/1.55),fract(t.y/1.9));c=mix(vec3(.17,.27,.35),vec3(.48,.63,.74),clamp(t.y/8.+.12*sin(g1*.8),0.,1.));an=.7;if(q.x<.06||q.y<.05){c=vec3(.80,.83,.86);an=0.;}}
else if(m==10)c=nz>.62?schnee:mix(vec3(.72,.76,.80),vec3(.86,.89,.92),step(.04,fract(lp.y/1.6)));
else if(m==11){c=vec3(.60,.60,.59);if(nz<.5)c*=.9+.1*step(.03,fract(t.y/1.2));}
else if(m==12){c=vec3(.10,.12,.15);an=.35;}
else if(m==13)c=vec3(.30,.33,.36);
else if(m==14)c=akz;
else if(m==15)c=bunt(w.z+floor(sd*9.));
else if(m==16)c=w.z>.5?vec3(.95,.94,.90):(h1(13.)<.5?vec3(.78,.12,.12):vec3(.12,.36,.22));
else if(m==17){c=vec3(.60,.42,.25);c*=.86+.14*step(.08,fract(lp.x/.42));if(nz>.5&&t.y<.5)c=mix(c,schnee,.35*step(.62,fract(sin(dot(floor(lp*.7),vec2(12.9,78.2)))*437.5)));}
else if(m==20){c=holz*.55*(1.-.5*step(.82,fract(g1/.5)));}
else if(m==18){c=holz*(1.-.3*fein*step(.8,fract(t.y/.26)));if(t.y>1.15&&t.y<2.4){c=vec3(.30,.42,.52);an=1.;if(fract(g1/1.15)<.07){c=vec3(.92);an=0.;}}}
else if(m==21){c=akz;if(w.z>.4&&w.z<.88){c=mix(vec3(.16,.24,.31),vec3(.42,.56,.66),clamp((w.z-.4)*2.,0.,1.));an=.4;if(abs(t.x)<.05){c=akz;an=0.;}}else if(w.z>.88)c=vec3(.86);}
else{c=akz;if(t.y>2.35&&t.y<3.6){c=vec3(.18,.26,.33);an=.45;}}
c*=l;c*=fa;if(an>.01&&na>.02)c=mix(c,vec3(1.,.74,.32),min(1.,na*1.6)*an);o=vec4(c,1.);}`);
  this.u=U(this.P,['M','me','he','gs','li','fa','na']);
  // Lichtschein der Fenster im Schnee: liegt auf dem Hang um das Haus und wird nachts dazugezaehlt
  this.L=prog(`#version 300 es
in vec2 e;in vec3 o;in vec4 k;in vec3 s;in vec2 g;uniform mat4 M;uniform float me,he;out vec2 p;flat out vec2 h;flat out float sd;void main(){h=s.y>2.5?(s.y>3.5?vec2(4.,3.):vec2(6.2,9.5)*k.xy):k.xy;p=e*(h+13.);vec2 d=vec2(sin(k.w),cos(k.w)),q=vec2(p.x*d.y+p.y*d.x,-p.x*d.x+p.y*d.y);vec3 P=o+vec3(q,dot(q,g))*me;gl_Position=M*vec4(P,1.);vec4 z=M*vec4(P+vec3(0.,0.,he*me),1.);if(z.w>0.&&gl_Position.w>0.)gl_Position.z=min(gl_Position.z,z.z/z.w*gl_Position.w);sd=s.x;}`,`#version 300 es
precision highp float;in vec2 p;flat in vec2 h;flat in float sd;uniform float na;out vec4 o;void main(){vec2 a=abs(p)-h,q=max(a,0.);float d=length(q),x=a.x>a.y?p.y:p.x,st=.72+.28*cos(x*2.3+sd*6.);float i=exp(-d*.21)*mix(1.,st,exp(-d*.2))*smoothstep(13.,6.,d);o=vec4(vec3(1.,.62,.24)*i*.8*na,0.);}`);
  this.v2=U(this.L,['M','me','he','na']);this.q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.q);gl.bufferData(gl.ARRAY_BUFFER,muster.d,gl.STATIC_DRAW);this.e=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.e);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);if(this.neu)this.setz(this.neu)},
 // L: [x,y,z, halbe Breite, halbe Laenge, Wandhoehe, Winkel, Zufall, Art, Firsthoehe, Hang x, Hang y, 0]; Art 0 Haus, 1 Huette mit Terrasse, 3 Gondel, 4 Sessel, 5 Schlepplift
 setz(L){this.neu=L;const gl=this.gl;if(!gl)return;for(const c of this.C){gl.deleteVertexArray(c.v);gl.deleteVertexArray(c.w);gl.deleteBuffer(c.b)}this.C=[];const T=new Map();for(const e of L){const k=Math.floor(e[0]/3)+'/'+Math.floor(e[1]/3)+'/'+e[8];if(!T.has(k))T.set(k,[]);T.get(k).push(e)}
  for(const E of T.values()){const v=gl.createVertexArray(),w=gl.createVertexArray(),b=gl.createBuffer(),at=(P,n,z,s,o,d)=>{const l=gl.getAttribLocation(P,n);if(l<0)return;gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,z,gl.FLOAT,false,s,o);gl.vertexAttribDivisor(l,d)};
   gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,this.q);[['a',2,0],['b',3,8],['c',2,20],['n',3,28],['u',2,40],['m',1,48]].forEach(([n,z,o])=>at(this.P,n,z,52,o,0));gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(E.flat()),gl.STATIC_DRAW);const I=[['o',3,0],['k',4,12],['s',3,28],['g',2,40]];for(const[n,z,o]of I)at(this.P,n,z,KB,o,1);
   gl.bindVertexArray(w);gl.bindBuffer(gl.ARRAY_BUFFER,this.e);at(this.L,'e',2,8,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,b);for(const[n,z,o]of I)at(this.L,n,z,KB,o,1);
   this.C.push({v,w,b,n:E.length,h:E[0][8],x:E.reduce((s,e)=>s+e[0],0)/E.length,y:E.reduce((s,e)=>s+e[1],0)/E.length,z:E[0][2]})}gl.bindVertexArray(null)},
 render(gl,a){const zo=map.getZoom();if(!this.C.length||zo<12.6)return;const V=a.defaultProjectionData.mainMatrix,E=1/65536,M=this.M??=new Float32Array(16),me=65536/(40075016.7*COS),na=Math.max(0,.93-licht.fa[0])*1.6;for(let i=0;i<4;i++){M[i]=V[i]*E;M[4+i]=V[4+i]*E;M[8+i]=V[8+i]*E;M[12+i]=V[i]*SX*E+V[4+i]*SY*E+V[12+i]}
  const S=this.C.filter(c=>{const w=M[3]*c.x+M[7]*c.y+M[11]*c.z+M[15],x=M[0]*c.x+M[4]*c.y+M[8]*c.z+M[12],y=M[1]*c.x+M[5]*c.y+M[9]*c.z+M[13],r=5*Math.hypot(M[0],M[4])+Math.abs(w)*.1,r2=5*Math.hypot(M[1],M[5])+Math.abs(w)*.1,rw=5*Math.hypot(M[3],M[7]);return!(w<-rw||Math.abs(x)>w+rw+r||Math.abs(y)>w+rw+r2)});
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.disable(gl.STENCIL_TEST);
  if(na>.02&&zo>13.4){gl.useProgram(this.L);gl.uniformMatrix4fv(this.v2.M,false,M);gl.uniform1f(this.v2.me,me);gl.uniform1f(this.v2.he,Math.max(13,Math.min(50,4.5*2**(15-zo))));gl.uniform1f(this.v2.na,Math.min(1,na*1.5)*Math.min(1,(zo-13.4)*2));gl.depthMask(false);gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.blendFunc(gl.ONE,gl.ONE);for(const c of S)if(c.h<5){gl.bindVertexArray(c.w);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,c.n)}}
  gl.useProgram(this.P);gl.uniformMatrix4fv(this.u.M,false,M);gl.uniform1f(this.u.me,me);gl.uniform1f(this.u.he,Math.max(16,Math.min(60,5*2**(15-zo))));gl.uniform1f(this.u.gs,Math.min(1,(zo-12.6)/.5+.05));gl.uniform4f(this.u.li,...licht.v,licht.k);gl.uniform3f(this.u.fa,...licht.fa);gl.uniform1f(this.u.na,na);gl.depthMask(true);gl.disable(gl.BLEND);
  const mpp=78271.5*COS/2**zo;for(const c of S){const weit=(M[3]*c.x+M[7]*c.y+M[11]*c.z+M[15])*mpp;gl.bindVertexArray(c.v);if(c.h<2){gl.drawArraysInstanced(gl.TRIANGLES,teileH.haus[0],weit>1500?teileH.fern-teileH.haus[0]:teileH.haus[1],c.n);if(c.h&&weit<1100)gl.drawArraysInstanced(gl.TRIANGLES,teileH.terrasse[0],teileH.terrasse[1],c.n)}else{const t=teileH[['gondel','sessel','schlepp'][c.h-3]];gl.drawArraysInstanced(gl.TRIANGLES,t[0],t[1],c.n)}}gl.bindVertexArray(null)}};
// Kleinstes Rechteck um den Grundriss: Mitte, halbe Seiten, Winkel, Fuellgrad
function rechteck(P){let best=null,fl=0;for(let i=0,j=P.length-1;i<P.length;j=i++)fl+=P[j][0]*P[i][1]-P[i][0]*P[j][1];fl=Math.abs(fl)/2;for(let i=0,j=P.length-1;i<P.length;j=i++){const w=Math.atan2(P[i][1]-P[j][1],P[i][0]-P[j][0]),c=Math.cos(w),s=Math.sin(w);let a=1e9,b=-1e9,d=1e9,e=-1e9;for(const p of P){const u=p[0]*c+p[1]*s,v=-p[0]*s+p[1]*c;a=Math.min(a,u);b=Math.max(b,u);d=Math.min(d,v);e=Math.max(e,v)}const F=(b-a)*(e-d);if(!best||F<best.F){const u=(a+b)/2,v=(d+e)/2;best={F,x:u*c-v*s,y:u*s+v*c,p:(b-a)/2,q:(e-d)/2,w}}}best.voll=fl/(best.F||1);return best}
// Verwinkelte Gebaeude in bis zu vier Hausfluegel zerlegen: immer das groesste Rechteck, das in den Grundriss passt
function fluegel(P,r){const c=Math.cos(r.w),s=Math.sin(r.w),Q=P.map(p=>{const x=p[0]-r.x,y=p[1]-r.y;return[x*c+y*s,-x*s+y*c]}),sz=Math.max(1,Math.max(r.p,r.q)/22),W=Math.max(1,Math.round(2*r.p/sz)),H=Math.max(1,Math.round(2*r.q/sz)),dx=2*r.p/W,dy=2*r.q/H,G1=new Uint8Array(W*H);let ganz=0;
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=-r.p+(i+.5)*dx,y=-r.q+(j+.5)*dy;let d=false;for(let a=0,b=Q.length-1;a<Q.length;b=a++)if((Q[a][1]>y)!==(Q[b][1]>y)&&x<(Q[b][0]-Q[a][0])*(y-Q[a][1])/(Q[b][1]-Q[a][1])+Q[a][0])d=!d;if(d){G1[j*W+i]=1;ganz++}}
 const frei=G1.slice(),A1=[];let rest=ganz;while(A1.length<4&&rest>ganz*.12){let b=null;const h=new Int32Array(W);for(let j=0;j<H;j++){for(let i=0;i<W;i++)h[i]=G1[j*W+i]?h[i]+1:0;for(let i=0;i<W;i++){let m=1e9,neu=0;for(let e=i;e<W&&h[e];e++){m=Math.min(m,h[e]);const F=(e-i+1)*m;if(b&&F<=b.F)continue;neu=0;for(let y=j-m+1;y<=j;y++)for(let x=i;x<=e;x++)neu+=frei[y*W+x];if(!b||neu>b.neu||neu===b.neu&&F>b.F)b={F,neu,i,e,o:j-m+1,u:j}}}}
  if(!b||b.neu*dx*dy<14)break;for(let y=b.o;y<=b.u;y++)for(let x=b.i;x<=b.e;x++)if(frei[y*W+x]){frei[y*W+x]=0;rest--}const X=-r.p+(b.i+b.e+1)/2*dx,Y=-r.q+(b.o+b.u+1)/2*dy,p=(b.e-b.i+1)*dx/2,q=(b.u-b.o+1)*dy/2;if(Math.min(p,q)<1.3)continue;A1.push({x:r.x+X*c-Y*s,y:r.y+X*s+Y*c,p,q,w:r.w,voll:1})}return A1.length?A1:[r]}
const mPkt=(la,lo)=>{const m=maplibregl.MercatorCoordinate.fromLngLat([lo,la]),me=65536/(40075016.7*COS);return[(m.x*65536-SX)/me,(m.y*65536-SY)/me]};
function stationen(){const S=[];for(const w of A.wege()){if(!w.lift||/band/i.test(w.art||'')||w.ll.length<2)continue;const P=w.ll.map(p=>mPkt(...p)),art=/gondel|seilbahn|kombi/i.test(w.art||'')?3:/schlepp|teller|seillift|bügel/i.test(w.art||'')?5:4;let lg=0;for(let i=1;i<P.length;i++)lg+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);if(lg<90)continue;
  for(const ende of[0,1]){const i=ende?P.length-1:0,a=P[i];if(!GB.contains(w.ll[i]))continue;let j=i;while(P[j+(ende?-1:1)]&&Math.hypot(P[j][0]-a[0],P[j][1]-a[1])<25)j+=ende?-1:1;const d=[P[j][0]-a[0],P[j][1]-a[1]],l=Math.hypot(...d)||1;if(S.some(s=>Math.hypot(s.x-a[0],s.y-a[1])<(art===3?9:7)))continue;S.push({x:a[0],y:a[1],r:[d[0]/l,d[1]/l],art})}}return S}
let hausN=0,hutZahl=-1;async function almhaeuser(){const n=++hausN,me=65536/(40075016.7*COS),L=[],St=stationen(),Hu=A.huetten().map(h=>{const[x,y]=mPkt(h.la,h.lo);return{x,y,d:45,i:-1}});hutZahl=Hu.length;const K=[];
 // Das Gebaeude, in dem das Seil endet, wird zur Station und gibt ihr die Groesse; Gasthaeuser bleiben stehen, dann rueckt die Station davor
 const Ge=hausL.filter(g=>g.p.length>3).map(g=>{g.weg=false;const P=g.p.map(p=>mPkt(p[0]/1e5,p[1]/1e5));let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of P){a=Math.min(a,p[0]);b=Math.min(b,p[1]);c=Math.max(c,p[0]);d=Math.max(d,p[1])}return{g,P,k:[a,b,c,d],x:(a+c)/2,y:(b+d)/2}});
 const ab=(P,x,y)=>{let d=1e9,innen=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[j],[c,e]=P[i];if((b>y)!==(e>y)&&x<(c-a)*(y-b)/(e-b)+a)innen=!innen;const u=c-a,v=e-b,t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)));d=Math.min(d,Math.hypot(a+t*u-x,b+t*v-y))}return innen?0:d};
 for(const s of St){const w=s.art===3?14:9,N=Ge.filter(e=>e.k[0]<s.x+w&&e.k[2]>s.x-w&&e.k[1]<s.y+w&&e.k[3]>s.y-w).map(e=>({...e,d:ab(e.P,s.x,s.y)})).filter(e=>e.d<w).sort((a,b)=>a.d-b.d);s.sx=s.sy=1;let e0=null;
  for(const e of N){if(Hu.some(h=>ab(e.P,h.x,h.y)<6)){if(!e.d){let t=0;while(t<60&&!ab(e.P,s.x+s.r[0]*t,s.y+s.r[1]*t))t+=1;s.vor=t+(s.art===3?9:4)}continue}if(!e0&&!e.g.weg)e0=e}
  if(e0&&!s.vor){const L1=e0.P.map(p=>[(p[0]-s.x)*s.r[0]+(p[1]-s.y)*s.r[1],-(p[0]-s.x)*s.r[1]+(p[1]-s.y)*s.r[0]]),l0=Math.min(...L1.map(p=>p[0])),l1=Math.max(...L1.map(p=>p[0])),q0=Math.min(...L1.map(p=>p[1])),q1=Math.max(...L1.map(p=>p[1]));
   if(s.art===3||(l1-l0)*(q1-q0)>420){s.sx=Math.max(1,Math.min(2.1,(q1-q0)/13));s.sy=Math.max(1,Math.min(2.4,(l1-l0)/21));s.halle=s.art!==3}if(e0.d<4||s.art===3){const m=(l0+l1)/2,q=(q0+q1)/2;s.x+=s.r[0]*m-s.r[1]*q*.8;s.y+=s.r[1]*m+s.r[0]*q*.8}}
  if(s.vor){s.x+=s.r[0]*s.vor;s.y+=s.r[1]*s.vor}
  // was in der Flaeche der Station steht, faellt weg
  const hb=(s.art===3||s.halle?7:4.5)*s.sx,hl=(s.art===3||s.halle?11:6)*s.sy;for(const e of Ge){if(Math.abs(e.x-s.x)>80||Math.abs(e.y-s.y)>80||Hu.some(h=>ab(e.P,h.x,h.y)<6))continue;const u=(e.x-s.x)*s.r[0]+(e.y-s.y)*s.r[1],v=-(e.x-s.x)*s.r[1]+(e.y-s.y)*s.r[0];if(e.g===e0?.g||Math.abs(u)<hl+2&&Math.abs(v)<hb+2)e.g.weg=true}}
 for(const g of hausL){if(g.p.length<4)continue;const P=g.p.map(p=>mPkt(p[0]/1e5,p[1]/1e5)),r=rechteck(P),kl=Math.min(r.p,r.q),gr=Math.max(r.p,r.q),fl=r.F*r.voll;if(kl<1.4||fl<9)continue;
  if(g.weg)continue;
  const T=(r.voll<.8&&fl>70)||fl>650?fluegel(P,r):[r];T.sort((a,b)=>b.p*b.q-a.p*a.q);T.forEach((t,i)=>{K.push({...t,h:g.h,neben:i,gross:fl})});const i=K.length-T.length;for(const h of Hu){const d=Math.max(0,Math.hypot(h.x-r.x,h.y-r.y)-kl);if(d<h.d){h.d=d;h.i=i}}}
 for(const h of Hu)if(h.i<0)K.push({x:h.x,y:h.y,p:5,q:6.5,w:.4,h:0,f:1,neben:0,gross:130});else K[h.i].f=1;for(const s of St)K.push({...s,station:1});satz('haus',[]);
 const grad=(x,y)=>{const m=new maplibregl.MercatorCoordinate((x*me+SX)/65536,(y*me+SY)/65536).toLngLat();return A.hoeheAn(m.lat,m.lng)};K.sort((a,b)=>Math.floor(a.x/600)-Math.floor(b.x/600)||a.y-b.y);
 try{for(let i=0;i<K.length;i+=40){const T=await Promise.all(K.slice(i,i+40).map(async k=>{const[h,o,w,s,no]=await Promise.all([grad(k.x,k.y),grad(k.x+12,k.y),grad(k.x-12,k.y),grad(k.x,k.y+12),grad(k.x,k.y-12)]);const tx=w-o,ty=no-s,hang=[(o-w)/24*UE,(s-no)/24*UE],z=Math.abs(Math.sin(k.x*12.9898+k.y*78.233)*43758.5453)%1;
   if(k.station)return[k.x*me,k.y*me,h*UE*me,k.sx,k.sy,3,Math.atan2(k.r[0],k.r[1]),z,k.halle?3:k.art,0,...hang,0];
   let hb=k.p,hl=k.q;const c=Math.cos(k.w),si=Math.sin(k.w),u=tx*c+ty*si,v=-tx*si+ty*c; // Giebel und Balkon schauen ins Tal
   const quer=k.p>k.q*1.5?true:k.q>k.p*1.5?false:Math.abs(u)>Math.abs(v);let R=quer?[c,si]:[-si,c];if(quer){hb=k.q;hl=k.p}if(R[0]*tx+R[1]*ty<0)R=[-R[0],-R[1]];const g=k.gross>350?1.04:1.18;hb=Math.max(2.6,hb*g);hl=Math.max(3,hl*g);
   let H=k.h>3?Math.min(16,k.h*.8):k.gross>500?8.4:hb<3.4&&!k.neben?3.6:k.gross<160?5.2:6.6;H*=1.1*(1-.07*k.neben);return[k.x*me,k.y*me,h*UE*me,hb,hl,H,Math.atan2(R[0],R[1]),z,k.f?1:0,Math.min(hb*.46,5.6),...hang,0]}));L.push(...T);if(n!==hausN)return}huetten.setz(L);map.triggerRepaint()}catch(e){console.warn(e);setTimeout(()=>{if(n===hausN)almhaeuser()},15000)}}
// ---------- Kleinigkeiten am Pistenrand: Randstangen, Schneekanonen, Felsen im steilen Gelaende ----------
const formen=(()=>{const T={},nimm=(n,f)=>{const d=[];const tri=(a,b,c,col,art=0)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...N)||1;for(const p of[a,b,c])d.push(...p,N[0]/l,N[1]/l,N[2]/l,...col,art)};
  // Rohr von a nach b mit den Halbmessern r und s
  const rohr=(a,b,r,s,k,col,art=0,zu=true)=>{const D=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...D),n=D.map(v=>v/l),h=Math.abs(n[2])>.9?[1,0,0]:[0,0,1],x=[n[1]*h[2]-n[2]*h[1],n[2]*h[0]-n[0]*h[2],n[0]*h[1]-n[1]*h[0]],xl=Math.hypot(...x),X=x.map(v=>v/xl),Y=[n[1]*X[2]-n[2]*X[1],n[2]*X[0]-n[0]*X[2],n[0]*X[1]-n[1]*X[0]],P=(m,r,i)=>{const w=i/k*2*Math.PI,c=Math.cos(w)*r,e=Math.sin(w)*r;return[0,1,2].map(q=>m[q]+X[q]*c+Y[q]*e)};
   for(let i=0;i<k;i++){const p=P(a,r,i),q=P(a,r,i+1),t=P(b,s,i),u=P(b,s,i+1);tri(p,q,u,col,art);tri(p,u,t,col,art);if(zu)tri(t,u,b,col,art)}};
  f(tri,rohr);T[n]=new Float32Array(d)};
 const OR=[1,.42,.05],GR=[.55,.58,.62],DU=[.13,.15,.18];
 for(const[n,k]of[['links',.28],['rechts',.75]])nimm(n,(t,r)=>{r([0,0,-.6],[0,0,2.1-k],.085,.085,5,[1,1,1],2);r([0,0,2.1-k],[0,0,2.1],.1,.1,5,OR)});
 nimm('lanze',(t,r)=>{r([0,0,-.8],[0,0,1.5],.3,.24,6,[.95,.78,.1]);r([0,0,1.3],[0,2.6,8.6],.09,.07,5,[.86,.88,.9]);r([0,2.45,8.4],[0,3.0,9.1],.17,.13,6,[.15,.4,.75]);r([.7,-.3,-.6],[.7,-.3,.95],.2,.2,6,[.12,.38,.72])});
 nimm('kanone',(t,r)=>{r([0,0,-.8],[0,0,2.7],.2,.16,6,GR);r([-.75,0,-.1],[0,0,1.1],.07,.07,4,GR);r([.75,0,-.1],[0,0,1.1],.07,.07,4,GR);r([0,-1.05,2.75],[0,.95,3.45],.66,.78,12,[.98,.78,.08],0,false);r([0,.95,3.45],[0,1.12,3.51],.8,.74,12,[.93,.94,.95]);r([0,1.12,3.51],[0,1.14,3.52],.62,.62,12,DU);r([0,-1.05,2.75],[0,-1.32,2.65],.66,.42,12,DU);r([.8,-.5,-.6],[.8,-.5,.95],.2,.2,6,[.12,.38,.72])});
 for(let v=0;v<3;v++)nimm('fels'+v,t=>{const f=(1+Math.sqrt(5))/2;let P=[[-1,f,0],[1,f,0],[-1,-f,0],[1,-f,0],[0,-1,f],[0,1,f],[0,-1,-f],[0,1,-f],[f,0,-1],[f,0,1],[-f,0,-1],[-f,0,1]],F=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];const n=p=>{const l=Math.hypot(...p);return p.map(q=>q/l)},h=p=>{const s=Math.sin(p[0]*12.9+p[1]*78.2+p[2]*37.7+v*5.3)*43758.5;return s-Math.floor(s)};P=P.map(n);
   const m=(a,b)=>n([0,1,2].map(i=>P[a][i]+P[b][i])),G1=[];for(const[a,b,c]of F){const A1=P[a],B=P[b],C=P[c],d=m(a,b),e=m(b,c),g=m(c,a);G1.push([A1,d,g],[B,e,d],[C,g,e],[d,e,g])}
   const stufe=p=>{const q=p.map(x=>Math.round(x*1e4)/1e4+0),r=.6+.62*h(q);return[q[0]*r*[1,1.35,.8][v],q[1]*r*[.8,.75,1.05][v],q[2]*r*[.62,.5,.8][v]-.12]};for(const d of G1){const q=.65+.6*h(d[0].map((x,i)=>x+d[1][i]));t(...d.map(stufe),[.36*q,.34*q,.325*q],1)}});
 return T})();
const RW=1500,ZG=600,kleines={id:'kleines',type:'custom',renderingMode:'3d',Z:new Map(),K:null,neuN:0,zahl:0,
 onAdd(m,gl){this.gl=gl;const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x},P=this.P=gl.createProgram();
  gl.attachShader(P,sh(gl.VERTEX_SHADER,`#version 300 es
in vec3 a,n,c;in float m;in vec3 o;in vec2 k;in vec3 f;uniform mat4 M;uniform float me,he,gr,mp;uniform vec3 mi;uniform vec4 li;out vec3 fa;
void main(){float g=k.x*(m>.5&&m<1.5?1.:gr)*smoothstep(mi.z,mi.z*.8,distance(o.xy,mi.xy))*smoothstep(45.,110.,(M*vec4(o,1.)).w*mp);if(g<.02){gl_Position=vec4(2.,2.,2.,1.);return;}vec2 d=vec2(sin(k.y),cos(k.y));vec3 q=vec3(a.x*d.y+a.y*d.x,-a.x*d.x+a.y*d.y,a.z)*g*me,N=vec3(n.x*d.y+n.y*d.x,-n.x*d.x+n.y*d.y,n.z);
gl_Position=M*vec4(o+q,1.);vec4 z=M*vec4(o+q+vec3(0.,0.,he*me),1.);if(z.w>0.&&gl_Position.w>0.)gl_Position.z=min(gl_Position.z,z.z/z.w*gl_Position.w);
vec3 b=m>1.5?f:c;if(m>.5&&m<1.5)b=mix(b*f,vec3(.95,.97,1.),smoothstep(.62,.78,N.z));fa=b*(mix(.78,.5+.6*max(0.,dot(N,li.xyz)),.45+.55*li.w)+.06*N.z);}`));
  gl.attachShader(P,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision mediump float;in vec3 fa;uniform vec3 li2;out vec4 o;void main(){o=vec4(fa*li2,1.);}`));gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P));
  this.u=Object.fromEntries(['M','me','he','gr','mp','mi','li','li2'].map(n=>[n,gl.getUniformLocation(P,n)]));this.G={};
  for(const n in formen){const v=gl.createVertexArray(),b=gl.createBuffer(),at=(N,z,s,o,d)=>{const l=gl.getAttribLocation(P,N);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,z,gl.FLOAT,false,s,o);gl.vertexAttribDivisor(l,d)};gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,formen[n],gl.STATIC_DRAW);at('a',3,40,0,0);at('n',3,40,12,0);at('c',3,40,24,0);at('m',1,40,36,0);gl.bindBuffer(gl.ARRAY_BUFFER,b);at('o',3,32,0,1);at('k',2,32,12,1);at('f',3,32,20,1);this.G[n]={v,b,e:formen[n].length/10,n:0}}gl.bindVertexArray(null)},
 // alle Plaetze ohne Hoehe, nach Feldern geordnet
 planen(){const W=A.wege(),was=W.reduce((s,w)=>s+(w.lift?w.ll:w.kurve).length*(w.lift?7:1),0);if(this.W===W&&this.was===was)return;/* nur bei neuen Pisten, nicht bei jedem Liftstatus */this.W=W;this.was=was;this.neuN++;this.Z.clear();const K=this.K=new Map(),R=this.R=new Map(),rand=[],trag=(M1,x,y,v,z)=>{const k=Math.floor(x/z)+'/'+Math.floor(y/z);let l=M1.get(k);if(!l)M1.set(k,l=[]);l.push(v)},SP=[],BO=[];
  W.forEach((w,wi)=>{if(w.lift){const P=w.ll.map(p=>mPkt(...p));dicht(P,8,(x,y)=>trag(R,x,y,[x,y,-1-wi],40));return}const P=w.kurve.map(p=>mPkt(...p));if(P.length<2)return;if(w.fl){BO.push(P);dicht(P,8,(x,y)=>trag(R,x,y,[x,y,wi],40));return}dicht(P,6,(x,y)=>trag(R,x,y,[x,y,wi],40));if(!w.route)rand.push([w,wi,P])});
  this.BO=BO;const zuf=(a,b)=>{const s=Math.sin(a*12.9898+b*78.233)*43758.5453;return s-Math.floor(s)};this.zuf=zuf;
  for(const[w,wi,P]of rand){const c=[1,3,5].map(i=>parseInt(w.farbe.slice(i,i+2),16)/255),ab=w.prof?.runter;let naechst=12,kn=45+60*zuf(P[0][0],P[0][1]),ks=1;
   dicht(P,3,(x,y,s,dx,dy)=>{if(s>=naechst){naechst=s+38;for(const q of[-1,1]){const X=x-dy*q*14.6,Y=y+dx*q*14.6;if(this.frei(X,Y,14.2,4,wi))trag(K,X,Y,[X,Y,q>0?'rechts':'links',1,0,c,w],ZG)}}
    if(s>=kn){ks=-ks;let da=false;for(const q of[ks,-ks]){const X=x-dy*q*20,Y=y+dx*q*20;if(!da&&this.frei(X,Y,18.5,10,wi)){da=true;trag(K,X,Y,[X,Y,zuf(X,Y)<.6?'lanze':'kanone',1,Math.atan2(x-X+dx*9,y-Y+dy*9),[1,1,1]],ZG)}}kn=s+(da?115+50*zuf(x,y):15)}});
   SP.push(P)}
  this.SP=SP;this.sp=null;this.holen()},
 // Schwuenge im Schnee, nur rund um den Ausschnitt
 schwuenge(){if(!this.SP||map.getZoom()<14.6)return;const c=map.getCenter(),[cx,cy]=mPkt(c.lat,c.lng);if(this.sp&&Math.hypot(cx-this.sp[0],cy-this.sp[1])<900)return;this.sp=[cx,cy];const F=[],zuf=this.zuf;
  for(const P of this.SP){if(!P.some(p=>Math.hypot(p[0]-cx,p[1]-cy)<2300))continue;const L=P.reduce((s,p,i)=>i?s+Math.hypot(p[0]-P[i-1][0],p[1]-P[i-1][1]):0,0);if(L<70)continue;for(let t=0;t<2;t++){let Q=[];const ab=()=>{if(Q.length>1)F.push(weg(Q,{}));Q=[]},z0=zuf(P[0][0]+t,P[0][1]),mitte=(t-.5)*9+(z0-.5)*2,a=1.5+1.5*z0,wl=17+13*zuf(t,P[0][0]);
    dicht(P,3.8,(x,y,s,dx,dy)=>{if(Math.hypot(x-cx,y-cy)>2500){ab();return}const e=Math.min(1,s/20,(L-s)/20),o=mitte+Math.sin(s/wl*6.283+z0*9)*a*(.7+.3*Math.sin(s/83+t))*e;Q.push(zuLL(x-dy*o,y+dx*o))});ab()}}
  satz('spuren',F)},
 // frei: kein anderer Weg und keine andere Piste naeher als p, kein Lift naeher als l
 frei(x,y,p,l,wi){const i=Math.floor(x/40),j=Math.floor(y/40);for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(const q of this.R.get(a+'/'+b)||[]){const d=Math.hypot(q[0]-x,q[1]-y);if(d<(q[2]<0?l:p))return false}
  for(const P of this.BO){let d=false;for(let a=0,b=P.length-1;a<P.length;b=a++)if((P[a][1]>y)!==(P[b][1]>y)&&x<(P[b][0]-P[a][0])*(y-P[a][1])/(P[b][1]-P[a][1])+P[a][0])d=!d;if(d)return false}return true},
 async holen(){this.schwuenge();if(!this.K||this.lauf||aus||map.getZoom()<14)return;this.lauf=true;const n=this.neuN;try{for(;;){const c=map.getCenter(),[cx,cy]=mPkt(c.lat,c.lng),r=Math.ceil(RW/ZG);let best=null;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const a=Math.floor(cx/ZG)+i,b=Math.floor(cy/ZG)+j,k=a+'/'+b,d=Math.hypot((a+.5)*ZG-cx,(b+.5)*ZG-cy);if(d<RW+400&&!this.Z.has(k)&&(!best||d<best.d))best={d,a,b,k}}
   if(!best||aus||n!==this.neuN)break;const O=[],me=65536/(40075016.7*COS),H=(x,y)=>A.hoeheAn(...zuLL(x,y)),tu=async(L,f)=>{for(let i=0;i<L.length;i+=60){await Promise.all(L.slice(i,i+60).map(f));await warte(0)}};
   await tu(this.K.get(best.k)||[],async p=>{const h=await H(p[0],p[1]);let art=p[2];if(p[6]){const g=await runter(p[6]);if(g<0)art=art==='links'?'rechts':'links'}O.push([art,p[0]*me,p[1]*me,h*UE*me,p[3],p[4],...p[5]])});
   const L=[],N=13,s=ZG/N;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const u=best.a*N+i,v=best.b*N+j;L.push([(u+.1+.8*this.zuf(u,v))*s,(v+.1+.8*this.zuf(v,u+7))*s])}
   await tu(L,async([x,y])=>{const[a,b,c,d,h]=await Promise.all([H(x+14,y),H(x-14,y),H(x,y+14),H(x,y-14),H(x,y)]),g=Math.hypot(a-b,c-d)/28,z=this.zuf(x,y);if(g<.72+.25*z||!this.frei(x,y,30,18)||hausNah(x,y))return;const m=2+Math.floor(z*4.5),gx=(a-b)/28,gy=(c-d)/28;for(let q=0;q<m;q++){const w=z*20+q*2.3,r=q?2+6*this.zuf(x+q,y):0,X=x+Math.cos(w)*r,Y=y+Math.sin(w)*r,gr=(1.1+1.7*Math.min(1,(g-.7)*1.6))*(.55+.8*this.zuf(X,Y))*(q?.55:1.05),t=.88+.24*this.zuf(Y,X);O.push(['fels'+Math.floor(this.zuf(X+1,Y)*3),X*me,Y*me,(h+gx*(X-x)+gy*(Y-y))*UE*me,gr,w,t,t,t*1.01])}});
   if(n!==this.neuN)break;this.Z.set(best.k,{x:(best.a+.5)*ZG,y:(best.b+.5)*ZG,O});if(this.Z.size>140){let w=null;for(const[k,z]of this.Z){const d=Math.hypot(z.x-cx,z.y-cy);if(!w||d>w.d)w={k,d}}this.Z.delete(w.k)}this.alt=true;map.triggerRepaint()}}catch(e){console.warn(e);setTimeout(()=>this.holen(),15000)}finally{this.lauf=false;if(n!==this.neuN)setTimeout(()=>this.holen(),50)}},
 render(gl,a){this.zahl=0;const zo=map.getZoom();if(zo<14.2||!this.Z.size)return;const c=map.getCenter(),[cx,cy]=mPkt(c.lat,c.lng),me=65536/(40075016.7*COS);
  if(this.alt||Math.hypot(cx-this.cx,cy-this.cy)>120){this.alt=false;this.cx=cx;this.cy=cy;const L={};for(const n in this.G)L[n]=[];for(const z of this.Z.values())if(Math.hypot(z.x-cx,z.y-cy)<RW+ZG*.8)for(const o of z.O){const l=L[o[0]];for(let i=1;i<9;i++)l.push(o[i])}for(const n in L){const g=this.G[n];g.n=L[n].length/8;gl.bindBuffer(gl.ARRAY_BUFFER,g.b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(L[n]),gl.DYNAMIC_DRAW)}}
  const V=a.defaultProjectionData.mainMatrix,E=1/65536,M=this.M??=new Float32Array(16);for(let i=0;i<4;i++){M[i]=V[i]*E;M[4+i]=V[4+i]*E;M[8+i]=V[8+i]*E;M[12+i]=V[i]*SX*E+V[4+i]*SY*E+V[12+i]}
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.CULL_FACE);gl.disable(gl.STENCIL_TEST);gl.disable(gl.BLEND);gl.useProgram(this.P);gl.uniformMatrix4fv(this.u.M,false,M);gl.uniform1f(this.u.me,me);gl.uniform1f(this.u.he,Math.max(6,Math.min(40,3*2**(15-zo))));gl.uniform1f(this.u.gr,gondelgross()*.8);gl.uniform1f(this.u.mp,78271.5*COS/2**zo);gl.uniform3f(this.u.mi,cx*me,cy*me,RW*me*Math.min(1,(zo-14.2)/.8+.02));gl.uniform4f(this.u.li,...licht.v,licht.k);gl.uniform3f(this.u.li2,...licht.fa);
  for(const n in this.G){const g=this.G[n];if(!g.n)continue;gl.bindVertexArray(g.v);gl.drawArraysInstanced(gl.TRIANGLES,0,g.e,g.n);this.zahl+=g.n}gl.bindVertexArray(null)}};
function dicht(P,st,f){let s=0,z=0;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!l)continue;const dx=(b[0]-a[0])/l,dy=(b[1]-a[1])/l;while(z<=s+l){f(a[0]+dx*(z-s),a[1]+dy*(z-s),z,dx,dy);z+=st}s+=l}}
const zuLL=(x,y)=>{const me=65536/(40075016.7*COS),m=new maplibregl.MercatorCoordinate((x*me+SX)/65536,(y*me+SY)/65536).toLngLat();return[m.lat,m.lng]};
// Laeuft die Linie bergab (1) oder bergauf (-1)? Danach richtet sich, wo der rechte Pistenrand ist
const rMerk=new WeakMap(),runter=w=>{if(!rMerk.has(w))rMerk.set(w,Promise.all([A.hoeheAn(...w.kurve[0]),A.hoeheAn(...w.kurve.at(-1))]).then(h=>h[0]>=h[1]?1:-1));return rMerk.get(w)};
let hausR=null,hausRL=null;const hausNah=(x,y)=>{if(hausRL!==hausL){hausRL=hausL;hausR=new Set();for(const h of hausL){const[a,b]=mPkt(h.p[0][0]/1e5,h.p[0][1]/1e5);hausR.add(Math.floor(a/30)+'/'+Math.floor(b/30))}}if(A.huetten().some(h=>{const p=mPkt(h.la,h.lo);return Math.abs(p[0]-x)<60&&Math.abs(p[1]-y)<60}))return true;const i=Math.floor(x/30),j=Math.floor(y/30);for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)if(hausR.has(a+'/'+b))return true;return false};
// Gewalzte Rillen und Schwuenge auf den Pisten
map.addSource('spuren',{type:'geojson',data:leer,tolerance:.15});
{const c=document.createElement('canvas');c.width=16;c.height=128;const g=c.getContext('2d'),I=g.createImageData(16,128);for(let y=0;y<128;y++){const b=y/128*4,f=b%1,q=Math.cos(f*Math.PI*2*6),k=f<.035||f>.965,v=k?1:q>0?1:0,al=k?150:q>0?q*74:-q*46;for(let x=0;x<16;x++){const i=(y*16+x)*4;I.data[i]=v?255:0;I.data[i+1]=v?255:12;I.data[i+2]=v?255:50;I.data[i+3]=al}}map.addImage('rillen',I,{pixelRatio:2})}
map.addLayer({id:'rillen',type:'line',source:'pisten',minzoom:15,filter:['all',['!=',['get','fl'],1],['!=',['get','r'],1]],layout:{'line-join':'round'},paint:{'line-pattern':'rillen','line-width':mp(23,2.1),'line-opacity':['interpolate',['linear'],['zoom'],15,0,16.2,.8]}},'route');
map.addLayer({id:'spuren',type:'line',source:'spuren',minzoom:14.9,layout:rund,paint:{'line-color':'#fff','line-width':mp(.55),'line-opacity':['interpolate',['linear'],['zoom'],14.9,0,16.2,.34]}},'route');
map.addLayer(wald,'hnamen');map.addLayer(huetten,'hnamen');map.addLayer(kleines,'hnamen');map.addLayer(seil,'hnamen');map.addLayer(gondeln,'hnamen');const WMAX=1000;let baumSoll=0;let sucht=false,nochmal=false;
async function baeume(){if(sucht){nochmal=true;return}if(aus)return;sucht=true;try{const c=maplibregl.MercatorCoordinate.fromLngLat(map.getCenter()),cx=c.x*32768,cy=c.y*32768,k15=2**(15-GZ),W=[];
  // einmal das ganze Gebiet mit etwas Rand bepflanzen, das Naechste zuerst; danach bleibt alles stehen
  for(let y=Math.floor(Y0*k15)-2;y<(Y0+GH)*k15+2;y++)for(let x=Math.floor(X0*k15)-2;x<(X0+GW)*k15+2;x++)W.push([Math.hypot(x+.5-cx,y+.5-cy),x,y]);
  W.sort((p,q)=>p[0]-q[0]);const soll=W.slice(0,WMAX);baumSoll=soll.length;const S=new Set(soll.map(w=>w[1]+'/'+w[2]));
  const fehlt=soll.filter(([,x,y])=>{const t=wald.B.get(x+'/'+y);return!t||t.alt});
  for(let i=0;i<fehlt.length&&!aus;i+=6){const F=await Promise.all(fehlt.slice(i,i+6).map(async([,x,y])=>[x+'/'+y,(await AB.frag({art:'baum',x,y}).catch(()=>null))?.t]));if(aus)break;
   for(const[k,t]of F)if(t){const t0=wald.B.get(k);if(t0){t.seit=t0.seit??0;wald.loesche(k,t0)}wald.B.set(k,t)}if(!map.isMoving())map.triggerRepaint();await warte(0);if(nochmal)break}
  for(const[k,t]of wald.B)if(wald.B.size>WMAX+60&&!S.has(k))wald.loesche(k,t)}finally{sucht=false;if(nochmal){nochmal=false;baeumeBald()}}}
// ---------- Bedienung ----------
// Eigene Kamerafahrt: easeTo von MapLibre fuehrt mit Gelaende die Hoehe der Kamera nicht nach
let fahrtN=0;function fahr(z,ms,weich=t=>t*(2-t)){const n=++fahrtN,c=map.getCenter(),a={x:c.lng,y:c.lat,z:map.getZoom(),p:map.getPitch(),b:map.getBearing()},[x,y]=z.center||[a.x,a.y],db=z.bearing==null?0:((z.bearing-a.b)%360+540)%360-180,t0=performance.now();
 const s=()=>{if(n!==fahrtN||aus)return;const k=ms?Math.min(1,(performance.now()-t0)/ms):1,q=weich(k);map.jumpTo({center:[a.x+(x-a.x)*q,a.y+(y-a.y)*q],zoom:a.z+((z.zoom??a.z)-a.z)*q,pitch:a.p+((z.pitch??a.p)-a.p)*q,bearing:a.b+db*q,padding:unten()});if(k<1)requestAnimationFrame(s)};s()}
// Laufende Kontrolle: veraltete, luecken- oder fehlerhafte Kartenstuecke von selbst nachzeichnen, bis alles steht
let pT=0,pZ=0,blockG=0,baumT=0;
// Beim Heranzoomen wird der sichtbare Boden aus dem feinsten Luftbild nachgeschaerft und gespeichert, das Naechste zuerst
let nahW=null,nahLauf=false,nahT=0;const nahDa=new Map();
async function nahHolen(){if(nahLauf&&Date.now()-nahT<60000||aus||map.getZoom()<15.7||!('OffscreenCanvas'in window))return;const c=maplibregl.MercatorCoordinate.fromLngLat(map.getCenter()),cx=c.x*131072,cy=c.y*131072,L=[],r=map.getZoom()>16.6?3:4,q=2**(17-GZ);
 for(let y=Math.floor(cy-r);y<=cy+r;y++)for(let x=Math.floor(cx-r);x<=cx+r;x++){const d=Math.hypot(x+.5-cx,y+.5-cy),s=nahDa.get(x+'/'+y);if(d<r&&x>=X0*q&&y>=Y0*q&&x<(X0+GW)*q&&y<(Y0+GH)*q&&!(s===1||s>Date.now()))L.push([d,x,y])}if(!L.length)return;L.sort((a,b)=>a[0]-b[0]);const[,x,y]=L[0];nahLauf=true;nahT=Date.now();
 if(!nahW){nahW=new Worker('winter.js');nahW.onerror=()=>{nahW=null;nahLauf=false};nahW.onmessage=({data:d})=>{if(d.art!=='nah')return;nahLauf=false;nahDa.set(d.x+'/'+d.y,d.da||d.neu?1:Date.now()+(d.leer?864e5:30000));if(d.neu){gen++;for(const a of[AK,AB])a.w.postMessage({art:'neu',g:gen});neues.push({x:d.x,y:d.y,w:1,h:1,z:17,ab:16,g:gen});pruefBald(1200)}setTimeout(nahHolen,30)}}
 nahW.postMessage({nah:true,x,y,kiste:A.kisteName(),ordner:ORD,basis:location.href.split(/[?#]/)[0],schwelle:await A.schwelle()||62})}
const pruefBald=ms=>{const z=Date.now()+ms;if(pT&&pZ<=z)return;clearTimeout(pT);pZ=z;pT=setTimeout(pruefen,ms)};
function pruefen(){pT=0;if(aus||document.hidden||map.isMoving()){pruefBald(aus||document.hidden?4000:500);return}let offen=false;
 try{for(const q of['hoehe','uebersicht','winter']){const V=map.style.tileManagers[q]._inViewTiles,L=[];for(const id of V.getAllIds()){const t=V.getTileById(id),{z,x,y}=t.tileID.canonical;if(t.state==='loading'||t.state==='reloading'||t.state==='expired'){offen=true;continue}if(t.state==='errored'||q!=='hoehe'&&veraltet(z,x,y,q==='uebersicht'))L.push({z,x,y})}if(L.length){offen=true;map.refreshTiles(q,L)}}}catch{}
  nahHolen();
 let neuB=false;for(const t of wald.B.values())if(t.leer&&!t.alt&&(t.g||0)<blockG){t.alt=true;neuB=true}if(neuB||!sucht&&wald.B.size<baumSoll&&Date.now()-baumT>8000){baumT=Date.now();baeumeBald()}
 pruefBald(offen?1500:4000)}
let bT=0;const baeumeBald=()=>{if(!bT)bT=setTimeout(()=>{bT=0;baeume()},250)};
let aus=false,hand=0,frei=false,ich=null,spurT=0;
// Ausserhalb der Pisten sanft zurueckholen: nie direkt aus dem Kartenereignis heraus, sonst ruft es sich endlos selbst auf
let klemmT=0;const klemmen=()=>{klemmT=0;if(aus)return;if(map.isMoving()||hand>Date.now()){klemmT=setTimeout(klemmen,250);return}const g=start.grenze,c=map.getCenter(),x=Math.max(g[0],Math.min(g[2],c.lng)),y=Math.max(g[1],Math.min(g[3],c.lat));if(Math.hypot(x-c.lng,y-c.lat)>4e-4)fahr({center:[x,y]},350)};
let klT=0;map.on('move',()=>{if(!klT)klT=setTimeout(()=>{klT=0;kleines.holen()},300)});map.on('moveend',()=>{baeumeBald();pruefBald(200);
 // reicht das Ausduennen der Baeume nicht, wird das Bild etwas groeber gerechnet
 if(wald.max<=30500&&wald.dt>26&&map.getPixelRatio()>1.5&&Date.now()>hand){wald.dt=16;setTimeout(()=>{if(!map.isMoving())map.setPixelRatio(1.5)},300)}if(!klemmT)klemmT=setTimeout(klemmen,250)});
for(const e of['mousedown','touchstart','wheel'])map.getCanvas().addEventListener(e,()=>{fahrtN++;hand=Date.now()+(e==='wheel'?800:1e9)},{passive:true});
for(const e of['mouseup','touchend','touchcancel'])addEventListener(e,()=>{if(hand>Date.now()+5000)hand=Date.now()+900},{passive:true});
map.on('dragstart',e=>{if(e.originalEvent)A.gezogen()});map.on('rotatestart',e=>{if(e.originalEvent)frei=true});
map.on('click',e=>{const q=e.point,hu=map.queryRenderedFeatures([[q.x-12,q.y-12],[q.x+12,q.y+12]],{layers:['huette','hnamen']})[0];if(hu){A.huette(hu.properties.h);return}if(map.getZoom()>15.5){let nah=null;A.huetten().forEach((h,i)=>{const p=map.project([h.lo,h.la]),d=Math.hypot(p.x-q.x,p.y-q.y),w=9/(78271.5*COS/2**map.getZoom());if(d<Math.min(70,w)&&(!nah||d<nah.d))nah={d,i}});if(nah){A.huette(nah.i);return}}const f=map.queryRenderedFeatures([[q.x-9,q.y-9],[q.x+9,q.y+9]],{layers:['piste','route','flaeche','lift']})[0];if(!f){A.karteZu();return}A.karte(A.wege()[f.properties.i])});
const unten=()=>({top:60,bottom:A.panel(),left:0,right:0});map.setPadding(unten());
await 0;daten();const hl=await A.haeuserDa();if(hl)haeuser(hl);baeume();
const neuPflanzen=()=>{for(const t of wald.B.values())t.alt=true;baeumeBald()};let wegeAlt=A.wege();
// ---------- Stimmung zur Uhrzeit: Nacht, blaue Stunde, Morgenrot, Tag ----------
const STUFEN=[ // Sonnenhoehe in Grad, Helligkeit, Farbe, Deckkraft, Himmel, Horizont, Dunst, Baeume, Hauswand, Dach
 [-11,.56,'#122a66',.38,'#081226','#1d2f52','#1a2946',[.42,.48,.64],'#ffb84d','#7787a3'],
 [-4,.74,'#35468a',.2,'#22386a','#c08d86','#5d6c93',[.62,.65,.8],'#f2a94c','#9fb0cb'],
 [1,.92,'#ff9a66',.1,'#5380b8','#ffc18f','#e9c3ad',[.97,.91,.88],'#a8653a','#ffe6d2'],
 [8,.98,'#ffc489',.05,'#4189d6','#fbe2c2','#e2e2e2',[1.03,.97,.9],'#8f5c3a','#fff6ea'],
 [17,1,'#ffc489',0,'#3f8edb','#cfe4f6','#d3e4f2',[1,1,1],'#8a5a3a','#fbfdff']];
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),mi=(a,b,t)=>a+(b-a)*t,mf=(a,b,t)=>'rgb('+rgb(a).map((v,i)=>Math.round(mi(v,rgb(b)[i],t)))+')',hx=c=>'#'+c.match(/\d+/g).map(v=>(+v).toString(16).padStart(2,'0')).join('');
function stimmung(w){const g=w?w.el*180/Math.PI:90,kb=w?.kb||0;let i=0;while(i<STUFEN.length-2&&g>STUFEN[i+1][0])i++;const a=STUFEN[i],b=STUFEN[i+1],t=Math.max(0,Math.min(1,(g-a[0])/(b[0]-a[0]))),f=n=>hx(mf(a[n],b[n],t)),tag=Math.max(0,Math.min(1,(g+9)/14)),grau=hx(mf('#1a2333','#b3c0cb',tag)),wo=(n,k)=>hx(mf(f(n),grau,kb*k)),P=(l,p,v)=>map.setPaintProperty(l,p,v);
 for(const l of['winter','uebersicht']){P(l,'raster-brightness-max',mi(a[1],b[1],t)*(1-.05*kb));P(l,'raster-saturation',-.25*(1-tag)-.12*kb)}P('stimmung','background-color',f(2));P('stimmung','background-opacity',mi(a[3],b[3],t)*(g>-3?1-.75*kb:1));
 map.setSky({'sky-color':wo(4,.85),'horizon-color':wo(5,.8),'fog-color':wo(6,.7),'sky-horizon-blend':.7,'horizon-fog-blend':.6,'fog-ground-blend':.75});P('wand','fill-extrusion-color',f(8));P('dach','fill-extrusion-color',f(9));
 map.setLight({anchor:'map',position:[1.4,w&&g>0?(w.az*180/Math.PI+360)%360:305,40],intensity:.4});licht.fa=a[7].map((v,n)=>mi(v,b[7][n],t));if(setzLicht(w)){ganzG=++gen;AK.w.postMessage({art:'neu',g:gen});pruefBald(60)}map.triggerRepaint()}
stimmung(A.licht());
return{map,wald,pfeile,stimmung,sx:[SX,SY],
 haeuserStand:()=>huetten.neu,fahrt,gondeln,kleines,stationen,
 stand(){const o={da:0,alt:0,fehler:0,laedt:0,leereBaeume:0,baeume:wald.B.size+'/'+baumSoll};for(const q of['hoehe','winter']){const V=map.style.tileManagers[q]._inViewTiles;for(const id of V.getAllIds()){const t=V.getTileById(id),c=t.tileID.canonical;o.da++;if(t.state==='errored')o.fehler++;else if(t.state!=='loaded')o.laedt++;else if(q==='winter'&&veraltet(c.z,c.x,c.y))o.alt++}}for(const t of wald.B.values())if(t.leer)o.leereBaeume++;return o},schilder:daten,
 sonne(o,url,live){const d=!!o;if(d){map.moveLayer('sonne',live?'stimmung':'pfeile');wald.staerke=live?Math.min(1,live*2):1}if(d)map.getSource('sonne').updateImage({url,coordinates:[[o.b[1],o.b[2]],[o.b[3],o.b[2]],[o.b[3],o.b[0]],[o.b[1],o.b[0]]]});map.setLayoutProperty('sonne','visibility',d?'visible':'none');wald.schatten(o);map.triggerRepaint()},
 zeige(la,lo){frei=true;fahr({center:[lo,la],zoom:Math.max(15.2,map.getZoom()),pitch:Math.max(50,map.getPitch())},800)},
 daten(){daten();if(A.wege()!==wegeAlt){wegeAlt=A.wege();neuPflanzen()}},haeuser(l){haeuser(l);neuPflanzen()},
 ansicht(b,weich){frei=true;fahr(b,weich?900:0)},
 hier(la,lo,kurs,folgen,weich){if(!ich){const e=document.createElement('div');e.className='ich';e.innerHTML='<svg width="68" height="68" viewBox="-22 -22 44 44"><path d="M0-19 14 15 0 7-14 15Z" stroke-width="3.5" stroke-linejoin="round"/></svg>';ich=new maplibregl.Marker({element:e,rotationAlignment:'map',pitchAlignment:'map',opacityWhenCovered:.55}).setLngLat([lo,la]).addTo(map);
   frei=false;if(folgen)map.jumpTo({center:[lo,la],zoom:Math.max(15,map.getZoom()),pitch:62,padding:unten(),...(kurs!=null?{bearing:kurs}:{})});return}
  ich.setLngLat([lo,la]);if(folgen&&Date.now()>hand&&!aus)fahr({center:[lo,la],...(kurs!=null&&!frei?{bearing:kurs}:{})},weich?980:0,t=>t)},
 dreh(z){if(!ich)return;ich.getElement().classList.toggle('offen',z==null);if(z!=null)ich.setRotation(z)},
 zuMir(la,lo){frei=false;hand=0;fahr({center:[lo,la],zoom:Math.max(15,map.getZoom()),pitch:62},700)},
 weg(){ich?.remove();ich=null},
 hell(w){satz('hell',w&&!w.lift&&!w.fl?[weg(w.kurve,{})]:w?[weg(w.ll,{})]:[])},
 spur(P,jetzt){if(!jetzt&&Date.now()-spurT<4000)return;spurT=Date.now();const F=[];let Q=[];P.forEach((p,i)=>{if(i&&p.t-P[i-1].t>90000){if(Q.length>1)F.push(weg(Q,{}));Q=[]}Q.push([p.la,p.lo])});if(Q.length>1)F.push(weg(Q,{}));satz('spur',F)},
 // merken, wo gerade ein Bild fertig wurde; gezeichnet wird in pruefen()
 neu(u){gen++;for(const a of[AK,AB])a.w.postMessage({art:'neu',u,g:gen});const b=u&&bloecke.find(b=>b.u===u),m=/foto\/(\d+)\/(\d+)/.exec(u||'');if(b){neues.push({x:b.x,y:b.y,w:b.w,h:b.h,z:GZ,ab:0,g:gen});blockG=gen}else if(m)neues.push({x:+m[1],y:+m[2],w:2,h:2,z:16,ab:15,g:gen});else ganzG=blockG=gen;pruefBald(m?2500:A.vorab&&!u?300:900)},
 an(j){aus=!j;if(j){map.resize();baeume();pruefBald(300)}}}
};
