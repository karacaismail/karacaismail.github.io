// Çevrimdışı çalışan service worker. pwa/sw-uret.mjs bu şablondan sw.js üretir. Elle düzenlemeyin.
// Önbellek sürümlüdür. Yeni sürüm yalnız bu oyunun eski önbelleklerini siler. Başka oyunlara dokunmaz.
const ONEK = 'oyun-monster-maze-3d-'
const SURUM = '0.0.0-d5cd055bd82f'
const DOSYALAR = [
  "./",
  "diller/ar.json",
  "diller/de.json",
  "diller/el.json",
  "diller/en.json",
  "diller/es.json",
  "diller/fr.json",
  "diller/hi.json",
  "diller/id.json",
  "diller/it.json",
  "diller/ja.json",
  "diller/ko.json",
  "diller/nl.json",
  "diller/pl.json",
  "diller/pt.json",
  "diller/ro.json",
  "diller/ru.json",
  "diller/sv.json",
  "diller/tr.json",
  "diller/uk.json",
  "diller/zh.json",
  "gizlilik.html",
  "index.html",
  "kabuk/dil-secici.css",
  "kabuk/dil-secici.mjs",
  "kabuk/dil.mjs",
  "kabuk/diller/ar.json",
  "kabuk/diller/de.json",
  "kabuk/diller/el.json",
  "kabuk/diller/en.json",
  "kabuk/diller/es.json",
  "kabuk/diller/fr.json",
  "kabuk/diller/hi.json",
  "kabuk/diller/id.json",
  "kabuk/diller/it.json",
  "kabuk/diller/ja.json",
  "kabuk/diller/ko.json",
  "kabuk/diller/nl.json",
  "kabuk/diller/pl.json",
  "kabuk/diller/pt.json",
  "kabuk/diller/ro.json",
  "kabuk/diller/ru.json",
  "kabuk/diller/sv.json",
  "kabuk/diller/tr.json",
  "kabuk/diller/uk.json",
  "kabuk/diller/zh.json",
  "kabuk/guvenli-alan.css",
  "kabuk/klavye.mjs",
  "kabuk/ozet.json",
  "kabuk/platform.mjs",
  "kabuk/pwa-kayit.mjs",
  "manifest.webmanifest",
  "simgeler/apple-touch-icon.png",
  "simgeler/favicon-32.png",
  "simgeler/favicon.ico",
  "simgeler/favicon.svg",
  "simgeler/maskeli-512.png",
  "simgeler/simge-192.png",
  "simgeler/simge-512.png",
  "src/ana.mjs",
  "src/arayuz/ekranlar.mjs",
  "src/arayuz/girdi.mjs",
  "src/arayuz/harita.mjs",
  "src/arayuz/hud.mjs",
  "src/arayuz/ipucu.mjs",
  "src/arayuz/klavye-modu.mjs",
  "src/arayuz/ses.mjs",
  "src/arayuz/titresim.mjs",
  "src/dil.mjs",
  "src/kurallar/cozucu.mjs",
  "src/kurallar/hedefler.mjs",
  "src/kurallar/icerik.mjs",
  "src/kurallar/kayit.mjs",
  "src/kurallar/motor.mjs",
  "src/metin/gelisim-tr.mjs",
  "src/metin/metin.mjs",
  "src/metin/tr.mjs",
  "src/portre/Alev.png",
  "src/portre/Bora.png",
  "src/portre/Kaya.png",
  "src/portre/Luna.png",
  "src/sahne/karakter.mjs",
  "src/sahne/sabitler.mjs",
  "src/sahne/sahne.mjs",
  "src/stil/arayuz.css",
  "src/stil/tokenlar.css",
  "vendor/outfit/LICENSE",
  "vendor/outfit/OFL.txt",
  "vendor/outfit/outfit-latin-ext-wght-normal.woff2",
  "vendor/outfit/outfit-latin-wght-normal.woff2",
  "vendor/three/LICENSE",
  "vendor/three/three.module.min.js",
  "../gelisim/core.js",
  "../gelisim/link.css"
]
const AD = ONEK + SURUM
const KAPSAM = new URL('./', self.location.href)

self.addEventListener('install', (olay) => {
  olay.waitUntil(
    caches.open(AD).then((kasa) => kasa.addAll(DOSYALAR.map((d) => new Request(new URL(d, KAPSAM), {cache: 'reload'}))))
  )
})

self.addEventListener('activate', (olay) => {
  olay.waitUntil(
    caches.keys()
      .then((adlar) => Promise.all(adlar.filter((a) => a.startsWith(ONEK) && a !== AD).map((a) => caches.delete(a))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('message', (olay) => {
  if (olay.data && olay.data.tur === 'GEC') self.skipWaiting()
})

self.addEventListener('fetch', (olay) => {
  const istek = olay.request
  if (istek.method !== 'GET') return
  const adres = new URL(istek.url)
  if (adres.origin !== KAPSAM.origin || (!adres.pathname.startsWith(KAPSAM.pathname) && !DOSYALAR.some(d=>new URL(d,KAPSAM).pathname===adres.pathname))) return
  olay.respondWith(
    caches.open(AD).then(async (kasa) => {
      const hazir = await kasa.match(istek, {ignoreSearch: true})
      if (hazir) return hazir
      if (istek.mode === 'navigate') {
        const dizin = adres.pathname.endsWith('/') ? await kasa.match(new URL('index.html', adres), {ignoreSearch: true}) : null
        if (dizin) return dizin
      }
      try {
        return await fetch(istek)
      } catch (hata) {
        if (istek.mode === 'navigate') {
          const ana = await kasa.match(KAPSAM)
          if (ana) return ana
        }
        throw hata
      }
    })
  )
})
