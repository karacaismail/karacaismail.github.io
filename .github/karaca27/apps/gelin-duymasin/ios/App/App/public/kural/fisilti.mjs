// Fısıltı kuralı. Çizimi ve sesi bilmez. Tarayıcıda ve Node'da aynı çalışır.
// tur: 0 boş, 1 normal, 2 geveze, 3 sır küpü, 4 gelin. yon: 0 yukarı, 1 sağ, 2 aşağı, 3 sol.
export const EN = 5
export const BOY = 6
export const HUCRE = EN * BOY
export const BOS = 0, NORMAL = 1, GEVEZE = 2, SIR_KUPU = 3, GELIN = 4
const ADIM = [[0, -1], [1, 0], [0, 1], [-1, 0]]

export function komsu(i, yon) {
  const x = i % EN + ADIM[yon][0], y = Math.floor(i / EN) + ADIM[yon][1]
  return x < 0 || x >= EN || y < 0 || y >= BOY ? -1 : y * EN + x
}

// Bir kişinin anlattığı yönler. Geveze önüne, sağına ve soluna anlatır. Sır küpü anlatmaz.
export function anlatmaYonleri(tur, yon) {
  if (tur === NORMAL) return [yon]
  if (tur === GEVEZE) return [yon, (yon + 1) % 4, (yon + 3) % 4]
  return []
}

// Girdi: salon ve ilk kişi. Çıktı: sırayla duyanlar, suçlu ve sonuç.
// adimlar: [{ kim, kimden, yon }]. İlk kişide kimden -1 olur.
// sonuc: duyan kişi sayısı. Gelin duyarsa -1 olur ve suclu son anlatan kişidir.
export function zincir({ tur, yon }, ilk) {
  const bos = { adimlar: [], gelinDuydu: false, gelin: -1, suclu: -1, sucluYon: -1, sonuc: 0 }
  if (!Number.isInteger(ilk) || ilk < 0 || ilk >= HUCRE || tur[ilk] === BOS || tur[ilk] === GELIN) return bos
  const duydu = new Set([ilk])
  const adimlar = [{ kim: ilk, kimden: -1, yon: -1 }]
  for (let sira = 0; sira < adimlar.length; sira++) {
    const i = adimlar[sira].kim
    for (const d of anlatmaYonleri(tur[i], yon[i])) {
      const h = komsu(i, d)
      if (h < 0 || tur[h] === BOS || duydu.has(h)) continue
      if (tur[h] === GELIN) return { adimlar, gelinDuydu: true, gelin: h, suclu: i, sucluYon: d, sonuc: -1 }
      duydu.add(h)
      adimlar.push({ kim: h, kimden: i, yon: d })
    }
  }
  return { ...bos, adimlar, sonuc: adimlar.length }
}
