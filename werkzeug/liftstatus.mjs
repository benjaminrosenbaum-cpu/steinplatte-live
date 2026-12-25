// Liest den oeffentlichen Liftstatus auf den Seiten der Bergbahnen und schreibt je Skigebiet eine kleine JSON-Datei.
// Stand: 25.12.2026
// Haelt sich an robots.txt jeder Seite, nennt sich beim Abruf mit Namen und fragt jede Seite nur einmal je Lauf ab.
import{hole}from'./robots.mjs';import fs from'node:fs';
export const kennung=n=>n.normalize('NFD').replace(/[^a-z0-9]+/gi,'').toLowerCase();
const entf=s=>s.replace(/&#0?39;|&#x27;|&apos;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&nbsp;|&#160;/g,' ').replace(/&#(\d+);/g,(m,n)=>String.fromCharCode(n)).replace(/&amp;/g,'&');
const text=s=>entf(s.replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ').trim();
const glatt=h=>h.replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/gi,'').replace(/\s+/g,' ').replace(/> </g,'><');
// Zeilenweise: z trennt die Zeilen, n findet den Namen, auf/zu den Zustand; nur/ohne filtern Pisten heraus
const zeilen=o=>h=>{h=glatt(h);if(o.ab){const i=h.search(o.ab);if(i<0)throw new Error('Abschnitt fehlt');h=h.slice(i)}if(o.bis){const i=h.slice(50).search(o.bis);if(i>0)h=h.slice(0,i+50)}
 return h.split(o.z).slice(1).flatMap(r=>{r=r.slice(0,o.max||2500);if((o.nur&&!o.nur.test(r))||(o.ohne&&o.ohne.test(r)))return[];const m=o.n.exec(r);if(!m)return[];const n=text(m[1]),a=o.auf.exec(r)?.index??1e9,b=o.zu.exec(r)?.index??1e9;return n&&n.length<80&&a!==b?[[n,a<b]]:[]})};
// Micado: Status steckt als JSON in der Seite oder kommt aus deren Schnittstelle (1 = offen, 2 = geschlossen)
const micado=h=>{h=h.replace(/\\"/g,'"');return[...h.matchAll(/"status":(\d)\s*,\s*"title":"((?:[^"\\]|\\.)*)"\s*,\s*"type":"([^"]*)"/g)].filter(m=>!/piste|slope|route|toboggan|rodel|track|parking/i.test(m[3])).map(m=>[entf(JSON.parse('"'+m[2]+'"')),m[1]==='1'?true:m[1]==='2'?false:null])};
const hochkoenig=h=>[...h.matchAll(/<script[^>]*application\/json[^>]*>([\s\S]*?)<\/script>/g)].flatMap(m=>{try{return JSON.parse(m[1]).items||[]}catch{return[]}}).filter(x=>x.state!=null&&x.type&&!/piste|slope|route|track/i.test(x.type)).map(x=>[x.title,/^(open|1|true)$/i.test(String(x.state))?true:/^(close|2|false|0)/i.test(String(x.state))?false:null]);
const oetztal=h=>[...entf(h).matchAll(/\{"type":"lift","title":"((?:[^"\\]|\\.)*)","state":"(\w+)"/g)].map(m=>[entf(JSON.parse('"'+m[1]+'"')).replace(/^\d*-?\s?(EUB|SK|SB|KSB|SL|CLD-B)\s/,''),m[2]==='open'?true:m[2]==='closed'?false:null]);
const FA='SkigebieteManager/Micado.SkigebieteManager.Plugin.FacilityApi/ListFacilities.api';
const inpaz=zeilen({z:/(?=<div class="[^"]*facilities-accordion-grid__status)/,n:/<h5 class="mb-0"[^>]*>([^<]*)/,auf:/status-icon--open/,zu:/status-icon--closed?/,nur:/icon-infr-/,max:1600});
const webx=zeilen({z:/<tr\b/,n:/<img[^>]*alt="([^"]+)"/,auf:/fa-check/,zu:/fa-(xmark|times|close)/,nur:/relType/});
const planai=zeilen({z:/table-area__table-row--facilities/,n:/table-area__status-icon[^>]*>(?:<\/span>)([^<]*)/,auf:/indicator--open/,zu:/indicator--clos/});
const punkt=zeilen({z:/<tr\b/,n:/<td[^>]*class="hideOnMobile"[^>]*>([^<]*)/,auf:/tableDot (?!clos)[^"]*"|tableDot"/,zu:/tableDot[^"]*closed/});
export const Q=[
 ['Steinplatte-Winklmoosalm','https://www.steinplatte.tirol/de/liftstatus.html',micado,{'15-EUB Gondelbahn Steinplatte (Waidring)':'Gondelbahn Steinplatte','6-SB Kammerkör':'Kammerkör','8-SB Steinplatte':'Steinplattenbahn','6-SB Bäreck':'Bäreckbahn','8-SB Kapellen':'Kapellenbahn','4-SB Mösern':'Mösernbahn','4-SL Schwarzlofer':'Schwarzloferbahn','4-SB Roßalm (Reit im Winkl)':'Roßalmbahn','Schlepplift-Kurven-Lift (Reit im Winkl)':'Kurvenlift','6-SB Scheibelberg (Reit im Winkl)':'Scheiblbergbahn','8-EUB Winklmoosalmbahn (Reit im Winkl)':'Gondelbahn Seegatterl','6-SB Plattenkogel':'Plattenkogelbahn','Dorflift Waidring':'Dorflift Waidring','Schlepplift Roßalm (Reit im Winkl)':'Roßalmlift'}],
 ['Ski Arlberg','https://www.skiarlberg.at/en/live-info/table/lifts?regionId=3&loadMore=1&orderState=ASC',h=>zeilen({z:/<tr\b/,n:/headers="liveInfoTable-name"[^>]*>([\s\S]*?)<\/td>/,auf:/> ?(open|in operation) ?</i,zu:/> ?(closed|not in operation) ?</i})(JSON.parse(h).html),null,'https://www.skiarlberg.at/de/live-infos/anlagen',{method:'POST',headers:{'X-Requested-With':'XMLHttpRequest',Accept:'application/json'}}],
 ['Ischgl','https://www.ischgl.com/en/winter/silvretta-arena/open-facilities',inpaz],
 [['Kappl','See im Paznaun'],'https://www.kappl.com/de/winter/skigebiet/geoeffnete-anlagen',inpaz],
 ['Galtür','https://www.galtuer.com/de/winter/skigebiet-silvapark/geoeffnete-anlagen',inpaz],
 ['Serfaus-Fiss-Ladis','https://www.serfaus-fiss-ladis.at/en/live-info/skigebietsstatus',zeilen({z:/<tr\b/,n:/<\/td><td[^>]*>([^<]+)/,auf:/>Open</,zu:/>Closed</,nur:/seater|lift|cable|gondola|belt|carpet|railway|tram/i})],
 ['Kaunertaler Gletscher','https://www.kaunertaler-gletscher.at/en/kaunertal-glacier/service-und-informations/opening-hours.html',punkt],
 ['Pitztaler Gletscher','https://www.pitztaler-gletscher.at/statusbericht',h=>punkt(h).filter(([n])=>/^GLE/.test(n)).map(([n,s])=>[n.replace(/^GLE \|\| /,''),s])],
 ['Nauders','https://www.nauders.com/de/Aktuelles/Anlagen-Nauders',zeilen({z:/(?=<td class="w-50")/,n:/<\/td><td[^>]*>([^<]+)/,auf:/status--open/,zu:/status--clos/,nur:/chairlift|lift|gondola|cable|bar|conveyor|rope/i,max:900})],
 ['Hochzeiger','https://www.hochzeiger.com/de/liftstatus-hochzeiger.html',micado],
 ['Seefeld','https://www.seefeld.com/de/rosshuette-skigebietsstatus.html',micado],
 ['Sölden','https://www.soelden.com/en/live-information/status?card=lifts',oetztal],
 ['Obergurgl-Hochgurgl','https://www.obergurgl.com/en/live-information/status?card=lifts',oetztal],
 [['Hochoetz','Kühtai'],'https://www.oetztal.com/en/live-information/status?region=130507&card=lifts',oetztal],
 ['Stubaier Gletscher','https://www.stubaier-gletscher.com/stubai-live/geoeffnete-anlagen/',webx],
 ['Glungezer','https://www.glungezerbahn.at/winter/oeffnungszeiten/',webx],
 ['Bad Kleinkirchheim','https://www.badkleinkirchheim.com/en/skiing-area/slopes-lifts/',webx],
 ['Axamer Lizum','https://www.axamer-lizum.at/winter/skigebiet',zeilen({bis:/PISTEN ÜBERSICHT/i,z:/<li\b/,n:/inline-block[^>]*>([^<]*)/,auf:/>Geöffnet</,zu:/>Geschlossen</,nur:/bahn|lift|express/i})],
 ['Patscherkofel','https://www.patscherkofelbahn.at/live-status/',zeilen({z:/facility-module--wrapper/,n:/facility-module--text[^>]*>([^<]*)/,auf:/>Lift geöffnet/,zu:/>Lift geschlossen/})],
 ['Bergeralm','https://www.bergeralm.net/pisten-und-mehr/',zeilen({ab:/<h3 class="pdsk-h3"[^>]*>Lifte/,bis:/<h3 class="pdsk-h3"/,z:/<li\b/,n:/pdsk-name[^>]*>([^<]*)/,auf:/pdsk-row is-open|>Geöffnet/,zu:/pdsk-row is-clos|>Geschlossen/})],
 ['Zillertal Arena','https://www.zillertalarena.com/winter/skigebiet/lifte-pisten/',zeilen({z:/intermaps-list-skiArea-list__item col/,n:/list__item-name[^>]*>([^<]*)/,auf:/status-open/,zu:/status-clos/,nur:/leitsystem\/(eub|\d+er|schlepp|teller|baby|seil|pendel|kombi|f[^\/"]{0,8}rderband)/i,ohne:/item-difficulty/})],
 ['Ski Juwel Alpbachtal Wildschönau','https://www.skijuwel.com/en/winter/lifts-and-pistes',zeilen({z:/<tr class="table__item/,n:/font-extra-bold[^>]*>([^<]*)/,auf:/table__status--open/,zu:/table__status--clos/,nur:/icon-(tbar|gondola|chair|cable|lift|carpet|rope|belt|drag|magic)[^"]*/})],
 ['SkiWelt Wilder Kaiser-Brixental',`https://www.skiwelt.at/webapi/micadoweb?api=${FA}&client=https://sgm.skiwelt.at&extensions=o&lang=de&region=skiwelt&season=winter&type=lift`,micado,null,'https://www.skiwelt.at/de/liftstatus.html'],
 ['Kitzbühel',`https://www.kitzski.at/webapi/micadoweb?api=${FA}&client=https://sgm.kitzski.at&extensions=o&lang=de&region=kitzski&season=winter&type=lift`,micado],
 ['St. Johann in Tirol',`https://www.bergbahnen-stjohann.at/${FA}?client=http://sgm.bergbahnen-stjohann.at/&extensions=o&lang=de&region=stjohann&season=winter&type=lift`,micado],
 ['Damüls-Mellau',`https://www.damuels-mellau.at/${FA}?client=http://ski.damuels-mellau.at/&extensions=o&lang=de&region=damuels-mellau&season=winter&type=lift`,micado],
 ['Saalbach Hinterglemm Leogang Fieberbrunn','https://www.saalbach.com/en/live-info/lifts-and-pistes',h=>glatt(h).split(/(?=info-row--head )/).slice(1).filter(b=>/^info-row--head [^"]*head-lift/.test(b)).flatMap(b=>zeilen({z:/<div class="info-row fz20/,n:/<span class="fz16[^>]*>[^<]*<\/span>([^<]*)/,auf:/state-open/,zu:/state-close/,max:700})(b))],
 ['Schmittenhöhe Zell am See','https://www.schmitten.at/de/Winter-Bergerlebnis/Skifahren/Geoeffnete-Anlagen-und-Pisten',zeilen({z:/<tr\b/,n:/<\/td><td[^>]*>([^<]*)/,auf:/status-offen/,zu:/status-(geschlossen|zu|clos)/,nur:/anlagen-icon-container/})],
 ['Kitzsteinhorn-Maiskogel','https://www.kitzsteinhorn.at/de/winter/informationen/pistenplan-oeffnungszeiten',zeilen({z:/live-status__table-row--6/,n:/<\/span><\/div><div[^>]*>([^<]*)/,auf:/status status-2\b/,zu:/status status-(1|3|0)\b/,nur:/title="[^"]*(bahn|lift|teppich)/i,max:900})],
 ['Hochkönig','https://www.hochkoenig.at/en/winter/ski-area/cable-cars-live.html',hochkoenig],
 [['Gastein','Dorfgastein-Großarl','Sportgastein'],'https://www.skigastein.com/lifte-pisten-winter/',zeilen({z:/<tr\b/,n:/<td>([^<]{3,})<\/td>/,auf:/class="openlifts/,zu:/class="closedlifts/,nur:/lifticon/})],
 [['Snow Space Salzburg','Zauchensee-Flachauwinkl'],'https://www.snow-space.com/openlifts',zeilen({z:/lift-table-row/,n:/<div class="col-(?:md-)?5[^>]*>([^<]*)/,auf:/lift-status--open/,zu:/lift-status--clos/,ohne:/slope-type/,max:1500})],
 ['Obertauern','https://www.obertauern.com/liftanlagen.html',zeilen({z:/od-obertauerndaten-row/,n:/class="liftname"[^>]*><b>([^<]*)/,auf:/Images\/1\.gif/,zu:/Images\/[02-7]\.gif/,nur:/liftstatus/,ohne:/Fussg|Talfahrt|Nachtski|Guten Morgen|<b> ?[^<]* - /})],
 ['Katschberg-Aineck','https://www.katschi.at/live-vom-berg',zeilen({z:/class="liftout/,n:/liftname[^>]*><span[^>]*>([^<]*)/,auf:/liftstatus offen/,zu:/liftstatus (geschlossen|zu|closed)/})],
 ['Schladming-Dachstein 4 Berge',['planai_resort_6324','hochwurzen_resort_6325','hauser-kaibling_resort_6323','reiteralm_resort_6326'].map(x=>'https://www.planai.at/en/info-service/mountain-report/'+x),planai],
 ['Tauplitz','https://www.dietauplitz.com/de/ski/geoeffnete-pisten-und-lifte.php',zeilen({z:/<tr class="lifte-tabelle-zeile/,n:/class="name"[^>]*><span[^>]*>([^<]*)/,auf:/class="status open/,zu:/class="status clos/})],
 ['Planneralm','https://www.planneralm.at/de/page/31/betriebszeiten',zeilen({bis:/pisten-container/,z:/(?=<div class="icon">)/,n:/anlage-item-name[^>]*><b>([^<]*)/,auf:/alt="offen"/,zu:/alt="(geschlossen|zu)"/})],
 ['Stuhleck','https://www.stuhleck.com/de/skiregion/aktuell/sesselbahnen-and-lifte',zeilen({z:/class="sr-only"/,n:/line-clamp-1[^>]*>([^<]*)/,auf:/aria-label="Lift (geöffnet|offen)/,zu:/aria-label="Lift geschlossen/})],
 ['Turracher Höhe','https://www.turracherhoehe.at/de/winter/bahnen-und-pisten',zeilen({z:/<tr\b/,n:/class="status [^>]*><\/span><span[^>]*>([^<]*)/,auf:/status opened/,zu:/status closed/,nur:/class="lift"/,ohne:/Seetaxi|Schneezeit/})],
 ['Nassfeld','https://www.nassfeld.at/de/Winter-World/Sun-Ski-World/Skigebiet-Nassfeld/Anlagen',zeilen({z:/<tr\b/,n:/<td>\d*[a-z]?<\/td><td>([^<]*)/,auf:/status-open/,zu:/status-closed/,nur:/lift-icon/})],
 [['Lienz Zettersfeld','Lienz Hochstein'],'https://www.lienzer-bergbahnen.at/liftstatus-betriebszeiten/',zeilen({z:/class="lift-card /,n:/card-name[^>]*>([^<]*)/,auf:/^open|data-status="open/,zu:/^clos|data-status="clos/})],
 ['Silvretta Montafon','https://www.silvretta-montafon.at/en/info-service/lift-info',zeilen({z:/<tr\b/,n:/<td class="strong[^>]*>([^<]*)/,auf:/is-open/,zu:/is-clos/,nur:/\b(Bahn|Lift|Förderband)\b/,ohne:/class="difficulty|rodelbahn/i})],
 ['Brandnertal','https://www.brandnertal.at/brandnertal/de/services/winterbericht',zeilen({z:/accordion--status-item lift/,n:/<strong[^>]*>([^<]*)/,auf:/status-icon open/,zu:/status-icon clos/})],
 ['Kleinwalsertal','https://www.ok-bergbahnen.com/en/info-service/anlagen-pistenstatus/',h=>glatt(h).split(/okb-status__panel-title/).slice(1).filter(b=>/^[^>]*> ?lifts/i.test(b)).flatMap(zeilen({z:/okb-status__panel-row/,n:/panel-name[^>]*>([^<]*)/,auf:/>open</,zu:/>closed</}))],
 ['Mönichkirchen-Mariensee','https://www.erlebnisalm.com/liftstatus-schneehoehen',zeilen({z:/winterDataTable__row/,n:/<\/div><div class="cell[^>]*>([^<]*)/,auf:/status-icon--open/,zu:/status-icon--clos/,ohne:/class="difficulty/})]];
// Was auf den Seiten zwischen den Liften steht, aber keiner ist
const KEIN=/rodel|\bpark\b|snowpark|funpark(?!lift)|absolut park|halfpipe|\bstash\b|\brun\b|fun ?run|speed ?(course|strecke|check)|skimovie|strecke|zeitmess|\brace\b|race (track|area|cross)|\btour|piste|abfahrt|route|tubing|winterwelt|restaurant|intersport|hütte|hüsli|stoba|stöbli|kiosk|\bbar\b|\barea\b|cross|weltcup express|base$/i;
export function lesen(q,h){const M=new Map();for(const[n,s]of q[2](h)){if(KEIN.test(n)&&!/lift|\bbahn|jet\b|express|shuttle/i.test(n.replace(/weltcup express|rodelbahn|sommerrodelbahn osttirodler/i,'')))continue;const k=q[3]?.[n]||n;if(s!=null)M.set(k,M.has(k)&&M.get(k)!==s?null:s)}return Object.fromEntries([...M].filter(x=>x[1]!==null))} // gleicher Name, verschiedener Zustand: weglassen
if(process.argv[1]?.endsWith('liftstatus.mjs')){const ziel=process.argv[2]||'ausgabe';fs.mkdirSync(ziel,{recursive:true});const stand=new Date().toISOString(),U={stand,gebiete:{}};let W=[...Q];const F=[],runde=()=>Promise.all([1,2,3,4].map(async()=>{for(let q;q=W.shift();){const namen=[].concat(q[0]);try{let L={};for(const u of[].concat(q[1]))Object.assign(L,lesen(q,await hole(u,q[5])));const n=Object.keys(L).length,a=Object.values(L).filter(Boolean).length;if(n<2)throw new Error('nur '+n+' Lifte erkannt');
   for(const g of namen){fs.writeFileSync(`${ziel}/${kennung(g)}.json`,JSON.stringify({stand,quelle:new URL([].concat(q[1])[0]).origin,seite:q[4]||/ListFacilities/.test([].concat(q[1])[0])?new URL([].concat(q[1])[0]).origin:[].concat(q[1])[0],...(namen.length>1?{geteilt:1}:{}),lifte:L}));U.gebiete[kennung(g)]=[a,n]}console.log('ok',namen[0],a+'/'+n)}catch(e){if(/erreichbar|fetch failed|aborted|timeout/i.test(e.message))F.push(q);console.log('FEHLT',namen[0],e.message,e.cause?.code||'')}}}));
 await runde();for(const p of[20]){if(!F.length)break;await new Promise(o=>setTimeout(o,p*1000));W=F.splice(0);await runde()}
 fs.writeFileSync(ziel+'/uebersicht.json',JSON.stringify(U));console.log(Object.keys(U.gebiete).length+' Gebiete');if(!Object.keys(U.gebiete).length)process.exit(1)}
