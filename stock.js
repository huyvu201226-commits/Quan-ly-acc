/* J-HUSH | REG & Free Fire */
(() => {
'use strict';
const S=StockData, $=id=>document.getElementById(id), esc=v=>escapeHtml(String(v??''));
function toast(title,message='',error=false){
  document.querySelectorAll('.wh-toast').forEach(el=>el.remove());
  const t=showToast({title,message,variant:error?'error':''});
  t.classList.add('wh-toast');
  if(!error){clearTimeout(t._toastTimer);t._toastTimer=setTimeout(()=>removeToast(t),2300);}
}
const error=e=>toast('Chưa hoàn tất',S.errorText(e),true);
const display=(el,on)=>{el.hidden=!on;};
const label={classic:'Liên Quân',reg:'Acc REG',ff:'Free Fire'};
let showRange=true,scope='classic',soldOnly=false,limit=36,homePrices,started=false,frame;
function priceCaption(a){
  if(!isStaff()||!S.can(a))return '';
  if(a.type==='reg'||a.type==='ff'){
    const line=(title,v,kind='')=>'<span class="'+kind+'"><span>'+title+'</span><strong>'+esc(v)+'</strong></span>';
    const cost=a.sourcePrice==null?'Chưa nhập':S.money(a.sourcePrice);
    return '<span class="rg-prices">'+(a.type==='reg'?line('Nguồn',a.supplier||'Chưa nhập','rg-supplier')+
      line('Giá nguồn',cost):'')+line('Giá gốc',a.price)+
      line('Tăng thêm'+(a.markupStatus==='pending'?' · chờ duyệt':''),'+'+S.money(a.markup||0))+
      line('Giá bán',S.money(S.viewerAmount(a)),'rg-sale')+'</span>';
  }
  return '';
}
const visible=()=>document.querySelector('#tab-home:not(.hide)');
function modal(title,body,width=680){
  const ov=document.createElement('div'),back=document.activeElement;
  ov.className='overlay wh-overlay';
  ov.innerHTML='<section class="modal wh-modal" role="dialog" aria-modal="true" style="max-width:'+width+'px"><div class="wh-heading"><h3>'+esc(title)+'</h3><button class="wh-close" aria-label="Đóng">✕</button></div>'+body+'<div class="wh-error" role="alert"></div></section>';
  const q=s=>ov.querySelector(s),exit=[];
  function close(){
    if(ov.busy||!ov.isConnected)return;
    exit.forEach(fn=>fn());ov.remove();document.removeEventListener('keydown',keys);
    if(back?.isConnected)back.focus({preventScroll:true});
  }
  function keys(e){
    if([...document.querySelectorAll('.overlay')].at(-1)!==ov)return;
    if(e.key==='Escape'){e.preventDefault();close();}
    if(e.key==='Tab'){
      const focus=[...ov.querySelectorAll('button:not(:disabled), input,select,textarea,a[href],summary')].filter(b=>b.offsetWidth);
      if(!focus.length)return;
      const first=focus[0],last=focus.at(-1);
      if(e.shiftKey&&document.activeElement===first){last.focus();e.preventDefault();}
      else if(!e.shiftKey&&document.activeElement===last){first.focus();e.preventDefault();}
    }
  }
  document.body.append(ov);q('.wh-close').onclick=close;
  document.addEventListener('keydown',keys);q('.wh-close').focus();
  const err=msg=>{q('.wh-error').textContent=msg;if(msg)q('.wh-error').scrollIntoView({block:'nearest'});};
  async function run(btn,work){
    if(ov.busy)return;err('');ov.busy=true;
    const text=btn.textContent;btn.disabled=true;btn.textContent='Đang xử lý…';
    const region=q('section');region.inert=true;
    try{const done=await work();ov.busy=false;if(done===true)close();}
    catch(e){err(S.errorText(e));}
    finally{ov.busy=false;region.inert=false;btn.disabled=false;btn.textContent=text;}
  }
  return {ov,q,close,run,err,exit};
}
function closeOnLock(m,scope){
  const check=()=>{if(!isStaff()||!S.can(scope)){m.ov.hidden=true;m.ov.busy=false;m.close();}};
  document.addEventListener('stock:change',check);
  m.exit.push(()=>document.removeEventListener('stock:change',check));
}
function toggle(type){
  if(!isStaff())return;
  if(type!=='legacy'&&both())return Promise.all(pair.map(k=>S.lock(k))).catch(error);
  if(S.can(type))return S.lock(type).catch(error);
  unlock(null,type);
}
function guards(){
  document.querySelectorAll('.wh-guard').forEach(el=>{
    el.replaceChildren();
    if(!isStaff())return;
    for(const k of ['reg','ff','legacy']){
      if(S.can(k)||(k==='legacy'&&S.legacyStatus())||(k==='ff'&&bothClosed())||(k!=='legacy'&&opening))continue;
      const b=document.createElement('button');b.type='button';
      b.textContent=k==='reg'&&bothClosed()?'Mở quản lý REG và FF':k==='reg'?'Mở quản lý REG':k==='ff'?'Mở quản lý FF':'Mở kho cũ';
      b.onclick=()=>unlock(null,k);el.append(b);
    }
  });
}
// Use the same controls at the entrance and when reopening a manually locked pair.
const pair=['reg','ff'];
const rememberField='<label class="wh-check"><input type="checkbox" data-remember checked> Tự mở lại trên máy riêng</label>';
function pairFields(root,entrance){
  const field=(key,title)=>'<div class="wh-login-group" data-login="'+key+'">'+
    '<b>'+title+'</b><input aria-label="Email '+title+'" type="email" required autocomplete="section-'+key+' username" placeholder="Email Firebase" autocapitalize="off" spellcheck="false">'+
    '<input aria-label="Mật khẩu '+title+'" type="password" required autocomplete="section-'+key+' current-password" placeholder="Mật khẩu Firebase"></div>';
  root.innerHTML='<div class="wh-pair-fields">'+field('reg','Tài khoản dùng chung')+
    (entrance?'<label class="wh-check"><input type="checkbox" data-reuse> Dùng mật khẩu quản trị ở trên</label>':'')+
    '<label class="wh-check"><input type="checkbox" data-split> Dùng tài khoản riêng cho Free Fire</label>'+
    field('ff','Free Fire')+rememberField+
    '<small>REG · '+esc(S.project('reg'))+'<br>FF · '+esc(S.project('ff'))+'</small></div>';
  const q=s=>root.querySelector(s),split=q('[data-split]'),reuse=q('[data-reuse]');
  const email=k=>q('[data-login="'+k+'"] [type=email]');
  const pass=k=>q('[data-login="'+k+'"] [type=password]');
  const update=()=>{
    q('[data-login=reg] b').textContent=split.checked?'Acc REG':'Tài khoản dùng chung';
    pass('reg').disabled=pass('reg').hidden=!!reuse?.checked;
    if(pass('reg').disabled)pass('reg').value='';
    q('[data-login=ff]').hidden=pass('ff').disabled=email('ff').disabled=!split.checked;
    if(split.checked&&!email('ff').value)email('ff').value=email('reg').value;
    if(!split.checked)pass('ff').value='';
  };
  if(reuse)reuse.onchange=update;
  split.onchange=update;update();
  const clear=()=>{for(const k of pair)pass(k).value='';};
  function read(){
    if(entrance&&(!front.open||(!email('reg').value&&!pass('reg').value&&!reuse.checked&&!split.checked)))return null;
    if(entrance&&!$('loginPass').value){
      $('loginError').textContent='Nhập mật khẩu quản trị để mở hai kho.';$('loginPass').focus();return false;
    }
    for(const el of root.querySelectorAll('input:enabled'))if(!el.reportValidity())return false;
    const reg={email:email('reg').value.trim(),password:reuse?.checked?$('loginPass').value:pass('reg').value};
    const ff=split.checked?{email:email('ff').value.trim(),password:pass('ff').value}:reg;
    return {reg,ff,remember:q('[data-remember]').checked};
  }
  return {read,clear,focus:()=>email('reg').focus()};
}
const front=$('whFirst');
const entrance=pairFields($('whFields'),true);
let folded=false;
front.querySelector('summary').addEventListener('click',()=>{folded=front.open;});
function showLoginFields(){
  if(!folded&&$('loginPass').value)front.open=true;
}
$('loginPass').addEventListener('input',showLoginFields);
$('loginPass').addEventListener('change',showLoginFields);
window.addEventListener('pageshow',showLoginFields);
showLoginFields();
$('whFields').addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('loginBtn').click();}
});
let opening=null;
const both=()=>pair.every(k=>S.can(k));
const bothClosed=()=>pair.every(k=>!S.can(k));
function lockLabel(k){
  if(opening&&!S.can(k))return 'Đang kiểm tra…';
  if(both())return 'Khóa 2 kho';
  return S.can(k)?'Khóa kho':bothClosed()?'Mở 2 kho':'Mở quản lý';
}
async function authorizePair(credentials){
  const expected=pair.map(k=>!!credentials||localStorage.getItem(k==='reg'?'acc_wh_reg1':'acc_wh_ff2')===warehouseLogin);
  const results=await Promise.allSettled(pair.map(k=>credentials?
    S.unlock(credentials[k].email,credentials[k].password,k,credentials.remember):S.restore(k)));
  return results.map((result,i)=>({key:pair[i],opened:S.can(pair[i]),expected:expected[i],error:result.reason}));
}
function reportPair(rows,announce=false){
  if(leavingApp)return;
  const bad=rows.filter(r=>r.error||(!r.opened&&r.expected));
  if(!bad.length){
    if(announce&&both())toast('Đã mở quản lý REG và Free Fire');
    return;
  }
  const failed=bad[0].key;
  const message=bad.map(r=>label[r.key]+' · '+(r.error?S.errorText(r.error):'Cần đăng nhập lại.')).join('\n');
  showToast({title:bothClosed()?'Chưa mở được quản lý':'Đã mở '+label[rows.find(r=>r.opened).key],
    message:message+' Bấm để kiểm tra.',variant:'error',sticky:true,
    onClick:()=>{if(!leavingApp&&!S.can(failed))unlock(null,failed);}});
}
function openManagement(credentials=null,fresh=false){
  if(!isStaff()||window.jhTrial||leavingApp||opening||!warehouseLogin)return;
  const previous=localStorage.getItem('acc_wh_prompt')===warehouseLogin;
  localStorage.setItem('acc_wh_prompt',warehouseLogin);
  const saved=pair.some(k=>localStorage.getItem(k==='reg'?'acc_wh_reg1':'acc_wh_ff2')===warehouseLogin);
  if(!credentials&&!saved){
    // Existing V3.2.0 logins have not had an opportunity to link Firebase yet.
    if(!fresh&&!previous&&bothClosed()&&!document.querySelector('.overlay'))pairDialog(null,'reg');
    return;
  }
  opening=authorizePair(credentials).then(rows=>{
    if(!leavingApp&&isStaff())reportPair(rows,!!credentials);
  }).catch(error).finally(()=>{
    opening=null;
    if(!leavingApp){guards();renderHome();renderAll();}
  });
  guards();renderHome();renderAll();
}
function pairDialog(after,kind){
  if(document.getElementById('whPairForm'))return;
  const m=modal('Mở quản lý 2 kho','<form id="whPairForm" class="wh-auth"><div id="whPairFields"></div>'+
    '<button type="submit" class="wh-primary">Mở cả 2 kho</button>'+
    '<small>Dùng đăng nhập riêng để kiểm tra quyền hoặc đặt lại mật khẩu.</small>'+
    '<div class="wh-auth-buttons"><button type="button" data-only="reg">Chỉ mở REG</button>'+
    '<button type="button" data-only="ff">Chỉ mở Free Fire</button></div></form>',456);
  const controls=pairFields(m.q('#whPairFields'),false);
  m.exit.push(controls.clear);controls.focus();
  for(const k of pair)m.q('[data-only="'+k+'"]').onclick=()=>{
    m.close();singleLogin(k===kind?after:null,k);
  };
  m.q('form').onsubmit=e=>{
    e.preventDefault();const input=controls.read();if(!input)return;
    controls.clear();
    m.run(m.q('.wh-primary'),async()=>{
      const rows=await authorizePair(input);
      if(leavingApp)return true;
      if(bothClosed()){
        m.err(rows.map(r=>label[r.key]+' · '+(r.error?S.errorText(r.error):'Cần đăng nhập lại.')).join(' '));
        return false;
      }
      reportPair(rows,true);
      if(after&&S.can(kind))setTimeout(()=>{if(S.can(kind)&&!leavingApp)after();},0);
      return true;
    });
  };
}
function unlock(after,target='reg'){
  if(!isStaff()||leavingApp)return;
  if(S.can(target))return after?.();
  const kind=typeof target==='string'?target:target._origin==='reg1'?'reg':target._origin==='ff2'?'ff':'legacy';
  if(kind!=='legacy'&&opening){
    if(after)opening.then(()=>{if(!leavingApp&&!document.querySelector('.overlay'))unlock(after,target);});
    return;
  }
  if(kind!=='legacy'&&bothClosed())return pairDialog(after,kind);
  singleLogin(after,target);
}
document.addEventListener('stock:revoked',e=>toast('Đã khóa '+e.detail,'Kiểm tra quyền Firebase trước khi mở lại.',true));
function singleLogin(after,target='reg'){
  if(!isStaff())return;
  if(S.can(target))return after?.();
  const project=S.project(target);
  const kind=typeof target==='string'?target:target._origin==='reg1'?'reg':target._origin==='ff2'?'ff':'legacy';
  const reg=kind==='reg',legacy=kind==='legacy',name=reg?'REG':legacy?'kho cũ':'Free Fire';
  if(!project){error(Error('Thiếu cấu hình Firebase trong firebase-config.js.'));return;}
  const setup='./Thiet-lap-Firebase-J-HUSH.html?v=3200#'+kind;
  const adminURL='https://console.firebase.google.com/project/'+encodeURIComponent(project);
  const m=modal('Mở quản lý '+name,`
    <div class="wh-auth">
      <p class="wh-project">Firebase ${kind==='ff'?2:1} · <strong>${esc(project)}</strong></p>
      <p>Dùng tài khoản trong Firebase Authentication của dự án này. Mật khẩu quản trị V3.1 chỉ dùng ở màn hình đầu.</p>
      <form>
        <label>Email quản lý<input type="email" required autocomplete="username" spellcheck="false" autocapitalize="off"></label>
        <label>Mật khẩu Firebase<input type="password" required autocomplete="current-password"></label>
        ${legacy?'':rememberField}
        <div class="wh-auth-buttons"><button id="whResetAsk" type="button">Quên mật khẩu?</button><button type="submit" class="wh-primary">Mở quản lý</button></div>
      </form>
      <div id="whAccessInfo" hidden>
        <p id="whAccessText" role="alert"></p>
        <div id="whUIDRow" hidden><label>UID đã xác thực<input readonly id="whCurrentUID"></label><button type="button" id="whUIDCopy">Chép UID</button></div>
        <div id="regAccess" hidden>
          <p id="regUIDState"></p>
          <a id="regSetup" href="${setup}" target="_blank" rel="noopener noreferrer">Ghép Rules đầy đủ ↗</a>
          <a href="${adminURL}/firestore/databases/-default-/security/rules" target="_blank" rel="noopener noreferrer">Mở Rules trên Firebase ↗</a>
        </div>
      </div>
      <div id="whResetPane" hidden><p id="whResetSummary"></p><button id="whResetConfirm" type="button">Gửi email đặt lại</button> <button id="whResetCancel" type="button">Hủy</button></div>
      <p id="whResetStatus" role="status"></p>
      <details id="whSetup"><summary>Hướng dẫn cho chủ kho</summary>
        <ol>
          <li>Bật <a href="${adminURL}/authentication/providers" target="_blank" rel="noopener noreferrer">Email/Password</a> ở Sign-in method.</li>
          <li>Mở <a href="${adminURL}/authentication/users" target="_blank" rel="noopener noreferrer">Users</a>. Nếu chưa có tài khoản, bấm Add user rồi sao chép User UID.</li>
          <li>Dùng <a href="${setup}" target="_blank" rel="noopener noreferrer">công cụ tạo Rules</a> để cấp quyền đúng UID trong <a href="${adminURL}/firestore/databases/-default-/security/rules" target="_blank" rel="noopener noreferrer">Firestore Rules</a>. Giữ quy tắc của kho cũ.</li>
        </ol>
      </details>
      <small>${legacy?'Kho cũ khóa lại khi tải lại trang.':'Chọn Thoát để kết thúc các phiên quản lý.'}</small>
    </div>`,485);
  const q=m.q,email=q('[type=email]'),pw=q('[type=password]'),panel=q('#whAccessInfo'),reset=q('#whResetPane'),status=q('#whResetStatus');
  let resetTarget='';
  const hideReset=()=>{reset.hidden=true;resetTarget='';};
  const clearInfo=()=>{panel.hidden=true;q('#regAccess').hidden=true;q('#whCurrentUID').value='';q('#whUIDRow').hidden=true;q('#whAccessText').textContent='';status.textContent='';};
  const explain=err=>{
    panel.hidden=false;
    q('#whAccessText').textContent=err.verifiedUID?err.message:S.errorText(err);
    q('#whUIDRow').hidden=!err.verifiedUID;
    q('#whCurrentUID').value=err.verifiedUID||'';
    q('#regAccess').hidden=!(err.verifiedUID&&err.message.includes('permission-denied'));
    if(!q('#regAccess').hidden){
      const same=err.verifiedUID===window.JH_OWNER_HINTS[kind];
      q('#regUIDState').textContent=same?'UID khớp. Ghép Rules vào bản hiện tại của '+project+' rồi bấm Publish.':
        'UID khác với chủ kho đã cấu hình. Hãy kiểm tra tài khoản trong Xác thực của '+project+'.';
      q('#regSetup').hidden=!same;
    }
    if(err.verifiedUID||['auth/operation-not-allowed','auth/configuration-not-found','auth/password-login-disabled'].includes(err.code))q('#whSetup').open=true;
    panel.scrollIntoView({block:'nearest'});
  };
  q('#whUIDCopy').onclick=async()=>{
    const uid=q('#whCurrentUID');if(!uid.value)return;
    try{await navigator.clipboard.writeText(uid.value);status.textContent='Đã chép UID.';}
    catch{uid.select();status.textContent='Nhấn Ctrl+C để chép UID.';}
  };
  email.focus();
  email.oninput=()=>{clearInfo();hideReset();};
  pw.oninput=()=>{clearInfo();hideReset();};
  q('#whResetAsk').onclick=()=>{
    if(!email.reportValidity())return;
    clearInfo();pw.value='';resetTarget=email.value.trim();
    q('#whResetSummary').textContent='Gửi liên kết đặt lại mật khẩu Firebase tới '+resetTarget+'?';
    reset.hidden=false;reset.scrollIntoView({block:'nearest'});
  };
  q('#whResetCancel').onclick=hideReset;
  q('#whResetConfirm').onclick=()=>{
    if(!resetTarget||resetTarget!==email.value.trim())return hideReset();
    m.run(q('#whResetConfirm'),async()=>{
      try{
        await S.requestReset(resetTarget,target);
        status.textContent='Nếu email đủ điều kiện, Firebase sẽ gửi liên kết đặt lại. Kiểm tra cả thư rác.';
      }catch(e){explain(e);}finally{hideReset();}
    });
  };
  q('form').onsubmit=e=>{e.preventDefault();clearInfo();hideReset();m.run(q('.wh-primary'),async()=>{
    try{if(!await S.unlock(email.value.trim(),pw.value,target,!!q('[data-remember]')?.checked))return false;}
    catch(err){explain(err);return false;}finally{pw.value='';}
    if(after)setTimeout(()=>{if(!leavingApp&&S.can(target))after();},0);return true;
  });};
  m.exit.push(()=>{pw.value='';clearInfo();hideReset();});
}
function mode(next,draw=true){
  if(scope!==next){if(next==='ff')showRange=true;if(selMode)selSetMode(false);scope=next;soldOnly=false;limit=36;kbId=null;}
  if(draw)renderHome();
}
function start(){
  if(started)return;started=true;
  for(const [i,name] of ['classic','reg','ff'].entries()){
    const input=$(['searchInput','regSearch','ffSearch'][i]);
    document.querySelector('[data-scope="'+name+'"]').onclick=()=>{soldOnly=false;mode(name);input.focus();};
    input.addEventListener('focus',()=>{if(scope!==name)mode(name);});
    input.addEventListener('input',()=>{mode(name,false);limit=36;if(name!=='classic'){cancelAnimationFrame(frame);frame=requestAnimationFrame(drawFilter);}});
  }
  $('whRangeBtn').onclick=()=>{showRange=scope!=='ff'||$('whRange').hidden;mode('ff');display($('whRange'),showRange);$('whRangeBtn').setAttribute('aria-expanded',String(showRange));};
  $('whLock').onclick=()=>toggle(scope==='ff'?'ff':'reg');
  $('whNew').onclick=()=>add(scope);
  $('whSold').onclick=()=>{soldOnly=!soldOnly;limit=36;renderHome();};
  homePrices=priceSlider('',()=>{limit=36;cancelAnimationFrame(frame);frame=requestAnimationFrame(drawFilter);});
  $('whReset').onclick=()=>{$('ffSearch').value='';homePrices.reset();limit=36;drawFilter();};
  document.addEventListener('stock:change',()=>{
    if(!S.manages(scope))soldOnly=false;
    if(!S.admin)pin='';
    guards();
    rerenderAll();
    if(!$('tab-markup').classList.contains('hide'))renderMarkupPage();
    if(S.admin)checkDueReminders();
  });
  document.addEventListener('error',e=>{
    if(e.target?.matches?.('img.wh-art')){e.target.style.visibility='hidden';e.target.parentElement.classList.add('wh-noart');}
  },true);
  const quick=document.querySelector('.studio-hero button');
  if(quick)quick.onclick=()=>scope==='classic'?openWordImportModal():add(scope);
  document.addEventListener('stock:catalog',()=>{if(scope==='reg')renderHome();});
  S.init();
  if(!window.jhTrial){
    const refresh=()=>S.sync().catch(()=>{});
    if(window.requestIdleCallback)requestIdleCallback(refresh,{timeout:5000});else setTimeout(refresh,2400);
  }
}
// Independent controls share the same price format, keyboard shortcuts and slider logic.
function priceSlider(prefix,onFilter){
  let rangeMax=0;
  const get=id=>document.getElementById(prefix+id);
  for(const id of ['lo','hi']){
    const slider=get(id);
    slider.oninput=()=>{
      slider.value=Math.round(+slider.value/1000)*1000;
      range(id);
    };
    slider.onkeydown=e=>{
      const n={ArrowRight:1000,ArrowLeft:-1000,ArrowUp:1000,ArrowDown:-1000,PageUp:50000,PageDown:-50000}[e.key];
      if(n){e.preventDefault();slider.value=+slider.value+n;range(id);}
    };
    const el=get(id+'Txt');
    el.onfocus=()=>el.select();
    el.onkeydown=e=>{if(e.key==='Enter')el.blur();};
    el.onchange=()=>{
      const value=S.amount(el.value)||0;
      if(value>rangeMax)sizeRange(value);
      get(id).value=value;range(id);
    };
  }
function sizeRange(n){
  const max=Math.max(500000,Math.ceil(n/100000)*100000);
  if(rangeMax>=max)return;
  const full=!rangeMax||Number(get('hi').value)===rangeMax;
  for(const id of ['lo','hi'])get(id).max=max;
  if(!rangeMax)get('lo').value=0;
  if(full)get('hi').value=max;
  rangeMax=max;
}
function range(changed,redraw=true){
  const low=get('lo'),high=get('hi');
  if(+low.value>+high.value){
    if(changed==='hi')low.value=high.value;else high.value=low.value;
  }
  low.style.zIndex=+low.value>=rangeMax*.98?'3':'1';
  const bar=low.parentElement;
  for(const id of ['lo','hi']){
    const el=get(id),value=S.money(+el.value);
    bar.style.setProperty('--'+id,(+el.value/rangeMax*100)+'%');
    el.setAttribute('aria-valuetext',value);
    if(document.activeElement!==get(id+'Txt'))get(id+'Txt').value=value;
  }
  if(redraw)onFilter();
}
  return {
    size(n){sizeRange(n);range(null,false);},
    reset(){get('lo').value=0;get('hi').value=rangeMax;range(null,false);},
    includes(n){return n>=+get('lo').value&&n<=+get('hi').value;},
    get filtered(){return +get('lo').value>0||+get('hi').value<rangeMax;}
  };
}
function drawFilter(){
  if(scope==='classic')return renderHome();
  render(true); if(selMode)selUpdateUi();
}
function render(filterOnly=false){
  if(!started)return false;
  const active=scope!=='classic',groups=S.indexed;
  const counts={reg:groups.reg.length,ff:groups.ff.length};
  if(!filterOnly){
    let classic=0;
    for(const a of accounts)if(isLive(a))classic++;
    counts.classic=classic;
    homePrices.size(groups.max);
    document.querySelectorAll('.wh-search').forEach(el=>{
      const chosen=el.dataset.mode===scope;
      el.classList.toggle('current',chosen);el.querySelector('button').setAttribute('aria-pressed',String(chosen));
      el.querySelector('b').textContent=counts[el.dataset.mode];
    });
    const quick=document.querySelector('.studio-hero button');
    if(quick)quick.textContent=scope==='ff'?'+ Nhập ảnh Free Fire':scope==='reg'?'+ Nhập danh sách REG':'+ Nhập kho từ Word';
    display($('whRange'),scope==='ff'&&showRange);$('whRangeBtn').setAttribute('aria-expanded',String(scope==='ff'&&showRange));
    $('whRangeBtn').textContent=scope==='ff'&&!showRange&&homePrices.filtered?'Đang lọc giá':'Khoảng giá';
    $('whTitle').textContent=(soldOnly?'Đã bán · ':'')+label[scope];
    $('whCount').textContent='';
    display($('whNew'),active&&isStaff());$('whNew').textContent=scope==='ff'?'+ Nhập FF':'+ Nhập REG';
    display($('whLock'),isStaff()&&active);$('whLock').textContent=lockLabel(scope);
    display($('whSold'),S.manages(scope)&&active);$('whSold').textContent=soldOnly?'Còn trong kho':'Đã bán';
    display($('whNote'),active&&!!S.message(scope));$('whNote').textContent=S.message(scope);
  }
  $('whNext')?.remove();
  const box=$('homeResults');
  if(!active)return false;
  box.parentElement.querySelectorAll('.tagsrow').forEach(el=>el.remove());
  const q=S.norm($(scope+'Search').value).split(' '),lo=+$('lo').value,hi=+$('hi').value;
  // Count all matches but allocate only the currently visible page.
  const shown=[];
  let matches=0;
  for(const a of (soldOnly?groups.sold:groups)[scope]){
    if(scope==='ff'&&(a.amount<lo||a.amount>hi))continue;
    if(q[0]&&!q.every(w=>a._search.includes(w)))continue;
    if(matches++<limit)shown.push(a);
  }
  $('whCount').textContent=matches+' acc';
  const previous=box._stockPage;
  const unchanged=filterOnly&&matches&&previous?.length===shown.length&&shown.every((a,i)=>a===previous[i]);
  box._stockPage=shown;
  const html=unchanged?box._html:matches?shown.map(a=>cardHtml(a,'')).join(''):
    '<div class="empty">'+(S.message(scope)?'Kho chưa kết nối':!S.canRead(scope)?'Đang tải kho…':!counts[scope]&&!soldOnly?'Chưa có acc trong kho này.':'Không có acc khớp với bộ lọc.')+'</div>';
  if(html!==box._html){box.innerHTML=html;box._html=html;attachCardEvents(box);}
  if(matches>limit){
    const b=document.createElement('button');b.id='whNext';b.className='ghost-btn';b.textContent='Xem thêm · còn '+(matches-limit)+' acc';
    b.onclick=()=>{limit+=36;renderHome();};box.after(b);
  }
  return true;
}
function card(a,opts={}){
  const reg=a.type==='reg',id=esc(a.id),n=a.photos?.length||0;
  const picture=reg&&!n?'':a.imageUrl;
  const status=a.deletedAt?'Thùng rác':a.sold?(a.dueAt&&!a.remindDone?'Đang góp':'Đã bán'):reg?'REG':'FF';
  const buttons=opts.trash?`<button class="ok" data-restore="${id}">Khôi phục</button>`:a.sold?'':`<button class="edit" data-edit="${id}">Sửa</button><button class="del" data-del="${id}">Xử lý</button>`;
  return `<article class="card wh-card ${reg?'wh-reg':'wh-ff'}" data-id="${id}">
    <button class="wh-open" data-open="${id}" aria-label="Xem ${id}">
      <span class="wh-cover ${picture?'':'wh-noart'} ${!reg&&n>1?'stacked':''}" data-hero="${esc(reg&&!picture?'Chưa có ảnh riêng':a.hero||'Free Fire')}">
        ${picture?`<img class="wh-art" referrerpolicy="no-referrer" loading="lazy" decoding="async" alt="" src="${esc(picture)}">`:''}
        <span class="wh-chip">${reg?esc(status):id}</span>
        ${n?`<span class="wh-pages">▧ ${n}</span>`:''}
      </span>
      <span class="wh-info"><small>${reg?esc(a.hero)+' · '+id:status==='FF'?'Free Fire':esc(status)}</small>
      ${reg?'<strong>'+esc(a.skin)+'</strong>':''}
      ${priceCaption(a)||'<b>'+esc(S.money(S.viewerAmount(a)))+'</b>'}${reg&&S.can(a)&&!a.hasLogin?'<small>Chưa nhập TK/MK</small>':''}</span>
    </button>
    ${a._origin==='legacy'&&isStaff()&&!S.can(a)?'<div class="actions"><button data-unlock-old type="button">Quản lý acc cũ</button></div>':''}
    ${S.can(a)&&buttons?'<div class="actions">'+buttons+'</div>':''}
  </article>`;
}
function bind(root){
  root.querySelectorAll('[data-unlock-old]').forEach(b=>b.onclick=()=>toggle('legacy'));
  root.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{const a=lookupAcc(b.dataset.open);if(a)details(a);});
}
const backInStock={sold:false,soldAt:null,dueAt:null,buyer:null,source:null,paid:null,total:null,emailedAt:null,remindDone:false,deletedAt:null};
async function change(a,values,b){
  if(b)b.disabled=true;
  try{await S.update(a,values);toast('Đã cập nhật '+a.code);return true;}
  catch(e){error(e);return false;}finally{if(b)b.disabled=false;}
}
async function restore(a,b){
  const schedule=a.sold&&a.dueAt&&!a.remindDone;
  const sell=a.sold&&!schedule;
  const ok=await openConfirmModal({title:'Khôi phục '+a.code,message:schedule?'Đưa lại vào Nhắc nhở với lịch góp cũ?':sell?'Đưa lại vào danh sách Đã bán? Bạn có thể trả về kho từ danh sách đó.':'Đưa lại vào kho '+label[a.type]+'?',confirmLabel:'Khôi phục',danger:false});
  if(ok)await change(a,{deletedAt:null},b);
}
function remove(a){
  if(!S.can(a))return;
  const m=modal('Xử lý '+a.code,`<p>${esc(a.desc)} · ${esc(S.money(S.viewerAmount(a)))}</p><div class="wh-choice">
    ${!a.sold?'<button data-sell>Đã bán · trả đủ</button>':'<button data-back>Trả về kho</button>'}
    ${!a.sold||a.dueAt&&!a.remindDone?'<button data-due>'+(a.sold?'Sửa hẹn góp':'Đặt hẹn góp')+'</button>':''}
    <button class="wh-danger" data-trash>Chuyển vào Thùng rác</button></div>`,440);
  const act=(sel,delta)=>{const b=m.q(sel);if(b)b.onclick=()=>m.run(b,async()=>{await S.update(a,delta);toast('Đã cập nhật '+a.code);return true;});};
  act('[data-sell]',{sold:true,soldAt:Date.now(),remindDone:true,paid:S.viewerAmount(a),total:S.viewerAmount(a),dueAt:null});
  act('[data-trash]',{deletedAt:Date.now()});
  act('[data-back]',backInStock);
  if(m.q('[data-due]'))m.q('[data-due]').onclick=()=>{m.close();openSoldModal(a);};
}
function add(type,files=[],preset=''){
  if(type==='reg'&&!preset&&visible())preset=$('regSearch').value;
  const skin=type==='reg'?String(preset||'').trim():'';
  unlock(()=>type==='ff'?ffForm(null,files):regForm(null,skin,files),type);
}
function edit(a){unlock(()=>a.type==='ff'?ffForm(a):regForm(a),a);}
function showNew(type,item){
  if(window.Kho?.added(type,item))return;
  soldOnly=false;$(type+'Search').value='';if(type==='ff')$('whReset').click();
  mode(type,false);switchTab('home');renderHome();window.scrollTo({top:0,behavior:'smooth'});
}
// Shared review for REG and FF. Drafts contain original Files, never credentials in the DOM markup.
const W=window.EntryWord;
const entryAccept='image/jpeg,image/png,image/webp,image/avif';
const validPhoto=file=>/^image\/(jpeg|jpg|png|webp|avif)$/i.test(file.type);
const entryMoney=v=>W.money(v)??0;
const priceField=v=>typeof v==='number'?S.money(v):String(v??'');
const defaultFee=k=>{try{return localStorage.getItem('jh-default-fee-'+k)||'0đ';}catch{return '0đ';}};
const feeHints=()=>'<datalist id="feeHints">'+markupOptions.map(v=>'<option value="'+esc(S.money(v))+'"></option>').join('')+'</datalist>';
function rememberFee(k,v){if(Number.isFinite(entryMoney(v)))try{localStorage.setItem('jh-default-fee-'+k,S.money(entryMoney(v)));}catch{}}
function suggestFilePrice(file){
  const s=file?.name?.replace(/\.[^.]+$/,'')||'';
  const pair=s.match(/^(?:giá\s*)?(\d[\d.,]*(?:m\d*|tr\d*|k|đ|vnd))(?:(?:\s*\+\s*|_)(\d[\d.,]*(?:m\d*|tr\d*|k|đ|vnd)))?(?=$|[\s_-])/i);
  return pair&&S.amount(pair[1])?{price:pair[1],markup:pair[2]||''}:null;
}
async function pastePictures(add){
  if(!navigator.clipboard?.read)throw Error('Bấm Ctrl+V hoặc chọn tệp ảnh.');
  const items=await navigator.clipboard.read(),files=[];
  for(const it of items){
    const t=it.types.find(t=>/^image\/(png|jpeg|webp|avif)$/i.test(t));
    if(t)files.push(new File([await it.getType(t)],'paste.'+t.split('/')[1],{type:t}));
  }
  if(!files.length)throw Error('Clipboard chưa có ảnh. Hãy sao chép ảnh rồi nhấn Ctrl+V.');
  add(files);
}
function effectivePrice(k,amount,fee,original){
  const can=S.owns(original||k)||original?.markupStatus==='approved'&&fee===original.markup;
  if(!amount||!Number.isFinite(fee))return 'Kiểm tra giá';
  return 'Giá bán '+S.money(amount+(can?fee:0))+(!can&&fee?' · Sau duyệt '+S.money(amount+fee):'');
}
function validateDraft(r,k){
  if(!S.amount(r.price))return 'Thiếu giá gốc';
  if(!Number.isSafeInteger(entryMoney(r.markup)))return 'Kiểm tra mức tăng';
  if(r.files.length>60)return 'Tối đa 60 ảnh';
  if(r.files.some(f=>!validPhoto(f)))return 'Định dạng ảnh chưa hỗ trợ';
  if(!r.files.length&&(k==='ff'||r.imageMissing))return 'Cần bổ sung ảnh';
  if(k==='reg'){
    if(!r.hero?.trim()||!r.skin?.trim())return 'Chọn tướng và trang phục';
    if(!S.norm(r.hero)||!S.norm(r.skin))return 'Kiểm tra lại tên trang phục';
    if(!S.resolve(r.hero,r.skin)&&!r.manual)return 'Xác nhận lại trang phục';
    if(r.hero.length>80||r.skin.length>140)return 'Tên tướng hoặc trang phục quá dài';
    if(!!r.user?.trim()!==!!r.pass?.trim())return 'Nhập đủ TK/MK hoặc bỏ trống cả hai';
    if((r.user||'').length>256||(r.pass||'').length>256)return 'TK hoặc MK quá dài';
    if((r.note||'').length>1200)return 'Ghi chú tối đa 1.200 ký tự';
    if((r.supplier||'').length>200)return 'Nguồn tối đa 200 ký tự';
    if(Number.isNaN(W.money(r.sourcePrice)))return 'Kiểm tra giá nguồn';
  }
  return '';
}
function regPayload(r){
  const x=S.resolve(r.hero,r.skin);
  return {hero:x?.hero||r.hero.trim(),skin:x?.skin||r.skin.trim(),price:r.price,markup:entryMoney(r.markup),
    user:(r.user||'').trim(),pass:r.pass||'',supplier:(r.supplier||'').trim(),sourcePrice:W.money(r.sourcePrice),note:(r.note||'').trim()};
}
async function commitDraft(r,k,progress){
  const photos=[];let bytes=0;
  for(const file of r.files){
    progress(photos.length+1,r.files.length);
    const url=await resize(file,1920,k==='ff'?r.code:null);
    if((bytes+=url.length)>8200000)throw Error('Album quá lớn. Lưu ít ảnh trước rồi bổ sung sau.');
    photos.push(url);
  }
  const cover=photos.length?await resize(photos[0],320):'';
  if(k==='ff')return S.saveFF(r.code,S.amount(r.price),photos.map(url=>({url})),cover,null,entryMoney(r.markup));
  return S.saveReg([{...regPayload(r),album:photos,cover}],null);
}
function reviewBook(k,{data=[],fee=defaultFee(k),file=null,onDone=null}={}){
  const ff=k==='ff',owner=S.owns(k);
  const m=modal(ff?'Nhập Word · Free Fire':'Duyệt acc REG',`
    <div class="ep-toolbar">
      <button id="epFile">Chọn Word .docx</button><input type="file" id="epDoc" accept=".docx" hidden>
      <label>Tăng mặc định<input id="epFee" list="feeHints" value="${esc(priceField(fee))}" placeholder="50k"></label>
      <button id="epApply">Điền mức còn thiếu</button>${feeHints()}
    </div>
    <p id="epGuide">${ff?'Ảnh liên tiếp trước một giá tạo thành một album. Chọn ô để dán thêm ảnh, rồi duyệt riêng từng acc.':'Đọc theo thứ tự trong Word. Tên trùng hoặc chưa khớp cần xác nhận. Mức tăng trong Word được ưu tiên.'} ${owner?(ff?'':'Giá được duyệt khi lưu.'):'Mức tăng cần chủ kho duyệt sau khi lưu.'}</p>
    <details class="ep-bulk"><summary>Điền chuỗi mức tăng theo thứ tự</summary>
      <div class="wh-line"><input id="epSeq" placeholder="Ví dụ 20k | 50k | 0đ" aria-label="Các mức tăng cách nhau bằng dấu |"><button id="epSeqApply">Áp dụng chuỗi</button></div>
    </details>
    <div class="wh-line ep-pages"><strong id="epInfo" role="status"></strong>
      <div><button id="epPrev">‹ Trước</button> <button id="epNext">Tiếp ›</button></div>
    </div>
    <div id="epGrid" class="${ff?'ep-ff':'ep-reg'}"></div>
    <div class="wh-foot"><span id="epStatus" role="status"></span><button id="epSave" class="wh-primary">${ff?'Lưu acc đã duyệt':'Lưu dải REG'}</button></div>`,1080);
  closeOnLock(m,k);
  const q=m.q,grid=q('#epGrid'),save=q('#epSave'),per=ff?12:10;
  let drafts=[],offset=0,next=1,chosen=null,saved=0,reading=false;
  let shownUrls=[];
  function free(){shownUrls.forEach(u=>URL.revokeObjectURL(u));shownUrls=[];}
  m.exit.push(free);
  function append(records){
    for(const r of records){
      const d={...r,files:[...(r.files||[])],no:next++,code:ff?S.newId('ff'):'',approved:false};
      d.auto=r.markup==null||String(r.markup).trim()==='';
      d.markup=d.auto?q('#epFee').value:priceField(r.markup);
      d.warnings=r.warnings||[];drafts.push(d);
    }
  }
  const page=()=>drafts.slice(offset,offset+per);
  function update(){
    const pending=drafts.filter(d=>!d.saved),ok=pending.filter(d=>!validateDraft(d,k)&&(!d.warnings.length||d.checked));
    const approved=ok.filter(x=>x.approved);
    q('#epInfo').textContent=drafts.length?('Dòng '+(offset+1)+'–'+Math.min(offset+per,drafts.length)+' / '+drafts.length+' · '+(ff?approved.length+' đã duyệt':ok.length+' sẵn sàng')+' · '+(pending.length-ok.length)+' cần kiểm tra'):'Chọn tệp để bắt đầu';
    q('#epPrev').disabled=!offset;q('#epNext').disabled=offset+per>=drafts.length;
    save.disabled=reading||!pending.length||(ff&&!approved.length);
    q('#epStatus').textContent=saved?'Đã lưu '+saved+' acc':ff?'Chỉ lưu những ô đã duyệt':'Kiểm tra các dòng trước khi lưu';
  }
  let drawing=false;
  function draw(scroll=false){
    drawing=true;
    free();grid.replaceChildren();
    if(offset>=drafts.length)offset=Math.max(0,offset-per);
    const visible=page();
    if(!visible.includes(chosen)||chosen?.saved)chosen=visible.find(r=>!r.saved);
    for(const r of visible){
      const el=document.createElement('article');
      el.className='ep-item';el.dataset.row=r.no;
      if(r.saved){el.classList.add('ep-saved');el.textContent='#'+r.no+' · Đã lưu '+(r.code||r.hero+' '+r.skin);grid.append(el);continue;}
      const sel=s=>el.querySelector(s);
      const field=(key,name,placeholder='',type='text')=>'<label>'+name+'<input autocomplete="off" type="'+type+'" data-key="'+key+'" placeholder="'+placeholder+'" '+(key==='markup'?'list="feeHints"':'')+'></label>';
      const title=ff?r.code:(r.recognized?'Đã nhận diện':'Kiểm tra skin');
      el.innerHTML='<div class="ep-top"><b>#'+r.no+' · '+esc(title)+'</b><button class="ep-drop" aria-label="Bỏ acc này">Bỏ dòng</button></div>'+
        '<div class="ep-content"><div class="ep-media"><div class="ep-pics"></div><input type="file" hidden multiple accept="'+entryAccept+'"><button class="ep-add">+ Ảnh</button></div>'+
        '<div class="ep-form">'+(ff?'':field('hero','Tướng')+field('skin','Trang phục')+'<div class="ep-match"></div>')+
        field('price','Giá gốc','250k')+field('markup','Tăng thêm','0đ')+
        (ff?'':field('user','TK · tùy chọn')+field('pass','MK · tùy chọn','','password')+
          field('supplier','Người cung cấp')+field('sourcePrice','Giá nguồn')+'<label class="ep-note">Ghi chú nội bộ<textarea data-key="note" rows="1"></textarea></label>')+
        '</div></div><div class="ep-result"><strong></strong><span></span></div>'+
        (r.warnings.length?'<label class="ep-confirm"><input type="checkbox" class="ep-checked"> Đã kiểm tra · '+esc(r.warnings.join(' '))+'</label>':'')+
        (ff?'<button class="ep-approve" aria-pressed="false"></button>':'');
      grid.append(el);
      const select=()=>{chosen=r;for(const x of grid.children)x.classList.toggle('ep-selected',x===el);};
      el.onfocusin=el.onpointerdown=select;
      el.classList.toggle('ep-selected',r===chosen);
      const changed=()=>{r.approved=false;r.checked=false;if(sel('.ep-checked'))sel('.ep-checked').checked=false;};
      function status(){
        const issue=validateDraft(r,k);
        sel('.ep-result strong').textContent=effectivePrice(k,S.amount(r.price),entryMoney(r.markup));
        sel('.ep-result span').textContent=issue||(!ff&&r.manual?'Tên đã xác nhận':r.files.length+' ảnh');
        el.classList.toggle('ep-error',!!issue||!!r.warnings.length&&!r.checked);
        if(ff){
          const btn=sel('.ep-approve');
          btn.disabled=!!issue||!!r.warnings.length&&!r.checked;
          btn.textContent=r.approved?'✓ Đã duyệt · Bỏ duyệt':'Duyệt acc này';
          btn.setAttribute('aria-pressed',String(r.approved));
        }
        if(!drawing)update();
      }
      function matches(){
        const slot=sel('.ep-match');slot.replaceChildren();
        if(S.resolve(r.hero,r.skin)&&r.hero)return;
        const suggest=S.match(r.skin||r.hero||'',60,S.heroKeys.get(S.norm(r.hero))||'');
        if(r.hero||r.skin)for(const x of suggest){
          const b=document.createElement('button');b.textContent=x.hero+' · '+x.skin;
          b.onclick=()=>{
            r.hero=x.hero;r.skin=x.skin;r.recognized=true;r.manual=false;
            sel('[data-key=hero]').value=r.hero;sel('[data-key=skin]').value=r.skin;
            sel('.ep-top b').textContent='#'+r.no+' · Đã chọn';slot.replaceChildren();changed();status();
          };slot.append(b);
        }
        if(r.hero&&r.skin){
          const b=document.createElement('button');b.textContent=r.manual?'✓ Đã xác nhận tên':'Xác nhận tên nhập tay';
          b.onclick=()=>{r.manual=!r.manual;matches();status();};slot.append(b);
        }
      }
      for(const input of el.querySelectorAll('[data-key]')){
        const key=input.dataset.key;input.value=priceField(r[key]);
        input.oninput=()=>{
          changed();r[key]=key==='pass'?input.value:input.value.trim();
          if(key==='markup')r.auto=false;
          if(key==='hero'||key==='skin'){
            r.manual=false;r.recognized=false;sel('.ep-top b').textContent='#'+r.no+' · '+(r.hero&&S.resolve(r.hero,r.skin)?'Đã khớp':'Kiểm tra skin');matches();
          }
          status();
        };
      }
      if(!ff)matches();
      if(sel('.ep-checked')){
        sel('.ep-checked').checked=!!r.checked;
        sel('.ep-checked').onchange=e=>{r.checked=e.target.checked;r.approved=false;status();};
      }
      if(ff)sel('.ep-approve').onclick=()=>{r.approved=!r.approved;status();};
      sel('.ep-drop').onclick=()=>{drafts.splice(drafts.indexOf(r),1);draw();};
      function photos(){
        const box=sel('.ep-pics');
        for(const img of box.querySelectorAll('img'))URL.revokeObjectURL(img.src);
        box.replaceChildren();
        r.files.forEach((file,i)=>{
          const wrap=document.createElement('div');wrap.className='ep-thumb';
          const u=URL.createObjectURL(file);shownUrls.push(u);
          wrap.innerHTML='<button class="ep-cover" title="Đặt làm bìa"><img loading="lazy" decoding="async" alt="Ảnh '+(i+1)+'" src="'+esc(u)+'">'+(ff?'<small>'+esc(r.code)+'</small>':'')+'</button><button class="ep-x" aria-label="Bỏ ảnh">×</button>';
          wrap.firstChild.onclick=()=>{if(i){r.files.splice(i,1);r.files.unshift(file);changed();photos();status();}};
          wrap.oncontextmenu=wrap.lastChild.onclick=e=>{e.preventDefault();r.files.splice(i,1);changed();photos();status();};
          wrap.querySelector('img').onerror=()=>{if(wrap.isConnected){r.imageMissing=true;wrap.classList.add('bad-photo');m.err('Ảnh lỗi tại dòng '+r.no+'. Bỏ ảnh này và thêm lại.');}};
          box.append(wrap);
        });
        sel('.ep-add').textContent=r.files.length?'+ Thêm ảnh · '+r.files.length:'+ Chọn ảnh';
      }
      el.addFiles=files=>{
        if(reading||m.ov.busy||!m.ov.isConnected)return;
        if(r.files.length+files.length>60||[...files].some(f=>!validPhoto(f)))return m.err('Chọn tối đa 60 ảnh JPG, PNG, WebP hoặc AVIF mỗi acc.');
        r.files.push(...files);changed();photos();status();m.err('');
      };
      const picker=sel('[type=file]');sel('.ep-add').onclick=()=>picker.click();
      picker.onchange=()=>{el.addFiles(picker.files);picker.value='';};
      el.ondragover=e=>e.preventDefault();
      el.ondrop=e=>{e.preventDefault();select();el.addFiles(e.dataTransfer.files);};
      photos();status();
    }
    drawing=false;update();if(scroll)q('.ep-pages').scrollIntoView({block:'start'});
  }
  q('#epPrev').onclick=()=>{offset-=per;draw(true);};
  q('#epNext').onclick=()=>{offset+=per;draw(true);};
  m.exit.push(registerPasteTarget(m.ov,files=>{
    const dest=chosen&&grid.querySelector('[data-row="'+chosen.no+'"]');
    if(dest?.addFiles)dest.addFiles(files);else m.err('Chọn một dòng chưa lưu để dán ảnh.');
  }));
  q('#epApply').onclick=()=>{
    const v=q('#epFee').value;
    if(!Number.isSafeInteger(entryMoney(v)))return m.err('Mức tăng chưa hợp lệ.');
    for(const r of drafts)if(!r.saved&&(r.auto||!r.markup)){r.markup=v;r.auto=true;r.approved=false;}
    rememberFee(k,v);draw();m.err('');
  };
  q('#epSeqApply').onclick=()=>{
    const values=q('#epSeq').value.trim().split(/[|;\s]+/);
    const rows=drafts.filter(r=>!r.saved);
    if(!rows.length||values.length!==rows.length||values.some(v=>!Number.isFinite(W.money(v))))return m.err('Cần đúng '+rows.length+' mức tăng, mỗi dòng chưa lưu một mức theo thứ tự.');
    rows.forEach((r,i)=>{r.markup=values[i];r.auto=false;r.approved=false;});draw();m.err('');
  };
  const load=async f=>{
    if(!f||reading||m.ov.busy)return;
    reading=true;update();
    await m.run(q('#epFile'),async()=>{
      q('#epStatus').textContent='Đang đọc Word…';
      const items=await W.read(f,k,(i,n)=>{q('#epStatus').textContent='Đã đọc '+i+' / '+n;});
      if(!m.ov.isConnected)return;
      offset=Math.floor(drafts.length/per)*per;append(items);draw();q('section').scrollTop=0;
    });
    reading=false;update();
  };
  q('#epFile').onclick=()=>q('#epDoc').click();
  q('#epDoc').onchange=e=>{const f=e.target.files[0];e.target.value='';load(f);};
  save.onclick=async()=>{
    if(reading||m.ov.busy)return;
    const list=drafts.filter(r=>!r.saved&&(!ff||r.approved)),users=new Set();
    let target;
    for(const d of list){
      const user=String(d.user||'').toLowerCase();
      const issue=validateDraft(d,k)||(d.warnings.length&&!d.checked?'Xác nhận cảnh báo':!ff&&user&&users.has(user)?'TK trùng trong danh sách':'');
      if(issue){target=d;offset=Math.floor(drafts.indexOf(d)/per)*per;draw(true);m.err('Dòng '+d.no+' · '+issue);return;}
      if(user)users.add(user);
    }
    if(!list.length)return m.err('Chưa có acc để lưu.');
    await m.run(save,async()=>{
      try{
        for(let i=0;i<list.length;){
          if(!m.ov.isConnected||!S.can(k))throw Error('Phiên quản lý đã đóng.');
          target=list[i];let end=i+1;
          q('#epStatus').textContent='Đang lưu '+(i+1)+' / '+list.length;
          if(!ff&&!target.files.length){
            while(end<list.length&&end-i<60&&!list[end].files.length)end++;
            await S.saveReg(list.slice(i,end).map(regPayload),null);
          }else await commitDraft(target,k,(j,n)=>q('#epStatus').textContent='Dòng '+target.no+' · ảnh '+j+'/'+n);
          for(const r of list.slice(i,end)){r.saved=true;r.files=[];r.user='';r.pass='';saved++;}
          i=end;
        }
      }catch(e){
        offset=Math.floor(drafts.indexOf(target)/per)*per;draw();
        throw Error('Dòng '+target.no+' · '+S.errorText(e)+' Các dòng đã lưu sẽ được bỏ qua khi thử lại.');
      }
      toast('Đã lưu '+list.length+' acc '+(ff?'Free Fire':'REG'));
      if(drafts.every(r=>r.saved)){
        onDone?.();showNew(k);return true;
      }
      draw();
    });
    if(m.ov.isConnected)update();
  };
  m.remaining=()=>drafts.filter(r=>!r.saved);m.didSave=()=>saved>0;
  append(data);draw();if(file)load(file);
  return m;
}

