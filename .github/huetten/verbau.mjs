// Lawinenverbauungen aus OpenStreetMap: s Schneebruecke/Stuetzwerk, f Verwehungszaun, w Mauer, d Damm. Tunnel, Galerien und Sprenganlagen bleiben weg.
export const FRAGE='[out:json][timeout:170][bbox:45.8,5.8,48.0,16.6];(way["man_made"~"^(avalanche_protection|avalanche_barrier|avalanche_dam|snow_fence)$"];way["barrier"~"^(avalanche_protection|avalanche_barrier|snow_fence)$"];way["natural"="avalanche_dam"];way["fence"="avalanche"];way["fence:function"="avalanche"];way["fence_type"~"^(avalanche|snow_fence)$"];way["avalanche_protection"];way["avalanche_protector"];way["avalanche_barrier"];);out tags geom;';
export function art(t){const a=t.avalanche_protection||t.avalanche_protector||'',m=t.man_made||'',b=t.barrier||'';
 if(t.tunnel||t.highway||t.railway||t.building||/ga[sz]|shed|open|gallery/.test(a)||/pipeline|storage_tank|monitoring/.test(m))return null;
 if(t.natural==='avalanche_dam'||/^(avalanche_dam|embankment|dyke)$/.test(m)||/^(dam|mound|berm|avalanche_dam)$/.test(a))return'd';
 const st=t.material||'',zaun=m==='snow_fence'||b==='snow_fence'||t.fence_type==='snow_fence'||a==='snow_fence';if(!zaun&&!/metal|steel|wood/.test(st)&&(a==='wall'||/^(wall|retaining_wall)$/.test(b)||/^(concrete|stone)$/.test(st)))return'w';
 if(a==='snow_bridge'||t.avalanche_barrier==='snow_bridge')return's';
 if(zaun&&!/metal|steel/.test(st))return'f';
 return's'}
// Je Eintrag [Art, Breite, Laenge, danach Schritte] in Hunderttausendstel Grad (rund 1 m)
export function verbau(E,b){const V=[];for(const e of E){const t=art(e.tags||{}),P=(e.geometry||[]).filter(Boolean);if(!t||P.length<2||!P.some(p=>p.lat>=b[0]&&p.lat<=b[2]&&p.lon>=b[1]&&p.lon<=b[3]))continue;const z=[t];let y=0,x=0;for(const p of P){const v=Math.round(p.lat*1e5),u=Math.round(p.lon*1e5);if(z.length>1&&v===y&&u===x)continue;z.push(v-y,u-x);y=v;x=u}if(z.length>4)V.push(z)}return V}
