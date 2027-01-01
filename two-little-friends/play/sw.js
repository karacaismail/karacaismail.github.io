const version="3eff42f5ccc038a6a383331075dc872631e9f3846780d7b119ff9d3a10b015fe",files=["assets/index-Bw-E6TZ4.css","assets/index-CSz2AB8l.js","assets/outfit-latin-ext-wght-normal-SnuOLvxJ.woff2","assets/outfit-latin-wght-normal-DvKvCyLK.woff2","assets/share-BE78vlu3.js","assets/web-BmDZDz9c.js","assets/web-C1veEZU-.js","assets/web-Ca69G4hs.js","assets/web-D27j63WV.js","brand.svg","index.html","licenses.txt"];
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
