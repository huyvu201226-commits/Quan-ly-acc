const CACHE='jhush-public-shell-v33-smart-icon';
const ASSETS=['./manifest.webmanifest?v=32','./icon-192.png','./icon-512.png','./icon-maskable-v2.png','./apple-touch-icon.png','./pwa.css?v=1','./pwa.js?v=1','./offline.html'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('jhush-public-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
const ICON_BASE='https://j-hush-push.huyvu201226.workers.dev/app-icon/';
async function dynamicManifest(r){
 const c=await caches.open(CACHE);const fallback=async()=>await c.match(r)||await c.match(new URL('./manifest.webmanifest?v=32',self.registration.scope).href)||fetch(r);
 try{const response=await fetch(r,{cache:'no-store'});if(!response.ok)throw Error('manifest');const m=await response.json();const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),8000);let meta;try{const res=await fetch(ICON_BASE+'meta',{cache:'no-store',signal:ctrl.signal});if(!res.ok)throw Error('meta');meta=await res.json()}finally{clearTimeout(timer)}
 if(typeof meta.version!=='string'||! /^(default|[a-f0-9-]{36})$/i.test(meta.version))throw Error('version');
 m.icons=m.icons.map(i=>({...i,src:i.src.split('?')[0]+'?v='+encodeURIComponent(meta.version)}));const out=new Response(JSON.stringify(m),{headers:{'Content-Type':'application/manifest+json','Cache-Control':'no-cache'}});await c.put(r,out.clone());return out;
 }catch{return fallback()}
}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;const u=new URL(r.url);if(u.pathname===new URL('./manifest.webmanifest',self.registration.scope).pathname){e.respondWith(dynamicManifest(r));return}if(r.mode==='navigate'){e.respondWith(fetch(r).catch(()=>caches.match(new URL('./offline.html',self.registration.scope).href)));return}if(!ASSETS.some(a=>new URL(a,self.registration.scope).href===r.url))return;e.respondWith(fetch(r).catch(()=>caches.match(r)));});
self.addEventListener('push',e=>{let p={};try{p=e.data.json()}catch{}e.waitUntil(self.registration.showNotification(p.title||'J-HUSH',{body:p.body||'Co thong bao moi',icon:'https://j-hush-push.huyvu201226.workers.dev/app-icon/192.png',badge:'./icon-192.png',data:{tab:p.tab==='history'?'history':'remind'}}));});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=new URL('./',self.registration.scope);u.searchParams.set('pushTab',e.notification.data?.tab||'remind');e.waitUntil(self.clients.openWindow(u.href));});
