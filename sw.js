const CACHE='david-hybrid-b18-v82';
const APP=new URL(self.registration.scope);
const START=new URL('index.html',APP).href;
const ASSETS=new Set([START,...['manifest.webmanifest','manifest.webmanifest?v=82','icon-192.png','icon-192.png?v=5','icon-512.png','icon-512.png?v=5'].map(x=>new URL(x,APP).href)]);

self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll([START,new URL('manifest.webmanifest',APP).href].map(url=>new Request(url,{cache:'reload'})));
 await Promise.all([...ASSETS].filter(url=>url!==START&&url!==new URL('manifest.webmanifest',APP).href).map(url=>cache.add(new Request(url,{cache:'reload'})).catch(()=>{}))); 
 await self.skipWaiting();
})()));

self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const previous=(await caches.keys()).filter(key=>key.startsWith('david-hybrid-b18-')&&key!==CACHE);
 await Promise.all(previous.map(key=>caches.delete(key)));
 await self.clients.claim();
})()));

self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||request.cache==='no-store')return;
 const url=new URL(request.url);
 if(url.origin!==APP.origin)return;
 if(request.mode==='navigate'&&(url.pathname===APP.pathname||url.pathname===new URL(START).pathname)){
  event.respondWith((async()=>{
   try{
    const response=await fetch(request);
    if(response.status<500)return response;
    return (await (await caches.open(CACHE)).match(START))||response;
   }catch{
    return (await (await caches.open(CACHE)).match(START))||Response.error();
   }
  })());
 }else if(request.mode!=='navigate'&&ASSETS.has(url.href)){
  event.respondWith((async()=>await (await caches.open(CACHE)).match(url.href)||fetch(request))());
 }
});
