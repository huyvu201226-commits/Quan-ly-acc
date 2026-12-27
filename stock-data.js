/* J-HUSH • shared public listings and independently verified Firebase management sessions.
   No access to private data through the old role, old collections, or the PWA cache. */
(() => {
'use strict';
const norm = value => String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').replace(/['’‘]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const money = n => Number(n).toLocaleString('vi-VN')+'đ';
const amount = v => {
  const s=String(v??'').trim().toLowerCase().replace(/₫/g,'đ');
  if(!/^\d+(?:[.,]\d+)*\s*(?:(?:m|tr|triệu|trieu|k|nghìn|ngàn|nghin|ngan)\d{0,3}|vnd|vnđ|đ|d)?$/.test(s))return 0;
  const n=WordImport.parsePrice(s)?.value;
  return Number.isSafeInteger(n)&&n>0&&n<=1e12?n:0;
};
const base='https://lienquan.garena.vn/wp-content/uploads/';
const remote='https://raw.githubusercontent.com/MLuc24/lien-quan-data/main/data/heroes.json';
const key='jh_skin_catalog_314', reference=window.jhRoster||{roster:{},fix:[],extra:[],aliases:{},pending:[],asOf:''};
const catalog=new Map(), heroes=new Map(), corrections=new Map(), heroKeys=new Map();
const fq=new Map(), byName=new Map();
const safePath=p=>typeof p==='string'&&/^[\w%./() -]+\.(?:jpeg|jpg|png|gif|webp)$/i.test(p)&&!p.includes('..')?base+p:'';
const clean=v=>String(v||'').normalize('NFC').replace(/\s+/g,' ').trim();
function addHero(name,variants=[]){
  name=clean(name);const h=norm(name);
  if(!h||name.length>80||heroes.has(h))return;
  const aliases=(reference.aliases[name]||[]).map(norm);
  heroes.set(h,{name,h,variants,aliases,count:0,portrait:safePath(variants[0]?.[1])});
  for(const id of [h,...aliases])heroKeys.set(id,h);
}
for(const [name,variants] of Object.entries(reference.roster))addHero(name,variants);
for(const [hero,before,after,...terms] of reference.fix){
  const patch={skin:clean(after),names:[before,after,...terms]};
  for(const word of patch.names)corrections.set(norm(hero+' '+word),patch);
}
function prepare([hero,skin,path],info){
  if(typeof hero!=='string'||typeof skin!=='string'||hero.length>80||skin.length>140)return;
  hero=clean(hero);skin=clean(skin);
  const h=norm(hero);
  if(!h)return;
  const raw=skin;
  if(norm(skin).startsWith(h+' ')&&norm(skin.slice(0,hero.length))===h)
    skin=skin.slice(hero.length).replace(/^[\s:–—-]+/,'');
  const patch=corrections.get(norm(hero+' '+raw))||corrections.get(norm(hero+' '+skin));
  skin=patch?.skin||skin;
  const s=norm(skin);
  if(!s||['mac dinh','default','original',h].includes(s))return;
  const id=h+' '+s;
  const url=info?path:safePath(path);
  if(!url||(!info&&!/\.(?:png|jpg|webp|jpeg)$/i.test(url)))return;
  return {hero:heroes.get(h)?.name||hero,skin,h,s,id,imageUrl:url,extra:info||null,
    terms:[...new Set([s,...(patch?.names||[]).map(norm)])]};
}
function merge(rows,fromRemote=false){
  for(const row of rows){
    if(!Array.isArray(row))continue;
    const x=prepare(row);
    if(!x)continue;
    const prior=catalog.get(x.id);
    if(prior?.extra)x.extra={...prior.extra,provider:'Garena'};
    if(!prior||fromRemote)catalog.set(x.id,x);
    addHero(x.hero);
  }
}
function register(map,key,item){
  if(!key)return;
  if(!map.has(key))map.set(key,item);
  else if(map.get(key)!==item)map.set(key,null);
}
const searchCache=new Map();
function reindex(){
  searchCache.clear();
  fq.clear();byName.clear();
  for(const a of heroes.values())a.count=0;
  for(const x of catalog.values()){
    const entry=heroes.get(x.h);
    entry.count++;
    const heroNames=[x.h,...entry.aliases];
    for(const name of x.terms){
      register(byName,name,x);
      for(const hero of heroNames)register(fq,hero+' '+name,x);
    }
    const tokens=[...heroNames,...x.terms];
    x.search=tokens.concat(tokens.map(t=>t.replaceAll(' ',''))).join(' ');
  }
}
merge(window.regSeed||[]);
for(const [hero,skin,url,source,provider] of reference.extra){
  const x=prepare([hero,skin,url],{source,provider});
  if(x&&!catalog.has(x.id))catalog.set(x.id,x);
}
let last=0,stored=[],rosterCache=[];
function addProfiles(rows){
  for(const row of rows){
    if(!Array.isArray(row)||typeof row[0]!=='string'||!safePath(row[1]))continue;
    addHero(row[0],[['',row[1],'']]);
  }
}
try{
  const cached=JSON.parse(localStorage.getItem(key)||'null');
  if(cached&&Array.isArray(cached.data)&&Array.isArray(cached.profiles)){
    stored=cached.data;rosterCache=cached.profiles;
    addProfiles(rosterCache);merge(stored,true);
    if(cached.at>0&&cached.at<=Date.now())last=cached.at;
  }
}catch{}
reindex();
let loading;
async function sync(force=false){
  if(!force&&Date.now()-last<86400000)return;
  if(loading)return loading;
  loading=(async()=>{
    const oldCount=catalog.size,oldHeroes=heroes.size;
    let parsed;
    for(const url of [remote,'https://cdn.jsdelivr.net/gh/MLuc24/lien-quan-data@main/data/heroes.json']){
      const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
      try{
        const r=await fetch(url,{signal:controller.signal,cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer'});
        if(!r.ok)continue;
        const j=await r.json(),profiles=[],data=new Map();
        if(!Array.isArray(j)||j.length<100)continue;
        for(const item of j){
          if(typeof item?.name!=='string'||!Array.isArray(item.skins)||!item.skins.length)continue;
          const portrait=item.portrait?.startsWith?.(base)?item.portrait.slice(base.length):'';
          if(safePath(portrait))profiles.push([item.name,portrait]);
          for(const p of item.skins){
            if(!p?.shortName||!p.splash?.startsWith?.(base))continue;
            if(p.index===1&&!p.shortName.trim())continue;
            const row=[item.name,p.shortName,p.splash.slice(base.length)],x=prepare(row);
            if(x)data.set(x.id,row);
          }
        }
        if(data.size<900||new Set(profiles.map(r=>norm(r[0]))).size<100)continue;
        parsed={profiles,data};break;
      }catch{}finally{clearTimeout(timeout);}
    }
    if(!parsed)throw Error('Chưa nhận đủ dữ liệu từ GitHub. Danh mục hiện có vẫn dùng được.');
    // Keep verified additions and previously seen records even if upstream loses an entry.
    const all=new Map();
    for(const row of stored){const x=Array.isArray(row)&&prepare(row);if(x)all.set(x.id,row);}
    for(const [id,row] of parsed.data)all.set(id,row);
    stored=[...all.values()];
    rosterCache=[...new Map([...rosterCache,...parsed.profiles].map(r=>[norm(r[0]),r])).values()];
    addProfiles(rosterCache);merge(stored,true);reindex();last=Date.now();
    try{localStorage.setItem(key,JSON.stringify({data:stored,profiles:rosterCache,at:last}));}catch{}
    for(const a of rows)if(a.type==='reg')a._search=listingKey(a);
    document.dispatchEvent(new Event('stock:catalog'));
    return {skins:catalog.size-oldCount,heroes:heroes.size-oldHeroes};
  })().finally(()=>{loading=null;});
  return loading;
}
function match(q,limit=12,heroFilter=''){
  const term=norm(q),words=term.split(' '),exact=heroKeys.get(term);
  const tag=heroFilter+'|'+term;
  if(searchCache.has(tag))return searchCache.get(tag).slice(0,limit);
  const result=[];
  for(const x of catalog.values()){
    if(heroFilter&&x.h!==heroFilter)continue;
    if(exact?x.h===exact:words.every(w=>x.search.includes(w)))result.push(x);
  }
  if(term&&!exact){
    const score=x=>x.id===term||x.terms.includes(term)?0:x.s.startsWith(term)||x.h.startsWith(term)?1:2;
    result.sort((a,b)=>score(a)-score(b));
  }
  if(searchCache.size>=40)searchCache.delete(searchCache.keys().next().value);
  searchCache.set(tag,result);
  return result.slice(0,limit);
}
function resolve(hero,skin){
  const h=heroKeys.get(norm(hero))||norm(hero),s=norm(skin);
  if(!s)return null;
  const direct=(h&&fq.get(h+' '+s))||fq.get(s)||byName.get(s);
  return direct&&(!h||direct.h===h)?direct:null;
}
function listingKey(a){
  const found=a.type==='reg'&&resolve(a.hero,a.skin);
  return norm([a.hero,a.skin,a.id,found?.search,a.supplier].join(' '));
}
// Word tables and paragraphs are read locally. Only explicit hero and skin fields can become listing text.
const field=v=>({tuong:'hero','ten tuong':'hero',hero:'hero','trang phuc':'skin','ten trang phuc':'skin',skin:'skin','ten skin':'skin','gia goc':'price','gia nguon':'sourcePrice','gia nhap':'sourcePrice','nguon':'supplier','nguoi cung cap':'supplier','ten nguon':'supplier','tang them':'markup','gia tang':'markup','muc tang':'markup','gia tang them':'markup',gia:'price','gia ban':'price','gia vnd':'price','gia d':'price',price:'price','tai khoan':'user','ten dang nhap':'user',tk:'user',user:'user',username:'user','mat khau':'pass',mk:'pass',pass:'pass',password:'pass'})[norm(v)];
function parseRows(lines,defaults={}){
  const out=[];let group={...defaults},pending={},header=null;
  const emit=(item,inherit=true)=>{
    const r={...(inherit?group:{}),...item};
    if(!Object.values(item).some(Boolean))return;
    const hit=resolve(r.hero,r.skin);
    if(hit)Object.assign(r,{hero:hit.hero,skin:hit.skin});
    out.push(r);
  };
  function flush(){
    if(!Object.keys(pending).length)return;
    if(pending.skin)group={hero:pending.hero||'',skin:pending.skin,price:pending.price||''};
    emit(pending);pending={};
  }
  function pair(values){
    if(pending.skin||pending.price||pending.hero){
      if(pending.user||pending.pass)flush();
      else {group={...group,...pending};pending={};}
    }
    emit({user:values[0],pass:values.slice(1).join('|')});
  }
  for(const raw of lines){
    const line=(Array.isArray(raw)?raw.join('\t'):String(raw)).trim();
    if(!line||/^(?:acc\s*|tài khoản\s*)?\d+[.:)]$/iu.test(line)||/^acc\s*\d+$/iu.test(line))continue;
    const parts=Array.isArray(raw)?raw.map(x=>x.trim()):line.split(/\t|\s*\|\s*|\s*;\s*/).map(s=>s.trim());
    if(!Array.isArray(raw)&&parts.length>1)parts[0]=parts[0].replace(/^(?:acc\s*\d+\s*[:.)-]\s*|\d+[.)]\s+)/i,'');
    const labels=parts.map(field);
    if(labels.filter(Boolean).length>=2&&labels.some(l=>['skin','user','price'].includes(l))){
      if(labels.includes('user')&&!labels.includes('skin')&&pending.skin&&!pending.user){group={...pending};pending={};}
      else flush();
      header=labels;continue;
    }
    if(header&&parts.length>=2){
      const r={};header.forEach((k,i)=>{if(k)r[k]=parts[i]||'';});
      if(header.includes('skin'))emit(r,false);else if(header.includes('user')&&header.every(k=>!k||k==='user'||k==='pass'))pair([r.user||'',r.pass||'']);else emit(r);
      continue;
    }
    header=null;
    const txt=line.replace(/^\s*(?:acc\s*)?\d+\s*[.:)\-]\s*(?=[^\d])/i,'');
    const fields=Array.from(txt.matchAll(/(?:^|[\s|;,])((?:tên\s+)?(?:tướng|tuong|trang phục|trang phuc|skin)|giá(?: bán| gốc| nguồn| nhập| tăng(?: thêm)?)?|gia(?: ban| goc| nguon| nhap| tang(?: them)?)?|nguồn|nguon|người cung cấp|nguoi cung cap|tăng thêm|tang them|mức tăng|muc tang|tk|tài khoản|tai khoan|mk|mật khẩu|mat khau|user(?:name)?|pass(?:word)?)\s*[:=]\s*/giu));
    if(fields.length){
      for(let i=0;i<fields.length;i++){
        const m=fields[i],k=field(m[1]);if(!k)continue;
        let value=txt.slice(m.index+m[0].length,fields[i+1]?.index??txt.length).trim();
        if(fields[i+1])value=value.replace(/(?:\s+[-–—]|[|;,])$/,'').trim();
        if(k in pending||((k==='hero'||k==='skin')&&pending.user&&pending.pass))flush();
        pending[k]=value;
      }
      continue;
    }
    const p=parts.slice();
    if(p.length===1&&/^acc\s*\d+\s*[:.)-]/i.test(line)&&(pending.skin||group.skin)){
      const parts=line.replace(/^acc\s*\d+\s*[:.)-]\s*/i,'').match(/^(\S+?)\s*[:\s]\s*(.+)$/);
      if(parts){pair(parts.slice(1));continue;}
    }
    if(p.length===1&&amount(txt)&&pending.skin&&!pending.price){pending.price=txt;continue;}
    if(p.length===1&&!amount(txt)&&!pending.skin&&pending.price&&resolve('',txt)){pending.skin=txt;continue;}
    if(p.length>=3&&/^(?:acc\s*)?\d+[.)]?$/i.test(p[0])&&!amount(p[1]))p.shift();
    if(p.length===2&&(group.skin||(pending.skin&&pending.price))&&(!amount(p[1])||!resolve('',p[0])&&!/\d\s*(?:k|m|tr|đ|vnđ|vnd)\d*$/i.test(p[1]))){
      pair(p);continue;
    }
    flush();
    if(p.length>=5){emit({hero:p[0],skin:p[1],price:p[2],user:p[3],pass:p.slice(4).join('|')},false);continue;}
    if(p.length===4){emit({skin:p[0],price:p[1],user:p[2],pass:p[3]},false);continue;}
    if(p.length===3&&amount(p[2])){emit({hero:p[0],skin:p[1],price:p[2]},false);continue;}
    if(p.length===2&&amount(p[1])){pending={skin:p[0],price:p[1]};continue;}
    if(p.length===2&&amount(p[0])&&resolve('',p[1])){pending={skin:p[1],price:p[0]};continue;}
    const prefixed=txt.match(/^(\d[\d.,]*\s*(?:k|m\d*|tr\d*|đ|₫|vnđ|vnd))\s*[-–—:]?\s+(.+)$/iu);
    if(prefixed&&amount(prefixed[1])&&resolve('',prefixed[2])){pending={skin:prefixed[2],price:prefixed[1]};continue;}
    const sep=txt.match(/^(.+?)\s*(?:[-–—:]|\s)\s*(\d[\d.,]*\s*(?:[kKmM]\d*|tr\d*|đ|₫|vnđ|vnd)?)$/iu);
    if(sep&&!resolve('',txt)&&amount(sep[2])){pending={skin:sep[1].trim(),price:sep[2]};continue;}
    if(/^(?:acc\s*)?\d+[.:)]?$/i.test(line)||/^danh sach|^kho acc|^j hush/.test(norm(line)))continue;
    if(resolve('',txt)){pending={skin:txt};continue;}
    emit({issue:'Chưa nhận dạng được dòng này. Hãy sửa hoặc bỏ dòng.'},false);
  }
  flush();return out;
}
async function readWord(file){return window.EntryWord.read(file,'reg');}
// No offline writes of credentials. A distinct, signed-in app has to pass both access tests.

