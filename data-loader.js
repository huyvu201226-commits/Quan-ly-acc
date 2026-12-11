// ===== Dữ liệu acc =====
let oldLoaded = false, oldStarted = false, oldCount = 0;
async function loadData(){
  try{
    const cached = JSON.parse(localStorage.getItem('acc_cache_accounts')||'[]');
    mergeMany(cached); renderHome();
  }catch(e){}
  // Firestore IndexedDB cache is queried independently of the network.
  for(const [src,d] of [[1,db],[2,db2]].filter(x=>x[1])){
    d.collection(COL.accounts).orderBy('addedAt','desc').limit(12).get({source:'cache'}).then(snap=>{
      mergeMany(snap.docs.filter(x=>!isSettingsDoc(x.id) && !loaderSeen.has(x.id+'|'+src) && !oldLoaded).map(x=>({id:x.id,...x.data(),_src:src}))); scheduleRender(0);
    }).catch(()=>{});
  }
  if(isStaff()) setTimeout(loadHistoryOnce, 5000);
  if(!oldStarted){ oldStarted=true; setTimeout(loadOlderAccounts, 0); }
}


// Newest first, cursor-based, no repeated full collection scan.
let historyLoading=false;
function loadHistoryOnce(){
 if(historyLoading || !isStaff()) return; historyLoading=true;
 db.collection(COL.logins).get().then(snap=>{logins=snap.docs.map(d=>({id:d.id,...d.data()})); renderHistory();}).catch(e=>{historyLoading=false; console.error(e);});
}
const loaderStates = new Map();
const loaderSeen = new Set();
let loaderRunning = false;
const loaderSleep = ms => new Promise(r=>setTimeout(r,ms));
function loaderDay(ms){return Math.floor((ms+7*3600000)/86400000);}
async function loaderRead(q){
  for(let i=0;i<3;i++){
    try { return await q.get({source:'server'}); }
    catch(e){ if(i===2) throw e; await loaderSleep(500*(i+1)); }
  }
}
async function loadOlderAccounts(){
  if(loaderRunning || oldLoaded) return;
  loaderRunning=true;
  const sources=[[1,db],[2,db2]].filter(x=>x[1]);
  const key=(id,src)=>id+'|'+src;
  setBgLoad('Đang tải acc mới nhất…','run');
  async function run(src,database){
    let st=loaderStates.get(src);
    if(!st){st={cursor:null,done:false,first:true,day:null};loaderStates.set(src,st);}
    while(!st.done){
      const size=st.first?6:24;
      let q=database.collection(COL.accounts).orderBy('addedAt','desc').limit(size);
      if(st.cursor) q=q.startAfter(st.cursor);
      const snap=await loaderRead(q);
      const rows=snap.docs.filter(d=>!isSettingsDoc(d.id)).map(d=>({id:d.id,...d.data(),_src:src}));
      for(const row of rows){loaderSeen.add(key(row.id,src));}
      mergeMany(rows);
      if(snap.size) st.cursor=snap.docs[snap.size-1];
      st.done=snap.size<size;
      const day=rows.length?loaderDay(Number(rows[rows.length-1].addedAt)):st.day;
      const changed=day!==st.day; st.day=day;
      setBgLoad('Đang tải theo ngày · '+loaderSeen.size+' acc','run');
      scheduleRender(st.first?0:2500);
      st.first=false;
      if(!st.done) await loaderSleep(changed?150:40);
    }
  }
  try{
    const result=await Promise.allSettled(sources.map(([src,d])=>run(src,d)));
    if(result.every(x=>x.status==='fulfilled')){
      // Timestamp-less legacy documents are not included in this indexed query.
      // Retain cached legacy rows; do not delete any remote records.
      accounts=accounts.filter(a=>a._pending || !a.addedAt || (a.updatedAt||0)>=pageStartAt || loaderSeen.has(key(a.id,a._src||1)));
      oldLoaded=true; startAccountsListener(); scheduleRender(0);
      setBgLoad('Đã tải xong dữ liệu theo ngày · '+loaderSeen.size+' acc','done');
    }else{
      result.filter(x=>x.status==='rejected').forEach(x=>console.error(x.reason));
      setBgLoad('Tải gián đoạn — bấm để tiếp tục','err',loadOlderAccounts);
    }
  }finally{loaderRunning=false;}
}
