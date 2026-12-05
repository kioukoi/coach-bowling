/* Coach Bowling : service worker.
   Réseau d'abord pour avoir la dernière version, mais sans attendre plus de 2 s :
   au bowling, avec un réseau faible, l'appli s'ouvre tout de suite avec sa copie locale
   et la nouvelle version est rangée en arrière-plan pour la prochaine ouverture. */
const C='coach-bowling-v2';
const CORE=['./','index.html','manifest.webmanifest','icon.svg','icon-180.png','icon-192.png'];
self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(c=>Promise.all(CORE.map(u=>c.add(u).catch(()=>{})))));
});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const ks=await caches.keys();
  await Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;
  let saved=null;
  const net=fetch(r).then(res=>{
    if(res&&res.ok){const cp=res.clone();saved=caches.open(C).then(c=>c.put(r,cp)).catch(()=>{});}
    return res;
  });
  e.waitUntil(net.then(()=>saved).catch(()=>{}));
  e.respondWith((async()=>{
    const cached=await caches.match(r,{ignoreSearch:true});
    if(!cached){
      try{return await net;}
      catch(x){return(await caches.match('index.html'))||(await caches.match('./'))||Response.error();}
    }
    const late=new Promise(res=>setTimeout(()=>res(null),2000));
    const res=await Promise.race([net.catch(()=>null),late]);
    return(res&&res.ok)?res:cached;
  })());
});
