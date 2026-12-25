import net from'node:net';net.setDefaultAutoSelectFamilyAttemptTimeout(3000);
// robots.txt lesen und einhalten: laengste passende Regel gewinnt, bei Gleichstand "Allow"
export const AGENT='SkikarteLive/1.0 (private Skikarte; https://github.com/benjaminrosenbaum-cpu/steinplatte-live)';
const merk=new Map();
const holeText=async u=>{for(let v=0;;v++)try{const r=await fetch(u,{headers:{'User-Agent':AGENT},signal:AbortSignal.timeout(20000)});return{s:r.status,t:r.ok?await r.text():''}}catch(e){if(v>1)throw e;await new Promise(o=>setTimeout(o,3000))}};
function regeln(t){const G=[];let g=null,zu=true;for(let z of t.split(/\r?\n/)){z=z.replace(/#.*/,'').trim();const m=/^([\w-]+)\s*:\s*(.*)$/.exec(z);if(!m)continue;const k=m[1].toLowerCase(),v=m[2].trim();
  if(k==='user-agent'){if(zu){g={a:[],r:[]};G.push(g);zu=false}g.a.push(v.toLowerCase())}else if(g&&(k==='allow'||k==='disallow')){zu=true;if(v)g.r.push([k==='allow',v])}else zu=true}
 const eig=G.filter(x=>x.a.some(a=>a!=='*'&&'skikartelive'.includes(a)));return(eig.length?eig:G.filter(x=>x.a.includes('*'))).flatMap(x=>x.r)}
export async function erlaubt(url){const u=new URL(url);if(!merk.has(u.origin))merk.set(u.origin,holeText(u.origin+'/robots.txt').then(({s,t})=>s>=500?null:s>=400?[]:regeln(t)).catch(e=>'x'+(e.cause?.code||e.message)));
 const R=await merk.get(u.origin);if(typeof R==='string')merk.delete(u.origin);if(typeof R==='string')throw new Error('nicht erreichbar '+R);if(!R)return false;const p=u.pathname+u.search;let best=[-1,true];
 for(const[ja,m]of R){const re=new RegExp('^'+m.replace(/[.+?^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*').replace(/\\\$$/,'$'));if(re.test(p)&&(m.length>best[0]||(m.length===best[0]&&ja)))best=[m.length,ja]}return best[1]}
export async function hole(url,opt={}){if(!await erlaubt(url))throw new Error('robots.txt verbietet '+url);const r=await fetch(url,{method:opt.method||'GET',headers:{'User-Agent':AGENT,'Accept-Language':'de',...opt.headers},signal:AbortSignal.timeout(25000)});if(!r.ok)throw new Error('HTTP '+r.status);if(r.url!==url&&new URL(r.url).origin!==new URL(url).origin&&!await erlaubt(r.url))throw new Error('robots.txt verbietet '+r.url);return r.text()}
