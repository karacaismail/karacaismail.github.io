// Yarım Duvar usta hedefi: her mevcut bölüm için tek bir puan eşiği.
// Bu dosya yalnız ek hedef verisidir. Bölüm içeriği (kural/icerik.mjs) ve tuğla eşikleri (TUGLA_ESIK) değişmez.
// Eşikler kural/olcum.mjs ile 1000 dizilişte ölçülür. Ölçüm ve gerekçe: kural/OLCUM.md, "Usta hedefi" bölümü.
// Usta hedefi yalnız normal modda sayılır. Günün turunda usta hedefi yoktur.
// Seçim ölçütü (1000 diziliş): planlayan bot yüzde 10 ile 35 arasında ulaşır, ufuklu bot en çok yüzde 5,
// hiç bırakmayan botlar en çok yüzde 1, Kat 4 ortalaması planlayanda en çok yüzde 15. Eşikler 10 puana yuvarlıdır.
// Bu aralığın içinde, bölümün gerçek (sabit) dizilişinde planlayan botun ulaşma oranı yüzde 10 ile 35 arasına en yakın eşik seçildi.
// Gerçek dizilişi ortalamadan zor olan bölümler vardır (3, 5, 15 ve 22). Oranları kural/OLCUM.md içinde yazılıdır.
export const USTA_ESIK = {
  1: 1080, 2: 1080, 3: 1130, 4: 1130, 5: 1140, 6: 1090,
  7: 1090, 8: 1090, 9: 1070, 10: 1080, 11: 1050, 12: 1060,
  13: 1050, 14: 1060, 15: 1040, 16: 1040, 17: 1060, 18: 1030,
  19: 1070, 20: 1050, 21: 1070, 22: 1070, 23: 1070, 24: 1060,
};

/** Bölümün usta puanı eşiği. Eşik yoksa 0 döner ve usta hedefi gösterilmez. */
export function ustaEsigi(no) {
  const e = USTA_ESIK[no];
  return Number.isFinite(e) && e > 0 ? e : 0;
}

/** Puan usta hedefine ulaştı mı. Rahat modda ve günün turunda usta sayılmaz. */
export function ustaMi(no, puan, rahat = false) {
  const e = ustaEsigi(no);
  return !rahat && e > 0 && puan >= e;
}
