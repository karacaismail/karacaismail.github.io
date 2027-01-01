const version="b64ae680a2e5ab5bdeb1f5ae6e030cf696a2cfa8af7f9ae940786b4fc73886c9",files=["assets/index-D0owDL3B.css","assets/index-MgmtxUaY.js","assets/outfit-latin-ext-wght-normal-SnuOLvxJ.woff2","assets/outfit-latin-wght-normal-DvKvCyLK.woff2","assets/share-DAKY6Zoz.js","assets/web-Ba0PkPY3.js","assets/web-CXtXdgDP.js","assets/web-DKjcLeqV.js","assets/web-yyt4IUPc.js","brand.svg","index.html","licenses.txt"];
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
