// J-HUSH 3.1.7. All Firebase clients share the two original configurations.
// Fail closed if the wrong project is copied into firebase-config.js.
window.jhWarehouseProject=(cfg,slot)=>{
  const id=slot===1?'trang-bio-cua-toi':slot===2?'he-thong-quan-li-tk':'';
  const app=slot===1?'1:477154277734:web:eae9b301bc03ce6f7db0a7':'1:752124033736:web:6c423b0433edaca56d43fd';
  return !!id && cfg?.projectId===id && cfg.authDomain===id+'.firebaseapp.com' && cfg.appId===app;
};
// Public owner IDs are only hints. Firestore Rules authorize every write.
window.JH_OWNER_HINTS=Object.freeze({"reg": "CKyKMaTaiPcU8YsdyjXoJihBDUI3", "ff": "TfsILEXzejguaVpcCp6CazJsIwG2", "legacy": "CKyKMaTaiPcU8YsdyjXoJihBDUI3"});