const credentialsHelp='Kiểm tra email và mật khẩu của tài khoản trong Authentication → Users. Nếu chưa tạo tài khoản, hãy nhờ chủ kho thêm email vào đúng dự án.';
const providerHelp='Trong Firebase, mở Authentication → Sign-in method, bật Email/Password và bấm Save.';
const authTips={
  'invalid-credential':credentialsHelp,'invalid-login-credentials':credentialsHelp,
  'wrong-password':credentialsHelp,'user-not-found':credentialsHelp,
  'operation-not-allowed':providerHelp,'password-login-disabled':providerHelp,
  'configuration-not-found':'Dự án chưa có cấu hình xác thực phù hợp. Mở Authentication → Get started. '+providerHelp,
  'invalid-email':'Email chưa đúng định dạng. Kiểm tra lại email quản lý.',
  'missing-password':'Vui lòng nhập mật khẩu tài khoản Firebase.',
  'network-request-failed':'Không kết nối được máy chủ xác thực. Hãy kiểm tra mạng rồi thử lại.',
  'too-many-requests':'Firebase đang tạm giới hạn yêu cầu. Hãy chờ rồi thử lại.',
  'user-disabled':'Tài khoản đã bị vô hiệu hóa. Nhờ chủ kho kiểm tra trong Authentication → Users.',
  'unauthorized-domain':'Kiểm tra tên miền đang dùng tại Authentication → Settings → Authorized domains.',
  'invalid-api-key':'Kiểm tra cấu hình ứng dụng web của dự án trong firebase-config.js.',
  'app-not-authorized':'Kiểm tra cấu hình ứng dụng web và giới hạn khóa API đối với địa chỉ đang mở.',
  'multi-factor-auth-required':'Tài khoản yêu cầu xác thực hai bước. Biểu mẫu hiện chưa hỗ trợ bước này.',
  'internal-error':'Dịch vụ xác thực chưa phản hồi như dự kiến. Kiểm tra kết nối và cấu hình dự án.',
  'web-storage-unsupported':'Trình duyệt đang chặn lưu trữ cần thiết cho phiên này.'
};
const errorText=e=>{
  const c=String(e?.code||'');
  if(c.startsWith('auth/')){
    const safe=/^auth\/[a-z0-9-]{1,70}$/i.test(c)?c:'auth/unknown';
    return (authTips[safe.slice(5)]||'Chưa xác thực được. Kiểm tra phương thức Email/Password và tài khoản ở đúng dự án.')+' ('+safe+')';
  }
  if(c.includes('permission-denied'))return 'Kiểm tra UID và Rules đúng kho. Nếu REG có ghi chú, cập nhật quyền trường note ở Firebase 1. (permission-denied)';
  if(c==='unavailable'||c==='deadline-exceeded')return 'Chưa kết nối được Firestore. Kiểm tra mạng rồi thử lại. ('+c+')';
  return e?.message||'Chưa lưu được, hãy kiểm tra kết nối.';
};
// Only grant a management session after server-side checks for this specific inventory.
function makeStore(cfg,prefix,origin){
const isReg=origin==='reg1',isFF=origin==='ff2',separate=isReg||isFF;
const name=isReg?'REG':isFF?'Free Fire':'kho cũ';
let cloud,auth,publicDB,stop,admin=false,rows=[],issue='',ready=false;
let privateDB,starting,epoch=0,serial=Promise.resolve(),activeUID='';
const binding='acc_wh_'+origin;
const bound=()=>separate&&!!warehouseLogin&&isStaff()&&!leavingApp&&
  localStorage.getItem('acc_wh_login')===warehouseLogin&&localStorage.getItem(binding)===warehouseLogin;
function forget(){
  if(separate&&localStorage.getItem(binding)===warehouseLogin)localStorage.removeItem(binding);
}
function schedule(work){
  const task=serial.then(work);
  serial=task.catch(()=>{});
  return task;
}
function deactivate(){
  const wasManaging=admin;
  admin=false;activeUID='';reviewer=false;cloud=publicDB;
  if(wasManaging){flushPhotos();if(publicDB)watch();}
}
if(separate)window.addEventListener('storage',e=>{
  if(e.key===binding&&e.oldValue===warehouseLogin&&!bound()){
    ++epoch;deactivate();
  }
});
async function management(){
  if(!isStaff()||!publicDB)throw Error('Hãy đăng nhập quản trị và kiểm tra cấu hình kho.');
  if(!starting)starting=(async()=>{
    const tag='jh-317-'+origin;
    const app=firebase.apps.find(a=>a.name===tag)||firebase.initializeApp(cfg,tag);
    if(!window.jhWarehouseProject(app.options,isFF?2:1))throw Error('Sai dự án quản lý.');
    privateDB=app.firestore();auth=app.auth();
    if(!separate){
      await auth.setPersistence(firebase.auth.Auth.Persistence.NONE);
      await auth.signOut();
    }else{
      // Wait for the first SDK signal before reading currentUser, including after a reload.
      await new Promise((resolve,reject)=>{
        auth.onAuthStateChanged(user=>{
          if(admin&&user?.uid!==activeUID){
            ++epoch;forget();deactivate();
          }
          resolve();
        },reject);
      });
    }
  })().catch(e=>{starting=null;throw e;});
  await starting;
}
async function requestReset(email){
  await management();
  auth.languageCode='vi';
  await auth.sendPasswordResetEmail(email);
}
function requireAdmin(){if(issue)throw Error(issue);if(!admin||!activeUID||activeUID!==auth?.currentUser?.uid||!isStaff()||leavingApp)throw Error('Hãy mở quản lý kho bằng Firebase trước.');}
function notify(){refreshStores();}
// Public cards only store the final amount. Base prices and pending proposals are
// synchronized in an admin-only collection. Both halves share a revision tag.
const priceRef=id=>cloud.collection(prefix+'_prices').doc(id);

let reviewer=false,priceRows=new Map(),listings=new Map(),tick=null;

function combineRows(){
  const next=[];
  for(const [id,raw] of listings){
    if(isReg?raw.type!=='reg':isFF?raw.type!=='ff':!['ff','reg'].includes(raw.type))continue;
    const price=admin?priceRows.get(id):null;
    if(admin&&raw.priceRev&&price?.priceRev!==raw.priceRev)continue;
    const privateData=price&&price.priceRev===raw.priceRev?price:null;
    const a={...raw,_stock:true,_origin:origin,id,code:id,priceApproval:'approved',saleAmount:raw.amount};
    if(privateData){
      a.amount=privateData.base;
      a.price=money(privateData.base);
      a.markup=privateData.markup||null;
      a.supplier=privateData.supplier||'';
      if(a.type==='reg')a.note=privateData.note||'';
      if(a.type==='reg'&&Number.isSafeInteger(privateData.sourcePrice))a.sourcePrice=privateData.sourcePrice;
      a.markupStatus=privateData.status;
      a.priceApproval=privateData.status==='pending'?'pending':'approved';
      a.markupBy='Quản lý '+(a.type==='reg'?'REG':'FF');
    }
    a._search=listingKey(a);
    next.push(a);
  }
  rows=next;notify();
}
function watch(){
  stop?.();ready=false;issue='';rows=[];listings.clear();priceRows.clear();
  const col=cloud.collection(prefix);
  const query=admin?col:col.where('sold','==',false).where('deletedAt','==',null);
  const offs=[];let closed=false,loaded=false,priced=!admin,failed=false;
  stop=()=>{closed=true;offs.forEach(fn=>fn());clearTimeout(tick);};
  function fail(e){
    if(closed)return;
    failed=true;clearTimeout(tick);listings.clear();priceRows.clear();ready=false;
    if(admin&&separate&&['permission-denied','unauthenticated'].includes(e?.code)){
      lock().catch(()=>{});
      document.dispatchEvent(new CustomEvent('stock:revoked',{detail:name}));
      return;
    }
    issue=errorText(e);combineRows();
  }
  const stale=new Set(),validId=isFF?/^JH[A-Z0-9]{8}$/:isReg?/^RG[A-Z0-9]{8}$/:/^(JH|RG)[A-Z0-9]{7}$/;
  function merge(s,map){
    if(closed||failed)return;
    if(!admin&&!loaded&&s.metadata?.fromCache){stale.add(map);return;}
    if(s.metadata?.hasPendingWrites){stale.add(map);return;}
    if(s.docChanges&&!stale.delete(map)){
      const changes=s.docChanges();
      if(!changes.length&&(map===listings?loaded:priced))return;
      for(const {type,doc} of changes){
        if(!validId.test(doc.id))continue;
        if(type==='removed')map.delete(doc.id);else map.set(doc.id,doc.data());
      }
    }else{map.clear();for(const doc of s.docs)if(validId.test(doc.id))map.set(doc.id,doc.data());}
    if(map===listings)loaded=true;else priced=true;
    if(loaded&&priced){
      ready=true;issue='';clearTimeout(tick);tick=setTimeout(combineRows,18);
    }
  }
  const subscribe=(q,map)=>window.jhTrial?q.onSnapshot(s=>merge(s,map),fail):q.onSnapshot({includeMetadataChanges:true},s=>merge(s,map),fail);
  if(admin)offs.push(subscribe(cloud.collection(prefix+'_prices'),priceRows));
  offs.push(subscribe(query,listings));
  combineRows();
}
function pricing(base,markup,prev){
  const fee=Number(markup||0);
  if(!Number.isSafeInteger(fee)||fee<0||!Number.isSafeInteger(base+fee))throw Error('Mức tăng không hợp lệ.');
  const status=fee?(reviewer||prev?.markup===fee&&prev.markupStatus==='approved'?'approved':'pending'):null;
  const total=base+(status==='approved'?fee:0);
  const rev=(prev?.rev||0)+1;
  return {sale:{price:money(total),amount:total,priceRev:rev},private:{base,markup:fee,status,priceRev:rev}};
}
// Internal purchase costs never enter the sale document or sale history.
function includeSource(rates,item){
  if(isFF||item.type==='ff')return;
  const supplier=String(item.supplier||'').trim(),cost=item.sourcePrice;
  if(supplier.length>200)throw Error('Tên người cung cấp tối đa 200 ký tự.');
  if(supplier)rates.private.supplier=supplier;
  const note=String(item.note||'').trim();
  if(note.length>1200)throw Error('Ghi chú REG quá dài.');
  if(note)rates.private.note=note;
  if(cost!=null&&cost!==''){
    if(!Number.isSafeInteger(cost)||cost<0)throw Error('Giá nguồn không hợp lệ.');
    rates.private.sourcePrice=cost;
  }
}
async function approvePrice(a,fee){
  requireAdmin();
  if(!reviewer)throw Error('Cần tài khoản chủ kho để duyệt giá.');
  const p=pricing(a.amount,fee,a);
  await cloud.runTransaction(async tx=>{
    const r=ref(a.id);checkVersion(await tx.get(r),a);
    tx.update(r,{...p.sale,rev:a.rev+1,updatedAt:Date.now()});
    includeSource(p,a);
    tx.set(priceRef(a.id),p.private);
  });
}
function init(){
  if(publicDB)return;
  const slot=isFF?2:1,shared=isFF?db2:db;
  if(!window.jhWarehouseProject(cfg,slot)||!shared||shared.app.options.projectId!==cfg.projectId){
    issue='Cấu hình Firebase '+slot+' chưa đúng. Kiểm tra firebase-config.js của trang quản lý.';
    notify();return;
  }
  cloud=publicDB=shared;
  watch();
}
function unlock(email,password,remember=false){
  if(admin)return Promise.resolve(true);
  const attempt=++epoch;
  return schedule(()=>authenticate(attempt,false,email,password,separate&&remember));
}
function restore(){
  if(!bound())return Promise.resolve(false);
  const attempt=++epoch;
  return schedule(()=>authenticate(attempt,true,'','',true));
}
async function authenticate(attempt,resuming,email,password,remember){
  const cancelled=()=>attempt!==epoch||!isStaff()||leavingApp;
  if(cancelled())return false;
  await management();
  if(cancelled())return false;
  let verifiedUID='';
  try{
    if(resuming){
      if(!bound())return false;
      if(!auth.currentUser){forget();return false;}
    }else{
      if(separate){
        forget();
        const p=firebase.auth.Auth.Persistence;
        await auth.setPersistence(remember&&warehouseLogin?p.LOCAL:p.NONE);
      }
      if(cancelled())return false;
      await auth.signInWithEmailAndPassword(email,password);
    }
    verifiedUID=auth.currentUser?.uid||'';
    if(!verifiedUID)throw Error('Phiên Firebase chưa sẵn sàng. Hãy thử lại.');
    if(separate&&verifiedUID!==window.JH_OWNER_HINTS[isFF?'ff':'reg']){
      throw Object.assign(Error('UID đăng nhập khác UID chủ kho trên '+cfg.projectId+'. Hãy kiểm tra lại tài khoản.'),{code:'stock/wrong-owner'});
    }
    const restricted=isFF?[prefix+'_prices']:[prefix+'_private',prefix+'_prices'];
    const read=(database,collection,id)=>database.collection(collection).doc(id).get({source:'server'});
    async function mustDeny(db,path,id){
      try{await read(db,path,id);}
      catch(e){if(e.code==='permission-denied')return;throw e;}
      throw Object.assign(Error('Quyền đọc quá rộng ở '+path+'. Dừng để bảo vệ dữ liệu riêng.'),{code:'stock/public-access'});
    }
    const rights=prefix+'_rights';
    const [owner]=await Promise.all([
      read(privateDB,rights,'owner').then(()=>true).catch(e=>{
        if(!separate&&e.code==='permission-denied')return false;
        throw e;
      }),
      ...(separate?[mustDeny(privateDB,rights,'denied-probe')]:[]),
      ...restricted.flatMap(path=>[
        read(privateDB,path,'permission-check'),mustDeny(publicDB,path,'permission-check')
      ])
    ]);
    if(cancelled()||auth.currentUser?.uid!==verifiedUID||(resuming&&!bound()))throw Error('Phiên quản lý đã kết thúc.');
    if(remember&&warehouseLogin&&localStorage.getItem('acc_wh_login')===warehouseLogin)localStorage.setItem(binding,warehouseLogin);
    cloud=privateDB;activeUID=verifiedUID;
    reviewer=owner&&myRole==='superadmin';admin=true;watch();
    return true;
  }catch(e){
    deactivate();
    // Retain an existing session through a network outage, without granting offline access.
    if(!resuming||!['unavailable','deadline-exceeded','auth/network-request-failed'].includes(e.code)){
      forget();
      await auth.signOut().catch(()=>{});
    }
    if(verifiedUID){
      const msg=e.code==='permission-denied'?'Email đã đăng nhập được. Firestore từ chối quyền kho. Đối chiếu UID dưới đây với Rules của dự án '+cfg.projectId+' rồi kiểm tra lại sau khi Publish. (permission-denied)':errorText(e);
      throw Object.assign(new Error(msg),{verifiedUID});
    }
    throw e;
  }
}
function lock(){
  ++epoch;
  forget();deactivate();
  return schedule(async()=>{
    if(starting)await starting.catch(()=>{});
    if(auth)await auth.signOut();
  });
}
const ref=id=>cloud.collection(prefix).doc(id);
const secret=id=>cloud.collection(prefix+'_private').doc(id);
const photo=(id,k)=>ref(id).collection('photos').doc(k);
const checkVersion=(snap,a)=>{if(!snap.exists||snap.data().rev!==a.rev)throw Error('Acc đã thay đổi trên máy khác. Mở lại acc trước khi sửa.');};
async function update(a,changes){
  requireAdmin();
  return cloud.runTransaction(async tx=>{
    const r=ref(a.id);checkVersion(await tx.get(r),a);
    tx.update(r,{...changes,rev:a.rev+1,updatedAt:Date.now()});
  });
}
async function readSecret(a){
  requireAdmin();if(isFF)throw Error('Kho FF chỉ lưu giá và ảnh.');const snap=await secret(a.id).get({source:'server'});
  if(a.hasLogin&&!snap.exists)throw Error('Không đọc được TK/MK. Dừng để tránh ghi đè.');
  return snap.data()||{user:'',pass:''};
}
function newId(type){
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return (type==='ff'?'JH':'RG')+Array.from(crypto.getRandomValues(new Uint8Array(separate?8:7)),n=>alphabet[n%32]).join('');
}
function newRecord(type,id,price){
  const now=Date.now();
  return {type,code:id,amount:price,price:money(price),addedAt:now,updatedAt:now,sold:false,deletedAt:null,remindDone:false,rev:1};
}
async function saveReg(group,original,markup=0){
  requireAdmin();
  if(isFF||(!isReg&&!original)||original&&original.type!=='reg')throw Error('Sai nơi lưu acc REG.');
  if(!group.length||original&&group.length!==1)throw Error('Danh sách chưa hợp lệ.');
  const ids=group.map(()=>original?.id||newId('reg'));
  if(new Set(ids).size!==ids.length)throw Error('Trùng mã. Thử lưu lại.');
  const prepared=group.map((x,i)=>{
    const price=amount(x.price),hit=resolve(x.hero,x.skin);
    if(!x.hero||!x.skin||!price||!!x.user!==!!x.pass)throw Error('Hãy kiểm tra đủ trường cho từng dòng.');
    const data={hero:x.hero,skin:x.skin,amount:price,price:money(price),desc:x.hero+' • '+x.skin,imageUrl:original?.photos?.length?original.imageUrl:hit?.imageUrl||'',hasLogin:!!x.user,updatedAt:Date.now()};
    const rates=pricing(price,x.markup==null?markup:x.markup,original);
    includeSource(rates,x);
    const photos=[];
    if(x.album?.length){
      if(original||!isReg||x.album.length>60||!x.cover)throw Error('Kiểm tra lại ảnh riêng của acc.');
      data.storageBytes=0;
      for(const jpeg of x.album){
        if(!jpeg.startsWith('data:image/jpeg;base64,')||jpeg.length>=800000)throw Error('Ảnh không hợp lệ.');
        data.storageBytes+=jpeg.length;
        photos.push({key:ref(ids[i]).collection('photos').doc().id,jpeg});
      }
      data.photos=photos.map(p=>p.key);
      data.imageUrl=x.cover;
    }
    return {id:ids[i],photos,data:{...data,...rates.sale},rates,login:x.user?{user:x.user,pass:x.pass}:null};
  });
  if(prepared.reduce((n,p)=>n+(p.data.storageBytes||0)+(p.data.imageUrl?.length||0),0)>8500000)
    throw Error('Album quá lớn. Bớt ảnh rồi bổ sung trong Ảnh acc REG.');
  // Keep each submitted group atomic, including the private documents.
  await cloud.runTransaction(async tx=>{
    const snapshots=await Promise.all(ids.map(id=>tx.get(ref(id))));
    if(original)checkVersion(snapshots[0],original);
    else if(snapshots.some(s=>s.exists))throw Error('Trùng mã ngẫu nhiên. Thử lưu lại.');
    for(const {id,data,login,rates,photos} of prepared){
      for(const p of photos)tx.set(photo(id,p.key),{jpeg:p.jpeg});
      tx.set(priceRef(id),rates.private);
      if(original)tx.update(ref(id),{...data,rev:original.rev+1});
      else tx.set(ref(id),{...newRecord('reg',id,data.amount),...data});
      if(login)tx.set(secret(id),login);
      else if(original?.hasLogin)tx.delete(secret(id));
    }
  });
  return ids;
}
// Only cache a small, rev-specific set of photos, never credentials.
let photoBytes=0;
const photoCache=new Map();
function flushPhotos(){photoCache.clear();photoBytes=0;}
function putPhoto(key,url){
  if(photoCache.has(key))return;
  photoBytes+=url.length;photoCache.set(key,url);
  while(photoBytes>6500000){
    const first=photoCache.keys().next().value;
    photoBytes-=photoCache.get(first).length;photoCache.delete(first);
  }
}
async function images(a){
  if(!a.photos?.length)return [];
  const files=[];
  for(let i=0;i<a.photos.length;i+=4){
    const part=await Promise.all(a.photos.slice(i,i+4).map(async k=>{
      const tag=a.id+'/'+a.rev+'/'+k;
      if(photoCache.has(tag))return {key:k,url:photoCache.get(tag)};
      const snap=await photo(a.id,k).get();
      const url=snap.data()?.jpeg;
      if(!url?.startsWith('data:image/jpeg;base64,'))throw Error('Thiếu ảnh trong album. Hãy tải lại, chưa sao chép ảnh nào.');
      putPhoto(tag,url);return {key:k,url};
    }));
    files.push(...part);
  }
  return files;
}
async function saveFF(id,price,list,cover,original,markup=0){
  requireAdmin();
  const reg=original?.type==='reg';
  if(!original&&!isFF)throw Error('Acc FF mới cần Firebase 2.');
  if(!price||(!reg&&!list.length)||list.length>60)throw Error('Nhập giá và chọn từ 1 đến 60 ảnh.');
  const added=list.filter(x=>!x.key);
  const keys=list.map(x=>x.key||ref(id).collection('photos').doc().id);
  const removed=(original?.photos||[]).filter(k=>!keys.includes(k));
  const data={amount:price,price:money(price),imageUrl:cover,photos:keys,desc:reg?original.desc:'Free Fire · '+list.length+' ảnh',updatedAt:Date.now(),storageBytes:list.reduce((n,x)=>n+x.url.length,0)};
  // Changing a REG album must not modify the price, supplier or approval state.
  const rates=reg?null:pricing(price,markup,original);
  if(reg){delete data.amount;delete data.price;}
  else Object.assign(data,rates.sale);
  const bytes=added.reduce((n,x)=>n+x.url.length,0);
  if(bytes>8500000)throw Error('Lần lưu này quá lớn. Hãy chia ảnh thành nhiều lần bằng nút Sửa.');
  await cloud.runTransaction(async tx=>{
    const snap=await tx.get(ref(id));
    if(original)checkVersion(snap,original);
    else if(snap.exists)throw Error('Trùng mã. Hãy mở lại cửa sổ nhập.');
    if(!reg)tx.set(priceRef(id),rates.private);
    if(original)tx.update(ref(id),{...data,rev:original.rev+1});
    else tx.set(ref(id),{...newRecord('ff',id,price),...data});
    list.forEach((x,i)=>{if(!x.key)tx.set(photo(id,keys[i]),{jpeg:x.url});});
    removed.forEach(k=>tx.delete(photo(id,k)));
  });
}
  function retry(){
    if(!cloud||!issue||!isStaff())return false;
    watch();return true;
  }
  return {retry,init,unlock,restore,lock,requestReset,approvePrice,readSecret,update,images,saveReg,saveFF,newId,
    project:cfg.projectId,collection:prefix,
    get db(){return cloud;},get rows(){return rows;},get admin(){return admin;},get reviewer(){return reviewer;},
    get issue(){return issue;},get ready(){return ready;}};
}
const legacy=makeStore(firebaseConfig,'jh_stock','legacy');
const reg1=makeStore(firebaseConfig,'jh_reg','reg1');
const ff2=makeStore(typeof firebaseConfig2==='object'&&firebaseConfig2||{},'jh_ff','ff2');
const projects={legacy,reg1,ff2};
function store(a){
  if(typeof a==='string'){
    if(a==='reg')return reg1;
    if(a==='ff')return ff2;
    if(a==='legacy'||a==='classic')return legacy;
  }else if(a && Object.hasOwn(projects,a._origin))return projects[a._origin];
  throw Error('Không xác định được kho gốc. Hãy tải lại trang.');
}
const viewerAmount=a=>Number(a.saleAmount??a.amount);
let rows=[],indexed={reg:[],ff:[],sold:{reg:[],ff:[]},max:0};
function refreshStores(){
  const parts={reg:[],ff:[],sold:{reg:[],ff:[]},max:0};
  rows=reg1.rows.concat(ff2.rows,legacy.rows);
  for(const a of rows){
    if(a.deletedAt)continue;
    (a.sold?parts.sold:parts)[a.type].push(a);
    if(!a.sold&&a.type==='ff')parts.max=Math.max(parts.max,a.amount);
  }
  for(const group of [parts,parts.sold])for(const k of ['reg','ff'])group[k].sort((x,y)=>y.addedAt-x.addedAt);
  indexed=parts;
  document.dispatchEvent(new Event('stock:change'));
}
function message(k){
  if(!['reg','ff'].includes(k))return '';
  const db=store(k),name=k==='reg'?'REG':'Free Fire';
  if(db.issue){
    if(!isStaff())return legacy.ready&&legacy.rows.some(a=>a.type===k)?'Đang hiển thị acc '+name+' từ kho cũ.':'Chưa tải được dữ liệu '+name+'.';
    if(db.issue.includes('permission-denied')){
      const detail=db.admin?'Chưa có quyền đọc dữ liệu quản lý.':'Chưa có quyền xem danh sách. Kiểm tra Rules của Firebase '+(k==='reg'?'1':'2')+'.';
      return name+' · '+detail+' (permission-denied)'+(legacy.ready&&legacy.rows.some(a=>a.type===k)?' Đang hiển thị acc cũ.':'');
    }
    return name+' · '+(db.project||'Thiếu cấu hình')+' · '+db.issue+(legacy.ready&&legacy.rows.some(a=>a.type===k)?' Vẫn hiển thị acc từ kho cũ.':'');
  }
  if(isStaff()&&legacy.issue&&!legacy.issue.includes('permission-denied'))return 'Chưa tải được dữ liệu kho cũ ở '+legacy.project+'.';
  return '';
}
window.StockData={
  resolve,match,catalog,heroes,reference,heroKeys,get lastSync(){return last;},sync,parseRows,readWord,norm,amount,money,errorText,viewerAmount,
  init:()=>Promise.all([legacy.init(),reg1.init(),ff2.init()]),
  project:k=>store(k).project,
  denied:k=>store(k).issue.includes('permission-denied'),
  connected:k=>store(k).ready,
  retry:k=>['reg','ff'].includes(k)&&store(k).retry(),
  can:a=>store(a).admin,
  owns:a=>store(a).reviewer,
  manages:k=>store(k).admin||(['reg','ff'].includes(k)&&legacy.admin),
  canRead:k=>store(k).ready||(['reg','ff'].includes(k)&&legacy.ready&&legacy.rows.some(a=>a.type===k)),
  legacyStatus:()=>legacy.issue,message,
  requestReset:(email,k)=>store(k).requestReset(email),
  unlock:(email,pw,k='reg',remember=false)=>store(k).unlock(email,pw,remember),
  restore:k=>store(k).restore(),
  lock:k=>k?store(k).lock():Promise.all([legacy.lock(),reg1.lock(),ff2.lock()]),
  newId:k=>store(k).newId(k),
  saveReg:(batch,a,markup)=>(a?store(a):reg1).saveReg(batch,a,markup),
  saveFF:(id,p,list,cover,a,fee)=>(a?store(a):ff2).saveFF(id,p,list,cover,a,fee),
  readSecret:a=>store(a).readSecret(a),
  update:(a,val)=>store(a).update(a,val),
  approvePrice:(a,v)=>store(a).approvePrice(a,v),
  images:a=>store(a).images(a),
  dbFor:a=>store(a).db,
  collectionFor:a=>store(a).db.collection(store(a).collection),
  get indexed(){return indexed;},get rows(){return rows;},get admin(){return reg1.admin||ff2.admin||legacy.admin;},
  get ready(){return reg1.ready||ff2.ready||legacy.ready;},
  get issue(){return reg1.issue||ff2.issue||(legacy.issue.includes('permission-denied')?'':legacy.issue);},
  get reviewer(){return reg1.reviewer||ff2.reviewer||legacy.reviewer;},get db(){return legacy.db;}
};
})();
