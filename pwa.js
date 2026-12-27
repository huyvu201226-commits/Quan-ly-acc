(()=>{
 let promptEvent=null;
 const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 const ios=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const button=document.createElement('button');button.type='button';button.className='jh-install';button.textContent='Cài ứng dụng';
 const dialog=document.createElement('dialog');dialog.className='jh-install-dialog';dialog.innerHTML='<h2>Cài J-HUSH</h2><p></p><button type="button">Đóng</button>';document.body.append(dialog);dialog.querySelector('button').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 function refresh(){button.hidden=installed()}
 button.onclick=async()=>{if(promptEvent){const e=promptEvent;promptEvent=null;try{await e.prompt();await e.userChoice;}catch{}refresh();return}dialog.querySelector('p').textContent=ios()?'Mở trang bằng Safari, bấm Chia sẻ, chọn Thêm vào màn hình chính, bật Mở dưới dạng ứng dụng web nếu có, rồi bấm Thêm.':'Mở menu Chrome hoặc Edge, chọn Cài đặt ứng dụng hoặc Thêm vào màn hình chính. Nếu không có tùy chọn, hãy tải lại trang qua HTTPS.';dialog.showModal()};
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;refresh()});window.addEventListener('appinstalled',()=>{promptEvent=null;button.hidden=true});matchMedia('(display-mode: standalone)').addEventListener?.('change',refresh);
 const login=document.querySelector('#loginBtn');if(login){login.after(button)}
 const side=document.querySelector('.studio-side');if(side){const b=button.cloneNode(true);b.onclick=()=>button.click();side.append(b);const sync=()=>b.hidden=button.hidden;new MutationObserver(sync).observe(button,{attributes:true,attributeFilter:['hidden']});sync()}
 refresh();
 if('serviceWorker' in navigator&&window.isSecureContext){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('PWA:',e)),{once:true})}
})();
