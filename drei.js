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
const veraltet=(z,x,y)=>{const s=stempel.get(z+'/'+x+'/'+y);if(!s)return false;if(s.g<ganzG||s.l&&Date.now()-s.t>8000)return true;for(const n of neues){if(n.g<=s.g||z<n.ab)continue;const f=2**(z-n.z);if(x<(n.x+n.w)*f&&x+1>n.x*f&&y<(n.y+n.h)*f&&y+1>n.y*f)return true}return false};
const teil=u=>u.split('://')[1].split('?')[0].split('/').map(Number);
maplibregl.addProtocol('winter',async(p,ab)=>{const[z,x,y]=teil(p.url);const a=await AK.frag({art:'kachel',z,x,y},ab?.signal);stempel.set(z+'/'+x+'/'+y,{g:a.g,l:a.l,t:Date.now()});return{data:a.b}});
maplibregl.addProtocol('hoehe',async p=>{const b=await A.hoehenBild(...teil(p.url));return{data:await b.arrayBuffer()}});
// ---------- Karte ----------
const mp=(m,min=0)=>['interpolate',['exponential',2],['zoom'],10,min+m/(MPX/2/2**10),22,m/(MPX/2/2**22)],leer={type:'FeatureCollection',features:[]};
const box=[GB.getWest(),GB.getSouth(),GB.getEast(),GB.getNorth()],rund={'line-cap':'round','line-join':'round'};
const start=A.blick();
const map=new maplibregl.Map({container:'map3d',attributionControl:false,pixelRatio:Math.min(2,devicePixelRatio||1),maxPitch:74,minZoom:Math.max(9.5,start.zoom-.45),maxZoom:17.6,fadeDuration:0,maxTileCacheZoomLevels:3,center:start.center,zoom:start.zoom,pitch:start.pitch,bearing:start.bearing,dragRotate:true,
 canvasContextAttributes:{antialias:true},
 style:{version:8,sources:{
  hoehe:{type:'raster-dem',tiles:['hoehe://{z}/{x}/{y}'],encoding:'terrarium',tileSize:256,minzoom:6,maxzoom:DZ},
  winter:{type:'raster',tiles:['winter://{z}/{x}/{y}'],tileSize:512,minzoom:5,maxzoom:16},
  pisten:{type:'geojson',data:leer,tolerance:.4},pfeile:{type:'geojson',data:leer,tolerance:0},lifte:{type:'geojson',data:leer},spur:{type:'geojson',data:leer},hell:{type:'geojson',data:leer,tolerance:.1},haus:{type:'geojson',data:leer,tolerance:0},schilder:{type:'geojson',data:leer},sonne:{type:'image',url:'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',coordinates:[[box[0],box[3]],[box[2],box[3]],[box[2],box[1]],[box[0],box[1]]]}},
  layers:[{id:'schnee',type:'background',paint:{'background-color':'#e6eef5'}},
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
  {id:'hnamen',type:'symbol',source:'schilder',minzoom:14.2,filter:['==',['get','a'],'hname'],layout:{'icon-image':['get','i'],'icon-anchor':'top','icon-offset':[0,4]}},
  {id:'huette',type:'symbol',source:'schilder',minzoom:12.4,filter:['==',['get','a'],'huette'],layout:{'icon-image':['get','i'],'icon-anchor':'bottom','icon-padding':0,'icon-size':['interpolate',['linear'],['zoom'],12.4,.6,14.5,1]}},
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
 for(const w of W)if(!w.lift&&w.nr&&!erste.has(w)){const i=w.m.length>>1,p=w.m[i];if(zwei.some(x=>x[0]===w.nr&&Math.hypot(x[1]-p[0],x[2]-p[1])<600))continue;zwei.push([w.nr,...p]);S.push(punkt(w.ll[i],{a:'nr2',i:nrBild(String(w.nr),w.farbe)}))}
 A.huetten().forEach((h,i)=>{S.push(punkt([h.la,h.lo],{a:'huette',i:huetteBild(),h:i}));S.push(punkt([h.la,h.lo],{a:'hname',i:nameBild(h.n),h:i}))});
 satz('schilder',S);pfeile();seile();if(hutZahl>=0&&A.huetten().length!==hutZahl)almhaeuser()}
const pfeile=()=>satz('pfeile',A.wege().flatMap(w=>w.pfeile||[]).map(k=>weg(k,{})));
let hausL=[];
// Pisten, Lifttrassen und Haeuser, auf denen keine Baeume stehen duerfen, in Kacheleinheiten der Stufe 15
function sperren(){const F=[],z=(L1,b)=>{const p=new Float64Array(L1.length*2),k=[1e9,1e9,-1e9,-1e9];L1.forEach((q,i)=>{const m=maplibregl.MercatorCoordinate.fromLngLat([q[1],q[0]]),x=p[2*i]=m.x*32768,y=p[2*i+1]=m.y*32768;k[0]=Math.min(k[0],x);k[1]=Math.min(k[1],y);k[2]=Math.max(k[2],x);k[3]=Math.max(k[3],y)});F.push({p,b,k})};
 for(const w of A.wege())if(w.lift)z(w.ll,14);else{if(w.fl)z(w.kurve,0);z(w.kurve,w.route?22:42)}for(const h of hausL)z(h.p.map(p=>[p[0]/1e5,p[1]/1e5]),9);AB.w.postMessage({art:'sperr',l:F})}
function haeuser(l){hausL=l;sperren();almhaeuser()}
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
  const jetzt=performance.now(),dt=jetzt-(this.zt||0);this.zt=jetzt;if(map.isMoving()&&dt<250){this.dt=(this.dt||16)*.85+dt*.15;if(this.dt>21)this.max=Math.max(22000,this.max*.98);else if(this.dt<17.8)this.max=Math.min(130000,this.max*1.006)}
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
in vec2 e;in vec3 a,b;in vec4 f;uniform mat4 M;uniform vec2 g,hu;out vec3 c;out vec2 ra;
void main(){vec4 p=M*vec4(a,1.),q=M*vec4(b,1.);c=f.rgb;float br=f.a>2.?f.a*1.75:f.a;ra=vec2(e.y*2.-1.,f.a>2.?1.:0.);if(p.w<1e-6||q.w<1e-6){gl_Position=vec4(2.,2.,2.,1.);return;}vec2 d=(q.xy/q.w-p.xy/p.w)*g;float l=max(length(d),1e-4);vec2 n=vec2(-d.y,d.x)/l;vec4 r=e.x<.5?p:q;/* in der Ferne ist das Gelaende groeber: so tun, als haenge das Seil dort hoeher, damit es nicht im Berg verschwindet */vec4 u=M*vec4((e.x<.5?a:b)+vec3(0.,0.,hu.x*min(4.,r.w*hu.y)),1.);r.xy+=n*(e.y-.5)*br*2./g*r.w;r.z-=2e-5*r.w;if(u.w>0.)r.z=min(r.z,u.z/u.w*r.w);gl_Position=r;}`));
  gl.attachShader(P,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision mediump float;in vec3 c;in vec2 ra;uniform float na;out vec4 o;void main(){o=vec4(mix(mix(c,vec3(.86,.82,1.),na),vec3(.97,.98,1.)*(1.-.5*na),ra.y*smoothstep(.5,.68,abs(ra.x))),1.);}`));gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P));
  this.M=gl.getUniformLocation(P,'M');this.g=gl.getUniformLocation(P,'g');this.hu=gl.getUniformLocation(P,'hu');this.na=gl.getUniformLocation(P,'na');this.q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.q);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);this.b=gl.createBuffer();
  this.v=gl.createVertexArray();gl.bindVertexArray(this.v);const at=(n,k,o,buf,s)=>{const l=gl.getAttribLocation(P,n);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,k,gl.FLOAT,false,s,o);gl.vertexAttribDivisor(l,s?1:0)};at('e',2,0,this.q,0);at('a',3,0,this.b,40);at('b',3,12,this.b,40);at('f',4,24,this.b,40);gl.bindVertexArray(null);if(this.d)this.setz(this.d)},
 setz(d){this.d=d;this.n=d.length/10;if(!this.gl)return;this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.b);this.gl.bufferData(this.gl.ARRAY_BUFFER,d,this.gl.STATIC_DRAW)},
 render(gl,a){if(!this.n)return;const V=a.defaultProjectionData.mainMatrix,E=1/65536,M=new Float32Array(16),r=map.getPixelRatio();for(let i=0;i<4;i++){M[i]=V[i]*E;M[4+i]=V[4+i]*E;M[8+i]=V[8+i]*E;M[12+i]=V[i]*SX*E+V[4+i]*SY*E+V[12+i]}
  gl.useProgram(this.P);gl.uniformMatrix4fv(this.M,false,M);gl.uniform2f(this.g,gl.drawingBufferWidth/r,gl.drawingBufferHeight/r);gl.uniform1f(this.na,Math.max(0,1-licht.fa[0])*.75);gl.uniform2f(this.hu,Math.max(4,Math.min(220,10*2**(15-map.getZoom())))/(40075016.7*COS)*65536,1/map.transform.cameraToCenterDistance);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.disable(gl.STENCIL_TEST);gl.bindVertexArray(this.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.n);gl.bindVertexArray(null)}};
