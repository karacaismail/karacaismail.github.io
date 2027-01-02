const version="00b45461b0afd1100e5af32398e5141ba145fee9d0f28b8d3831f2e6fa4761e4",files=["OFL.txt","assets/gizlilik-CzwZnHTb.css","assets/gizlilik-DpQUELvr.js","assets/index-Cl72aUXh.css","assets/index-DHC1LafC.js","assets/keys-BCOotiyO.js","assets/keys-CPbORugJ.css","assets/outfit-extra-wght-normal-in7x18Xk.woff2","assets/outfit-latin-ext-wght-normal-SnuOLvxJ.woff2","assets/outfit-latin-wght-normal-DvKvCyLK.woff2","assets/share-CAmd-mgX.js","assets/web-BcAjTdmx.js","assets/web-Bwex9GEA.js","assets/web-CjYV2mkR.js","assets/web-Dbm_dyC9.js","brand.svg","gizlilik.html","index.html","licenses.txt","manifest.webmanifest","simgeler/apple-touch-icon.png","simgeler/favicon-32.png","simgeler/favicon.ico","simgeler/favicon.svg","simgeler/maskeli-512.png","simgeler/simge-192.png","simgeler/simge-512.png","../../gelisim/core.js","../../gelisim/link.css"];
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
