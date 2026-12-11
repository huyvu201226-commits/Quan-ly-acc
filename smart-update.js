(()=>{
'use strict';
const base='https://j-hush-push.huyvu201226.workers.dev/app-icon/';
const key='jh_icon_applied_v33';
let applied=null,pending=null,checking=false,updating=false;
const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
const write=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};
applied=read(key)||read('jh_icon_server_version');
const valid=v=>typeof v==='string'&&/^(default|[a-f0-9-]{36})$/i.test(v);
const get=async()=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(base+'meta',{cache:'no-store',signal:c.signal});if(!r.ok)throw Error('HTTP '+r.status);const j=await r.json();if(!valid(j.version))throw Error('Phiên bản không hợp lệ');return j.version}finally{clearTimeout(t)}};
const dialog=document.createElement('dialog');dialog.style.cssText='width:min(90vw,420px);border:1px solid #8192a5;border-radius:20px;padding:24px;background:#14263b;color:#fff;box-shadow:0 16px 60px #0008';dialog.innerHTML='<h2>Có biểu tượng ứng dụng mới</h2><p>J-HUSH cần cập nhật ảnh ứng dụng. Dữ liệu và thông báo được giữ nguyên.</p><p role="status" aria-live="polite"></p><button type="button" style="width:100%;padding:14px;border:0;border-radius:12px;background:#087fa1;color:white;font-weight:bold">Cập nhật ngay</button><p style="font-size:12px">Biểu tượng màn hình chính do Android/iOS quản lý; có thể vẫn cần cài lại nếu hệ điều hành chưa đổi ảnh.</p>';document.body.append(dialog);
const button=dialog.querySelector('button'),status=dialog.querySelector('[role=status]');
dialog.addEventListener('cancel',e=>e.preventDefault());
function show(v){pending=v;if(!dialog.open)dialog.showModal()}
async function check(){if(checking||updating||document.hidden)return;checking=true;try{const v=await get();if(!applied){applied=v;write(key,v)}else if(v!==applied)show(v);else if(dialog.open){pending=null;dialog.close()}}catch(e){console.warn('Smart update:',e)}finally{checking=false}}
async function warm(v){const reg=await navigator.serviceWorker?.getRegistration();if(reg)await reg.update().catch(()=>{});const urls=['192','512','maskable','apple'].map(k=>base+k+'.png?v='+encodeURIComponent(v));await Promise.all(urls.map(async u=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);try{const r=await fetch(u,{cache:'reload',signal:c.signal});if(!r.ok||!r.headers.get('content-type')?.startsWith('image/'))throw Error('Không tải được ảnh');await r.blob()}finally{clearTimeout(t)}}));}
button.onclick=async()=>{if(updating||!pending)return;updating=true;button.disabled=true;status.textContent='Đang tải ảnh mới…';try{const v=await get();await warm(v);if(await get()!==v)throw Error('Có phiên bản mới hơn, hãy thử lại');if(!write(key,v))throw Error('Không lưu được phiên bản trên thiết bị');applied=v;write('jh_icon_server_version',v);location.reload()}catch(e){status.textContent='Chưa cập nhật: '+e.message;button.disabled=false;updating=false}};
window.addEventListener('jh-icon-saved',()=>check());window.addEventListener('online',check);window.addEventListener('pageshow',check);document.addEventListener('visibilitychange',check);setInterval(check,60000);check();
})();
