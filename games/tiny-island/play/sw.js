const version="4304ca5359191324f30af4912d71a63f5ec8ae412e2b345e36ff7d06458f8434",files=["OFL.txt","assets/gizlilik-02N1uMEE.js","assets/gizlilik-CzwZnHTb.css","assets/index-DV69-8Pl.js","assets/index-mNq54vIp.css","assets/keys-BCOotiyO.js","assets/keys-CPbORugJ.css","assets/outfit-extra-wght-normal-in7x18Xk.woff2","assets/outfit-latin-ext-wght-normal-SnuOLvxJ.woff2","assets/outfit-latin-wght-normal-DvKvCyLK.woff2","assets/share-CAmd-mgX.js","assets/web-70QUrQ25.js","assets/web-BcAjTdmx.js","assets/web-Bwex9GEA.js","assets/web-Dbm_dyC9.js","brand.svg","gizlilik.html","index.html","licenses.txt","manifest.webmanifest","simgeler/apple-touch-icon.png","simgeler/favicon-32.png","simgeler/favicon.ico","simgeler/favicon.svg","simgeler/maskeli-512.png","simgeler/simge-192.png","simgeler/simge-512.png","../../gelisim/core.js","../../gelisim/link.css"];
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
