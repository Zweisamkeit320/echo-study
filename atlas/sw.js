'use strict';
const mixStore='echo-study.mix.4.0';
const prefix=self.registration.scope,store='echo-study.atlas.3.0';
const root=url=>new URL(url,prefix).href;
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function rangePart(response,spec){
 const full=await response.blob(),n=full.size;
 const q=/^bytes=(\d*)-(\d*)$/i.exec(spec.trim());
 if(!q||!n||!q[1]&&!q[2])return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});
 const a=q[1]?+q[1]:Math.max(0,n-Number(q[2]));
 const b=q[1]&&q[2]?Math.min(n-1,Number(q[2])):n-1;
 if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||a>b||a>=n)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});
 return new Response(full.slice(a,b+1,'video/mp4'),{status:206,statusText:'Partial Content',headers:{
  'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':String(b-a+1),'Content-Range':`bytes ${a}-${b}/${n}`
 }})
}
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);if(req.method!=='GET'||u.origin!==location.origin||u.search||req.cache==='reload'&&req.mode!=='navigate')return;
 const href=u.href.split('#')[0];
 const app=href===root('mix.html');
 if(req.mode==='navigate'&&(app||href===prefix||href===root('index.html'))){
  event.respondWith((async()=>{
   const saved=caches.match(root(app?'mix.html':'index.html'),{cacheName:app?mixStore:store}).catch(()=>null);
   if(self.navigator.onLine===false){const c=await saved;if(c)return c}
   try{return await fetch(req)}catch(_){return (await saved)||Response.error()}
  })());return
 }
 if(!(href.startsWith(prefix)&&/^(?:b\/[abghe]\d\d-\d[sf]?|m\/[hgec]\d\d-\d[sf]?|j\/j[1-4]-[1-3]f?)\.(mp4|jpg)$/.test(href.slice(prefix.length)))&&href!==root('../icon.svg')&&href!==root('../apple.png'))return;
 event.respondWith((async()=>{
  const priority=href.startsWith(root('b/'))?[mixStore]:[store,mixStore];
  let cached=null;
  for(const k of priority){cached=await caches.match(href,{cacheName:k}).catch(()=>null);if(cached)break}
  if(!cached)return fetch(req);
  const range=req.headers.get('Range');
  if(range&&href.endsWith('.mp4')&&!range.includes(','))return rangePart(cached,range);
  return cached
 })())
});
