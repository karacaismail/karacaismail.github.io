// Ekran metni kabuğun dil modülünden gelir. Çeviriler diller/<kod>.json içindedir, kaynak dil Türkçedir.
// Ortak metinler (dil, çıkış onayı, paylaşım, gizlilik) kabuk/diller/ içindedir.
// Dil kuralı: kısa cümle, noktalı virgül ve uzun çizgi yok. Süslü parantez içindeki adlar yer tutucudur.
import { dilKur } from '../kabuk/dil.mjs'

export const DIL_ANAHTARI = 'gelin-duymasin.dil'
export const dil = await dilKur({
  tabanlar: [new URL('../kabuk/diller/', import.meta.url), new URL('../diller/', import.meta.url)],
  anahtar: DIL_ANAHTARI
})

// Yer tutucuları doldurur. Anahtar verilmezse boş metin döner.
export const m = (ad, deger) => (ad ? dil.t(ad, deger) : '')
// Salon adları salon sırasına göre çeviriden gelir. Salon verisi değişmez.
export const salonAdi = no => m(`salon.${no}`)
// Sabit HTML metinlerini doldurur: data-dil içerik, data-dil-ozellik öznitelik.
export const sayfayiDoldur = (kok = document) => dil.uygula(kok)
