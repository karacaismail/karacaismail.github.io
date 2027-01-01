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

// Yapışkan çubuğun gerçek yüksekliği. Çubuk yalnız metin büyüyünce uzar. Arama çubuğu uzatmaz.
// Kaydırma payı bu ölçüyü izler: gidilen bölümün başı ve odaklanan öğe çubuğun altında kalmaz.
const cubukOlcusu = document.querySelector('[data-cubuk]')
if (cubukOlcusu && 'ResizeObserver' in window) {
  // Bölüm bağlantıları tek satıra sığmazsa çubuk yapışmaz. Metin çok büyüyünce çubuk ekranı kaplamasın diye.
  const cubukBaglari = [...cubukOlcusu.querySelectorAll('#bolumler a')]
  new ResizeObserver(() => {
    const satir = new Set(cubukBaglari.map((a) => a.offsetTop)).size
    kok.toggleAttribute('data-cubuk-serbest', satir > 1)
    kok.style.setProperty('--cubuk-olculen', satir > 1 ? '0px' : Math.ceil(cubukOlcusu.getBoundingClientRect().height) + 'px')
  }).observe(cubukOlcusu)
}

// Bulunulan bölüm. Çubuktaki bağlantı aria-current ile işaretlenir.
let bolumuIsaretle = () => {}
const baglantilar = [...document.querySelectorAll('#bolumler [data-bolum]')]
const bolumler = baglantilar.map((a) => document.getElementById(a.dataset.bolum))
if (bolumler.length && bolumler.every(Boolean)) {
  let bekliyor = false
  const isaretle = () => {
    bekliyor = false
    // Ekranın üst üçte birine ulaşan son görünür bölüm bulunulan bölümdür.
    const esik = innerHeight / 3
    let secili = -1
    bolumler.forEach((b, i) => {
      if (!b.hidden && b.getBoundingClientRect().top <= esik) secili = i
    })
    baglantilar.forEach((a, i) => {
      if (i === secili) a.setAttribute('aria-current', 'location')
      else a.removeAttribute('aria-current')
    })
  }
  const iste = () => {
    if (bekliyor) return
    bekliyor = true
    requestAnimationFrame(isaretle)
  }
  addEventListener('scroll', iste, { passive: true })
  addEventListener('resize', iste)
  bolumuIsaretle = iste
  isaretle()
}

