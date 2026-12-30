// Was ist welches Haus? Nur was in OpenStreetMap steht, zaehlt; Unklares wird als unklar gezeigt.
const GASTRO=/^(restaurant|cafe|bar|fast_food|pub|biergarten)$/;
// Berghuette mit Bewirtung: Lokal eingetragen, Kueche, Oeffnungszeiten, Speisekarte oder ein eindeutiger Name
export function huette(t){
 if(/^(private|no|members)$/.test(t.access||'')||t.reservation==='members_only'||t.self_service==='yes'||t.self_catering==='only'||t.tourism==='wilderness_hut')return'selbst';
 if(GASTRO.test(t.amenity||'')||t.cuisine||t.bar==='yes'||/^(yes|only)$/.test(t.food||t.restaurant||'')||t.opening_hours||t['opening_hours:winter']||t['website:menu']||/restaurant|gasth|wirt(?!schaftsgeb)|stub|jaus|schirm|\bbar\b|bergstation|marend|einkehr|rifugio|ristor|trattoria|osteria|buvette|auberge|cr[êe]perie/i.test(t.name||''))return'alpine_hut';
 return'offen'}
// Skiverleih, Skischule oder Sportgeschaeft; null = gehoert nicht dazu
export function verleih(t){
 const n=t.name||'',sport=t.sport||'',ski=/ski|snowboard/i;if(GASTRO.test(t.amenity||'')||t.disused||t['disused:shop']||t.opening_hours==='closed')return null;
 if(t.amenity==='ski_school'||t.office==='ski_school'||t.amenity==='school'&&ski.test(sport)||/ski-?\s?(und |& |- & )?(snowboard|sport)?-?\s?schul|schischul|ski ?school|[ée]cole.*\bski|scuola.*\bsci\b/i.test(n)&&!t.shop)return'schule';
 if(t.amenity==='ski_rental'||/ski|snowboard/i.test(t.rental||'')||t['service:ski:rental']==='yes'||(t.shop&&/verleih|rent|depot|location|noleggio/i.test(n)&&!/bike|rad/i.test(n)))return'verleih';
 if(/ski-?\s?schul|schischul|ski ?school|[ée]cole.*\bski|scuola.*\bsci\b/i.test(n))return'schule';
 if(t.shop==='ski'||t.shop==='sports'&&(!sport||ski.test(sport)))return'laden';
 return null}
export const NAMEN={verleih:'Skiverleih',schule:'Skischule',laden:'Sportgeschäft'};
// gleiche Betriebe (Gebaeude und Punkt doppelt eingetragen) zusammenlegen
export function ordnen(L){const A=[];for(const v of L){const d=A.find(x=>Math.hypot((x.la-v.la)*111200,(x.lo-v.lo)*75500)<(x.n===v.n?120:x.n===NAMEN[x.a]||v.n===NAMEN[v.a]?25:0));if(!d){A.push({...v});continue}const r={verleih:3,schule:2,laden:1};if(d.n===NAMEN[d.a]&&v.n!==NAMEN[v.a])d.n=v.n;if(r[v.a]>r[d.a]){if(d.n===NAMEN[d.a])d.n=NAMEN[v.a];d.a=v.a}for(const k in v)d[k]??=v[k]}return A}
