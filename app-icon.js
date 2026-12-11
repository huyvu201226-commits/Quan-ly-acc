(()=>{
'use strict';
const base=new URL('./',location.href), cacheName='jhush-custom-icon-v1';
const ref=db.collection(COL.accounts).doc(SITE_DOC);
let current='', loaded=false, applied=null, pending=null, busy=false, status='', serial=Promise.resolve();
const valid=s=>typeof s==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s)&&s.length<300000;
const url=p=>new URL(p,base).href;
async function canvasImage(src,size){const im=new Image();im.src=src;await im.decode();const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');g.fillStyle='#14263b';g.fillRect(0,0,size,size);const n=Math.min(im.width,im.height);g.drawImage(im,(im.width-n)/2,(im.height-n)/2,n,n,0,0,size,size);return c;}
async function apply(src){
 const link=document.querySelector('link[rel="apple-touch-icon"]');
 let fav=document.querySelector('link[data-app-icon]');if(!fav){fav=document.createElement('link');fav.rel='icon';fav.setAttribute('data-app-icon','1');document.head.append(fav);}fav.href=src||url('icon-192.png');
 let style=document.getElementById('appIconBrand');if(!style){style=document.createElement('style');style.id='appIconBrand';document.head.append(style);}style.textContent=src?'html .brand-logo{background-image:url("'+src+'") !important}html #loaderLogo{display:block}':'';
 if(link)link.href=src||url('apple-touch-icon.png');
 if(!('caches' in window))return;
 const c=await caches.open(cacheName);
 if(!src){await c.delete(url('manifest.webmanifest?v=3'));return;}
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(src)))).slice(0,12).map(x=>x.toString(16).padStart(2,'0')).join('');
 const icons=[];
 for(const [size,purpose] of [[192,'any'],[512,'any'],[512,'maskable']]){
 const path=`app-icon-${size}-${purpose}.png?v=${hash}`;const cv=await canvasImage(src,size);const blob=await new Promise(r=>cv.toBlob(r,'image/png'));if(!blob)throw Error('Không tạo được ảnh');await c.put(url(path),new Response(blob,{headers:{'Content-Type':'image/png'}}));icons.push({src:path,sizes:`${size}x${size}`,type:'image/png',purpose});}
 const m={id:'./',name:'J-HUSH | Quản lý ACC',short_name:'J-HUSH',lang:'vi',start_url:'./',scope:'./',display:'standalone',background_color:'#14263b',theme_color:'#14263b',icons};
 await c.put(url('manifest.webmanifest?v=3'),new Response(JSON.stringify(m),{headers:{'Content-Type':'application/manifest+json','Cache-Control':'no-store'}}));
 const keep=new Set(icons.map(i=>url(i.src)));for(const r of await c.keys())if(r.url.includes('/app-icon-')&&!keep.has(r.url))await c.delete(r);
}
function sync(src){serial=serial.catch(()=>{}).then(async()=>{if(applied===src)return;await apply(src);applied=src;}).catch(e=>{applied=null;console.warn('App icon:',e);});}
function receive(s){if(s.metadata.fromCache&&loaded)return;const raw=s.data()?.appIcon;current=valid(raw)?raw:'';loaded=!s.metadata.fromCache;try{if(loaded)localStorage.setItem('jhush-app-icon',current);}catch{}sync(current);render();}
try{const cached=localStorage.getItem('jhush-app-icon');if(valid(cached)){current=cached;sync(current);}}catch{}
async function refresh(){try{receive(await ref.get({source:'server'}));}catch(e){console.warn('App icon offline:',e);}}
function render(){const tab=document.querySelector('#tab-theme .th-wrap');if(!tab||myRole!=='superadmin')return;let box=tab.querySelector('#appIconSettings');if(!box){box=document.createElement('section');box.id='appIconSettings';box.className='th-sec';box.innerHTML='<h4>Biểu tượng ứng dụng</h4><p class="th-sub">Đồng bộ ảnh trên mọi thiết bị khi mở web. Biểu tượng đã cài có thể cần cài lại. Chọn ảnh vuông, chủ thể ở giữa.</p><img alt="Xem trước" style="width:88px;height:88px;object-fit:cover;border-radius:22px;display:block;margin:8px 0"><input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Chọn ảnh ứng dụng"><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="ghost-btn" data-save>Lưu ảnh ứng dụng</button><button type="button" class="ghost-btn" data-reset>Khôi phục mặc định</button></div><p role="status"></p>';tab.prepend(box);box.querySelector('input').onchange=async e=>{const f=e.target.files[0];if(!f||busy)return;busy=true;try{if(f.size>15*1024*1024)throw Error('Ảnh tối đa 15 MB');pending=await ThemeSave.compress(f,{max:512,square:true,type:'image/jpeg',quality:.88,minQ:.55,limit:200000});if(!valid(pending))throw Error('Ảnh không hợp lệ');status='Đã chọn ảnh, bấm Lưu ảnh ứng dụng.';}catch(err){status=err.message;pending=null;}finally{busy=false;render();}};box.querySelector('[data-save]').onclick=()=>{if(pending!==null)save(pending)};box.querySelector('[data-reset]').onclick=()=>{if(confirm('Khôi phục biểu tượng mặc định trên mọi thiết bị?'))save('')};}
 box.querySelector('img').src=(pending??current)||url('icon-maskable-v2.png');box.querySelector('[role=status]').textContent=status;box.querySelector('[data-save]').disabled=busy||pending===null;box.querySelector('[data-reset]').disabled=busy;}
async function save(src){if(busy||myRole!=='superadmin')return;busy=true;status='Đang lưu lên Firebase…';render();try{await ref.set({appIcon:src,settings:true},{merge:true});current=src;pending=null;try{localStorage.setItem('jhush-app-icon',src);}catch{}sync(src);status='Đã lưu trên Firebase.';}catch(e){status='Chưa lưu được: '+e.message;}finally{busy=false;render();}}
ref.onSnapshot(s=>{if(s.metadata.fromCache)return;receive(s);},e=>{status='Không đọc được Firebase: '+e.message;render();});
refresh();window.addEventListener('online',refresh);window.addEventListener('pageshow',e=>{if(e.persisted)refresh();});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refresh();});
const tab=document.getElementById('tab-theme');new MutationObserver(()=>{if(!tab.querySelector('#appIconSettings'))render();}).observe(tab,{childList:true,subtree:true});render();
})();
