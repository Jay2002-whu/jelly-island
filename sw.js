const prefix='jelly-island-cache-';
const cacheName=prefix+'2.0.1';
const local=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll(local.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const target=new URL(e.request.url);
 target.search='';
 if(e.request.method!=='GET'||!local.some(p=>new URL(p,self.registration.scope).href===target.href))return;
 e.respondWith((async()=>{
   const cache=await caches.open(cacheName);
   try{
     const response=await fetch(e.request);
     if(response.ok)await cache.put(target.href,response.clone());
     return response;
   }catch{return (await cache.match(target.href))||Response.error()}
 })());
});
