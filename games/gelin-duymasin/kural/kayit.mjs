// Kayıt okuma ve yazma. Depolamayı bilmez, yalnız metni çözer ve nesneyi kurar.
// Anahtar ve v1 alan adları aynı kalır: surum, salon, oyun, onceki, secili, ses, tanisti.
// Yeni alanlar yalnız eklenir: titresim, rekor, deneme, planlar, ipucu. Eksikse varsayılan kullanılır.
import { BOS, GELIN } from './fisilti.mjs'
import { iceAktar, disaAktar, EN_COK_CEVIRME } from './oyun.mjs'

export const ANAHTAR = 'gelin-duymasin-v1'
export const YEDEK_ANAHTAR = 'gelin-duymasin-yedek'
export const SURUM = 1

const nesneMi = v => !!v && typeof v === 'object' && !Array.isArray(v)
const dizi = (v, n, cevir) => Array.from({ length: n }, (_, i) => (Array.isArray(v) ? cevir(v[i], i) : null))

function bos(n, durum) {
  return {
    durum, salonNo: 0, oyun: null, yenidenOnce: null, secili: -1, ses: true, titresim: true, tanisti: false,
    rekor: Array(n).fill(null), deneme: Array(n).fill(null), planlar: Array(n).fill(null), ipucu: { fisilda: false, cevir: false }
  }
}

// durum: 'yok' (kayıt yok), 'bozuk' (okunamadı), 'yabanci' (tanınmayan sürüm), 'tamam'.
// Her alan ayrı doğrulanır. Bozuk alan varsayılana döner, geçerli alan korunur.
export function kayitCoz(metin, salonlar) {
  const n = salonlar.length
  if (metin === null || metin === undefined || metin === '') return bos(n, 'yok')
  let v
  try { v = JSON.parse(metin) } catch { return bos(n, 'bozuk') }
  if (!nesneMi(v)) return bos(n, 'bozuk')
  if (v.surum !== SURUM) return bos(n, 'yabanci')
  const k = bos(n, 'tamam')
  k.ses = v.ses !== false
  k.titresim = v.titresim !== false
  k.tanisti = v.tanisti === true
  k.rekor = dizi(v.rekor, n, (r, i) => (nesneMi(r) && Number.isInteger(r.kisi) && r.kisi >= 1 && r.kisi <= salonlar[i].enIyi && Number.isInteger(r.cevirme) && r.cevirme >= 0 && r.cevirme <= EN_COK_CEVIRME ? { kisi: r.kisi, cevirme: r.cevirme } : null))
  k.deneme = dizi(v.deneme, n, (d, i) => (Number.isInteger(d) && d >= -1 && d <= salonlar[i].enIyi ? d : null))
  const salonVar = Number.isInteger(v.salon) && !!salonlar[v.salon]
  if (salonVar) {
    k.salonNo = v.salon
    const s = salonlar[k.salonNo]
    k.oyun = iceAktar(s, v.oyun)
    if (k.oyun && Number.isInteger(v.secili) && s.tur[v.secili] !== undefined && s.tur[v.secili] !== BOS && s.tur[v.secili] !== GELIN) { k.secili = v.secili; k.tanisti = true }
    // Silinen plan yalnız salon hâlâ ilk halindeyse geri getirilebilir.
    if (k.oyun && v.onceki && k.oyun.fisilti === null && !k.oyun.gecmis.length) k.yenidenOnce = iceAktar(s, v.onceki)
  }
  k.planlar = dizi(v.planlar, n, (p, i) => (salonVar && i === k.salonNo ? null : iceAktar(salonlar[i], p)))
  if (nesneMi(v.ipucu)) k.ipucu = { fisilda: v.ipucu.fisilda === true, cevir: v.ipucu.cevir === true }
  else {
    // v1 kaydında ipucu alanı yoktur. Oyuncunun zaten yaptığı iş için ipucu gösterilmez.
    const cevirdi = o => !!o && o.gecmis.length > 0
    k.ipucu = {
      fisilda: k.salonNo > 0 || (!!k.oyun && k.oyun.fisilti !== null) || !!k.yenidenOnce || k.rekor.some(Boolean),
      cevir: k.salonNo > 1 || cevirdi(k.oyun) || cevirdi(k.yenidenOnce)
    }
  }
  return k
}

// Yazılacak nesne. Eski alanlar aynı adla ve aynı biçimde yazılır.
export function kayitKur(d) {
  return {
    surum: SURUM, salon: d.salonNo, oyun: disaAktar(d.oyun), onceki: d.yenidenOnce ? disaAktar(d.yenidenOnce) : null,
    secili: d.secili, ses: d.ses, tanisti: d.tanisti,
    titresim: d.titresim, rekor: d.rekor.map(r => (r ? { kisi: r.kisi, cevirme: r.cevirme } : null)), deneme: [...d.deneme],
    planlar: d.planlar.map((p, i) => (p && i !== d.salonNo ? disaAktar(p) : null)), ipucu: { fisilda: d.ipucu.fisilda, cevir: d.ipucu.cevir }
  }
}

// Rekor yalnız iyileşince değişir. Önce daha çok kişi, eşitlikte daha az çevirme.
// kirildi: '' (değişmedi), 'ilk' (ilk sonuç), 'kisi' (daha çok kişi), 'cevirme' (aynı kişi, daha az çevirme).
export function rekorIsle(eski, kisi, cevirme) {
  if (!(kisi > 0)) return { rekor: eski, kirildi: '' }
  if (!eski) return { rekor: { kisi, cevirme }, kirildi: 'ilk' }
  if (kisi > eski.kisi) return { rekor: { kisi, cevirme }, kirildi: 'kisi' }
  if (kisi === eski.kisi && cevirme < eski.cevirme) return { rekor: { kisi, cevirme }, kirildi: 'cevirme' }
  return { rekor: eski, kirildi: '' }
}
