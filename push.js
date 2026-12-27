(()=>{
'use strict';
const url='https://j-hush-push.huyvu201226.workers.dev';
const logout=document.getElementById('logoutBtn');if(!logout)return;
const b=document.createElement('button');b.textContent='Thông báo đẩy';b.className='ghost-btn';logout.before(b);
const staff=()=>typeof isStaff==='function'&&isStaff();
const panel=document.createElement('dialog');panel.style.cssText='width:min(420px,90vw);max-height:85vh;overflow:auto;border:1px solid #888;border-radius:16px;padding:20px;background:Canvas;color:CanvasText;box-sizing:border-box;';
panel.innerHTML='<h3>Thông báo đẩy J-HUSH</h3><p id="jhPushStatus" role="status"></p><label>Mã kích hoạt riêng của shop<input type="password" autocomplete="off" style="display:block;width:100%;box-sizing:border-box;margin:8px 0 16px;padding:10px;font-size:16px"></label><div style="display:grid;gap:10px"><button type="button" data-action="register">Bật thông báo đẩy</button><button type="button" data-action="test">Gửi thông báo thử</button><button type="button" data-action="remove">Tắt thông báo</button><button type="button" data-action="close">Đóng</button></div>';
document.body.append(panel);const status=panel.querySelector('p'),input=panel.querySelector('input'),buttons=[...panel.querySelectorAll('button')];buttons.forEach(x=>x.style.cssText='padding:12px;border-radius:10px;border:1px solid #888;font-size:16px;cursor:pointer');
let busy=false,reg=null,key=null,preparing=null;
const supported=()=>isSecureContext&&'Notification'in window&&'PushManager'in window&&'serviceWorker'in navigator;
const standalone=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
const ios=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const show=s=>status.textContent=s;
const timeout=(p,ms)=>{let t;return Promise.race([p,new Promise((_,reject)=>{t=setTimeout(()=>reject(Error('Service Worker chưa sẵn sàng. Hãy mở lại ứng dụng.')),ms)})]).finally(()=>clearTimeout(t));};
async function prepare(){if(preparing)return preparing;preparing=(async()=>{reg=await timeout(navigator.serviceWorker.ready,12000);const r=await fetch(url+'/key',{cache:'no-store'});if(!r.ok)throw Error('Worker /key: HTTP '+r.status);const k=(await r.json()).key;if(typeof k!=='string')throw Error('Worker chưa có khóa VAPID công khai');key=Uint8Array.from(atob(k.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-k.length%4)%4)),c=>c.charCodeAt(0));if(key.length!==65)throw Error('Khóa VAPID không hợp lệ');})();try{await preparing;}finally{preparing=null;}}
function refresh(){b.hidden=!staff();if(!staff()&&panel.open)panel.close();const tab=new URLSearchParams(location.search).get('pushTab');if(staff()&&['remind','history'].includes(tab)){switchTab(tab);const u=new URL(location.href);u.searchParams.delete('pushTab');history.replaceState(null,'',u);}}setInterval(refresh,1500);refresh();
b.onclick=()=>{if(!staff())return;panel.showModal();if(ios()&&!standalone()){show('Hãy mở J-HUSH từ biểu tượng trên màn hình chính iPhone (iOS 16.4 trở lên).');return;}if(!supported()){show('Thiết bị hoặc trình duyệt chưa hỗ trợ Web Push.');return;}show('Quyền thông báo: '+Notification.permission+' — đang chuẩn bị kết nối…');prepare().then(async()=>{const sub=await reg.pushManager.getSubscription();if(panel.open&&!busy)show('Quyền: '+Notification.permission+' | '+(sub?'Có đăng ký trên trình duyệt':'Chưa có đăng ký trên trình duyệt')+'. Nhập mã rồi chọn thao tác.');}).catch(e=>show(e.message));};
panel.addEventListener('close',()=>{input.value='';});
buttons.forEach(btn=>btn.onclick=async()=>{const action=btn.dataset.action;if(action==='close'){if(!busy)panel.close();return;}if(busy||!staff())return;const secret=input.value.trim();if(!secret){show('Vui lòng nhập mã kích hoạt.');return;}if(!supported()||(ios()&&!standalone())){show('Hãy mở ứng dụng PWA đã cài trên màn hình chính.');return;}if(!reg||!key){show('Đang chuẩn bị kết nối. Hãy thử lại sau vài giây.');prepare().catch(e=>show(e.message));return;}busy=true;buttons.forEach(x=>x.disabled=true);try{
if(action==='register'){
// Request permission synchronously in the actual button click, before any await.
let permission=Notification.permission;if(permission==='default')permission=await Notification.requestPermission();if(permission!=='granted')throw Error('Quyền thông báo: '+permission+'. Kiểm tra Cài đặt iPhone > Thông báo > J-HUSH, rồi mở lại ứng dụng.');
}
let sub=await reg.pushManager.getSubscription();if(!sub&&action==='register')sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});if(!sub)throw Error('Chưa có đăng ký thiết bị. Hãy bấm Bật thông báo đẩy trước.');
const r=await fetch(url+'/'+action,{method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify(sub)});if(!r.ok)throw Error(r.status===401?'Mã kích hoạt không đúng (HTTP 401).':'Worker HTTP '+r.status);if(action==='remove')await sub.unsubscribe();show(action==='register'?'J-HUSH: Đăng ký thành công.':action==='test'?'J-HUSH: Đã gửi yêu cầu thông báo thử.':'J-HUSH: Đã tắt thông báo.');
}catch(e){show(e.name==='NotAllowedError'?'iOS từ chối đăng ký Web Push. Kiểm tra quyền và mở lại PWA.':e.message);}finally{busy=false;buttons.forEach(x=>x.disabled=false);}});
// Preserve original logout behavior: unsubscribe on this browser.
logout.addEventListener('click',()=>{navigator.serviceWorker?.getRegistration().then(async r=>{const s=await r?.pushManager?.getSubscription();if(s)await s.unsubscribe();}).catch(()=>{});},true);
})();
