// Haberin durduğu uçlar. Zincir bittikten sonra bir sonraki planın ipucunu verir.
// Kuralı değiştirmez, yalnız zincir() çıktısını okur.
import { komsu, anlatmaYonleri, BOS, SIR_KUPU } from './fisilti.mjs'

// Dönen dizi: [{ kim, neden, goreli }]
// neden: 'sir-kupu' (duyar, anlatmaz), 'duvar', 'bos' (boş yer), 'duymus' (karşıdaki zaten duymuş).
// goreli: kişinin yüzüne göre yön. 0 ön, 1 sağ, 3 sol. Sır küpünde -1.
// Gelin duyarsa zincir yarıda kesilir. O zaman uç yazılmaz, suçlu gösterilir.
export function duranUclar({ tur, yon }, z) {
  if (!z || z.gelinDuydu) return []
  const uclar = []
  const anlatti = new Set(z.adimlar.filter(a => a.kimden >= 0).map(a => `${a.kimden}:${a.yon}`))
  for (const { kim } of z.adimlar) {
    if (tur[kim] === SIR_KUPU) { uclar.push({ kim, neden: 'sir-kupu', goreli: -1 }); continue }
    for (const d of anlatmaYonleri(tur[kim], yon[kim])) {
      if (anlatti.has(`${kim}:${d}`)) continue
      const h = komsu(kim, d)
      const neden = h < 0 ? 'duvar' : tur[h] === BOS ? 'bos' : 'duymus'
      uclar.push({ kim, neden, goreli: (d - yon[kim] + 4) % 4 })
    }
  }
  return uclar
}
