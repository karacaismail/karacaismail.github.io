// Kalıcı durum. Yalnız bu cihazın localStorage alanı kullanılır. Sunucu ve hesap yoktur.
import { SABITLER } from '../kural/kural.mjs'
import { T } from './tokenlar.js'

const ANAHTAR = 'poz-kacti:v1'
// Geçerli puanlar ve poz sayıları kural modülünden gelir. Albüm boyu js/tokenlar.js içindedir.
const PUANLAR = [SABITLER.PUAN_EKSIK, SABITLER.PUAN_MARTI_KACTI, SABITLER.PUAN_UCLU, SABITLER.PUAN_MARTI]
const POZ = SABITLER.HEDEFLER.length
const ALBUM = T.album.boy

export function varsayilan() {
  return {
    surum: 1,
    ayar: { ses: true, titresim: true, adim: false },
    sahne: null, // son açık sahnenin kimliği
    album: { puanlar: [], sahneler: [], kapandi: false },
    sonAlbum: null, // { toplam, yeniRekor }
    rekor: 0,
    sonuc: null, // son biten çekim: { sahne, ana, marti, puan, bonus }
    sonFoto: null, // son üçlü fotoğraf: { sahne, cekimler, puan }
    cozulen: {},
    cekimSayisi: 0,
  }
}

const sayi = (x) => typeof x === 'number' && Number.isFinite(x)
const cekimMi = (c) => c && sayi(c.an) && sayi(c.yukseklik)
const cekimler = (d, kac) => Array.isArray(d) && d.length <= kac && d.every(cekimMi)

// Bozuk ya da eski kayıt oyunu durdurmaz. Geçersiz alan varsayılana döner.
function onar(ham) {
  const v = varsayilan()
  if (!ham || typeof ham !== 'object' || ham.surum !== 1) return v
  for (const k of ['ses', 'titresim', 'adim']) if (typeof ham.ayar?.[k] === 'boolean') v.ayar[k] = ham.ayar[k]
  if (typeof ham.sahne === 'string') v.sahne = ham.sahne
  const p = ham.album?.puanlar
  if (Array.isArray(p) && p.length <= ALBUM && p.every((x) => PUANLAR.includes(x))) {
    v.album.puanlar = p.slice()
    v.album.sahneler = Array.isArray(ham.album.sahneler) ? ham.album.sahneler.slice(0, p.length).map(String) : []
    v.album.kapandi = Boolean(ham.album.kapandi) && p.length === ALBUM
  }
  if (ham.sonAlbum && sayi(ham.sonAlbum.toplam)) v.sonAlbum = { toplam: ham.sonAlbum.toplam, yeniRekor: Boolean(ham.sonAlbum.yeniRekor) }
  if (sayi(ham.rekor) && ham.rekor >= 0 && ham.rekor <= ALBUM * SABITLER.PUAN_MARTI) v.rekor = ham.rekor
  const s = ham.sonuc
  if (s && typeof s.sahne === 'string' && cekimler(s.ana, POZ) && PUANLAR.includes(s.puan)) {
    v.sonuc = { sahne: s.sahne, ana: s.ana, marti: cekimMi(s.marti) ? s.marti : null, puan: s.puan, bonus: Boolean(s.bonus), karar: Boolean(s.karar) && s.puan === SABITLER.PUAN_UCLU }
  }
  const f = ham.sonFoto
  if (f && typeof f.sahne === 'string' && cekimler(f.cekimler, POZ + 1) && f.cekimler.length >= POZ) v.sonFoto = { sahne: f.sahne, cekimler: f.cekimler, puan: f.puan }
  if (ham.cozulen && typeof ham.cozulen === 'object') for (const k of Object.keys(ham.cozulen)) if (ham.cozulen[k] === true) v.cozulen[k] = true
  if (sayi(ham.cekimSayisi)) v.cekimSayisi = ham.cekimSayisi
  return v
}

export function oku() {
  try {
    return onar(JSON.parse(localStorage.getItem(ANAHTAR)))
  } catch {
    return varsayilan()
  }
}

/** Yazabildiyse true döner. Özel sekmede ya da dolu alanda false döner. */
export function yaz(veri) {
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(veri))
    return true
  } catch {
    return false
  }
}
