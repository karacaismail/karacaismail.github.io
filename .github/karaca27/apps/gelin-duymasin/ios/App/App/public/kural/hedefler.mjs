// Yıldız eşikleri. Her salonda üç hedef vardır: 1, 2 ve 3 çevirmeyle ulaşılabilen en iyi sonuç.
// Sayılar çözücünün coz() çıktısıdır. Test her çalışmada yeniden doğrular.
// Sıra kural/salonlar.mjs içindeki salon sırasıyla aynıdır. Burada yeni salon ya da içerik yoktur.
export const YILDIZ_EN_COK = 3
export const ESIKLER = [
  [3, 3, 3], // Fısılda
  [4, 4, 4], // Çevir
  [7, 7, 7], // Geveze
  [9, 14, 16], // Karışık
  [8, 11, 14], // Kalabalık
  [14, 15, 17] // Düğüm
]

// Sonuç: duyan kişi sayısı. Gelin duyarsa -1 gelir ve yıldız 0 olur.
export function yildiz(salonNo, sonuc) {
  const e = ESIKLER[salonNo]
  if (!e || !(sonuc > 0)) return 0
  return e.filter(x => sonuc >= x).length
}

// Bir sonraki yıldız için gereken kişi sayısı. Bütün yıldızlar alındıysa null döner.
export function sonrakiEsik(salonNo, sonuc) {
  const e = ESIKLER[salonNo]
  if (!e) return null
  return e.find(x => x > sonuc) ?? null
}

// Rekor dizisinden toplam yıldız. Her öğe { kisi, cevirme } ya da null.
export const toplamYildiz = rekor => rekor.reduce((t, r, i) => t + (r ? yildiz(i, r.kisi) : 0), 0)
