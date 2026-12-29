const prefix='framefun-'+self.registration.scope;
const revision='1.0-quick-204';
const version=prefix+'-'+revision;
const assets=['./index.html','./app.webmanifest','./icon192.png','./icon512.png'];
async function populate(cache){
 await cache.addAll(assets.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version);
 await populate(cache);
 await self.skipWaiting()
})()));
self.addEventListener('message',e=>{
 if(e.data!=='framefun:offline'||!e.ports[0])return;
 e.waitUntil((async()=>{
  try{
   const cache=await caches.open(version);
   const keys=new Set((await cache.keys()).map(r=>r.url));
   if(assets.some(f=>!keys.has(new URL(f,self.registration.scope).href)))await populate(cache);
   e.ports[0].postMessage(revision)
  }catch{e.ports[0].postMessage(false)}
 })())
});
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