const SX=X0*2**(16-GZ),SY=Y0*2**(16-GZ);let seilN=0;
async function seile(){const n=++seilN,me=65536/(40075016.7*COS),F=[];try{for(const w of A.wege()){if(!w.lift||!w.ll.some(p=>GB.contains(p)))continue;const c=w.zf||w.farbe,f=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255),T=[],schlepp=/schlepp|teller|seil|band|bügel/i.test(w.art||'');
   for(let i=0;i<w.ll.length;i++){const a=w.ll[i],b=w.ll[i+1];const k=b?Math.max(1,Math.round(Math.hypot(w.m[i+1][0]-w.m[i][0],w.m[i+1][1]-w.m[i][1])/130)):1;for(let j=0;j<k;j++)T.push(b?[a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k]:a)}
   let vor=null;for(let i=0;i<T.length;i++){const p=T[i],m=maplibregl.MercatorCoordinate.fromLngLat([p[1],p[0]]),x=m.x*65536-SX,y=m.y*65536-SY,h=await A.hoeheAn(p[0],p[1]),o=/band/i.test(w.art||'')?1:schlepp?5:i&&i<T.length-1?13:7,u=h*UE*me,z=(h+o)*UE*me;F.push(x,y,u,x,y,z,.33,.37,.42,1.5);if(vor)F.push(...vor,x,y,z,...f,2.6);vor=[x,y,z]}}
  if(n===seilN){seil.setz(new Float32Array(F));map.triggerRepaint()}}catch{setTimeout(()=>{if(n===seilN)seile()},20000)}}
