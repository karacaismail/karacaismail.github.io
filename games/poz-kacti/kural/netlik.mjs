// Poz Kaçtı! netlik katmanı. Kural çekirdeğinin (kural.mjs) üstünde durur, onu değiştirmez.
// Netlik, geçerli bir üçlünün ne kadar "tepede" yakalandığını söyler. Puanı, albümü ve sahne verisini etkilemez.
// Bu dosya DOM, Canvas ve saat bilmez. Aynı girdi her zaman aynı çıktıyı verir.
//
// Tanım:
//   yükseklik  : kural.mjs içindeki jump(). Tepe anında 1, pencerenin kenarında 0.
//   en net     : sahnede parmak hareketiyle üretilebilen üçlüler içinde en küçük yüksekliği en büyük olan (1 ms çözünürlük).
//   netlik     : üçlünün en küçük yüksekliği / sahnenin en net üçlüsünün en küçük yüksekliği. 0 ile 1 arası.
//   yıldız     : 0 üçlü yok, 1 geçerli üçlü, 2 ve 3 aşağıdaki eşiklerle.
//   kademe     : tek çekimin aynı eşiklerle sınıfı. Yıldız, üç çekimin en düşük kademesidir.
//
// Eşikler ölçümle seçildi. Gerekçe ve tablolar OLCUM.md Bölüm 9 içindedir (node tarama.mjs --netlik).
import { SABITLER, jump, pencereler } from './kural.mjs'

export const YILDIZ_EN_COK = 3

// Netlik eşikleri. İçerik verisi değildir: sahne sayısı, sahne verisi ve puan aynı kalır.
//   iki : 2 yıldız. En zayıf poz, sahnenin en iyisinin en az yarısı kadar yüksekte.
//   uc  : 3 yıldızın varsayılanı. Martının kademesi ve listede olmayan sahne bunu kullanır.
//   sahneUc : 3 yıldız, sahne başına. Tek bir oran bütün sahnelere uymadı: sahnelerin bekleme sayısı ve
//             pencere genişliği farklıdır. Değerler, parmak hatası σ = 100 ms olan modelin yaklaşık yarısı
//             3 yıldız alacak biçimde seçildi (OLCUM.md Bölüm 9, tablo N3).
export const ESIK = Object.freeze({
  iki: 0.5,
  uc: 0.8,
  sahneUc: Object.freeze({
    'ilk-cekim': 0.97,
    'gec-kalan': 0.97,
    'ters-sira': 0.92,
    tekir: 0.97,
    'aksak-ritim': 0.8,
    'son-vapur': 0.74,
    'yanlis-sapka': 0.88,
    'kalabalik-iskele': 0.83,
  }),
})

/** Sahnenin eşikleri: { iki, uc }. */
export function esik(sahne) {
  return { iki: ESIK.iki, uc: (sahne && ESIK.sahneUc[sahne.kimlik]) ?? ESIK.uc }
}

const onbellek = new WeakMap()

/**
 * Sahnenin en net üçlüsü. { netlik: en küçük yükseklik, anlar: [a, b, c] } döner. Çözüm yoksa null.
 * Dinamik programlama: f[k][t] = k. çekim t anındayken o ana kadarki en küçük yüksekliğin en büyüğü.
 * Eşitlikte en erken anlar seçilir.
 */
export function enNet(sahne) {
  if (onbellek.has(sahne)) return onbellek.get(sahne)
  const { SURE, HEDEFLER, SUTUN_ARASI } = SABITLER
  const adet = HEDEFLER.length
  let onceki = null
  const izler = []
  for (let k = 0; k < adet; k++) {
    const f = new Float64Array(SURE + 1)
    const geri = new Int32Array(SURE + 1).fill(-1)
    let enIyi = 0
    let enIyiAn = -1
    for (let t = 0; t <= SURE; t++) {
      const u = t - SUTUN_ARASI
      if (k > 0 && u >= 0 && onceki[u] > enIyi) {
        enIyi = onceki[u]
        enIyiAn = u
      }
      const h = jump(sahne, k, t)
      if (!(h > 0)) continue
      if (k === 0) {
        if (t >= HEDEFLER[0]) f[t] = h
      } else if (enIyi > 0) {
        f[t] = Math.min(enIyi, h)
        geri[t] = enIyiAn
      }
    }
    izler.push(geri)
    onceki = f
  }
  let son = -1
  for (let t = 0; t <= SURE; t++) if (onceki[t] > 0 && (son < 0 || onceki[t] > onceki[son])) son = t
  let sonuc = null
  if (son >= 0) {
    const anlar = new Array(adet)
    anlar[adet - 1] = son
    for (let k = adet - 1; k > 0; k--) anlar[k - 1] = izler[k][anlar[k]]
    sonuc = Object.freeze({ netlik: onceki[son], anlar: Object.freeze(anlar) })
  }
  onbellek.set(sahne, sonuc)
  return sonuc
}

