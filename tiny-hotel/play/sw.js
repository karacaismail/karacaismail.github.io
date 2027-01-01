self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const prefix='karaca:'+self.registration.scope+':'
 for(const key of await caches.keys())if(key.startsWith(prefix))await caches.delete(key)
 const open=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(client=>client.url.startsWith(self.registration.scope))
 await self.clients.claim()
 await self.registration.unregister()
 for(const client of open)client.navigate(client.url).catch(()=>{})
})()))