// Arama ve Sayfalarım listesi. JavaScript yoksa bu araçlar gizli kalır ve bütün kayıtlar görünür.
const cubuk = document.querySelector('[data-cubuk]')
const aramaKutusu = document.querySelector('[data-ara]')
const alan = document.querySelector('#ara')
if (cubuk && aramaKutusu && alan) {
  // Büyük harf, Türkçe harf ve şapka farkı aramayı bozmaz: "ISTOC" yazan "İstoç" kaydını bulur.
  const yalin = (metin) => metin.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('ı', 'i')
  const ac = document.querySelector('[data-ara-ac]')
  const durum = document.querySelector('[data-ara-durum]')
  const sonuc = document.querySelector('#sonuc')
  const temizle = document.querySelector('#temizle')
  const bos = document.querySelector('#bos')
  const bosSorgu = document.querySelector('[data-bos-sorgu]')
  const kapat = document.querySelector('[data-ara-kapat]')
  const sahne = document.querySelector('[data-sahne]')
  const sekmeListesi = document.querySelector('[data-sekmeler]')
  const sekmeler = [...sekmeListesi.querySelectorAll('[role="tab"]')]
  const panel = document.querySelector('[data-panel]')
  const sayfaSonuc = document.querySelector('#sayfa-sonuc')
  const tumu = document.querySelector('#tumu')
  const tumuYazi = tumu.querySelector('[data-yazi]')
  const kutular = [...document.querySelectorAll('main section.bolum')]
  const gruplar = [...document.querySelectorAll('[data-grup]')].map((oge) => {
    const sayi = oge.querySelector('[data-grup-sayi]')
    return { oge, sayi, toplam: sayi?.textContent }
  })
  const urunListesi = document.querySelector('[data-urun-liste]')
  const urunTumu = document.querySelector('#urun-tumu')
  const urunYazi = urunTumu.querySelector('[data-yazi]')
  const kayitlar = [...document.querySelectorAll('[data-kayit]')].map((oge) => ({
    oge,
    bolum: oge.closest('section').id,
    sayfa: oge.hasAttribute('data-kume'),
    // Açılıştaki ilk sayfalar arasına girmeyen sayfa. Listenin tümünde, kümesinde ve aramada görünür.
    geride: oge.hasAttribute('data-geride'),
    kume: oge.dataset.kume,
    metin: yalin(oge.textContent + ' ' + (oge.dataset.ara ?? ''))
  }))
  const toplam = kayitlar.length
  const sayfaToplami = kayitlar.filter((k) => k.sayfa).length
  const ilk = Number(sayfaSonuc.dataset.ilk)
  let kume = ''
  let hepsi = false
  let urunHepsi = false
  let aramaVardi = false

  const uygula = () => {
    const terimler = yalin(alan.value).split(/\s+/).filter(Boolean)
    const araniyor = terimler.length > 0
    if (araniyor) kok.dataset.araniyor = ''
    else delete kok.dataset.araniyor
    // Sekmedeki sayı, o küme seçilirse kaç sayfa çıkacağını gösterir.
    const kumeSayilari = new Map([['', 0]])
    const bolumSayilari = new Map()
    for (const k of kayitlar) {
      k.aranan = terimler.every((t) => k.metin.includes(t))
      if (k.sayfa && k.aranan) {
        kumeSayilari.set(k.kume, (kumeSayilari.get(k.kume) ?? 0) + 1)
        kumeSayilari.set('', kumeSayilari.get('') + 1)
      }
    }
    // Arama bütün bölümlerde arar. Seçili kümede sonuç yoksa küme süzgeci kalkar, başka kümedeki sonuç gizli kalmaz.
    if (araniyor && kume && !kumeSayilari.get(kume)) kume = ''
    const etkinKume = kume
    let gorunen = 0
    let sayfaSirasi = 0
    for (const k of kayitlar) {
      let goster = k.aranan
      if (k.sayfa) {
        const uyar = k.aranan && (!etkinKume || k.kume === etkinKume)
        const suzuluyor = araniyor || Boolean(etkinKume) || hepsi
        if (uyar && !k.geride) sayfaSirasi++
        // Süzme yokken yalnız ilk sayfalar görünür. Arama ya da küme seçimi varken uyan her sayfa görünür.
        goster = uyar && (suzuluyor || (!k.geride && sayfaSirasi <= ilk))
      }
      k.oge.hidden = !goster
      if (goster) {
        gorunen++
        bolumSayilari.set(k.bolum, (bolumSayilari.get(k.bolum) ?? 0) + 1)
      }
    }
    // Çubuktaki ve bölüm başındaki sayaçlar aramaya uyan kayıt sayısını gösterir.
    for (const kutu of kutular) {
      const uyan = bolumSayilari.get(kutu.id) ?? 0
      const yazilan = !araniyor && kutu.id === 'sayfalarim' ? sayfaToplami : uyan
      for (const s of document.querySelectorAll(`[data-sayac="${kutu.id}"]`)) s.textContent = yazilan
      kutu.hidden = araniyor && uyan === 0
      // Sonucu olmayan bölümün bağlantısı işaretlenir. Bağlantıya basmak aramayı temizler.
      baglantilar.find((a) => a.dataset.bolum === kutu.id)?.toggleAttribute('data-bos', araniyor && uyan === 0)
    }
    // Grup başlığındaki sayı da aynı kuralla yazar: aramada uyan kayıt, arama yokken toplam.
    for (const g of gruplar) {
      const uyan = g.oge.querySelectorAll('[data-kayit]:not([hidden])').length
      g.oge.hidden = uyan === 0
      if (g.sayi) g.sayi.textContent = araniyor ? uyan : g.toplam
    }
    // Ürün listesi dar ekranda kısa başlar. Arama sırasında uyan her ürün görünür.
    urunListesi.toggleAttribute('data-urun-kisa', !araniyor && !urunHepsi)
    urunTumu.hidden = araniyor
    urunTumu.setAttribute('aria-expanded', String(urunHepsi))
    urunYazi.textContent = urunHepsi ? urunTumu.dataset.kapat : urunTumu.dataset.ac
    for (const s of sekmeler) {
      const secili = s.dataset.kumeSec === kume
      s.setAttribute('aria-selected', String(secili))
      s.tabIndex = secili ? 0 : -1
      const sayi = kumeSayilari.get(s.dataset.kumeSec) ?? 0
      s.querySelector('[data-sayi]').textContent = sayi
      // Arama sırasında sonucu olmayan küme gizlenir. Seçili küme ve Tümü yerinde kalır.
      s.hidden = araniyor && sayi === 0 && !secili && s.dataset.kumeSec !== ''
      if (secili) panel.setAttribute('aria-labelledby', s.id)
    }
    sahne.hidden = araniyor
    durum.hidden = !araniyor
    // Sonuç yokken satır ekranda yinelenmez, boş durum bloğu konuşur. Canlı bölge yine okunur.
    durum.toggleAttribute('data-bos', araniyor && gorunen === 0)
    bos.hidden = !araniyor || gorunen > 0
    // Aranan kelime boş durum başlığında yazar. Çok uzun kelime kısaltılır.
    const yazilan = alan.value.trim()
    bosSorgu.textContent = yazilan.length > 32 ? yazilan.slice(0, 32) + '…' : yazilan
    // Temizleme düğmesi alanın içindedir ve alanda yazı varken görünür.
    temizle.hidden = !alan.value
    // Metin değişmediyse canlı bölge boşuna okunmaz.
    // Küme süzgeci açıksa ileti bunu söyler. Süzgeç sessiz kalmaz.
    const kumeAdi = kume ? sekmeler.find((s) => s.dataset.kumeSec === kume).querySelector('.sekme-ad').textContent : ''
    const ileti = araniyor ? `${toplam} kayıttan ${gorunen} tanesi aramanıza uyuyor.${kume ? ` Sayfalarım yalnız ${kumeAdi} kümesini gösteriyor.` : ''}` : ''
    if (sonuc.textContent !== ileti) sonuc.textContent = ileti
    const sayfaGorunen = bolumSayilari.get('sayfalarim') ?? 0
    const sayfaIletisi = araniyor ? ''
      : kume ? `${kumeAdi} kümesinde ${sayfaGorunen} sayfa var.`
        : hepsi ? `${sayfaToplami} sayfanın tümü görünüyor.` : `İlk ${sayfaGorunen} sayfa görünüyor. Toplam ${sayfaToplami} sayfa var.`
    if (sayfaSonuc.textContent !== sayfaIletisi) sayfaSonuc.textContent = sayfaIletisi
    sayfaSonuc.hidden = araniyor
    tumu.hidden = araniyor || Boolean(kume) || sayfaToplami <= ilk
    tumu.setAttribute('aria-expanded', String(hepsi))
    tumuYazi.textContent = hepsi ? tumu.dataset.kapat : tumu.dataset.ac
    // Yazı varken dar ekranda arama alanı açık kalır. Süzme görünmeden kalmaz.
    if (araniyor) aramayiAc()
    aramaVardi = araniyor
    // Bölümler gizlenince bulunulan bölüm işareti de yenilenir.
    bolumuIsaretle()
  }

  const aramayiAc = () => {
    cubuk.dataset.araAcik = ''
    ac.setAttribute('aria-expanded', 'true')
  }
  const aramayiKapat = () => {
    delete cubuk.dataset.araAcik
    ac.setAttribute('aria-expanded', 'false')
  }
  ac.addEventListener('click', () => {
    if ('araAcik' in cubuk.dataset && !alan.value) {
      aramayiKapat()
      return
    }
    aramayiAc()
    alan.focus()
  })

  alan.addEventListener('input', () => {
    // Yeni bir arama başlarken küme süzgeci kalkar. Arama bütün kümelerde başlar.
    if (alan.value.trim() && !aramaVardi) kume = ''
    uygula()
    // Sonuçlar çubuğun hemen altında başlar. Yazan kişi ilk sonucu kaydırmadan görür.
    scrollTo({ top: 0, behavior: 'instant' })
  })
  alan.addEventListener('keydown', (olay) => {
    if (olay.key === 'Escape') {
      if (alan.value) {
        alan.value = ''
        uygula()
      } else if (ac.offsetParent) {
        // Boş alanda Escape dar ekrandaki alanı kapatır. Odak düğmeye döner.
        aramayiKapat()
        ac.focus()
      }
    } else if (olay.key === 'Enter') {
      // Enter ilk sonuca gider.
      const ilkSonuc = alan.value.trim() && kayitlar.find((k) => !k.oge.hidden)
      if (ilkSonuc) {
        olay.preventDefault()
        // Klavye modunu yalnız Tab açar. Mod açıksa taşınan odak göstergesini korur.
        ilkSonuc.oge.querySelector('a').focus()
      }
    }
  })
  const aramayiTemizle = () => {
    alan.value = ''
    kume = ''
    uygula()
    // Düğme gizlenir. Odak kaybolmasın diye arama alanına taşınır.
    aramayiAc()
    alan.focus()
  }
  temizle.addEventListener('click', aramayiTemizle)
  document.querySelector('[data-temizle]').addEventListener('click', aramayiTemizle)
  // Dar ekranda arama alanı bölüm bağlantılarının yerini alır. Bu düğme aramayı temizler ve bağlantıları geri getirir.
  kapat.addEventListener('click', () => {
    alan.value = ''
    kume = ''
    uygula()
    aramayiKapat()
    ac.focus()
  })

  // Küme sekmeleri: tek sekme durağı. Ok tuşları, Home ve End sekme değiştirir, seçim odağı izler.
  const sec = (sekme, odakla) => {
    kume = sekme.dataset.kumeSec
    if (kume) hepsi = false
    uygula()
    if (odakla) sekme.focus()
  }
  sekmeler.forEach((s, i) => {
    s.addEventListener('click', () => sec(s, false))
    s.addEventListener('keydown', (olay) => {
      // Gizli sekme atlanır.
      const acik = sekmeler.filter((x) => !x.hidden)
      const yer = acik.indexOf(s)
      const son = acik.length - 1
      const hedef = { ArrowRight: yer === son ? 0 : yer + 1, ArrowLeft: yer === 0 ? son : yer - 1, Home: 0, End: son }[olay.key]
      if (hedef === undefined) return
      olay.preventDefault()
      sec(acik[hedef], true)
    })
  })
  tumu.addEventListener('click', () => {
    const gizliydi = kayitlar.filter((k) => k.sayfa && k.oge.hidden)
    hepsi = !hepsi
    uygula()
    if (hepsi) {
      // Odak yeni açılan ilk sayfaya geçer. Ekran yerinden oynamaz.
      gizliydi[0]?.oge.querySelector('a').focus({ preventScroll: true })
    } else {
      // Liste kısalır. Düğme ve odak ekranda kalsın diye düğme görünür alana alınır.
      tumu.scrollIntoView({ block: 'center', behavior: 'instant' })
    }
  })
  urunTumu.addEventListener('click', () => {
    urunHepsi = !urunHepsi
    uygula()
    if (urunHepsi) {
      // Odak yeni açılan ilk ürüne geçer. Ekran yerinden oynamaz.
      urunListesi.querySelector('[data-fazla] a')?.focus({ preventScroll: true })
    } else {
      urunTumu.scrollIntoView({ block: 'center', behavior: 'instant' })
    }
  })
  // Aramada sonucu olmayan bölümün bağlantısı aramayı temizler. Bölüm görünür olur ve bağlantı oraya gider.
  // Boş durumdaki bölüm kısayolu da aynı işi yapar.
  for (const a of [...baglantilar, ...document.querySelectorAll('[data-bos-git]')]) {
    a.addEventListener('click', () => {
      if (!a.hasAttribute('data-bos') && !a.hasAttribute('data-bos-git')) return
      alan.value = ''
      kume = ''
      uygula()
      aramayiKapat()
    })
  }
  // Geri dönüşte tarayıcı alanı doldurursa liste de ona uyar.
  addEventListener('pageshow', uygula)
  panel.setAttribute('role', 'tabpanel')
  for (const arac of [ac, aramaKutusu, sekmeListesi, urunTumu, document.querySelector('[data-ara-ipucu]')]) arac.hidden = false
  uygula()
}
