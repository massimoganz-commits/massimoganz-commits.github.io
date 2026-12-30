const APP='differenziata',PUB=["manifest.webmanifest","icon-192.png","icon-512.png","icon-512-maskable.png"],C='serr-'+APP;let mappa=null;
const te=new TextDecoder(),TIPI={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',webp:'image/webp',mp3:'audio/mpeg',ogg:'audio/ogg',woff2:'font/woff2',wasm:'application/wasm',txt:'text/plain; charset=utf-8'};
const CASA=new URL('../',self.registration.scope).href;
const db=()=>new Promise((s,n)=>{const r=indexedDB.open('serratura',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>s(r.result);r.onerror=()=>n(r.error)});
const op=async(m,f)=>{const d=await db();try{return await new Promise((s,n)=>{const r=f(d.transaction('k',m).objectStore('k'));r.onsuccess=()=>s(r.result);r.onerror=()=>n(r.error)})}finally{d.close()}};
const chiave=()=>op('readonly',o=>o.get('k'));
const url=p=>new URL(p,self.registration.scope).href;
const apri=async(k,b)=>crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12));
async function prendi(n){const c=await caches.open(C),h=await c.match(url('d/'+n));if(h)return h.arrayBuffer();const r=await fetch(url('d/'+n));if(!r.ok)throw Error('rete '+r.status);await c.put(url('d/'+n),r.clone());return r.arrayBuffer()}
async function leggiMappa(k,nuova){if(mappa&&!nuova)return mappa;const c=await caches.open(C);let b;
 try{const r=await fetch(url('d/m'),{cache:'no-cache'});if(!r.ok)throw 0;await c.put(url('d/m'),r.clone());b=await r.arrayBuffer()}catch(e){const r=await c.match(url('d/m'));if(!r)throw Error('rete');b=await r.arrayBuffer()}
 return mappa=JSON.parse(te.decode(await apri(k,b)))}
async function scorta(){try{const c=await caches.open(C),buoni=new Set(Object.values(mappa).map(v=>url('d/'+v[0])).concat(url('d/m'),PUB.map(url),url('accesso')));for(const r of await c.keys())if(!buoni.has(r.url))await c.delete(r);
 for(const[p,[n,l]]of Object.entries(mappa))if(l<3e6&&!/\.mp3$/.test(p))await prendi(n).catch(()=>{})}catch(e){}}
async function accesso(q){const c=await caches.open(C);try{const r=await fetch(q.url.split(/[?#]/)[0],{cache:'no-cache'});if(r.ok)c.put(url('accesso'),r.clone());return r}catch(e){return(await c.match(url('accesso')))||Response.error()}}
async function servi(e){const q=e.request,u=new URL(q.url);const fuori=!q.url.startsWith(self.registration.scope);let p=fuori?'../'+decodeURIComponent(u.pathname.slice(new URL(CASA).pathname.length)):decodeURIComponent(u.pathname.slice(new URL(self.registration.scope).pathname.length));if(p===''||p.endsWith('/'))p+='index.html';
 if(/^d\//.test(p)||p==='../serratura.bin')return fetch(q);
 if(PUB.includes(p)){const c=await caches.open(C);try{const r=await fetch(q);if(r.status===200)c.put(url(p),r.clone());return r}catch(x){return(await c.match(url(p)))||Response.error()}}
 const nav=q.mode==='navigate';
 if(nav&&u.searchParams.has('esci')){await op('readwrite',o=>o.delete('k'));mappa=null;return accesso(q)}
 const k=await chiave();if(!k)return fuori?fetch(q):nav?accesso(q):new Response('',{status:403});
 let m;try{m=await leggiMappa(k,nav)}catch(x){if(x.name==='OperationError'){await op('readwrite',o=>o.delete('k'));mappa=null}return nav?accesso(q):Response.error()}
 if(!m[p])return fuori?fetch(q):new Response('',{status:404});
 if(nav)e.waitUntil(scorta());
 const b=await apri(k,await prendi(m[p][0])),h={'content-type':TIPI[p.split('.').pop().toLowerCase()]||'application/octet-stream','accept-ranges':'bytes','cache-control':'no-store'};
 const g=/^bytes=(\d+)-(\d*)$/.exec(q.headers.get('range')||'');if(g){const a=+g[1],z=Math.min(g[2]?+g[2]:b.byteLength-1,b.byteLength-1);if(a<=z)return new Response(b.slice(a,z+1),{status:206,headers:{...h,'content-range':`bytes ${a}-${z}/${b.byteLength}`}})}
 return new Response(b,{headers:h})}
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(l=>l.length?l[0].focus():self.clients.openWindow('./')))});
async function mappe(q){const c=await caches.open('serr-mappe'),h=await c.match(q);if(h)return h;const r=await fetch(q);if(r.ok||r.type==='opaque'){await c.put(q,r.clone());const k=await c.keys();if(k.length>2600)for(const x of k.slice(0,200))await c.delete(x)}return r}
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;const u=new URL(q.url);if(/(^|\.)(tile\.openstreetmap\.org|cloudfront\.net)$/.test(u.hostname))return e.respondWith(mappe(q));if(q.url.startsWith(CASA))e.respondWith(servi(e).catch(()=>Response.error()))});
