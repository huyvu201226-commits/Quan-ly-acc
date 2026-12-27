/* The existing Kho acc tab owns the three views. All writes still use the
   original forms, stock API and Firestore rules. No data is copied between stores. */
(()=>{
'use strict';
const $=id=>document.getElementById(id), S=StockData;
const parent=$('tab-all'), list=$('khList'), query=$('khQuery'), tabs=[...parent.querySelectorAll('[data-kho]')];
const config={
  classic:{label:'Liên Quân',add:'+ Nhập Liên Quân',hint:'Tìm theo mã, mô tả hoặc giá',empty:'Thêm ảnh một acc, nhập nhiều ảnh hoặc chọn tệp Word.'},
  reg:{label:'Acc REG',add:'+ Nhập REG',hint:'Tìm trang phục, tướng hoặc mã RG',empty:'Chọn một trang phục rồi nhập danh sách tài khoản hoặc tệp Word.'},
  ff:{label:'Free Fire',add:'+ Nhập FF',hint:'Tìm mã JH',empty:'Nhập giá và chọn một hoặc nhiều ảnh cho cùng một acc.'}
};
const state={};
for(const k of Object.keys(config))state[k]={text:'',sold:false,limit:60,chosen:'',show:4};
let key='classic', frame=0;
const active=()=>!parent.classList.contains('hide');
const typeOf=a=>a?._stock?a.type:'classic';
const userReady=()=>key==='classic'?isStaff():isStaff()&&S.can(key);
const page=()=>state[key];
const staffOnly=(id,ok)=>{$(id).hidden=!(isStaff()&&ok);};
const text=(el,value)=>{const v=String(value);if(el.textContent!==v)el.textContent=v;};
const esc=v=>escapeHtml(String(v));
const setCount=(name,value)=>text($('khCount-'+name),value==null?'…':Number(value).toLocaleString('vi-VN'));
function forgetSelection(){
  if(selMode)selSetMode(false);
  kbId=null;
}
function schedule(){
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(()=>{frame=0;if(active())renderAll();});
}
function changeFilter(){
  forgetSelection();page().limit=60;schedule();
}
const pricePanel=$('khPrice');
pricePanel.innerHTML=$('whRange').innerHTML.replaceAll('id="','id="kh-');
pricePanel.querySelector('#kh-whReset').remove();
const prices=Stock.priceSlider('kh-',changeFilter);
function reset(name=key){
  const s=state[name];s.text='';s.chosen='';s.show=4;s.sold=false;s.limit=60;
  if(name==='ff')prices.reset();
  if(name===key)query.value='';
}
function choose(name,{clear=false,draw=true}={}){
  if(!Object.hasOwn(config,name))return;
  if(name!==key||clear)forgetSelection();
  key=name;if(clear)reset(key);
  query.value=page().text;
  if(draw&&active())renderAll();
}
function add(){
  if(!isStaff())return;
  if(key==='classic')openAddModal();
  else if(key==='reg'){
    const hits=filter(rows('reg',page().sold));
    const one=hits.length&&hits.every(a=>skinKey(a)===skinKey(hits[0]));
    const preset=one?fullName(hits[0]):S.match(query.value,1).length?query.value:'';
    Stock.add('reg',[],preset);
  }else Stock.add(key);
}
function added(name,item){
  if(!active())return false;
  choose(name,{clear:true,draw:false});
  if(name==='reg'&&item)selectSkin(item);
  renderAll();
  window.scrollTo({top:0,behavior:'smooth'});
  return true;
}
// Reopen only a failed listener. No write retries and no fallback to another project.
const repair=$('khAccess'), pending=new Set();
let source='',resume='',lastRetry=0;
function displayAccess(){
  const special=key==='ff'||key==='reg';
  const denied=special&&isStaff()&&S.denied(key);
  const checking=special&&pending.has(key)&&!S.connected(key)&&!S.message(key);
  if(special&&(S.connected(key)||S.message(key)))pending.delete(key);
  repair.hidden=!(denied||checking);
  if(repair.hidden){source='';return;}
  if(checking){
    source='';$('khRulesButtons').hidden=true;
    text($('khAccessTitle'),'Đang tải lại kho '+config[key].label+'…');
    text($('khAccessNote'),'');text($('khAccessStep'),'');text($('khAccessStatus'),'');
    return;
  }
  const name=S.project(key),area=key==='ff'?'jh_ff':'jh_reg',ident=key+'|'+name+'|'+S.can(key);
  if(source===ident)return;
  source=ident;
  const hint=window.JH_OWNER_HINTS?.[key];
  const url='https://console.firebase.google.com/project/'+encodeURIComponent(name);
  $('khRulesButtons').hidden=false;
  $('khRulesLink').href=url+'/firestore/databases/-default-/security/rules';
  $('khUsersLink').href=url+'/authentication/users';
  $('khRulesGet').href='./Thiet-lap-Firebase-J-HUSH.html?v=3200#'+key;
  text($('khAccessStatus'),'');
  text($('khAccessTitle'),(key==='reg'?'Firebase 1':'Firebase 2')+' · '+name+' / '+area);
  text($('khAccessNote'),'UID chủ kho dự kiến '+hint.slice(0,4)+'…'+hint.slice(-4)+'. Xác nhận trong mục Xác thực của dự án này.');
  text($('khAccessStep'),'Sao lưu Rules hiện tại rồi chọn Ghép Rules đầy đủ. Sau khi Publish, bấm Kiểm tra lại. Bộ lọc đang dùng sẽ được giữ nguyên.');
}
function renew(k){
  if(!isStaff()||!['reg','ff'].includes(k)||!S.denied(k)||pending.has(k))return;
  pending.add(k);resume='';lastRetry=Date.now();
  S.retry(k);
  if(active())schedule();
}
$('khRetry').onclick=()=>renew(key);
$('khRulesLink').onclick=$('khRulesGet').onclick=()=>{resume=key;};
function resumeAccess(){
  if(!resume||document.hidden||Date.now()-lastRetry<2000)return;
  const k=resume;resume='';renew(k);
}
document.addEventListener('visibilitychange',resumeAccess);
window.addEventListener('focus',resumeAccess);

function copyPanelState(){
  const special=key!=='classic', cfg=config[key], s=page();
  for(const k of ['ff','reg'])if(!S.manages(k))state[k].sold=false;
  tabs.forEach(t=>{
    const picked=t.dataset.kho===key;
    t.setAttribute('aria-selected',String(picked));t.tabIndex=picked?0:-1;
  });
  $('khPanel').setAttribute('aria-labelledby','kh-'+key);
  query.placeholder=key==='reg'&&userReady()?'Tìm trang phục, tướng, mã RG hoặc tên nguồn':cfg.hint;
  query.setAttribute('aria-label','Tìm trong kho '+cfg.label);
  if(query.value!==s.text)query.value=s.text;
  staffOnly('khNew',true);text($('khNew'),cfg.add);
  staffOnly('khWord',true);text($('khWord'),special?'Nhập Word '+(key==='reg'?'REG':'FF'):'Nhập Word');staffOnly('khBulk',!special);
  staffOnly('khLock',special&&!window.jhTrial);
  staffOnly('khPlace',special&&!window.jhTrial);
  if(special&&isStaff()){
    const number=key==='reg'?1:2;
    text($('khTarget'),(S.can(key)?'Đang quản lý':S.connected(key)?'Chỉ xem':'Chưa kết nối')+' · Firebase '+number+' / '+(S.project(key)||'thiếu cấu hình'));
    $('khOld').hidden=!S.can('legacy')&&!!S.legacyStatus();
    text($('khOld'),S.can('legacy')?'Khóa kho cũ':'Mở kho cũ');
    $('khOld').title='REG và FF đã có trong Firebase 1 · '+S.project('legacy');
  }
  text($('khLock'),Stock.lockLabel(key));
  staffOnly('khSold',special&&S.manages(key));text($('khSold'),s.sold?'Còn bán':'Đã bán');
  $('khSold').setAttribute('aria-pressed',String(s.sold));
  pricePanel.hidden=key!=='ff';
  if(key==='ff')prices.size(S.indexed.max);
  $('khError').hidden=!(special&&S.message(key));
  text($('khError'),special?S.message(key):'');
  displayAccess();
}
function rows(name,includeSold=false){
  return name==='classic'?accounts.filter(isLive).sort((a,b)=>b.addedAt-a.addedAt):
    (includeSold?S.indexed.sold:S.indexed)[name];
}
// Suggestions are built from the bundled catalogue and the current Firestore snapshots.
// Typing never issues a Firestore query or sends a search term to a remote service.
const lookup=$('khSkins');
const skinKey=a=>S.resolve(a.hero,a.skin)?.id||S.norm(a.hero+' '+a.skin);
const fullName=x=>x.hero+' '+x.skin;
let cachedRows=null,counts;
function catalogMatches(){
  const s=state.reg,raw=s.text.trim();
  if(key!=='reg')return [];
  const items=rows('reg',s.sold);
  if(items!==cachedRows){
    counts=new Map();cachedRows=items;
    for(const a of items){const id=skinKey(a);counts.set(id,(counts.get(id)||0)+1);}
  }
  if(s.chosen)return [S.catalog.get(s.chosen)].filter(Boolean);
  const all=raw?S.match(raw,Infinity):[...S.catalog.values()].filter(x=>counts.has(x.id)),exact=S.resolve('',raw);
  const inStock=[],empty=[];
  for(const x of all){
    if(counts.has(x.id))inStock.push(x);
    else if(isStaff()&&!s.sold)empty.push(x);
  }
  const found=inStock.concat(empty);
  if(exact&&found.includes(exact))return [exact,...found.filter(x=>x!==exact)];
  return found;
}
function showMatches(){
  const s=state.reg,write=isStaff()&&!s.sold;
  const items=s.text.trim()&&!s.chosen?catalogMatches().filter(x=>!counts.get(x.id)):[];
  lookup.hidden=!items.length;
  if(lookup.hidden){lookup.replaceChildren();lookup._html=null;return;}
  const subtitle='Danh mục · '+items.length.toLocaleString('vi-VN')+' trang phục chưa có acc';
  let html='<div class="kh-skin-head"><strong>'+subtitle+'</strong><span>'+(s.chosen?'Đang lọc theo trang phục':write?'Chọn để lọc hoặc nhập acc':'Chọn để lọc acc')+'</span></div><div class="kh-skin-list">';
  for(const x of items.slice(0,s.show)){
    const n=counts.get(x.id)||0,name=esc(fullName(x));
    const amount=n?(s.sold?'Đã bán ':'Còn ')+n+' acc':S.canRead('reg')?'0 acc':'Chưa có số liệu';
    html+='<div class="kh-skin" data-skin="'+esc(x.id)+'"><button type="button" class="kh-pick" aria-pressed="'+(s.chosen===x.id)+'" aria-label="Lọc '+name+' · '+amount+'">'+
      '<img loading="lazy" decoding="async" referrerpolicy="no-referrer" class="wh-art" alt="" src="'+esc(x.imageUrl)+'">'+
      '<span><small>'+esc(x.hero)+'</small><b>'+esc(x.skin)+'</b></span><em class="'+(n?'available':'')+'">'+amount+'</em></button>'+
      (write?'<button type="button" class="kh-import" aria-label="Nhập acc '+name+'">+ Nhập</button>':'')+'</div>';
  }
  html+='</div>';
  if(items.length>s.show)html+='<button type="button" class="kh-next">Xem thêm '+Math.min(8,items.length-s.show)+' trang phục</button>';
  if(lookup._html!==html){
    const y=lookup.querySelector('.kh-skin-list')?.scrollTop;
    lookup._html=html;lookup.innerHTML=html;
    if(y&&lookup._term===s.text)lookup.querySelector('.kh-skin-list').scrollTop=y;
    lookup._term=s.text;
  }
}
function selectSkin(x){
  const s=state.reg;
  query.value=s.text=fullName(x);s.chosen=x.id;s.show=4;
}
lookup.onclick=e=>{
  const b=e.target.closest('button');if(!b||key!=='reg')return;
  if(b.classList.contains('kh-next')){
    const n=state.reg.show;state.reg.show+=8;showMatches();
    lookup.querySelectorAll('.kh-pick')[n]?.focus();return;
  }
  const x=S.catalog.get(b.closest('[data-skin]')?.dataset.skin);
  if(!x)return;
  if(b.classList.contains('kh-import'))return Stock.add('reg',[],fullName(x));
  selectSkin(x);changeFilter();
};
query.addEventListener('keydown',e=>{
  if(key!=='reg'||e.isComposing)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();clearFilters();return;}
  if(e.key!=='Enter')return;
  e.preventDefault();e.stopPropagation();
  const matches=catalogMatches(),raw=state.reg.text;
  const one=S.resolve('',raw);
  if(one&&matches.includes(one))selectSkin(one);
  else if(matches.length===1&&!S.heroKeys.has(S.norm(raw)))selectSkin(matches[0]);
  else if(matches.length){(list.querySelector('[data-rg-open]')||lookup.querySelector('.kh-pick'))?.focus();}
  changeFilter();
});
function filter(items){
  if(key==='reg'&&page().chosen)return items.filter(a=>skinKey(a)===page().chosen);
  const raw=page().text.trim(),words=S.norm(raw).split(' ').filter(Boolean), price=key==='classic'?S.amount(raw):0;
  if(!raw&&(key!=='ff'||!prices.filtered))return items;
  return items.filter(a=>{
    if(key==='ff'&&!prices.includes(a.amount))return false;
    if(!raw)return true;
    if(key!=='classic')return words.every(w=>a._search.includes(w));
    const label=visiblePrice(a);
    if(price&&price===S.amount(label))return true;
    const hay=S.norm([a.code,isViewer()?'':a.desc,label].join(' '));
    return words.every(w=>hay.includes(w));
  });
}
// Count across all dates and all matching accounts before paginating.
function regBoard(items,limit){
  const s=state.reg,groups=new Map();
  for(const a of items){
    const id=skinKey(a), amount=S.viewerAmount(a);
    if(!groups.has(id))groups.set(id,{skin:S.catalog.get(id)||a,count:0,min:amount,max:amount});
    const g=groups.get(id);g.count++;g.min=Math.min(g.min,amount);g.max=Math.max(g.max,amount);
  }
  const count=n=>(s.sold?'Đã bán ':'Còn ')+n+' acc';
  const more=(n,unit)=>n>0?'<button class="ghost-btn" id="allMoreBtn">Xem thêm '+Math.min(n,60)+' '+unit+' · còn '+n+'</button>':'';
  const selected=s.chosen||(s.text.trim()&&groups.size===1);
  if(!selected){
    let html='<div class="rg-head"><strong>'+groups.size+' trang phục</strong><span>Chọn trang phục để xem từng acc</span></div><div class="rg-tiles">';
    for(const [id,g] of [...groups].slice(0,limit)){
      const x=g.skin,url=S.catalog.get(id)?.imageUrl;
      const initials=x.hero.split(/\s+/).slice(0,2).map(t=>t[0]||"").join("").toUpperCase();
      const art=url?'<img class="wh-art" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+esc(url)+'">':'';
      html+='<button type="button" class="rg-tile" data-rg-open="'+esc(id)+'"><span class="rg-art"><span class="rg-initials" aria-hidden="true">'+esc(initials)+'</span>'+art+
        '<em>'+count(g.count)+'</em></span><span class="rg-name"><small>'+esc(x.hero)+'</small><strong>'+esc(x.skin)+
        '</strong><span>'+S.money(g.min)+(g.max>g.min?' – '+S.money(g.max):'')+'</span></span></button>';
    }
    return html+'</div>'+more(groups.size-limit,'trang phục');
  }
  const x=groups.values().next().value.skin;
  const order=s.order||'new';
  const sorted=order==='new'?items:[...items].sort((a,b)=>(S.viewerAmount(a)-S.viewerAmount(b))*(order==='asc'?1:-1));
  const options=[['new','Mới nhập'],['asc','Giá bán tăng dần'],['desc','Giá bán giảm dần']].map(([v,t])=>'<option value="'+v+'" '+(order===v?'selected':'')+'>'+t+'</option>').join('');
  return '<div class="rg-head"><button id="rgBack">‹ Trang phục</button><div><small>'+esc(x.hero)+'</small><strong>'+esc(x.skin)+'</strong></div><em>'+count(items.length)+'</em>'+
    '<select aria-label="Sắp xếp acc" id="rgOrder">'+options+'</select>'+
    (isStaff()&&!s.sold?'<button id="rgMore">+ Nhập thêm</button>':'')+'</div>'+
    '<div class="grid rg-accounts">'+sorted.slice(0,limit).map(a=>cardHtml(a,'')).join('')+'</div>'+more(items.length-limit,'acc');
}
function grouped(items,limit){
  if(key==='reg')return regBoard(items,limit);
  const groups=new Map();
  for(const a of items){
    const d=dayKey(a.addedAt);
    if(!groups.has(d))groups.set(d,{first:a,count:0,shown:[]});
    const row=groups.get(d);row.count++;
    if(limit>0){row.shown.push(a);limit--;}
  }
  let html='',prev='';
  for(const {first,count,shown} of groups.values()){
    if(!shown.length)break;
    const month=monthKey(first.addedAt);
    if(month!==prev){html+='<div class="month-h">Tháng '+esc(month)+'</div>';prev=month;}
    html+='<div class="day-h">'+esc(dayLabel(first.addedAt))+' · '+count+' acc</div><div class="grid">'+
      shown.map(a=>cardHtml(a,key==='classic'?page().text.trim():'')).join('')+'</div>';
  }
  const more=items.length-page().limit;
  if(more>0)html+='<button class="ghost-btn" id="allMoreBtn">Hiện thêm '+Math.min(more,60)+' acc · còn '+more+'</button>';
  return html;
}
function empty(filtered){
  const cfg=config[key],s=page();
  if(key!=='classic'&&S.message(key)&&!S.canRead(key))return '<div class="kh-blank"><strong>Chưa kết nối được kho</strong></div>';
  if(key==='classic'?!oldLoaded:!S.canRead(key))return '<div class="kh-blank" role="status">Đang tải kho '+cfg.label+'…</div>';
  const title=key==='reg'&&s.chosen&&!s.sold?'Trang phục này đã hết acc sẵn bán':filtered?'Không có acc khớp bộ lọc':s.sold?'Chưa có acc đã bán':'Kho '+cfg.label+' đang trống';
  let action='';
  if(filtered)action='<button type="button" id="khShowAll">Xóa bộ lọc</button>'+
    (key==='reg'&&s.chosen&&isStaff()&&!s.sold?'<button type="button" id="khFirst">+ Nhập thêm</button>':'');
  else if(!s.sold&&isStaff())action='<p>'+cfg.empty+'</p><button type="button" id="khFirst">'+cfg.add+'</button>';
  return '<div class="kh-blank"><strong>'+title+'</strong>'+action+'</div>';
}
function render(){
  if(!active())return;
  copyPanelState();
  const s=page(), cfg=config[key], filtered=!!s.text.trim()||(key==='ff'&&prices.filtered);
  const raw=rows(key,s.sold),items=filter(raw);
  if(key==='reg'&&items.length){lookup.hidden=true;lookup.replaceChildren();lookup._html=null;}
  else showMatches();
  let classicCount=0;
  if(key==='classic')classicCount=raw.length;else for(const a of accounts)if(isLive(a))classicCount++;
  setCount('classic',classicCount||oldLoaded?classicCount:null);
  for(const name of ['reg','ff'])setCount(name,S.canRead(name)?S.indexed[name].length:null);
  text($('khSummary'),cfg.label+' · '+(filtered?items.length+' / '+raw.length:items.length)+' acc'+(s.sold?' đã bán':' còn bán'));
  $('khClear').hidden=!filtered;
  const html=items.length?grouped(items,s.limit):empty(filtered);
  const tiles=key==='reg'&&!html.includes('rg-accounts');
  if(tiles!==!!s.tiles){s.tiles=tiles;if(tiles)forgetSelection();}
  selUpdateUi();
  if(list._html===html)return;
  list._html=html;list.innerHTML=html;
  attachCardEvents(list);
  if(key==='reg'){
    for(const b of list.querySelectorAll('[data-rg-open]'))b.onclick=()=>{
      const id=b.dataset.rgOpen,x=S.catalog.get(id)||items.find(a=>skinKey(a)===id);
      if(!x)return;
      selectSkin({id,hero:x.hero,skin:x.skin});changeFilter();
      query.scrollIntoView({block:'center',behavior:'smooth'});
    };
    if($('rgBack'))$('rgBack').onclick=clearFilters;
    if($('rgOrder'))$('rgOrder').onchange=e=>{s.order=e.target.value;changeFilter();};
    if($('rgMore'))$('rgMore').onclick=()=>Stock.add('reg',[],fullName(items[0]));
  }
  if($('allMoreBtn'))$('allMoreBtn').onclick=()=>{page().limit+=60;renderAll();};
  if($('khFirst'))$('khFirst').onclick=add;
  if($('khShowAll'))$('khShowAll').onclick=clearFilters;
}
function clearFilters(){
  const sold=page().sold;
  reset();page().sold=sold;changeFilter();
}
function reveal(a,day){
  if(!a)return;
  const name=typeOf(a);
  choose(name,{clear:true,draw:false});
  page().sold=!!a.sold&&name!=='classic'&&S.manages(name);
  if(name==='reg'){
    selectSkin({id:skinKey(a),hero:a.hero,skin:a.skin});page().order='new';
    day=null;
  }
  let last=-1;
  rows(name,page().sold).forEach((x,i)=>{if(day?dayKey(x.addedAt)===day:x.id===a.id)last=i;});
  page().limit=Math.max(60,last+1);
  if(active())renderAll();else switchTab('all');
}
tabs.forEach((button,i)=>{
  button.onclick=()=>choose(button.dataset.kho);
  button.onkeydown=e=>{
    const n={ArrowRight:(i+1)%3,ArrowLeft:(i+2)%3,Home:0,End:2}[e.key];
    if(n==null)return;
    e.preventDefault();e.stopPropagation();tabs[n].focus();choose(tabs[n].dataset.kho);
  };
});
query.oninput=()=>{page().text=query.value;page().chosen='';page().show=4;changeFilter();};
$('khNew').onclick=add;
$('khOld').onclick=()=>{if(isStaff())Stock.toggle('legacy');};
$('khWord').onclick=()=>{if(!isStaff())return;if(key==='classic')openWordImportModal();else Stock.word(key);};
$('khBulk').onclick=()=>{if(isStaff()&&key==='classic')openBulkAddModal();};
$('khLock').onclick=()=>{if(isStaff())Stock.toggle(key);};
$('khSold').onclick=()=>{if(S.manages(key)&&key!=='classic'){page().sold=!page().sold;changeFilter();}};
$('khClear').onclick=clearFilters;
document.addEventListener('stock:catalog',()=>{cachedRows=null;if(active()&&key==='reg')schedule();});
document.addEventListener('stock:change',()=>{
  for(const k of ['ff','reg'])if(!S.manages(k))state[k].sold=false;
  if(key==='reg'&&!active()){list.replaceChildren();list._html=null;}
  if(!S.can(key)){
    if(!active()&&key!=='classic'){list.replaceChildren();list._html=null;}
    if(active()&&key!=='classic'&&selMode)forgetSelection();
  }
});
window.Kho={active,canSelect:()=>userReady()&&!page().sold&&!(key==='reg'&&page().tiles),render,choose,add,added,reveal,typeOf,query,get current(){return key;}};
})();
