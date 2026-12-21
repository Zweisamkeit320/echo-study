'use strict';
const bucket='echo-study.library.1',root=self.registration.scope;
const appFiles='apple.png 192.png 512.png icon.svg manifest.webmanifest'.split(' ').map(path=>new URL(path,root).href);
const library=new Set(appFiles.concat(["fig/gall01.jpg","fig/gall09.jpg","fig/kid05.jpg","fig/kid06.jpg","fig/kid13.jpg","fig/kid19.jpg","fig/kid18.jpg","fig/kid01.jpg","fig/liver01.jpg","fig/liver03.jpg","fig/liver05.jpg","fig/stvw19.jpg","fig/dvt04.jpg","fig/dvt05.jpg","fig/thy01.jpg","fig/thy02.jpg","fig/thy09.jpg","fig/thy14.jpg","fig/thy15.jpg","fig/pel04.jpg","fig/pel08.jpg","fig/pel12.jpg","fig/prc04.jpg","fig/prc08.jpg","fig/stvw14.jpg","fig/stvw15.jpg","fig/stvw04.jpg","fig/stvw05.jpg","fig/stvw18.jpg"].map(path=>new URL(path,root).href)));
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(bucket);
 await c.addAll(appFiles);await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||!req.url.startsWith(root))return;
 const isHome=req.mode==='navigate'&&(url.pathname===new URL(root).pathname||url.pathname===new URL('index.html',root).pathname);
 if(isHome){
  // Use the host's normal response when online, including any access notices.
  // On a network failure, the previously loaded app still works at the same URL.
  e.respondWith((async()=>{
   const cached=caches.open(bucket).then(c=>c.match(root)).catch(()=>null);
   if(navigator.onLine===false)return (await cached)||fetch(req);
   const remote=fetch(req).catch(()=>null);
   const first=await Promise.race([remote,new Promise(resolve=>setTimeout(()=>resolve(null),2500))]);
   if(first)return first;
   const copy=await cached;
   if(copy)return copy;
   const r=await remote;if(r)return r;
   return Response.error()
  })());return
 }
 if(!library.has(url.href))return;
 e.respondWith((async()=>{
  let c;try{c=await caches.open(bucket);const cached=await c.match(req);if(cached)return cached}catch(e){return fetch(req)}
  const r=await fetch(req);
  if(r.ok&&(/^(image\/|application\/(manifest\+)?json)/.test(r.headers.get('content-type')||''))){
   try{await c.put(req,r.clone())}catch(e){/* Storage unavailable. Still show the online copy. */}
  }
  return r
 })())
});