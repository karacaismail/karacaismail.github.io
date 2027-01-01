const version="96075fd28593734ac0736641afa5d21d835f38aa02322e1ec456630dd5c27ef8",files=["assets/index-BtiNAi97.js","assets/index-PfQYyMcs.css","assets/outfit-latin-ext-wght-normal-SnuOLvxJ.woff2","assets/outfit-latin-wght-normal-DvKvCyLK.woff2","assets/share-JoV9xtcP.js","assets/web-B51FW0ZO.js","assets/web-C3mW995B.js","assets/web-DGG_Y2hn.js","assets/web-XRyJggXj.js","brand.svg","index.html","licenses.txt"];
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