// ---------- Haeuser im oesterreichischen Stil: Satteldach mit Schnee, Holzgeschoss auf hellem Sockel, Balkon, Fensterlaeden ----------
// Ein Musterhaus aus wenigen Flaechen; Bretter, Fenster, Laeden und Blumen malt der Fragmentshader, jedes Haus bekommt eigene Masse und Farben
const muster=(()=>{const V=[],f=(P,n,u,m)=>{for(const i of[0,1,2,0,2,3])V.push(...P[i],...n,...u[i],m)}; // Ecke: ax,ay (halbe Breite/Laenge), bx,by,bz (Meter), cH,cR (Wand-/Firsthoehe)
 const wand=(a,b,n,m,h0,h1,z0,o)=>f([[...a,n[0]*o,n[1]*o,z0,h0,0],[...b,n[0]*o,n[1]*o,z0,h0,0],[...b,n[0]*o,n[1]*o,0,h1,0],[...a,n[0]*o,n[1]*o,0,h1,0]],n,[[-1,0],[1,0],[1,1],[-1,1]],m);
 for(const[a,b,n,q]of[[[-1,1],[1,1],[0,1,0],0],[[1,-1],[-1,-1],[0,-1,0],0],[[1,1],[1,-1],[1,0,0],.25],[[-1,-1],[-1,1],[-1,0,0],.25]]){wand(a,b,n,0+q,0,.46,-5,0);wand(a,b,n,1+q,.46,1,0,.18)}
 for(const s of[1,-1])f([[-s,s,0,s*.18,0,1,0],[s,s,0,s*.18,0,1,0],[0,s,0,s*.18,0,1,1],[0,s,0,s*.18,0,1,1]],[0,s,0],[[-1,1],[1,1],[0,2],[0,2]],1); // Giebel
 const R=.46,L=Math.hypot(1,R); // Dach: zwei Platten mit Ueberstand, oben Schnee
 for(const s of[1,-1]){const e=(y,d)=>[s,y,s*1.15,y*1.3,-.53+d,1,0],g=(y,d)=>[0,y,0,y*1.3,d,1,1],n=[s*R/L,0,1/L];
  f([e(-1,.62),e(1,.62),g(1,.62),g(-1,.62)],n,[[-1,0],[1,0],[1,1],[-1,1]],2);f([e(-1,0),e(1,0),g(1,0),g(-1,0)],[-n[0],0,-n[2]],[[-1,0],[1,0],[1,1],[-1,1]],3);
  f([e(-1,0),e(1,0),e(1,.62),e(-1,.62)],[s,0,0],[[-1,0],[1,0],[1,1],[-1,1]],4);for(const y of[1,-1])f([e(y,0),g(y,0),g(y,.62),e(y,.62)],[0,y,0],[[-1,0],[1,0],[1,1],[-1,1]],4)}
 const kiste=(ax,ay,x0,x1,y0,y1,z0,z1,cH,cR,m,oben)=>{const p=(x,y,z)=>[ax,ay,x,y,z,cH,cR],u=[[-1,0],[1,0],[1,1],[-1,1]];f([p(x0,y1,z0),p(x1,y1,z0),p(x1,y1,z1),p(x0,y1,z1)],[0,1,0],u,m);f([p(x1,y0,z0),p(x0,y0,z0),p(x0,y0,z1),p(x1,y0,z1)],[0,-1,0],u,m);f([p(x1,y1,z0),p(x1,y0,z0),p(x1,y0,z1),p(x1,y1,z1)],[1,0,0],u,m);f([p(x0,y0,z0),p(x0,y1,z0),p(x0,y1,z1),p(x0,y0,z1)],[-1,0,0],u,m);f([p(x0,y0,z1),p(x1,y0,z1),p(x1,y1,z1),p(x0,y1,z1)],[0,0,1],u,oben)};
 // Balkon ueber die ganze Talseite
 const b=(x,y,z)=>[x,1,x*.05,y,z,.46,0],u=[[-1,0],[1,0],[1,1],[-1,1]];f([b(-1,1.35,-.18),b(1,1.35,-.18),b(1,1.35,1),b(-1,1.35,1)],[0,1,0],u,5);f([b(-1,.1,0),b(1,.1,0),b(1,1.35,0),b(-1,1.35,0)],[0,0,1],u,3);f([b(-1,.1,-.18),b(1,.1,-.18),b(1,1.35,-.18),b(-1,1.35,-.18)],[0,0,-1],u,3);for(const s of[1,-1])f([b(s,.1,-.18),b(s,1.35,-.18),b(s,1.35,1),b(s,.1,1)],[s,0,0],u,5);
 kiste(.42,-.35,-.45,.45,-.45,.45,-1.6,1.3,1,.6,6,2); // Schornstein mit Schneehaube
 const nf=V.length/13;kiste(1,1,2,2.14,2,2.14,0,10,0,0,7,7);f([[1,1,2.14,2.07,7,0,0],[1,1,5.3,2.07,7,0,0],[1,1,5.3,2.07,9.8,0,0],[1,1,2.14,2.07,9.8,0,0]],[0,1,0],u,8);return{d:new Float32Array(V),n:V.length/13,ohne:nf}})();
