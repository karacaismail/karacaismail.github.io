// Oyun durumu. Çevirme hakkı, geri alma ve fısıltı burada tutulur. Çizimi ve sesi bilmez.
import { zincir, HUCRE, BOS, NORMAL, GEVEZE, SIR_KUPU, GELIN } from './fisilti.mjs'

export const EN_COK_CEVIRME = 3

export function oyunKur(salon) {
  return { tur: [...salon.tur], ilkYon: [...salon.yon], yon: [...salon.yon], gecmis: [], fisilti: null }
}

export const cevrilenler = o => o.yon.flatMap((y, i) => (y !== o.ilkYon[i] ? [i] : []))
export const kalanHak = o => EN_COK_CEVIRME - cevrilenler(o).length

// Çevirme engelini söyler. Engel yoksa boş metin döner.
export function cevirmeEngeli(o, i) {
  if (o.fisilti !== null) return 'fisilti-bitti'
  const t = o.tur[i]
  if (t === undefined || t === BOS) return 'bos'
  if (t === GELIN) return 'gelin'
  if (t === SIR_KUPU) return 'sir-kupu'
  if (o.yon[i] === o.ilkYon[i] && kalanHak(o) === 0) return 'hak-yok'
  return ''
}

export function cevir(o, i, yeniYon) {
  const neden = cevirmeEngeli(o, i)
  if (neden) return { tamam: false, neden, oyun: o }
  if (![0, 1, 2, 3].includes(yeniYon)) return { tamam: false, neden: 'yon', oyun: o }
  if (yeniYon === o.yon[i]) return { tamam: false, neden: 'ayni', oyun: o }
  const yon = [...o.yon]
  yon[i] = yeniYon
  return { tamam: true, neden: '', oyun: { ...o, yon, gecmis: [...o.gecmis, [i, o.yon[i]]] } }
}

export function fisilda(o, i) {
  const t = o.tur[i]
  if (o.fisilti !== null || t === undefined || t === BOS || t === GELIN) return { tamam: false, oyun: o, zincir: zincir(o, -1) }
  return { tamam: true, oyun: { ...o, fisilti: i }, zincir: zincir(o, i) }
}

export const sonZincir = o => (o.fisilti === null ? null : zincir(o, o.fisilti))

// Sonuç kipinden plan kipine döner. Eski fısıltı geçmişe yazılır, böylece Geri al onu geri getirir.
// Geçmişte fısıltı kaydı ['f', hücre] biçimindedir. Çevirme kaydı [hücre, önceki yön] olarak kalır.
export const FISILTI_KAYDI = 'f'
export function planaDon(o) {
  if (o.fisilti === null) return o
  return { ...o, fisilti: null, gecmis: [...o.gecmis, [FISILTI_KAYDI, o.fisilti]] }
}

// Önce fısıltıyı, sonra çevirmeleri birer birer geri alır. Fısıltı kaydına gelince eski sonucu geri getirir.
export function geriAl(o) {
  if (o.fisilti !== null) return { ...o, fisilti: null }
  if (!o.gecmis.length) return o
  const [i, once] = o.gecmis[o.gecmis.length - 1]
  if (i === FISILTI_KAYDI) return { ...o, fisilti: once, gecmis: o.gecmis.slice(0, -1) }
  const yon = [...o.yon]
  yon[i] = once
  return { ...o, yon, gecmis: o.gecmis.slice(0, -1) }
}

export function yenidenDene(o) {
  return { ...o, yon: [...o.ilkYon], gecmis: [], fisilti: null }
}

export const disaAktar = o => ({ yon: [...o.yon], gecmis: o.gecmis.map(g => [...g]), fisilti: o.fisilti })

// Kayıt salona uymuyorsa null döner.
export function iceAktar(salon, veri) {
  const o = oyunKur(salon)
  const yonMu = y => Number.isInteger(y) && y >= 0 && y < 4
  const donerMi = i => o.tur[i] === NORMAL || o.tur[i] === GEVEZE
  if (!veri || !Array.isArray(veri.yon) || veri.yon.length !== HUCRE || !veri.yon.every(yonMu)) return null
  if (!Array.isArray(veri.gecmis) || veri.gecmis.length > 500) return null
  const kisiMi = i => Number.isInteger(i) && o.tur[i] !== undefined && o.tur[i] !== BOS && o.tur[i] !== GELIN
  const cevirmeMi = g => Number.isInteger(g[0]) && donerMi(g[0]) && yonMu(g[1])
  if (!veri.gecmis.every(g => Array.isArray(g) && g.length === 2 && (cevirmeMi(g) || (g[0] === FISILTI_KAYDI && kisiMi(g[1]))))) return null
  const aday = { ...o, yon: [...veri.yon], gecmis: veri.gecmis.map(g => [...g]), fisilti: null }
  if (cevrilenler(aday).some(i => !donerMi(i)) || kalanHak(aday) < 0) return null
  if (veri.fisilti !== null) {
    if (!Number.isInteger(veri.fisilti) || o.tur[veri.fisilti] === undefined || o.tur[veri.fisilti] === BOS || o.tur[veri.fisilti] === GELIN) return null
    aday.fisilti = veri.fisilti
  }
  return aday
}
