(()=>{
'use strict';
const base=new URL('./',location.href), cacheName='jhush-custom-icon-v1', manifest='manifest.webmanifest?v=3';
const ref=db.collection(COL.accounts).doc(SITE_DOC);
const url=p=>new URL(p,base).href;
const valid=s=>typeof s==='string'&&s.length<=200000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
let latest=null, applied=null, serial=Promise.resolve();
async function apply(src){
 const apple=document.querySelector('link[rel="apple-touch-icon"]');
 if(apple)apple.href=src||url('apple-touch-icon.png');
 if(!('caches' in window))return;
 const c=await caches.open(cacheName);
 if(!src){await c.delete(url(manifest));return;}
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(src)))).slice(0,12).map(x=>x.toString(16).padStart(2,'0')).join('');
 const im=new Image();im.src=src;await im.decode();
 const icons=[];
 for(const [size,purpose] of [[192,'any'],[512,'any'],[512,'maskable']]){
  const cv=document.createElement('canvas');cv.width=cv.height=size;const g=cv.getContext('2d');g.fillStyle='#14263b';g.fillRect(0,0,size,size);const n=Math.min(im.width,im.height);g.drawImage(im,(im.width-n)/2,(im.height-n)/2,n,n,0,0,size,size);
  const path=`app-icon-${size}-${purpose}.png?v=${hash}`;const blob=await new Promise(r=>cv.toBlob(r,'image/png'));if(!blob)throw Error('Không tạo được ảnh');await c.put(url(path),new Response(blob,{headers:{'Content-Type':'image/png'}}));icons.push({src:path,sizes:`${size}x${size}`,type:'image/png',purpose});
 }
 const m={id:'./',name:'J-HUSH | Quản lý ACC',short_name:'J-HUSH',lang:'vi',start_url:'./',scope:'./',display:'standalone',background_color:'#14263b',theme_color:'#14263b',icons};
 await c.put(url(manifest),new Response(JSON.stringify(m),{headers:{'Content-Type':'application/manifest+json','Cache-Control':'no-store'}}));
 const keep=new Set(icons.map(i=>url(i.src)));for(const r of await c.keys())if(r.url.includes('/app-icon-')&&!keep.has(r.url))await c.delete(r);
}
function sync(src){latest=src;serial=serial.catch(()=>{}).then(async()=>{if(latest!==src||applied===src)return;await apply(src);applied=src;}).catch(e=>{applied=null;console.warn('App icon:',e);});}
function receive(s){if(s.metadata.fromCache||s.metadata.hasPendingWrites)return;const raw=s.data()?.theme?.logo;sync(valid(raw)?raw:'');}
try{const raw=JSON.parse(localStorage.getItem('acc_theme_v1')||'null')?.logo;if(valid(raw))sync(raw);}catch{}
async function refresh(){try{receive(await ref.get({source:'server'}));}catch(e){console.warn('App icon offline:',e);}}
ref.onSnapshot({includeMetadataChanges:true},receive,e=>console.warn('App icon Firebase:',e));
refresh();window.addEventListener('online',refresh);window.addEventListener('pageshow',refresh);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refresh();});
})();
