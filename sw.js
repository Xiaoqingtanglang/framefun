const prefix='framefun-'+self.registration.scope;
const version=prefix+'-1.0.1-notice1';
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version);
 await cache.addAll(['./index.html','./app.webmanifest','./icon192.png','./icon512.png']);
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(prefix+'-')&&name!==version)await caches.delete(name);
 await self.clients.claim()
})()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 e.respondWith((async()=>{
  const c=await caches.open(version);
  return await c.match(e.request.mode==='navigate'?'./index.html':e.request)||fetch(e.request)
 })())
})
