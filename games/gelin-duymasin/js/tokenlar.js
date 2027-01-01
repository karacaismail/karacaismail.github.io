// Tasarım değerleri css/tokenlar.css içinde durur. JS onları yalnız buradan okur.
// Değer her çağrıda okunur. Böylece token değişince davranış da değişir.
const stil = getComputedStyle(document.documentElement)

export const metin = ad => stil.getPropertyValue(ad).trim()
export const sayi = ad => parseFloat(metin(ad)) || 0
export const parcalar = ad => metin(ad).split(' ').filter(Boolean)
export const sayilar = ad => parcalar(ad).map(parseFloat).filter(Number.isFinite)
