const CACHE='david-hybrid-b18-v90';
const APP=new URL(self.registration.scope);
const ASSETS=new Set(['index.html','manifest.webmanifest','icon-192.png','icon-512.png']);
const href=name=>new URL(name,APP).href;

self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 try{await cache.addAll([...ASSETS].map(name=>new Request(href(name),{cache:'reload'})));}
 catch(error){await caches.delete(CACHE);throw error;}
 await self.skipWaiting();
})()));

self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const previous=(await caches.keys()).filter(key=>key.startsWith('david-hybrid-b18-')&&key!==CACHE);
 await Promise.all(previous.map(key=>caches.delete(key)));
 await self.clients.claim();
})()));

function cached(name){return caches.open(CACHE).then(cache=>cache.match(href(name)));}
async function navigation(request){
 try{
  const response=await fetch(request);
  if(response.ok)return response;
  if(response.status===404||response.status>=500)return (await cached('index.html'))||response;
  return response;
 }catch{return (await cached('index.html'))||Response.error();}
}
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||request.cache==='no-store')return;
 const url=new URL(request.url);
 if(url.origin!==APP.origin||!url.pathname.startsWith(APP.pathname))return;
 const name=url.pathname.slice(APP.pathname.length);
 if(request.mode==='navigate'&&(name===''||name==='index.html')){
  event.respondWith(navigation(request));
 }else if(request.mode!=='navigate'&&ASSETS.has(name)){
  event.respondWith(cached(name).then(match=>match||fetch(request)));
 }
});
