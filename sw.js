const CACHE='david-hybrid-b18-v71';
const APP=new URL(self.registration.scope);
const START=new URL('index.html',APP).href;
const ASSETS=new Set([START,...['manifest.webmanifest','icon-192.png','icon-512.png'].flatMap(x=>[x,x+'?v=5']).map(x=>new URL(x,APP).href)]);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll([...ASSETS]);
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const past=(await caches.keys()).filter(k=>k.startsWith('david-hybrid-b18-')&&k!==CACHE);
 await Promise.all(past.map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==APP.origin)return;
 if(request.mode==='navigate'&&(url.pathname===APP.pathname||url.pathname===new URL(START).pathname)){
  event.respondWith((async()=>{
   try{return await fetch(request);}
   catch{return await (await caches.open(CACHE)).match(START)||Response.error();}
  })());
 }else if(request.mode!=='navigate'&&ASSETS.has(url.href)){
  event.respondWith((async()=>await (await caches.open(CACHE)).match(url.href)||fetch(request))());
 }
});
