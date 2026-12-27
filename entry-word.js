// Parse text and images locally, in the order in which they occur in the Word body.
// No linked media, external relationships or document code is executed.
(()=>{
'use strict';
const S=StockData, clean=s=>String(s??'').replace(/\u00a0/g,' ').replace(/[ \t]+/g,' ').trim();
const keys={
 hero:'tướng|tên tướng|hero',skin:'skin|trang phục|tên trang phục|tên skin|skin của tướng|tướng và skin|tướng skin',
 base:'giá gốc|giá ban đầu|giá cơ bản|base',price:'giá|giá bán|giá bán ra|price|giá acc|giá vnd|giá đ',
 sourcePrice:'giá nguồn|giá nhập|vốn',supplier:'nguồn|người cung cấp|tên nguồn|nhà cung cấp',
 markup:'tăng|tăng thêm|giá tăng|giá tăng thêm|mức tăng|cộng thêm|phụ thu|lãi',
 user:'tk|tài khoản|tên đăng nhập|user|username',pass:'mk|mật khẩu|pass|password',login:'tk mk|tài khoản mật khẩu',
 note:'ghi chú|ghi chú thêm|chú thích|thông tin thêm|note|mô tả',pics:'hình|ảnh|ảnh acc|hình ảnh|album'
};
const labels=new Map();
for(const [k,aliases] of Object.entries(keys))for(const name of aliases.split('|'))labels.set(S.norm(name),k);
const label=v=>labels.get(S.norm(v).replace(/ (?:vnd|d)$/,''));
const number=/^\d+(?:[.,]\d+)*\s*(?:(?:triệu|trieu|tr|m|k|nghìn|ngàn|nghin|ngan)\d{0,3}|vnd|vnđ|đ|₫|d)?$/i;
function money(v){
  if(typeof v==='number')return Number.isSafeInteger(v)&&v>=0?v:NaN;
  v=clean(v).replace(/^\+\s*/,'').replace(/(\d)\s+(?=\d{3}\b)/g,'$1');
  if(!v)return null;
  if(/^0+(?:đ|d|₫|k|vnd)?$/i.test(v))return 0;
  return number.test(v)?S.amount(v)||NaN:NaN;
}
function classify(hero,skin){
  const h=S.norm(hero),s=S.norm(skin);
  if(!s)return null;
  const hit=S.resolve(hero,skin);
  if(hit)return hit;
  const filter=S.heroKeys.get(h)||h;
  const possible=S.match(s,Infinity,filter);
  // Allow the hero name after the skin and ignore punctuation, never pick the first of several matches.
  const exact=possible.filter(x=>x.terms.some(t=>[t,...[x.h,...(S.heroes.get(x.h)?.aliases||[])].flatMap(name=>[t+' '+name,name+' '+t])].some(v=>v===s||v.replaceAll(' ','')===s.replaceAll(' ',''))));
  return exact.length===1?exact[0]:null;
}
function splitLogin(v){
  const m=String(v).trim().match(/^(\S+?)\s*(?:\||\/|:|;|\t|\s+)\s*(.+)$/u);
  return m?{user:m[1],pass:m[2]}:{user:v,pass:''};
}
function parseText(lines,kind){
  const out={},rest=[];
  const put=(k,v)=>{
    if(!v||!k||k==='pics')return;
    if(k==='login'){Object.assign(out,splitLogin(v));return;}
    if(out[k]&&k!=='note'){rest.push(v);out.conflict=true;return;}
    out[k]=out[k]?out[k]+'\n'+v:v;
  };
  for(const raw of lines){
    const t=String(raw).trim().replace(/^(?:acc\s*)?\d+[.)]\s+(?=\D)/i,'').replace(/^[•●]\s*/,'');
    if(!t||/^(?:acc|tài khoản)\s*#?\d+\s*[:.]*$/iu.test(t))continue;
    const matches=[...t.matchAll(/(?:^|\s+|\s*[|;]\s*)((?:giá|gia)(?:\s+(?:gốc|goc|ban|bán|nguồn|nguon|nhập|nhap|tăng|tang)(?:\s+(?:thêm|them))?)?|ghi chú(?: thêm)?|ghi chu(?: them)?|nguồn|nguon|người cung cấp|nguoi cung cap|tăng thêm|tang them|mức tăng|muc tang|trang phục|trang phuc|tướng|tuong|skin(?: của tướng)?|tài khoản|tai khoan|tk\s*\/\s*mk|tk|mk|mật khẩu|mat khau|note|pass(?:word)?|user(?:name)?)\s*[:：=]\s*/giu)];
    if(matches.length&&matches[0].index===0){
      for(let i=0;i<matches.length;i++){
        const m=matches[i];put(label(m[1]),t.slice(m.index+m[0].length,matches[i+1]?.index??t.length).trim());
      }
      continue;
    }
    const pair=t.match(/^([^:：=]{1,28})[:：=]\s*(.*)$/u);
    if(pair&&label(pair[1])){put(label(pair[1]),pair[2]);continue;}
    const amountLine=t.match(/^(.+?)\s+(\+?\s*\d[\d.,]*\s*(?:triệu|trieu|tr|m|k|nghìn|ngàn|nghin|ngan|vnd|vnđ|đ|₫|d)?\d{0,3})$/i);
    if(amountLine&&['price','base','sourcePrice','markup'].includes(label(amountLine[1]))){
      put(label(amountLine[1]),amountLine[2]);continue;
    }
    const priced=t.match(/^(?:giá\s*|gia\s*)?(.+?)\s*(\+|→|->|=>)\s*(.+)$/i);
    if(priced&&number.test(priced[1])&&number.test(priced[3])){
      put('base',priced[1]);put(priced[2]==='+'?'markup':'price',priced[3]);continue;
    }
    const v=t.replace(/^(?:giá|gia)\s+(?=\d)/i,'');
    if(number.test(v)){put(!out.price&&!out.base?'price':!out.base?'base':'markup',v);continue;}
    if(/^\+/.test(t)&&Number.isFinite(money(t))){put('markup',t);continue;}
    if(kind==='reg'&&!out.skin&&!/[:@]/.test(t)){
      if(S.heroKeys.has(S.norm(t))&&!out.hero){out.hero=t;continue;}
      if(!out.hero&&/[|/]/.test(t)){
        const [h,...p]=t.split(/[|/]/);
        if(S.heroKeys.has(S.norm(h))){out.hero=h.trim();out.skin=p.join('/').trim();continue;}
      }
      if(!/[|/]/.test(t)){out.skin=t;continue;}
    }
    if(kind==='reg'&&!out.user&&!out.pass&&/^\S+?\s*[|/:;\t]\s*.+/.test(t)){put('login',t);continue;}
    rest.push(t);
  }
  if(rest.length)out.note=[out.note,...rest].filter(Boolean).join('\n');
  return out;
}
function finalize(data,kind){
  const r={...data,files:data.files||[],warnings:[...(data.warnings||[])]};
  if(r.login)Object.assign(r,splitLogin(r.login));
  const split=clean(r.price).match(/^(.+?)\s*(\+|→|->|=>)\s*(.+)$/);
  if(split&&number.test(split[1])&&number.test(split[3])){
    r.base=r.base||split[1];if(split[2]==='+'){r.markup=r.markup||split[3];r.price='';}else r.price=split[3];
  }
  const sale=money(r.price),base=money(r.base),inc=money(r.markup);
  if(r.base&&r.price&&base!==sale){
    if(sale>base&&inc==null)r.markup=S.money(sale-base);
    else if(!Number.isFinite(sale)||sale<base||sale!==base+inc)r.warnings.push('Kiểm tra giá đã ghi '+String(r.price).slice(0,32)+' và giá gốc.');
  }
  r.price=r.base||r.price||'';
  if(r.conflict)r.warnings.push('Nhiều giá trị cùng loại, kiểm tra lại.');
  if(kind==='reg'){
    const hit=classify(r.hero,r.skin);
    if(hit){r.hero=hit.hero;r.skin=hit.skin;r.recognized=true;}
  }else if(r.note||r.user||r.pass||r.skin||r.hero||r.supplier||r.sourcePrice){
    r.warnings.push('Có chữ ngoài giá. FF chỉ lưu ảnh và giá.');
  }
  return r;
}
async function read(file,kind,progress=()=>{}){
  if(!file||!file.name.toLowerCase().endsWith('.docx'))throw Error('Chọn tệp Word .docx. Nếu đang dùng .doc, hãy lưu thành .docx.');
  if(file.size>128*1024*1024)throw Error('Tệp trên 128 MB. Chia Word thành các phần nhỏ hơn.');
  const zip=await WordImport.openZip(await file.arrayBuffer());
  const xml=async(path,max)=>{
    const bytes=await zip.read(path,max);
    if(!bytes)return null;
    const text=new TextDecoder().decode(bytes);
    if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('Tệp Word có cấu trúc XML không được hỗ trợ.');
    const tree=new DOMParser().parseFromString(text,'application/xml');
    if(tree.querySelector('parsererror'))throw Error('Không đọc được nội dung Word.');
    return tree;
  };
  const doc=await xml('word/document.xml',16000000),links=await xml('word/_rels/document.xml.rels',4000000);
  const body=doc?.getElementsByTagNameNS('*','body')[0];
  if(!body)throw Error('Thiếu nội dung Word.');
  const targets=new Map(),loaded=new Map();
  for(const rel of links?.getElementsByTagNameNS('*','Relationship')||[]){
    if(rel.getAttribute('TargetMode')==='External')continue;
    const path=(rel.getAttribute('Target')||'').replace(/^\/?(?:word\/)?/,'word/');
    if(/^word\/media\/[^/\\]+$/i.test(path))targets.set(rel.getAttribute('Id'),path);
  }
  const refs=node=>{
    const events=[];let text='';
    const flush=()=>{if(text.trim())events.push({line:text.trim()});text='';};
    const walk=n=>{
      switch(n.localName){
        case 'Fallback':if(n.parentElement?.getElementsByTagNameNS('*','blip').length)return;break;
        case 'del':case 'instrText':return;
        case 't':text+=n.textContent;return;
        case 'tab':text+='\t';return;
        case 'br':case 'cr':flush();return;
        case 'blip':case 'imagedata':{
          const rel=[...n.attributes].find(a=>a.localName===(n.localName==='blip'?'embed':'id'));
          flush();events.push({img:targets.get(rel?.value)||''});return;
        }
      }
      for(const c of n.children)walk(c);
      if(n.localName==='p')flush();
    };
    walk(node);flush();return events;
  };
  const result=[],textOnly=[];let group=null;
  function finish(){
    if(group){result.push({...parseText(group.lines,kind),targets:group.targets});group=null;}
  }
  function plain(){
    if(!textOnly.length)return;
    if(kind==='reg')result.push(...S.parseRows(textOnly.splice(0)));
    else for(const line of textOnly.splice(0))result.push(parseText([line],kind));
  }
  function consume(events){
    for(const ev of events){
      if('img' in ev){
        if(group?.lines.length)finish();
        if(!group){group={lines:[],targets:[]};textOnly.length=0;}
        group.targets.push(ev.img);
      }else if(group)group.lines.push(ev.line);
      else textOnly.push(ev.line);
    }
  }
  for(const n of body.children){
    if(n.localName!=='tbl'){consume(refs(n));continue;}
    const rows=[...n.getElementsByTagNameNS('*','tr')].filter(tr=>tr.parentElement===n);
    let header=null;
    for(const tr of rows){
      const cells=[...tr.children].filter(x=>x.localName==='tc').map(refs);
      const strings=cells.map(events=>events.filter(e=>e.line).map(e=>e.line).join(' ').trim());
      const titles=strings.map(label);
      if(titles.filter(Boolean).length>=2&&titles.some(k=>['base','price','skin','pics'].includes(k))){
        finish();textOnly.length=0;header=titles;continue;
      }
      if(!header){consume(cells.flat());continue;}
      const row={targets:cells.flat().filter(e=>'img' in e).map(e=>e.img)};
      header.forEach((k,i)=>{if(k&&k!=='pics'&&strings[i])row[k]=strings[i];});
      if(row.targets.length||Object.keys(row).length>1)result.push(row);
    }
  }
  finish();plain();
  let total=0;
  for(const [i,r] of result.entries()){
    r.files=[];r.warnings=[];
    for(const name of r.targets||[]){
      const ext=name.split('.').pop().toLowerCase();
      const type=({jpg:'jpeg',jpeg:'jpeg',png:'png',webp:'webp',avif:'avif'})[ext];
      if(!name||!type){r.warnings.push('Ảnh liên kết hoặc không hỗ trợ. Chọn lại ảnh.');continue;}
      if(!loaded.has(name)){
        const bytes=await zip.read(name,32000000);
        if(!bytes){r.warnings.push('Không tìm thấy ảnh trong file.');continue;}
        total+=bytes.byteLength;
        if(total>220000000)throw Error('Ảnh giải nén vượt 220 MB. Hãy chia nhỏ Word.');
        loaded.set(name,new File([bytes],name.split('/').pop(),{type:'image/'+type}));
      }
      r.files.push(loaded.get(name));
    }
    if(r.targets?.length&&!r.files.length)r.imageMissing=true;
    if(r.issue)r.warnings.push(r.issue);
    result[i]=finalize(r,kind);
    if(i%8===0||i===result.length-1){progress(i+1,result.length);await new Promise(ok=>setTimeout(ok,0));}
  }
  if(!result.length)throw Error('Không thấy acc. Cần ảnh nhúng phía trên thông tin hoặc bảng có hàng tiêu đề.');
  return result;
}
window.EntryWord={read,money,classify,parseText,finalize};
})();
