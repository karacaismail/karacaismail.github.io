const version="92a4a1b09e085b04741b8147dca29e051a4e81208b0351e7787315e2dc5ac7dd",files=["assets/index-B6GRV_p5.js","assets/index-PfQYyMcs.css","assets/outfit-latin-ext-wght-normal-SnuOLvxJ.woff2","assets/outfit-latin-wght-normal-DvKvCyLK.woff2","assets/share-IgNjL8el.js","assets/web-3Y37a87E.js","assets/web-BEx4cG40.js","assets/web-C99lQNO6.js","assets/web-Dqle4nSH.js","brand.svg","index.html","licenses.txt"];
const prefix='karaca:'+self.registration.scope+':'
const cacheName=prefix+version
const entry=new URL('index.html',self.registration.scope).href
const urls=files.map(file=>new URL(file,self.registration.scope).href)
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return
 const url=new URL(event.request.url)
 url.search=''
 const key=url.href===self.registration.scope?entry:url.href
 if(!urls.includes(key))return
 event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(key))||fetch(event.request)))
})
