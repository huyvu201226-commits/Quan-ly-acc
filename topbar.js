/* Bottom Bar motion adapted from user-provided DesignBookmark example.
   Spring integration is demand-driven; no autoplay or global theme changes. */
function initTopbar(){
'use strict';
const bar=document.getElementById('topbar'), btn=document.getElementById('menuBtn'), panel=document.getElementById('tbPanel');
if(!bar||!btn||!panel)return;
bar.classList.add('jh-fixed-motion');
const nav=bar.querySelector('nav'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
let collapsed=false, raf=0,last=0;
const S=(x,k=340,c=28)=>({x,v:0,t:x,k,c});
const step=(s,dt)=>{s.v+=(-s.k*(s.x-s.t)-s.c*s.v)*dt;s.x+=s.v*dt;};
const x=S(0),w=S(0),p=S(1,520,14);let selected=null;
const hl=document.createElement('span');hl.className='jh-nav-highlight';hl.setAttribute('aria-hidden','true');nav.prepend(hl);
function frame(now){raf=0;const dt=Math.min((now-last)/1000,1/30);last=now;for(let i=0;i<4;i++)for(const s of [x,w,p])step(s,dt/4);hl.style.transform=`translateX(${x.x}px)`;hl.style.width=Math.max(0,w.x)+'px';const icon=selected?.querySelector('svg');if(icon)icon.style.transform=`scale(${p.x})`;if([x,w,p].some(s=>Math.abs(s.x-s.t)>.03||Math.abs(s.v)>.03))raf=requestAnimationFrame(frame);else if(icon)icon.style.transform='';}
function sync(){const active=nav.querySelector(':scope > button[data-tab].active:not(.hide)');if(!active||collapsed||!active.offsetWidth){hl.hidden=true;return;}hl.hidden=false;const changed=selected!==active;if(changed&&selected){const old=selected.querySelector('svg');if(old)old.style.transform='';}selected=active;x.t=active.offsetLeft;w.t=active.offsetWidth;if(changed){p.x=.72;p.v=6;}if(reduced.matches||matchMedia("(max-width:760px)").matches||!w.x){x.x=x.t;w.x=w.t;p.x=1;p.v=0;}if(reduced.matches||matchMedia("(max-width:760px)").matches){hl.style.transform=`translateX(${x.t}px)`;hl.style.width=w.t+'px';return;}if(!raf){last=performance.now();raf=requestAnimationFrame(frame);}}
function set(v){collapsed=v;bar.classList.toggle('jh-collapsed',v);panel.inert=v;btn.setAttribute('aria-expanded',String(!v));btn.setAttribute('aria-label',v?'Mo rong thanh dieu huong':'Thu gon thanh dieu huong');if(v&&panel.contains(document.activeElement))btn.focus();sync();}
btn.addEventListener('click',()=>set(!collapsed));
new MutationObserver(sync).observe(nav,{subtree:true,attributes:true,attributeFilter:['class'],childList:true});
if(window.ResizeObserver)new ResizeObserver(sync).observe(nav);else addEventListener('resize',sync);
set(false);requestAnimationFrame(sync);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initTopbar);else initTopbar();

/* Primary navigation never overflows into a menu. Only secondary tools move. */
function initResponsiveOverflow(){
 const bar=document.getElementById('topbar'), group=bar?.querySelector('.tb-tools'); if(!group)return;
 const items=[...group.children];
 const more=document.createElement('button');more.type='button';more.className='jh-more';more.textContent='⋯';more.hidden=true;more.setAttribute('aria-label','Thêm công cụ');more.setAttribute('aria-expanded','false');
 const menu=document.createElement('div');menu.className='jh-overflow';menu.id='jh-tools-overflow';menu.hidden=true;more.setAttribute('aria-controls',menu.id);group.append(more,menu);
 let pending=0,open=false;
 function close(){open=false;menu.hidden=true;more.setAttribute('aria-expanded','false');}
 more.addEventListener('click',()=>{open=!open;menu.hidden=!open;more.setAttribute('aria-expanded',String(open));});
 document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target)&&!more.contains(e.target))close();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){close();more.focus();}});
 menu.addEventListener('click',e=>{if(e.target.closest('#logoutBtn'))close();});
 function layout(){pending=0;if(!bar.offsetWidth||bar.classList.contains('jh-collapsed')){close();return;}
   const focus=document.activeElement;
   for(const el of items)group.insertBefore(el,more);
   more.hidden=true;
   const visible=items.filter(el=>getComputedStyle(el).display!=='none');
   const gap=parseFloat(getComputedStyle(group).columnGap)||0;
   const width=el=>el.getBoundingClientRect().width;
   const available=group.clientWidth;
   let total=visible.reduce((n,el)=>n+width(el),0)+Math.max(0,visible.length-1)*gap;
   if(total>available+.5){more.hidden=false;total+=width(more)+gap;
     for(let j=visible.length-1;j>=0&&total>available+.5;j--){const el=visible[j];total-=width(el)+gap;menu.prepend(el);}
   }
   if(more.hidden)close();else menu.hidden=!open;
   if(items.some(el=>el.contains(focus))&&document.activeElement!==focus){if(menu.contains(focus)&&!open)more.focus({preventScroll:true});else focus.focus({preventScroll:true});}
 }
 function schedule(){if(!pending)pending=requestAnimationFrame(layout);}
 new MutationObserver(schedule).observe(bar,{subtree:true,attributes:true,attributeFilter:['class','data-badge'],characterData:true});
 if(window.ResizeObserver){const ro=new ResizeObserver(schedule);ro.observe(bar);ro.observe(group);}
 addEventListener('resize',schedule,{passive:true});document.fonts?.ready.then(schedule);schedule();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initResponsiveOverflow);else initResponsiveOverflow();
function syncHeaderSpace(){const bar=document.getElementById('topbar');if(!bar)return;const sync=()=>{if(bar.offsetHeight)document.documentElement.style.setProperty('--jh-header-space',Math.ceil(bar.getBoundingClientRect().bottom+12)+'px');};if(window.ResizeObserver)new ResizeObserver(sync).observe(bar);addEventListener('resize',sync,{passive:true});sync();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',syncHeaderSpace);else syncHeaderSpace();