const huetten={id:'huetten3d',type:'custom',renderingMode:'3d',C:[],
 onAdd(m,gl){this.gl=gl;const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x},P=this.P=gl.createProgram();
  gl.attachShader(P,sh(gl.VERTEX_SHADER,`#version 300 es
in vec2 a;in vec3 b;in vec2 c;in vec3 n;in vec2 u;in float m;in vec3 o;in vec4 k;in vec2 s;uniform mat4 M;uniform float me,he,gs;uniform vec4 li;out vec2 t;out vec3 w;flat out float mm,sd;out float l;out float hh;
void main(){float R=k.x*.46;vec3 p=vec3(a*k.xy+b.xy,b.z+c.x*k.z+c.y*R);p.z*=gs;vec2 d=vec2(sin(k.w),cos(k.w));vec3 q=vec3(p.x*d.y+p.y*d.x,-p.x*d.x+p.y*d.y,p.z),N=vec3(n.x*d.y+n.y*d.x,-n.x*d.x+n.y*d.y,n.z);
q*=me;gl_Position=M*vec4(o+q,1.);vec4 z=M*vec4(o+q+vec3(0.,0.,he*me),1.);if(z.w>0.&&gl_Position.w>0.)gl_Position.z=min(gl_Position.z,z.z/z.w*gl_Position.w);
float br=abs(n.x)>.5?k.y:k.x;t=vec2(u.x*br,p.z);w=vec3(br,k.z,u.y);mm=m;sd=s.x;hh=s.y;l=mix(.78,.58+.5*max(0.,dot(N,li.xyz)),.45+.55*li.w)+.06*N.z;}`));
  gl.attachShader(P,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;in vec2 t;in vec3 w;flat in float mm,sd;in float l;in float hh;uniform vec3 fa;uniform float na;out vec4 o;
float h1(float x){return fract(sin(x*91.7+sd*37.1)*4375.5);}
void main(){int m=int(mm+.01);float px=max(fwidth(t.x),fwidth(t.y)),fein=1.-smoothstep(.12,.5,px);vec3 holz=mix(vec3(.30,.17,.09),mix(vec3(.45,.27,.14),vec3(.36,.29,.23),step(.66,h1(3.))),h1(1.)),c=holz;float an=0.;
if(m==0||m==1){float H=w.y,un=m==0?0.:H*.46;if(m==0){c=mix(vec3(.93,.91,.86),vec3(.90,.84,.72),step(.6,h1(2.)));float st=step(t.y,.7);if(hh>.5||h1(5.)>.75)st=step(t.y,H*.3);vec2 q=vec2(t.x/.7+floor(t.y/.38)*.5,t.y/.38);vec3 stein=vec3(.56,.54,.51)*(.82+.36*h1(floor(q.x)+floor(q.y)*13.));vec2 fq=fract(q);stein=mix(stein,vec3(.72,.70,.66),(1.-step(.08,fq.x)*step(.12,fq.y))*fein);c=mix(c,stein,st);}
 else{float r=t.y/.26;c*=1.-.35*fein*smoothstep(.75,1.,fract(r))+.14*(h1(floor(r))-.5);if(t.y>H)c*=.93;}
 float z=t.y-un,hz=H*(m==0?.46:.54),rh=min(1.35,hz*.52),n=max(1.,floor((w.x*2.-.8)/2.7)),b=(w.x*2.-.6)/n,x=t.x+w.x-.3,i=floor(x/b),fx=(fract(x/b)-.5)*b,mz=hz*.55;bool gb=t.y>H;if(gb){n=1.;i=9.;fx=t.x;mz=hz+.75;rh=.95;}
 bool ja=gb?w.x>3.2:(i>=0.&&i<n);bool tuer=m==0&&!gb&&i==floor(n*.5)&&mm<.2;float hb=tuer?.55:.52,zz=z-mz;if(tuer){zz=z-1.05;rh=2.1;}
 if(ja){float ax=abs(fx),az=abs(zz);vec3 laden=h1(7.)<.45?vec3(.13,.33,.20):h1(7.)<.8?vec3(.60,.12,.10):vec3(.33,.19,.10);
  if(az<rh*.5+.02&&ax>hb+.1&&ax<hb+.62&&!tuer&&!gb)c=laden*(1.-.22*fein*step(.6,fract(zz/.17)));
  if(ax<hb+.1&&az<rh*.5+.1)c=tuer?holz*.7:vec3(.95,.94,.90);
  if(ax<hb&&az<rh*.5){if(tuer)c=laden*.8+.06;else{c=mix(vec3(.20,.27,.34),vec3(.42,.55,.66),clamp(zz/rh+.5+fx*.3,0.,1.));an=step(.35,h1(i*3.+float(m)*17.+t.y*0.+float(gb)*5.));if(ax<.045||abs(zz-rh*.12)<.045)c=mix(c,vec3(.95,.94,.9),fein);}}
  if(m==1&&!gb&&zz<-rh*.5-.02&&zz>-rh*.5-.36&&ax<hb+.05){float q=h1(floor(fx*7.)+floor(zz*8.)*31.+i*5.);c=q<.45?vec3(.80,.12,.14):q<.6?vec3(.95,.55,.62):vec3(.16,.36,.16);an=0.;}}
 c*=mix(1.,.72,smoothstep(w.y*.78,w.y,t.y)*step(t.y,w.y)*step(.2,fract(mm)));}
else if(m==2){c=vec3(.95,.97,1.);}
else if(m==3)c=holz*.62;
else if(m==4)c=w.z<.42?holz*.8:vec3(.93,.96,1.);
else if(m==5){float e=w.z;c=holz*1.12;c*=1.-.45*fein*step(.62,fract(t.x/.32))*step(e,.78)*step(.1,e);if(e>.62&&e<.96){float q=h1(floor(t.x*4.)+floor(e*9.)*17.);if(fract(t.x/2.4+.1)<.8)c=q<.42?vec3(.82,.10,.14):q<.58?vec3(.96,.60,.66):vec3(.15,.37,.16);}}
else if(m==6)c=vec3(.80,.77,.72);
else if(m==7)c=vec3(.88);
else c=abs(w.z-.5)<.167?vec3(.97):vec3(.83,.10,.14);
c*=l;c*=fa;if(an>.5&&na>.02)c=mix(c,vec3(1.,.74,.32),min(1.,na*1.6));o=vec4(c,1.);}`));
  gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P));this.u=Object.fromEntries(['M','me','he','gs','li','fa','na'].map(n=>[n,gl.getUniformLocation(P,n)]));this.q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.q);gl.bufferData(gl.ARRAY_BUFFER,muster.d,gl.STATIC_DRAW);if(this.neu)this.setz(this.neu)},
 // L: [x,y,z, halbe Breite, halbe Laenge, Wandhoehe, Winkel, Zufall, Huette]
 setz(L){this.neu=L;const gl=this.gl;if(!gl)return;for(const c of this.C){gl.deleteVertexArray(c.v);gl.deleteBuffer(c.b)}this.C=[];const T=new Map();for(const e of L){const k=Math.floor(e[0]/3)+'/'+Math.floor(e[1]/3)+'/'+e[8];if(!T.has(k))T.set(k,[]);T.get(k).push(e)}
  for(const E of T.values()){const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);const at=(n,z,s,o,d)=>{const l=gl.getAttribLocation(this.P,n);if(l<0)return;gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,z,gl.FLOAT,false,s,o);gl.vertexAttribDivisor(l,d)};
   gl.bindBuffer(gl.ARRAY_BUFFER,this.q);at('a',2,52,0,0);at('b',3,52,8,0);at('c',2,52,20,0);at('n',3,52,28,0);at('u',2,52,40,0);at('m',1,52,48,0);
   gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(E.flat()),gl.STATIC_DRAW);at('o',3,36,0,1);at('k',4,36,12,1);at('s',2,36,28,1);
   this.C.push({v,b,n:E.length,h:E[0][8],x:E.reduce((s,e)=>s+e[0],0)/E.length,y:E.reduce((s,e)=>s+e[1],0)/E.length,z:E[0][2]})}gl.bindVertexArray(null)},
 render(gl,a){const zo=map.getZoom();if(!this.C.length||zo<12.6)return;const V=a.defaultProjectionData.mainMatrix,E=1/65536,M=this.M??=new Float32Array(16);for(let i=0;i<4;i++){M[i]=V[i]*E;M[4+i]=V[4+i]*E;M[8+i]=V[8+i]*E;M[12+i]=V[i]*SX*E+V[4+i]*SY*E+V[12+i]}
  gl.useProgram(this.P);gl.uniformMatrix4fv(this.u.M,false,M);gl.uniform1f(this.u.me,65536/(40075016.7*COS));gl.uniform1f(this.u.he,Math.max(16,Math.min(60,5*2**(15-zo))));gl.uniform1f(this.u.gs,Math.min(1,(zo-12.6)/.5+.05));gl.uniform4f(this.u.li,...licht.v,licht.k);gl.uniform3f(this.u.fa,...licht.fa);gl.uniform1f(this.u.na,Math.max(0,.93-licht.fa[0])*1.6);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.disable(gl.STENCIL_TEST);
  for(const c of this.C){const w=M[3]*c.x+M[7]*c.y+M[11]*c.z+M[15],x=M[0]*c.x+M[4]*c.y+M[8]*c.z+M[12],y=M[1]*c.x+M[5]*c.y+M[9]*c.z+M[13],r=5*Math.hypot(M[0],M[4])+Math.abs(w)*.1,r2=5*Math.hypot(M[1],M[5])+Math.abs(w)*.1,rw=5*Math.hypot(M[3],M[7]);if(w<-rw||Math.abs(x)>w+rw+r||Math.abs(y)>w+rw+r2)continue;gl.bindVertexArray(c.v);gl.drawArraysInstanced(gl.TRIANGLES,0,c.h?muster.n:muster.ohne,c.n)}gl.bindVertexArray(null)}};
// Kleinstes Rechteck um den Grundriss: Mitte, halbe Seiten, Winkel, Fuellgrad
function rechteck(P){let best=null,fl=0;for(let i=0,j=P.length-1;i<P.length;j=i++)fl+=P[j][0]*P[i][1]-P[i][0]*P[j][1];fl=Math.abs(fl)/2;for(let i=0,j=P.length-1;i<P.length;j=i++){const w=Math.atan2(P[i][1]-P[j][1],P[i][0]-P[j][0]),c=Math.cos(w),s=Math.sin(w);let a=1e9,b=-1e9,d=1e9,e=-1e9;for(const p of P){const u=p[0]*c+p[1]*s,v=-p[0]*s+p[1]*c;a=Math.min(a,u);b=Math.max(b,u);d=Math.min(d,v);e=Math.max(e,v)}const F=(b-a)*(e-d);if(!best||F<best.F){const u=(a+b)/2,v=(d+e)/2;best={F,x:u*c-v*s,y:u*s+v*c,p:(b-a)/2,q:(e-d)/2,w}}}best.voll=fl/(best.F||1);return best}
let hausN=0,hutZahl=-1;async function almhaeuser(){const n=++hausN,me=65536/(40075016.7*COS),L=[],rest=[],Hu=A.huetten().map(h=>{const m=maplibregl.MercatorCoordinate.fromLngLat([h.lo,h.la]);return{x:(m.x*65536-SX)/me,y:(m.y*65536-SY)/me,la:h.la,lo:h.lo,d:45,i:-1}});hutZahl=Hu.length;const K=[];
 for(const g of hausL){if(g.p.length<4)continue;const P=g.p.map(p=>{const m=maplibregl.MercatorCoordinate.fromLngLat([p[1]/1e5,p[0]/1e5]);return[(m.x*65536-SX)/me,(m.y*65536-SY)/me]}),r=rechteck(P),kl=Math.min(r.p,r.q),gr=Math.max(r.p,r.q);if(r.voll<.55||kl<1.4||kl>11||gr>24||gr/kl>3.6||g.h>16){rest.push(g);continue}const i=K.push({...r,h:g.h})-1;for(const h of Hu){const d=Math.max(0,Math.hypot(h.x-r.x,h.y-r.y)-kl);if(d<h.d){h.d=d;h.i=i}}}
 for(const h of Hu)if(h.i<0)K.push({x:h.x,y:h.y,p:5,q:6.5,w:.4,h:0,f:1});else K[h.i].f=1;
 satz('haus',rest.map(g=>({type:'Feature',properties:{h:g.p.length&&Math.max(...g.p.map(p=>p[0]))-Math.min(...g.p.map(p=>p[0]))<5?Math.min(g.h||2.4,3):g.h||5.5},geometry:{type:'Polygon',coordinates:[g.p.map(p=>[p[1]/1e5,p[0]/1e5])]}})));
 const grad=(x,y)=>{const m=new maplibregl.MercatorCoordinate((x*me+SX)/65536,(y*me+SY)/65536).toLngLat();return A.hoeheAn(m.lat,m.lng)};K.sort((a,b)=>Math.floor(a.x/600)-Math.floor(b.x/600)||a.y-b.y);
 try{for(let i=0;i<K.length;i+=40){const T=await Promise.all(K.slice(i,i+40).map(async k=>{const[h,o,w,s,no]=await Promise.all([grad(k.x,k.y),grad(k.x+12,k.y),grad(k.x-12,k.y),grad(k.x,k.y+12),grad(k.x,k.y-12)]);let tx=w-o,ty=no-s; // Giebel und Balkon schauen ins Tal
   let hb=k.p,hl=k.q,a=-k.w;const c=Math.cos(k.w),si=Math.sin(k.w),u=tx*c+ty*si,v=-tx*si+ty*c; // Talrichtung im Grundriss
   const quer=k.p>k.q*1.5?true:k.q>k.p*1.5?false:Math.abs(u)>Math.abs(v);let R=quer?[c,si]:[-si,c];if(quer){hb=k.q;hl=k.p}if(R[0]*tx+R[1]*ty<0)R=[-R[0],-R[1]];const g=1.18,z=Math.abs(Math.sin(k.x*12.9898+k.y*78.233)*43758.5453)%1;hb=Math.max(2.6,hb*g);hl=Math.max(3,hl*g);
   const H=k.h>3?Math.min(12,k.h*.8):hb<3.4?3.6:hb<6?5.2:6.6;return[k.x*me,k.y*me,h*UE*me,hb,hl,H*1.1,Math.atan2(R[0],R[1]),z,k.f?1:0]}));L.push(...T);if(n!==hausN)return}huetten.setz(L);map.triggerRepaint()}catch{setTimeout(()=>{if(n===hausN)almhaeuser()},15000)}}
map.addLayer(wald,'namen');map.addLayer(huetten,'namen');map.addLayer(seil,'namen');const WMAX=1000;let baumSoll=0;let sucht=false,nochmal=false;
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
let pT=0,pZ=0,blockG=0,baumT=0;const pruefBald=ms=>{const z=Date.now()+ms;if(pT&&pZ<=z)return;clearTimeout(pT);pZ=z;pT=setTimeout(pruefen,ms)};
function pruefen(){pT=0;if(aus||document.hidden||map.isMoving()){pruefBald(aus||document.hidden?4000:500);return}let offen=false;
 try{for(const q of['hoehe','winter']){const V=map.style.tileManagers[q]._inViewTiles,L=[];for(const id of V.getAllIds()){const t=V.getTileById(id),{z,x,y}=t.tileID.canonical;if(t.state==='loading'||t.state==='reloading'||t.state==='expired'){offen=true;continue}if(t.state==='errored'||q==='winter'&&veraltet(z,x,y))L.push({z,x,y})}if(L.length){offen=true;map.refreshTiles(q,L)}}}catch{}
 let neuB=false;for(const t of wald.B.values())if(t.leer&&!t.alt&&(t.g||0)<blockG){t.alt=true;neuB=true}if(neuB||!sucht&&wald.B.size<baumSoll&&Date.now()-baumT>8000){baumT=Date.now();baeumeBald()}
 pruefBald(offen?1500:4000)}
let bT=0;const baeumeBald=()=>{if(!bT)bT=setTimeout(()=>{bT=0;baeume()},250)};
let aus=false,hand=0,frei=false,ich=null,spurT=0;
// Ausserhalb der Pisten sanft zurueckholen: nie direkt aus dem Kartenereignis heraus, sonst ruft es sich endlos selbst auf
let klemmT=0;const klemmen=()=>{klemmT=0;if(aus)return;if(map.isMoving()||hand>Date.now()){klemmT=setTimeout(klemmen,250);return}const g=start.grenze,c=map.getCenter(),x=Math.max(g[0],Math.min(g[2],c.lng)),y=Math.max(g[1],Math.min(g[3],c.lat));if(Math.hypot(x-c.lng,y-c.lat)>4e-4)fahr({center:[x,y]},350)};
map.on('moveend',()=>{baeumeBald();pruefBald(200);
 // reicht das Ausduennen der Baeume nicht, wird das Bild etwas groeber gerechnet
 if(wald.max<=22500&&wald.dt>26&&map.getPixelRatio()>1.5&&Date.now()>hand){wald.dt=16;setTimeout(()=>{if(!map.isMoving())map.setPixelRatio(1.5)},300)}if(!klemmT)klemmT=setTimeout(klemmen,250)});
for(const e of['mousedown','touchstart','wheel'])map.getCanvas().addEventListener(e,()=>{fahrtN++;hand=Date.now()+(e==='wheel'?800:1e9)},{passive:true});
for(const e of['mouseup','touchend','touchcancel'])addEventListener(e,()=>{if(hand>Date.now()+5000)hand=Date.now()+900},{passive:true});
map.on('dragstart',e=>{if(e.originalEvent)A.gezogen()});map.on('rotatestart',e=>{if(e.originalEvent)frei=true});
map.on('click',e=>{const q=e.point,hu=map.queryRenderedFeatures([[q.x-12,q.y-4],[q.x+12,q.y+30]],{layers:['huette','hnamen']})[0];if(hu){A.huette(hu.properties.h);return}const f=map.queryRenderedFeatures([[q.x-9,q.y-9],[q.x+9,q.y+9]],{layers:['piste','route','flaeche','lift']})[0];if(!f){A.karteZu();return}A.karte(A.wege()[f.properties.i])});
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
 P('winter','raster-brightness-max',mi(a[1],b[1],t)*(1-.05*kb));P('winter','raster-saturation',-.25*(1-tag)-.12*kb);P('stimmung','background-color',f(2));P('stimmung','background-opacity',mi(a[3],b[3],t)*(g>-3?1-.75*kb:1));
 map.setSky({'sky-color':wo(4,.85),'horizon-color':wo(5,.8),'fog-color':wo(6,.7),'sky-horizon-blend':.7,'horizon-fog-blend':.6,'fog-ground-blend':.75});P('wand','fill-extrusion-color',f(8));P('dach','fill-extrusion-color',f(9));
 map.setLight({anchor:'map',position:[1.4,w&&g>0?(w.az*180/Math.PI+360)%360:305,40],intensity:.4});licht.fa=a[7].map((v,n)=>mi(v,b[7][n],t));if(setzLicht(w)){ganzG=++gen;AK.w.postMessage({art:'neu',g:gen});pruefBald(60)}map.triggerRepaint()}
stimmung(A.licht());
return{map,wald,pfeile,stimmung,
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
 neu(u){gen++;for(const a of[AK,AB])a.w.postMessage({art:'neu',u,g:gen});const b=u&&bloecke.find(b=>b.u===u),m=/fein\/(\d+)\/(\d+)/.exec(u||'');if(b){neues.push({x:b.x,y:b.y,w:b.w,h:b.h,z:GZ,ab:0,g:gen});blockG=gen}else if(m)neues.push({x:+m[1],y:+m[2],w:2,h:2,z:16,ab:15,g:gen});else ganzG=blockG=gen;pruefBald(m?2500:A.vorab&&!u?300:900)},
 an(j){aus=!j;if(j){map.resize();baeume();pruefBald(300)}}}
};