function regForm(a,preset='',initial=[]){
  const m=modal(a?'Sửa acc '+a.code:'Nhập acc REG',`
   <div class="wh-line wh-source">
     <div><strong id="catLabel"></strong><small id="catTime"></small></div>
     <button id="catSync" type="button">Cập nhật GitHub</button>
   </div>
   <label for="pickSkin">Tìm tướng hoặc trang phục</label>
   <div class="jh-filter">
     <select id="catHero" aria-label="Lọc theo tướng"></select>
     <input type="search" id="pickSkin" autocomplete="off" spellcheck="false" placeholder="Ví dụ · Roxie, dong am ap">
     <button type="button" id="catFresh" aria-pressed="false">Mới bổ sung</button>
   </div>
   <div id="catCount" role="status"></div>
   <div id="matches"></div>
   <div id="catPicked" role="status"></div>
   ${a?'':`<div class="ep-quick">
     <div class="ep-dropzone" id="rgZone"><img id="rgPhoto" alt="Ảnh đang nhập" hidden>
       <div><b id="rgCaption">Ảnh acc REG</b><small>Ctrl+V lần nữa để thay ảnh</small></div>
       <button id="rgPaste" class="wh-primary">Dán ảnh</button><button id="rgChoose">Chọn ảnh</button><button id="rgClear" hidden>Bỏ ảnh</button>
       <input id="rgFile" hidden type="file" accept="${entryAccept}">
     </div>
   </div>`}
   <div class="ep-fields">
    <label>Tướng<input id="hero" maxlength="80" placeholder="Tên tướng"></label>
    <label>Trang phục<input id="skin" maxlength="140" placeholder="Một skin"></label>
    <label>Giá gốc<input id="basePrice" placeholder="250k, 1m3"></label>
    <label>Tăng thêm<input id="whMarkup" list="feeHints" placeholder="0đ" value="${esc(a?S.money(a.markup||0):defaultFee('reg'))}"></label>
   </div>
   ${feeHints()}
   <div id="rgHint" role="status"></div>
   <div class="ep-total"><output id="whQuote"></output>${a?'':'<label><input type="checkbox" id="rgRemember"> Dùng mức tăng này cho lần sau</label>'}</div>
   <div class="ep-fields">
    <label>TK · nếu có<input id="rgUser" autocomplete="off" maxlength="256"></label>
    <label>MK · nếu có<input id="rgPass" autocomplete="new-password" type="password" maxlength="256"></label>
    <label>Người cung cấp<input id="rgSupplier" maxlength="200"></label>
    <label>Giá nguồn<input id="rgCost" placeholder="150k"></label>
    <label class="ep-note">Ghi chú nội bộ<textarea id="rgNote" maxlength="1200" rows="2" placeholder="Chỉ hiện khi mở quản lý"></textarea></label>
   </div>
   ${a?'':`<div class="wh-line ep-actions"><button id="docPick">Nhập Word .docx</button>
   <button id="regOne">+ Đưa vào dải</button><button id="rgReview" disabled>Xem dải · 0</button>
   <input type="file" accept=".docx" id="docFile" hidden></div>
   <details class="ep-bulk"><summary>Nhập nhiều TK / MK cùng trang phục</summary>
   <textarea id="pairs" autocomplete="off" spellcheck="false" placeholder="taikhoan01 | matkhau01&#10;taikhoan02 | matkhau02"></textarea>
   <button id="parsePairs">Kiểm tra danh sách</button></details>`}
   <div class="wh-foot"><span id="regStatus">${a?'Sửa theo mã acc':'Dán một ảnh hoặc nhập Word để đọc nhiều acc'}</span><button class="wh-primary" id="regSave">${a?'Lưu thay đổi':'Lưu acc REG'}</button></div>`,920);
  const q=m.q,hero=q('#hero'),skin=q('#skin'),price=q('#basePrice'),pick=q('#pickSkin'),save=q('#regSave'),fee=q('#whMarkup');
  closeOnLock(m,a||'reg');
  const quoteReg=()=>q('#whQuote').textContent=effectivePrice('reg',S.amount(price.value),entryMoney(fee.value),a);
  price.oninput=fee.oninput=quoteReg;
  quoteReg();
  const filter=q('#catHero'),fresh=q('#catFresh'),box=q('#matches'),summary=q('#catCount'),note=q('#catPicked');
  let latest=false,limit=30;
  const heroOptions=()=>{
    const prev=filter.value;
    filter.replaceChildren(new Option('Tất cả tướng',''));
    for(const x of [...S.heroes.values()].sort((a,b)=>a.name.localeCompare(b.name,'vi'))){
      filter.add(new Option(x.name+' · '+x.count,x.h));
    }
    filter.value=S.heroes.has(prev)?prev:'';
  };
  const cat=()=>{
    q('#catLabel').textContent=S.catalog.size.toLocaleString('vi-VN')+' trang phục · '+S.heroes.size+' tướng';
    q('#catTime').textContent='Đối chiếu ngày '+S.reference.asOf+(S.lastSync?' · GitHub '+new Date(S.lastSync).toLocaleDateString('vi-VN'):'');
    heroOptions();results();
  };
  q('#catSync').onclick=e=>m.run(e.currentTarget,async()=>{
    const diff=await S.sync(true);
    toast(diff.skins||diff.heroes?'Đã thêm '+diff.skins+' trang phục và '+diff.heroes+' tướng':'GitHub chưa có mục mới');
  });
  function clearPicker(){
    box.replaceChildren();summary.textContent='';pick.value='';filter.value='';latest=false;limit=30;
    fresh.setAttribute('aria-pressed','false');
  }
  function chooseSkin(item,focus=true){
    hero.value=item.hero;skin.value=item.skin;
    clearPicker();indicate();
    hero.dispatchEvent(new Event('input'));skin.dispatchEvent(new Event('input'));
    if(focus)price.focus();
  }
  function indicate(){
    const x=S.resolve(hero.value,skin.value);
    note.textContent=x?.extra?.provider==='Cộng đồng'?'Nguồn cộng đồng. Hãy đối chiếu skin trong acc trước khi lưu.':'';
  }
  function results(reset=true){
    if(reset===true){limit=30;box.scrollTop=0;}
    fresh.setAttribute('aria-pressed',String(latest));
    const word=S.norm(pick.value);
    box.replaceChildren();summary.textContent='';
    if(!word&&!filter.value&&!latest)return;
    let matches=S.match(word,Infinity,filter.value);
    if(latest)matches=matches.filter(x=>x.extra);
    const exact=S.heroes.get(filter.value||S.heroKeys.get(word));
    const waiting=S.reference.pending.filter(([name,skin])=>!S.resolve(name,skin)&&(!filter.value||S.norm(name)===filter.value)&&word&&word.split(' ').every(w=>S.norm(name+' '+skin).includes(w)));
    if(!matches.length&&exact&&!exact.count&&!latest){
      summary.textContent=exact.name+' chưa có trang phục riêng trong danh mục. Bạn có thể chọn tướng rồi điền tên skin đã kiểm tra.';
      for(const [,path,role] of exact.variants){
        const b=document.createElement('button');b.type='button';
        b.innerHTML='<img class="wh-art" alt="" referrerpolicy="no-referrer" src="'+esc(exact.portrait?.replace(exact.variants[0][1],path))+'"><span><small>'+esc(role)+'</small>Chọn '+esc(exact.name)+'</span>';
        b.onclick=()=>{hero.value=exact.name;skin.value='';clearPicker();indicate();skin.focus();};
        box.append(b);
      }
      return;
    }
    if(!matches.length){
      summary.textContent=waiting.length?waiting.map(([h,s,r])=>[h,s,r].filter(Boolean).join(' · ')).join(' / '):
       (latest?'Không có mục mới khớp bộ lọc. Bấm Mới bổ sung để xem tất cả.':'Không tìm thấy. Bạn có thể điền tướng và trang phục bên dưới.');
      return;
    }
    summary.textContent=matches.length+' kết quả'+(latest?' · Kiểm tra trong game với các mục gắn nhãn cộng đồng.':'');
    for(const item of matches.slice(0,limit)){
      const b=document.createElement('button');b.type='button';
      b.innerHTML='<img referrerpolicy="no-referrer" loading="lazy" decoding="async" class="wh-art" src="'+esc(item.imageUrl)+'" alt=""><span><small>'+esc(item.hero)+'</small>'+esc(item.skin)+(item.extra?'<small class="jh-origin">'+esc(item.extra.provider)+'</small>':'')+'</span>';
      b.onclick=()=>chooseSkin(item);
      box.append(b);
    }
    if(matches.length>limit){
      const more=document.createElement('button');more.type='button';
      more.textContent='Xem thêm · còn '+(matches.length-limit);
      more.onclick=()=>{const y=box.scrollTop;limit+=30;results(false);box.scrollTop=y;box.children[limit-30]?.focus({preventScroll:true});};
      box.append(more);
    }
  }
  cat();document.addEventListener('stock:catalog',cat);m.exit.push(()=>document.removeEventListener('stock:catalog',cat));
  function resolvePick(){
    const value=pick.value.trim();
    if(!value||latest||S.heroKeys.has(S.norm(value)))return null;
    const matches=S.match(value,2,filter.value);
    const hit=S.resolve(filter.value,value);
    return hit||((matches.length===1)?matches[0]:null);
  }
  pick.onkeydown=e=>{
    if(e.key!=='Enter'||e.isComposing)return;
    e.preventDefault();e.stopPropagation();
    const x=resolvePick();if(x)chooseSkin(x);
    else if(pick.value.trim())summary.textContent='Chọn đúng tướng và trang phục trong danh sách.';
  };
  pick.oninput=()=>results();filter.onchange=()=>{pick.value='';latest=false;results();};
  fresh.onclick=()=>{latest=!latest;pick.value='';filter.value='';results();};
  hero.addEventListener('input',indicate);skin.addEventListener('input',indicate);
  function defaults(){
    if(pick.value.trim()&&!latest){
      const x=resolvePick();
      if(x)chooseSkin(x,false);
      else if(pick.value.trim())throw Error('Hãy chọn đúng tướng cho tên trang phục đang tìm.');
    }
    const found=S.resolve(hero.value,skin.value);
    return {hero:found?.hero||hero.value.trim(),skin:found?.skin||skin.value.trim(),price:price.value.trim(),markup:fee.value};
  }
  skin.addEventListener('change',()=>{
    const item=S.resolve(hero.value,skin.value);
    if(item){hero.value=item.hero;skin.value=item.skin;indicate();}
  });
  pick.addEventListener('change',()=>{
    const x=resolvePick();
    if(x&&!box.contains(document.activeElement)&&!a){hero.value=x.hero;skin.value=x.skin;indicate();}
  });
  const draft=()=>({
    ...defaults(),user:q('#rgUser').value.trim(),pass:q('#rgPass').value,
    supplier:q('#rgSupplier').value.trim(),sourcePrice:q('#rgCost').value,note:q('#rgNote').value.trim(),
    markup:fee.value.trim(),files:pic?[pic]:[],manual:true
  });
  let pic=null,url='',lastParsed='',lastFee='';
  let suggestion=null,manualBase=false,manualFee=false;
  function suggestReg(){
    if(a)return;
    const x=S.resolve(hero.value,skin.value);
    const same=x&&S.indexed.reg.find(r=>S.can(r)&&S.resolve(r.hero,r.skin)?.id===x.id);
    if(suggestion&&!manualBase&&!lastParsed){price.value='';}
    if(suggestion&&!manualFee&&!lastFee)fee.value=defaultFee('reg');
    suggestion=null;
    if(same&&!manualBase&&!lastParsed){
      price.value=S.money(same.amount);
      if(!manualFee&&!lastFee&&defaultFee('reg')==='0đ')fee.value=S.money(same.markup||0);
      suggestion=same.id;
    }
    q('#rgHint').textContent=suggestion?'Gợi ý theo '+suggestion+' cùng skin. Kiểm tra giá trước khi lưu.':'';
    quoteReg();
  }
  if(!a){
    price.addEventListener('input',()=>{manualBase=true;lastParsed='';suggestion=null;q('#rgHint').textContent='';});
    fee.addEventListener('input',()=>{manualFee=true;lastFee='';});
    hero.addEventListener('input',suggestReg);skin.addEventListener('input',suggestReg);
    skin.addEventListener('change',suggestReg);
  }
  const queue=[];
  function clearPhoto(){
    if(url)URL.revokeObjectURL(url);
    url='';pic=null;
    if(!a){
      q('#rgPhoto').removeAttribute('src');q('#rgPhoto').hidden=true;q('#rgClear').hidden=true;
      q('#rgCaption').textContent='Ảnh acc REG';
    }
  }
  m.exit.push(clearPhoto);
  if(a){
    hero.value=a.hero;skin.value=a.skin;price.value=a.price;
    q('#rgSupplier').value=a.supplier||'';q('#rgNote').value=a.note||'';
    q('#rgCost').value=priceField(a.sourcePrice);quoteReg();
    save.disabled=true;
    S.readSecret(a).then(login=>{
      if(!m.ov.isConnected)return;
      q('#rgUser').value=login.user;q('#rgPass').value=login.pass;save.disabled=false;
    }).catch(e=>m.err(S.errorText(e)));
  }else{
    if(preset){
      pick.value=preset;const x=resolvePick();
      if(x)chooseSkin(x);else{results();pick.focus();}
    }else pick.focus();
    function replace(files,text=''){
      if(m.ov.busy||!m.ov.isConnected||!files.length)return;
      const file=files[files.length-1];if(!validPhoto(file))return m.err('Chọn ảnh JPG, PNG, WebP hoặc AVIF.');
      clearPhoto();pic=file;url=URL.createObjectURL(pic);
      q('#rgPhoto').src=url;q('#rgPhoto').hidden=false;q('#rgClear').hidden=false;
      q('#rgCaption').textContent='Đã chọn 1 ảnh';
      const fromText=text&&text.length<300?W.parseText(text.split(/\r?\n/),'reg'):{};
      const found=fromText.base||fromText.price?W.finalize(fromText,'reg'):suggestFilePrice(pic);
      if(found?.price&&S.amount(found.price)){
        price.value=lastParsed=found.price;
      }else if(lastParsed&&price.value===lastParsed)price.value=lastParsed='';
      if(found?.markup&&Number.isFinite(W.money(found.markup)))fee.value=lastFee=found.markup;
      else if(lastFee&&fee.value===lastFee){fee.value=defaultFee('reg');lastFee='';}
      if(lastParsed){suggestion=null;manualBase=false;q('#rgHint').textContent='';}
      else suggestReg();
      quoteReg();m.err('');
      q('#regStatus').textContent=(files.length>1?'Đã lấy ảnh cuối. ':'')+(found?.price?'Đã đọc giá, hãy kiểm tra lại.':'Kiểm tra giá gốc và mức tăng.');
    }
    q('#rgClear').onclick=clearPhoto;
    q('#rgPhoto').oncontextmenu=e=>{e.preventDefault();clearPhoto();};
    q('#rgPaste').onclick=()=>pastePictures(replace).catch(()=>m.err('Chưa đọc được ảnh. Hãy nhấn Ctrl+V hoặc chọn ảnh.'));
    q('#rgChoose').onclick=()=>q('#rgFile').click();
    q('#rgFile').onchange=e=>{replace(e.target.files);e.target.value='';};
    q('#rgZone').ondragover=e=>e.preventDefault();
    q('#rgZone').ondrop=e=>{e.preventDefault();replace(e.dataTransfer.files);};
    m.exit.push(registerPasteTarget(m.ov,replace));
    if(initial.length)replace(initial);
    const openBook=(options={})=>{
      const hasQueue=queue.length>0;
      const closeParent=!pic&&!q('#rgUser').value&&!q('#rgPass').value&&!q('#rgNote').value&&!hasQueue;
      if(closeParent)m.close();
      const data=queue.splice(0);
      const book=reviewBook('reg',{...options,fee:fee.value,data});
      if(!closeParent){
        q('#rgReview').disabled=true;q('#rgReview').textContent='Xem dải · 0';
        book.exit.push(()=>{
          if(!m.ov.isConnected)return;
          const left=book.remaining?.()||[];
          queue.push(...left);q('#rgReview').disabled=!queue.length;
          q('#rgReview').textContent='Xem dải · '+queue.length;
          if(!queue.length&&!pic&&!q('#rgUser').value&&!q('#rgNote').value&&book.didSave?.())m.close();
        });
      }
    };
    q('#docPick').onclick=()=>q('#docFile').click();
    q('#docFile').onchange=e=>{const file=e.target.files[0];e.target.value='';if(file)openBook({file});};
    q('#regOne').onclick=()=>{
      try{
        const r=draft(),issue=validateDraft(r,'reg');
        if(issue)throw Error(issue);
        if(q('#rgRemember').checked)rememberFee('reg',r.markup);
        r.recognized=!!S.resolve(r.hero,r.skin);queue.push(r);
        q('#rgReview').disabled=false;q('#rgReview').textContent='Xem dải · '+queue.length;save.textContent='Kiểm tra và lưu dải';
        for(const id of ['rgUser','rgPass','rgSupplier','rgCost','rgNote','basePrice'])q('#'+id).value='';
        clearPhoto();lastParsed=lastFee='';manualBase=manualFee=false;suggestion=null;q('#rgHint').textContent='';quoteReg();m.err('');
        q('#regStatus').textContent='Dải có '+queue.length+' acc chưa lưu';pick.focus();
      }catch(e){m.err(e.message);}
    };
    q('#rgReview').onclick=()=>openBook();
    q('#parsePairs').onclick=()=>{
      try{
        const input=q('#pairs').value.trim(),d=defaults();
        if(!input)throw Error('Dán mỗi dòng một cặp TK | MK.');
        const items=input.split(/\r?\n/).filter(s=>s.trim()).map((line,i)=>{
          const clean=line.trim().replace(/^(?:acc\s*)?\d+\s*[.)-]\s+/i,'').replace(/^acc\s*\d+\s*:\s*/i,'');
          const pair=clean.match(/^(.+?)\s*(?:\t+|\||:|;)\s*(.+)$/)||clean.match(/^(\S+)\s+(.+)$/);
          if(!pair||!pair[1].trim()||!pair[2].trim())throw Error('Kiểm tra TK và MK dòng '+(i+1));
          return {...d,user:pair[1].trim(),pass:pair[2].trim(),markup:fee.value,recognized:!!S.resolve(d.hero,d.skin)};
        });
        queue.push(...items);q('#pairs').value='';openBook();
      }catch(e){m.err(e.message);}
    };
  }
  save.onclick=()=>{
    if(!a&&q('#pairs').value.trim())return q('#parsePairs').click();
    if(queue.length){
      if(pic||q('#rgUser').value||q('#rgPass').value||q('#rgNote').value||price.value.trim()){
        const before=queue.length;q('#regOne').click();if(queue.length===before)return;
      }
      return q('#rgReview').click();
    }
    m.run(save,async()=>{
      const r=draft(),issue=validateDraft(r,'reg');if(issue)throw Error(issue);
      const hit=S.resolve(r.hero,r.skin);
      if(!hit&&!confirm('Tên tướng và trang phục nhập tay sẽ công khai. Xác nhận lưu?'))return;
      if(a?.hasLogin&&!r.user&&!confirm('Bỏ TK/MK đã lưu?'))return;
      if(!a&&q('#rgRemember').checked)rememberFee('reg',r.markup);
      if(a)await S.saveReg([regPayload(r)],a);
      else await commitDraft(r,'reg',()=>q('#regStatus').textContent='Đang xử lý ảnh…');
      if(!a)showNew('reg',hit||{hero:r.hero,skin:r.skin,id:S.norm(r.hero+' '+r.skin)});
      toast(a?'Đã sửa acc':'Đã nhập acc REG');return true;
    });
  };
}
// Photos are stamped once at import. Each full-size JPEG has its own document.
function loadPic(src,cors=false){
  return new Promise((ok,no)=>{
    const pic=new Image();
    if(cors)pic.crossOrigin='anonymous';
    pic.onload=()=>ok(pic);pic.onerror=()=>no(Error('Không thể đọc ảnh. Hãy chọn ảnh JPG, PNG hoặc WebP.'));
    pic.src=src;
  });
}
async function resize(src,max,code){
  const local=src instanceof Blob,url=local?URL.createObjectURL(src):src;
  try{
    const pic=await loadPic(url);
    if(!pic.width||!pic.height||pic.width*pic.height>80000000)throw Error('Kích thước ảnh không phù hợp.');
    const scale=Math.min(1,max/Math.max(pic.width,pic.height));
    const c=document.createElement('canvas'),ctx=c.getContext('2d');
    c.width=Math.max(1,Math.round(pic.width*scale));c.height=Math.max(1,Math.round(pic.height*scale));
    ctx.fillStyle='#102338';ctx.fillRect(0,0,c.width,c.height);
    ctx.imageSmoothingQuality='high';ctx.drawImage(pic,0,0,c.width,c.height);
    if(code){
      ctx.save();ctx.scale(Math.min(c.width/550,c.height/300),Math.min(c.width/550,c.height/300));
      ctx.font='bold 11px Consolas, "DejaVu Sans Mono", monospace';ctx.fillStyle='rgba(5,20,35,.84)';
      ctx.beginPath();if(ctx.roundRect)ctx.roundRect(6,6,84,18,5);else ctx.rect(6,6,84,18);
      ctx.fill();ctx.fillStyle='#9bedfb';ctx.fillText(code,14,19);ctx.restore();
    }
    for(const quality of [.89,.81,.73,.63,.52,.41]){
      const data=c.toDataURL('image/jpeg',quality);
      if(data.startsWith('data:image/jpeg;')&&data.length<790000)return data;
    }
    throw Error('Ảnh quá lớn. Hãy giảm kích thước ảnh và chọn lại.');
  }finally{if(local)URL.revokeObjectURL(url);}
}
function ffForm(a,files=[]){
  const reg=a?.type==='reg';
  const id=a?.code||S.newId('ff'),m=modal((reg?'Ảnh acc REG':a?'Sửa Free Fire':'Nhập Free Fire')+' · '+id,`
    ${!a?'<div class="wh-line ep-actions"><button id="ffWord">Nhập Word FF</button><input id="ffWordFile" hidden type="file" accept=".docx"><button id="ffPaste">Dán ảnh</button></div>':''}
    <label ${reg?'hidden':''}>Giá gốc<input id="ffPrice" placeholder="Ví dụ 500k hoặc 1m3" value="${esc(a?.price)}"></label><p id="ffValue"></p>
    ${reg?'':'<label>Tăng thêm<input id="whMarkup" list="feeHints" placeholder="0đ" value="'+esc(a?S.money(a.markup||0):defaultFee('ff'))+'"></label>'+feeHints()+'<div class="ep-total"><output id="whQuote"></output></div>'}
    <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" hidden id="ffFiles">
    <button id="ffDrop"><strong>+ Chọn ảnh cho cùng một acc</strong><span>Kéo thả hoặc Ctrl+V · JPG, PNG, WebP</span></button>
    <div class="wh-line wh-summary"><strong id="ffCount"></strong><span>Bấm để đặt bìa · Chuột phải hoặc × để bỏ ảnh.</span></div>
    <div id="ffEditPics" class="wh-album"></div>
    <div class="wh-foot"><span id="ffProgress"></span><button id="ffSave" class="wh-primary">${reg?'Lưu ảnh REG':'Lưu acc FF'}</button></div>`,760);
  closeOnLock(m,a||'ff');
  const q=m.q,price=q('#ffPrice'),zone=q('#ffDrop'),grid=q('#ffEditPics'),save=q('#ffSave');
  let list=[],pending=0,sequence=Promise.resolve(),ready=!a;
  const fee=q('#whMarkup');
  const quoteFF=()=>{if(!reg)q('#whQuote').textContent=effectivePrice('ff',S.amount(price.value),entryMoney(fee.value),a);};
  price.oninput=quoteFF;if(fee)fee.oninput=quoteFF;
  quoteFF();if(!reg)price.focus();
  if(!a){
    q('#ffPaste').onclick=()=>pastePictures(addFiles).catch(()=>m.err('Bấm Ctrl+V hoặc chọn ảnh từ máy.'));
    q('#ffWord').onclick=()=>q('#ffWordFile').click();
    q('#ffWordFile').onchange=e=>{
      const file=e.target.files[0];e.target.value='';if(!file)return;
      if(!list.length&&!pending&&!price.value)m.close();
      reviewBook('ff',{file,fee:fee.value});
    };
  }
  function refresh(){
    grid.replaceChildren();
    list.forEach((x,i)=>{
      const wrap=document.createElement('div');wrap.className='wh-tile';
      wrap.innerHTML='<button class="wh-makecover" aria-label="Đặt ảnh '+(i+1)+' làm bìa"><img alt="" src="'+esc(x.url)+'"><span>'+(i?'Ảnh '+(i+1):'Bìa')+'</span></button><button class="wh-discard" aria-label="Bỏ ảnh '+(i+1)+'">✕</button>';
      wrap.firstChild.onclick=()=>{list.splice(i,1);list.unshift(x);refresh();};
      wrap.oncontextmenu=wrap.lastChild.onclick=e=>{e.preventDefault();list.splice(i,1);refresh();};
      grid.append(wrap);
    });
    q('#ffCount').textContent=list.length+' ảnh';
    q('#ffProgress').textContent=pending?'Đang xử lý · còn '+pending+' ảnh':ready?(reg?'Để trống để bỏ ảnh riêng của acc.':'Mã '+id+' nằm trên từng ảnh.'):'Đang đọc album…';
    save.disabled=pending>0||!ready||(!reg&&!list.length);
    zone.disabled=!ready;
  }
  function addFiles(items){
    if(m.ov.busy||!ready)return;
    m.err('');
    if(list.length+pending+items.length>60){m.err('Một acc tối đa 60 ảnh.');return;}
    if(!reg&&!price.value&&!pending&&!list.length){
      const auto=suggestFilePrice(items[0]);
      if(auto){price.value=auto.price;if(auto.markup)fee.value=auto.markup;quoteFF();}
    }
    for(const file of items){
      pending++;
      sequence=sequence.then(async()=>{
        try{
          if(!m.ov.isConnected)return;
          if(!/^image\/(jpeg|jpg|png|webp|avif)$/i.test(file.type))throw Error('Chỉ hỗ trợ JPG, PNG, WebP và AVIF.');
          const url=await resize(file,1920,reg?null:id);list.push({url});
        }catch(e){m.err((file.name||'Ảnh')+' · '+e.message);}
        finally{pending--;if(m.ov.isConnected){if(!pending)refresh();else q('#ffProgress').textContent='Đang xử lý · còn '+pending+' ảnh';}}
      });
    }
    refresh();
  }
  refresh();
  if(a)S.images(a).then(result=>{list=result;ready=true;refresh();}).catch(e=>{m.err(S.errorText(e));q('#ffProgress').textContent='Chưa tải được album.';});
  if(files.length)addFiles(files);
  zone.onclick=()=>q('#ffFiles').click();
  q('#ffFiles').onchange=e=>{addFiles([...e.target.files]);e.target.value='';};
  m.ov.ondragover=e=>{e.preventDefault();zone.classList.add('hover');};
  m.ov.ondragleave=()=>zone.classList.remove('hover');
  m.ov.ondrop=e=>{e.preventDefault();zone.classList.remove('hover');addFiles([...e.dataTransfer.files]);};
  m.exit.push(registerPasteTarget(m.ov,addFiles));
  save.onclick=()=>m.run(save,async()=>{
    const value=S.amount(price.value);
    if(!value)throw Error('Giá chưa hợp lệ. Ví dụ 500k hoặc 1m3.');
    if(!ready||pending||(!reg&&!list.length))throw Error('Chờ xử lý ảnh.');
    const cover=list.length?(a?.photos?.[0]&&a.photos[0]===list[0].key?a.imageUrl:await resize(list[0].url,320)):S.resolve(a.hero,a.skin)?.imageUrl||'';
    if(!reg&&!Number.isSafeInteger(entryMoney(fee.value)))throw Error('Kiểm tra mức tăng.');
    await S.saveFF(id,value,list,cover,a,reg?0:entryMoney(fee.value));
    if(!a)showNew('ff');toast('Đã lưu '+id,list.length+' ảnh · '+S.money(reg?S.viewerAmount(a):value));return true;
  });
}
function zoom(url,caption){
  const m=modal(caption,'<div class="wh-zoom"><img src="'+esc(url)+'" alt="'+esc(caption)+'"></div>',1320);
  m.q('img').onclick=e=>e.target.classList.toggle('wh-big');
  m.ov.onclick=e=>{if(e.target===m.ov)m.close();};
}
function jpegBytes(url){return Uint8Array.from(atob(url.split(',')[1]),x=>x.charCodeAt(0));}
function downloadAlbum(code,urls){
  // A ZIP with stored JPEG entries; no remote service receives the album.
  const chunks=[],directory=[];
  const little=(...fields)=>Uint8Array.from(fields.flatMap(([size,value])=>Array.from({length:size},(_,i)=>value>>>(8*i)&255)));
  const u=n=>[2,n],d=n=>[4,n];
  let offset=0,total=0;
  const table=Array.from({length:256},(_,v)=>{for(let n=0;n<8;n++)v=v&1?0xedb88320^(v>>>1):v>>>1;return v;});
  urls.forEach((url,i)=>{
    const bytes=jpegBytes(url),name=new TextEncoder().encode(code+'-'+String(i+1).padStart(2,'0')+'.jpg');
    let crc=-1;for(const b of bytes)crc=table[(crc^b)&255]^(crc>>>8);
    const date=new Date(),day=(date.getFullYear()-1980)*512+(date.getMonth()+1)*32+date.getDate();
    const fields=[u(20),u(0),u(0),u(0),u(day),d(~crc),d(bytes.length),d(bytes.length),u(name.length),u(0)];
    const h=little(d(0x04034b50),...fields),c=little(d(0x02014b50),u(20),...fields,u(0),u(0),u(0),d(0),d(offset));
    chunks.push(h,name,bytes);directory.push(c,name);
    offset+=h.length+name.length+bytes.length;total+=c.length+name.length;
  });
  const end=little(d(0x06054b50),u(0),u(0),u(urls.length),u(urls.length),d(total),d(offset),u(0));
  const href=URL.createObjectURL(new Blob([...chunks,...directory,end],{type:'application/zip'}));
  const anchor=document.createElement('a');anchor.href=href;anchor.download=code+'.zip';anchor.click();
  setTimeout(()=>URL.revokeObjectURL(href),30000);
}
async function contactSheet(urls){
  const pics=[];
  for(const url of urls)pics.push(await loadPic(url));
  const cols=Math.ceil(Math.sqrt(pics.length)),rows=Math.ceil(pics.length/cols);
  const w=Math.min(Math.max(...pics.map(img=>img.width)),Math.floor(4600/cols),pics.length===1?1920:1400);
  const h=Math.min(Math.ceil(w*Math.max(...pics.map(img=>img.height/img.width))),Math.floor(4600/rows));
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=w*cols;canvas.height=h*rows;
  ctx.fillStyle='#101e30';ctx.fillRect(0,0,canvas.width,canvas.height);
  pics.forEach((pic,i)=>{
    const factor=Math.min(w/pic.width,h/pic.height),x=pic.width*factor,y=pic.height*factor;
    ctx.drawImage(pic,w*(i%cols)+(w-x)/2,h*Math.floor(i/cols)+(h-y)/2,x,y);
  });
  return new Promise((ok,no)=>canvas.toBlob(blob=>blob?ok(blob):no(Error('Không tạo được ảnh ghép.')),'image/png'));
}
let pin='';
async function copyAlbum(code,urls){
  if(!/^\d{8}$/.test(pin))throw Error('Mở J-HUSH-Copy.exe trên Windows rồi nhập 8 số ghép nối. Hoặc chọn Sao chép ảnh ghép.');
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),45000);
  let r;
  try{
    r=await fetch('http://127.0.0.1:37926/album',{method:'POST',mode:'cors',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',
      headers:{'Content-Type':'application/json','X-JH-Pair':pin},body:JSON.stringify({code,images:urls}),signal:controller.signal});
  }catch{throw Error('Chưa kết nối được tiện ích Windows. Kiểm tra cửa sổ tiện ích và quyền mạng cục bộ. Có thể dùng ảnh ghép hoặc ZIP.');}
  finally{clearTimeout(timeout);}
  if(r.status===403)throw Error('Mã ghép nối chưa đúng. Hãy nhập mã hiện tại trong tiện ích Windows.');
  if(!r.ok||Number(await r.text())!==urls.length)throw Error('Chưa chép đủ ảnh. Hãy thử lại hoặc tải ZIP.');
}
async function copySheet(urls){
  if(!navigator.clipboard?.write||!window.ClipboardItem)throw Error('Trình duyệt không cho sao chép ảnh. Hãy tải ZIP.');
  try{await navigator.clipboard.write([new ClipboardItem({'image/png':contactSheet(urls)})]);}
  catch{throw Error('Không thể sao chép ảnh. Hãy cấp quyền bảng nhớ tạm hoặc tải ZIP.');}
}
function details(a){
  if(!a)return;
  const ff=a.type==='ff',album=!!a.photos?.length,can=S.can(a)&&!a.deletedAt;
  const m=modal(a.code+' · '+(S.money(S.viewerAmount(a))),`
    <p class="wh-desc">${esc(a.desc)} ${priceCaption(a)}</p>
    <div class="wh-line wh-tools">
      ${album?`<button id="copyAll" class="wh-primary" disabled>Sao chép tất cả ảnh</button><button id="copyFlat" disabled>Sao chép ảnh ghép</button><button id="saveZip" disabled>Tải ZIP</button>`:''}
      ${!ff?`<button id="regCopy">Chép tên và giá</button>${can&&a.hasLogin?'<button id="showLogin">Xem TK/MK</button>':''}`:''}
      ${!ff&&can&&!a.sold?'<button id="regAlbum">Ảnh acc REG</button>':''}
      ${can?`${!a.sold?'<button id="editThis">Sửa</button>':''}<button id="actThis">Xử lý</button>`:''}
    </div>
    ${album?`<details class="wh-pairing" ${pin||a.photos.length===1?'':'open'}><summary>Ctrl+V nhiều ảnh rời trên Windows</summary>
      <div class="wh-line"><span>Mở J-HUSH-Copy.exe, rồi nhập mã trên cửa sổ tiện ích.</span><input type="password" autocomplete="off" inputmode="numeric" id="whPin" maxlength="8" placeholder="Mã 8 số" aria-label="Mã ghép nối"></div></details>`:''}
    ${!ff&&isStaff()&&S.can(a)&&a.note?'<div class="ep-private"><b>Ghi chú nội bộ</b><br>'+esc(a.note)+'</div>':''}
    <div id="whPrivate"></div><div id="whMsg" role="status"></div>
    <div id="whPhotos" class="wh-album">Đang mở ảnh…</div>`,1080);
  if(S.can(a))closeOnLock(m,a);
  const q=m.q,grid=q('#whPhotos'),msg=q('#whMsg');
  if(can){
    if(!a.sold)q('#editThis').onclick=()=>{m.close();edit(a);};
    q('#actThis').onclick=()=>{m.close();remove(a);};
  }
  function gallery(urls){
    grid.replaceChildren();grid.classList.toggle('wh-single',urls.length===1);
    if(!urls.length){grid.textContent='Trang phục nhập tay chưa có ảnh mẫu.';return;}
    urls.forEach((url,i)=>{
      const b=document.createElement('button');b.className='wh-img';b.setAttribute('aria-label','Phóng to ảnh '+(i+1));
      b.innerHTML='<img referrerpolicy="no-referrer" loading="lazy" src="'+esc(url)+'" alt="Ảnh '+(i+1)+'">';
      b.onclick=()=>zoom(url,a.code+' · '+(i+1)+'/'+urls.length);grid.append(b);
    });
  }
  const bindCopy=(id,work)=>{
    const b=q('#'+id);b.disabled=false;b.onclick=()=>m.run(b,async()=>{msg.textContent='';msg.textContent=await work();});
  };
  if(!ff){
    if(!album)grid.textContent='Acc này chưa có ảnh riêng.';
    if(q('#regAlbum'))q('#regAlbum').onclick=()=>{m.close();ffForm(a);};
    bindCopy('regCopy',async()=>{await navigator.clipboard.writeText(a.hero+' · '+a.skin+' · '+S.money(S.viewerAmount(a))+' · '+a.code);return 'Đã chép thông tin công khai.';});
    if(q('#showLogin')){
      let hideTimer;
      const box=q('#whPrivate'),b=q('#showLogin');
      function hide(){clearTimeout(hideTimer);box.replaceChildren();b.textContent='Xem TK/MK';}
      m.exit.push(hide);
      b.onclick=async()=>{
        if(box.children.length){hide();return;}
        b.disabled=true;
        try{
          const login=await S.readSecret(a);
          if(!m.ov.isConnected||!S.can(a))return;
          for(const [title,v] of [['TK',login.user],['MK',login.pass]]){
            const row=document.createElement('div');row.className='wh-line';
            const value=document.createElement('code');value.textContent=title+' · '+v;
            const copy=document.createElement('button');copy.textContent='Chép '+title;
            copy.onclick=async()=>{try{await navigator.clipboard.writeText(v);msg.textContent='Đã chép '+title+'.';}catch(e){m.err('Trình duyệt không cho phép sao chép.');}};
            row.append(value,copy);box.append(row);
          }
          b.textContent='Ẩn TK/MK';hideTimer=setTimeout(hide,30000);
        }catch(e){m.err(S.errorText(e));}finally{b.disabled=false;}
      };
    }
    if(!album)return;
  }
  const input=q('#whPin');input.value=pin;input.oninput=()=>{pin=input.value.trim();};
  S.images(a).then(files=>{
    if(!m.ov.isConnected)return;
    const urls=files.map(f=>f.url);gallery(urls);
    if(urls.length===1){q('#copyAll').textContent='Sao chép ảnh';q('#copyFlat').hidden=true;}
    bindCopy('copyAll',async()=>{
      if(urls.length===1&&!pin)await copySheet(urls);else await copyAlbum(a.code,urls);
      return 'Đã chép '+urls.length+' ảnh. Mở khung chat và nhấn Ctrl+V.';
    });
    bindCopy('copyFlat',async()=>{await copySheet(urls);return 'Đã chép 1 ảnh ghép gồm '+urls.length+' ảnh. Nhấn Ctrl+V để dán.';});
    q('#saveZip').disabled=false;q('#saveZip').onclick=()=>downloadAlbum(a.code,urls);
    if(navigator.canShare&&navigator.share){
      const files=urls.map((url,i)=>new File([jpegBytes(url)],a.code+'-'+(i+1)+'.jpg',{type:'image/jpeg'}));
      if(navigator.canShare({files})){
        const b=document.createElement('button');b.textContent='Chia sẻ ảnh';b.onclick=()=>navigator.share({files}).catch(e=>{if(e.name!=='AbortError')m.err('Ứng dụng không nhận được album.');});q('.wh-tools').append(b);
      }
    }
  }).catch(e=>{grid.textContent='';m.err(S.errorText(e));});
}
window.Stock={entrance,openManagement,lockLabel,word:k=>unlock(()=>reviewBook(k),k),toggle,guards,priceSlider,start,mode,render,card,bind,add,edit,details,change,remove,restore,isFF:()=>scope==='ff'&&visible()};
})();
