// Klavye modu. Odak göstergesini yalnız Tab ve Shift+Tab açar. İşaretçi ve dokunma kapatır.
const kok = document.documentElement
addEventListener('keydown', (olay) => {
  if (olay.key === 'Tab') kok.dataset.klavye = ''
}, true)
for (const tur of ['pointerdown', 'touchstart']) {
  addEventListener(tur, () => {
    delete kok.dataset.klavye
  }, { capture: true, passive: true })
}

// Sayfalarım süzgeci. JavaScript yoksa kutu gizli kalır ve tüm liste görünür.
const kutu = document.querySelector('[data-suzgec]')
if (kutu) {
  // Büyük harf, Türkçe harf ve şapka farkı aramayı bozmaz: "ISTOC" yazan "İstoç" kaydını bulur.
  const yalin = (metin) => metin.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('ı', 'i')
  const alan = kutu.querySelector('#ara')
  const sonuc = kutu.querySelector('#sonuc')
  const temizle = kutu.querySelector('#temizle')
  const bos = document.querySelector('#bos')
  const dugmeler = [...kutu.querySelectorAll('[data-kume-sec]')]
  const gruplar = [...document.querySelectorAll('[data-kume-grubu]')].map((oge) => ({
    oge,
    satirlar: [...oge.querySelectorAll('li[data-kume]')].map((satir) => ({
      oge: satir,
      kume: satir.dataset.kume,
      metin: yalin(satir.textContent + ' ' + (satir.dataset.ek ?? ''))
    }))
  }))
  const toplam = gruplar.reduce((n, g) => n + g.satirlar.length, 0)
  const sonucAlani = kutu.querySelector('[data-ara-sonuc]')
  let kume = ''

  // Yazarken alan, sonuç sayısı ve boş sonuç iletisi aynı görünür alanda kalır.
  // Sayfa yalnız gerektiği kadar kayar. Alan ekranın üstünden çıkmaz.
  const sonucuGoster = () => {
    const gorunur = window.visualViewport
    const ust = gorunur ? gorunur.offsetTop : 0
    const alt = ust + (gorunur ? gorunur.height : innerHeight)
    const kutusu = sonucAlani.getBoundingClientRect()
    const pay = 8
    const kaydir = Math.min(kutusu.bottom + pay - alt, kutusu.top - pay - ust)
    if (kaydir > 0) scrollBy({ top: kaydir, behavior: 'instant' })
  }

  const uygula = () => {
    const terimler = yalin(alan.value).split(/\s+/).filter(Boolean)
    let gorunen = 0
    // Düğmedeki sayı, o küme seçilirse kaç sayfa çıkacağını gösterir.
    const sayilar = new Map([['', 0]])
    for (const grup of gruplar) {
      let grupta = 0
      for (const satir of grup.satirlar) {
        const aranan = terimler.every((t) => satir.metin.includes(t))
        const uyar = aranan && (!kume || satir.kume === kume)
        satir.oge.hidden = !uyar
        if (uyar) grupta++
        if (aranan) {
          sayilar.set(satir.kume, (sayilar.get(satir.kume) ?? 0) + 1)
          sayilar.set('', sayilar.get('') + 1)
        }
      }
      grup.oge.hidden = grupta === 0
      gorunen += grupta
    }
    for (const d of dugmeler) {
      d.setAttribute('aria-pressed', String(d.dataset.kumeSec === kume))
      d.querySelector('[data-sayi]').textContent = sayilar.get(d.dataset.kumeSec) ?? 0
    }
    // Metin değişmediyse canlı bölge boşuna okunmaz.
    const ileti = sonuc.dataset.kalip.replace('{n}', gorunen).replace('{toplam}', toplam)
    if (sonuc.textContent !== ileti) sonuc.textContent = ileti
    bos.hidden = gorunen > 0
    temizle.hidden = !kume && terimler.length === 0
  }

  alan.addEventListener('input', () => {
    uygula()
    sonucuGoster()
  })
  for (const d of dugmeler) {
    d.addEventListener('click', () => {
      kume = d.dataset.kumeSec
      uygula()
    })
  }
  temizle.addEventListener('click', () => {
    alan.value = ''
    kume = ''
    uygula()
    // Düğme gizlenir. Odak kaybolmasın diye arama alanına taşınır.
    alan.focus()
  })
  // Geri dönüşte tarayıcı alanı doldurursa liste de ona uyar.
  addEventListener('pageshow', uygula)
  kutu.hidden = false
  uygula()
}

// Bölümlere dönüş bağlantısı. JavaScript yoksa hep görünür.
// Bölüm gezinmesi ekrandayken ve arama alanı kullanılırken gizlenir.
const don = document.querySelector('[data-bolumlere]')
const gezinme = document.querySelector('#bolumler')
if (don && gezinme && 'IntersectionObserver' in window) {
  let gezinmeGorunur = true
  const guncelle = () => {
    don.hidden = gezinmeGorunur || Boolean(kutu?.contains(document.activeElement))
  }
  new IntersectionObserver((kayitlar) => {
    gezinmeGorunur = kayitlar.at(-1).isIntersecting
    guncelle()
  }).observe(gezinme)
  addEventListener('focusin', guncelle)
  don.addEventListener('click', () => {
    // Bağlantı gizlenince odak kaybolmasın diye ilk bölüm bağlantısına taşınır.
    gezinme.querySelector('a').focus({ preventScroll: true })
  })
  guncelle()
}
