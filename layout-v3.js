(()=>{
const fab=document.getElementById('addFab'); if(!fab)return;
const menu=document.createElement('div');menu.className='jh-add-menu';menu.hidden=true;menu.setAttribute('aria-label','Cach them ACC');
const actions=[['file-text','Thêm file Word','Đọc và phân tích .docx',()=>openWordImportModal()],['image','Thêm ảnh / dán ảnh','Chọn ảnh hoặc Ctrl+V',()=>openAddModal()],['folder','Thêm nhiều ảnh / thư mục','Nhập hàng loạt',()=>openBulkAddModal()]];
const icons=['<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h6"/>','<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="2"/><path d="m3 17 6-5 4 4 3-3 5 4"/>','<path d="M3 7h7l2 2h9v11H3zM3 7V4h7l2 3"/>'];
function close(){menu.hidden=true;fab.setAttribute('aria-expanded','false');}
function toggle(){if(!isStaff())return;if(!menu.hidden){close();return;}menu.hidden=false;fab.setAttribute('aria-expanded','true');const r=fab.getBoundingClientRect();menu.style.bottom=(innerHeight-r.top+10)+'px';menu.style.right=Math.max(8,innerWidth-r.right)+'px';}
actions.forEach((a,i)=>{const b=document.createElement('button');b.type='button';b.style.setProperty('--i',i);b.innerHTML=`<span class="jh-action-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[i]}</svg></span><span><strong>${a[1]}</strong><small>${a[2]}</small></span>`;b.onclick=()=>{close();if(isStaff())a[3]();};menu.append(b);});
document.body.append(menu);fab.setAttribute('aria-label','Thêm ACC');fab.setAttribute('aria-expanded','false');window.jhToggleAdd=toggle;
document.addEventListener('click',e=>{if(!menu.contains(e.target)&&!fab.contains(e.target))close();});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){close();fab.focus();}});window.addEventListener('resize',close);new MutationObserver(()=>{if(fab.classList.contains('hide'))close();}).observe(fab,{attributes:true,attributeFilter:['class']});
window.jhButtonResult=(b,label)=>{if(!b||!b.isConnected)return;const old=b.textContent;b.textContent='✓ '+label;b.classList.add('jh-success');setTimeout(()=>{if(b.isConnected&&b.classList.contains('jh-success')){b.classList.remove('jh-success');if(b.textContent==='✓ '+label)b.textContent=old;}},1600);};
})();