const anMi = (c) => c && typeof c.an === 'number' && Number.isFinite(c.an)

/**
 * Üçlünün netliği, 0 ile 1 arası. Üçlü yoksa ya da bir poz geçersizse 0.
 * Yükseklik çekim anından yeniden hesaplanır. Kayıttaki yükseklik değerine güvenilmez.
 */
export function netlik(sahne, cekimler) {
  const adet = SABITLER.HEDEFLER.length
  if (!sahne || !Array.isArray(cekimler) || cekimler.length < adet) return 0
  const en = enNet(sahne)
  if (!en) return 0
  let enKucuk = Infinity
  for (let i = 0; i < adet; i++) {
    if (!anMi(cekimler[i])) return 0
    const h = jump(sahne, i, cekimler[i].an)
    if (!(h > 0)) return 0
    enKucuk = Math.min(enKucuk, h)
  }
  return Math.min(1, enKucuk / en.netlik)
}

/** Netlik değerinden yıldız. 0: üçlü yok. sahne verilmezse varsayılan eşik kullanılır. */
export function yildizNetlikten(n, sahne = null) {
  if (!(n > 0)) return 0
  const e = esik(sahne)
  if (n >= e.uc) return YILDIZ_EN_COK
  return n >= e.iki ? 2 : 1
}

/** Üçlünün yıldızı: 0 ile 3 arası. */
export function yildiz(sahne, cekimler) {
  return yildizNetlikten(netlik(sahne, cekimler), sahne)
}

/**
 * Tek çekimin kademesi: 0 kaçtı, 1 kıl payı, 2 net, 3 çok net. i === 3 martıdır.
 * Ölçü sahnenin en net üçlüsüdür. Böylece üç çekimin en düşük kademesi yıldıza eşittir.
 */
export function kademe(sahne, i, an) {
  const h = jump(sahne, i, an)
  if (!(h > 0)) return 0
  if (i === SABITLER.HEDEFLER.length) return yildizNetlikten(h)
  const en = enNet(sahne)
  return yildizNetlikten(en ? Math.min(1, h / en.netlik) : h, sahne)
}

/**
 * Geçerli çekimin tepe anına uzaklığı. { ms, tepe } döner. ms eksi ise çekim erken, artı ise geçtir.
 * Çekim geçerli bir pencerenin içinde değilse null.
 */
export function tepeFarki(sahne, i, an) {
  const sinir = i === SABITLER.HEDEFLER.length ? SABITLER.MARTI_SURE : SABITLER.SURE
  for (const w of pencereler(sahne, i, -sinir, sinir * 2)) {
    if (an > w.bas && an < w.son) return { ms: an - w.tepe, tepe: w.tepe }
  }
  return null
}

/** Izgara üstündeki en net üçlü: { yukseklik, anlar }. Adım adım modunun ulaşabildiği en iyi. */
export function izgaraEnNet(sahne, adim = SABITLER.ADIM) {
  const { SURE, HEDEFLER, SUTUN_ARASI } = SABITLER
  let en = null
  for (let a = HEDEFLER[0]; a + 2 * SUTUN_ARASI <= SURE; a += adim) {
    const ha = jump(sahne, 0, a)
    if (!(ha > 0)) continue
    for (let b = a + SUTUN_ARASI; b + SUTUN_ARASI <= SURE; b += adim) {
      const hb = jump(sahne, 1, b)
      if (!(hb > 0)) continue
      for (let c = b + SUTUN_ARASI; c <= SURE; c += adim) {
        const hc = jump(sahne, 2, c)
        if (!(hc > 0)) continue
        const m = Math.min(ha, hb, hc)
        if (!en || m > en.yukseklik) en = { yukseklik: m, anlar: [a, b, c] }
      }
    }
  }
  return en
}

/** Çekim anlarını adım adım modunun harflerine çevirir: 'I' ilerlet, 'B' bekle. Anlar adımın katı olmalıdır. */
export function anlardanAdimlar(anlar, adim = SABITLER.ADIM) {
  let dizi = ''
  let onceki = 0
  let yol = SABITLER.HEDEFLER[0]
  for (const an of anlar) {
    const bekleme = an - onceki - yol
    if (bekleme < 0 || bekleme % adim || yol % adim) throw new Error('Bu anlar adım adım üretilemez.')
    dizi += 'B'.repeat(bekleme / adim) + 'I'.repeat(yol / adim)
    onceki = an
    yol = SABITLER.SUTUN_ARASI
  }
  return dizi
}
