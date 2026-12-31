const APP=new URL(self.registration.scope);
const PREFIX='david-hybrid-b18:scope:'+encodeURIComponent(APP.pathname)+':';
const VERSION=116;
const CACHE=PREFIX+'v'+VERSION;
const EXPECTED={"index.html":"b1992d2c45b5df0c422051478a551e3202d9e871f68cfc5417a4520c98252c3d","manifest.webmanifest":"fdcf9ca6ba38f457954bb5483ff149247b4ea3914523a3f0a7184f145c8c90a7","icon-192.png":"c479bdd75437f4702907ea928410bb180e4631c17ee6d7f79811f0520daac6c2","icon-512.png":"c5b25f86c8d9f8aeafd0c27a1396cea1357cedd49f9f4f9febd0723d0ee94e9f"};
const ASSETS=new Set(Object.keys(EXPECTED));
const href=name=>new URL(name,APP).href;
async function valid(response,name){
 if(!response||!response.ok)return false;
 const bytes=await response.clone().arrayBuffer();
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')===EXPECTED[name];
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 // Never overwrite a working cache while a deployment is incomplete. Stage and verify all assets first.
 const entries=await Promise.all([...ASSETS].map(async name=>{
  const response=await fetch(href(name),{cache:'reload'});
  if(!await valid(response,name))throw new Error('Incomplete release: '+name);
  return [name,response];
 }));
 const cache=await caches.open(CACHE);
 try{await Promise.all(entries.map(([name,response])=>cache.put(href(name),response)));}
 catch(error){await caches.delete(CACHE);throw error;}
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 // Retain the previous successful release as a recovery copy.
 const retain=keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).sort((a,b)=>Number(b.split(':v').pop())-Number(a.split(':v').pop())).slice(0,1);
 await Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE&&!retain.includes(k)).map(k=>caches.delete(k)));
 for(const key of keys.filter(k=>/^david-hybrid-b18-v\d+$/.test(k))){
  const old=await caches.open(key);
  for(const entry of await old.keys())if(new URL('.',entry.url).href===APP.href)await old.delete(entry);
  if(!(await old.keys()).length)await caches.delete(key);
 }
 await self.clients.claim();
})()));
async function cached(name){
 const cache=await caches.open(CACHE);
 const response=await cache.match(href(name));
 if(response)return response;
 // Recover the exact known asset from network if cache storage is lost.
 try{const response=await fetch(href(name),{cache:'reload'});if(await valid(response,name)){await cache.put(href(name),response.clone());return response;}}catch{}
 return Response.error();
}
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==APP.origin||!url.pathname.startsWith(APP.pathname))return;
 const name=url.pathname.slice(APP.pathname.length);
 // A deliberate version probe must reach the server rather than this release cache.
 if(name==='manifest.webmanifest'&&url.searchParams.has('verificar')&&request.cache==='no-store')return;
 // One coherent release, even during a partial GitHub Pages deployment.
 if(request.mode==='navigate'&&(name===''||name==='index.html'))event.respondWith(cached('index.html'));
 else if(request.mode!=='navigate'&&ASSETS.has(name))event.respondWith(cached(name));
});
